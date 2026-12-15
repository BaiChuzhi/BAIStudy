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
    { listened: {}, lastDeck: '', lastGroup: null, groups: {}, progress: {} },
    'programs.ensure should start with an empty media record',
  );
});

async function loadMedia(options) {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js'], options);
  await ctx.window.Store.load();
  const addDeck = (id, ids) => {
    const deck = { id, cards: ids.map((cardId) => ({ id: cardId })) };
    ctx.window.Store.data.decks.push(deck);
    return deck;
  };
  return { ...ctx, media: ctx.window.Programs.media, addDeck };
}

test('programs.media: 2/2 完成后追加、补听、等量换卡、删卡都按当前 ID 计算，首次记录不改写', async () => {
  const { media, addDeck, setNow } = await loadMedia({ now: 100 });
  const deck = addDeck('deck', ['a', 'b']);
  const summary = () => {
    const { done, cards, totalCards, pct, next } = media.deckTotals('deck');
    return [done, cards, totalCards, pct, next];
  };
  media.checkpoint('deck', 0, ['a', 'b'], 'b', 'a');
  media.checkpoint('deck', 0, ['a', 'b'], 'a', 'b');
  assert.deepStrictEqual(summary(), [1, 2, 2, 100, -1]);
  const first = { at: 100, cards: 2 };
  assert.deepStrictEqual(toPlain(media.groups('deck')[0]), first);

  setNow(200);
  deck.cards.push({ id: 'c' });
  assert.strictEqual(media.groupDone('deck', 0), false);
  assert.deepStrictEqual(summary(), [0, 2, 3, 67, 0]);
  media.checkpoint('deck', 0, ['a', 'b', 'c'], 'c');
  assert.deepStrictEqual(summary(), [0, 2, 3, 67, 0], '只移动游标不能补听');
  media.checkpoint('deck', 0, ['a', 'b', 'c'], 'a', 'c');
  assert.deepStrictEqual(summary(), [1, 3, 3, 100, -1]);
  assert.strictEqual(media.markGroup('deck', 0, 3), false);
  assert.deepStrictEqual(toPlain(media.groups('deck')[0]), first);

  deck.cards[0] = { id: 'd' };
  deck.cards.reverse();
  assert.deepStrictEqual(toPlain(media.progress('deck', 0)), { heard: ['c', 'b'], cursor: '' });
  assert.deepStrictEqual(summary(), [0, 2, 3, 67, 0], '同样三张不等于同一组三张');
  deck.cards.pop();
  assert.deepStrictEqual(summary(), [1, 2, 2, 100, -1], '删掉漏词后剩余两张都确实听过');
  deck.cards.length = 0;
  assert.strictEqual(media.groupDone('deck', 0), false);
  assert.deepStrictEqual(summary(), [0, 0, 0, 0, -1]);
  assert.deepStrictEqual(toPlain(media.groups('deck')[0]), first);
});

test('programs.media: 跨 25 张边界重排后，已听证据随 ID，不随组号或其他卡组', async () => {
  const { media, addDeck } = await loadMedia({ now: 100 });
  const ids = Array.from({ length: 26 }, (_, i) => `c${i}`);
  const deck = addDeck('deck', ids);
  addDeck('other', ids);
  media.checkpoint('deck', 1, ['c25'], 'c25', 'c25');
  [deck.cards[24], deck.cards[25]] = [deck.cards[25], deck.cards[24]];
  media.checkpoint('deck', 1, ['c24'], 'c24');
  assert.deepStrictEqual(toPlain(media.progress('deck', 0)).heard, ['c25']);
  assert.deepStrictEqual(toPlain(media.progress('deck', 1)), { heard: [], cursor: 'c24' });
  assert.strictEqual(media.groupDone('deck', 1), false);
  media.checkpoint('deck', 1, ['c24'], 'c24', 'c24');
  assert.strictEqual(media.deckTotals('deck').cards, 2);
  assert.strictEqual(media.deckTotals('other').cards, 0);
  assert.strictEqual(media.groupDone('other', 1), false);
  assert.deepStrictEqual(toPlain(media.groups('deck')[1]), { at: 100, cards: 1 });
});

test('programs.media: 损坏的历史表可修复；只有实际听完的当前卡片才计入进度', async () => {
  const { media, window, addDeck } = await loadMedia();
  addDeck('deck', ['a']);
  window.Store.data.programs = { media: { groups: 'nope' } };
  assert.deepStrictEqual(toPlain(media.groups('deck')), {});
  media.markGroup('deck', 2, 25);
  assert.strictEqual(media.groupDone('deck', 2), false, '已不存在的组仍可有历史记录');
  assert.strictEqual(media.deckTotals('deck').done, 0);
  media.checkpoint('deck', 0, ['a'], 'a', 'a');
  assert.strictEqual(media.deckTotals('deck').done, 1);
});

test('programs.media: 跳到末卡只更新游标，组外 ID 和重听不会增加已听数', async () => {
  const { media, addDeck } = await loadMedia();
  const ids = ['a', 'b', 'c'];
  addDeck('deck', ids);
  assert.deepStrictEqual(toPlain(media.progress('deck', 0)), { heard: [], cursor: '' });
  media.checkpoint('deck', 0, ids, 'a');
  media.checkpoint('deck', 0, ids, 'c');
  media.checkpoint('deck', 0, ids, 'c', 'other');
  assert.deepStrictEqual(toPlain(media.progress('deck', 0)), { heard: [], cursor: 'c' });
  assert.strictEqual(media.groupDone('deck', 0), false);

  media.checkpoint('deck', 0, ids, 'b', 'c');
  media.checkpoint('deck', 0, ids, 'b', 'c');
  assert.deepStrictEqual(toPlain(media.progress('deck', 0)), { heard: ['c'], cursor: 'b' });
  assert.strictEqual(media.deckTotals('deck').done, 0);
  assert.strictEqual(media.deckTotals('deck').cards, 1);
});

test('programs.media: 从已写出的存档恢复上次牌组、组号和逐卡进度', async (t) => {
  const first = await loadMedia();
  const save = t.mock.method(first.window.Store, 'save');
  const ids = ['a', 'b', 'c'];
  const leading = Array.from({ length: 25 }, (_, i) => `first-${i}`);
  first.addDeck('deck', [...leading, ...ids]);
  first.addDeck('other', [...leading, ...ids]);
  first.media.checkpoint('other', 1, ids, 'b', 'a');
  first.media.checkpoint('deck', 0, leading, leading[0]);
  first.media.checkpoint('deck', 1, ids, 'c', 'b');
  await save.mock.calls.at(-1).result;
  assert.strictEqual(first.saves.length, 1, '连续检查点由 Store 合并写出');

  const { media } = await loadMedia({ loaded: toPlain(first.saves[0]) });
  assert.strictEqual(media.state.lastDeck, 'deck');
  assert.strictEqual(media.state.lastGroup, 1);
  assert.deepStrictEqual(toPlain(media.progress('deck', 1)), { heard: ['b'], cursor: 'c' });
  assert.deepStrictEqual(toPlain(media.progress('deck', 0)), { heard: [], cursor: leading[0] });
  assert.deepStrictEqual(toPlain(media.progress('other', 1)), { heard: ['a'], cursor: 'b' });

  media.checkpoint('deck', 1, ids, 'a', 'c');
  assert.strictEqual(media.groupDone('deck', 1), false);
  media.checkpoint('deck', 1, ids, 'a', 'a');
  assert.strictEqual(media.groupDone('deck', 1), true);
  assert.strictEqual(media.groupDone('other', 1), false);
});

test('programs.media: 短末组按有效 ID 完组，只保存一次，重听保留首次完组记录', async (t) => {
  const { media, window, setNow, addDeck } = await loadMedia({ now: 100 });
  const save = t.mock.method(window.Store, 'save', () => {});
  const ids = ['a', null, 'b', '', '  ', 2, 'a'];
  addDeck('deck', [...Array.from({ length: 7 * 25 }, (_, i) => `other-${i}`), ...ids]);
  media.checkpoint('deck', 7, ids, 'b', 'b');
  media.checkpoint('deck', 7, ids, 'b', 'b');
  assert.strictEqual(save.mock.callCount(), 1);
  assert.strictEqual(media.groupDone('deck', 7), false);

  media.checkpoint('deck', 7, ids, 'b', 'a');
  assert.strictEqual(save.mock.callCount(), 2, '完组与最后一张卡共享一次保存');
  assert.deepStrictEqual(toPlain(media.progress('deck', 7)), { heard: ['a', 'b'], cursor: 'b' });
  assert.strictEqual(media.deckTotals('deck').done, 1);
  assert.strictEqual(media.deckTotals('deck').cards, 2);

  setNow(200);
  media.checkpoint('deck', 7, ids, 'b', 'a');
  assert.strictEqual(save.mock.callCount(), 2, '相同的检查点不重复保存');
  media.checkpoint('deck', 7, ids, 'a', 'b');
  assert.strictEqual(save.mock.callCount(), 3, '重听仍可移动游标');
  assert.strictEqual(media.progress('deck', 7).cursor, 'a');
  assert.deepStrictEqual(toPlain(media.groups('deck')[7]), { at: 100, cards: 2 });
});

test('programs.media: 只有日期或日期加卡数的旧档均展示历史，不凭空补 ID', async () => {
  for (const history of [{ at: 0 }, { at: 123, cards: 25 }]) {
    const { media, addDeck } = await loadMedia({
      loaded: { programs: { media: { lastDeck: 'deck', groups: { deck: { 0: history } } } } },
    });
    addDeck('deck', ['a', 'b']);
    assert.strictEqual(media.state.lastGroup, null);
    assert.strictEqual(media.groupDone('deck', 0), false);
    assert.strictEqual(media.group('deck', 0).firstAt, history.at);
    assert.deepStrictEqual(toPlain(media.progress('deck', 0)), { heard: [], cursor: '' });
    assert.strictEqual(media.deckTotals('deck').pct, 0);
    assert.deepStrictEqual(toPlain(media.state.progress), {}, '查看历史不应创建逐卡记录');
    media.checkpoint('deck', 0, ['a', 'b'], 'b', 'a');
    assert.deepStrictEqual(toPlain(media.progress('deck', 0)).heard, ['a']);
    assert.strictEqual(media.groupDone('deck', 0), false);
    media.checkpoint('deck', 0, ['a', 'b'], 'a', 'b');
    assert.strictEqual(media.groupDone('deck', 0), true);
    assert.deepStrictEqual(toPlain(media.groups('deck')[0]), history);
  }
});

test('programs.media: 损坏的进度可恢复，失效卡、重复值和空组不能凑出完组', async () => {
  const { media, window, addDeck } = await loadMedia();
  addDeck('deck', [...Array(25).fill(null), 'a', 'b']);
  for (const progress of [
    'bad',
    { deck: [] },
    { deck: { 1: null } },
    { deck: { 1: { heard: 'a', cursor: 3 } } },
  ]) {
    window.Store.data.programs = { media: { progress } };
    assert.deepStrictEqual(toPlain(media.progress('deck', 1)), { heard: [], cursor: '' });
    media.checkpoint('deck', 1, ['a', 'b'], 'b', 'a');
    assert.deepStrictEqual(toPlain(media.progress('deck', 1)), { heard: ['a'], cursor: 'b' });
  }

  media.state.progress.deck[1] = { heard: ['gone', 'a', 'a', null, ' '], cursor: 'gone' };
  media.state.groups.deck = { 0: { cards: 25 }, 1: { at: 1e20, cards: 2 } };
  assert.strictEqual(media.group('deck', 0).firstAt, null);
  assert.strictEqual(media.group('deck', 1).firstAt, null);
  assert.strictEqual(media.deckTotals('deck').next, 1, '空组不占下一组');
  media.checkpoint('deck', 1, ['a', 'b'], 'gone');
  assert.deepStrictEqual(toPlain(media.progress('deck', 1)), { heard: ['a'], cursor: '' });
  assert.strictEqual(media.groupDone('deck', 1), false);
  media.checkpoint('deck', 0, [null, ' '], '', '');
  assert.strictEqual(media.groupDone('deck', 0), false);
  media.checkpoint('deck', 1, ['a', 'b'], 'b', 'b');
  assert.strictEqual(media.deckTotals('deck').done, 1);
  assert.strictEqual(media.deckTotals('deck').cards, 2);
  assert.strictEqual(media.group('deck', 1).firstAt, 0);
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

test('PBL: evidence precedes self-review; revisions reopen only that milestone', async () => {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js']);
  await ctx.window.Store.load();
  const api = ctx.window.Programs.projects;
  const p = api.add({ title: 'Pages', tasks: [{ title: 'Check', requirement: 'Show the last page' }] });
  const m = p.milestones[0];
  assert.strictEqual(api.toggleMilestone(p.id, m.id), null);
  assert.strictEqual(api.submit(p.id, m.id, '11 items', '  '), false);
  assert.ok(api.submit(p.id, m.id, '11 items', '2 pages'));
  assert.strictEqual(api.progress(p).done, 0);
  assert.ok(api.toggleMilestone(p.id, m.id).done);
  assert.ok(api.submit(p.id, m.id, '10 items', '1 page'));
  assert.strictEqual(api.progress(p).done, 0);
  assert.strictEqual(api.get(p.id).milestones[0].verification, '1 page');
});

/* --------------------------- challenge badges --------------------------- */

async function challengeRealm() {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js']);
  await ctx.window.Store.load();
  return ctx;
}

function earnedBadges(ctx) {
  return ctx.window.Programs.challenge
    .badges()
    .filter((b) => b.earned)
    .map((b) => b.id);
}

test('challenge.badges: quitting after one correct answer must not earn the perfect badge', async () => {
  const ctx = await challengeRealm();
  ctx.window.Programs.challenge.record({ score: 10, correct: 1, total: 1, full: 10 });

  const ids = earnedBadges(ctx);
  assert.ok(ids.includes('first'), 'the run itself still counts as a first run');
  assert.ok(!ids.includes('perfect'), '1/1 out of ten questions is not a perfect round');
  assert.ok(!ids.includes('sharp'), 'an accuracy badge has to come from a full round');
});

test('challenge.badges: a full round answered correctly earns perfect and sharp', async () => {
  const ctx = await challengeRealm();
  ctx.window.Programs.challenge.record({ score: 100, correct: 10, total: 10, full: 10 });

  const ids = earnedBadges(ctx);
  assert.ok(ids.includes('perfect'), '10/10 is a perfect round');
  assert.ok(ids.includes('sharp'), 'a full round at 100% also clears the 85% bar');
});

test('challenge.badges: an unfinished round stays unearned, the same score finished earns sharp', async () => {
  const ctx = await challengeRealm();
  ctx.window.Programs.challenge.record({ score: 50, correct: 9, total: 9, full: 10 });
  assert.ok(!earnedBadges(ctx).includes('sharp'), '9/9 out of ten questions is not a full round');

  ctx.window.Programs.challenge.record({ score: 90, correct: 9, total: 10, full: 10 });
  assert.ok(earnedBadges(ctx).includes('sharp'), '9/10 of a full round is 90%');
});

test('challenge.badges: a run saved before the planned length existed keeps its badge', async () => {
  const ctx = await challengeRealm();
  ctx.window.Store.data.programs = {
    challenge: { runs: [{ id: 'legacy', score: 80, correct: 5, total: 5 }], badges: [] },
  };

  assert.ok(
    earnedBadges(ctx).includes('perfect'),
    'an old run must not lose a badge the user already earned',
  );
});
