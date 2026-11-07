'use strict';

/**
 * wait.js — the one way a suite waits for the app.
 *
 * WHY A SHARED HELPER
 * Every suite used to carry its own copy of the same eight-line poll, and
 * every copy was silent when it gave up: the suite said "the class reaches
 * the poll: FAIL" and nothing else. With a load on the machine, the next
 * reader had no idea whether the assertion was wrong, the app was slow, or
 * the wait was too short.
 *
 * This helper keeps the poll, and makes the timeout SAY what it was
 * waiting for, how long it waited, what it last saw, and what the page
 * looked like. A failing wait now carries its own diagnosis.
 *
 * WHY POLLING AND NOT SLEEPING
 * The app's windows are not focused while a suite drives them, and
 * Chromium throttles timers in an unfocused window (see helpers/e2e-env.js
 * — the suites also switch the throttling off, but a poll is still the
 * right shape: it waits for the STATE, not for a guess about the delay).
 *
 * USAGE
 *   const waitFor = makeWaitFor(read, wait, { defaultMs: 4000 });
 *   const ok = await waitFor(`!!document.querySelector('.live-poll')`, 30000,
 *                             'the live poll opens after the segments',
 *                             `({ lines: document.querySelectorAll('.live-line').length })`);
 */

const DEFAULT_POLL_MS = 120;

/**
 * @param {(expr: string) => Promise<any>} read  evaluate an expression in the renderer
 * @param {(ms: number) => Promise<void>} wait  sleep
 * @param {{defaultMs?: number, pollMs?: number}} [options]
 */
function makeWaitFor(read, wait, options) {
  const opts = options || {};
  const defaultMs = opts.defaultMs || 4000;
  const pollMs = opts.pollMs || DEFAULT_POLL_MS;

  return async function waitFor(expr, ms = defaultMs, label = '', stateExpr = '') {
    const started = Date.now();
    let last;

    while (Date.now() - started < ms) {
      last = await read(expr);
      if (last) return true;
      await wait(pollMs);
    }

    // It timed out. Say so, loudly and specifically — a silent timeout is
    // the thing that makes a flaky suite impossible to diagnose.
    const elapsed = Date.now() - started;
    console.log(`  [diagnostic] waitFor gave up after ${elapsed}ms${label ? ' — ' + label : ''}`);
    console.log(`  [diagnostic]   waited for: ${expr}`);
    console.log(`  [diagnostic]   last value: ${JSON.stringify(last)}`);

    if (stateExpr) {
      let state = null;
      try {
        state = await read(stateExpr);
      } catch (err) {
        state = { error: String((err && err.message) || err) };
      }
      console.log(`  [diagnostic]   page state : ${JSON.stringify(state)}`);
    }
    return false;
  };
}

module.exports = { makeWaitFor, DEFAULT_POLL_MS };
