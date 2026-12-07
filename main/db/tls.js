'use strict';

/**
 * One TLS decision for every connection this app opens to MySQL.
 *
 * There used to be three connection paths — the probe, the shared pool and the
 * migration connection — and each built its own options object. None of them
 * set `ssl`, so every connection was plaintext no matter how far away the
 * server was, and the three could not be made to agree because they did not
 * share code.
 *
 * The policy here is deliberately small:
 *
 *   required  (default)  TLS with certificate and hostname verification. A
 *                        server that cannot present a trusted certificate
 *                        fails — it is never retried in plaintext.
 *   disabled             plaintext, and ONLY because the user chose it in
 *                        Settings (or set BAI_DB_TLS=disabled for a headless
 *                        run). Nothing falls back to this mode on its own:
 *                        an automatic fallback would make a downgrade
 *                        invisible, which is exactly what the default prevents.
 *
 * `rejectUnauthorized` is never turned off here. "Encrypted but not verified"
 * accepts any certificate, including one presented by whatever sits on the
 * wire, so it would be a second silent downgrade rather than a middle ground.
 */

const MODES = ['required', 'disabled'];
const DEFAULT = 'required';

/**
 * Anything that is not an explicit, known mode is the default. A typo in an
 * env var must not quietly turn encryption off — `off`, `none` and
 * `plaintext` are deliberately NOT accepted as aliases, because a value that
 * silently disables encryption is exactly the downgrade this policy exists to
 * prevent. Plaintext takes the one unambiguous word `disabled`.
 */
function normalizeMode(value) {
  const mode = String(value === undefined || value === null ? '' : value)
    .trim()
    .toLowerCase();
  return MODES.includes(mode) ? mode : DEFAULT;
}

/**
 * The driver options for one connection.
 *
 * @param {{tls?: string}} c the connection settings
 * @returns {object} `{ssl: {...}}` for a verified TLS connection, `{}` for the
 *   explicitly chosen plaintext mode
 */
function tlsOptions(c) {
  const mode = normalizeMode(c && c.tls);
  if (mode === 'disabled') return {};
  return { ssl: { rejectUnauthorized: true } };
}

/** Is this connection going out in the clear? Used for the warning in the UI. */
const isPlaintext = (c) => normalizeMode(c && c.tls) === 'disabled';

module.exports = { tlsOptions, normalizeMode, isPlaintext, MODES, DEFAULT };
