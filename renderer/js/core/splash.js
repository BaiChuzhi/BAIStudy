'use strict';

/**
 * splash — the opening clip.
 *
 * Two clips ship (light / dark, `tools/fix-splash.js` builds both) and one is
 * picked at random on every launch. When it ends, the overlay fades out while
 * the app fades in underneath: `html.is-booting` keeps the shell invisible
 * until that moment, so the first paint is the clip and the crossfade is one
 * motion rather than a flash of a half-built page.
 *
 * Rules that keep this from being annoying:
 *   - the clip is skipped by any click or key press (after a 600 ms grace, so
 *     the click that launched the app does not eat it);
 *   - `prefers-reduced-motion` drops the video entirely and uses a 400 ms fade;
 *   - a hard 9.5 s timer reveals the app even if the video never fires `ended`
 *     (a broken file must not leave the user staring at a black rectangle);
 *   - `BAI_SKIP_SPLASH=1` (used by the e2e suites) boots straight in.
 */
(function () {
  const CLIPS = ['light', 'dark'];
  const GRACE_MS = 600;
  const SAFETY_MS = 9500;
  const FADE_MS = 750;

  const root = document.documentElement;
  const state = { startedAt: 0, finished: false, timers: [] };

  const el = () => document.getElementById('splash');

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    state.timers.push(id);
    return id;
  }

  function clearTimers() {
    state.timers.forEach((id) => clearTimeout(id));
    state.timers = [];
  }

  /** One fade for both sides of the crossfade: overlay out, app in. */
  function reveal() {
    if (state.finished) return;
    state.finished = true;
    clearTimers();
    root.classList.remove('is-booting');
    const node = el();
    if (node) {
      node.classList.add('is-out');
      // Hidden, not removed: `play()` can run again (the e2e suite does) and
      // the node is the only thing holding the video element.
      later(() => {
        if (node) node.hidden = true;
      }, FADE_MS + 60);
    }
    document.removeEventListener('keydown', onKey, true);
  }

  function skip() {
    reveal();
  }

  function onKey(event) {
    if (Date.now() - state.startedAt < GRACE_MS) return;
    if (event.key === 'Tab') return; // let keyboard users reach the app
    reveal();
  }

  function arrow(event) {
    if (Date.now() - state.startedAt < GRACE_MS) return;
    event.preventDefault();
    reveal();
  }

  const reduceMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * `ignoreReducedMotion` exists for the one caller that has to see the clip
   * on a machine where the OS turns animations off: the e2e suite that checks
   * the overlay and the hidden shell. Without it the suite silently tests the
   * "reduced motion" branch on such a runner while claiming to test the clip.
   *
   * @param {{clip?: 'light'|'dark', instant?: boolean, ignoreReducedMotion?: boolean}} [opts]
   */
  function play(opts) {
    const node = el();
    const video = document.getElementById('splash-video');
    if (!node || !video) {
      reveal();
      return;
    }

    // Re-playing after a skip (a test, or the debug entry point) has to start
    // from a clean state.
    state.finished = false;
    node.hidden = false;
    node.classList.remove('is-out');
    root.classList.add('is-booting');

    if (reduceMotion() && !(opts && opts.ignoreReducedMotion)) {
      later(reveal, 400);
      return;
    }

    const clip = (opts && opts.clip) || CLIPS[Math.random() < 0.5 ? 0 : 1];
    node.dataset.clip = clip;
    video.poster = `../assets/splash/${clip}.png`;
    video.src = `../assets/splash/${clip}.webm`;
    node.hidden = false;

    const hint = document.getElementById('splash-hint');
    if (hint) {
      // By the time the hint appears the i18n layer is up, so use the app's
      // language rather than the OS one; the fallback covers a slow store.
      later(() => {
        const zh = String(navigator.language || '')
          .toLowerCase()
          .startsWith('zh');
        hint.textContent =
          typeof window.t === 'function'
            ? window.t('splash.skip')
            : zh
              ? '点击任意处跳过'
              : 'Click anywhere to skip';
        hint.classList.add('is-on');
      }, 1200);
    }

    video.addEventListener('ended', reveal, { once: true });
    video.addEventListener('error', reveal, { once: true });
    const played = video.play();
    if (played && typeof played.catch === 'function') played.catch(() => {});

    state.startedAt = Date.now();
    node.addEventListener('click', arrow);
    document.addEventListener('keydown', onKey, true);
    later(reveal, SAFETY_MS);
  }

  window.BaiSplash = {
    play,
    skip,
    isActive: () => {
      const node = el();
      return Boolean(node) && !node.hidden && !state.finished;
    },
    isSkippedByEnv: () => Boolean(window.luma && window.luma.boot && window.luma.boot.skipSplash),
  };

  if (window.BaiSplash.isSkippedByEnv()) {
    // Tests: no clip, no delay, no hidden shell.
    root.classList.remove('is-booting');
    const node = el();
    if (node) {
      node.classList.add('is-out');
      node.hidden = true;
    }
    state.finished = true;
    return;
  }

  play();
})();
