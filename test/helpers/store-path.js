'use strict';

/**
 * `window.Store.path` is filled by the first `store.load()` round-trip, so it
 * is empty for a moment after the window opens. That moment is invisible on a
 * warm machine and very visible on the CI runner, where three suites read it
 * before it landed. Worse than a flaky red: an empty string satisfied the
 * "not under %APPDATA%\Electron" half of the isolation check, so one of the
 * two assertions passed for the wrong reason.
 *
 * Poll until the value arrives instead of betting on a fixed sleep.
 *
 * @param {(code: string) => Promise<any>} js the suite's executeJavaScript
 * @param {number} [timeout] how long to wait, default 6 s
 * @returns {Promise<string>} the store path, or '' if it never arrived
 */
async function storePath(js, timeout = 6000) {
  const deadline = Date.now() + timeout;
  let value = await js('window.Store.path');
  while (!value && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    value = await js('window.Store.path');
  }
  return value;
}

module.exports = { storePath };
