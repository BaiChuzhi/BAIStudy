'use strict';

/**
 * e2e-features.js — checks the three newer capabilities end to end:
 *   1. custom wallpaper (data URL) reaches shell / lock / welcome layers
 *   2. media pause probe (Windows SMTC via PowerShell) returns a status
 *   3. free-form lock length (e.g. 7 minutes) is honoured by the main timer
 * Run: npx electron test/e2e-features.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const { app } = require('electron');

/* ------------------------------------------------------------------ */
/* Test isolation — see the note in e2e-focus.js. The redirect has to   */
/* happen before main.js is required, otherwise the single-instance     */
/* lock and the data file still point at the shared %APPDATA% profile.  */
/* ------------------------------------------------------------------ */
const USER_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-features-'));
app.setPath('userData', USER_DATA);

// Chromium flags first: the suites wait on timers, and an unfocused
// window throttles them. See helpers/e2e-env.js.
require('./helpers/e2e-env.js');

require('../main.js');

const { BrowserWindow } = require('electron');

const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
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
    const shot = async (name) => {
      await win.webContents.capturePage();
      await wait(300);
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
      console.log('shot:', name);
    };

    /* ---- 1. isolation: this run must not touch the shared profile ---- */
    // `Store.path` is filled by the first `store.load()` round-trip, so it is
    // empty until that resolves. A fixed sleep raced it on a slow runner (the
    // read came back ""), which made the isolation check meaningless there.
    let storePath = await js('window.Store.path');
    for (let i = 0; i < 60 && !storePath; i += 1) {
      await wait(100);
      storePath = await js('window.Store.path');
    }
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

    await js(
      "document.getElementById('onboard-begin') ? document.getElementById('onboard-begin').click() : null",
    );
    await wait(500);

    // 1) media probe — opt-in only, because a successful probe pauses real playback
    const probeMedia = process.argv.includes('--media');
    const mediaStatus = probeMedia ? await js('window.luma.focus.probeMedia()') : 'SKIPPED';
    console.log('media probe =>', mediaStatus);
    check(
      'media probe is opt-in and reports a known status',
      ['SKIPPED', 'PAUSED', 'IDLE', 'NOSESSION', 'UNAVAILABLE'].includes(mediaStatus),
      String(mediaStatus),
    );

    // keep the rest of the run silent
    await js('window.Store.data.settings.pauseMedia = false; window.Store.save(true)');
    check(
      'pauseMedia=false is persisted into the throw-away profile',
      await js('window.Store.data.settings.pauseMedia === false'),
    );

    // 2) free-form duration ------------------------------------------------
    await js("App.go('focus')");
    await wait(400);
    await js(
      "document.querySelector('#focus-minutes').value = '7'; document.querySelector('#focus-minutes').dispatchEvent(new Event('change'))",
    );
    await wait(200);
    const ring = await js("document.getElementById('setup-time').textContent");
    console.log('setup ring =>', ring);
    check('the setup ring reflects the typed duration', /7/.test(String(ring)), String(ring));
    await js("document.querySelector('#start-focus').click()");
    await wait(1200);
    const state = await js('window.luma.focus.state().then(s => JSON.stringify(s))');
    console.log('focus state =>', state);
    const parsed = JSON.parse(state);
    console.log('duration minutes =>', Math.round(parsed.total / 60000));
    check(
      'the main-process timer honours the free-form duration',
      parsed.total === 7 * 60 * 1000,
      `total=${parsed.total} expected=${7 * 60 * 1000}`,
    );
    check('the lock is running', parsed.active === true);
    await js(
      "document.getElementById('lock-meta').textContent = '" +
        (mediaStatus === 'UNAVAILABLE' ? 'Media control unavailable' : 'Other playback paused') +
        "'",
    );
    await shot('F1-lock-custom-length');
    await js('window.FocusLock.giveUp()');
    await wait(800);

    // 3) custom wallpaper --------------------------------------------------
    await js(`
    (function(){
      const c = document.createElement('canvas');
      c.width = 1200; c.height = 800;
      const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 1200, 800);
      g.addColorStop(0, '#f3e9dc'); g.addColorStop(0.5, '#dfe7dd'); g.addColorStop(1, '#cfdde4');
      x.fillStyle = g; x.fillRect(0, 0, 1200, 800);
      x.fillStyle = 'rgba(124,139,126,0.45)';
      x.beginPath(); x.arc(300, 520, 220, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.55)';
      x.beginPath(); x.arc(880, 300, 160, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(178,142,99,0.35)';
      x.beginPath(); x.arc(640, 700, 260, 0, Math.PI * 2); x.fill();
      window.Store.data.settings.background = { custom: c.toDataURL('image/jpeg', 0.82), name: 'test.jpg', dim: 0.5 };
      window.Store.save(true);
      window.App.applyWallpaper();
      App.go('home');
    })()
  `);
    await wait(900);
    await shot('F2-home-wallpaper');

    const layers = await js(`({
    shell: (document.getElementById('wallpaper-img') || {}).style ? document.getElementById('wallpaper-img').style.backgroundImage : '',
    lock: (document.getElementById('lock-bg') || {}).style ? document.getElementById('lock-bg').style.backgroundImage : '',
    welcome: (document.getElementById('onboard-bg') || {}).style ? document.getElementById('onboard-bg').style.backgroundImage : '',
    body: document.body.classList.contains('has-wallpaper'),
    lockClass: document.getElementById('lock').classList.contains('lock--custom'),
    opacity: document.getElementById('wallpaper').style.opacity,
  })`);
    check(
      'the custom wallpaper reaches the shell layer',
      /data:image\/jpeg/.test(layers.shell),
      layers.shell.slice(0, 40),
    );
    check(
      'the custom wallpaper reaches the lock layer',
      /data:image\/jpeg/.test(layers.lock),
      layers.lock.slice(0, 40),
    );
    check(
      'the custom wallpaper reaches the welcome layer',
      /data:image\/jpeg/.test(layers.welcome),
      layers.welcome.slice(0, 40),
    );
    check('the shell switches into wallpaper mode', layers.body === true && layers.opacity === '1');
    check('the lock switches into the custom-wallpaper style', layers.lockClass === true);

    await js("App.go('settings')");
    await wait(700);
    await shot('F3-settings-wallpaper');

    await js("App.go('focus'); document.querySelector('#start-focus').click()");
    await wait(1400);
    await shot('F4-lock-wallpaper');
    await js('window.FocusLock.giveUp()');
    await wait(600);

    // reset so the workspace keeps a clean default look
    await js(
      "window.Store.data.settings.background = { custom:'', name:'', dim:0.58 }; window.Store.save(true); window.App.applyWallpaper();",
    );
    await wait(300);

    const cleared = await js(`({
    shell: document.getElementById('wallpaper-img').style.backgroundImage,
    body: document.body.classList.contains('has-wallpaper'),
    custom: window.Store.data.settings.background.custom,
  })`);
    check(
      'resetting the background falls back to the shipped wallpaper',
      cleared.custom === '' && cleared.body === true && /wallpaper-glass\.jpg/.test(cleared.shell),
      JSON.stringify(cleared),
    );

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
