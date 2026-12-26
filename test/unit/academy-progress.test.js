'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const moduleReady = import('../../tools/academy/progress.mjs');
const today = '2026-12-20';
test('islands advance separately and stop at rank five', async () => {
  const { ranks } = await moduleReady;
  const levels = ranks({ library: 3, garden: 50, court: 300, arena: 40, home: 1 });
  assert.deepEqual(
    Object.values(levels).map((r) => r.level),
    [2, 3, 5, 1, 5, 0],
  );
  assert.equal(levels.court.next, null);
  assert.equal(levels.lab.next, 1);
  assert.equal(levels.garden.next, 150);
});
test('settlement uses net growth; no replay, negative award or extra medal XP', async () => {
  const { progress, settlement } = await moduleReady;
  const a = progress({}, today),
    b = progress({ daily: { [today]: { reviewed: 12, focusMin: 15 } } }, today);
  assert.equal(settlement(null, b), null);
  assert.equal(settlement(b, b), null);
  assert.equal(settlement(b, a), null);
  const r = settlement(a, b);
  assert.equal(r.xp, 27);
  assert.equal(r.flowers, 2);
  assert.deepEqual(
    r.changes.map((c) => c.to),
    [2, 2],
  );
  const c = progress({ medals: { x: { at: 1 } } }, today);
  assert.equal(settlement(a, c).xp, 0);
});
test('daily blooms are unique, roll over locally and do not duplicate growth', async () => {
  const { progress, quests } = await moduleReady;
  const data = {
    daily: {
      [today]: { reviewed: 11, focusMin: 15 },
      '2026-12-19': { reviewed: 10, focusMin: 14 },
    },
  };
  const p = progress(data, today);
  assert.equal(p.flowers, 3);
  assert.equal(p.score, 50);
  assert.equal(progress(data, today).flowers, 3);
  const tomorrow = progress(data, '2026-12-21');
  assert.equal(tomorrow.flowers, 3);
  assert.deepEqual(
    quests(tomorrow, [], 0).map((q) => q.complete),
    [false, false, false],
  );
  assert.deepEqual(
    quests(p, Object.values(data.daily), 29).map((q) => q.complete),
    [true, true, true],
  );
  assert.equal(quests(p, [], undefined)[2].goal, 150);
});
test('academy: six island counts, no repeat score or save mutations', async () => {
  const { progress } = await moduleReady;
  const data = {
    daily: {
      '2026-12-19': { reviewed: 7 },
      [today]: { focusMin: 15, reviewed: 12 },
      '2026-12-21': { reviewed: 100 },
    },
    curriculum: { courses: [{ lessons: [{ progress: 99 }, { progress: 100 }] }] },
    signal: { stars: { a: 3, b: 0 } },
    battle: { stars: { c: 1 } },
    medals: { one: { at: 1 }, two: { at: 0 } },
    games: { log: [{ slug: 'game' }] },
  };
  const before = JSON.stringify(data),
    p = progress(data, today);
  assert.deepEqual(p.islands, { library: 1, garden: 19, court: 15, home: 1, arena: 1, lab: 2 });
  assert.equal(p.score, 64);
  assert.equal(p.todayReviewed, 12);
  assert.equal(p.todayMinutes, 15);
  assert.deepEqual(progress(data, today), p);
  assert.equal(JSON.stringify(data), before);
  data.battle.stars.c = 3;
  assert.equal(progress(data, today).score, 64);
});
test('academy: old saves, milestones and maximum level', async () => {
  const { progress } = await moduleReady;
  assert.equal(progress({}, today).score, 0);
  for (const [reviewed, level, next] of [
    [-1, 1, 10],
    [9, 1, 10],
    [10, 2, 50],
    [50, 3, 150],
    [150, 4, 400],
    [400, 5, 1000],
    [1000, 6, null],
    [3000, 6, null],
  ]) {
    const p = progress({ daily: { [today]: { reviewed, focusMin: NaN } } }, today);
    assert.deepEqual([p.level, p.next], [level, next]);
  }
});
