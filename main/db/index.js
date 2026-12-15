'use strict';

/**
 * The database façade the main process talks to.
 *
 * Everything above this file deals in plain results; everything below deals in
 * `DbError`. `main.js` wraps each IPC channel with one handler that turns a
 * thrown error into `{ ok: false, code, error }`, so there is exactly one place
 * that decides what the renderer is allowed to see.
 *
 * Nothing here is on the app's critical path: no renderer read touches MySQL,
 * so an unreachable server changes a status line and nothing else.
 */

const { DbError } = require('./errors');
const config = require('./config');
const pool = require('./pool');
const migrate = require('./migrate');
const sync = require('./sync');

/** Connection status without writing anything: safe to call on every render. */
async function status() {
  const pub = config.readPublic();
  const out = {
    ok: true,
    configured: pub.configured,
    hasPassword: pub.hasPassword,
    passwordFromEnv: pub.passwordFromEnv,
    host: pub.host,
    port: pub.port,
    user: pub.user,
    database: pub.database,
    autoSync: pub.autoSync,
    lastSyncAt: pub.lastSyncAt,
    lastStatus: pub.lastStatus,
    lastError: pub.lastError,
    connected: false,
    version: null,
    schema: null,
    counts: null,
    file: pub.file,
  };

  if (!pub.configured) return out;

  const ping = await pool.ping();
  out.connected = ping.ok;
  out.ms = ping.ms;
  if (!ping.ok) {
    out.code = ping.code;
    out.error = ping.error;
    return out;
  }

  try {
    const rows = await pool.query('SELECT VERSION() AS v');
    out.version = String(rows[0].v);
    out.schema = await migrate.status(pool);
    out.counts = await sync.summary();
  } catch (err) {
    out.code = err.code || 'SYNC_FAILED';
    out.error = err.message;
  }
  return out;
}

/**
 * Try a candidate configuration without committing it. `patch` may omit the
 * password, in which case the stored one is used — that is what lets the user
 * edit the host and keep the credential.
 */
async function test(patch) {
  const base = config.read();
  const candidate = {
    host: (patch && patch.host) || base.host,
    port: Number((patch && patch.port) || base.port),
    user: (patch && patch.user) || base.user,
    database: (patch && patch.database) || base.database,
    // The candidate has to carry the TLS mode too: testing a form that
    // selected a mode and then connecting under a different one would make
    // "Test connection" answer for a connection the app never opens.
    tls: (patch && patch.tls) || base.tls,
    password:
      typeof (patch && patch.password) === 'string' && patch.password
        ? patch.password
        : base.password,
  };
  if (!candidate.password) {
    throw new DbError('NOT_CONFIGURED', 'A password is required to test the connection.');
  }
  const result = await pool.probe(candidate);
  return result;
}

/**
 * Persist the settings, then bring the schema up to date. Saving and migrating
 * are one operation on purpose: a saved config that has never been migrated
 * would make every later sync fail with "table does not exist".
 */
async function save(patch) {
  config.save(patch || {});
  await pool.invalidate();

  const probe = await pool.probe(config.read());
  if (!probe.ok) return Object.assign({ ok: false, saved: true }, probe);

  const migration = await migrate.run();
  return { ok: true, saved: true, probe, migration };
}

/** Re-run migrations for the saved config; used by the "Repair schema" action. */
async function repair() {
  await pool.invalidate();
  const result = await migrate.run();
  return { ok: true, migration: result };
}

/**
 * Push the whole save. The renderer hands over `Store.data` as-is; the main
 * process never edits it, so what lands in MySQL is what is on disk.
 */
async function push(data, meta) {
  const cfg = config.readPublic();
  if (!cfg.configured) {
    throw new DbError('NOT_CONFIGURED', 'Set up a MySQL connection first.');
  }
  await migrate.run();
  return sync.push(data, meta || {});
}

/** The newest snapshot, for "restore from database". */
async function pull() {
  const cfg = config.readPublic();
  if (!cfg.configured) {
    throw new DbError('NOT_CONFIGURED', 'Set up a MySQL connection first.');
  }
  return sync.pull();
}

/**
 * The course library as the database has it.
 *
 * Used by the video generator: a chapter's scenes are built from the text in
 * `bai_course_chapters`. The payload is deliberately small — the chapter's
 * headline, its lead paragraph and its takeaways, not the code blocks — since
 * a video frame can hold four short lines, not a lecture.
 *
 * An unreachable server is a normal answer here, not an error: the renderer
 * falls back to the bundled course files and the feature keeps working.
 */
async function courses() {
  const pub = config.readPublic();
  if (!pub.configured) {
    return { ok: true, connected: false, code: 'NOT_CONFIGURED', courses: [] };
  }
  try {
    await migrate.run();
    const rows = await pool.query(
      'SELECT id, title, subtitle, level, hours, chapter_count FROM bai_courses ORDER BY title',
    );
    const chapters = await pool.query(
      'SELECT course_id, id, ordinal, title, intro, blocks, takeaways FROM bai_course_chapters ORDER BY course_id, ordinal',
    );
    const byCourse = new Map();
    for (const row of chapters) {
      const blocks = typeof row.blocks === 'string' ? safeJson(row.blocks, []) : row.blocks || [];
      const takeaways =
        typeof row.takeaways === 'string' ? safeJson(row.takeaways, []) : row.takeaways || [];
      if (!byCourse.has(row.course_id)) byCourse.set(row.course_id, []);
      byCourse.get(row.course_id).push({
        id: row.id,
        ordinal: row.ordinal,
        title: row.title,
        intro: row.intro || '',
        lines: chapterLines(blocks, takeaways),
      });
    }
    return {
      ok: true,
      connected: true,
      courses: rows.map((row) => ({
        id: row.id,
        title: row.title,
        subtitle: row.subtitle || '',
        level: row.level || '',
        hours: row.hours || 0,
        chapters: byCourse.get(row.id) || [],
      })),
    };
  } catch (err) {
    return {
      ok: false,
      connected: false,
      code: err.code || 'UNREACHABLE',
      error: err.message || 'database unavailable',
      courses: [],
    };
  }
}

function safeJson(text, fallback) {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

/** Four short lines out of a chapter: its own headings and first paragraphs. */
function chapterLines(blocks, takeaways) {
  const strip = (text) =>
    String(text || '')
      .replace(/\*\*/g, '')
      .replace(/==/g, '')
      .replace(/`/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const out = [];
  for (const block of blocks) {
    if (!block || out.length >= 3) break;
    if (block.t !== 'p' && block.t !== 'h') continue;
    const text = strip(block.text);
    if (!text) continue;
    out.push(text.length > 90 ? text.slice(0, 88) + '…' : text);
  }
  for (const item of takeaways) {
    if (out.length >= 5) break;
    const text = strip(item);
    if (text) out.push(text.length > 90 ? text.slice(0, 88) + '…' : text);
  }
  return out;
}

async function forget() {
  await pool.close();
  config.clear();
  return { ok: true };
}

async function close() {
  await pool.close();
}

module.exports = { status, test, save, repair, push, pull, courses, forget, close };
