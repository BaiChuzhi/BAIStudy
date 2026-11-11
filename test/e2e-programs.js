'use strict';

/**
 * e2e-programs.js — end-to-end checks for the nine phase-2 programs:
 * credentials, bootcamp, challenge, blended, flipped, pbl, competency,
 * scenario and media. Boots the real main.js with a throw-away userData dir.
 *
 * Run: npx electron test/e2e-programs.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');

const { app, BrowserWindow } = require('electron');

// Redirect the profile BEFORE main.js is loaded: main.js takes the
// single-instance lock at require time and that lock is keyed on the
// userData path, so a later redirect would still leave every test
// contending for the shared %APPDATA% profile. See e2e-focus.js.
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-prog-')));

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

  // one shared, diagnostic wait — see helpers/wait.js
  const waitFor = makeWaitFor(read, wait, { defaultMs: 4000 });

  const shot = async (name) => {
    // the compositor keeps a stale layer for overlays we just hid; force a repaint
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

    /* --------------------------- 1. registration --------------------------- */

    const reg = await read(`({
      ids: window.Luma.list().map(function (m) { return m.id; }),
      phase2: window.Luma.list({ phase: 2 }).map(function (m) { return m.id; }),
      hidden: window.Luma.list({ surface: 'hidden' }).map(function (m) { return m.id; }),
      nav: window.Luma.list({ surface: 'nav' }).length,
    })`);
    check('26 modules are registered', reg.ids.length === 26, reg.ids.join(','));
    check(
      'all nine phase-2 programs are registered',
      [
        'credential',
        'bootcamp',
        'challenge',
        'blended',
        'flipped',
        'pbl',
        'competency',
        'scenario',
        'media',
      ].every((id) => reg.phase2.includes(id)),
      reg.phase2.join(','),
    );
    check(
      'phase-2 programs stay out of the nav',
      reg.nav === 10 && reg.hidden.length === 15,
      `nav=${reg.nav} hidden=${reg.hidden.length}`,
    );

    /* ---------------------------- 2. credentials --------------------------- */

    // master one deck the honest way: give every card a stable interval
    await act(`
      window.Store.data.decks[0].cards.forEach(function (c) { c.interval = 30; c.reps = 3; });
      window.Store.save();`);
    await act(`App.go('credential')`);
    await wait(600);
    check(
      'a mastered deck is offered for certification',
      await read(`!!document.querySelector('[data-issue="deck-en"]')`),
    );
    await shot('p2-01-credential');

    await click('[data-issue="deck-en"]');
    await waitFor(`document.querySelectorAll('#modal-root .cert-preview').length === 1`);
    const cert = await read(`({
      img: !!document.querySelector('#modal-root .cert-preview'),
      src: ((document.querySelector('#modal-root .cert-preview') || {}).src || '').slice(0, 22),
      saved: window.Programs.credentials.list().length,
    })`);
    check(
      'issuing draws a PNG certificate',
      cert.img && cert.src.indexOf('data:image/png') === 0,
      cert.src,
    );
    check('the certificate is persisted', cert.saved === 1, 'certs=' + cert.saved);
    await shot('p2-02-certificate');

    await act(`window.UI.closeModal()`);
    await act(`App.go('hub'); App.go('credential')`);
    await wait(500);
    check(
      'certificate wall lists the issued certificate',
      await read(`document.querySelectorAll('.cert-card').length === 1`),
    );

    /* ----------------------------- 3. bootcamp ----------------------------- */

    await act(`App.go('bootcamp')`);
    await wait(500);
    check('bootcamp starts on the planner', await read(`!!document.getElementById('boot-start')`));
    await shot('p2-03-bootcamp-setup');

    await click('#boot-start');
    await wait(600);
    check(
      'a 7-day sprint renders seven day cells',
      await read(`document.querySelectorAll('.boot-day').length === 7`),
    );

    // a focus block logged elsewhere must show up as today's minutes
    await act(`window.Store.logFocus(20, 'test block', true); App.go('hub'); App.go('bootcamp');`);
    await wait(600);
    const today = await read(`({
      minutes: (window.Programs.bootcamp.get().checkins[window.Store.dayKey()] || 0),
      done: !!document.querySelector('.boot-day.is-done'),
      ring: (document.querySelector('.boot-today__inner') || {}).textContent || '',
    })`);
    check('focus minutes sync into the sprint', today.minutes === 20, 'minutes=' + today.minutes);
    check('hitting the target marks the day done', today.done);
    await shot('p2-04-bootcamp-sprint');

    /* ----------------------------- 4. challenge ---------------------------- */

    await act(`App.go('challenge')`);
    await wait(500);
    check(
      'challenge intro shows rules and the week board',
      await read(
        `!!document.getElementById('chal-start') && document.querySelectorAll('.badge').length === 4`,
      ),
    );

    await click('#chal-start');
    await wait(600);
    check(
      'a run shows three choices',
      await read(`document.querySelectorAll('.chal-choice').length === 3`),
    );

    for (let i = 0; i < 3; i++) {
      const front = await read(`(document.getElementById('chal-front') || {}).textContent || ''`);
      const ok = await act(`
        var card = window.Quiz.poolFrom(window.Store.data.decks).find(function (c) { return c.front === ${JSON.stringify(front)}; });
        if (!card) return 'noc';
        var btn = [].slice.call(document.querySelectorAll('.chal-choice')).find(function (b) { return b.textContent.trim().endsWith(card.back); });
        if (btn) btn.click();
        return btn ? 'ok' : 'nomatch';`);
      if (ok !== 'ok') {
        check('could answer question ' + (i + 1), false, ok);
        break;
      }
      await wait(i === 2 ? 700 : 700);
    }
    await shot('p2-05-challenge-run');
    const runScore = await read(
      `Number((document.getElementById('chal-score') || {}).textContent || 0)`,
    );
    check('correct answers score points', runScore >= 30, 'score=' + runScore);

    await act(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    await waitFor(`!!document.querySelector('.chal-done')`);
    const chal = await read(`({
      done: !!document.querySelector('.chal-done'),
      runs: window.Programs.challenge.runs().length,
      score: (document.querySelector('.chal-done__score') || {}).textContent || '',
    })`);
    check('finishing a run opens the summary', chal.done);
    check('the run is recorded for this week', chal.runs === 1, 'runs=' + chal.runs);
    await shot('p2-06-challenge-done');

    /* ------------------------------ 5. blended ----------------------------- */

    await act(`App.go('blended')`);
    await wait(500);
    await click('#blend-build');
    await wait(600);
    const blend = await read(`({
      blocks: document.querySelectorAll('.blend-block').length,
      hasFocus: document.querySelectorAll('.blend-block .is-sand').length,
    })`);
    check(
      'the blended plan alternates review and focus',
      blend.blocks === 6 && blend.hasFocus === 3,
      `blocks=${blend.blocks}`,
    );
    await shot('p2-07-blended-plan');

    await click('.blend-block [data-toggle]');
    await wait(400);
    check(
      'a block can be ticked off',
      await read(`!!document.querySelector('.blend-block.is-done')`),
    );

    // tick the rest to reach the completion state
    for (let i = 0; i < 6; i++) {
      const left = await read(
        `document.querySelectorAll('.blend-block:not(.is-done) [data-toggle]').length`,
      );
      if (!left) break;
      await click('.blend-block:not(.is-done) [data-toggle]');
      await wait(220);
    }
    check(
      'finishing every block shows the completion card',
      await read(`!!document.querySelector('.blend-complete')`),
    );

    /* ------------------------------ 6. flipped ----------------------------- */

    await act(`App.go('flipped')`);
    await wait(500);
    await click('#flip-create');
    await wait(600);
    check(
      'a pack opens on the preview step',
      await read(`!!document.getElementById('flip-reveal')`),
    );

    for (let i = 0; i < 6; i++) {
      const atPreview = await read(`!!document.getElementById('flip-known')`);
      if (!atPreview) break;
      if (await read(`!!document.getElementById('flip-reveal')`)) await click('#flip-reveal');
      await wait(150);
      await click('#flip-known');
      await wait(220);
    }
    check(
      'previewing five cards moves on to questions',
      await read(`!!document.getElementById('flip-q')`),
      await read(`window.Programs.flipped.todayPack().step`),
    );

    await act(
      `document.getElementById('flip-q').value = 'why is this used?'; document.getElementById('flip-add').click();`,
    );
    await wait(400);
    check(
      'a question can be written down',
      await read(`window.Programs.flipped.todayPack().questions.length === 1`),
    );
    await shot('p2-08-flipped-questions');

    await click('#flip-class');
    await wait(500);
    check(
      'class time shows the card and the questions',
      await read(`!!document.getElementById('flip-class-card')`),
    );

    for (let i = 0; i < 6; i++) {
      const grading = await read(`!!document.querySelector('[data-grade="good"]')`);
      if (!grading) break;
      await click('#flip-class-card');
      await wait(150);
      await click('[data-grade="good"]');
      await wait(220);
    }
    check(
      'grading the pack finishes it',
      await read(`window.Programs.flipped.todayPack().step === 'done'`),
      await read(`window.Programs.flipped.todayPack().step`),
    );
    await shot('p2-09-flipped-done');

    /* -------------------------------- 7. pbl ------------------------------- */

    await act(`App.go('pbl')`);
    await wait(500);
    check(
      'an empty project list invites a first project',
      await read(`!!document.getElementById('pbl-new')`),
    );

    await click('#pbl-new');
    await waitFor(`!!document.getElementById('pbl-title')`);
    await act(`
      document.getElementById('pbl-title').value = 'Design book';
      document.querySelector('[data-act="create"]').click();`);
    await wait(600);
    check(
      'creating a project opens its detail page',
      await read(`document.querySelector('.page-head h1').textContent === 'Design book'`),
    );

    await act(`
      document.getElementById('pbl-ms-title').value = 'Chapter 1 notes';
      document.getElementById('pbl-ms-deck').value = 'deck-design';
      document.getElementById('pbl-ms-add').click();`);
    await wait(400);
    check(
      'a milestone can be added',
      await read(`document.querySelectorAll('.pbl-ms__row').length === 1`),
    );

    await act(`document.querySelector('[data-toggle]').click()`);
    await wait(400);
    check(
      'ticking the milestone completes the project',
      await read(`!!document.querySelector('.pbl-ms__row.is-done')`),
    );
    await shot('p2-10-pbl-detail');

    /* ---------------------------- 8. competency ---------------------------- */

    await act(`App.go('competency')`);
    await wait(500);
    await act(`
      document.getElementById('comp-name').value = 'Design vocabulary';
      document.getElementById('comp-deck').value = 'deck-en';
      document.getElementById('comp-add').click();`);
    await wait(500);
    const cpt = await read(`({
      rows: document.querySelectorAll('.comp-row').length,
      pct: (document.querySelector('.comp-row__pct') || {}).textContent || '',
      level: (document.querySelector('.comp-row .pill') || {}).textContent || '',
      overall: (document.querySelector('.page-head .chip') || {}).textContent || '',
    })`);
    check(
      'a skill maps to a deck and shows its mastery',
      cpt.rows === 1 && cpt.pct === '100%',
      cpt.pct,
    );
    check('mastery promotes the skill level', /Mastered|掌握/.test(cpt.level), cpt.level);
    await shot('p2-11-competency');

    /* ----------------------------- 9. scenario ----------------------------- */

    await act(`App.go('scenario')`);
    await wait(500);
    check(
      'four scenes are offered',
      await read(`document.querySelectorAll('[data-scene]').length === 4`),
    );
    await click('[data-scene="cafe"]');
    await wait(600);
    check('a scene opens with an input', await read(`!!document.getElementById('scen-answer')`));

    for (let i = 0; i < 4; i++) {
      const meaning = await read(
        `(document.querySelector('.scen-task__meaning') || {}).textContent || ''`,
      );
      const typed = await act(`
        var card = window.Quiz.poolFrom(window.Store.data.decks).find(function (c) { return c.back === ${JSON.stringify(meaning)}; });
        if (!card) return 'noc';
        document.getElementById('scen-answer').value = card.front;
        document.getElementById('scen-submit').click();
        return 'ok';`);
      if (typed !== 'ok') {
        check('could answer turn ' + (i + 1), false, typed);
        break;
      }
      await wait(600);
      await act(`var stage = document.querySelector('.scen-stage'); if (stage) stage.click();`);
      await wait(400);
    }
    const scen = await read(`({
      done: !!document.querySelector('.scen-done'),
      score: (document.querySelector('.scen-done__score') || {}).textContent || '',
      runs: window.Programs.scenario.runs().length,
    })`);
    check('completing a scene opens the transcript', scen.done);
    check('a perfect run scores 100%', scen.score.indexOf('100') === 0, scen.score);
    check('the run is recorded', scen.runs === 1, 'runs=' + scen.runs);
    await shot('p2-12-scenario-done');

    /* ------------------------------- 10. media ----------------------------- */

    await act(`App.go('media')`);
    await wait(500);
    await click('[data-mode="slides"]');
    await wait(300);
    await click('#media-start');
    await wait(700);
    const media = await read(`({
      lines: document.querySelectorAll('.media-line').length,
      front: (document.getElementById('media-front') || {}).textContent || '',
      playing: !!(document.getElementById('media-toggle') || {}).textContent.match(/Pause|暂停/),
      now: document.querySelectorAll('.media-line.is-now').length,
    })`);
    check('the playlist lists the deck', media.lines > 0, 'lines=' + media.lines);
    check(
      'playback starts on the first card',
      media.front.length > 0 && media.playing,
      media.front,
    );
    check('the current line is highlighted', media.now === 1, 'now=' + media.now);
    await shot('p2-13-media');

    await click('#media-toggle');
    await wait(300);
    check(
      'pause stops the timer',
      await read(
        `!!(document.getElementById('media-toggle') || {}).textContent.match(/Resume|继续/)`,
      ),
    );

    await act(`
      document.getElementById('media-finish').click();`);
    await wait(600);
    check(
      'ending the session opens the summary',
      await read(`!!document.querySelector('.media-done')`),
    );
    await shot('p2-14-media-done');

    /* ------------------------- 11. language check -------------------------- */

    await act(`App.setLanguage('zh'); App.go('credential')`);
    await wait(700);
    const zh = await read(`({
      title: (document.querySelector('.page-head h1') || {}).textContent || '',
      row: (document.querySelector('.cred-row__name') || {}).textContent || '',
    })`);
    check('zh applies to phase-2 pages', /微证书/.test(zh.title), zh.title);
    await shot('p2-15-zh-credential');
    await act(`App.setLanguage('en')`);

    /* ----------------------------- 12. lifecycle --------------------------- */

    await act(
      `App.go('media'); App.go('blended'); App.go('flipped'); App.go('scenario'); App.go('home');`,
    );
    await wait(900);
    check(
      'rapid switching leaves the home view mounted',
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
