'use strict';

/**
 * `window.Store.path` is filled by the first `store.load()` round-trip, so it
 * is empty for a moment after the window opens. That moment is invisible on a
 * warm machine and very visible on the CI runner, where three suites read it
 * before it landed. Worse than a flaky red: an empty string satisfied the
 * "not under %APPDATA%\Electron" half of the isolation check, so one of the
 * two assertions passed for the wrong reason.
 *
 * The wait was 6 s, which the 2-core CI runner still missed (2026-11-28: the
 * focus suite booted for 16 s before the path arrived). Booting the window is
 * the slow part, not the round-trip, so the ceiling is generous.
 *
 * Poll until the value arrives instead of betting on a fixed sleep.
 *
 * @param {(code: string) => Promise<any>} js the suite's executeJavaScript
 * @param {number} [timeout] how long to wait, default 20 s
 * @returns {Promise<string>} the store path, or '' if it never arrived
 */
async function storePath(js, timeout = 20000) {
  const deadline = Date.now() + timeout;
  let value = await js('window.Store.path');
  while (!value && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    value = await js('window.Store.path');
  }
  return value;
}

module.exports = { storePath };
