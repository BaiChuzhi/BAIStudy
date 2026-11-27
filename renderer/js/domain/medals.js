'use strict';

/**
 * medals — six medals in two families, and the rule for earning each one.
 *
 *   completion  一行之差 (every stage starred) · 信号迷宫 (all twelve levels)
 *   check-in    7 · 30 · 100 · 365 days that counted
 *
 * A medal is not a counter the UI increments: it is *derived* from the save.
 * The game medals read the two star maps; the check-in medals read
 * `Store.streakTotal()`, which is days that ever counted — not the run that is
 * still alive. Breaking a streak must not take a medal back, and a restored
 * backup must not leave one that the progress cannot support.
 *
 * The only thing stored is what the progress cannot tell us: **when** the
 * medal was first earned, and (for the two game medals) the line engraved on
 * the plate. `mark()` stamps dates; the game modules call it after writing a
 * star, and `Store.touch()` calls it when a day is counted.
 */
(function () {
  /** The blank brass plate fits this many characters before the type shrinks. */
  const MAX_TEXT = 14;

  const LIST = [
    {
      id: 'code-clash',
      kind: 'completion',
      game: 'battle',
      art: 'code-clash-front',
      back: 'code-clash-back',
      edge: 'metal',
      editable: true,
      /** Every stage of the five islands, as the battle module keys them. */
      keys() {
        const quiz = window.CodeQuiz;
        if (!quiz || typeof quiz.stageKeys !== 'function') return [];
        return quiz.stageKeys().map((s) => 'w' + s.world + '-' + s.stage);
      },
      stars() {
        return (window.Store.data.battle || {}).stars || {};
      },
    },
    {
      id: 'signal-maze',
      kind: 'completion',
      game: 'signal',
      art: 'signal-maze-front',
      back: 'signal-maze-back',
      edge: 'metal',
      editable: true,
      keys() {
        const levels = (window.SignalLevels && window.SignalLevels.levels) || [];
        return levels.map((l) => l.id);
      },
      stars() {
        return (window.Store.data.signal || {}).stars || {};
      },
    },
    // The check-in set is printed posters rather than photographed brass —
    // same card component, four palettes of its own.
    { id: 'streak-7', kind: 'checkin', days: 7, art: 'streak-7-front', back: 'streak-7-back' },
    { id: 'streak-30', kind: 'checkin', days: 30, art: 'streak-30-front', back: 'streak-30-back' },
    {
      id: 'streak-100',
      kind: 'checkin',
      days: 100,
      art: 'streak-100-front',
      back: 'streak-100-back',
    },
    {
      id: 'streak-365',
      kind: 'checkin',
      days: 365,
      art: 'streak-365-front',
      back: 'streak-365-back',
    },
  ];

  function get(id) {
    return LIST.find((medal) => medal.id === id) || null;
  }

  /** A day counts when its bucket carries any activity at all. */
  function hasActivity(bucket) {
    if (!bucket || typeof bucket !== 'object') return false;
    return (
      (bucket.focusMin || 0) > 0 ||
      (bucket.reviewed || 0) > 0 ||
      (bucket.sessions || 0) > 0 ||
      (bucket.correct || 0) > 0 ||
      (bucket.wrong || 0) > 0
    );
  }

  /**
   * { done, total }. A game stage counts once it has a star, not once it is
   * open; a check-in milestone counts days that ever counted, capped at the
   * milestone so a 400-day wall does not read "400 / 365".
   */
  function progress(id) {
    const medal = get(id);
    if (!medal) return { done: 0, total: 0 };
    if (medal.kind === 'checkin') {
      const days = window.Store.streakTotal();
      return { done: Math.min(days, medal.days), total: medal.days };
    }
    const keys = medal.keys();
    const stars = medal.stars();
    const done = keys.filter((key) => (stars[key] || 0) > 0).length;
    return { done, total: keys.length };
  }

  function earned(id) {
    const medal = get(id);
    if (!medal) return false;
    if (medal.kind === 'checkin') return window.Store.streakTotal() >= medal.days;
    const p = progress(id);
    return p.total > 0 && p.done === p.total;
  }

  /** The persisted slice, repaired in place so a damaged save cannot crash a page. */
  function store() {
    const data = window.Store.data;
    if (!data.medals || typeof data.medals !== 'object' || Array.isArray(data.medals)) {
      data.medals = {};
    }
    return data.medals;
  }

  function record(id) {
    const all = store();
    if (!all[id] || typeof all[id] !== 'object') all[id] = { at: 0, text: '' };
    if (typeof all[id].text !== 'string') all[id].text = '';
    if (typeof all[id].at !== 'number') all[id].at = 0;
    return all[id];
  }

  function state(id) {
    const medal = get(id);
    const p = progress(id);
    const rec = record(id);
    return {
      id,
      kind: medal ? medal.kind : 'completion',
      days: medal && medal.days ? medal.days : 0,
      editable: Boolean(medal && medal.editable),
      count: medal && medal.kind === 'checkin' ? window.Store.streakTotal() : 0,
      earned: earned(id),
      at: rec.at,
      text: rec.text,
      progress: p,
    };
  }

  /**
   * When the Nth active day happened, read from the daily buckets, so a save
   * that is already 200 days old gets 7 / 30 / 100 dated correctly instead of
   * "today, when the wall was first opened".
   */
  function dayReached(days) {
    const daily = window.Store.data.daily || {};
    const keys = Object.keys(daily)
      .filter((k) => hasActivity(daily[k]))
      .sort();
    if (keys.length < days) return Date.now();
    const stamp = new Date(keys[days - 1] + 'T12:00:00').getTime();
    return Number.isFinite(stamp) ? stamp : Date.now();
  }

  /**
   * Stamp medals that are earned but not yet dated. Called by the two game
   * modules after they write a star, and by the award scene; a no-op when
   * nothing is new, so it is safe to call on every save.
   */
  function mark() {
    let changed = false;
    for (const medal of LIST) {
      if (!earned(medal.id)) continue;
      const rec = record(medal.id);
      if (rec.at) continue;
      rec.at = medal.kind === 'checkin' ? dayReached(medal.days) : Date.now();
      changed = true;
    }
    return changed;
  }

  /**
   * Engrave the plate. Refused when the medal is not earned — the wall shows a
   * lock instead of an input, but the rule lives here so a script cannot skip it.
   */
  function setText(id, raw) {
    const medal = get(id);
    if (!medal || !medal.editable) return false;
    if (!earned(id)) return false;
    const text = String(raw == null ? '' : raw)
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_TEXT);
    const rec = record(id);
    if (!rec.at) rec.at = Date.now();
    if (rec.text === text) return false;
    rec.text = text;
    window.Store.save();
    return true;
  }

  window.Medals = { LIST, MAX_TEXT, get, progress, earned, state, mark, setText, store };
})();
