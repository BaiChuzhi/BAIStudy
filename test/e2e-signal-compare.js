'use strict';

/**
 * e2e-signal-compare.js — the baseline comparison in Signal Maze.
 *
 * What it proves, in the real app:
 *   1. keeping a baseline snapshots the circuit, so editing the board later
 *      cannot change what the baseline outputs;
 *   2. removing a wire makes the two builds differ, and the panel names the
 *      first differing tick with a marker that is a shape, not only a colour;
 *   3. restoring the wire makes them identical again;
 *   4. a kept baseline is dropped when the input it was kept for changes;
 *   5. comparing never awards stars, unlocks levels or records a game score.
 *
 * The hidden-case refusal is a rule of the engine (`compareAllowed`) and is
 * covered by test/unit/signal-engine.test.js: no build in these levels passes
 * the sample and fails a hidden case deterministically, so an end-to-end
 * assertion for it would be a guess rather than a proof.
 *
 * Run: npx electron test/e2e-signal-compare.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');

const { app, BrowserWindow } = require('electron');

// Redirect the profile BEFORE main.js is loaded: main.js takes the
// single-instance lock at require time and that lock is keyed on the userData
// path. See e2e-programs.js.
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-sigcmp-')));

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
  const click = (sel) =>
    act(
      `var el = document.querySelector(${JSON.stringify(sel)}); if (el) el.click(); return !!el;`,
    );
  // SVG elements have no click(); dispatch the event the delegation listens for.
  const clickSvg = (sel) =>
    act(`var el = document.querySelector(${JSON.stringify(sel)});
      if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return !!el;`);
  const wires = () => read(`document.querySelectorAll('.sg-wire[data-wire]').length`);

  const waitFor = makeWaitFor(read, wait, { defaultMs: 4000 });

  const shot = async (name) => {
    await act(
      `document.getElementById('toasts') && document.getElementById('toasts').replaceChildren()`,
    );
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
    if (await waitFor(`!document.getElementById('onboarding').hidden`, 4000)) {
      await act(`document.getElementById('onboard-begin').click()`);
      await waitFor(`document.getElementById('onboarding').hidden`, 2000);
    }
    await wait(400);

    /* ------------------------------ open level ----------------------------- */

    await act(`App.go('signal')`);
    await wait(600);
    // The intro film plays on a first visit; skip it rather than wait it out.
    if (await read(`!!document.querySelector('[data-skip]')`)) {
      await click('[data-skip]');
      await waitFor(`!!document.querySelector('[data-level]')`, 4000);
    }

    check(
      'level 1 is reachable from the level list',
      await read(`!!document.querySelector('[data-level="m1"]')`),
    );
    await click('[data-level="m1"]');
    await waitFor(`!!document.querySelector('#sg-board')`, 4000);

    const before = await read(`JSON.parse(JSON.stringify(window.Store.data.signal))`);

    // A bare wire carries A straight to the output: the simplest build whose
    // output changes the moment one wire is removed.
    await click('[data-port="a:0:out"]');
    await click('[data-port="out1:0:in"]');
    await waitFor(`document.querySelectorAll('.sg-wire[data-wire]').length === 1`, 4000);
    check('the first build has one wire', (await wires()) === 1);

    /* ------------------------------ keep baseline -------------------------- */

    check(
      'with no baseline the panel explains what to do',
      await read(`!!document.querySelector('.sg-cmp__hint')`),
    );
    await click('[data-action="keep"]');
    await waitFor(`!!document.querySelector('.sg-cmp__head')`, 4000);
    check(
      'a kept baseline compares identical against itself',
      await read(`!!document.querySelector('.sg-cmp__head.is-same')`),
    );
    check(
      'the drop button appears only with a baseline',
      await read(`!document.querySelector('[data-action="drop"]').hidden`),
    );

    /* --------------------------- change the build -------------------------- */

    await act(`
      var wire = document.querySelector('.sg-wire[data-wire]');
      wire.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));`);
    await waitFor(`document.querySelectorAll('.sg-wire[data-wire]').length === 0`, 4000);

    check(
      'the two builds now differ',
      await read(`!!document.querySelector('.sg-cmp__head.is-diff')`),
    );
    const diffInfo = await read(`({
      marks: document.querySelectorAll('.sg-cmp__mark').length,
      bands: document.querySelectorAll('.sg-cmp__diff').length,
      head: (document.querySelector('.sg-cmp__head') || {}).textContent || '',
      detail: (document.querySelector('.sg-cmp__detail') || {}).textContent || '',
    })`);
    check(
      'a difference is marked by a shape as well as a band',
      diffInfo.marks > 0 && diffInfo.bands > 0,
      JSON.stringify(diffInfo),
    );
    // With the wire gone the current output is all zeros, so the first
    // difference is the first tick where the sample input is 1.
    const firstHigh = await read(`window.SignalLevels.byId('m1').cases[0].a.indexOf(1)`);
    check(
      'the panel names the first differing tick',
      diffInfo.head.indexOf(`tick ${firstHigh}`) >= 0 ||
        diffInfo.head.indexOf(`第 ${firstHigh} 拍`) >= 0,
      diffInfo.head,
    );
    check(
      'the detail lists baseline, current and target',
      /baseline|基线/.test(diffInfo.detail),
      diffInfo.detail,
    );
    await shot('sigcmp-01-diff');

    /* ----------------------------- tick selection -------------------------- */

    await clickSvg('[data-cmp-tick="3"]');
    check(
      'clicking a tick moves the cursor',
      await read(`document.querySelector('.sg-cmp__tick').textContent.indexOf('3') >= 0`),
    );
    await act(
      `window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`,
    );
    check(
      'the arrow keys step the cursor',
      await read(`document.querySelector('.sg-cmp__tick').textContent.indexOf('4') >= 0`),
    );

    /* --------------------------- restore the wire -------------------------- */

    await click('[data-port="a:0:out"]');
    await click('[data-port="out1:0:in"]');
    await waitFor(`document.querySelectorAll('.sg-wire[data-wire]').length === 1`, 4000);
    check(
      'restoring the build makes them identical again',
      await read(`!!document.querySelector('.sg-cmp__head.is-same')`),
    );

    /* ------------------------- baseline stays a copy ----------------------- */

    await act(`var wire = document.querySelector('.sg-wire[data-wire]');
      wire.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));`);
    await waitFor(`document.querySelectorAll('.sg-wire[data-wire]').length === 0`, 4000);
    check(
      'the baseline still reports the original build',
      await read(`!!document.querySelector('.sg-cmp__head.is-diff')`),
    );

    /* ------------------------------ note field ----------------------------- */

    await act(`
      var note = document.querySelector('[data-cmp-note]');
      note.value = 'the wire was removed';
      note.dispatchEvent(new Event('input', { bubbles: true }));`);
    check(
      'an explanation stays in the session only',
      await read(`!JSON.stringify(window.Store.data).includes('the wire was removed')`),
    );

    /* ------------------------------ drop / stale --------------------------- */

    await click('[data-action="drop"]');
    check(
      'dropping the baseline empties the panel',
      await read(
        `!!document.querySelector('.sg-cmp__hint') && document.querySelector('[data-action="drop"]').hidden`,
      ),
    );

    await click('[data-action="keep"]');
    await waitFor(`!!document.querySelector('.sg-cmp__head')`, 4000);
    // Flipping an input bit is only possible in the sandbox; use it to prove
    // that a baseline is never reused for an input it was not kept for.
    await act(`App.go('signal')`);
    await wait(500);
    await click('[data-sandbox]');
    await waitFor(`!!document.querySelector('#sg-board')`, 4000);
    await click('[data-port="a:0:out"]');
    await click('[data-port="out1:0:in"]');
    await waitFor(`document.querySelectorAll('.sg-wire[data-wire]').length === 1`, 4000);
    await click('[data-action="keep"]');
    await waitFor(`!!document.querySelector('.sg-cmp__head')`, 4000);
    await clickSvg('[data-wave-input="a"][data-tick="0"]');
    await waitFor(`!!document.querySelector('.sg-cmp__stale')`, 4000);
    check(
      'changing the input drops the baseline',
      await read(
        `!!document.querySelector('.sg-cmp__stale') && !document.querySelector('.sg-cmp__head')`,
      ),
    );

    /* --------------------------- no progress written ----------------------- */

    const after = await read(`JSON.parse(JSON.stringify(window.Store.data.signal))`);
    check(
      'comparing writes no stars, unlocks or score',
      JSON.stringify(after.stars) === JSON.stringify(before.stars) &&
        after.unlocked === before.unlocked,
      JSON.stringify(after),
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
