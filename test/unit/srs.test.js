'use strict';

/**
 * srs.test.js — unit tests for the spaced-repetition scheduler.
 *
 * The scheduler is the one piece of maths every learning surface shares
 * (study review, micro burst, the garden game, the companion plan), so a
 * silent drift in it would quietly corrupt every user's review schedule.
 * The clock is injected, so every interval is asserted exactly — no
 * tolerance windows, no flakes.
 */

const { test } = require('node:test');
const assert = require('node:assert');

const { loadDomain, makeCard } = require('./helpers/load-domain.js');

const DAY = 86400000;
const T0 = 1700000000000; // fixed "now" for every test in this file

function srs() {
  return loadDomain(['srs.js'], { now: T0 }).window.SRS;
}

function close(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message} (expected ${expected}, got ${actual})`);
}

/* ------------------------------- 'again' ------------------------------- */

test('srs.grade: "again" schedules the card 10 minutes out', () => {
  const card = makeCard();
  srs().grade(card, 'again');

  assert.strictEqual(
    card.dueAt,
    T0 + 10 * 60 * 1000,
    'srs.grade("again") should schedule the card 10 minutes into the future',
  );
  assert.strictEqual(card.interval, 0, 'srs.grade("again") should reset the interval to zero');
  assert.strictEqual(card.lastReview, T0, 'srs.grade("again") should stamp the review time');
});

test('srs.grade: "again" counts a lapse and steps the ease down by 0.2', () => {
  const card = makeCard({ ease: 2.5, lapses: 0 });
  srs().grade(card, 'again');

  assert.strictEqual(card.lapses, 1, 'srs.grade("again") should increment lapses');
  close(card.ease, 2.3, 'srs.grade("again") should step the ease down by 0.2');
  assert.strictEqual(card.reps, 1, 'srs.grade("again") should count the repetition');
});

test('srs.grade: the ease never falls below the 1.3 floor', () => {
  const card = makeCard({ ease: 1.3 });
  srs().grade(card, 'again');
  close(card.ease, 1.3, 'srs.grade("again") should clamp the ease at the 1.3 floor');

  const nearly = makeCard({ ease: 1.4 });
  srs().grade(nearly, 'again');
  close(nearly.ease, 1.3, 'srs.grade("again") should clamp the ease at the 1.3 floor');
});

test('srs.grade: repeated "again" keeps incrementing lapses', () => {
  const card = makeCard();
  const api = srs();
  api.grade(card, 'again');
  api.grade(card, 'again');
  api.grade(card, 'again');

  assert.strictEqual(card.lapses, 3, 'srs.grade("again") should increment lapses on every lapse');
  assert.strictEqual(card.reps, 3, 'srs.grade("again") should count every repetition');
  close(card.ease, 1.9, 'three lapses should step the ease down 0.2 three times');
});

/* -------------------------------- 'good' -------------------------------- */

test('srs.grade: the first "good" schedules the card one day out', () => {
  const card = makeCard({ interval: 0 });
  srs().grade(card, 'good');

  assert.strictEqual(
    card.interval,
    1,
    'srs.grade("good") on a fresh card should set a one day interval',
  );
  assert.strictEqual(
    card.dueAt,
    T0 + DAY,
    'srs.grade("good") on a fresh card should be due in exactly one day',
  );
});

test('srs.grade: "good" multiplies the interval by the ease', () => {
  const card = makeCard({ interval: 50, ease: 2.5 });
  srs().grade(card, 'good');

  assert.strictEqual(
    card.interval,
    125,
    'srs.grade("good") should multiply 50 days by the 2.5 ease',
  );
  assert.strictEqual(
    card.dueAt,
    T0 + 125 * DAY,
    'srs.grade("good") should push dueAt by the new interval',
  );
});

test('srs.grade: the "good" interval is capped at 180 days', () => {
  const card = makeCard({ interval: 100, ease: 2.5 });
  srs().grade(card, 'good');
  assert.strictEqual(card.interval, 180, 'srs.grade("good") should cap the interval at 180 days');

  const alreadyCapped = makeCard({ interval: 300, ease: 3.0 });
  srs().grade(alreadyCapped, 'good');
  assert.strictEqual(alreadyCapped.interval, 180, 'srs.grade("good") should never exceed 180 days');
});

test('srs.grade: "good" leaves the ease and the lapse count alone', () => {
  const card = makeCard({ ease: 2.5, lapses: 2 });
  srs().grade(card, 'good');

  close(card.ease, 2.5, 'srs.grade("good") should not change the ease');
  assert.strictEqual(card.lapses, 2, 'srs.grade("good") should not count a lapse');
});

/* -------------------------------- 'easy' -------------------------------- */

test('srs.grade: the first "easy" schedules the card three days out', () => {
  const card = makeCard({ interval: 0 });
  srs().grade(card, 'easy');

  assert.strictEqual(
    card.interval,
    3,
    'srs.grade("easy") on a fresh card should set a three day interval',
  );
  assert.strictEqual(
    card.dueAt,
    T0 + 3 * DAY,
    'srs.grade("easy") on a fresh card should be due in exactly three days',
  );
});

test('srs.grade: "easy" raises the ease by 0.15', () => {
  const card = makeCard({ ease: 2.5 });
  srs().grade(card, 'easy');
  close(card.ease, 2.65, 'srs.grade("easy") should raise the ease by 0.15');
});

test('srs.grade: the ease never rises above the 3.2 ceiling', () => {
  const card = makeCard({ ease: 3.2 });
  srs().grade(card, 'easy');
  close(card.ease, 3.2, 'srs.grade("easy") should clamp the ease at the 3.2 ceiling');

  const nearly = makeCard({ ease: 3.1 });
  srs().grade(nearly, 'easy');
  close(nearly.ease, 3.2, 'srs.grade("easy") should clamp the ease at the 3.2 ceiling');
});

test('srs.grade: "easy" multiplies the interval by ease + 0.8', () => {
  const card = makeCard({ interval: 50, ease: 2.5 });
  srs().grade(card, 'easy');
  // ease becomes 2.65 first, so the multiplier is 2.65 + 0.8 = 3.45
  assert.strictEqual(
    card.interval,
    173,
    'srs.grade("easy") should multiply 50 days by (ease + 0.8) after the ease bump',
  );
});

test('srs.grade: the "easy" interval is capped at 365 days', () => {
  const card = makeCard({ interval: 200, ease: 2.5 });
  srs().grade(card, 'easy');
  assert.strictEqual(card.interval, 365, 'srs.grade("easy") should cap the interval at 365 days');

  const nearly = makeCard({ interval: 120, ease: 3.2 });
  srs().grade(nearly, 'easy');
  assert.strictEqual(nearly.interval, 365, 'srs.grade("easy") should never exceed 365 days');
});

/* ------------------------------- helpers ------------------------------- */

test('srs.due: only cards whose dueAt has passed are due', () => {
  const api = srs();
  const cards = [
    makeCard({ id: 'past', dueAt: T0 - 1 }),
    makeCard({ id: 'now', dueAt: T0 }),
    makeCard({ id: 'future', dueAt: T0 + 1 }),
    makeCard({ id: 'never', dueAt: 0 }),
  ];

  assert.deepStrictEqual(
    api.due(cards, T0).map((c) => c.id),
    ['past', 'now', 'never'],
    'srs.due should return every card due at or before the given timestamp',
  );
});

test('srs.mastery: the share of cards that reached a stable interval', () => {
  const api = srs();
  const cards = [
    makeCard({ interval: 10 }),
    makeCard({ interval: 6 }),
    makeCard({ interval: 5 }),
    makeCard({ interval: 0 }),
  ];

  assert.strictEqual(
    api.mastery(cards),
    50,
    'srs.mastery should count cards with an interval of 6 days or more',
  );
  assert.strictEqual(api.mastery([]), 0, 'srs.mastery of an empty list should be 0');
});

test('srs.isWeak: cards younger than six days are weak', () => {
  const api = srs();
  assert.strictEqual(
    api.isWeak(makeCard({ interval: 0 })),
    true,
    'srs.isWeak should treat interval 0 as weak',
  );
  assert.strictEqual(
    api.isWeak(makeCard({ interval: 5 })),
    true,
    'srs.isWeak should treat interval 5 as weak',
  );
  assert.strictEqual(
    api.isWeak(makeCard({ interval: 6 })),
    false,
    'srs.isWeak should not treat interval 6 as weak',
  );
});
