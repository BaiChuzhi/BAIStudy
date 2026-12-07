'use strict';

/**
 * Where the connection settings live, and how the password is kept.
 *
 * A desktop app has no `.env`: the user types the credentials once in
 * Settings. They go to `db-config.json` next to the save file, but the
 * password itself is sealed with Electron's `safeStorage` (DPAPI on Windows),
 * so a copy of that JSON is useless on another machine or account. If the
 * platform cannot encrypt, we refuse to store it at all rather than write a
 * plaintext password to disk.
 *
 * Environment variables (BAI_DB_*) override the file. They exist so the
 * migration and the smoke test can run headless; the app itself never sets
 * them, and the password is never logged either way.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { app, safeStorage } = require('electron');
const { DbError } = require('./errors');
const { normalizeMode } = require('./tls');

const FILE = 'db-config.json';

const DEFAULTS = {
  host: '127.0.0.1',
  port: 3306,
  user: 'bai',
  database: 'bai_study',
  autoSync: false,
  // Encrypted and verified unless the user says otherwise; see db/tls.js.
  tls: 'required',
  deviceId: '',
  lastSyncAt: null,
  lastStatus: 'idle', // idle | ok | failed
  lastError: null,
};

let cached = null;

const file = () => path.join(app.getPath('userData'), FILE);

function readFile() {
  try {
    const raw = fs.readFileSync(file(), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (err) {
    if (err && err.code === 'ENOENT') return null;
    // A broken config must not take the app down; the user can re-enter it.
    return null;
  }
}

/** Cheap sanity checks; the server is the real authority on names. */
function validate(src) {
  const host = String(src.host || '').trim();
  const port = Number(src.port);
  const user = String(src.user || '').trim();
  const database = String(src.database || '').trim();

  if (!host) throw new DbError('NOT_CONFIGURED', 'Host is required.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new DbError('NOT_CONFIGURED', 'Port must be 1-65535.');
  }
  if (!user) throw new DbError('NOT_CONFIGURED', 'User is required.');
  if (!/^[A-Za-z0-9_]{1,64}$/.test(database)) {
    throw new DbError('NOT_CONFIGURED', 'Database name may only contain letters, digits and _.');
  }
  return { host, port, user, database };
}

function seal(plain) {
  if (!plain) return '';
  if (!safeStorage.isEncryptionAvailable()) {
    throw new DbError(
      'NO_CRYPTO',
      'This system cannot encrypt the password, so it will not be saved.',
    );
  }
  return 'v1:' + safeStorage.encryptString(plain).toString('base64');
}

function unseal(sealed) {
  if (!sealed) return '';
  if (!String(sealed).startsWith('v1:')) return '';
  try {
    return safeStorage.decryptString(Buffer.from(sealed.slice(3), 'base64'));
  } catch (err) {
    // Different user / different machine: the ciphertext is unreadable.
    return '';
  }
}

/** Full config, password included. Main process only — never sent over IPC. */
function read() {
  const base = Object.assign({}, DEFAULTS, readFile() || {});
  const env = process.env;

  if (env.BAI_DB_HOST) base.host = env.BAI_DB_HOST;
  if (env.BAI_DB_PORT) base.port = Number(env.BAI_DB_PORT);
  if (env.BAI_DB_USER) base.user = env.BAI_DB_USER;
  if (env.BAI_DB_DATABASE) base.database = env.BAI_DB_DATABASE;

  const fromEnv = typeof env.BAI_DB_PASSWORD === 'string';
  const password = fromEnv ? env.BAI_DB_PASSWORD : unseal(base.password);

  cached = {
    host: base.host,
    port: base.port,
    user: base.user,
    database: base.database,
    password,
    tls: normalizeMode(env.BAI_DB_TLS || base.tls),
    autoSync: Boolean(base.autoSync),
    deviceId: base.deviceId || '',
    lastSyncAt: base.lastSyncAt || null,
    lastStatus: base.lastStatus || 'idle',
    lastError: base.lastError || null,
    configured: Boolean(base.deviceId && (password || fromEnv)),
    passwordFromEnv: fromEnv,
    hasPassword: Boolean(password),
  };
  return cached;
}

/** The settings page only needs to know *whether* a password is stored. */
function readPublic() {
  const c = read();
  return {
    host: c.host,
    port: c.port,
    user: c.user,
    database: c.database,
    tls: c.tls,
    autoSync: c.autoSync,
    configured: c.configured,
    hasPassword: c.hasPassword,
    passwordFromEnv: c.passwordFromEnv,
    lastSyncAt: c.lastSyncAt,
    lastStatus: c.lastStatus,
    lastError: c.lastError,
    file: file(),
  };
}

/**
 * Merge a patch and persist. A patch that leaves `password` out keeps the
 * stored one, so re-saving the form does not wipe the credential.
 */
function save(patch) {
  const prev = Object.assign({}, DEFAULTS, readFile() || {});
  const next = Object.assign({}, prev);

  if (patch && typeof patch === 'object') {
    for (const key of ['host', 'port', 'user', 'database']) {
      if (patch[key] !== undefined) next[key] = patch[key];
    }
    if (patch.autoSync !== undefined) next.autoSync = Boolean(patch.autoSync);
    // Only the two known modes are stored; anything else keeps the default,
    // so a malformed value can never silently turn encryption off.
    if (patch.tls !== undefined) next.tls = normalizeMode(patch.tls);
    if (patch.lastSyncAt !== undefined) next.lastSyncAt = patch.lastSyncAt;
    if (patch.lastStatus !== undefined) next.lastStatus = patch.lastStatus;
    if (patch.lastError !== undefined) next.lastError = patch.lastError;
    if (typeof patch.deviceId === 'string' && patch.deviceId) next.deviceId = patch.deviceId;
    if (typeof patch.password === 'string' && patch.password !== '') {
      next.password = seal(patch.password);
    }
  }

  const clean = validate(next);
  next.host = clean.host;
  next.port = clean.port;
  next.user = clean.user;
  next.database = clean.database;
  next.deviceId = next.deviceId || crypto.randomUUID();
  next.updatedAt = new Date().toISOString();

  fs.mkdirSync(path.dirname(file()), { recursive: true });
  const target = file();
  const tmp = target + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, target);

  cached = null;
  return readPublic();
}

/** Record the outcome of a sync without touching the rest of the file. */
function noteSync(status, error) {
  return save({
    lastSyncAt: new Date().toISOString(),
    lastStatus: status,
    lastError: error || null,
  });
}

function clear() {
  try {
    fs.unlinkSync(file());
  } catch (err) {
    if (!err || err.code !== 'ENOENT') throw err;
  }
  cached = null;
}

/** Stable per-install id; created on first save so devices stay distinguishable. */
function deviceId() {
  const c = read();
  if (c.deviceId) return c.deviceId;
  const id = crypto.randomUUID();
  save({ deviceId: id });
  return id;
}

module.exports = { read, readPublic, save, noteSync, clear, deviceId, file, validate };
