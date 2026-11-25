'use strict';

/**
 * e2e-modes.js — end-to-end checks for the five new learning modes:
 * import (own material), lesson (video demonstration), live (classroom),
 * dictation (listening) and contrast (confusable pairs).
 *
 * Run: npx electron test/e2e-modes.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');

const { app, BrowserWindow } = require('electron');

// Redirect the profile BEFORE main.js is loaded: main.js takes the
// single-instance lock at require time and that lock is keyed on the
// userData path, so a later redirect would still leave every test
// contending for the shared %APPDATA% profile. See e2e-focus.js.
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-modes-')));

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
  const waitFor = makeWaitFor(read, wait, { defaultMs: 4000 });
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

  try {
    await wait(1800);
    if (await waitFor(`!document.getElementById('onboarding').hidden`, 4000)) {
      await act(`document.getElementById('onboard-begin').click()`);
      await waitFor(`document.getElementById('onboarding').hidden`, 2000);
    }
    await wait(400);

    /* --------------------------- 1. registry ----------------------------- */

    const reg = await read(`({
      modules: window.Luma.list().length,
      ids: window.Luma.list().map(function (m) { return m.id; }),
      nav: window.Luma.list({ surface: 'nav' }).length,
      hidden: window.Luma.list({ surface: 'hidden' }).length,
      catalog: window.Catalog.stats(),
    })`);
    check(
      'five new modes are registered',
      ['import', 'lesson', 'live', 'dictation', 'contrast'].every((id) => reg.ids.includes(id)),
      reg.ids
        .filter((id) => ['import', 'lesson', 'live', 'dictation', 'contrast'].includes(id))
        .join(','),
    );
    check(
      '30 modules in total, 11 in the nav',
      reg.modules === 30 && reg.nav === 11,
      `modules=${reg.modules} nav=${reg.nav}`,
    );
    check(
      'catalog still lists 27 capabilities',
      reg.catalog.total === 27,
      JSON.stringify(reg.catalog),
    );

    await act(`App.go('hub')`);
    await wait(600);
    check(
      'hub lists every capability',
      (await read(`document.querySelectorAll('#hub-grid .hub-card').length`)) === 27,
    );
    await act(`document.querySelector('[data-entry="video"]').click()`);
    await wait(700);
    check(
      'a new capability opens its module',
      await read(`!!document.querySelector('.vls')`),
      await read(`window.App && document.getElementById('view').className`),
    );

    /* ---------------------------- 2. import ------------------------------- */

    await act(`App.go('import')`);
    await wait(600);
    check('import opens on the source step', await read(`!!document.getElementById('imp-file')`));

    await click('[data-sample="md"]');
    await wait(700);
    const parsed = await read(`({
      terms: document.querySelectorAll('.imp-row').length,
      stats: document.querySelectorAll('.imp-stat').length,
      lessonStat: (document.querySelectorAll('.imp-stat strong')[2] || {}).textContent,
      qaStat: (document.querySelectorAll('.imp-stat strong')[3] || {}).textContent,
      canCommit: !!document.getElementById('imp-commit'),
    })`);
    check('the parser finds terms in the sample', parsed.terms >= 3, 'rows=' + parsed.terms);
    check(
      'the parser finds lessons and Q&A',
      parsed.lessonStat === '2' && parsed.qaStat === '2',
      `lessons=${parsed.lessonStat} qa=${parsed.qaStat}`,
    );
    check('the preview offers a commit step', parsed.canCommit);
    await shot('md-01-import-preview');

    await click('[data-mode="both"]');
    await wait(400);
    await click('#imp-commit');
    await wait(800);
    const committed = await read(`({
      decks: window.Store.data.decks.length,
      courses: window.Curriculum.courses.list().length,
      report: !!document.querySelector('.imp-report'),
      newCards: window.Store.data.decks.reduce(function (n, d) { return n + d.cards.length; }, 0),
    })`);
    check('material becomes cards', committed.newCards >= 30, 'cards=' + committed.newCards);
    check('material becomes lessons', committed.courses === 1, 'courses=' + committed.courses);
    check('a report is shown', committed.report);
    await shot('md-02-import-done');

    // importing the same material again must not duplicate anything
    await click('[data-sample="md"]');
    await wait(600);
    await click('[data-mode="both"]');
    await wait(300);
    await click('#imp-commit');
    await wait(700);
    const twice = await read(`({
      cards: window.Store.data.decks.reduce(function (n, d) { return n + d.cards.length; }, 0),
      line: (document.querySelector('.imp-report .card__hint') || {}).textContent || '',
    })`);
    check(
      'a second import adds nothing',
      twice.cards === committed.newCards,
      `cards=${twice.cards}`,
    );
    check('the report counts the skips', /3 skipped/.test(twice.line), twice.line.trim());

    // export tab
    await click('[data-tab="export"]');
    await wait(500);
    check(
      'export previews a deck as CSV',
      await read(
        `(document.querySelector('.imp-preview') || {}).value.indexOf('front,back') === 0`,
      ),
    );
    await shot('md-03-import-export');

    /* ---------------------------- 3. lesson ------------------------------- */

    await act(`App.go('lesson')`);
    await wait(1100);
    const studio = await read(`({
      hero: !!document.querySelector('.vls-hero'),
      stage: !!document.querySelector('.vls-frame'),
      gen: !!document.getElementById('vls-gen'),
      ffmpeg: !!document.querySelector('.vls-chip'),
      canGenerate: (function () {
        var b = document.getElementById('vls-generate');
        return !!b && !b.disabled;
      })(),
      tabs: document.querySelectorAll('[data-tab]').length,
      backs: document.querySelectorAll('.vls-bg').length,
      history: document.querySelectorAll('.vls-card').length,
      estimate: (document.querySelector('.vls-est') || {}).textContent || '',
      backdrop: getComputedStyle(document.querySelector('.vls')).getPropertyValue('--vls-photo'),
    })`);
    check(
      'the studio puts a large player beside the render panel',
      studio.hero && studio.stage && studio.gen,
      JSON.stringify(studio),
    );
    check(
      'two sources and four backdrops are offered',
      studio.tabs === 2 && studio.backs === 4,
      `tabs=${studio.tabs} backs=${studio.backs}`,
    );
    check(
      'the render button is ready on an empty library',
      studio.canGenerate,
      JSON.stringify(studio),
    );
    check(
      'a fresh profile has no generated videos',
      studio.history === 0,
      'cards=' + studio.history,
    );
    check(
      'the studio knows its backdrop photo',
      /lessons\/lecture-hall\.png/.test(studio.backdrop),
      studio.backdrop,
    );
    await shot('md-04-lesson');

    // The cheapest real render: four words, one cover, five scenes.
    await act(`document.querySelector('[data-count="4"]').click()`);
    await wait(350);
    await act(`document.getElementById('vls-generate').click()`);
    await wait(700);
    const running = await read(`({
      cancel: !!document.getElementById('vls-cancel'),
      bar: !!document.querySelector('.vls-bar'),
      progress: (document.querySelector('.vls-progress__meta strong') || {}).textContent || '',
      generateGone: !document.getElementById('vls-generate'),
    })`);
    check(
      'a running render shows a progress bar and a cancel button',
      running.cancel && running.bar && running.generateGone,
      JSON.stringify(running),
    );
    await shot('md-04b-lesson-progress');

    let rendered = null;
    for (let attempt = 0; attempt < 90; attempt++) {
      await wait(500);
      const state = await read(`({
        cards: document.querySelectorAll('.vls-card').length,
        src: (function () {
          var v = document.querySelector('.vls-video');
          return v ? v.src : '';
        })(),
        duration: (function () {
          var v = document.querySelector('.vls-video');
          return v && isFinite(v.duration) ? Math.round(v.duration) : 0;
        })(),
        poster: (function () {
          var s = document.querySelector('.vls-card__poster');
          return s ? getComputedStyle(s).backgroundImage : '';
        })(),
      })`);
      if (state.cards > 0 && state.duration > 0) {
        rendered = state;
        break;
      }
    }
    check(
      'the render lands in the history list',
      !!rendered && rendered.cards === 1,
      JSON.stringify(rendered),
    );
    check(
      'the finished film plays inside the page',
      !!rendered && /\.mp4$/.test(rendered.src) && rendered.duration >= 5,
      JSON.stringify(rendered),
    );
    check(
      'the history card gets a poster frame',
      !!rendered && /url\(/.test(rendered.poster),
      rendered && rendered.poster,
    );

    const libraryItem = await read(`window.luma.video.list().then(function (r) {
      var it = (r.items || [])[0] || {};
      return { exists: !!it.exists, size: it.size || 0, voice: !!it.voice, kind: it.kind };
    })`);
    check(
      'the mp4 is on disk and remembered as a word film',
      libraryItem.exists && libraryItem.size > 20000 && libraryItem.kind === 'words',
      JSON.stringify(libraryItem),
    );
    await shot('md-05-lesson-video');

    // A course chapter is the other source.
    await act(`document.querySelector('[data-tab="chapter"]').click()`);
    await wait(400);
    const chapterTab = await read(`({
      courses: document.querySelectorAll('#vls-course option').length,
      chapters: document.querySelectorAll('#vls-chapter option').length,
      estimate: (document.querySelector('.vls-est') || {}).textContent || '',
    })`);
    check(
      'a course chapter can feed the studio',
      chapterTab.courses >= 4 && chapterTab.chapters >= 3,
      JSON.stringify(chapterTab),
    );
    check(
      'the chapter estimate counts real scenes',
      /[3-9]/.test(chapterTab.estimate),
      chapterTab.estimate,
    );
    await shot('md-05b-lesson-chapter');

    // A chapter really renders too: same encoder, different content shape.
    await act(`document.getElementById('vls-generate').click()`);
    let chapterFilm = null;
    for (let attempt = 0; attempt < 90; attempt++) {
      await wait(500);
      const state = await read(`(function () {
        var cards = document.querySelectorAll('.vls-card').length;
        var v = document.querySelector('.vls-video');
        return { cards: cards, dur: v && isFinite(v.duration) ? Math.round(v.duration) : 0 };
      })()`);
      if (state.cards >= 2 && state.dur > 10) {
        chapterFilm = state;
        break;
      }
    }
    check(
      'a course chapter renders into its own film',
      !!chapterFilm && chapterFilm.cards === 2 && chapterFilm.dur >= 20,
      JSON.stringify(chapterFilm),
    );
    const kinds = await read(`window.luma.video.list().then(function (r) {
      return (r.items || []).map(function (i) { return i.kind + ':' + i.scenes; });
    })`);
    check(
      'the library keeps both films with their kind',
      kinds.length === 2 && kinds[0].indexOf('chapter') === 0,
      JSON.stringify(kinds),
    );
    await shot('md-05b2-lesson-chapter-video');

    // The outline half still works: build one, walk past a checkpoint, pin a note.
    await act(`document.querySelector('[data-tab="words"]').click()`);
    await wait(250);
    await act(`document.getElementById('lesson-build').click()`);
    await wait(700);
    check(
      'a demo outline takes over the stage',
      await read(
        `!!document.querySelector('.lesson-tick') && !!document.querySelector('.lesson-item')`,
      ),
    );
    for (let i = 0; i < 5; i++) {
      await click('#lesson-next');
      await wait(220);
    }
    check(
      'a checkpoint pauses the outline',
      await read(`!!document.querySelector('.lesson-checkpoint')`),
    );
    await click('.lesson-choice');
    await wait(300);
    check(
      'answering the checkpoint enables continue',
      await read(`(document.getElementById('lesson-cp-continue') || {}).disabled === false`),
    );
    await click('#lesson-cp-continue');
    await wait(300);
    check(
      'the outline resumes after the checkpoint',
      await read(`!document.querySelector('.lesson-checkpoint')`),
    );

    await act(
      `document.getElementById('lesson-note').value = 'this one matters'; document.getElementById('lesson-note-add').click()`,
    );
    await wait(400);
    check(
      'a note can be pinned to the outline',
      await read(`document.querySelectorAll('.lesson-note').length === 1`),
    );
    await shot('md-05c-lesson-outline');

    // ffmpeg detection: green when found, an install button when not.
    const detected = await read(`({
      ok: !!document.querySelector('.vls-chip.is-ok'),
      text: (document.querySelector('.vls-chip.is-ok') || {}).textContent || '',
      button: !!document.getElementById('vls-get-ffmpeg'),
    })`);
    check(
      'a detected ffmpeg shows a green chip with its version',
      detected.ok && /ffmpeg\s*\d/.test(detected.text) && !detected.button,
      JSON.stringify(detected),
    );

    // The installer dialog itself needs a machine without ffmpeg, which the
    // suite cannot fake: `window.luma` is a frozen contextBridge object, so
    // stubbing `video.status` is a no-op. The dialog's markup and the
    // download/cancel logic are covered by test/unit/ffmpeg-download.test.js
    // and by a manual probe (see .workbuddy/memory/2026-11-14.md).

    /* ----------------------------- 4. live ------------------------------- */

    await act(`window.Prefs.setMod('live', 'segmentMs', 1000); App.go('live');`);
    await wait(600);
    await click('#live-start');
    await wait(700);
    check(
      'the classroom runs an agenda',
      await read(`document.querySelectorAll('.live-agenda__item').length === 5`),
    );
    check(
      'the class goes live with a transcript',
      await read(
        `!!document.getElementById('live-board') && document.querySelectorAll('.live-line').length >= 2`,
      ),
    );
    await shot('md-06-live');

    // Wait for the teaching segments to finish (10 words × 1s) and the poll to
    // open. The wait polls, so it waits for the STATE and not for a guess
    // about the delay — and when it gives up it prints what it was waiting
    // for, how long it waited and what the board looked like.
    const pollReady = await waitFor(
      `!!document.querySelector('.live-poll')`,
      30000,
      'the live poll opens after the teaching segments',
      `({ lines: document.querySelectorAll('.live-line').length,
         board: !!document.getElementById('live-board'),
         agenda: document.querySelectorAll('.live-agenda__item').length })`,
    );
    check('the class reaches the poll', pollReady);
    if (pollReady) {
      await click('.live-poll__choice');
      await wait(400);
      check(
        'the poll gives feedback',
        await read(
          `!!document.querySelector('.live-poll__choice.is-right, .live-poll__choice.is-wrong')`,
        ),
      );
      await click('#live-to-qa');
      await wait(500);
      check(
        'questions come after the poll',
        await read(`!!document.getElementById('live-question')`),
      );

      await act(
        `document.getElementById('live-question').value = 'mitochondria'; document.getElementById('live-ask').click()`,
      );
      await wait(500);
      check(
        'the teacher answers from the cards',
        await read(
          `document.querySelectorAll('.live-qa__row').length === 1 && document.querySelector('.live-qa__a').textContent.length > 0`,
        ),
        await read(`(document.querySelector('.live-qa__a') || {}).textContent`),
      );
      await shot('md-07-live-qa');

      await click('#live-close');
      await wait(600);
      const live = await read(`({
        done: !!document.querySelector('.live-done'),
        sessions: window.Curriculum.sessions.list().length,
        notes: (document.getElementById('live-out') || {}).value.length || 0,
      })`);
      check('the class ends with a summary', live.done);
      check('the session is recorded', live.sessions === 1, 'sessions=' + live.sessions);
      check('class notes are produced', live.notes > 20, 'notes=' + live.notes);
      await shot('md-08-live-done');
    }

    /* --------------------------- 5. dictation ----------------------------- */

    await act(`App.go('dictation')`);
    await wait(500);
    check('dictation opens on the builder', await read(`!!document.getElementById('dict-start')`));
    const setupPhoto = await read(`(function () {
      var band = document.querySelector('.dict-scene--setup');
      return {
        band: !!band,
        photo: band ? getComputedStyle(band).backgroundImage : '',
        idleWave: band ? band.querySelectorAll('.dict-wave i').length : 0,
      };
    })()`);
    check(
      'the builder is topped by the headphones photo',
      setupPhoto.band &&
        setupPhoto.photo.indexOf('dictation/headphones.png') >= 0 &&
        setupPhoto.idleWave > 10,
      JSON.stringify(setupPhoto),
    );
    await click('#dict-start');
    await wait(700);
    check(
      'the word is hidden and only the input shows',
      await read(
        `!!document.getElementById('dict-input') && !document.querySelector('.dict-card').textContent.includes('mitochondria')`,
      ),
    );
    const runPhoto = await read(`(function () {
      var band = document.querySelector('.dict-card .dict-scene');
      return {
        band: !!band,
        photo: band ? getComputedStyle(band).backgroundImage : '',
        prompt: band ? band.textContent.trim().length : 0,
        inputOutside: !!document.querySelector('.dict-card > .dict-body, .dict-card #dict-input'),
      };
    })()`);
    check(
      'the listening card carries the speaker photo',
      runPhoto.band && runPhoto.photo.indexOf('dictation/listen.png') >= 0 && runPhoto.prompt > 0,
      JSON.stringify(runPhoto),
    );
    await shot('md-09-dictation');

    // the current word is never shown, so read it from the module state
    const word = await read(`(function(){
      var m = window.Luma.get('dictation');
      return m && m.debugWord ? m.debugWord() : '';
    })()`);
    check('the session knows which word it plays', !!word, 'word=' + word);

    // 1. type the word exactly -> it must be graded as fully correct
    await act(`var el = document.getElementById('dict-input'); el.value = ${JSON.stringify(word)};
      el.dispatchEvent(new Event('input'));
      document.getElementById('dict-submit').click();`);
    await wait(360);
    const right = await read(`({
      ok: !!document.querySelector('.dict-feedback.is-ok'),
      green: document.querySelectorAll('.dict-diff__ch.is-same').length,
      total: document.querySelectorAll('.dict-diff__ch').length,
    })`);
    check('a correct answer is graded as correct', right.ok, 'ok=' + right.ok);
    check(
      'every letter of a correct answer is green',
      right.total > 0 && right.green === right.total,
      `green=${right.green}/${right.total}`,
    );
    await shot('md-10a-dictation-right');

    await click('#dict-next');
    await wait(320);

    // 2. type nonsense -> it must be graded as wrong, with a visible diff
    await act(`var el = document.getElementById('dict-input'); el.value = 'zzz';
      el.dispatchEvent(new Event('input'));
      document.getElementById('dict-submit').click();`);
    await wait(360);
    const wrong = await read(`({
      bad: !!document.querySelector('.dict-feedback.is-wrong'),
      cells: document.querySelectorAll('.dict-diff__ch').length,
      marked: document.querySelectorAll('.dict-diff__ch.is-diff, .dict-diff__ch.is-missing, .dict-diff__ch.is-extra').length,
    })`);
    check('a wrong answer is graded as wrong', wrong.bad, 'bad=' + wrong.bad);
    check(
      'the diff marks the letters that differ',
      wrong.cells > 0 && wrong.marked > 0,
      `cells=${wrong.cells} marked=${wrong.marked}`,
    );
    await shot('md-10-dictation-diff');

    // 2b. one letter wrong -> graded as "close", and the diff shows exactly
    //     which letters line up instead of shifting everything
    await click('#dict-next');
    await wait(320);
    // The grader only calls an edit distance of one "close" when the answer
    // has at least four letters, and the queue is shuffled — so advance until
    // such a word turns up instead of betting on the next card.
    let word2 = await read(`window.Luma.get('dictation').debugWord()`);
    for (let i = 0; i < 6 && word2.length < 4; i += 1) {
      await click('#dict-next');
      await wait(260);
      word2 = await read(`window.Luma.get('dictation').debugWord()`);
    }
    // A slip that repeats the last letter would type the word correctly.
    const slip = word2.slice(-1).toLowerCase() === 'q' ? 'x' : 'q';
    const typo = word2.slice(0, -1) + slip;
    await act(`var el = document.getElementById('dict-input'); el.value = ${JSON.stringify(typo)};
      el.dispatchEvent(new Event('input'));
      document.getElementById('dict-submit').click();`);
    await wait(360);
    const close = await read(`({
      close: !!document.querySelector('.dict-feedback.is-close'),
      green: document.querySelectorAll('.dict-diff__ch.is-same').length,
      red: document.querySelectorAll('.dict-diff__ch.is-diff').length,
    })`);
    check(
      'a one-letter slip is graded as close',
      close.close,
      `close=${close.close} word=${word2}`,
    );
    check(
      'the diff keeps the letters that line up',
      close.green >= 1 && close.red >= 1,
      `green=${close.green} red=${close.red}`,
    );
    await shot('md-10b-dictation-close');

    // 3. the rest of the session runs on wrong answers
    for (let i = 0; i < 5; i++) {
      await act(`var el = document.getElementById('dict-input'); el.value = 'zzz';
        el.dispatchEvent(new Event('input'));
        document.getElementById('dict-submit').click();`);
      await wait(300);
      const nextBtn = await read(`!!document.getElementById('dict-next')`);
      if (!nextBtn) break;
      await click('#dict-next');
      await wait(300);
    }
    const dict = await read(`({
      done: !!document.querySelector('.dict-done'),
      missed: document.querySelectorAll('.dict-missed .chip').length,
      right: document.querySelectorAll('.pill.is-live').length,
    })`);
    check('the session ends with a summary', dict.done);
    check('missed words are collected', dict.missed >= 1, 'missed=' + dict.missed);
    const donePhoto = await read(`(function () {
      var band = document.querySelector('.dict-scene--done');
      return { band: !!band, photo: band ? getComputedStyle(band).backgroundImage : '' };
    })()`);
    check(
      'the summary is topped by the finished-page photo',
      donePhoto.band && donePhoto.photo.indexOf('dictation/result.png') >= 0,
      JSON.stringify(donePhoto),
    );
    await shot('md-11-dictation-done');

    /* ---------------------------- 6. contrast ----------------------------- */

    await act(`App.go('contrast')`);
    await wait(500);
    await click('#con-start');
    await wait(700);
    check(
      'the drill shows two meanings and two words',
      await read(
        `document.querySelectorAll('.con-side').length === 2 && document.querySelectorAll('.con-word').length === 2`,
      ),
    );
    await shot('md-12-contrast');

    await click('.con-side');
    await wait(250);
    check(
      'picking a meaning arms the board',
      await read(`document.querySelectorAll('.con-side.is-selected').length === 1`),
    );
    await click('.con-word');
    await wait(300);
    check(
      'the first word lands in its slot',
      await read(
        `(document.querySelector('.con-side__slot') || {}).textContent.indexOf('—') === -1`,
      ),
    );

    await click('.con-side:not(.is-used)');
    await wait(250);
    await click('.con-word:not(.is-used)');
    await wait(400);
    check(
      'the pair is judged and explained',
      await read(
        `!!document.querySelector('.con-contrast') && !!document.querySelector('.con-verdict')`,
      ),
    );
    check(
      'the confusion pair is remembered',
      await read(`window.Curriculum.confusions.list().length === 1`),
    );
    await shot('md-13-contrast-done');

    await click('#con-next');
    await wait(400);
    check(
      'the drill moves to the next pair',
      await read(
        `(((document.querySelector('.con-hud .pill') || {}).textContent || '').trim()).charAt(0) === '2'`,
      ),
      await read(`(document.querySelector('.con-hud .pill') || {}).textContent`),
    );

    /* -------------------------- 7. zh + lifecycle -------------------------- */

    await act(`App.setLanguage('zh'); App.go('lesson')`);
    await wait(700);
    check(
      'the new modes are translated',
      await read(
        `(document.querySelector('.vls-outline .card__title') || {}).textContent === '课程库'`,
      ),
      await read(`(document.querySelector('.vls-outline .card__title') || {}).textContent`),
    );
    await shot('md-14-zh-lesson');
    await act(`App.setLanguage('en')`);

    await act(
      `App.go('import'); App.go('live'); App.go('dictation'); App.go('contrast'); App.go('home');`,
    );
    await wait(800);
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
