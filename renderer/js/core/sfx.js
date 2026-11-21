'use strict';

/**
 * core/sfx.js — tiny sound player for the game modules.
 *
 * The cues are one file each (see `tools/gen-sfx.js`) and are preloaded into
 * `Audio` objects. `play()` clones the node instead of rewinding it, because a
 * fight can fire two hits 120 ms apart and a single element would cut the first
 * one off.
 *
 * Respects `settings.sound`, so the existing switch in Settings still means
 * something. Missing files are not errors: the game must stay playable if a cue
 * fails to load, it just goes quiet.
 */
(function () {
  const BASE = '../assets/games/code-clash/sfx/';
  const CUES = [
    'swing',
    'hit',
    'enemy-attack',
    'hero-hurt',
    'boss-roar',
    'victory',
    'defeat',
    'tick',
  ];

  const pool = new Map();
  const VOLUME = { default: 0.42, tick: 0.22, 'boss-roar': 0.5, victory: 0.5, defeat: 0.45 };

  function enabled() {
    const store = window.Store;
    const settings = store && store.data && store.data.settings;
    return !settings || settings.sound !== false;
  }

  function preload() {
    CUES.forEach((name) => {
      if (pool.has(name)) return;
      const audio = new Audio(BASE + name + '.wav');
      audio.preload = 'auto';
      audio.volume = VOLUME[name] != null ? VOLUME[name] : VOLUME.default;
      audio.addEventListener('error', () => pool.delete(name), { once: true });
      pool.set(name, audio);
    });
  }

  /**
   * Play a cue. `delay` is in milliseconds and exists for combos: the swing
   * lands before the impact, so the two cues are scheduled instead of stacked.
   */
  function play(name, delay) {
    if (!enabled()) return;
    const source = pool.get(name);
    if (!source) return;
    const fire = () => {
      try {
        const node = source.cloneNode();
        node.volume = source.volume;
        const done = () => node.remove();
        node.addEventListener('ended', done, { once: true });
        const started = node.play();
        if (started && typeof started.catch === 'function') started.catch(() => {});
        // A cloned node that never fires `ended` (window hidden) must not leak.
        setTimeout(done, 2500);
      } catch (err) {
        /* audio is a nicety, never a reason to break the game */
      }
    };
    if (delay) setTimeout(fire, delay);
    else fire();
  }

  window.Sfx = { play, preload, enabled, cues: CUES.slice() };
})();
