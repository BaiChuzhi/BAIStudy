'use strict';

/**
 * init-db.js — one-shot bootstrap for the optional MySQL mirror.
 *
 *   BAI_DB_ADMIN_PASSWORD=... BAI_DB_PASSWORD=... node tools/init-db.js
 *
 * It connects with an ADMIN account (root by default), then:
 *   1. creates the application database (`bai_study`, utf8mb4);
 *   2. creates the application account (`bai`@`localhost`) with the password
 *      you pass in, and re-uses it if it already exists;
 *   3. grants that account rights on its own database ONLY — never global;
 *   4. optionally creates `bai_test` for `npm run test:db` (--with-test).
 *
 * The application account is deliberately not root: the desktop app should not
 * be able to touch other schemas on a server that may host other projects.
 *
 * Environment:
 *   BAI_DB_ADMIN_USER      root
 *   BAI_DB_ADMIN_PASSWORD  (required)
 *   BAI_DB_PASSWORD        (required) password for the app account
 *   BAI_DB_HOST            127.0.0.1
 *   BAI_DB_PORT            3306
 *   BAI_DB_USER            bai
 *   BAI_DB_DATABASE        bai_study
 *
 * Idempotent: running it twice changes nothing except re-asserting the
 * password and grants. Exit code 1 on any failure, 0 on success.
 */

const mysql = require('mysql2/promise');

const ADMIN_USER = process.env.BAI_DB_ADMIN_USER || 'root';
const ADMIN_PASSWORD = process.env.BAI_DB_ADMIN_PASSWORD || '';
const APP_USER = process.env.BAI_DB_USER || 'bai';
const APP_PASSWORD = process.env.BAI_DB_PASSWORD || '';
const HOST = process.env.BAI_DB_HOST || '127.0.0.1';
const PORT = Number(process.env.BAI_DB_PORT || 3306);
const DATABASE = process.env.BAI_DB_DATABASE || 'bai_study';
const WITH_TEST = process.argv.includes('--with-test');

/** Identifiers cannot be parameterised, so they are validated instead. */
const ident = (name) => {
  if (!/^[A-Za-z0-9_]{1,64}$/.test(name)) throw new Error(`unsafe identifier: ${name}`);
  return '`' + name + '`';
};

async function main() {
  if (!ADMIN_PASSWORD) {
    console.error('Missing BAI_DB_ADMIN_PASSWORD (the admin account password).');
    process.exit(1);
  }
  if (!APP_PASSWORD) {
    console.error('Missing BAI_DB_PASSWORD (the password the app will use).');
    process.exit(1);
  }

  const conn = await mysql.createConnection({
    host: HOST,
    port: PORT,
    user: ADMIN_USER,
    password: ADMIN_PASSWORD,
    multipleStatements: false,
    connectTimeout: 8000,
  });

  try {
    const [who] = await conn.query('SELECT VERSION() AS v, CURRENT_USER() AS u');
    console.log(`connected as ${who[0].u} — MySQL ${who[0].v}`);

    await conn.query(
      `CREATE DATABASE IF NOT EXISTS ${ident(DATABASE)} ` +
        'CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci',
    );
    console.log(`database ${DATABASE} ready`);

    const userSpec = `'${APP_USER.replace(/[^A-Za-z0-9_]/g, '')}'@'localhost'`;
    await conn.query(`CREATE USER IF NOT EXISTS ${userSpec} IDENTIFIED BY ?`, [APP_PASSWORD]);
    await conn.query(`ALTER USER ${userSpec} IDENTIFIED BY ?`, [APP_PASSWORD]);
    console.log(`account ${APP_USER}@localhost ready`);

    const testDb = DATABASE.replace(/_study$/, '') + '_test';
    const databases = [DATABASE, ...(WITH_TEST ? [testDb] : [])];
    for (const db of databases) {
      await conn.query(
        `CREATE DATABASE IF NOT EXISTS ${ident(db)} ` +
          'CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci',
      );
      await conn.query(`GRANT ALL PRIVILEGES ON ${ident(db)}.* TO ${userSpec}`);
      console.log(`granted ${db}.* → ${APP_USER}`);
    }
    await conn.query('FLUSH PRIVILEGES');

    // verify the account can actually get in and create tables
    const app = await mysql.createConnection({
      host: HOST,
      port: PORT,
      user: APP_USER,
      password: APP_PASSWORD,
      database: DATABASE,
      connectTimeout: 8000,
    });
    try {
      await app.query('CREATE TABLE IF NOT EXISTS _bootstrap_probe (id TINYINT PRIMARY KEY)');
      await app.query('DROP TABLE _bootstrap_probe');
      const [t] = await app.query('SELECT DATABASE() AS db');
      console.log(`verified: ${APP_USER} can connect to ${t[0].db} and create tables`);
    } finally {
      await app.end();
    }
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  const code = err && err.code;
  const hint =
    code === 'ER_ACCESS_DENIED_ERROR'
      ? ' — 管理员账号或密码不对'
      : code === 'ECONNREFUSED'
        ? ' — MySQL 没在监听，检查服务 MySQL80 是否启动'
        : '';
  console.error(`failed: ${err && err.message}${hint}`);
  process.exit(1);
});
