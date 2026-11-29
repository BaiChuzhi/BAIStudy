'use strict';

/**
 * programs.test.js — unit tests for the phase-2 programs domain.
 *
 * `weekKey` is the unit the weekly challenge resets on, and ISO week
 * numbering is exactly the kind of maths that is right 51 weeks a year and
 * wrong in the 52nd. The tests below pin the cross-year and leap-year
 * boundaries explicitly, then cross-check a whole year against an
 * independent ISO-8601 reference.
 */

const { test } = require('node:test');
const assert = require('node:assert');

const { loadDomain, toPlain } = require('./helpers/load-domain.js');

/**
 * Independent ISO-8601 week key for a calendar date.
 *
 * Derived straight from the spec: weeks start on Monday, week 1 of a year
 * is the week that contains 4 January (equivalently: the week whose
 * Thursday falls in that year), and the Thursday decides the week-numbering
 * year. The calculation runs in UTC on the calendar date, so the result
 * does not depend on the timezone the test machine happens to use.
 */
function isoWeekKey(year, monthIndex, day) {
  const date = new Date(Date.UTC(year, monthIndex, day));
  const mondayFirst = (date.getUTCDay() + 6) % 7;
  const thursday = new Date(date.getTime());
  thursday.setUTCDate(thursday.getUTCDate() - mondayFirst + 3);
  const weekYear = thursday.getUTCFullYear();
  const jan4 = new Date(Date.UTC(weekYear, 0, 4));
  const jan4MondayFirst = (jan4.getUTCDay() + 6) % 7;
  const week =
    1 + Math.round(((thursday.getTime() - jan4.getTime()) / 86400000 - 3 + jan4MondayFirst) / 7);
  return `${weekYear}-W${String(week).padStart(2, '0')}`;
}

/** A timestamp for noon local time — noon is far from any DST switch. */
function local(y, m, d) {
  return new Date(y, m, d, 12, 0, 0, 0).getTime();
}

function programs() {
  return loadDomain(['srs.js', 'store.js', 'programs.js']).window.Programs;
}

/* ------------------------------ weekKey ------------------------------ */

test('programs.weekKey: the first days of a year belong to week 1', () => {
  const api = programs();
  assert.strictEqual(
    api.weekKey(local(2026, 0, 1)),
    '2026-W01',
    '1 January 2026 is a Thursday, so it opens 2026-W01',
  );
  assert.strictEqual(
    api.weekKey(local(2026, 0, 4)),
    '2026-W01',
    '4 January 2026 is a Sunday and still belongs to 2026-W01',
  );
  assert.strictEqual(
    api.weekKey(local(2026, 0, 5)),
    '2026-W02',
    '5 January 2026 is a Monday and opens 2026-W02',
  );
});

test('programs.weekKey: the last days of December can belong to the next year', () => {
  const api = programs();
  assert.strictEqual(
    api.weekKey(local(2025, 11, 29)),
    '2026-W01',
    '29 December 2025 is a Monday but belongs to ISO week 2026-W01',
  );
  assert.strictEqual(
    api.weekKey(local(2025, 11, 31)),
    '2026-W01',
    '31 December 2025 still belongs to 2026-W01',
  );
  assert.strictEqual(
    api.weekKey(local(2027, 0, 1)),
    '2026-W53',
    '1 January 2027 is a Friday and still belongs to 2026-W53',
  );
  assert.strictEqual(
    api.weekKey(local(2027, 0, 3)),
    '2026-W53',
    '3 January 2027 is a Sunday and still belongs to 2026-W53',
  );
  assert.strictEqual(
    api.weekKey(local(2027, 0, 4)),
    '2027-W01',
    '4 January 2027 is a Monday and opens 2027-W01',
  );
});

test('programs.weekKey: years with a 53rd week land on the right one', () => {
  const api = programs();
  assert.strictEqual(
    api.weekKey(local(2026, 11, 31)),
    '2026-W53',
    '31 December 2026 is a Thursday and opens 2026-W53',
  );
  assert.strictEqual(
    api.weekKey(local(2021, 0, 1)),
    '2020-W53',
    '1 January 2021 is a Friday and belongs to 2020-W53',
  );
  assert.strictEqual(
    api.weekKey(local(2016, 0, 3)),
    '2015-W53',
    '3 January 2016 is a Sunday and belongs to 2015-W53',
  );
  assert.strictEqual(
    api.weekKey(local(2024, 11, 30)),
    '2025-W01',
    '30 December 2024 is a Monday but belongs to 2025-W01',
  );
});

test('programs.weekKey: a leap day sits in the same week as its neighbours', () => {
  const api = programs();
  assert.strictEqual(
    api.weekKey(local(2024, 1, 29)),
    '2024-W09',
    '29 February 2024 (a leap day) belongs to 2024-W09',
  );
  assert.strictEqual(
    api.weekKey(local(2024, 2, 1)),
    '2024-W09',
    '1 March 2024 belongs to the same ISO week as the leap day',
  );
  assert.strictEqual(
    api.weekKey(local(2028, 11, 31)),
    '2028-W52',
    '31 December 2028 is a Sunday and belongs to 2028-W52',
  );
  assert.strictEqual(
    api.weekKey(local(2029, 0, 1)),
    '2029-W01',
    '1 January 2029 is a Monday and opens 2029-W01',
  );
});

test('programs.weekKey: a week runs from Monday to Sunday', () => {
  const api = programs();
  assert.strictEqual(api.weekKey(local(2026, 10, 2)), '2026-W45', '2 November 2026 is a Monday');
  assert.strictEqual(
    api.weekKey(local(2026, 10, 8)),
    '2026-W45',
    '8 November 2026 is the Sunday of the same week',
  );
  assert.strictEqual(
    api.weekKey(local(2026, 10, 9)),
    '2026-W46',
    '9 November 2026 is the Monday of the next week',
  );
});

test('programs.weekKey: matches an independent ISO-8601 reference for a whole year', () => {
  const api = programs();
  let checked = 0;

  for (let d = new Date(2026, 0, 1); d.getFullYear() === 2026; d.setDate(d.getDate() + 1)) {
    const expected = isoWeekKey(d.getFullYear(), d.getMonth(), d.getDate());
    const actual = api.weekKey(d.getTime());
    assert.strictEqual(
      actual,
      expected,
      `programs.weekKey should agree with ISO-8601 on ${d.toISOString().slice(0, 10)}`,
    );
    checked += 1;
  }

  assert.strictEqual(checked, 365, 'the cross-check should have covered every day of 2026');
});

test('programs.weekKey: all seven days of a week share one key', () => {
  const api = programs();
  const keys = new Set();
  for (let day = 2; day <= 8; day += 1) {
    // 2..8 November 2026 = Mon..Sun
    keys.add(api.weekKey(local(2026, 10, day)));
  }
  assert.strictEqual(keys.size, 1, 'a Monday-to-Sunday week must produce exactly one week key');
});

/* ------------------------------ dayDiff ------------------------------ */

test('programs.dayDiff: counts whole days between two day keys', () => {
  const api = programs();
  assert.strictEqual(
    api.dayDiff('2026-11-06', '2026-11-09'),
    3,
    'dayDiff should count three days forward',
  );
  assert.strictEqual(
    api.dayDiff('2026-11-09', '2026-11-06'),
    -3,
    'dayDiff should count three days backward',
  );
  assert.strictEqual(
    api.dayDiff('2026-11-06', '2026-11-06'),
    0,
    'dayDiff of a day with itself should be zero',
  );
});

test('programs.dayDiff: month and leap-year boundaries are handled', () => {
  const api = programs();
  assert.strictEqual(
    api.dayDiff('2026-10-31', '2026-11-01'),
    1,
    'dayDiff should cross a month boundary',
  );
  assert.strictEqual(
    api.dayDiff('2024-02-28', '2024-03-01'),
    2,
    'dayDiff should count the leap day in 2024',
  );
  assert.strictEqual(
    api.dayDiff('2023-02-28', '2023-03-01'),
    1,
    'dayDiff should not count a leap day in 2023',
  );
});

/* ------------------------------- ensure ------------------------------- */

test('programs.ensure: a fresh store gets the full default shape', async () => {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js']);
  await ctx.window.Store.load();
  const p = toPlain(ctx.window.Programs.ensure());

  assert.deepStrictEqual(p.credentials, [], 'programs.ensure should start with no credentials');
  assert.deepStrictEqual(p.projects, [], 'programs.ensure should start with no projects');
  assert.deepStrictEqual(p.skills, [], 'programs.ensure should start with no skills');
  assert.deepStrictEqual(p.flipped, [], 'programs.ensure should start with no flipped packs');
  assert.strictEqual(p.bootcamp, null, 'programs.ensure should start with no bootcamp');
  assert.strictEqual(p.blended, null, 'programs.ensure should start with no blended plan');
  assert.deepStrictEqual(
    p.challenge,
    { runs: [], badges: [] },
    'programs.ensure should start with an empty challenge record',
  );
  assert.deepStrictEqual(
    p.media,
    { listened: {}, lastDeck: '', groups: {} },
    'programs.ensure should start with an empty media record',
  );
});

test('programs.media: groups of 25 are marked once and counted against the deck', async () => {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js'], { now: 1700000000000 });
  await ctx.window.Store.load();
  const M = ctx.window.Programs.media;

  assert.strictEqual(M.groupDone('deck-a', 3), false, 'a fresh deck has no finished groups');

  assert.strictEqual(M.markGroup('deck-a', 3, 25), true, 'the first finish is recorded');
  assert.strictEqual(M.groupDone('deck-a', 3), true);
  assert.strictEqual(
    M.markGroup('deck-a', 3, 25),
    false,
    'replaying a group must not overwrite the first finish',
  );

  M.markGroup('deck-a', 0, 25);
  M.markGroup('deck-a', 1, 9); // the short last group

  const totals = M.deckTotals('deck-a', 4);
  assert.deepStrictEqual(toPlain(totals), { done: 3, cards: 59 }, 'three groups, 59 cards');
  assert.deepStrictEqual(
    toPlain(M.deckTotals('deck-b', 4)),
    { done: 0, cards: 0 },
    'progress is per deck',
  );
  assert.strictEqual(
    M.groupDone('deck-a', 9),
    false,
    'a group number beyond the deck never counts',
  );
});

test('programs.media: a damaged groups map is repaired instead of crashing the page', async () => {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js']);
  await ctx.window.Store.load();
  ctx.window.Store.data.programs = { media: { listened: {}, lastDeck: '', groups: 'nope' } };
  const M = ctx.window.Programs.media;

  assert.deepStrictEqual(toPlain(M.groups('deck-a')), {}, 'the map is rebuilt as an object');
  M.markGroup('deck-a', 2, 25);
  assert.strictEqual(M.groupDone('deck-a', 2), true);
  assert.strictEqual(
    toPlain(M.deckTotals('deck-a', 10)).done,
    1,
    'counting works after the repair',
  );
});

test('programs.ensure: the slice carries no version of its own', async () => {
  // ADR-001 D3.1: the top level `data.version` is the single source of truth.
  // A slice that mirrors it is a second truth source: it always says "the
  // same as the root", and the day someone branches on it they read a
  // tautology. The root is the document version; a nested `version` would
  // be a sub-schema marker — and this slice is part of the document, not a
  // sub-schema of it.
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js']);
  await ctx.window.Store.load();
  const p = toPlain(ctx.window.Programs.ensure());

  assert.strictEqual(
    p.version,
    undefined,
    'programs.ensure should not stamp the slice with a version number',
  );
});

test('programs.ensure: existing values survive, missing keys are filled in', async () => {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js']);
  await ctx.window.Store.load();
  ctx.window.Store.data.programs = {
    challenge: { runs: [{ id: 'r1' }] },
    media: { lastDeck: 'deck-en' },
  };
  const p = toPlain(ctx.window.Programs.ensure());

  assert.strictEqual(
    p.challenge.runs.length,
    1,
    'programs.ensure should keep the runs that were already there',
  );
  assert.deepStrictEqual(
    p.challenge.badges,
    [],
    'programs.ensure should add the missing badges list',
  );
  assert.strictEqual(
    p.media.lastDeck,
    'deck-en',
    'programs.ensure should keep the media deck that was already there',
  );
  assert.deepStrictEqual(
    p.media.listened,
    {},
    'programs.ensure should add the missing listened map',
  );
});

test('programs.ensure: a wrongly typed collection is reset to the default', async () => {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js']);
  await ctx.window.Store.load();
  ctx.window.Store.data.programs = { credentials: 'not an array' };
  const p = toPlain(ctx.window.Programs.ensure());

  assert.deepStrictEqual(
    p.credentials,
    [],
    'programs.ensure should reset a non-array collection to the default',
  );
});

test('programs.ensure: an old flipped pack is repaired field by field', async () => {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js']);
  await ctx.window.Store.load();
  ctx.window.Store.data.programs = { flipped: [{ id: 'pack-1' }] };
  const p = toPlain(ctx.window.Programs.ensure());

  assert.strictEqual(p.flipped.length, 1, 'programs.ensure should keep the pack');
  assert.strictEqual(p.flipped[0].id, 'pack-1', 'the pack id should survive the repair');
  assert.strictEqual(p.flipped[0].deckId, 'all', 'a missing deckId should fall back to "all"');
  assert.strictEqual(p.flipped[0].step, 'preview', 'a missing step should fall back to "preview"');
  assert.deepStrictEqual(p.flipped[0].cardIds, [], 'a missing cardIds should become an empty list');
  assert.deepStrictEqual(
    p.flipped[0].questions,
    [],
    'a missing questions should become an empty list',
  );
  assert.strictEqual(p.flipped[0].notes, '', 'a missing notes should become an empty string');
});
