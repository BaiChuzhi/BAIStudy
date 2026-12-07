'use strict';

/**
 * One connection pool for the whole app, rebuilt only when the settings change.
 *
 * Two entry points on purpose:
 *   `probe(cfg)`  a throwaway connection with no default database. Used by the
 *                 "Test connection" button and by migrations, because it must
 *                 be able to answer "does this schema exist?" instead of
 *                 failing to connect.
 *   `get()`       the shared pool bound to a database. Everything else uses it.
 *
 * The pool is closed on quit and whenever the connection settings change, so a
 * corrected password takes effect without restarting the app.
 */

const mysql = require('mysql2/promise');
const { DbError, normalize } = require('./errors');
const config = require('./config');
const { tlsOptions, normalizeMode } = require('./tls');

const LIMIT = 4;

let pool = null;
let signature = '';

// The TLS mode is part of the identity: switching it has to rebuild the pool,
// otherwise the old connections keep running under the old policy.
const sigOf = (c) =>
  [c.host, c.port, c.user, c.password, c.database, normalizeMode(c.tls)].join('\u0000');

function baseOptions(c) {
  return Object.assign(
    {
      host: c.host,
      port: c.port,
      user: c.user,
      password: c.password,
      connectTimeout: 5000,
      charset: 'utf8mb4',
      timezone: 'local',
      decimalNumbers: true,
      supportBigNumbers: true,
    },
    // Every path that connects goes through here, so there is one TLS policy.
    tlsOptions(c),
  );
}

/**
 * Connect once, without choosing a database, and report what we found.
 * Never throws: the caller needs the reason, not an exception.
 */
async function probe(cfg) {
  const c = cfg || config.read();
  let conn = null;
  try {
    conn = await mysql.createConnection(baseOptions(c));
    const [versionRows] = await conn.query(
      'SELECT VERSION() AS version, @@character_set_server AS charset',
    );
    const [dbRows] = await conn.query(
      'SELECT SCHEMA_NAME AS name FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?',
      [c.database],
    );
    return {
      ok: true,
      version: String(versionRows[0].version),
      charset: String(versionRows[0].charset),
      databaseExists: dbRows.length > 0,
      host: c.host,
      port: c.port,
      user: c.user,
      database: c.database,
    };
  } catch (err) {
    const e = normalize(err, 'UNREACHABLE');
    return { ok: false, code: e.code, error: e.message };
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

async function get() {
  const c = config.read();
  if (!c.host || !c.password) {
    throw new DbError('NOT_CONFIGURED', 'No MySQL connection has been set up yet.');
  }

  const sig = sigOf(c);
  if (pool && sig === signature) return pool;

  await close();
  pool = mysql.createPool(
    Object.assign(baseOptions(c), {
      database: c.database,
      waitForConnections: true,
      connectionLimit: LIMIT,
      maxIdle: LIMIT,
      idleTimeout: 60000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
    }),
  );
  signature = sig;
  return pool;
}

/** Run one statement, mapping driver errors to a DbError code. */
async function query(sql, params, fallback) {
  const p = await get();
  try {
    const [rows] = params === undefined ? await p.query(sql) : await p.query(sql, params);
    return rows;
  } catch (err) {
    throw normalize(err, fallback);
  }
}

async function ping() {
  const started = Date.now();
  try {
    const p = await get();
    await p.query('SELECT 1');
    return { ok: true, ms: Date.now() - started };
  } catch (err) {
    const e = normalize(err, 'UNREACHABLE');
    return { ok: false, code: e.code, error: e.message, ms: Date.now() - started };
  }
}

async function close() {
  const dying = pool;
  pool = null;
  signature = '';
  if (!dying) return;
  try {
    await dying.end();
  } catch (err) {
    /* the process is going away; nothing useful to do */
  }
}

/** Drop the pool so the next call re-reads the settings. */
async function invalidate() {
  await close();
}

module.exports = { probe, get, query, ping, close, invalidate, LIMIT };
