'use strict';

/**
 * snapshot-integrity.test.js — a pulled snapshot must be the bytes that were
 * pushed.
 *
 * The push records a SHA-256 and a byte count with every snapshot. Reading
 * used to parse the JSON and nothing else, so a truncated column, a hand
 * edited row or a charset round-trip that changed one byte still looked like
 * a healthy snapshot — and "restore from database" would have replaced the
 * local save with it. These tests drive the real `main/db/sync.js` with only
 * the pool and the config stubbed, so what is asserted is the code that ships.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const crypto = require('node:crypto');
const path = require('node:path');

const SYNC = path.resolve(__dirname, '../../main/db/sync.js');

/** Load sync.js with a stub pool/config; returns { sync, calls }. */
function loadSync(rows) {
  const calls = [];
  const poolStub = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (/^\s*SELECT/i.test(sql)) return rows;
      return { affectedRows: 1 };
    },
  };
  const configStub = { deviceId: () => 'device-1' };

  const origLoad = Module._load;
  Module._load = function (request, parent) {
    if (parent && /db[\\/]sync\.js$/.test(parent.filename || '')) {
      if (request === './pool') return poolStub;
      if (request === './config') return configStub;
    }
    return origLoad.apply(this, arguments);
  };
  try {
    delete require.cache[SYNC];
    return { sync: require(SYNC), calls };
  } finally {
    Module._load = origLoad;
  }
}

const save = { version: 4, decks: [{ id: 'd1' }], notes: { '2026-12-07': 'hello' } };
const payload = JSON.stringify(save);
const digest = crypto.createHash('sha256').update(payload).digest('hex');
const row = (over) =>
  Object.assign(
    {
      id: 7,
      schema_version: 4,
      checksum: digest,
      payload_size: Buffer.byteLength(payload),
      payload,
      created_at: '2026-12-07 10:00:00.000',
    },
    over || {},
  );

test('pull: a snapshot that matches its record comes back', async () => {
  const { sync } = loadSync([row()]);
  const res = await sync.pull();
  assert.equal(res.ok, true);
  assert.deepEqual(res.data, save);
  assert.equal(res.meta.snapshotId, 7);
  assert.equal(res.meta.checksum, digest);
});

test('pull: valid JSON whose content no longer matches the checksum is refused', async () => {
  // The acceptance case: still parses, still looks like a save, but it is not
  // what was written.
  const edited = JSON.stringify({ version: 4, decks: [], notes: {} });
  const { sync } = loadSync([row({ payload: edited, payload_size: Buffer.byteLength(edited) })]);

  await assert.rejects(
    () => sync.pull(),
    (err) => {
      assert.equal(err.name, 'DbError');
      assert.equal(err.code, 'SNAPSHOT_INTEGRITY');
      assert.match(err.message, /local save was left unchanged/i);
      return true;
    },
  );
});

test('pull: a truncated payload is refused on the byte count alone', async () => {
  const truncated = payload.slice(0, payload.length - 10);
  const { sync } = loadSync([
    row({ payload: truncated, payload_size: Buffer.byteLength(payload) }),
  ]);

  await assert.rejects(() => sync.pull(), { code: 'SNAPSHOT_INTEGRITY' });
});

test('pull: a refusal returns no data at all', async () => {
  const edited = JSON.stringify({ version: 4, decks: [] });
  const { sync } = loadSync([row({ payload: edited, payload_size: Buffer.byteLength(edited) })]);

  const res = await sync.pull().then(
    (value) => value,
    (err) => err,
  );
  assert.equal(res instanceof Error, true, 'a refused pull must not resolve');
  assert.equal(res.data, undefined, 'nothing may be handed back to be written locally');
});

test('pull: a refused snapshot is written to the audit trail, like a failed push', async () => {
  const edited = JSON.stringify({ version: 4, decks: [] });
  const { sync, calls } = loadSync([
    row({ payload: edited, payload_size: Buffer.byteLength(edited) }),
  ]);

  await assert.rejects(() => sync.pull(), { code: 'SNAPSHOT_INTEGRITY' });

  const audit = calls.find((c) => /INSERT INTO bai_sync_runs/i.test(c.sql));
  assert.ok(audit, 'the refusal must be recorded');
  assert.match(audit.sql, /'pull',\s*'failed'/);
  assert.match(String(audit.params[audit.params.length - 1]), /SNAPSHOT_INTEGRITY/);
});

test('pull: a payload held as bytes is verified the same way', async () => {
  const { sync } = loadSync([row({ payload: Buffer.from(payload, 'utf8') })]);
  const res = await sync.pull();
  assert.deepEqual(res.data, save);
});

test('pull: no snapshot for this device is still a plain sync failure', async () => {
  const { sync } = loadSync([]);
  await assert.rejects(() => sync.pull(), { code: 'SYNC_FAILED' });
});

test('pull: unreadable bytes are reported as such, not as an integrity failure', async () => {
  const broken = '{"version":4,';
  const { sync } = loadSync([
    row({
      payload: broken,
      payload_size: Buffer.byteLength(broken),
      checksum: crypto.createHash('sha256').update(broken).digest('hex'),
    }),
  ]);

  await assert.rejects(() => sync.pull(), { code: 'SYNC_FAILED' });
});
