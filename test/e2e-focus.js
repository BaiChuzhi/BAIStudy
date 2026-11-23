'use strict';

/**
 * e2e-focus.js — end-to-end check of the real focus lock path:
 * main-process kiosk window, timer ticks, hold-to-give-up release.
 *
 * Run: npx electron test/e2e-focus.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const { app } = require('electron');
const { storePath: waitStorePath } = require('./helpers/store-path');

/* ------------------------------------------------------------------ */
/* Test isolation                                                      */
/* ------------------------------------------------------------------ */
/**
 * Redirect the Electron/Chromium profile to a throw-away directory.
 *
 * This MUST happen BEFORE `require('../main.js')`:
 *   - main.js takes the single-instance lock at require time and that lock
 *     is keyed on the userData path, so redirecting afterwards would still
 *     leave every test contending for the shared %APPDATA% profile;
 *   - main.js resolves the data file lazily (`dataFile()` is a function),
 *     so a redirect before the `ready` event redirects the data file too.
 *
 * Without this the test wrote `luma-data.json` into the shared profile
 * (onboarded=true, focus sessions, background) — a real P0.
 */
const USER_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-focus-'));
app.setPath('userData', USER_DATA);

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
    await wait(2200);
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) {
      console.log('FAIL  no window');
      app.exit(1);
      return;
    }

    const js = (code) => win.webContents.executeJavaScript(code);

    /* ---- 1. isolation: the store must live in the throw-away profile ---- */
    const storePath = await waitStorePath(js);
    const expectedPath = path.join(USER_DATA, 'luma-data.json');
    check(
      'store path is redirected into the throw-away profile',
      storePath === expectedPath,
      `got=${storePath}`,
    );
    check(
      'throw-away profile is outside the shared APPDATA profile',
      !String(storePath).startsWith(path.join(process.env.APPDATA || '', 'Electron')),
      `userData=${USER_DATA}`,
    );

    /* ------------------------------ 2. start ------------------------------ */

    await js(
      "document.getElementById('onboard-begin') ? document.getElementById('onboard-begin').click() : null",
    );
    await wait(600);
    await js("App.go('focus')");
    await wait(600);
    await js("document.querySelector('#start-focus').click()");
    await wait(1500);

    const started = {
      kiosk: win.isKiosk(),
      alwaysOnTop: win.isAlwaysOnTop(),
      fullscreen: win.isFullScreen(),
      overlayVisible: await js("!document.getElementById('lock').hidden"),
      timeText: await js("document.getElementById('lock-time').textContent"),
      state: await js('JSON.stringify(window.FocusLock.active)'),
    };
    console.log('after start =>', JSON.stringify(started));

    check('focus lock puts the window in kiosk mode', started.kiosk === true);
    check('focus lock keeps the window always on top', started.alwaysOnTop === true);
    check('focus lock goes fullscreen', started.fullscreen === true);
    check('lock overlay becomes visible', started.overlayVisible === true);
    check(
      'lock overlay shows a mm:ss countdown',
      /^\d{2}:\d{2}$/.test(String(started.timeText).trim()),
      String(started.timeText),
    );
    check('focus lock reports itself active', started.state === 'true', started.state);

    /* ------------------------------ 3. ticking ---------------------------- */

    await wait(1600);
    const ticked = await js("document.getElementById('lock-time').textContent");
    console.log('tick moved =>', ticked);
    check(
      'the countdown ticks down',
      String(ticked) !== String(started.timeText),
      `${started.timeText} -> ${ticked}`,
    );

    /* -------------------------- 4. close is refused ----------------------- */

    win.close();
    await wait(500);
    const survived = !win.isDestroyed();
    console.log('close blocked =>', survived);
    check('closing the window is refused while locked', survived === true);

    /* ------------------------------ 5. give up ---------------------------- */

    await js('window.FocusLock.giveUp()');
    await wait(900);
    const released = {
      kiosk: win.isKiosk(),
      alwaysOnTop: win.isAlwaysOnTop(),
      overlayHidden: await js("document.getElementById('lock').hidden"),
    };
    console.log('after give up =>', JSON.stringify(released));

    check('giving up leaves kiosk mode', released.kiosk === false);
    check('giving up drops always-on-top', released.alwaysOnTop === false);
    check('giving up hides the lock overlay', released.overlayHidden === true);

    /* ------------- 6. the run really wrote into the temp profile --------- */
    check(
      'the run persisted its data into the throw-away profile',
      fs.existsSync(expectedPath),
      expectedPath,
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
