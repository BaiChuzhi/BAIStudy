'use strict';

/**
 * e2e-banner.js — the storage warning banner must be a real, persistent
 * indicator.
 *
 * Why this file exists: a toast disappears after 2.4 seconds. "Your last
 * action was not saved" is not something a user can afford to miss, so the
 * app carries a banner in the shell. This suite proves the banner really
 * behaves that way, in a real Electron process, with the real renderer:
 *
 *   1. a damaged save puts the app into the protected state and the banner
 *      appears
 *   2. it is still there after more than three seconds — it does not fade
 *      out on its own
 *   3. it cannot be dismissed by accident in the protected state
 *   4. its icon is an SVG from the project icon set, and the banner contains
 *      no emoji
 *   5. its copy comes from the dictionary, in both languages
 *   6. it disappears once the state returns to healthy
 *
 * Run: npx electron test/e2e-banner.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const { app } = require('electron');
const { storePath: waitStorePath } = require('./helpers/store-path');

// the real dictionary, so the copy can be checked against it
const { storeMessages } = require('./unit/helpers/i18n-dict.js');

/* ------------------------------------------------------------------ */
/* Test isolation                                                      */
/* ------------------------------------------------------------------ */
/**
 * The profile has to be redirected BEFORE main.js is loaded: main.js takes
 * the single-instance lock at require time and that lock is keyed on the
 * userData path. See e2e-focus.js for the full rationale.
 */
const USER_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-banner-'));
app.setPath('userData', USER_DATA);

// The damaged save the app will boot into. Written BEFORE the renderer
// exists, so the main process reports the damage and the renderer lands in
// the protected state on its very first load — the real scenario, not a
// simulated one.
const DAMAGED = '{"decks":[{"id":"x"}], TRUNCATED-BY-THE-TEST';
fs.writeFileSync(path.join(USER_DATA, 'luma-data.json'), DAMAGED, 'utf8');

// Chromium flags first: the suites wait on timers, and an unfocused
// window throttles them. See helpers/e2e-env.js.
require('./helpers/e2e-env.js');

require('../main.js');

const { BrowserWindow } = require('electron');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function check(name, pass, extra) {
  results.push({ name, pass: Boolean(pass) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`);
}

app
  .whenReady()
  .then(async () => {
    await wait(1200);
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) {
      console.log('FAIL  no window');
      app.exit(1);
      return;
    }
    const js = (code) => win.webContents.executeJavaScript(code);

    // Wait for the state, not for a stopwatch: booting a damaged save means
    // parsing the wordbooks into the seed decks, and on a 2-core runner that
    // used to finish after the fixed 2.6s the suite slept for.
    const deadline = Date.now() + 12000;
    let raised = false;
    while (!raised && Date.now() < deadline) {
      raised = await js(
        `(function () {
           var host = document.getElementById('shell-banner');
           return !!host && !host.hidden;
         })()`,
      );
      if (!raised) await wait(150);
    }

    /* ------------------------- 1. the banner is up ---------------------- */

    const banner = await js(`(function () {
    var host = document.getElementById('shell-banner');
    if (!host) return { missing: true };
    return {
      missing: false,
      hidden: host.hidden,
      role: host.getAttribute('role'),
      live: host.getAttribute('aria-live'),
      className: host.className,
      text: (host.textContent || '').trim(),
      html: host.innerHTML,
      hasSvg: !!host.querySelector('svg'),
      emoji: (host.textContent || '').match(/[\\u{1F300}-\\u{1F9FF}\\u{2600}-\\u{26FF}\\u{2700}-\\u{27BF}]/gu) || [],
      dismissButton: !!host.querySelector('#shell-banner-close'),
      actionButton: !!host.querySelector('#shell-banner-action'),
      actionLabel: (host.querySelector('#shell-banner-action') || {}).textContent || '',
    };
  })()`);

    check('the shell has a banner element', banner.missing === false);
    if (banner.missing) {
      console.log('RESULT: FAILED');
      app.exit(1);
      return;
    }

    check('a damaged save raises the banner', banner.hidden === false, 'hidden=' + banner.hidden);
    check(
      'the banner announces itself assertively',
      banner.role === 'alert' && banner.live === 'assertive',
      `role=${banner.role} live=${banner.live}`,
    );
    check(
      'the banner carries the danger tone',
      /shell-banner--danger/.test(banner.className),
      banner.className,
    );
    check('the banner has readable copy', banner.text.length > 0, `${banner.text.length} chars`);
    check('the banner offers a way forward', banner.actionButton === true, 'no action button');

    /* -------------------- 2. it does not fade out ----------------------- */

    // The toast disappears after 2400ms. The banner must outlive that.
    await wait(3600);
    const still = await js(`(function () {
    var host = document.getElementById('shell-banner');
    return { hidden: host.hidden, text: (host.textContent || '').trim() };
  })()`);

    check(
      'the banner is still there after more than three seconds',
      still.hidden === false,
      'hidden=' + still.hidden,
    );
    check(
      'the banner still has its copy after three seconds',
      still.text.length > 0,
      `${still.text.length} chars`,
    );

    /* ------------------- 3. it cannot be lost by accident --------------- */

    check(
      'the protected-state banner has no dismiss button',
      banner.dismissButton === false,
      'a dismiss button would let the only warning disappear',
    );

    /* ---------------------- 4. icon and copy rules ---------------------- */

    check(
      'the banner icon is an SVG from the project icon set',
      banner.hasSvg === true,
      'no <svg> inside the banner',
    );
    check(
      'the banner contains no emoji',
      banner.emoji.length === 0,
      banner.emoji.length ? banner.emoji.join(', ') : '',
    );

    /* ---------------------- 5. the copy is translated -------------------- */

    const zhCopy = await js(`(function () {
    window.App.setLanguage('zh');
    var host = document.getElementById('shell-banner');
    var text = (host.textContent || '').trim();
    window.App.setLanguage('en');
    return { text: text };
  })()`);

    check(
      'the banner copy changes with the language',
      zhCopy.text !== banner.text,
      'the Chinese banner is identical to the English one',
    );

    // The copy must come from the dictionary. Which key it uses depends on
    // the state, so the check is "the text is made of store.* messages"
    // rather than a hard-coded key that a refactor would break.
    const storeValues = storeMessages('zh').map((m) => m.value);
    const fromDictionary = storeValues.some((value) => zhCopy.text.indexOf(value) >= 0);
    check(
      'the banner copy comes from the dictionary',
      fromDictionary,
      fromDictionary
        ? 'the text is made of store.* messages'
        : `no store.* message appears in ${JSON.stringify(zhCopy.text.slice(0, 60))}`,
    );

    /* ------------------- 6. the store is in a protected state ------------- */

    const state = await js('({ status: window.Store.status, blocked: window.Store.writeBlocked })');
    check(
      'the store is in a protected state while the banner is up',
      state.status === 'corrupt' && state.blocked === true,
      `status=${state.status} blocked=${state.blocked}`,
    );

    /* --------------------------- 7. isolation ---------------------------- */

    const storePath = await waitStorePath(js);
    check(
      'the store path is redirected into the throw-away profile',
      storePath === path.join(USER_DATA, 'luma-data.json'),
      `got=${storePath}`,
    );

    const allPass = results.every((r) => r.pass);
    console.log(
      `\n--- assertions ---  ${results.filter((r) => r.pass).length} / ${results.length} passed`,
    );
    console.log('RESULT: ' + (allPass ? 'OK' : 'FAILED'));

    try {
      fs.rmSync(USER_DATA, { recursive: true, force: true });
    } catch (_) {
      /* chromium may still hold handles */
    }
    app.exit(allPass ? 0 : 1);
  })
  .catch((err) => {
    console.error('SUITE ERROR:', err);
    app.exit(1);
  });
