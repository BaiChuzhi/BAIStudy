'use strict';

/**
 * Every database failure the UI can see is one of these codes.
 *
 * The main process never lets a driver error (or a stack) reach the renderer:
 * `normalize()` turns whatever mysql2 threw into a `DbError` with a stable
 * `code` the renderer can translate, and a `detail` that is safe to log.
 *
 *   NOT_CONFIGURED   no connection settings saved yet
 *   AUTH_FAILED      bad user/password (ER_ACCESS_DENIED_ERROR)
 *   UNREACHABLE      server down, wrong port, firewalled (ECONNREFUSED/ETIMEDOUT)
 *   NO_DATABASE      the database name does not exist (ER_BAD_DB_ERROR)
 *   SCHEMA_FAILED    the migrations did not apply
 *   SYNC_FAILED      the push/pull broke; the transaction is rolled back
 *   SNAPSHOT_INTEGRITY  a pulled snapshot does not match its recorded size or
 *                    SHA-256, so it is refused and the local save is untouched
 *   TLS_FAILED       the certificate is not trusted, does not cover the host,
 *                    or the server refuses TLS; never retried in plaintext
 *   NO_CRYPTO        safeStorage is unavailable, so the password cannot be kept
 */

class DbError extends Error {
  constructor(code, message, detail) {
    super(message);
    this.name = 'DbError';
    this.code = code;
    this.detail = detail || '';
  }

  /** The shape that crosses IPC: no stack, no driver internals. */
  toJSON() {
    return { ok: false, code: this.code, error: this.message };
  }
}

/** Common MySQL error numbers → our codes. Anything else stays SYNC_FAILED. */
const ER = {
  ACCESS_DENIED: 1045,
  BAD_DB: 1049,
  UNKNOWN_DB: 1049,
  NO_SUCH_TABLE: 1146,
  HOST_NOT_PRIVILEGED: 1130,
  CONN_COUNT: 1040,
};

function normalize(err, fallback = 'SYNC_FAILED') {
  if (err instanceof DbError) return err;

  const code = err && (err.code || '');
  const errno = err && (err.errno || 0);
  const detail = [code, errno, err && err.sqlState].filter(Boolean).join(' / ');

  if (errno === ER.ACCESS_DENIED || code === 'ER_ACCESS_DENIED_ERROR') {
    return new DbError('AUTH_FAILED', 'MySQL rejected the user or password.', detail);
  }
  if (errno === ER.BAD_DB || code === 'ER_BAD_DB_ERROR') {
    return new DbError('NO_DATABASE', 'That database does not exist.', detail);
  }
  if (
    code === 'ECONNREFUSED' ||
    code === 'ETIMEDOUT' ||
    code === 'ENOTFOUND' ||
    code === 'EHOSTUNREACH' ||
    errno === ER.CONN_COUNT ||
    /^(PROTOCOL_|HANDSHAKE_)/.test(code)
  ) {
    return new DbError('UNREACHABLE', 'The MySQL server did not answer.', detail);
  }
  // A certificate the system does not trust, a hostname the certificate does
  // not cover, or a server that will not do TLS at all. These must never be
  // answered by retrying without TLS — the connection simply fails.
  if (
    /^ERR_TLS_/.test(code) ||
    /SELF_SIGNED_CERT/.test(code) ||
    /^UNABLE_TO_(VERIFY|GET)_/.test(code) ||
    /CERT_(HAS_EXPIRED|NOT_YET_VALID)/.test(code) ||
    /does not support secure connection/i.test(String((err && err.message) || ''))
  ) {
    return new DbError(
      'TLS_FAILED',
      'The MySQL server could not be reached over a verified TLS connection.',
      detail,
    );
  }
  return new DbError(fallback, err && err.message ? err.message : 'Database error.', detail);
}

module.exports = { DbError, normalize, ER };
