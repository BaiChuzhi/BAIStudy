'use strict';

/**
 * shoot-readme.js — capture the screenshots the README shows.
 *
 * README images have to be committed, so they live under `docs/screenshots/`
 * instead of `test/shots/` (git-ignored scratch). Everything here is the real
 * renderer at 1440×900, light theme, Chinese UI, with a profile that has enough
 * history that the pages look used rather than empty.
 *
 *   node tools/shoot-readme.js            # capture, trim, compress to JPG
 *   node tools/shoot-readme.js --raw      # keep the PNGs too
 *
 * Re-shoot after a UI change; the README points at these exact file names.
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'screenshots');
const RAW = path.join(OUT, 'raw');
const FFMPEG = path.join(ROOT, 'tools', 'ffmpeg', 'ffmpeg.exe');
const KEEP_RAW = process.argv.includes('--raw');
const ONLY_ARG = process.argv.find((a) => a.startsWith('--only='));
const ONLY = ONLY_ARG ? ONLY_ARG.slice('--only='.length) : '';

const { app, BrowserWindow } = require('electron');
process.env.BAI_SKIP_SPLASH = '1';
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'bai-readme-')));
require(path.join(ROOT, 'test', 'helpers', 'e2e-env.js'));
require(path.join(ROOT, 'main.js'));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  await wait(2400);
  const win = BrowserWindow.getAllWindows()[0];
  win.setSize(1440, 900);
  const js = (code) => win.webContents.executeJavaScript(code);

  const errors = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 2) errors.push(String(message).slice(0, 160));
  });

  fs.mkdirSync(RAW, { recursive: true });
  // A filtered run must export only what it just captured, not leftovers.
  if (ONLY) {
    for (const f of fs.readdirSync(RAW).filter((f) => f.endsWith('.png'))) {
      fs.rmSync(path.join(RAW, f));
    }
  }
  const crops = new Map();

  /**
   * A screenshot of a short page is mostly empty background. Measure where the
   * content actually ends and crop there (with a little air), so the figures do
   * not sit in a pool of white. The crop is applied at export, in device pixels.
   */
  // Where each page should end, in CSS pixels, measured from the rendered page.
  // A cut on a row boundary reads as a screenshot; a cut through a card reads
  // as a bug — so these are pinned rather than guessed from the DOM (floating
  // decorations such as the lobby mascot made the guess jump around).
  const CLIP = {
    home: 876, // under the first shelf row
    lobby: 900, // full window: the CTA sits low and the pet floats beside it
    'battle-map': 660, // the painting's bottom edge
    'signal-select': 646, // after the sandbox band
    'signal-board': 646, // board, waveform panel and the hint line
    'signal-compare': 900, // full board: the comparison card sits below the waveform
    courses: 670, // exactly two rows of course cards
    hub: 869, // last capability card that is fully on screen
    'micro-card': 486, // the question card
    profile: 900, // the overview fits one screen
    // The check-in family, scrolled to the top: a little is trimmed off the
    // top because the previous row's footers stay in view above the heading.
    medals: { top: 178, h: 1000 },
  };

  const shot = async (name) => {
    const png = await win.webContents.capturePage();
    fs.writeFileSync(path.join(RAW, `${name}.png`), png.toPNG());
    // Cut at the bottom of the last thing the viewport shows *in full*. A card
    // that is only half on screen is therefore never included — which is what
    // makes the figure end on a row boundary instead of through a card.
    const box = await js(`(function () {
      var winH = window.innerHeight;
      var bottom = 0;
      Array.prototype.forEach.call(document.body.querySelectorAll('*'), function (n) {
        var r = n.getBoundingClientRect();
        if (r.height < 24 || r.width < 80) return;
        // Full-height wrappers always reach the bottom of the viewport; only
        // the cards and rows inside them say where the content really ends.
        if (r.height > winH * 0.6) return;
        if (r.bottom > winH - 4) return;
        if (r.bottom > bottom) bottom = r.bottom;
      });
      return { bottom: Math.round(bottom || winH) };
    })()`);
    const size = png.getSize();
    const dpr = size.width / 1440;
    const clip = CLIP[name];
    const top = clip && typeof clip === 'object' ? clip.top : 0;
    const wanted = clip && typeof clip === 'object' ? clip.h : clip;
    const cssH = Math.min(1200, wanted || Math.max(520, box.bottom + 18));
    // Even dimensions: a JPEG cannot be cropped to an odd height in every
    // pixel format, and ffmpeg fails the whole encode when it cannot.
    const h = Math.round(cssH * dpr);
    const offset = Math.round(top * dpr);
    crops.set(name, {
      h: h - (h % 2),
      top: offset - (offset % 2),
      winH: size.height,
      w: size.width - (size.width % 2),
    });
    console.log('shot', name, `${size.width}x${size.height}`, '-> crop', crops.get(name).h);
  };

  // One bad selector must not kill the whole shoot.
  const step = async (name, fn) => {
    if (ONLY && name !== ONLY) return;
    try {
      await fn();
    } catch (error) {
      console.log('skip', name, String(error.message).slice(0, 120));
    }
  };

  // A profile that has been used for a while: twelve days in a row, most of both
  // games cleared, a normal day's focus behind it.
  await js(`(function () {
    var S = window.Store;
    S.data.profile.onboarded = true;
    S.data.profile.name = '白初枝';
    S.data.settings.lang = 'zh';
    S.data.settings.appearance.theme = 'light';
    S.data.streak = { count: 12, last: new Date().toISOString().slice(0, 10) };
    S.data.daily[S.dayKey()] = { focusMin: 78, reviewed: 46, sessions: 3, correct: 34, wrong: 6 };
    S.data.battle = {
      hero: 'female',
      stars: { 'w1-1': 3, 'w1-2': 3, 'w1-3': 2, 'w1-4': 2, 'w2-1': 3, 'w2-2': 2, 'w2-3': 1 },
      unlock: 'w2-4',
      introSeen: true,
    };
    S.data.signal = {
      stars: { m1: 3, m2: 3, m3: 3, m4: 2, m5: 3, m6: 2, m7: 2, m8: 1, m9: 2 },
      unlocked: 12,
      introSeen: true,
    };
    S.save();
    window.I18N.setLang('zh');
    window.Prefs.apply();
    App.render();
    var o = document.getElementById('onboarding');
    if (o) { o.classList.remove('is-open'); o.style.display = 'none'; }
  })()`);

  await step('home', async () => {
    await js(`App.go('home')`);
    await wait(1500);
    await shot('home');
  });

  await step('lobby', async () => {
    await js(`App.go('lobby')`);
    await wait(1700);
    await shot('lobby');
  });

  await step('battle', async () => {
    await js(`App.go('battle')`);
    await wait(1500);
    // The map opens the current world's stage dock; close it so the shot is the
    // painting rather than the painting behind a panel.
    await js(
      `(function () { var c = document.querySelector('[data-close]'); if (c) c.click(); })()`,
    );
    await wait(400);
    await shot('battle-map');
  });

  await step('signal', async () => {
    await js(`App.go('signal')`);
    await wait(1200);
    await shot('signal-select');
    // The broken half adder ships pre-wired, so this is a board with parts and
    // cables on it without driving the whole editor by hand.
    await js(`document.querySelector('[data-level="m12"]').click()`);
    await wait(1100);
    await shot('signal-board');
  });

  await step('signal-compare', async () => {
    await js(`App.go('signal')`);
    await wait(1200);
    // The broken half adder ships pre-wired: keeping it as a baseline and then
    // pulling one wire gives a real before/after comparison to photograph.
    await js(`document.querySelector('[data-level="m12"]').click()`);
    await wait(1100);
    await js(`document.querySelector('[data-action="keep"]').click()`);
    await wait(500);
    await js(`(function () {
      var wire = document.querySelector('.sg-wire[data-wire]');
      if (wire) wire.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    })()`);
    await wait(700);
    await shot('signal-compare');
  });

  await step('courses', async () => {
    await js(`App.go('courses')`);
    await wait(1300);
    await shot('courses');
  });

  await step('hub', async () => {
    await js(`App.go('hub')`);
    await wait(1300);
    await shot('hub');
  });

  await step('micro', async () => {
    await js(`App.go('micro')`);
    await wait(1100);
    await js(`(function () { var b = document.getElementById('micro-go'); if (b) b.click(); })()`);
    await wait(1400);
    await shot('micro-card');
  });

  // The profile page and its medal wall: the wall only says something once the
  // medals are earned, so these last two shots get a finished save.
  await step('profile', async () => {
    // The wall is six cards tall now; a 900px window would cut the check-in
    // family off the bottom of the figure.
    win.setSize(1440, 1240);
    await wait(600);
    await js(`(function () {
      var b = {};
      var s = {};
      for (var w = 1; w <= 5; w += 1) {
        for (var st = 1; st <= 4; st += 1) b['w' + w + '-' + st] = 3;
      }
      for (var i = 1; i <= 12; i += 1) s['m' + i] = 3;
      window.Store.data.battle.stars = b;
      window.Store.data.signal.stars = s;
      // A year and a bit: all four check-in medals earned, so the figure shows
      // the cards rather than four locked placeholders.
      window.Store.data.streak = { count: 12, lastDay: null, total: 400 };
      window.Medals.mark();
      window.Medals.setText('code-clash', '只差一行');
      window.Medals.setText('signal-maze', '把波形接回家');
      window.Store.save();
    })()`);
    await js(`App.go('profile', { tab: 'overview' })`);
    await wait(1400);
    await shot('profile');
    await js(`App.go('profile', { tab: 'medals' })`);
    await wait(1200);
    // Six cards do not fit one screen; the figure is about the check-in set,
    // which is the part that is new and the part with four different styles.
    await js(
      `(function () {
         var group = document.querySelector('[data-group="checkin"]');
         if (group) group.scrollIntoView({ block: 'start' });
       })()`,
    );
    await wait(500);
    await shot('medals');
  });

  console.log('errors', errors.length, errors.slice(0, 3));

  for (const file of fs.readdirSync(RAW).filter((f) => f.endsWith('.png'))) {
    const name = file.replace(/\.png$/, '');
    const from = path.join(RAW, file);
    const to = path.join(OUT, `${name}.jpg`);
    const c = crops.get(name);
    const filter =
      c && c.h < c.winH - 4 ? `crop=${c.w}:${c.h}:0:${c.top || 0},scale=1440:-2` : 'scale=1440:-2';
    try {
      execFileSync(
        FFMPEG,
        ['-y', '-hide_banner', '-loglevel', 'error', '-i', from, '-q:v', '3', '-vf', filter, to],
        { stdio: 'inherit' },
      );
      console.log('jpg', `${name}.jpg`, `${Math.round(fs.statSync(to).size / 1024)} KB`);
    } catch (error) {
      console.log('jpg-fail', name, String(error.message).slice(0, 200));
    }
  }

  // GitHub renders the README in both themes; the wordmark is dark navy, so a
  // cream twin is generated from it by keeping the alpha and replacing the
  // colour. Recolouring the pixels is safe because the glyph shape lives in the
  // alpha channel — no halo, no re-drawn outlines.
  if (!ONLY) {
    try {
      const BRAND = path.join(ROOT, 'docs', 'brand');
      fs.mkdirSync(BRAND, { recursive: true });
      execFileSync(
        FFMPEG,
        [
          '-y',
          '-hide_banner',
          '-loglevel',
          'error',
          '-i',
          path.join(ROOT, 'assets', 'brand', 'png', 'lockup.png'),
          '-vf',
          'lutrgb=r=0xF3:g=0xEF:b=0xE2,format=rgba',
          '-frames:v',
          '1',
          path.join(BRAND, 'lockup-light.png'),
        ],
        { stdio: 'inherit' },
      );
      console.log('brand', 'lockup-light.png');
    } catch (error) {
      console.log('brand-fail', String(error.message).slice(0, 120));
    }
  }

  if (!KEEP_RAW) fs.rmSync(RAW, { recursive: true, force: true });
  app.exit(0);
});
