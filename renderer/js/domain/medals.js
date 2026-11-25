'use strict';

/**
 * medals — the two completion medals, and the rule for earning each one.
 *
 * A medal is not a counter the UI increments: it is *derived* from the save.
 * 一行之差 is earned when every stage of every island carries at least one
 * star; 信号迷宫 when all twelve levels do. Deriving it means a restored
 * backup, a reset or a hand-edited save can never leave a medal that the
 * progress does not support.
 *
 * The only thing stored is what the progress cannot tell us: **when** the
 * medal was first earned, and the line the player engraved on the plate.
 * That record is stamped by `mark()`, which the two game modules call at the
 * moment they write a star — so the date is the date, not "when the wall was
 * opened for the first time".
 */
(function () {
  /** The blank brass plate fits this many characters before the type shrinks. */
  const MAX_TEXT = 14;

  const LIST = [
    {
      id: 'code-clash',
      game: 'battle',
      art: 'code-clash-front',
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
      game: 'signal',
      art: 'signal-maze-front',
      keys() {
        const levels = (window.SignalLevels && window.SignalLevels.levels) || [];
        return levels.map((l) => l.id);
      },
      stars() {
        return (window.Store.data.signal || {}).stars || {};
      },
    },
  ];

  function get(id) {
    return LIST.find((medal) => medal.id === id) || null;
  }

  /** { done, total } — a stage counts once it has a star, not once it is open. */
  function progress(id) {
    const medal = get(id);
    if (!medal) return { done: 0, total: 0 };
    const keys = medal.keys();
    const stars = medal.stars();
    const done = keys.filter((key) => (stars[key] || 0) > 0).length;
    return { done, total: keys.length };
  }

  function earned(id) {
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
    const p = progress(id);
    const rec = record(id);
    return { id, earned: earned(id), at: rec.at, text: rec.text, progress: p };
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
      if (!rec.at) {
        rec.at = Date.now();
        changed = true;
      }
    }
    return changed;
  }

  /**
   * Engrave the plate. Refused when the medal is not earned — the wall shows a
   * lock instead of an input, but the rule lives here so a script cannot skip it.
   */
  function setText(id, raw) {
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
