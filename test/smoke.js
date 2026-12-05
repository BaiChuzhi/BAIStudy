'use strict';

/**
 * smoke.js — headless visual smoke test.
 * Boots the real renderer, walks every view, captures screenshots and
 * prints any console error. Run: npx electron test/smoke.js
 */

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

// Even though this suite uses its own IPC stubs and never touches a real
// save, Chromium still builds a profile under the shared APPDATA path.
// Redirect it before any window exists: two Electron instances contending
// for the same profile is what made whole suites die mid-run.
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'luma-smoke-')));

// The opening clip is eight seconds of video in front of every screenshot;
// skip it here (the modules suite re-plays it on demand).
process.env.BAI_SKIP_SPLASH = '1';

const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });

const errors = [];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

ipcMain.handle('store:load', () => null);
ipcMain.handle('store:save', () => ({ ok: true }));
ipcMain.handle('store:path', () => 'memory://luma-data.json');
// The storage panel asks the main process what it could restore from, and
// the settings page can restore or reset. Without these stubs the renderer
// logs "No handler registered" on every visit to the settings view.
ipcMain.handle('store:backups', () => []);
ipcMain.handle('store:restore', () => ({ ok: true }));
ipcMain.handle('store:reset', () => ({ ok: true }));
ipcMain.handle('app:info', () => ({ version: '1.0.0', platform: process.platform }));
ipcMain.handle('win:is-maximized', () => false);
ipcMain.handle('focus:start', (_e, p) => ({
  ok: true,
  totalMs: (p.minutes || 30) * 60000,
  endsAt: Date.now() + 1800000,
}));
ipcMain.handle('focus:give-up', () => ({ ok: true }));
ipcMain.handle('focus:state', () => ({ active: false, endsAt: 0, total: 0 }));
ipcMain.handle('media:probe', () => 'UNAVAILABLE');

// 截图只需要未配置的本地状态，不连接 MySQL 或启动视频渲染。
ipcMain.handle('db:status', () => ({ ok: true, configured: false, connected: false }));
ipcMain.handle('db:courses', () => ({ ok: true, connected: false, courses: [] }));
ipcMain.handle('games:catalog', () => ({
  ok: true,
  connected: false,
  source: 'local',
  games: require('../main/games/manifest').list(),
}));
ipcMain.handle('video:status', () => ({ ok: true, ffmpeg: { ok: false, code: 'NO_FFMPEG' } }));
ipcMain.handle('video:list', () => ({ ok: true, items: [] }));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    show: false,
    frame: false,
    backgroundColor: '#F7F7F5',
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });

  win.webContents.on('console-message', (_e, level, message, line, source) => {
    if (level >= 2) errors.push(`[console] ${message} @${source}:${line}`);
  });
  win.webContents.on('render-process-gone', (_e, d) =>
    errors.push('renderer gone: ' + JSON.stringify(d)),
  );
  win.webContents.on('preload-error', (_e, p, err) => errors.push('preload error: ' + err));

  await win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  await wait(1400);

  const shot = async (name) => {
    // the compositor keeps a stale layer for the overlay we just hid; a forced
    // repaint before capture makes the screenshot match the DOM
    await win.webContents.executeJavaScript(
      "(function(){var r=document.documentElement.style;r.setProperty('--repaint','1');" +
        "document.body.offsetHeight;r.removeProperty('--repaint');})()",
    );
    await win.webContents.capturePage(); // force a frame so pending layout/animations land
    await wait(280);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
    console.log('shot:', name);
  };

  const run = async (label, js, ms) => {
    try {
      await win.webContents.executeJavaScript(js);
    } catch (err) {
      errors.push(`[eval:${label}] ${err.message}`);
    }
    await wait(ms || 700);
    await shot(label);
  };

  await run('01-onboarding', "document.getElementById('onboard-name').value = 'Aria'; null", 500);
  await run('02-home', "document.getElementById('onboard-begin').click()", 900);

  await run('03-study', "App.go('study')");
  await run('04-review', "App.go('study', {mode:'review', deckId:'deck-en'})", 800);
  await run('05-review-back', "document.querySelector('#flashcard').click()", 600);
  await run('06-focus', "App.go('focus')");
  await run(
    '07-lock',
    `
    (function(){
      const lock = document.getElementById('lock');
      lock.hidden = false;
      document.body.classList.add('is-locked');
      document.getElementById('lock-time').textContent = '29:12';
      document.getElementById('lock-progress').style.strokeDasharray = '829';
      document.getElementById('lock-progress').style.strokeDashoffset = '820';
      document.getElementById('lock-task').textContent = 'Chapter 4 · cell respiration';
      document.getElementById('lock-hint').textContent = 'Locked. Breathe.';
    })()
  `,
    900,
  );
  await run(
    '08-play',
    `
    (function(){ document.getElementById('lock').hidden = true; document.body.classList.remove('is-locked'); App.go('play'); })()
  `,
  );
  await run('09-play-map', 'document.querySelector(\'[data-mode="campaign"]\').click(); null', 900);
  await run('10-play-run', 'document.querySelector(\'[data-level="w1-1"]\').click(); null', 2200);
  await run('10b-hub', "App.go('hub')", 900);
  await run('10c-hub-roadmap', 'document.querySelector(\'[data-entry="immersive"]\').click()', 900);
  await run(
    '10d-hub-filter',
    'window.UI.closeModal(); document.querySelector(\'#hub-cats [data-cat="method"]\').click()',
    900,
  );
  await run('10e-micro', "App.go('micro')", 800);
  await run('10f-micro-run', "document.getElementById('micro-go').click(); null", 900);
  await run('10g-companion', "App.go('companion')", 800);
  await run(
    '10h-companion-ask',
    "var q=document.getElementById('comp-q'); q.value='contrast'; q.dispatchEvent(new Event('input')); null",
    900,
  );
  await run('11-stats', "App.go('stats')");
  await run('12-settings', "App.go('settings')");
  await run(
    '12b-settings-focus',
    "var m=document.getElementById('main'); m.style.scrollBehavior='auto'; m.scrollTop=640;",
    800,
  );
  await run('13-settings-zh', "App.setLanguage('zh'); App.go('settings')", 900);
  await run('14-home-zh', "App.go('home')", 800);
  await run(
    '15-dark-focus',
    "window.Store.data.settings.theme='dark'; App.applyTheme(); App.go('focus')",
    900,
  );
  await run('16-dark-home', "App.go('home')", 900);
  await run('16b-dark-play-menu', "App.go('play')", 800);
  await run(
    '17-dark-play',
    `
    document.querySelector('[data-mode="campaign"]').click();
    setTimeout(function () { document.querySelector('[data-level="w1-1"]').click(); }, 120);
    null
  `,
    2300,
  );
  await run('18-dark-hub', "App.go('hub')", 900);
  await run('18b-dark-lobby', "App.go('lobby')", 1400);
  await run('19-dark-micro', "App.go('micro'); document.getElementById('micro-go').click()", 900);
  await run('20-dark-companion', "App.go('companion')", 900);

  // phase-2 programs (dark + zh theme, which is where the theme usually breaks)
  await run('21-credential', "App.go('credential')", 800);
  await run('22-bootcamp', "App.go('bootcamp')", 800);
  await run('23-challenge', "App.go('challenge')", 800);
  await run('24-blended', "App.go('blended')", 800);
  await run('25-flipped', "App.go('flipped')", 800);
  await run('26-pbl', "App.go('pbl')", 800);
  await run('27-competency', "App.go('competency')", 800);
  await run('28-scenario', "App.go('scenario')", 800);
  await run('29-media', "App.go('media')", 800);
  await run('30-studio', "App.go('studio')", 800);
  await run('31-studio-modes', 'document.querySelector(\'[data-tab="modes"]\').click()', 800);
  await run('32-import', "App.go('import')", 800);
  await run('33-lesson', "App.go('lesson')", 800);
  await run('34-live', "App.go('live')", 800);
  await run('35-dictation', "App.go('dictation')", 800);
  await run('36-contrast', "App.go('contrast')", 800);

  console.log('\n--- console errors ---');
  console.log(errors.length ? errors.join('\n') : 'none');

  app.exit(errors.length ? 1 : 0);
});
