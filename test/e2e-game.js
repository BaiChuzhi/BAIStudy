'use strict';

/**
 * e2e-game.js — end-to-end check of Word Garden 2.0 inside the real app.
 * Boots main.js, drives the real DOM, captures screenshots of each screen.
 * Run: npx electron test/e2e-game.js
 *
 * Uses a throw-away userData directory so the real save file is untouched.
 */

const path = require('path');
const fs = require('fs');
const os = require('os');

const { app, BrowserWindow } = require('electron');

// Redirect the profile BEFORE main.js is loaded: main.js takes the
// single-instance lock at require time and that lock is keyed on the
// userData path, so a later redirect would still leave every test
// contending for the shared %APPDATA% profile. See e2e-focus.js.
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-game-')));

// Chromium flags first: the suites wait on timers, and an unfocused
// window throttles them. See helpers/e2e-env.js.
require('./helpers/e2e-env.js');

require('../main.js');

/**
 * Golden score band for the w3-5 bot run: it answers every question as soon
 * as it appears (no misses, combo never breaks). Filled in from the first
 * measured run — design's model predicted 808 for a slower 2.3s cadence, and
 * a faster bot keeps fever alive longer, so the number sits above that.
 */
const W35_EXPECT = [1070, 1100];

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

  // Keep requestAnimationFrame running even if the OS never gives the test
  // window a visible frame — the game clock is the point of this suite.
  if (typeof win.webContents.setBackgroundThrottling === 'function') {
    win.webContents.setBackgroundThrottling(false);
  }
  win.show();
  win.focus();

  /** Run statements, never rejects — returns 'ok' or 'THROW: …'. */
  const act = (code) =>
    win.webContents.executeJavaScript(
      `(function(){ try { ${code} } catch (e) { return 'THROW: ' + (e && e.stack || e); } return 'ok'; })()`,
    );
  /** Evaluate an expression, never rejects. */
  const read = (expr) =>
    win.webContents.executeJavaScript(
      `(function(){ try { return ${expr}; } catch (e) { return { __error: String(e && e.stack || e) }; } })()`,
    );
  const shot = async (name) => {
    await win.webContents.capturePage();
    await wait(240);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, name + '.png'), img.toPNG());
    console.log('shot:', name);
  };
  // A lost window focus auto-pauses the game — resume so taps keep landing.
  const ensureRunning = () =>
    act(`
    var g = window.__wordGarden;
    if (g && g.state.paused) g.resume();`);

  try {
    await wait(1800);
    await act(
      `window.__e2eErrors = []; window.addEventListener('error', function (e) { window.__e2eErrors.push(String(e.message)); });`,
    );
    await act(
      `document.getElementById('onboard-begin') ? document.getElementById('onboard-begin').click() : null`,
    );
    await wait(600);

    /* -------------------------- 1. enter play --------------------------- */

    await act(`App.go('play')`);
    await wait(700);
    const menu = await read(`({
      modes: document.querySelectorAll('[data-mode]').length,
      mascot: !!document.querySelector('.gw-mascot'),
      stage: !!document.querySelector('.gw-stage'),
    })`);
    check('play menu shows 3 modes', menu.modes === 3, 'modes=' + menu.modes);
    check('play menu shows the mascot', menu.mascot);
    check('stage container renders', menu.stage);
    await shot('e2e-01-menu');

    /* ------------------------------ 2. map ------------------------------ */

    await act(`document.querySelector('[data-mode="campaign"]').click();`);
    await wait(600);
    const map = await read(`({
      nodes: document.querySelectorAll('[data-level]').length,
      open: document.querySelectorAll('[data-level]:not([disabled])').length,
      worlds: document.querySelectorAll('.gw-world').length,
      nextLocked: !!document.querySelector('[data-level="w1-2"][disabled]'),
    })`);
    check('map lists all 18 stages', map.nodes === 18, 'nodes=' + map.nodes);
    check('map groups 3 worlds', map.worlds === 3, 'worlds=' + map.worlds);
    check('only w1-1 is open at first', map.open === 1 && map.nextLocked, 'open=' + map.open);
    await shot('e2e-02-map');

    /* ---------------------------- 3. start ------------------------------ */

    const started = await act(`document.querySelector('[data-level="w1-1"]').click();`);
    check('w1-1 node is clickable', started === 'ok', started);
    await wait(700);
    await ensureRunning();

    const live = await read(`({
      bubbles: document.querySelectorAll('.gw-bubble').length,
      choices: document.querySelectorAll('.gw-bubble[data-correct]').length,
      promptVisible: !document.getElementById('gw-prompt').hidden,
      word: document.getElementById('gw-word').textContent,
      goal: document.getElementById('gw-goal').textContent,
      hearts: document.querySelectorAll('#gw-hearts .ic:not(.is-lost)').length,
      level: window.__wordGarden ? window.__wordGarden.state.levelId : null,
    })`);
    check(
      'w1-1 spawns 3 choice bubbles',
      live.choices === 3,
      'bubbles=' + live.bubbles + ' choices=' + live.choices,
    );
    check(
      'prompt shows a meaning',
      live.promptVisible && live.word.length > 0,
      JSON.stringify(live.word),
    );
    check('goal progress is readable', /\d+\s*\/\s*\d+/.test(live.goal), JSON.stringify(live.goal));
    check('w1-1 starts with 3 hearts', live.hearts === 3, 'hearts=' + live.hearts);
    await shot('e2e-03-playing');

    /* -------------------------- 4. it falls ----------------------------- */

    const measureFall = async () => {
      await ensureRunning();
      const a = await read(
        `document.querySelector('.gw-bubble[data-correct="1"]').getBoundingClientRect().top`,
      );
      await wait(500);
      const b = await read(
        `document.querySelector('.gw-bubble[data-correct="1"]').getBoundingClientRect().top`,
      );
      const paused = await read(`window.__wordGarden.state.paused`);
      return { a, b, paused };
    };
    let fall = await measureFall();
    if (fall.paused || fall.b - fall.a <= 10) fall = await measureFall();
    check(
      'bubbles fall over time',
      fall.b - fall.a > 10,
      Math.round(fall.a) + ' -> ' + Math.round(fall.b),
    );

    /* -------------------------- 5. correct tap -------------------------- */

    await ensureRunning();
    const before = await read(`({
      score: Number(document.getElementById('gw-score').textContent),
      word: document.getElementById('gw-word').textContent,
    })`);
    await act(`document.querySelector('.gw-bubble[data-correct="1"]').click();`);
    await wait(240);
    const hitFx = await read(`document.querySelectorAll('.gw-float, .gw-petal').length`);
    await shot('e2e-04-hit');
    await wait(700);
    await ensureRunning();
    const afterHit = await read(`({
      score: Number(document.getElementById('gw-score').textContent),
      word: document.getElementById('gw-word').textContent,
      combo: document.getElementById('gw-combo').textContent,
    })`);
    check(
      'correct pick scores',
      afterHit.score > before.score,
      before.score + ' -> ' + afterHit.score,
    );
    check(
      'correct pick advances the prompt',
      afterHit.word !== before.word,
      JSON.stringify(afterHit.word),
    );
    check('combo counter reacts', afterHit.combo !== '0', 'combo=' + afterHit.combo);
    check('hit spawns a floater or petals', hitFx > 0, 'fx=' + hitFx);
    const bloomed = await read(`({
      total: document.querySelectorAll('#gw-garden .gw-garden__slot').length,
      lit: document.querySelectorAll('#gw-garden .gw-garden__slot.is-lit').length,
    })`);
    check('bloom band has one slot per question', bloomed.total === 8, 'slots=' + bloomed.total);
    check('every correct answer grows a flower', bloomed.lit === 1, 'lit=' + bloomed.lit);

    /* --------------------------- 6. wrong tap --------------------------- */

    await ensureRunning();
    const heartsBefore = await read(
      `document.querySelectorAll('#gw-hearts .ic:not(.is-lost)').length`,
    );
    await act(`document.querySelector('.gw-bubble[data-correct="0"]').click();`);
    await wait(420);
    const heartsAfter = await read(
      `document.querySelectorAll('#gw-hearts .ic:not(.is-lost)').length`,
    );
    check(
      'wrong pick costs a heart',
      heartsAfter === heartsBefore - 1,
      heartsBefore + ' -> ' + heartsAfter,
    );
    await shot('e2e-05-wrong');

    /* ----------------------------- 7. fever ----------------------------- */

    await wait(900);
    await ensureRunning();
    await act(`window.__wordGarden.forceCombo(8);`);
    await wait(300);
    const fever = await read(`({
      stage: document.getElementById('gw-stage').classList.contains('is-fever'),
      chip: !document.getElementById('gw-feverChip').hidden,
      left: window.__wordGarden.state.feverLeft,
    })`);
    check(
      'combo 8 lights up fever',
      fever.stage,
      'feverLeft=' + Number(fever.left || 0).toFixed(1),
    );
    check('fever chip is visible', fever.chip);
    await shot('e2e-06-fever');

    /* ---------------------------- 8. result ----------------------------- */

    await act(`window.__wordGarden.completeGoal();`);
    await wait(800);
    const result = await read(`({
      visible: !document.getElementById('gw-result').hidden,
      panel: !!document.querySelector('#gw-result .gw-panel'),
      stars: document.querySelectorAll('#gw-result .gw-star').length,
      filled: document.querySelectorAll('#gw-result .gw-star.is-on').length,
      actions: document.querySelectorAll('#gw-result [data-act]').length,
      progress: window.Store.data.game.progress['w1-1'] || null,
      unlocked: window.Store.data.game.unlock.level,
      rounds: window.Store.data.game.rounds,
    })`);
    check('result panel appears', result.visible && result.panel);
    check('result shows 3 star slots', result.stars === 3, 'filled=' + result.filled);
    check('result offers exits', result.actions >= 2, 'actions=' + result.actions);
    check(
      'stage progress is saved',
      result.progress && result.progress.stars >= 1,
      JSON.stringify(result.progress),
    );
    check('next stage unlocked', result.unlocked === 'w1-2', 'unlock=' + result.unlocked);
    check('rounds counter persisted', result.rounds >= 1, 'rounds=' + result.rounds);
    await shot('e2e-07-result');

    /* -------------------------- 9. next stage --------------------------- */

    await act(`document.querySelector('#gw-result [data-act="next"]').click();`);
    await wait(700);
    const next = await read(`({
      level: window.__wordGarden.state.levelId,
      choices: document.querySelectorAll('.gw-bubble[data-correct]').length,
      resultHidden: document.getElementById('gw-result').hidden,
    })`);
    check(
      'next stage starts w1-2',
      next.level === 'w1-2' && next.choices === 3,
      'level=' + next.level + ' choices=' + next.choices,
    );
    await shot('e2e-08-w1-2');

    /* ------------------------- 10. language swap ------------------------ */

    await act(`App.setLanguage('zh');`);
    await wait(700);
    const zh = await read(`({
      menu: !!document.querySelector('[data-mode="campaign"]'),
      label: document.querySelector('[data-mode="campaign"]') ? document.querySelector('[data-mode="campaign"]').textContent : '',
      running: window.__wordGarden ? window.__wordGarden.state.running : null,
      level: window.__wordGarden ? window.__wordGarden.state.levelId : null,
    })`);
    check(
      'language swap rebuilds the view cleanly',
      zh.menu && zh.level === null && zh.running === false,
      'level=' + zh.level,
    );
    check(
      'chinese strings render',
      /花园|地图/.test(zh.label),
      JSON.stringify(String(zh.label).trim()),
    );
    await shot('e2e-09-menu-zh');

    /* --------------------- 11. long stage (w3-5, 24 Q) ------------------- */

    await act(`window.Store.data.game.unlock.level = 'w3-5'; App.go('play');`);
    await wait(500);
    await act(`document.querySelector('[data-mode="campaign"]').click();`);
    await wait(400);
    await act(`document.querySelector('[data-level="w3-5"]').click();`);
    await wait(700);

    for (let i = 0; i < 60; i++) {
      const st = await read(`({
        ended: !document.getElementById('gw-result').hidden,
        ready: !!document.querySelector('.gw-bubble[data-correct="1"]'),
      })`);
      if (st.ended) break;
      if (st.ready) {
        await ensureRunning();
        await act(`document.querySelector('.gw-bubble[data-correct="1"]').click();`);
      }
      await wait(700);
    }
    await wait(700);
    /* The strip paints a frame after the overlay opens; re-read once if it is still empty. */
    const READ_LONG = `({
      ended: !document.getElementById('gw-result').hidden,
      answered: window.__wordGarden.state.answered,
      wrong: window.__wordGarden.state.wrong,
      score: window.__wordGarden.state.score,
      maxCombo: window.__wordGarden.state.maxCombo,
      fever: window.__wordGarden.state.feverCount,
      stars: document.querySelectorAll('#gw-result .gw-star.is-on').length,
      lit: document.querySelectorAll('#gw-result .gw-strip__slot.is-lit').length,
      par: window.__wordGarden.state.cfg.par,
      blooms: window.__wordGarden.state.blooms,
      golden: window.__wordGarden.state.feverBlooms,
    })`;
    let long = await read(READ_LONG);
    if (long.lit === 0 && long.blooms > 0) {
      await wait(500);
      long = await read(READ_LONG);
    }
    check(
      'w3-5 plays all 24 questions to a result',
      long.ended && long.answered === 24,
      'answered=' + long.answered,
    );
    check('w3-5 bot never misses', long.wrong === 0, 'wrong=' + long.wrong);
    check(
      'w3-5 score sits in the expected band',
      long.score >= W35_EXPECT[0] && long.score <= W35_EXPECT[1],
      'score=' +
        long.score +
        ' band=' +
        W35_EXPECT.join('-') +
        ' combo=×' +
        long.maxCombo +
        ' fever=' +
        long.fever,
    );
    check('w3-5 par comes from the table', long.par === 549, 'par=' + long.par);
    check('w3-5 earns three stars', long.stars === 3, 'stars=' + long.stars);
    check(
      'w3-5 result strip shows 24 flowers',
      long.lit === 24 && long.blooms === 24,
      'lit=' + long.lit + ' blooms=' + long.blooms + ' golden=' + long.golden,
    );
    await shot('e2e-10-w3-5-result');

    /* ------------------------ 12. dark map ------------------------------ */

    await act(`window.Store.data.settings.theme = 'dark'; App.applyTheme(); App.go('play');`);
    await wait(700);
    await act(`document.querySelector('[data-mode="campaign"]').click();`);
    await wait(700);
    await shot('e2e-11-map-dark');
    await act(`window.Store.data.settings.theme = 'light'; App.applyTheme();`);

    const rendererErrors = await read(`window.__e2eErrors || []`);
    if (rendererErrors && rendererErrors.length) errors.push(...rendererErrors);
  } catch (err) {
    errors.push('test harness: ' + ((err && err.stack) || err));
  }

  /* ----------------------------- summary ------------------------------- */

  const failed = results.filter((r) => !r.pass);
  console.log('\n--- assertions ---');
  console.log(`${results.length - failed.length} / ${results.length} passed`);
  console.log('\n--- console errors ---');
  console.log(errors.length ? errors.join('\n') : 'none');

  const code = failed.length || errors.length ? 1 : 0;
  console.log('\nRESULT:', code === 0 ? 'OK' : 'FAILED');
  setTimeout(() => app.exit(code), 250);
});
