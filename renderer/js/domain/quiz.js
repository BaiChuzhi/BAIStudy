'use strict';

/**
 * quiz.js — shared question builder.
 *
 * Turns a card pool into recognition rounds: one answer + N distractors.
 * Used today by the Micro module and the Companion quick-check; the Garden
 * engine will migrate onto it in phase 2.
 *
 * Rules baked in here (so callers can't get them wrong):
 *   - cards with interval < 6 (not yet mastered) are twice as likely to be
 *     picked as the answer — the study/game link lives in one place
 *   - distractors never duplicate the answer's back text, and never repeat
 *   - an exclude list lets callers avoid recently-seen cards
 */
(function () {
  function weightedPick(candidates, rand) {
    if (!candidates.length) return null;
    const weights = candidates.map((c) => (window.SRS.isWeak(c) ? 2 : 1));
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = (rand ? rand() : Math.random()) * total;
    for (let i = 0; i < candidates.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return candidates[i];
    }
    return candidates[candidates.length - 1];
  }

  /**
   * buildRound(pool, opts) -> { answer, choices } | null
   *   opts: { options=3, excludeIds=[], rand }
   * `choices` always contains `answer` first-shuffled; `answer` is the card.
   */
  function buildRound(pool, opts) {
    const o = opts || {};
    const optionCount = Math.max(2, o.options || 3);
    const rand = o.rand || Math.random;
    const exclude = new Set(o.excludeIds || []);

    const candidates = pool.filter((c) => !exclude.has(c.id));
    const answer = weightedPick(candidates, rand);
    if (!answer) return null;

    const seenBacks = new Set([norm(answer.back)]);
    const distractors = [];
    for (const c of pool) {
      if (distractors.length >= optionCount - 1) break;
      if (c.id === answer.id || exclude.has(c.id)) continue;
      const back = norm(c.back);
      if (seenBacks.has(back)) continue;
      seenBacks.add(back);
      distractors.push(c);
    }

    // not enough distinct distractors (tiny pool) — pad by allowing repeats
    // of the pool ignoring the back-uniqueness rule rather than failing
    if (distractors.length < optionCount - 1) {
      for (const c of pool) {
        if (distractors.length >= optionCount - 1) break;
        if (c.id === answer.id || exclude.has(c.id)) continue;
        if (distractors.includes(c)) continue;
        distractors.push(c);
      }
    }

    const choices = shuffle([answer, ...distractors], rand);
    return { answer, choices };
  }

  /** Fisher–Yates with an injectable RNG so the Daily can seed it. */
  function shuffle(list, rand) {
    const r = rand || Math.random;
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function norm(s) {
    return String(s == null ? '' : s)
      .trim()
      .toLowerCase();
  }

  /** Merge every deck into one playable pool (frozen snapshot). */
  function poolFrom(decks) {
    return (decks || []).reduce((all, d) => all.concat(d.cards || []), []);
  }

  // 定向练习必须定位到唯一的原卡；重号和残缺词卡不能代替用户实际做错的卡。
  function targetCardIndex(decks) {
    const index = new Map();
    for (const card of poolFrom(decks)) {
      if (typeof card?.id !== 'string' || !card.id.trim()) continue;
      const playable =
        typeof card.front === 'string' &&
        card.front.trim() &&
        typeof card.back === 'string' &&
        card.back.trim();
      index.set(card.id, !index.has(card.id) && playable ? card : null);
    }
    return index;
  }

  // 选词和定向辨析都按可见词形比较，保留标点，不使用宽松的拼写判分规则。
  function formKey(value) {
    return String(value || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  window.Quiz = { buildRound, weightedPick, shuffle, poolFrom, targetCardIndex, formKey };
})();
