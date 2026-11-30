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
    check('kernel registers 30 modules', reg.ids.length === 30 && !reg.dup, reg.ids.join(','));
    check(
      'registry ids match the contract',
      expectIds.every((id) => reg.ids.includes(id)),
    );
    check('nav surface has 11 entries', reg.nav.length === 11, reg.nav.join(','));
    check(
      'every module declares mount+unmount',
      await read(
        `window.Luma.list().every(function (m) { return typeof m.mount === 'function' && typeof m.unmount === 'function'; })`,
      ),
    );

    /* ---------------------------- 1b. splash ----------------------------- */

    // Suites boot with BAI_SKIP_SPLASH=1; play the clip on demand so the flow
    // itself is still covered — overlay, hidden shell, one crossfade. The
    // force flag matters on a runner whose OS has animations switched off:
    // splash.js would otherwise take its reduced-motion branch and this check
    // would quietly stop testing the clip.
    await act(`window.BaiSplash.play({ clip: 'dark', ignoreReducedMotion: true })`);
    await wait(700);
    const splash = await read(`({
      node: !!document.getElementById('splash'),
      clip: (document.getElementById('splash') || { dataset: {} }).dataset.clip,
      src: (document.getElementById('splash-video') || {}).currentSrc || '',
      booting: document.documentElement.classList.contains('is-booting'),
      shell: getComputedStyle(document.querySelector('.shell')).opacity,
    })`);
    check(
      'the opening clip plays over a hidden shell',
      splash.node &&
        splash.clip === 'dark' &&
        /splash\/dark\.webm$/.test(splash.src) &&
        splash.booting &&
        Number(splash.shell) < 0.2,
      JSON.stringify(splash),
    );

    await act(`window.BaiSplash.skip()`);
    await wait(900);
    check(
      'the app fades in when the clip ends',
      await read(`(function () {
        var node = document.getElementById('splash');
        return !document.documentElement.classList.contains('is-booting') &&
          !!node && node.hidden &&
          Number(getComputedStyle(document.querySelector('.shell')).opacity) > 0.9;
      })()`),
    );

    /* ------------------------------ 2. nav ------------------------------ */

    const nav = await read(`({
      items: document.querySelectorAll('#nav [data-route]').length,
      captions: document.querySelectorAll('#nav .nav__caption').length,
      badge: (document.querySelector('[data-badge="study"]') || {}).textContent,
      badgeVisible: document.querySelector('[data-badge="study"]') && !document.querySelector('[data-badge="study"]').hidden,
    })`);
    check('nav renders 11 items', nav.items === 11, 'items=' + nav.items);
    check('nav has 4 group captions', nav.captions === 4, 'captions=' + nav.captions);

    // The rail is ~760px tall; the smallest allowed window is 640. Before this
    // was a scroll container, Profile / Pet / Settings were simply clipped with
    // no way to reach them.
    const wide = win.getSize();
    win.setSize(960, 640);
    await wait(500);
    const rail = await read(`(function () {
      var s = document.getElementById('sidebar');
      var prev = s.scrollTop;
      s.scrollTop = s.scrollHeight;
      var last = document.getElementById('nav-settings').getBoundingClientRect();
      var reachable = last.top >= 0 && last.bottom <= window.innerHeight + 1;
      s.scrollTop = prev;
      return {
        overflows: s.scrollHeight > s.clientHeight + 2,
        overflowY: getComputedStyle(s).overflowY,
        reachable: reachable,
      };
    })()`);
    check(
      'at the smallest window the rail overflows and can still reach Settings',
      rail.overflows && rail.overflowY === 'auto' && rail.reachable,
      JSON.stringify(rail),
    );
    win.setSize(wide[0], wide[1]);
    await wait(400);
    check(
      'study badge shows due count',
      // 5000+ bundled cards are new on a fresh profile, so the badge renders
      // its documented 99+ ceiling rather than the exact number.
      nav.badgeVisible && nav.badge === '99+',
      'badge=' + nav.badge,
    );

    // The home page is supposed to sell the product with real figures, so the
    // check compares its shelf against the same registries the modules read —
    // a hard-coded number would drift the first time content is added.
    const home = await read(`(function () {
      var shelf = Array.prototype.map.call(document.querySelectorAll('.shelf-card__num'), function (n) {
        return Number(n.textContent);
      });
      return {
        nextCards: document.querySelectorAll('.next-card').length,
        shelfCards: document.querySelectorAll('.shelf-card').length,
        stats: document.querySelectorAll('.stat').length,
        shelf: shelf,
        courses: (window.CourseData && window.CourseData.courses.length) || 0,
        games: ((window.LobbyGames && window.LobbyGames.GAMES) || []).filter(function (g) {
          return g.status === 'live';
        }).length,
        quiz: (window.CodeQuiz && window.CodeQuiz.questions.length) || 0,
        abilities: (window.Catalog && window.Catalog.entries.length) || 0,
      };
    })()`);
    check(
      'home offers three next steps, four stats and four shelf plates',
      home.nextCards === 3 && home.stats === 4 && home.shelfCards === 4,
      JSON.stringify(home),
    );
    check(
      'the shelf counts match the registries, not a typed-in number',
      home.shelf[0] === home.courses &&
        home.shelf[1] === home.games &&
        home.shelf[2] === home.quiz &&
        home.shelf[3] === home.abilities,
      JSON.stringify(home),
    );
    await shot('mod-01-home');

    /* ------------------------ 1b. profile & medals ----------------------- */

    const navIds = await read(
      `window.Luma.list({ surface: 'nav' }).map(function (m) { return m.id; })`,
    );
    check(
      'the nav carries a profile page and no longer a studio entry',
      navIds.indexOf('profile') >= 0 && navIds.indexOf('studio') < 0,
      navIds.join(','),
    );

    // The two games' progress is temporarily maxed to earn the medals; the
    // snapshot puts it back so the rest of the suite still sees a fresh save.
    const progressBefore = await read(
      `JSON.stringify({ battle: window.Store.data.battle, signal: window.Store.data.signal, medals: window.Store.data.medals, streak: window.Store.data.streak })`,
    );

    await act(`App.go('profile', { tab: 'medals' })`);
    await wait(700);
    const wallLocked = await read(`({
      cards: document.querySelectorAll('.medal-card').length,
      locked: document.querySelectorAll('.medal-card.is-locked').length,
      plates: document.querySelectorAll('.medal3d__plate').length,
      groups: document.querySelectorAll('.medal-group').length,
      inputs: document.querySelectorAll('[data-plate-input]').length,
    })`);
    check(
      'the wall shows six locked medals and offers no plate yet',
      wallLocked.cards === 6 &&
        wallLocked.locked === 6 &&
        wallLocked.plates === 6 &&
        wallLocked.inputs === 0 &&
        wallLocked.groups === 2,
      JSON.stringify(wallLocked),
    );
    await shot('mod-01b-medals-locked');

    await act(`(function () {
      var b = {};
      var s = {};
      for (var w = 1; w <= 5; w += 1) {
        for (var st = 1; st <= 4; st += 1) b['w' + w + '-' + st] = 3;
      }
      for (var i = 1; i <= 12; i += 1) s['m' + i] = 3;
      window.Store.data.battle.stars = b;
      window.Store.data.signal.stars = s;
      window.Medals.mark();
      window.Store.save();
      App.go('profile', { tab: 'medals' });
    })()`);
    await wait(800);
    const earned = await read(`({
      earned: document.querySelectorAll('.medal-card.is-earned').length,
      inputs: document.querySelectorAll('.medal-card [data-plate-input]').length,
      engraves: document.querySelectorAll('.medal-card__engrave').length,
      dates: document.querySelectorAll('.medal-card__date').length,
    })`);
    check(
      'clearing both games earns both medals, and the wall stays read-only',
      earned.earned === 2 && earned.inputs === 0 && earned.dates === 2 && earned.engraves === 2,
      JSON.stringify(earned),
    );

    // The wall does not turn any more: a card is a button that opens a dialog.
    await act(`document.querySelector('[data-open-medal="code-clash"]').click()`);
    await wait(700);
    const dialog = await read(`({
      open: document.getElementById('modal-root').classList.contains('is-open'),
      card: !!document.querySelector('#modal-root .medal3d__card'),
      input: !!document.querySelector('#modal-root [data-plate-input]'),
      tabbable: !!document.querySelector('#modal-root .medal3d__card[tabindex]'),
      still: !!document.querySelector('.medal-card .medal3d__card[data-static]'),
    })`);
    check(
      'a wall card is a still thumbnail that opens the turnable dialog',
      dialog.open && dialog.card && dialog.input && dialog.tabbable && dialog.still,
      JSON.stringify(dialog),
    );

    await act(`(function () {
      var input = document.querySelector('#modal-root [data-plate-input]');
      input.value = '只差一行';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await wait(600);
    const plate = await read(`({
      text: document.querySelector('#modal-root .medal3d__plate').textContent.trim(),
      stored: window.Store.data.medals['code-clash'].text,
    })`);
    check(
      'the plate updates while typing in the dialog, and the line is stored',
      plate.text === '只差一行' && plate.stored === '只差一行',
      JSON.stringify(plate),
    );
    await shot('mod-01c-medals-earned');

    // Check-in milestones read the accumulated days, not the unbroken run:
    // thirty counted days earn the first two and leave the other two locked.
    await act(`(function () {
      window.Store.data.streak = { count: 3, lastDay: null, total: 30 };
      window.Medals.mark();
      window.Store.save();
      App.go('profile', { tab: 'medals' });
    })()`);
    await wait(800);
    const streak = await read(`(function () {
      var card = function (id) { return document.querySelector('[data-medal-card="' + id + '"]'); };
      var plate = function (id) {
        var el = card(id).querySelector('.medal3d__plate');
        return el.textContent.replace(/\\s+/g, ' ').trim();
      };
      return {
        seven: card('streak-7').classList.contains('is-earned'),
        thirty: card('streak-30').classList.contains('is-earned'),
        hundred: card('streak-100').classList.contains('is-locked'),
        year: card('streak-365').classList.contains('is-locked'),
        sevenPlate: plate('streak-7'),
        yearPlate: plate('streak-365'),
        editors: card('streak-30').querySelectorAll('input').length,
      };
    })()`);
    check(
      'thirty counted days earn 7 and 30, leave 100 and 365 locked',
      streak.seven && streak.thirty && streak.hundred && streak.year,
      JSON.stringify(streak),
    );
    check(
      'a milestone plate carries its own day count and takes no engraving',
      /7/.test(streak.sevenPlate) && /365/.test(streak.yearPlate) && streak.editors === 0,
      JSON.stringify(streak),
    );

    const spun = await read(`(function () {
      var card = document.querySelector('#modal-root .medal3d__card');
      var before = card.style.transform;
      card.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      return { before: before, after: card.style.transform };
    })()`);
    check(
      'an arrow key turns the medal inside the dialog',
      spun.before !== spun.after,
      JSON.stringify(spun),
    );

    await act(`document.querySelector('#modal-root [data-act="close"]').click()`);
    await wait(500);
    const closed = await read(`({
      open: document.getElementById('modal-root').classList.contains('is-open'),
      wall: (document.querySelector('[data-medal-card="code-clash"] .medal-card__engrave') || {})
        .textContent || '',
    })`);
    check(
      'closing the dialog writes the line back to the wall',
      !closed.open && closed.wall.indexOf('只差一行') >= 0,
      JSON.stringify(closed),
    );

    // Both games open on an intro/hero screen for a fresh profile; skip those
    // so the check lands on the level select, which is where the button is.
    await act(`(function () {
      window.Store.data.battle.hero = 'male';
      window.Store.data.battle.introSeen = true;
      window.Store.data.signal.introSeen = true;
      window.Store.save();
      App.go('battle');
    })()`);
    await wait(900);
    await act(`document.querySelector('[data-medal-open]').click()`);
    await wait(500);
    const preview = await read(`({
      open: document.getElementById('modal-root').classList.contains('is-open'),
      card: !!document.querySelector('#modal-root .medal3d'),
      title: (document.querySelector('#modal-root h3') || {}).textContent || '',
      expected: window.t('medal.code-clash.name'),
    })`);
    check(
      'the battle level select previews its medal',
      preview.open && preview.card && preview.title === preview.expected,
      JSON.stringify(preview),
    );
    await shot('mod-01d-medal-preview');
    await act(`document.querySelector('#modal-root [data-act="close"]').click()`);
    await wait(300);

    await act(`App.go('signal')`);
    await wait(900);
    check(
      'the signal level select previews its medal',
      await read(`!!document.querySelector('[data-medal-open]')`),
    );

    await act(`(function () {
      var before = ${progressBefore};
      window.Store.data.battle = before.battle;
      window.Store.data.signal = before.signal;
      window.Store.data.medals = before.medals;
      window.Store.data.streak = before.streak;
      window.Store.save();
    })()`);

    await act(`App.go('home')`);
    await wait(500);

    /* -------------------------- 2b. card library ------------------------- */

    await act(`App.go('study')`);
    await wait(600);
    const library = await read(`({
      decks: Array.from(document.querySelectorAll('.deck')).map(function (d) {
        return d.querySelector('.deck__title').textContent + '|' +
          d.querySelector('.deck__meta').textContent;
      }),
    })`);
    check(
      'card library ships the four exam decks, CET first and exams after',
      library.decks.length === 7 &&
        library.decks[0] === 'CET-4 Core|2000 cards' &&
        library.decks[1] === 'CET-6 Core|3000 cards' &&
        library.decks[2] === 'IELTS Core|1200 cards' &&
        library.decks[3] === 'TOEFL Core|2700 cards',
      library.decks.join(','),
    );

    await act(`document.querySelector('[data-manage="deck-cet4"]').click()`);
    await wait(450);
    const manage = await read(`({
      rows: document.querySelectorAll('#card-list .mini-row').length,
      more: !document.getElementById('more-cards').hidden,
      count: document.getElementById('card-count').textContent.trim(),
    })`);
    check(
      'a 2000-card deck opens as a paged list',
      manage.rows === 60 && manage.more,
      manage.count,
    );

    await act(`(function () {
      var s = document.getElementById('card-search');
      s.value = 'comp';
      s.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await wait(300);
    const found = await read(`({
      rows: document.querySelectorAll('#card-list .mini-row').length,
      first: (document.querySelector('#card-list .mini-row__title') || {}).textContent || '',
    })`);
    check(
      'card search narrows a large deck',
      found.rows > 0 && found.rows < 30 && found.first.toLowerCase().indexOf('comp') === 0,
      'rows=' + found.rows + ' first=' + found.first,
    );
    await shot('mod-03-study-library');
    await act(`document.querySelector('#modal-root [data-close]').click()`);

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

    const photoIcons = await read(`Array.prototype.map.call(
      document.querySelectorAll('.hub-card__ic--photo img'),
      function (img) { return { src: img.getAttribute('src'), w: img.naturalWidth }; },
    )`);
    check(
      'every photo icon on the hub actually loads',
      photoIcons.length === 4 && photoIcons.every((p) => p.w > 0),
      JSON.stringify(photoIcons),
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
      await read(`!!(window.Luma.get('battle') && document.querySelector('.cb'))`),
    );
    await shot('mod-03-hub-jump');

    // A module opened from the hub gives the rail's width back to the content.
    const railed = await read(`({
      rail: document.querySelector('.shell').classList.contains('is-rail'),
      width: Math.round(document.getElementById('sidebar').getBoundingClientRect().width),
      expanded: document.getElementById('rail-toggle').getAttribute('aria-expanded'),
    })`);
    check(
      'opening a hub module collapses the sidebar',
      railed.rail && railed.width === 0 && railed.expanded === 'false',
      JSON.stringify(railed),
    );

    await act(`document.getElementById('rail-toggle').click()`);
    await wait(420);
    const reopened = await read(`({
      rail: document.querySelector('.shell').classList.contains('is-rail'),
      width: Math.round(document.getElementById('sidebar').getBoundingClientRect().width),
      expanded: document.getElementById('rail-toggle').getAttribute('aria-expanded'),
    })`);
    check(
      'the arrow brings the sidebar back',
      !reopened.rail && reopened.width > 100 && reopened.expanded === 'true',
      JSON.stringify(reopened),
    );
    await shot('mod-03b-rail-open');

    await act(`App.go('hub')`);
    await wait(600);
    check(
      'a nav page keeps the sidebar out',
      await read(`!document.querySelector('.shell').classList.contains('is-rail')`),
    );

    /* --------------------------- 3b. the lobby --------------------------- */

    await act(`App.go('lobby')`);
    await wait(900);
    const hall = await read(`({
      sections: document.querySelectorAll('.lb-railbtn[data-section]').length,
      exit: !!document.querySelector('[data-exit]'),
      cards: document.querySelectorAll('#lb-grid [data-card]').length,
      active: (document.querySelector('.lb-railbtn.is-active') || {}).dataset.section,
    })`);
    check(
      'the lobby rail has five sections and an exit',
      hall.sections === 5 && hall.exit,
      JSON.stringify(hall),
    );
    check(
      'the hall still opens on its six doors',
      hall.cards === 6 && hall.active === 'hall',
      JSON.stringify(hall),
    );
    const hallArt = await read(`(function () {
      var cards = Array.prototype.slice.call(document.querySelectorAll('#lb-grid [data-card]'));
      return {
        withArt: cards.filter(function (c) { return !!c.querySelector('.lb-card__art'); }).length,
        loaded: cards.every(function (c) {
          var img = c.querySelector('.lb-card__art');
          return img && img.complete && img.naturalWidth > 0;
        }),
      };
    })()`);
    check(
      'every door carries a painted cover, and all six decode',
      hallArt.withArt === 6 && hallArt.loaded,
      JSON.stringify(hallArt),
    );
    await shot('mod-04-lobby-hall');

    await act(`document.querySelector('.lb-railbtn[data-section="games"]').click()`);
    await wait(900);
    const lib = await read(`({
      section: document.getElementById('lb-root').dataset.section,
      cards: document.querySelectorAll('.lb-gcard').length,
      planned: document.querySelectorAll('.lb-gcard.is-planned').length,
      photos: Array.prototype.filter.call(
        document.querySelectorAll('.lb-gcard__photo'),
        function (img) { return img.naturalWidth > 0; },
      ).length,
    })`);
    check(
      'the library lists every game',
      lib.section === 'games' && lib.cards === 10,
      JSON.stringify(lib),
    );
    check('three cabinets are still placeholders', lib.planned === 3, JSON.stringify(lib));
    // Three placeholders plus Word Garden, which now has a painted cover of
    // its own — an unloaded image would report naturalWidth 0.
    check('every cover that exists loads', lib.photos === 6, JSON.stringify(lib));
    await shot('mod-04b-lobby-games');

    // one finished run, recorded through the same path the games use
    await act(`window.LumaGames.record({ slug: 'word-garden', score: 321, correct: 6, wrong: 1 })`);
    await wait(500);

    await act(`document.querySelector('.lb-railbtn[data-section="ranking"]').click()`);
    await wait(800);
    const rank = await read(`({
      section: document.getElementById('lb-root').dataset.section,
      chips: document.querySelectorAll('#lb-rank-chips .lb-chip').length,
      empty: !!document.querySelector('.lb-empty'),
    })`);
    check(
      'the ranking offers every game and its empty state',
      rank.section === 'ranking' && rank.chips === 11 && rank.empty,
      JSON.stringify(rank),
    );

    await act(`document.querySelector('.lb-railbtn[data-section="records"]').click()`);
    await wait(800);
    const rec = await read(`({
      rows: document.querySelectorAll('.lb-rec__row').length,
      text: (document.querySelector('.lb-rec__row') || {}).textContent || '',
    })`);
    check(
      'the run recorded a moment ago shows up in records',
      rec.rows >= 1 && /321/.test(rec.text),
      JSON.stringify(rec),
    );
    await shot('mod-04c-lobby-records');

    await act(`document.querySelector('.lb-railbtn[data-section="settings"]').click()`);
    await wait(600);
    const set = await read(`({
      rows: document.querySelectorAll('.lb-set__row').length,
      switches: document.querySelectorAll('.lb-switch').length,
      hasName: !!document.getElementById('lb-name'),
    })`);
    check(
      'lobby settings expose the player name and two switches',
      set.rows === 4 && set.switches === 2 && set.hasName,
      JSON.stringify(set),
    );

    await act(
      `var i = document.getElementById('lb-name'); i.value = 'LobbyTester'; i.dispatchEvent(new Event('change'));`,
    );
    await wait(300);
    check(
      'the player name persists to the save',
      await read(`window.Store.data.profile.name === 'LobbyTester'`),
    );

    await act(`document.querySelector('[data-exit]').click()`);
    await wait(800);
    check(
      'the exit button leaves the hall',
      await read(`document.getElementById('view').innerHTML.indexOf('lb-root') < 0`),
    );

    /* ----------------------------- 3c. the pet ---------------------------- */

    await act(`App.go('pet')`);
    await wait(1300);
    const pet = await read(`({
      video: !!document.getElementById('pet-video'),
      clip: (document.getElementById('pet-video') || {}).currentSrc || '',
      tasks: document.querySelectorAll('.pet-task').length,
      cans: document.querySelectorAll('.pet-task__reward.can').length,
      kibbles: document.querySelectorAll('.pet-task__reward:not(.can)').length,
      feedDisabled: Array.prototype.every.call(
        document.querySelectorAll('.pet-feed__btn'),
        function (b) { return b.disabled; },
      ),
      aff: (document.querySelector('.pet-meter__num') || {}).textContent || '',
    })`);
    check(
      'the task board is two short tasks and one long one',
      pet.tasks === 3 && pet.cans === 1 && pet.kibbles === 2,
      JSON.stringify(pet),
    );
    check(
      'the cat clip is attached and decoded',
      pet.video && /assets\/pet\//.test(pet.clip),
      pet.clip,
    );
    check('an empty pantry disables both feed buttons', pet.feedDisabled);
    check('affection starts at zero', /^0\b/.test(pet.aff.replace(/\s/g, ' ')), pet.aff);
    await shot('mod-05-pet.png');

    const bag = await read(`({
      slots: document.querySelectorAll('.pet-slot').length,
      blank: document.querySelectorAll('.pet-slot.is-blank').length,
      go: document.querySelectorAll('[data-go]').length,
      label: (document.querySelector('[data-go]') || {}).textContent || '',
    })`);
    check(
      'every task can send you to the page it belongs to',
      bag.go === 3 && bag.label.trim().length > 0,
      JSON.stringify(bag),
    );
    check(
      'the backpack draws its slots even when empty',
      bag.slots === 4 && bag.blank === 2,
      JSON.stringify(bag),
    );

    // The Go button must land on the module that owns the counter.
    const jump = await read(`(function () {
      var btn = document.querySelector('[data-go]');
      var task = (window.Store.data.pet.tasks || []).find(function (t) { return t.key === btn.dataset.go; });
      btn.click();
      return task ? task.metric : '';
    })()`);
    await wait(800);
    const landed = await read(
      `(document.querySelector('#nav .nav__item.is-active') || {}).dataset.route || ''`,
    );
    const expected = { cards: 'study', dictation: 'dictation', focus: 'focus' }[jump];
    check(
      'Go opens the module behind the task',
      landed === expected,
      `metric=${jump} route=${landed}`,
    );
    await act(`window.App.go('pet')`);
    await wait(900);

    // A finished task can be collected, and the food can be fed.
    await act(`(function () {
      var p = window.Store.data.pet;
      var runs = (window.LumaGames.log('dictation-rush') || []).length;
      p.affection = 0;
      p.food = { kibble: 0, can: 1 };
      // "Finish one dictation", with the baseline taken before the run below —
      // the counter the page reads is the real one.
      p.tasks = [{ key: 'kibble-dictation', kind: 'kibble', metric: 'dictation', need: 1, minutes: 5,
        base: { cards: 0, focus: 0, dictation: runs }, addedAt: Date.now() }];
      window.Store.save();
      window.LumaGames.record({ slug: 'dictation-rush', score: 10, correct: 1, wrong: 0 });
      window.App.go('home');
      window.App.go('pet');
    })()`);
    await wait(900);
    const ready = await read(`({
      claimable: !!document.querySelector('[data-claim]'),
      progress: (document.querySelector('.pet-task__meta') || {}).textContent || '',
    })`);
    check('a task with its bar full offers Collect', ready.claimable, JSON.stringify(ready));

    await act(`document.querySelector('[data-claim]').click()`);
    await wait(400);
    check(
      'collecting puts the food in the pantry',
      await read(`window.Store.data.pet.food.kibble === 1`),
    );

    const stocked = await read(`({
      count: (document.querySelector('[data-slot="kibble"] .pet-slot__count') || {}).textContent || '',
      head: (document.getElementById('pet-bag-count') || {}).textContent || '',
    })`);
    check(
      'collected food shows up in the backpack with its count',
      // one can was seeded for the feed test, plus the kibble just collected
      stocked.count === '×1' && /2/.test(stocked.head),
      JSON.stringify(stocked),
    );

    await act(`document.querySelector('.pet-feed__btn[data-feed="kibble"]').click()`);
    await wait(600);
    const fed = await read(`({
      aff: window.Store.data.pet.affection,
      kibble: window.Store.data.pet.food.kibble,
      clip: (document.getElementById('pet-video') || {}).currentSrc || '',
    })`);
    check(
      'feeding spends the food and raises affection by two',
      fed.aff === 2 && fed.kibble === 0,
      JSON.stringify(fed),
    );
    check('the cat plays the eating clip', /eat-kibble/.test(fed.clip), fed.clip);
    await shot('mod-05b-pet-fed.png');

    // Two missed twelve-hour windows cost six points, applied on the next visit.
    await act(`(function () {
      var p = window.Store.data.pet;
      p.affection = 20;
      p.lastFedAt = Date.now() - 25 * 3600 * 1000;
      p.decayAt = p.lastFedAt;
      window.Store.save();
      window.App.go('home');
      window.App.go('pet');
    })()`);
    await wait(900);
    check(
      'a day without food costs affection',
      await read(`window.Store.data.pet.affection === 14`),
      'aff=' + (await read(`window.Store.data.pet.affection`)),
    );

    /* --------------------------- 3d. code clash -------------------------- */

    await act(
      `window.Store.data.battle = { hero: '', stars: {}, unlock: 'w1-1', introSeen: false };
       window.Store.save(); App.go('battle')`,
    );
    await wait(1200);
    const clashFilm = await read(`(function () {
      var v = document.querySelector('.cb-film__video');
      return {
        video: !!v,
        src: v ? v.querySelector('source').getAttribute('src') : '',
        poster: v ? v.getAttribute('poster') : '',
        skip: !!document.querySelector('[data-skip]'),
        start: !!document.querySelector('[data-start]'),
      };
    })()`);
    check(
      'first entry opens the intro film',
      clashFilm.video &&
        /intro\/one-line-apart-intro\.mp4$/.test(clashFilm.src) &&
        /intro\/poster\.jpg$/.test(clashFilm.poster) &&
        clashFilm.skip &&
        clashFilm.start,
      JSON.stringify(clashFilm),
    );
    await shot('mod-06a-clash-intro');

    await act(`document.querySelector('[data-skip]').click()`);
    await wait(700);
    check(
      'skipping the film is remembered and reveals the character choice',
      (await read(`window.Store.data.battle.introSeen`)) === true &&
        (await read(`document.querySelectorAll('[data-hero]').length`)) === 2,
    );

    const clashSelect = await read(`({
      cards: document.querySelectorAll('[data-hero]').length,
      loaded: Array.prototype.every.call(
        document.querySelectorAll('.cb-hero__art img'),
        function (img) { return img.complete && img.naturalWidth > 0; },
      ),
    })`);
    check(
      'code clash opens on character choice',
      clashSelect.cards === 2 && clashSelect.loaded,
      JSON.stringify(clashSelect),
    );

    await act(`document.querySelector('[data-hero="female"]').click()`);
    await wait(900);
    const clashMap = await read(`({
      spots: document.querySelectorAll('.cb-spot').length,
      chips: document.querySelectorAll('.cb-stage').length,
      hero: window.Store.data.battle.hero,
    })`);
    check(
      'picking a hero stores it and shows the five islands',
      clashMap.spots === 5 && clashMap.chips === 4 && clashMap.hero === 'female',
      JSON.stringify(clashMap),
    );

    await act(`document.querySelector('.cb-stage:not(.is-locked)').click()`);
    await wait(900);
    const clashBattle = await read(`(function () {
      var foe = document.getElementById('cb-enemy');
      return {
        code: !!document.querySelector('.cb-code'),
        blank: document.querySelectorAll('.cb-blank').length,
        heroHearts: document.querySelectorAll('#cb-hero-hp .cb-heart.is-full').length,
        enemyHearts: document.querySelectorAll('#cb-enemy-hp .cb-heart.is-full').length,
        clock: (document.getElementById('cb-clock') || {}).textContent || '',
        round: (document.querySelector('.cb-quiz__round') || {}).textContent || '',
        attack: foe ? foe.dataset.attack : '',
        hit: foe ? foe.dataset.hit : '',
      };
    })()`);
    check(
      'a stage opens a timed question with one blank',
      clashBattle.code && clashBattle.blank === 1 && /^[45]:\d\d$/.test(clashBattle.clock),
      JSON.stringify(clashBattle),
    );
    check(
      'both sides start with their hearts',
      clashBattle.heroHearts === 5 && clashBattle.enemyHearts === 3,
      JSON.stringify(clashBattle),
    );
    check(
      'a normal stage is four rounds and the foe has an attack and a hit pose',
      /of 4/.test(clashBattle.round) &&
        /enemy-1-attack\.png$/.test(clashBattle.attack) &&
        /enemy-1-hit\.png$/.test(clashBattle.hit),
      JSON.stringify(clashBattle),
    );

    await act(`(function () {
      var question = window.CodeQuiz.stage(1, 1).questions[0];
      document.getElementById('cb-input').value = question.answer[0];
      document.getElementById('cb-form').dispatchEvent(new Event('submit'));
    })()`);
    // The right-answer path holds the explanation for 1.9 s before advancing.
    await wait(2300);
    const afterHit = await read(`({
      enemy: document.querySelectorAll('#cb-enemy-hp .cb-heart.is-full').length,
      round: (document.querySelector('.cb-quiz__round') || {}).textContent || '',
      pose: (document.getElementById('cb-enemy') || {}).getAttribute
        ? document.getElementById('cb-enemy').getAttribute('src')
        : '',
    })`);
    check(
      'a right answer costs the enemy a heart and advances the round',
      afterHit.enemy === 2 && /of 4/.test(afterHit.round) && /Question 2/.test(afterHit.round),
      JSON.stringify(afterHit),
    );
    await shot('mod-06b-clash-battle');

    // A miss must teach before it moves on.
    await act(`(function () {
      document.getElementById('cb-input').value = 'definitely not the line';
      document.getElementById('cb-form').dispatchEvent(new Event('submit'));
    })()`);
    await wait(1600);
    const missed = await read(`({
      review: !!document.querySelector('.cb-review'),
      answer: (document.querySelector('.cb-code--answer') || {}).textContent || '',
      hero: document.querySelectorAll('#cb-hero-hp .cb-heart.is-full').length,
      go: !!document.querySelector('[data-continue]'),
      correct: document.querySelectorAll('#cb-enemy-hp .cb-heart.is-full').length,
    })`);
    check(
      'a wrong answer costs a heart and shows the right line',
      missed.review && missed.go && missed.answer.trim() === '{name}' && missed.hero === 4,
      JSON.stringify(missed),
    );
    check('a wrong answer does not damage the enemy', missed.correct === 2, JSON.stringify(missed));
    await shot('mod-06c-clash-review');

    await act(`document.querySelector('[data-continue]').click()`);
    await wait(500);
    check(
      'continuing moves to the next round',
      /Question 3/.test(
        await read(`(document.querySelector('.cb-quiz__round') || {}).textContent || ''`),
      ),
    );

    await act(`document.querySelector('[data-quit]').click()`);
    await wait(500);

    // Boss stage: its own sheet, five hearts, six rounds, and a banner.
    await act(`window.Store.data.battle.unlock = 'w1-4'; window.Store.save(); App.go('lobby')`);
    await wait(400);
    await act(`App.go('battle')`);
    await wait(800);
    await act(`document.querySelectorAll('.cb-stage')[3].click()`);
    await wait(800);
    const clashBoss = await read(`(function () {
      var foe = document.getElementById('cb-enemy');
      return {
        src: foe ? foe.getAttribute('src') : '',
        attack: foe ? foe.dataset.attack : '',
        hit: foe ? foe.dataset.hit : '',
        hearts: document.querySelectorAll('#cb-enemy-hp .cb-heart').length,
        round: (document.querySelector('.cb-quiz__round') || {}).textContent || '',
        intro: !!document.querySelector('.cb-intro'),
        name: (document.querySelector('.cb-hud__foe') || {}).textContent || '',
        bossSkin: document.querySelector('.cb--battle').classList.contains('is-boss'),
      };
    })()`);
    check(
      'the boss brings its own sheet, palette and five hearts',
      /boss-1-idle\.png$/.test(clashBoss.src) && clashBoss.hearts === 5 && clashBoss.bossSkin,
      JSON.stringify(clashBoss),
    );
    check(
      'the boss also ships attack and hit poses',
      /boss-1-attack\.png$/.test(clashBoss.attack) && /boss-1-hit\.png$/.test(clashBoss.hit),
      JSON.stringify(clashBoss),
    );
    check(
      'the boss stage is six rounds and announces itself',
      /of 6/.test(clashBoss.round) && clashBoss.intro && clashBoss.name.length > 0,
      JSON.stringify(clashBoss),
    );
    await shot('mod-06d-clash-boss');

    /* --------------------------- 3e. signal maze ------------------------- */

    await act(
      `window.Store.data.signal = { stars: {}, unlocked: 1, introSeen: false };
       window.Store.save(); App.go('signal')`,
    );
    await wait(1100);
    const mazeFilm = await read(`(function () {
      var v = document.querySelector('.sg-film__video');
      return {
        video: !!v,
        src: v ? v.querySelector('source').getAttribute('src') : '',
        poster: v ? v.getAttribute('poster') : '',
        skip: !!document.querySelector('[data-skip]'),
        start: !!document.querySelector('[data-start]'),
      };
    })()`);
    check(
      'first entry to signal maze plays the intro film',
      mazeFilm.video &&
        /intro\/signal-maze-intro\.mp4$/.test(mazeFilm.src) &&
        /intro\/poster\.jpg$/.test(mazeFilm.poster) &&
        mazeFilm.skip &&
        mazeFilm.start,
      JSON.stringify(mazeFilm),
    );
    await shot('mod-07a-signal-intro');

    await act(`document.querySelector('[data-skip]').click()`);
    await wait(700);
    check(
      'skipping the film is remembered',
      (await read(`window.Store.data.signal.introSeen`)) === true &&
        (await read(`document.querySelectorAll('[data-level]').length`)) === 12,
    );

    const maze = await read(`({
      levels: document.querySelectorAll('[data-level]').length,
      sandbox: !!document.querySelector('[data-sandbox]'),
      chapters: document.querySelectorAll('.sg-chapter').length,
      replay: !!document.querySelector('[data-film]'),
    })`);
    check(
      'signal maze opens with 12 levels, 4 chapters, a sandbox and a replay pill',
      maze.levels === 12 && maze.chapters === 4 && maze.sandbox && maze.replay,
      JSON.stringify(maze),
    );

    await act(`document.querySelector('[data-level="m1"]').click()`);
    await wait(600);
    const mazeStraight = await read(`({
      tools: document.querySelectorAll('.sg-tool').length,
      cells: document.querySelectorAll('.sg-cell').length,
      empty: (document.querySelector('.sg-empty') || {}).textContent || '',
    })`);
    check(
      'the first level is wiring only, with no parts',
      mazeStraight.tools === 0 && mazeStraight.cells === 54 && mazeStraight.empty.length > 0,
      JSON.stringify(mazeStraight),
    );

    await act(`(function () {
      document.querySelector('[data-port="a:0:out"]').click();
      document.querySelector('[data-port="out1:0:in"]').click();
    })()`);
    await wait(300);
    check(
      'a wire can be drawn between two ports',
      (await read(`document.querySelectorAll('.sg-wire:not(.is-preview)').length`)) === 1,
    );
    await act(`document.querySelector('[data-action="submit"]').click()`);
    await wait(600);
    const mazeFirst = await read(`({
      stars: window.Store.data.signal.stars.m1 || 0,
      unlocked: window.Store.data.signal.unlocked,
      text: (document.querySelector('.sg-result__text') || {}).textContent || '',
    })`);
    check(
      'the first level passes its seven cases and unlocks the next',
      mazeFirst.stars === 3 && mazeFirst.unlocked === 2 && /7/.test(mazeFirst.text),
      JSON.stringify(mazeFirst),
    );

    await act(`document.querySelector('[data-action="back"]').click()`);
    await wait(500);
    await act(`document.querySelector('[data-level="m2"]').click()`);
    await wait(500);
    await act(`(function () {
      document.querySelector('.sg-tool[data-type="not"]').click();
      document.querySelector('[data-cx="4"][data-cy="2"]').click();
    })()`);
    await wait(300);
    const notId = await read(`document.querySelector('.sg-part').dataset.id`);
    await act(`(function () {
      document.querySelector('[data-port="a:0:out"]').click();
      document.querySelector('[data-port="${notId}:0:in"]').click();
      document.querySelector('[data-port="${notId}:0:out"]').click();
      document.querySelector('[data-port="out1:0:in"]').click();
    })()`);
    await wait(300);
    const wired = await read(`({
      wires: document.querySelectorAll('.sg-wire:not(.is-preview)').length,
      cost: (document.querySelector('[data-chip-cost]') || {}).textContent || '',
    })`);
    check(
      'placing a NOT and wiring both ends costs one',
      wired.wires === 2 && /1/.test(wired.cost),
      JSON.stringify(wired),
    );

    await act(`document.querySelector('[data-action="submit"]').click()`);
    await wait(600);
    const mazeNot = await read(`({
      stars: window.Store.data.signal.stars.m2 || 0,
      unlocked: window.Store.data.signal.unlocked,
    })`);
    check(
      'a correct build passes the hidden cases too, not just the sample',
      mazeNot.stars === 3 && mazeNot.unlocked === 3,
      JSON.stringify(mazeNot),
    );
    await shot('mod-07-signal');

    await act(`document.querySelector('[data-action="back"]').click()`);
    await wait(500);
    await act(`document.querySelector('[data-sandbox]').click()`);
    await wait(600);
    const sandbox = await read(`({
      tools: document.querySelectorAll('.sg-tool').length,
      inputs: document.querySelectorAll('[data-wave-input]').length,
      budget: (document.querySelector('[data-chip-cost]') || {}).textContent || '',
    })`);
    check(
      'the sandbox offers every part and editable input waveforms',
      sandbox.tools === 7 && sandbox.inputs > 0 && !/\/\s*$/.test(sandbox.budget),
      JSON.stringify(sandbox),
    );

    /* ----------------------------- 4. micro ----------------------------- */

    await act(`App.go('micro')`);
    await wait(600);
    const setup = await read(`({
      lens: document.querySelectorAll('#micro-len .chip').length,
      decks: document.querySelectorAll('#micro-deck .chip').length,
      startEnabled: !document.getElementById('micro-go').disabled,
      words: (document.querySelector('#micro-len .chip.is-active small') || {}).textContent || '',
      preview: (function () {
        var img = document.querySelector('.mcb-preview img');
        return { src: img.getAttribute('src'), loaded: img.complete && img.naturalWidth > 0 };
      })(),
    })`);
    check('micro setup offers 3 lengths', setup.lens === 3, 'lens=' + setup.lens);
    check(
      'micro setup offers every deck plus the "all cards" chip',
      setup.decks === 8,
      'decks=' + setup.decks,
    );
    check('micro can start with the seed decks', setup.startEnabled);
    check(
      'the default slot shows its own photo and word count',
      setup.preview.loaded &&
        setup.preview.src.indexOf('focus-5.png') >= 0 &&
        /8/.test(setup.words),
      JSON.stringify(setup.preview) + ' words=' + setup.words,
    );
    await shot('mod-04-micro-setup');

    // nothing learned yet: the entry is there, the list is honest about it
    await act(`document.getElementById('micro-seen').click()`);
    await wait(350);
    const blank = await read(`({
      rows: document.querySelectorAll('.mcb-seenrow').length,
      empty: (document.querySelector('.mcb-seen__empty') || {}).textContent || '',
      toolbar: !!document.getElementById('mcb-seen-q'),
    })`);
    check(
      'the learned list starts empty and says so',
      blank.rows === 0 && blank.empty.length > 0 && !blank.toolbar,
      JSON.stringify(blank),
    );
    await shot('mod-04b-micro-learned-empty');
    await act(`document.getElementById('mcb-seen-back').click()`);
    await wait(300);

    // picking a deck must actually narrow where the words come from
    await act(`document.querySelector('#micro-deck [data-deck="deck-cet4"]').click()`);
    await wait(220);
    check(
      'choosing a deck narrows the pool to it',
      await read(`/2000/.test(document.getElementById('micro-pool').textContent)`),
    );
    await act(`document.getElementById('micro-go').click()`);
    await wait(450);
    check(
      'the burst draws from the chosen deck',
      await read(`(function () {
        var word = document.querySelector('.mcb-word').textContent.trim();
        var deck = window.Store.data.decks.filter(function (d) { return d.id === 'deck-cet4'; })[0];
        return !!deck && deck.cards.some(function (c) { return c.front === word; });
      })()`),
    );
    await act(`document.getElementById('mcb-quit').click()`);
    await wait(250);

    // the shortest slot must draw exactly five words
    await act(`document.querySelector('#micro-len [data-min="3"]').click()`);
    await wait(220);
    check(
      'picking three minutes swaps to the three-minute backdrop',
      await read(
        `(function(){var img=document.querySelector('.mcb-preview img');return img.getAttribute('src').indexOf('focus-3.png')>=0 && img.complete && img.naturalWidth>0;})()`,
      ),
    );

    await act(`document.getElementById('micro-go').click()`);
    await wait(600);
    const learn = await read(`({
      word: (document.querySelector('.mcb-word') || {}).textContent || '',
      meaning: (document.querySelector('.mcb-meaning') || {}).textContent || '',
      step: (document.querySelector('.mcb-foot span') || {}).textContent || '',
      image: getComputedStyle(document.querySelector('.mcb--run')).backgroundImage,
    })`);
    check(
      'a burst starts by showing a word to memorise',
      learn.word.length > 0 && learn.meaning.length > 0,
    );
    check(
      'the burst runs on its time-specific backdrop',
      learn.image.indexOf('focus-3.png') >= 0,
      learn.image,
    );
    check('three minutes means five words', /1 \/ 5|1 of 5/.test(learn.step), learn.step);
    await shot('mod-05-micro-learn');

    // remember all five, then the recognition round begins
    for (let i = 0; i < 4; i++) {
      await act(`document.getElementById('mcb-next').click()`);
      await wait(120);
    }
    await act(`document.getElementById('mcb-next').click()`);
    await wait(300);
    check('memory hands over to choosing', await read(`!!document.querySelector('.mcb-options')`));
    await shot('mod-05b-micro-choose');

    // a language switch re-renders the module but must not restart the burst
    await act(`App.setLanguage('zh')`);
    await wait(350);
    const switched = await read(`({
      choosing: !!document.querySelector('.mcb-options'),
      step: (document.querySelector('.mcb-foot span') || {}).textContent || '',
    })`);
    check(
      'switching language keeps the burst in place',
      switched.choosing && /1 \/ 5/.test(switched.step),
      JSON.stringify(switched),
    );
    await act(`App.setLanguage('en')`);
    await wait(350);

    // the same screen must stay readable in the dark theme
    await act(`Prefs.setAp('theme', 'dark')`);
    await wait(450);
    await shot('mod-05d-micro-dark');
    await act(`Prefs.setAp('theme', 'light')`);
    await wait(450);

    // The prompt and its option buttons render in one pass, but the previous
    // card stays on screen for a beat after "next". A fixed 160 ms sleep was
    // long enough on a warm machine and not on the CI runner, where the read
    // saw the old prompt beside the new options and reported the right word as
    // missing. Wait for the prompt to actually change instead.
    const learned = [];
    let prevPrompt = '';
    for (let i = 0; i < 5; i++) {
      if (i > 0) {
        await waitFor(
          `(function () {
             var p = document.querySelector('.mcb-prompt');
             return !!p && p.textContent.trim() !== ${JSON.stringify(prevPrompt)};
           })()`,
          4000,
          'micro question ' + (i + 1) + ' renders',
        );
      }
      const picked = await read(`(function(){
        var prompt = document.querySelector('.mcb-prompt').textContent.trim();
        var pool = window.Quiz.poolFrom(window.Store.data.decks);
        var card = pool.filter(function (c) { return c.back.trim() === prompt; })[0];
        var buttons = Array.prototype.slice.call(document.querySelectorAll('.mcb-option'));
        var index = buttons.findIndex(function (b) { return !!card && b.textContent.indexOf(card.front) >= 0; });
        if (index >= 0) buttons[index].click();
        return { index: index, word: card && card.front, prompt: prompt };
      })()`);
      check(
        'recognition ' + (i + 1) + ' offers the right word',
        picked.index >= 0,
        JSON.stringify(picked),
      );
      learned.push(picked.word);
      prevPrompt = picked.prompt;
      await act(`document.getElementById('mcb-next').click()`);
    }
    await waitFor(`!!document.getElementById('mcb-answer')`, 6000, 'spelling takes over');
    check('choosing hands over to spelling', await read(`!!document.getElementById('mcb-answer')`));

    for (let i = 0; i < 5; i++) {
      if (i > 0) {
        // Same race, one screen later: the answer box is still filled with the
        // previous word until the next card mounts.
        await waitFor(
          `(function () {
             var el = document.getElementById('mcb-answer');
             return !!el && el.value === '';
           })()`,
          4000,
          'spelling card ' + (i + 1) + ' renders',
        );
      }
      await act(`(function(){
        var el = document.getElementById('mcb-answer');
        el.value = ${JSON.stringify(learned[i] || '')};
        el.dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('mcb-form').requestSubmit();
      })()`);
      const accepted = await waitFor(
        `!!document.querySelector('.mcb-feedback.is-right')`,
        4000,
        'spelling ' + (i + 1) + ' accepted',
      );
      check('spelling ' + (i + 1) + ' is accepted', accepted);
      if (i === 0) await shot('mod-05c-micro-spell');
      await act(`document.getElementById('mcb-next').click()`);
    }

    const report = await read(`({
      rows: document.querySelectorAll('.mcb-wordrow').length,
      title: (document.querySelector('#mcb-done-title') || {}).textContent || '',
      seen: window.Programs.micro.learnedIn(window.Quiz.poolFrom(window.Store.data.decks)),
      reps: window.Store.data.decks.reduce(function (n, deck) {
        return n + deck.cards.filter(function (c) {
          return ${JSON.stringify(learned)}.indexOf(c.front) >= 0 && (c.reps || 0) > 0;
        }).length;
      }, 0),
      runs: window.Programs.micro.runs().length,
    })`);
    check('the report lists every word of the burst', report.rows === 5, 'rows=' + report.rows);
    check('the report counts five learned words', /5/.test(report.title), report.title);
    check('the drawn words are remembered', report.seen >= 5, 'seen=' + report.seen);
    check('each word is graded in the shared SRS', report.reps >= 5, 'reps=' + report.reps);
    check('the burst is recorded once', report.runs === 1, 'runs=' + report.runs);
    await shot('mod-06-micro-report');

    // a second burst must not repeat the five words we just learned
    await act(`document.getElementById('micro-again').click()`);
    await wait(600);
    const second = await read(`({
      word: (document.querySelector('.mcb-word') || {}).textContent || '',
      step: (document.querySelector('.mcb-foot span') || {}).textContent || '',
    })`);
    check(
      'the next burst draws fresh words',
      second.word.length > 0 && JSON.stringify(learned).indexOf(second.word) < 0,
      JSON.stringify(second),
    );

    // leave mid-session, come back: must land on setup, no timers left
    await act(`document.getElementById('mcb-quit').click()`);
    await wait(300);
    check('leaving a burst returns to setup', await read(`!!document.getElementById('micro-go')`));

    // the learned words stay readable after the burst is over
    const entry = await read(`(document.getElementById('micro-seen') || {}).textContent || ''`);
    check('setup counts the learned words', /5/.test(entry), entry.trim());
    await act(`document.getElementById('micro-seen').click()`);
    await wait(350);
    const seenView = await read(`({
      rows: document.querySelectorAll('.mcb-seenrow').length,
      words: Array.prototype.map.call(document.querySelectorAll('.mcb-seenrow__w'), function (el) {
        return el.textContent.trim();
      }),
      count: (document.getElementById('mcb-seen-count') || {}).textContent || '',
      decks: document.querySelectorAll('#mcb-seen-decks .chip').length,
      hasSearch: !!document.getElementById('mcb-seen-q'),
    })`);
    check('the learned list opens from setup', seenView.rows >= 5, 'rows=' + seenView.rows);
    check(
      'every word of the burst is in the learned list',
      learned.every((word) => seenView.words.indexOf(word) >= 0),
      JSON.stringify(seenView.words),
    );
    check(
      'the learned list can be narrowed by deck',
      seenView.hasSearch && seenView.decks >= 2 && seenView.count.length > 0,
      JSON.stringify(seenView),
    );
    await shot('mod-06b-micro-learned');
    await act(`Prefs.setAp('theme', 'dark')`);
    await wait(450);
    await shot('mod-06c-micro-learned-dark');
    await act(`Prefs.setAp('theme', 'light')`);
    await wait(450);
    await act(`App.setLanguage('zh')`);
    await wait(450);
    await shot('mod-06d-micro-learned-zh');
    const zhSeen = await read(`({
      title: (document.getElementById('mcb-seen-title') || {}).textContent || '',
      back: (document.getElementById('mcb-seen-back') || {}).textContent || '',
    })`);
    check(
      'the learned list speaks Chinese too',
      /学过的词/.test(zhSeen.title) && /返回设置/.test(zhSeen.back),
      JSON.stringify(zhSeen),
    );
    await act(`App.setLanguage('en')`);
    await wait(450);

    // searching it narrows the list without leaving the page
    await act(`(function () {
      var el = document.getElementById('mcb-seen-q');
      el.value = ${JSON.stringify(learned[0] || '')};
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await wait(300);
    const hit = await read(`({
      rows: document.querySelectorAll('.mcb-seenrow').length,
      word: (document.querySelector('.mcb-seenrow__w') || {}).textContent || '',
    })`);
    check(
      'searching the learned list narrows it to that word',
      hit.rows >= 1 &&
        hit.rows < seenView.rows &&
        hit.word.toLowerCase().indexOf(learned[0].toLowerCase()) >= 0,
      JSON.stringify(hit),
    );
    await act(`document.getElementById('mcb-seen-back').click()`);
    await wait(300);
    check(
      'leaving the learned list returns to setup',
      await read(`!!document.getElementById('micro-go')`),
    );

    await act(`App.go('hub')`);
    await wait(300);
    await act(`App.go('micro')`);
    await wait(400);
    check('re-entering micro lands on setup', await read(`!!document.getElementById('micro-go')`));

    // a wrong pick must be marked, with the right word still visible
    await act(`document.querySelector('#micro-len [data-min="3"]').click()`);
    await wait(200);
    await act(`document.getElementById('micro-go').click()`);
    await wait(500);
    for (let i = 0; i < 5; i++) {
      await act(`document.getElementById('mcb-next').click()`);
      await wait(110);
    }
    const wrongIndex = await read(`(function(){
      var prompt = document.querySelector('.mcb-prompt').textContent.trim();
      var pool = window.Quiz.poolFrom(window.Store.data.decks);
      var card = pool.filter(function (c) { return c.back.trim() === prompt; })[0];
      var buttons = Array.prototype.slice.call(document.querySelectorAll('.mcb-option'));
      var index = buttons.findIndex(function (b) { return !!card && b.textContent.indexOf(card.front) < 0; });
      if (index >= 0) buttons[index].click();
      return index;
    })()`);
    await wait(250);
    const marked = await read(`({
      wrong: document.querySelectorAll('.mcb-option.is-wrong').length,
      right: document.querySelectorAll('.mcb-option.is-right').length,
      text: (document.querySelector('.mcb-feedback') || {}).textContent || '',
      next: !!document.getElementById('mcb-next'),
    })`);
    check(
      'a wrong pick is marked and the right word still shows',
      wrongIndex >= 0 &&
        marked.wrong === 1 &&
        marked.right === 1 &&
        marked.text.length > 0 &&
        marked.next,
      JSON.stringify(marked),
    );
    await act(`document.getElementById('mcb-quit').click()`);
    await wait(250);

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

    /* ---------------------- 5b. podcast & card film ----------------------- */

    await act(`App.go('media')`);
    await wait(900);
    const film = await read(`(function () {
      var deck = window.Store.data.decks[0];
      var cards = (deck.cards || []).length;
      var nextEl = document.querySelector('.media-group.is-next');
      return {
        hero: !!document.querySelector('.media-hero'),
        decks: document.querySelectorAll('.media-deck').length,
        groups: document.querySelectorAll('.media-group').length,
        expected: Math.ceil(cards / 25),
        cards: cards,
        nextIndex: nextEl ? Number(nextEl.dataset.group) : -1,
        summary: (document.querySelector('.media-focus__title p') || {}).textContent || '',
      };
    })()`);
    check(
      'a 2,000-card deck becomes a map of 25-card groups, not one long list',
      film.hero && film.cards > 1000 && film.groups === film.expected && film.nextIndex === 0,
      JSON.stringify({ cards: film.cards, groups: film.groups, expected: film.expected }),
    );
    check(
      'the map counts the deck in groups and cards',
      film.summary.includes(`0/${film.cards}`) && film.summary.includes(`0/${film.expected}`),
      JSON.stringify(film),
    );
    await shot('mod-05b-card-film-map');

    // 在同一轮事件中打开字幕并暂停，确保退出前确实没有播完任何一张卡。
    await act(`document.querySelector('[data-mode="slides"]').click();
      document.querySelector('.media-group.is-next').click();
      document.getElementById('media-toggle').click()`);
    const playing = await read(`({
      phase: !!document.querySelector('.media--play'),
      lines: document.querySelectorAll('.media-line').length,
      title: (document.querySelector('.media-hero--play h1') || {}).textContent || '',
      expected: window.t('media.groupOf', {
        n: 1,
        total: Math.ceil((window.Store.data.decks[0].cards || []).length / 25),
      }),
      count: (document.getElementById('media-count') || {}).textContent || '',
    })`);
    check(
      'starting a group plays exactly 25 cards',
      playing.phase && playing.lines === 25 && playing.count === '1 / 25',
      JSON.stringify(playing),
    );
    check(
      'the player names the group it is in',
      playing.title === playing.expected,
      JSON.stringify({ title: playing.title, expected: playing.expected }),
    );

    await act(`document.getElementById('media-finish').click()`);
    const saved = await read(`(() => {
      const deck = Store.data.decks[0];
      const progress = Programs.media.progress(deck.id, 0);
      return {
        resumable: !!document.querySelector('.media--done #media-continue'),
        marked: Programs.media.groupDone(deck.id, 0),
        heard: progress.heard.length,
        atFirst: progress.cursor === deck.cards[0].id,
        summary: document.querySelector('.media-done__deck-head b').textContent,
        expected: t('media.deckSummary', { done: 0, total: ${film.expected}, pct: 0 }),
      };
    })()`);
    check(
      '首词未播完就退出，只保存位置，不增加已听词数或完组数',
      saved.resumable &&
        !saved.marked &&
        saved.heard === 0 &&
        saved.atFirst &&
        saved.summary === saved.expected,
      JSON.stringify(saved),
    );

    await act(`document.getElementById('media-map').click()`);
    const backToMap = await read(`({
      done: document.querySelectorAll('.media-group.is-done').length,
      firstNew: !!document.querySelector('.media-group.is-new[data-group="0"]'),
      nextIndex: Number(document.querySelector('.media-group.is-next').dataset.group),
      resume: !!document.querySelector('.media-resume #media-start'),
    })`);
    check(
      '早退后仍可续听第一组，分组列表不打勾也不前移',
      backToMap.done === 0 && backToMap.firstNew && backToMap.nextIndex === 0 && backToMap.resume,
      JSON.stringify(backToMap),
    );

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
