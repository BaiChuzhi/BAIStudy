'use strict';

/**
 * db-tls.test.js — one TLS policy for every MySQL connection the app opens.
 *
 * The probe, the shared pool, the migration connection and the "test this
 * form" candidate each built their own options object, and none of them set
 * `ssl` — so every connection was plaintext, and there was no single place to
 * change that. These tests load the real modules with only the driver stubbed
 * and assert what actually reaches `mysql2`.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const DB = path.resolve(__dirname, '../../main/db');
const POOL = path.join(DB, 'pool.js');
const MIGRATE = path.join(DB, 'migrate.js');
const SYNC = path.join(DB, 'sync.js');

/** Capture every createConnection / createPool options object. */
function withDriverStub(config, fn) {
  const seen = { connections: [], pools: [] };
  const conn = {
    async query() {
      return [[{ version: '8.0.0', charset: 'utf8mb4' }], []];
    },
    async end() {
      return undefined;
    },
    async changeUser() {
      return undefined;
    },
    async beginTransaction() {
      return undefined;
    },
    async commit() {
      return undefined;
    },
    async rollback() {
      return undefined;
    },
  };
  const mysqlStub = {
    async createConnection(options) {
      seen.connections.push(options);
      return conn;
    },
    createPool(options) {
      seen.pools.push(options);
      return { query: conn.query, end: async () => {} };
    },
  };
  const configStub = {
    read: () => config,
    readPublic: () => config,
    deviceId: () => 'device-1',
  };

  const origLoad = Module._load;
  Module._load = function (request, parent) {
    if (request === 'mysql2/promise') return mysqlStub;
    if (parent && /db[\\/](pool|migrate|sync|index)\.js$/.test(parent.filename || '')) {
      if (request === './config') return configStub;
    }
    return origLoad.apply(this, arguments);
  };
  try {
    for (const key of [POOL, MIGRATE, SYNC, path.join(DB, 'index.js')]) delete require.cache[key];
    return fn({
      pool: require(POOL),
      migrate: require(MIGRATE),
      index: require(path.join(DB, 'index.js')),
      seen,
    });
  } finally {
    Module._load = origLoad;
  }
}

const cfg = (over) =>
  Object.assign(
    { host: 'db.example.com', port: 3306, user: 'bai', password: 'p', database: 'bai_study' },
    over || {},
  );

test('required: the probe asks for a verified TLS connection', async () => {
  await withDriverStub(cfg(), async ({ pool, seen }) => {
    await pool.probe(cfg());
    assert.equal(seen.connections.length, 1);
    assert.deepEqual(seen.connections[0].ssl, { rejectUnauthorized: true });
  });
});

test('required: the pool asks for a verified TLS connection', async () => {
  await withDriverStub(cfg(), async ({ pool, seen }) => {
    await pool.get();
    assert.equal(seen.pools.length, 1);
    assert.deepEqual(seen.pools[0].ssl, { rejectUnauthorized: true });
  });
});

test('required: the migration connection asks for the same thing', async () => {
  await withDriverStub(cfg(), async ({ migrate, seen }) => {
    // The migration path fails later (no real server); only the options matter.
    await migrate.run().catch(() => {});
    assert.ok(seen.connections.length >= 1, 'a migration connection was opened');
    assert.deepEqual(seen.connections[0].ssl, { rejectUnauthorized: true });
  });
});

test('required: testing a form connects under the same policy', async () => {
  await withDriverStub(cfg(), async ({ index, seen }) => {
    await index.test({ host: 'other.example.com' });
    assert.equal(seen.connections.length, 1);
    assert.deepEqual(seen.connections[0].ssl, { rejectUnauthorized: true });
  });
});

test('verification is never switched off in the required mode', async () => {
  await withDriverStub(cfg(), async ({ pool, seen }) => {
    await pool.probe(cfg());
    assert.equal(seen.connections[0].ssl.rejectUnauthorized, true);
    assert.equal(
      'ca' in seen.connections[0].ssl,
      false,
      'no pinned CA silently replaces verification',
    );
  });
});

test('disabled: only an explicit choice turns encryption off', async () => {
  await withDriverStub(cfg({ tls: 'disabled' }), async ({ pool, seen }) => {
    await pool.probe(cfg({ tls: 'disabled' }));
    assert.equal(seen.connections[0].ssl, undefined, 'plaintext carries no ssl option');
  });
});

test('a form that selects plaintext is tested as plaintext', async () => {
  await withDriverStub(cfg(), async ({ index, seen }) => {
    await index.test({ tls: 'disabled' });
    assert.equal(seen.connections[0].ssl, undefined);
  });
});

test('an unknown mode falls back to the safe default, never to plaintext', async () => {
  for (const tls of ['', 'off', 'no', 'TRUE', 'required ', undefined, null, 0]) {
    await withDriverStub(cfg({ tls }), async ({ pool, seen }) => {
      await pool.probe(cfg({ tls }));
      assert.deepEqual(
        seen.connections[0].ssl,
        { rejectUnauthorized: true },
        `tls=${JSON.stringify(tls)} must not disable encryption`,
      );
    });
  }
});

test('switching the mode rebuilds the pool instead of reusing old connections', async () => {
  await withDriverStub(cfg(), async ({ pool, seen }) => {
    await pool.get();
    await pool.get();
    assert.equal(seen.pools.length, 1, 'same settings reuse the pool');

    // The stubbed config is fixed for this block, so the signature change is
    // asserted through invalidate(): a rebuilt pool is a new options object.
    await pool.invalidate();
    await pool.get();
    assert.equal(seen.pools.length, 2, 'an invalidated pool is rebuilt');
  });
});

/* --------------------------- error classification -------------------------- */

const { normalize } = require(path.join(DB, 'errors.js'));

test('an untrusted certificate is a TLS failure, not an unreachable server', () => {
  for (const code of [
    'DEPTH_ZERO_SELF_SIGNED_CERT',
    'SELF_SIGNED_CERT_IN_CHAIN',
    'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
    'CERT_HAS_EXPIRED',
  ]) {
    const e = normalize(Object.assign(new Error('tls'), { code }), 'UNREACHABLE');
    assert.equal(e.code, 'TLS_FAILED', code);
  }
});

test('a hostname the certificate does not cover is a TLS failure', () => {
  const e = normalize(
    Object.assign(new Error('Hostname/IP does not match certificate'), {
      code: 'ERR_TLS_CERT_ALTNAME_INVALID',
    }),
    'UNREACHABLE',
  );
  assert.equal(e.code, 'TLS_FAILED');
});

test('a server that refuses TLS fails instead of being retried in plaintext', () => {
  const e = normalize(new Error('Server does not support secure connection'), 'UNREACHABLE');
  assert.equal(e.code, 'TLS_FAILED');
});

test('a plain connection failure is still unreachable, not a TLS problem', () => {
  const e = normalize(Object.assign(new Error('refused'), { code: 'ECONNREFUSED' }), 'UNREACHABLE');
  assert.equal(e.code, 'UNREACHABLE');
});
