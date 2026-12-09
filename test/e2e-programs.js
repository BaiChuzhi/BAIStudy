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
    // Keep transient language/test toasts out of visual review captures.
    await act(`document.getElementById('toasts').replaceChildren()`);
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
    check('30 modules are registered', reg.ids.length === 30, reg.ids.join(','));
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
    // 11 since Profile took the old Studio slot: it is shell navigation
    // (phase 1), so none of the phase-2 programs sit in the rail.
    check(
      'phase-2 programs stay out of the nav',
      reg.nav === 11 && reg.hidden.length === 18,
      `nav=${reg.nav} hidden=${reg.hidden.length}`,
    );

    /* ---------------------------- 2. credentials --------------------------- */

    // master one deck the honest way: give every card a stable interval
    await act(`
      window.Store.data.decks.find(function (d) { return d.id === 'deck-en'; })
        .cards.forEach(function (c) { c.interval = 30; c.reps = 3; });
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
    await click('#pbl-back');
    await click('#pbl-template');
    check('template has three evidence-based milestones', await read(`document.querySelectorAll('[data-delivery]').length === 3 && document.querySelector('[data-toggle]').disabled`));
    await click('[data-delivery]');
    await act(`document.querySelector('#pbl-evidence').value = '11 items: the last item is missing';
      document.querySelector('#pbl-verification').value = 'Expected 2 pages, observed 1';
      document.querySelector('[data-act="submit"]').click();`);
    await click('[data-toggle]');
    check('submitted evidence can be self-reviewed', await read(`document.querySelectorAll('.pbl-ms__row.is-done').length === 1`));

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

    await act(`App.go('hub')`);
    await waitFor(`(() => {
      const image = document.querySelector('[data-entry="scenario"] img');
      return image && image.complete && image.naturalWidth > 0;
    })()`);
    check(
      'the hub scenario entry uses a loaded photo',
      await read(`!!document.querySelector('[data-entry="scenario"] .hub-card__ic--photo img')`),
    );
    await act(
      `document.querySelector('[data-entry="scenario"]').scrollIntoView({ block: 'center' })`,
    );
    await shot('scenario-entry-hub');
    await act(`App.go('lobby')`);
    check(
      'the lobby scenario entry uses a painted cover',
      await read(`!!document.querySelector('[data-card="scenario"] .lb-card__art')`),
    );
    await waitFor(
      `document.querySelector('[data-card="scenario"] .lb-card__art').complete && document.querySelector('[data-card="scenario"] .lb-card__art').naturalWidth > 0`,
    );
    await shot('scenario-entry-lobby');
    await act(`App.go('scenario')`);
    await wait(500);
    check(
      'four scenes are offered',
      await read(`document.querySelectorAll('[data-scene]').length === 4`),
    );
    await waitFor(
      `Array.from(document.querySelectorAll('.scen-card img')).every(image => image.complete && image.naturalWidth > 0)`,
    );
    check(
      'all four scene cards use loaded photos',
      await read(`document.querySelectorAll('.scen-card img').length === 4 &&
        Array.from(document.querySelectorAll('.scen-card img')).every(image => image.complete && image.naturalWidth > 0)`),
    );
    await shot('scenario-01-scenes-light');
    const scenarioReviewsBefore = await read(`window.Store.today().reviewed`);
    await click('[data-scene="cafe"]');
    await wait(600);
    check('a scene opens with an input', await read(`!!document.getElementById('scen-answer')`));

    check(
      'scene photos load and the blank is inside a complete reply',
      await read(`(() => {
        const room = document.querySelector('.scen-room');
        const image = room.querySelector('img');
        const form = document.getElementById('scen-form');
        return image.complete && image.naturalWidth > 0 &&
          getComputedStyle(room).backgroundImage.includes('cafe.png') &&
          form.contains(document.getElementById('scen-answer')) &&
          form.textContent.includes("I'd like a");
      })()`),
    );
    await click('#scen-submit');
    check(
      'an empty reply does not consume a turn',
      await read(`document.querySelector('.scen-room').dataset.step === 'ask' &&
        !document.getElementById('scen-next')`),
    );
    await act(`
      const input = document.getElementById('scen-answer');
      input.value = 'lat';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      App.setLanguage('zh');`);
    check(
      'changing language preserves the current turn and draft',
      await read(`document.getElementById('scen-answer').value === 'lat' &&
        document.querySelector('.scen-room').dataset.turn === '1' &&
        document.querySelectorAll('.scen-translation').length === 2`),
    );
    await act(`App.setLanguage('en')`);
    await shot('scenario-02-cafe-light');
    const cafeAnswers = ['latte', 'iced', 'croissant', 'card'];
    for (let i = 0; i < cafeAnswers.length; i++) {
      await act(`
        document.getElementById('scen-answer').value = ${JSON.stringify(cafeAnswers[i])};
        document.getElementById('scen-submit').click();`);
      check(
        'turn ' + (i + 1) + ' preserves its dialogue and waits for next',
        await read(`document.querySelectorAll('.scen-message--npc').length === ${i + 1} &&
          document.querySelectorAll('.scen-answer-line--correct').length === ${i + 1} &&
          !!document.getElementById('scen-next')`),
      );
      await click('#scen-next');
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
    check(
      'built-in-only vocabulary does not inflate card review totals',
      (await read(`window.Store.today().reviewed`)) === scenarioReviewsBefore,
    );
    await act(`App.setLanguage('zh'); App.setLanguage('en')`);
    check(
      'redrawing a completed scene does not record it twice',
      await read(
        `!!document.querySelector('.scen-done') && window.Programs.scenario.runs().length === 1`,
      ),
    );

    const otherScenes = [
      {
        id: 'airport',
        words: ['passport', 'suitcase', 'aisle', 'gate'],
        theme: 'dark',
        lang: 'zh',
      },
      {
        id: 'interview',
        words: ['team', 'deadline', 'feedback', 'training'],
        theme: 'light',
        lang: 'en',
      },
      {
        id: 'clinic',
        words: ['cough', 'yesterday', 'allergic', 'rest'],
        theme: 'dark',
        lang: 'zh',
      },
    ];
    for (const [index, scene] of otherScenes.entries()) {
      await click('#scen-list');
      await act(
        `Prefs.setAp('theme', ${JSON.stringify(scene.theme)}); App.setLanguage(${JSON.stringify(scene.lang)});`,
      );
      await click(`[data-scene="${scene.id}"]`);
      await waitFor(
        `document.querySelector('.scen-room__image').complete && document.querySelector('.scen-room__image').naturalWidth > 0`,
      );
      check(
        scene.id + ' has its own background and readable themed bubbles',
        await read(`(() => {
          const room = document.querySelector('.scen-room');
          const bubble = document.querySelector('.scen-bubble');
          return getComputedStyle(room).backgroundImage.includes(${JSON.stringify(scene.id + '.png')}) &&
            document.documentElement.dataset.theme === ${JSON.stringify(scene.theme)} &&
            getComputedStyle(bubble).backgroundColor === ${JSON.stringify(scene.theme === 'dark' ? 'rgb(40, 49, 46)' : 'rgb(252, 251, 248)')} &&
            getComputedStyle(bubble).color !== getComputedStyle(bubble).backgroundColor;
        })()`),
      );
      await shot(
        'scenario-' + String(index + 3).padStart(2, '0') + '-' + scene.id + '-' + scene.theme,
      );
      for (const word of scene.words) {
        await act(
          `document.getElementById('scen-answer').value = ${JSON.stringify(word)}; document.getElementById('scen-form').requestSubmit();`,
        );
        await click('#scen-next');
      }
      check(
        scene.id + ' completes four replies with exactly one result record',
        await read(`document.querySelectorAll('.scen-transcript__row').length === 4 &&
          document.querySelector('.scen-done__score').textContent.startsWith('100') &&
          window.Programs.scenario.runs().filter(run => run.sceneId === ${JSON.stringify(scene.id)}).length === 1 &&
          window.Programs.scenario.runs().length === ${index + 2}`),
      );
    }

    // Exercise spelling, IME, skipping, live theme changes and real SRS cards.
    await click('#scen-list');
    await act(
      `App.setLanguage('en'); Prefs.setAp('theme', 'light'); Prefs.setMod('scenario', 'strict', false); Prefs.setMod('scenario', 'hint', false);`,
    );
    await click('[data-scene="cafe"]');
    check(
      'the first-letter hint preference is respected',
      await read(`!document.getElementById('scen-hint')`),
    );
    await act(`
      const input = document.getElementById('scen-answer');
      input.value = 'latte';
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      document.getElementById('scen-form').requestSubmit();`);
    check(
      'IME composition does not submit prematurely',
      await read(`document.querySelector('.scen-room').dataset.step === 'ask'`),
    );
    await act(`
      document.getElementById('scen-answer').dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
      document.getElementById('scen-answer').value = 'latte';
      document.getElementById('scen-form').requestSubmit();`);
    check(
      'composition can be followed by one normal submission',
      await read(`document.querySelectorAll('.scen-answer-line--correct').length === 1`),
    );
    await act(
      `document.getElementById('scen-next').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true }));`,
    );
    check(
      'holding Enter does not advance another turn',
      await read(`document.querySelector('.scen-room').dataset.turn === '1'`),
    );
    await act(`App.setLanguage('zh'); App.setLanguage('en'); Prefs.setAp('theme', 'dark')`);
    check(
      'feedback and progress survive language and live theme changes',
      await read(
        `document.querySelector('.scen-room').dataset.step === 'feedback' && document.querySelectorAll('.scen-answer-line--correct').length === 1 && document.documentElement.dataset.theme === 'dark'`,
      ),
    );
    await click('#scen-next');
    await act(
      `document.getElementById('scen-answer').value = '<img src=x onerror=alert(1)>'; document.getElementById('scen-form').requestSubmit();`,
    );
    check(
      'wrong input is shown as text beside the correct complete reply',
      await read(
        `!!document.querySelector('.scen-bubble--you.is-wrong') && !document.querySelector('.scen-stage img') && document.querySelector('.scen-stage').textContent.includes('<img src=x onerror=alert(1)>') && document.querySelector('.scen-stage').textContent.includes("I'd like it iced, please.")`,
      ),
    );
    await click('#scen-next');
    await act(
      `document.getElementById('scen-answer').value = 'croisant'; document.getElementById('scen-form').requestSubmit();`,
    );
    check(
      'relaxed spelling accepts one missing letter in a long word',
      await read(`document.querySelectorAll('.scen-bubble--you.is-right').length === 2`),
    );
    await click('#scen-next');
    await click('#scen-skip');
    await shot('scenario-06-feedback-dark');
    check(
      'skipping reveals a complete reply and waits for results',
      await read(
        `document.querySelector('.scen-room').dataset.step === 'feedback' && document.querySelectorAll('.scen-answer-line--correct').length === 4`,
      ),
    );
    await click('#scen-next');
    check(
      'mixed answers produce the expected 50 percent result',
      await read(
        `document.querySelector('.scen-done__score').textContent.startsWith('50') && window.Programs.scenario.runs().length === 5`,
      ),
    );

    await click('#scen-again');
    check(
      'try again starts a fresh conversation without recording another result',
      await read(`document.querySelector('.scen-room').dataset.turn === '1' &&
        document.querySelectorAll('.scen-message--npc').length === 1 &&
        !document.querySelector('.scen-answer-line--correct') && window.Programs.scenario.runs().length === 5`),
    );
    await click('#scen-quit');
    await act(`Prefs.setMod('scenario', 'strict', true); Prefs.setMod('scenario', 'hint', true);`);
    await click('[data-scene="cafe"]');
    await act(
      `document.getElementById('scen-answer').value = 'latte'; document.getElementById('scen-form').requestSubmit();`,
    );
    await click('#scen-next');
    await click('#scen-skip');
    await click('#scen-next');
    await act(
      `document.getElementById('scen-answer').value = 'croisant'; document.getElementById('scen-form').requestSubmit();`,
    );
    check(
      'strict spelling rejects the same typo',
      await read(`document.querySelectorAll('.scen-bubble--you.is-wrong').length === 2`),
    );
    const runsBeforeQuit = await read(`window.Programs.scenario.runs().length`);
    await act(
      `App.go('home'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); App.go('scenario');`,
    );
    check(
      'leaving a partial run removes its controls without a phantom result',
      await read(
        `document.querySelectorAll('.scen-card').length === 4 && !document.getElementById('scen-answer') && window.Programs.scenario.runs().length === ${runsBeforeQuit}`,
      ),
    );

    await act(`
      const deck = window.Store.data.decks.find(function (d) { return d.id === 'deck-en'; });
      const base = deck.cards[0];
      deck.cards.push({ ...base, id: 'scenario-srs-probe', front: 'latte', back: '拿铁', reps: 0, interval: 0 });`);
    const matchedReviewBefore = await read(`window.Store.today().reviewed`);
    await click('[data-scene="cafe"]');
    await act(
      `document.getElementById('scen-answer').value = ' LATTE! '; document.getElementById('scen-form').requestSubmit();`,
    );
    check(
      'normalized answers update an existing matching card exactly once',
      await read(
        `window.Store.data.decks.find(function (d) { return d.id === 'deck-en'; }).cards.find(card => card.id === 'scenario-srs-probe').reps === 1 && window.Store.today().reviewed === ${matchedReviewBefore + 1}`,
      ),
    );
    await click('#scen-quit');
    await act(`Prefs.setAp('theme', 'light'); Prefs.setMod('scenario', 'strict', false);`);
    await win.setContentSize(960, 780);
    await click('[data-scene="interview"]');
    check(
      'the conversation stays within a narrow desktop viewport',
      await read(`(() => {
      const room = document.querySelector('.scen-room').getBoundingClientRect();
      const input = document.getElementById('scen-answer').getBoundingClientRect();
      return room.right <= innerWidth && room.left >= 0 && input.right <= room.right;
    })()`),
    );
    await shot('scenario-07-interview-narrow');
    await win.setContentSize(1200, 780);

    /* ------------------------------- 10. media ----------------------------- */

    await act(`App.go('media')`);
    await click('[data-mode="slides"]');
    const media = await read(`(() => {
      document.getElementById('media-start').click();
      const cards = Store.data.decks[0].cards.slice(0, 25);
      const lines = [...document.querySelectorAll('.media-line')];
      const now = lines.filter(line => line.classList.contains('is-now'));
      return {
        playlist: lines.length === cards.length && lines.every((line, i) => line.dataset.cardId === cards[i].id),
        first: !!document.querySelector('.media-card.is-slides') &&
          document.getElementById('media-front').textContent === cards[0].front,
        playing: document.getElementById('media-toggle').textContent.trim() === t('media.pause'),
        highlighted: now.length === 1 && now[0] === lines[0],
      };
    })()`);
    check('字幕播放列表只列出第一组的卡片，顺序与牌组一致', media.playlist);
    check('字幕从第一张卡开始播放', media.first && media.playing);
    check('仅当前词行高亮', media.highlighted);
    await shot('p2-13-media');

    await click('#media-toggle');
    const paused = await read(`({
      resumable: document.getElementById('media-toggle').textContent.trim() === t('media.resume'),
      cursor: document.querySelector('.media-line.is-now').dataset.cardId,
      heard: [...document.querySelectorAll('.media-line.is-done')].map(line => line.dataset.cardId),
    })`);
    check('暂停后提供继续播放', paused.resumable);

    await click('#media-finish');
    const saved = await read(`(() => {
      const deck = Store.data.decks[0];
      return {
        summary: document.querySelector('.media--done h1').textContent === t('media.groupSaved', { n: 1 }),
        resume: !!document.querySelector('#media-continue') && !document.querySelector('#media-next-group'),
        marked: Programs.media.groupDone(deck.id, 0),
        progress: Programs.media.progress(deck.id, 0),
      };
    })()`);
    check(
      '退出暂停中的字幕只保存游标和已播完的卡，不算整组完成',
      saved.summary &&
        saved.resume &&
        !saved.marked &&
        saved.progress.cursor === paused.cursor &&
        JSON.stringify(saved.progress.heard) === JSON.stringify(paused.heard),
      JSON.stringify(saved),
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
