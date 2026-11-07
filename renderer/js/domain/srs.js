'use strict';

/**
 * srs.js — the spaced-repetition engine, shared by every learning surface.
 *
 * Study reviews, Micro bursts, the Garden game and the Companion plan all
 * grade cards through this one module. Card fields it relies on:
 *   { id, front, back, ease, interval, dueAt, reps, lapses, lastReview }
 */
(function () {
  const DAY = 86400000;

  /** Apply one grade ('again' | 'good' | 'easy') to a card, in place. */
  function grade(card, g) {
    card.reps = (card.reps || 0) + 1;
    card.lastReview = Date.now();
    if (g === 'again') {
      card.lapses = (card.lapses || 0) + 1;
      card.ease = Math.max(1.3, (card.ease || 2.5) - 0.2);
      card.interval = 0;
      card.dueAt = Date.now() + 10 * 60 * 1000; // back in 10 minutes
    } else if (g === 'good') {
      card.interval = card.interval > 0
        ? Math.min(180, Math.round(card.interval * (card.ease || 2.5)))
        : 1;
      card.dueAt = Date.now() + card.interval * DAY;
    } else {
      card.ease = Math.min(3.2, (card.ease || 2.5) + 0.15);
      card.interval = card.interval > 0
        ? Math.min(365, Math.round(card.interval * (card.ease + 0.8)))
        : 3;
      card.dueAt = Date.now() + card.interval * DAY;
    }
    return card;
  }

  /** Cards whose dueAt has passed. */
  function due(cards, at) {
    const ts = at || Date.now();
    return (cards || []).filter((c) => (c.dueAt || 0) <= ts);
  }

  /** 0–100: share of cards that have reached a stable interval. */
  function mastery(cards) {
    const list = cards || [];
    if (!list.length) return 0;
    const learned = list.filter((c) => (c.interval || 0) >= 6).length;
    return Math.round((learned / list.length) * 100);
  }

  /** Cards still "young" — these get extra weight when picking questions. */
  function isWeak(card) {
    return (card.interval || 0) < 6;
  }

  window.SRS = { grade, due, mastery, isWeak };
})();
