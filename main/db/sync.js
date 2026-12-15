'use strict';

/**
 * Push the local save into the mirror tables — one transaction, full replace.
 *
 * Why full replace instead of a diff: the payload *is* the whole truth for that
 * device, so delete-then-insert inside a transaction is atomic, cannot leave
 * orphans behind, and has no "what if the renderer forgot to mark a deletion"
 * failure mode. The cost is rewriting a few thousand rows per sync, which is
 * irrelevant at personal-data scale.
 *
 * What goes where:
 *   decks / cards           the study material itself — the part worth querying
 *   focus_sessions / daily  the numbers a user would want to chart in Navicat
 *   snapshots               the entire save as JSON, so a restore is lossless
 *                            (programs, curriculum, prefs, game state all live
 *                            in there; mirroring every slice as its own table
 *                            would drift the moment a domain adds a field)
 *   sync_runs               an audit trail, including the failures
 */

const crypto = require('crypto');
const os = require('os');
const { DbError, normalize } = require('./errors');
const config = require('./config');
const pool = require('./pool');

const CHUNK = 200;
/** How many full-save copies to keep per device (newest first). */
const KEEP_SNAPSHOTS = 20;

/** Milliseconds → Date, tolerating nulls and ISO strings. */
function at(ms) {
  if (ms === null || ms === undefined || ms === '') return null;
  const d = ms instanceof Date ? ms : new Date(Number(ms) || ms);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function insertChunks(conn, table, columns, rows, extra) {
  if (!rows.length) return 0;
  const placeholders = `(${columns.map(() => '?').join(', ')})`;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    await conn.query(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${slice
        .map(() => placeholders)
        .join(', ')}`,
      slice.flat(),
    );
  }
  return rows.length;
}

function deckRows(deviceId, data, now) {
  const today = Date.now();
  return (data.decks || []).map((deck) => {
    const cards = Array.isArray(deck.cards) ? deck.cards : [];
    const due = cards.filter((c) => {
      const d = at(c.dueAt);
      return !d || d.getTime() <= today;
    }).length;
    return [
      deviceId,
      String(deck.id),
      String(deck.title || deck.builtinKey || 'Untitled'),
      deck.builtinKey || null,
      deck.color || null,
      at(deck.createdAt),
      cards.length,
      due,
      now,
    ];
  });
}

function cardRows(deviceId, data, now) {
  const out = [];
  for (const deck of data.decks || []) {
    for (const card of deck.cards || []) {
      out.push([
        deviceId,
        String(card.id),
        String(deck.id),
        String(card.front ?? ''),
        String(card.back ?? ''),
        Number(card.ease) || 2.5,
        Math.round(Number(card.interval) || 0),
        at(card.dueAt),
        Math.round(Number(card.reps) || 0),
        Math.round(Number(card.lapses) || 0),
        at(card.lastReview),
        now,
      ]);
    }
  }
  return out;
}

function sessionRows(deviceId, data) {
  return (data.sessions || []).map((s) => [
    deviceId,
    String(s.id),
    Math.round(Number(s.minutes) || 0),
    String(s.note || '').slice(0, 500),
    s.completed ? 1 : 0,
    at(s.startedAt),
    at(s.endedAt),
  ]);
}

/** `data.daily` is keyed 'YYYY-MM-DD' and only holds days with activity. */
function dailyRows(deviceId, data) {
  const out = [];
  for (const [day, bucket] of Object.entries(data.daily || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !bucket) continue;
    out.push([
      deviceId,
      day,
      Math.round(Number(bucket.focusMin) || 0),
      Math.round(Number(bucket.reviewed) || 0),
      Math.round(Number(bucket.sessions) || 0),
      Math.round(Number(bucket.correct) || 0),
      Math.round(Number(bucket.wrong) || 0),
    ]);
  }
  return out.sort((a, b) => (a[1] < b[1] ? -1 : 1));
}

async function push(data, meta) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.decks)) {
    throw new DbError('SYNC_FAILED', 'Refusing to sync a payload that is not a save file.');
  }

  const device = config.deviceId();
  const now = new Date();
  const started = Date.now();
  const payload = JSON.stringify(data);
  const checksum = crypto.createHash('sha256').update(payload).digest('hex');
  const version = Number(data.version) || 0;

  const p = await pool.get();

  // A save that changed nothing (the renderer autosaves on a timer) must not
  // append another identical snapshot — the auto-sync would otherwise grow the
  // table by one row every minute.
  try {
    // NB: `p.query` is the mysql2 pool (returns [rows, fields]); the wrapper in
    // pool.js is what unwraps it. Using the wrong one silently compared the
    // checksum against a fields array, so "nothing changed" never matched.
    const prevRows = await pool.query(
      'SELECT checksum FROM bai_snapshots WHERE device_id = ? ORDER BY created_at DESC, id DESC LIMIT 1',
      [device],
    );
    if (prevRows.length && prevRows[0].checksum === checksum) {
      return {
        ok: true,
        skipped: true,
        reason: 'unchanged',
        at: now.toISOString(),
        decks: 0,
        cards: 0,
        sessions: 0,
        days: 0,
        bytes: 0,
      };
    }
  } catch (err) {
    /* first sync: the table is there but empty, or migrations just created it */
  }

  const conn = await p.getConnection();
  const counts = { decks: 0, cards: 0, sessions: 0, days: 0 };

  try {
    await conn.beginTransaction();

    // 1. the device row exists before anything references it
    await conn.query(
      `INSERT INTO bai_devices (id, name, platform, app_version, schema_version, created_at, last_sync_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), platform = VALUES(platform),
         app_version = VALUES(app_version), schema_version = VALUES(schema_version),
         last_sync_at = VALUES(last_sync_at)`,
      [
        device,
        String((meta && meta.deviceName) || os.hostname() || 'Windows PC').slice(0, 120),
        process.platform,
        String((meta && meta.appVersion) || '0.0.0').slice(0, 32),
        version,
        now,
        now,
      ],
    );

    // 2. mirror tables: wipe this device, rewrite it
    for (const table of ['bai_decks', 'bai_cards', 'bai_focus_sessions', 'bai_daily']) {
      await conn.query(`DELETE FROM ${table} WHERE device_id = ?`, [device]);
    }

    counts.decks = await insertChunks(
      conn,
      'bai_decks',
      [
        'device_id',
        'id',
        'title',
        'builtin_key',
        'color',
        'created_at',
        'card_count',
        'due_count',
        'updated_at',
      ],
      deckRows(device, data, now),
    );
    counts.cards = await insertChunks(
      conn,
      'bai_cards',
      [
        'device_id',
        'id',
        'deck_id',
        'front',
        'back',
        'ease',
        'interval_days',
        'due_at',
        'reps',
        'lapses',
        'last_review',
        'updated_at',
      ],
      cardRows(device, data, now),
    );
    counts.sessions = await insertChunks(
      conn,
      'bai_focus_sessions',
      ['device_id', 'id', 'minutes', 'note', 'completed', 'started_at', 'ended_at'],
      sessionRows(device, data),
    );
    counts.days = await insertChunks(
      conn,
      'bai_daily',
      ['device_id', 'day', 'focus_min', 'reviewed', 'sessions', 'correct', 'wrong'],
      dailyRows(device, data),
    );

    // 3. the lossless copy, plus the audit row
    await conn.query(
      `INSERT INTO bai_snapshots (device_id, schema_version, checksum, payload_size, payload, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [device, version, checksum, Buffer.byteLength(payload), payload, now],
    );

    // Keep the last KEEP_SNAPSHOTS per device. The mirror tables are the working
    // copy; snapshots only exist so a restore is possible, and an unbounded
    // table of full JSON copies is a disk leak waiting to happen.
    await conn.query(
      `DELETE FROM bai_snapshots
        WHERE device_id = ?
          AND id NOT IN (
            SELECT id FROM (
              SELECT id FROM bai_snapshots
               WHERE device_id = ?
               ORDER BY created_at DESC, id DESC
               LIMIT ${KEEP_SNAPSHOTS}
            ) AS keep
          )`,
      [device, device],
    );

    const duration = Date.now() - started;
    await conn.query(
      `INSERT INTO bai_sync_runs
         (device_id, direction, status, schema_version, decks, cards, sessions, days, bytes, duration_ms, created_at)
       VALUES (?, 'push', 'ok', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        device,
        version,
        counts.decks,
        counts.cards,
        counts.sessions,
        counts.days,
        Buffer.byteLength(payload),
        duration,
        now,
      ],
    );

    await conn.commit();

    config.noteSync('ok', null);

    return Object.assign(
      { ok: true, at: now.toISOString(), durationMs: duration, bytes: Buffer.byteLength(payload) },
      counts,
    );
  } catch (err) {
    try {
      await conn.rollback();
    } catch (rollbackErr) {
      /* the original error is the one that matters */
    }

    const e = normalize(err, 'SYNC_FAILED');
    // The audit trail must survive the rollback, so log the failure outside it.
    await logFailure(device, version, started, e).catch(() => {});
    config.noteSync('failed', `${e.code}: ${e.message}`);
    throw e;
  } finally {
    conn.release();
  }
}

async function logFailure(device, version, started, e) {
  await pool.query(
    `INSERT INTO bai_sync_runs
       (device_id, direction, status, schema_version, duration_ms, error, created_at)
     VALUES (?, 'push', 'failed', ?, ?, ?, NOW(3))`,
    [device, version, Date.now() - started, String(`${e.code}: ${e.message}`).slice(0, 500)],
  );
}

/** The newest snapshot for this device — what "restore from database" reads. */
async function pull() {
  const device = config.deviceId();
  const started = Date.now();
  const rows = await pool.query(
    `SELECT id, schema_version, checksum, payload_size, payload, created_at
       FROM bai_snapshots WHERE device_id = ? ORDER BY created_at DESC LIMIT 1`,
    [device],
    'SYNC_FAILED',
  );
  if (!rows.length) {
    throw new DbError('SYNC_FAILED', 'This device has no snapshot in the database yet.');
  }
  const row = rows[0];
  // The push recorded what it wrote — a SHA-256 and a byte count. Reading
  // only parsed the JSON, so a truncated column, a hand-edited row or a
  // charset round-trip that changed a byte still looked like a healthy
  // snapshot and would have replaced the local save with it. The bytes are
  // checked against that record first: an integrity failure must leave the
  // local save exactly as it is, which it does because nothing is written
  // until a verified payload is handed back.
  const bytes = Buffer.isBuffer(row.payload)
    ? row.payload
    : Buffer.from(String(row.payload), 'utf8');
  const expectedSize = Number(row.payload_size) || 0;
  const digest = crypto.createHash('sha256').update(bytes).digest('hex');
  const integrity = (detail) => {
    const e = new DbError(
      'SNAPSHOT_INTEGRITY',
      'The stored snapshot does not match what was saved. The local save was left unchanged.',
      detail,
    );
    // A refused restore is worth seeing in the audit trail, exactly like a
    // failed push — and it must never mask the refusal itself.
    pool
      .query(
        `INSERT INTO bai_sync_runs
           (device_id, direction, status, schema_version, bytes, duration_ms, error, created_at)
         VALUES (?, 'pull', 'failed', ?, ?, ?, ?, NOW(3))`,
        [
          device,
          Number(row.schema_version) || 0,
          bytes.length,
          Date.now() - started,
          String(`${e.code}: ${e.message}`).slice(0, 500),
        ],
      )
      .catch(() => {});
    return e;
  };
  if (expectedSize && bytes.length !== expectedSize) {
    throw integrity(`payload_size ${bytes.length} != recorded ${expectedSize}`);
  }
  if (row.checksum && digest !== row.checksum) {
    throw integrity(`sha256 ${digest} != recorded ${row.checksum}`);
  }
  let data;
  try {
    data = JSON.parse(bytes.toString('utf8'));
  } catch (err) {
    throw new DbError('SYNC_FAILED', 'The stored snapshot is not valid JSON.');
  }
  await pool
    .query(
      `INSERT INTO bai_sync_runs (device_id, direction, status, schema_version, bytes, duration_ms, created_at)
       VALUES (?, 'pull', 'ok', ?, ?, ?, NOW(3))`,
      [device, Number(row.schema_version) || 0, bytes.length, Date.now() - started],
    )
    .catch(() => {});
  return {
    ok: true,
    data,
    meta: {
      snapshotId: Number(row.id),
      schemaVersion: Number(row.schema_version),
      checksum: row.checksum,
      createdAt: row.created_at,
    },
  };
}

/** Row counts as they stand in the database — shown next to "last sync". */
async function summary() {
  const device = config.deviceId();
  try {
    const [row] = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM bai_cards WHERE device_id = ?) AS cards,
         (SELECT COUNT(*) FROM bai_decks WHERE device_id = ?) AS decks,
         (SELECT COUNT(*) FROM bai_snapshots WHERE device_id = ?) AS snapshots,
         (SELECT COUNT(*) FROM bai_focus_sessions WHERE device_id = ?) AS sessions,
         (SELECT MAX(created_at) FROM bai_sync_runs WHERE device_id = ? AND status = 'ok') AS last_ok`,
      [device, device, device, device, device],
      'SYNC_FAILED',
    );
    return {
      ok: true,
      cards: Number(row.cards),
      decks: Number(row.decks),
      snapshots: Number(row.snapshots),
      sessions: Number(row.sessions),
      lastOkAt: row.last_ok,
    };
  } catch (err) {
    const e = normalize(err, 'SYNC_FAILED');
    return { ok: false, code: e.code, error: e.message };
  }
}

module.exports = { push, pull, summary };
