'use strict';

/**
 * e2e-modules.js — end-to-end checks for the modular shell:
 * the kernel registry, the Learning Hub, the Micro module and the
 * Companion. Boots the real main.js with a throw-away userData dir.
 *
 * Run: npx electron test/e2e-modules.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');

const { app, BrowserWindow } = require('electron');

// Redirect the profile BEFORE main.js is loaded: main.js takes the
// single-instance lock at require time and that lock is keyed on the
// userData path, so a later redirect would still leave every test
// contending for the shared %APPDATA% profile. See e2e-focus.js.
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-mod-')));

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
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`);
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
  win.webContents.on('render-process-gone', (_e, d) =>
    errors.push('renderer gone: ' + JSON.stringify(d)),
  );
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
  // Electron throttles timers in an unfocused/occluded window, so timer-driven
  // UI (the micro countdown, the companion's 200ms search debounce) can land
  // anywhere from 200ms to 1.2s later. Poll instead of guessing a delay.
  // one shared, diagnostic wait — see helpers/wait.js
  const waitFor = makeWaitFor(read, wait, { defaultMs: 3000 });
  const shot = async (name) => {
    // the compositor keeps a stale layer for the overlay we just hid; a forced
    // repaint before capture makes the screenshot match the DOM
    await win.webContents.executeJavaScript(
      "(function(){var r=document.documentElement.style;r.setProperty('--repaint','1');" +
        "document.body.offsetHeight;r.removeProperty('--repaint');})()",
    );
    await win.webContents.capturePage();
    await wait(240);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
    console.log('shot:', name);
  };

  try {
    await wait(1800);
    // first boot writes the data file, so the overlay can appear a beat after
    // the window does; wait for it instead of racing it
    if (await waitFor(`!document.getElementById('onboarding').hidden`, 4000)) {
      await act(`document.getElementById('onboard-begin').click()`);
      await waitFor(`document.getElementById('onboarding').hidden`, 2000);
    }
    await wait(400);

    /* ------------------------ 1. kernel registry ------------------------ */

    const reg = await read(`({
      ids: window.Luma.list().map(function (m) { return m.id; }),
      dup: window.Luma.list().length !== new Set(window.Luma.list().map(function (m) { return m.id; })).size,
      nav: window.Luma.list({ surface: 'nav' }).map(function (m) { return m.id; }),
    })`);
    const expectIds = [
      'home',
      'hub',
      'lobby',
      'study',
      'micro',
      'focus',
      'play',
      'courses',
      'companion',
      'stats',
      'settings',
      'credential',
      'bootcamp',
      'challenge',
      'blended',
      'flipped',
      'pbl',
      'competency',
      'scenario',
      'media',
      'studio',
      'import',
      'lesson',
      'live',
      'dictation',
      'contrast',
    ];
    check('kernel registers 26 modules', reg.ids.length === 26 && !reg.dup, reg.ids.join(','));
    check(
      'registry ids match the contract',
      expectIds.every((id) => reg.ids.includes(id)),
    );
    check('nav surface has 10 entries', reg.nav.length === 10, reg.nav.join(','));
    check(
      'every module declares mount+unmount',
      await read(
        `window.Luma.list().every(function (m) { return typeof m.mount === 'function' && typeof m.unmount === 'function'; })`,
      ),
    );

    /* ------------------------------ 2. nav ------------------------------ */

    const nav = await read(`({
      items: document.querySelectorAll('#nav [data-route]').length,
      captions: document.querySelectorAll('#nav .nav__caption').length,
      badge: (document.querySelector('[data-badge="study"]') || {}).textContent,
      badgeVisible: document.querySelector('[data-badge="study"]') && !document.querySelector('[data-badge="study"]').hidden,
    })`);
    check('nav renders 10 items', nav.items === 10, 'items=' + nav.items);
    check('nav has 4 group captions', nav.captions === 4, 'captions=' + nav.captions);
    check(
      'study badge shows due count',
      nav.badgeVisible && nav.badge === '28',
      'badge=' + nav.badge,
    );
    await shot('mod-01-home');

    /* --------------------------- 3. the hub ----------------------------- */

    await act(`App.go('hub')`);
    await wait(700);
    const hub = await read(`({
      cards: document.querySelectorAll('#hub-grid .hub-card').length,
      cats: document.querySelectorAll('#hub-cats .chip').length,
      live: document.querySelectorAll('#hub-grid .pill.is-live').length,
      beta: document.querySelectorAll('#hub-grid .pill.is-beta').length,
      soon: document.querySelectorAll('#hub-grid .pill.is-soon').length,
    })`);
    check('hub lists all 27 capabilities', hub.cards === 27, 'cards=' + hub.cards);
    check('hub has 5 category chips', hub.cats === 5, 'cats=' + hub.cats);
    check(
      'status pills split 16 live / 3 beta / 8 soon',
      hub.live === 16 && hub.beta === 3 && hub.soon === 8,
      `live=${hub.live} beta=${hub.beta} soon=${hub.soon}`,
    );

    // phase-2 modules are reachable from the hub but stay out of the nav
    await act(`document.querySelector('[data-status="planned"]').click()`);
    await wait(700);
    check(
      'planned filter narrows the hub to 8 cards',
      (await read(`document.querySelectorAll('#hub-grid .hub-card').length`)) === 8,
    );
    await act(`document.querySelector('[data-status="all"]').click()`);
    await wait(600);
    check(
      'all filter restores 27 cards',
      (await read(`document.querySelectorAll('#hub-grid .hub-card').length`)) === 27,
    );

    // roadmap sheet for a planned capability
    await act(`document.querySelector('[data-entry="immersive"]').click()`);
    await wait(500);
    const sheet = await read(`({
      open: document.getElementById('modal-root').classList.contains('is-open'),
      items: document.querySelectorAll('#modal-root .roadmap__list li').length,
      title: (document.querySelector('#modal-root .modal__head h3') || {}).textContent || '',
    })`);
    check('planned entry opens a roadmap sheet', sheet.open);
    check('roadmap lists 3 plan items', sheet.items === 3, 'items=' + sheet.items);
    check('sheet title names the capability', /Immersive/i.test(sheet.title), sheet.title);
    await shot('mod-02-roadmap');

    // live entry jumps straight to its module
    await act(`window.UI.closeModal(); document.querySelector('[data-entry="game"]').click()`);
    await wait(800);
    check(
      'live entry navigates to its module',
      await read(`!!(window.Luma.get('play') && document.querySelector('.gw-stage'))`),
    );
    await shot('mod-03-hub-jump');

    /* ----------------------------- 4. micro ----------------------------- */

    await act(`App.go('micro')`);
    await wait(600);
    const setup = await read(`({
      lens: document.querySelectorAll('#micro-len .chip').length,
      decks: document.querySelectorAll('#micro-deck .chip').length,
      startEnabled: !document.getElementById('micro-go').disabled,
    })`);
    check('micro setup offers 3 lengths', setup.lens === 3, 'lens=' + setup.lens);
    check('micro setup offers all decks + 3 builtin', setup.decks === 4, 'decks=' + setup.decks);
    check('micro can start with the seed decks', setup.startEnabled);
    await shot('mod-04-micro-setup');

    await act(`document.getElementById('micro-go').click()`);
    await wait(500);
    const run = await read(`({
      front: document.getElementById('micro-front').textContent,
      backHidden: document.getElementById('micro-back').hidden,
      gradesHidden: document.getElementById('micro-grades').hidden,
      time: document.getElementById('micro-time').textContent,
    })`);
    check('session shows a card front', run.front.length > 0, 'front=' + run.front);
    check('back and grades start hidden', run.backHidden && run.gradesHidden);
    const ticking = await waitFor(
      `(function(){var el=document.getElementById('micro-time');return !!el && el.textContent!=='--:--';})()`,
    );
    const shown = await read(`(document.getElementById('micro-time') || {}).textContent || ''`);
    check('countdown is running', ticking, shown);
    await shot('mod-05-micro-card');

    const before = await read(`(function(){
      var pool = window.Quiz.poolFrom(window.Store.data.decks);
      var c = pool.filter(function (x) { return x.front === document.getElementById('micro-front').textContent; })[0];
      return { id: c && c.id, interval: c && c.interval };
    })()`);
    await act(`document.getElementById('micro-card').click()`); // reveal
    await wait(300);
    const revealed = await read(`({
      back: document.getElementById('micro-back').textContent,
      gradesShown: !document.getElementById('micro-grades').hidden,
    })`);
    check('reveal shows the meaning', revealed.back.length > 0 && revealed.gradesShown);
    await shot('mod-06-micro-reveal');

    await act(`document.querySelector('[data-g="good"]').click()`);
    await wait(400);
    const after = await read(`(function(){
      var pool = window.Quiz.poolFrom(window.Store.data.decks);
      var c = pool.filter(function (x) { return x.id === '${before.id ? before.id : ''}'; })[0];
      return c ? { interval: c.interval, reps: c.reps } : null;
    })()`);
    check(
      'grading schedules the next review',
      after && after.interval >= 1 && after.reps >= 1,
      JSON.stringify(after),
    );

    // leave mid-session, come back: must land on setup, no timers left
    await act(`App.go('hub')`);
    await wait(300);
    await act(`App.go('micro')`);
    await wait(400);
    check('re-entering micro lands on setup', await read(`!!document.getElementById('micro-go')`));

    /* --------------------------- 5. companion --------------------------- */

    await act(`App.go('companion')`);
    await wait(600);
    const comp = await read(`({
      plan: document.querySelectorAll('.comp-plan__item').length,
      streak: (document.querySelector('.comp-streak') || {}).textContent || '',
      betaPill: !!document.querySelector('.comp-plan .pill.is-beta'),
    })`);
    check('companion builds a plan from real data', comp.plan >= 3, 'items=' + comp.plan);
    check('companion is labelled as a local beta', comp.betaPill);
    check(
      'plan includes the streak line',
      /streak|连续|Plant today/.test(comp.streak),
      comp.streak.trim(),
    );
    await shot('mod-07-companion');

    await act(
      `var q = document.getElementById('comp-q'); q.value = 'contrast'; q.dispatchEvent(new Event('input'));`,
    );
    await waitFor(`document.querySelectorAll('.comp-hit').length > 0`);
    const hits = await read(`({
      n: document.querySelectorAll('.comp-hit').length,
      first: (document.querySelector('.comp-hit__front') || {}).textContent || '',
    })`);
    check(
      'lookup finds the matching card',
      hits.n >= 1 && hits.first === 'contrast',
      'hits=' + hits.n,
    );
    await shot('mod-08-companion-ask');

    /* ------------------ 6. language switch & lifecycle ------------------ */

    await act(`App.setLanguage('zh'); App.go('hub')`);
    await wait(800);
    const zh = await read(`({
      hub: (document.querySelector('#hub-search') || {}).placeholder || '',
      navHub: (document.querySelector('[data-route="hub"] .nav__label') || {}).textContent || '',
    })`);
    check('zh applies to hub chrome', zh.hub.indexOf('搜索') >= 0, zh.hub);
    check('zh applies to nav', zh.navHub === '学习中心', zh.navHub);
    await shot('mod-09-zh-hub');

    // rapid module switching must stay clean
    await act(
      `App.go('study'); App.go('hub'); App.go('micro'); App.go('companion'); App.go('home');`,
    );
    await wait(900);
    check(
      'rapid switching leaves the home view mounted',
      await read(`window.Luma.get('home') && !!document.querySelector('.hero')`),
    );

    const errReport = await read(`window.__e2eErrors ? window.__e2eErrors : []`);
    const allPass = results.every((r) => r.pass);
    console.log(
      `\n--- assertions ---  ${results.filter((r) => r.pass).length} / ${results.length} passed`,
    );
    console.log('--- console errors ---');
    console.log(errors.length || errReport.length ? [...errors, ...errReport].join('\n') : 'none');
    console.log('RESULT: ' + (allPass && !errors.length ? 'OK' : 'FAILED'));
    setTimeout(() => app.exit(allPass && !errors.length ? 0 : 1), 300);
  } catch (err) {
    console.error('SUITE ERROR:', err);
    app.exit(1);
  }
});
