'use strict';

/**
 * Schema migrations, applied in filename order and recorded in the database.
 *
 * Rules kept deliberately boring:
 *   - a migration file is applied at most once, keyed by its leading number;
 *   - each file runs inside its own transaction (MySQL DDL is not transactional,
 *     so we record the file only after every statement succeeded — a half-applied
 *     file fails loudly and can be fixed by hand, rather than silently skipped);
 *   - the checksum is stored so an edited historical file is detectable.
 *
 * `ensureDatabase()` runs first: a missing schema is the most common first-run
 * mistake, and creating it is one statement.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mysql = require('mysql2/promise');
const { DbError, normalize } = require('./errors');
const config = require('./config');
const { tlsOptions } = require('./tls');

const DIR = path.join(__dirname, 'migrations');
const TABLE = 'bai_schema_migrations';

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function listFiles() {
  let names;
  try {
    names = fs.readdirSync(DIR).filter((n) => n.endsWith('.sql'));
  } catch (err) {
    return [];
  }
  return names
    .map((name) => {
      const m = /^(\d+)[-_]?(.*)\.sql$/.exec(name);
      return {
        name,
        version: m ? Number(m[1]) : NaN,
        sql: fs.readFileSync(path.join(DIR, name), 'utf8'),
      };
    })
    .filter((f) => Number.isInteger(f.version))
    .sort((a, b) => a.version - b.version);
}

/** A dedicated connection: migrations need multiple statements and no database. */
async function connectForMigration(c) {
  const base = {
    host: c.host,
    port: c.port,
    user: c.user,
    password: c.password,
    connectTimeout: 5000,
    charset: 'utf8mb4',
    multipleStatements: true,
  };
  // Same TLS policy as the pool and the probe — a migration that ran in
  // plaintext while the app insisted on TLS would be a hole in exactly the
  // path that creates the schema.
  return mysql.createConnection(Object.assign(base, tlsOptions(c)));
}

async function ensureDatabase(conn, name) {
  if (!/^[A-Za-z0-9_]{1,64}$/.test(name)) {
    throw new DbError('SCHEMA_FAILED', 'Unsafe database name.');
  }
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
  );
}

async function run() {
  const c = config.read();
  if (!c.host || !c.password) {
    throw new DbError('NOT_CONFIGURED', 'No MySQL connection has been set up yet.');
  }

  let conn = null;
  const applied = [];
  const skipped = [];

  try {
    conn = await connectForMigration(c);
    await ensureDatabase(conn, c.database);
    await conn.changeUser({ database: c.database });

    await conn.query(`
      CREATE TABLE IF NOT EXISTS ${TABLE} (
        version    INT          NOT NULL,
        name       VARCHAR(200) NOT NULL,
        checksum   CHAR(64)     NOT NULL,
        applied_at DATETIME(3)  NOT NULL,
        PRIMARY KEY (version)
      ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4
    `);

    const [rows] = await conn.query(`SELECT version, checksum FROM ${TABLE}`);
    const done = new Map(rows.map((r) => [Number(r.version), r.checksum]));

    for (const file of listFiles()) {
      const sum = sha(file.sql);
      if (done.has(file.version)) {
        if (done.get(file.version) !== sum) {
          console.warn(
            `[db] migration ${file.name} changed after it was applied; leaving the schema alone.`,
          );
        }
        skipped.push(file.version);
        continue;
      }

      await conn.beginTransaction();
      try {
        await conn.query(file.sql);
        await conn.query(
          `INSERT INTO ${TABLE} (version, name, checksum, applied_at) VALUES (?, ?, ?, NOW(3))`,
          [file.version, file.name, sum],
        );
        await conn.commit();
        applied.push(file.version);
      } catch (err) {
        await conn.rollback().catch(() => {});
        throw new DbError(
          'SCHEMA_FAILED',
          `Migration ${file.name} failed: ${err.message}`,
          err && err.code,
        );
      }
    }
  } catch (err) {
    throw normalize(err, 'SCHEMA_FAILED');
  } finally {
    if (conn) await conn.end().catch(() => {});
  }

  return { ok: true, applied, skipped, latest: listFiles().length };
}

/** What is in the database right now — used by the status line in Settings. */
async function status(pool) {
  try {
    const rows = await pool.query(
      `SELECT version, name, applied_at FROM ${TABLE} ORDER BY version`,
    );
    return {
      ok: true,
      applied: rows.map((r) => ({ version: Number(r.version), name: r.name, at: r.applied_at })),
      expected: listFiles().length,
    };
  } catch (err) {
    const e = normalize(err, 'SCHEMA_FAILED');
    return { ok: false, code: e.code, error: e.message };
  }
}

module.exports = { run, status, listFiles, TABLE };
