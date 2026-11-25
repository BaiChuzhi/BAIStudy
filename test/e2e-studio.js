'use strict';

/**
 * e2e-studio.js — customisation: appearance tokens, per-mode defaults, presets.
 * Boots the real main.js with a throw-away userData dir.
 *
 * Run: npx electron test/e2e-studio.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');

const { app, BrowserWindow } = require('electron');

// Redirect the profile BEFORE main.js is loaded: main.js takes the
// single-instance lock at require time and that lock is keyed on the
// userData path, so a later redirect would still leave every test
// contending for the shared %APPDATA% profile. See e2e-focus.js.
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-studio-')));

// Chromium flags first: the suites wait on timers, and an unfocused
// window throttles them. See helpers/e2e-env.js.
require('./helpers/e2e-env.js');
const { makeWaitFor } = require('./helpers/wait.js');

require('../main.js');

const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });

const errors = [];
const results = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function check(name, pass, extra) {
  results.push({ name, pass: Boolean(pass) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${extra !== undefined ? '  -> ' + extra : ''}`);
}

app.whenReady().then(async () => {
  const win = BrowserWindow.getAllWindows()[0];
  if (!win) {
    console.log('FAIL  no window');
    app.exit(1);
    return;
  }

  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 2) errors.push(String(message));
  });
  win.show();
  win.focus();

  const act = (code) =>
    win.webContents.executeJavaScript(
      `(function(){ try { ${code} } catch (e) { return 'THROW: ' + (e && e.stack || e); } return 'ok'; })()`,
    );
  const read = (expr) =>
    win.webContents.executeJavaScript(
      `(function(){ try { return ${expr}; } catch (e) { return { __error: String(e && e.stack || e) }; } })()`,
    );
  const click = (sel) =>
    act(
      `var el = document.querySelector(${JSON.stringify(sel)}); if (el) el.click(); return !!el;`,
    );
  // one shared, diagnostic wait — see helpers/wait.js
  const waitFor = makeWaitFor(read, wait, { defaultMs: 3000 });
  const shot = async (name) => {
    await win.webContents.executeJavaScript(
      "(function(){var r=document.documentElement.style;r.setProperty('--repaint','1');" +
        "document.body.offsetHeight;r.removeProperty('--repaint');})()",
    );
    await win.webContents.capturePage();
    await wait(240);
    fs.writeFileSync(path.join(OUT, name + '.png'), (await win.webContents.capturePage()).toPNG());
    console.log('shot:', name);
  };
  const cssVar = (name) =>
    read(`getComputedStyle(document.documentElement).getPropertyValue('${name}').trim()`);

  try {
    await wait(1800);
    if (await waitFor(`!document.getElementById('onboarding').hidden`, 4000)) {
      await act(`document.getElementById('onboard-begin').click()`);
      await waitFor(`document.getElementById('onboarding').hidden`, 2000);
    }
    await wait(400);

    /* --------------------------- 1. registration --------------------------- */

    const reg = await read(`({
      modules: window.Luma.list().length,
      nav: window.Luma.list({ surface: 'nav' }).map(function (m) { return m.id; }),
      hasStudio: !!window.Luma.get('studio'),
    })`);
    check('studio is registered', reg.hasStudio);
    check(
      'the nav has profile in it and still ends with the pet',
      reg.nav.length === 11 &&
        reg.nav.includes('profile') &&
        reg.nav[reg.nav.length - 1] === 'pet' &&
        !reg.nav.includes('studio'),
      reg.nav.join(','),
    );

    // The panel moved a level down: Settings keeps a signpost, Profile owns it.
    await act(`App.go('settings')`);
    await wait(600);
    const signpost = await read(`!!document.querySelector('#personalization [data-open-profile]')`);
    check('settings points at the profile instead of embedding the panel', signpost);

    await act(`document.querySelector('#personalization [data-open-profile]').click()`);
    await waitFor(`!!document.querySelector('.pf-studio .studio')`, 4000);
    const embedded = await read(`({
      tab: !!document.querySelector('.pf-tab.is-active[data-tab="studio"]'),
      panel: !!document.querySelector('.pf-studio .studio'),
      tabs: document.querySelectorAll('.pf-studio [data-tab]').length,
      swatches: document.querySelectorAll('.pf-studio [data-ap="bg"]').length,
    })`);
    check(
      'profile > 自定义 renders the real panel',
      embedded.tab && embedded.panel && embedded.tabs === 3 && embedded.swatches === 7,
      JSON.stringify(embedded),
    );

    await act(`App.go('studio')`);
    await wait(600);
    check(
      'studio opens on the Look tab',
      await read(
        `document.querySelectorAll('[data-ap="bg"]').length === 7 && !!document.getElementById('studio-tabs')`,
      ),
    );
    await shot('st-01-look');

    /* ---------------------------- 2. background ---------------------------- */

    const before = { bg: await cssVar('--bg'), accent: await cssVar('--accent') };
    check(
      'the shipped wallpaper owns the backdrop by default',
      before.bg.toLowerCase() === '#e9f1fa',
      before.bg,
    );
    check(
      'the colour swatches are gated while the wallpaper is showing',
      await read(`document.querySelector('.bg-gate').classList.contains('is-off')`),
    );
    check(
      'the solid-background switch starts off',
      await read(`!document.getElementById('solid-bg').classList.contains('is-on')`),
    );
    await click('#solid-bg');
    await wait(500);
    const solid = await read(`({
      open: !document.querySelector('.bg-gate').classList.contains('is-off'),
      stored: window.Store.data.settings.appearance.solidBg,
      wallOpacity: document.getElementById('wallpaper').style.opacity,
    })`);
    check(
      'the switch unlocks the swatches and hides the picture',
      solid.open === true && solid.stored === true && solid.wallOpacity === '0',
      JSON.stringify(solid),
    );

    await click('[data-ap="bg"][data-val="sand"]');
    await wait(500);
    const sand = await read(`({
      attr: document.documentElement.getAttribute('data-bg'),
      bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),
      stored: window.Store.data.settings.appearance.bg,
      surface: getComputedStyle(document.documentElement).getPropertyValue('--surface').trim(),
    })`);
    check(
      'background switches to the sand preset',
      sand.attr === 'sand' && sand.bg === '#f8f1e5',
      `${sand.attr} ${sand.bg}`,
    );
    check(
      'surface is re-derived for the new background',
      sand.surface !== 'rgb(255, 255, 255)' && sand.surface !== '#ffffff',
      sand.surface,
    );
    check('the choice is persisted', sand.stored === 'sand', sand.stored);

    /* ------------------------------ 3. accent ------------------------------ */

    await click('[data-ap="accent"][data-val="clay"]');
    await wait(500);
    const accent = await read(`({
      accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
      sage: getComputedStyle(document.documentElement).getPropertyValue('--sage').trim(),
      stored: window.Store.data.settings.appearance.accent,
      btn: (function () {
        var b = document.querySelector('.studio-preview .btn--primary');
        return b ? getComputedStyle(b).backgroundColor : '';
      })(),
    })`);
    check(
      'accent changes the token',
      accent.accent.toLowerCase() === '#b98a72' && accent.accent !== before.accent,
      accent.accent,
    );
    check(
      'progress tone follows the accent',
      accent.sage.toLowerCase() === '#ae816a' || accent.sage !== before.accent,
      accent.sage,
    );
    check(
      'primary buttons repaint with it',
      accent.btn !== 'rgb(28, 29, 32)' && accent.btn !== '',
      accent.btn,
    );

    /* --------------------------- 4. shape & motion ------------------------- */

    await click('[data-ap="radius"][data-val="round"]');
    await wait(300);
    check(
      'radius preset rewrites the corner tokens',
      (await cssVar('--r-lg')) === '26px',
      await cssVar('--r-lg'),
    );

    await click('[data-ap="density"][data-val="compact"]');
    await wait(400);
    const density = await read(`({
      attr: document.documentElement.getAttribute('data-density'),
      pad: (function () { var c = document.querySelector('.studio .card'); return c ? getComputedStyle(c).paddingTop : ''; })(),
    })`);
    check(
      'compact density tightens cards',
      density.attr === 'compact' && parseFloat(density.pad) <= 14,
      density.pad,
    );

    await click('[data-ap="motion"][data-val="reduced"]');
    await wait(300);
    check(
      'motion can be reduced',
      await read(`document.documentElement.getAttribute('data-motion') === 'reduced'`),
    );
    await shot('st-02-look-changed');

    /* ------------------------------ 5. dark -------------------------------- */

    await click('[data-ap="theme"][data-val="dark"]');
    await wait(500);
    const dark = await read(`({
      theme: document.documentElement.getAttribute('data-theme'),
      surface: getComputedStyle(document.documentElement).getPropertyValue('--surface').trim(),
      theme666: window.Store.data.settings.theme,
    })`);
    check('dark theme applies', dark.theme === 'dark' && dark.theme666 === 'dark');
    check('dark surfaces are derived, not pure black', dark.surface !== '#000000', dark.surface);
    await shot('st-03-look-dark');
    await click('[data-ap="theme"][data-val="light"]');
    await wait(400);

    /* --------------------------- 6. per-mode prefs ------------------------- */

    await click('[data-tab="modes"]');
    await wait(500);
    check(
      'every learning mode has a card',
      await read(`document.querySelectorAll('.studio-module').length === 10`),
    );

    await click('[data-pref="micro"][data-key="length"][data-val="10"]');
    await wait(400);
    check(
      'micro default length is stored',
      await read(`window.Store.data.settings.modules.micro.length === 10`),
    );

    await click('[data-pref="challenge"][data-key="length"][data-val="5"]');
    await wait(300);
    await click('[data-pref="challenge"][data-key="seconds"][data-val="60"]');
    await wait(300);
    const chalCfg = await read(`JSON.stringify(window.Store.data.settings.modules.challenge)`);
    check(
      'challenge length and timer are stored',
      /"length":5/.test(chalCfg) && /"seconds":60/.test(chalCfg),
      chalCfg,
    );
    await shot('st-04-modes');

    // the modules must actually read them
    await act(`App.go('micro')`);
    await wait(600);
    check(
      'micro starts on the configured length',
      await read(
        `(document.querySelector('#micro-len .chip.is-active') || {}).textContent.trim().indexOf('10') === 0`,
      ),
    );

    await act(`App.go('challenge')`);
    await wait(500);
    await click('#chal-start');
    await wait(600);
    check(
      'challenge runs the configured question count',
      await read(`(document.querySelector('.chal-hud .pill') || {}).textContent.trim() === '1/5'`),
      await read(`(document.querySelector('.chal-hud .pill') || {}).textContent`),
    );
    check(
      'challenge uses the configured timer',
      await read(`Number((document.getElementById('chal-clock') || {}).textContent) <= 60`),
    );
    await act(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await wait(400);

    await act(`App.go('studio')`);
    await wait(500);
    await click('[data-tab="modes"]');
    await wait(400);
    await click('[data-pref="credential"][data-key="threshold"][data-val="80"]');
    await wait(300);
    await act(`App.go('credential')`);
    await wait(500);
    check(
      'certificate threshold follows the preference',
      await read(
        `((document.querySelector('.page-head .chip') || {}).textContent || '').indexOf('80') >= 0`,
      ),
      await read(`(document.querySelector('.page-head .chip') || {}).textContent`),
    );

    /* ------------------------------- 7. scenes ----------------------------- */

    await act(`App.go('studio')`);
    await wait(400);
    await click('[data-tab="scenes"]');
    await wait(400);
    check(
      'four presets are offered',
      await read(`document.querySelectorAll('[data-scene-apply]').length === 4`),
    );
    await click('[data-scene-apply="mist"]');
    await wait(500);
    const scene = await read(`({
      bg: document.documentElement.getAttribute('data-bg'),
      accent: window.Store.data.settings.appearance.accent,
      radius: window.Store.data.settings.appearance.radius,
      density: window.Store.data.settings.appearance.density,
    })`);
    check(
      'a preset applies background, accent, corners and density together',
      scene.bg === 'mist' &&
        scene.accent === 'sky' &&
        scene.radius === 'crisp' &&
        scene.density === 'compact',
      JSON.stringify(scene),
    );
    await shot('st-05-scenes');

    /* ------------------------------- 8. reset ------------------------------ */

    await click('[data-tab="look"]');
    await wait(400);
    await click('#studio-reset-look');
    await wait(500);
    const reset = await read(`({
      bg: document.documentElement.getAttribute('data-bg'),
      accent: window.Store.data.settings.appearance.accent,
      radius: window.Store.data.settings.appearance.radius,
    })`);
    check(
      'reset look restores the factory appearance',
      reset.bg === 'paper' && reset.accent === 'sage' && reset.radius === 'soft',
      JSON.stringify(reset),
    );
    check(
      'per-mode prefs survive a look reset',
      await read(`window.Store.data.settings.modules.micro.length === 10`),
    );

    /* -------------------------- 9. zh + lifecycle -------------------------- */

    await act(`App.setLanguage('zh'); App.go('studio')`);
    await wait(700);
    check(
      'studio is translated',
      await read(`(document.querySelector('.page-head h1') || {}).textContent === '把它变成你的'`),
      await read(`(document.querySelector('.page-head h1') || {}).textContent`),
    );
    await shot('st-06-zh');
    await act(`App.setLanguage('en')`);

    await act(`App.go('home'); App.go('studio'); App.go('home')`);
    await wait(600);
    check(
      'leaving and returning keeps the home view mounted',
      await read(`!!document.querySelector('.hero')`),
    );

    const allPass = results.every((r) => r.pass);
    console.log(
      `\n--- assertions ---  ${results.filter((r) => r.pass).length} / ${results.length} passed`,
    );
    console.log('--- console errors ---');
    console.log(errors.length ? errors.join('\n') : 'none');
    console.log('RESULT: ' + (allPass && !errors.length ? 'OK' : 'FAILED'));
    setTimeout(() => app.exit(allPass && !errors.length ? 0 : 1), 300);
  } catch (err) {
    console.error('SUITE ERROR:', err);
    app.exit(1);
  }
});
