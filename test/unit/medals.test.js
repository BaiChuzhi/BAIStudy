'use strict';

/**
 * medals.test.js — the rule behind the two completion medals.
 *
 * The medal itself is never stored: `earned` is re-derived from the star maps
 * every time it is asked for, so a restored backup or a hand-edited save cannot
 * leave a medal that the progress does not support. These tests pin that down,
 * plus the one thing that *is* stored — the date and the engraved line.
 */

const { test } = require('node:test');
const assert = require('node:assert');

const { loadDomain, toPlain } = require('./helpers/load-domain.js');

const T0 = 1700000000000;

/** The two content registries the medals read, in the shape the app exposes. */
function content(window) {
  window.CodeQuiz = {
    stageKeys: () =>
      Array.from({ length: 20 }, (_, i) => ({ world: Math.floor(i / 4) + 1, stage: (i % 4) + 1 })),
  };
  window.SignalLevels = { levels: Array.from({ length: 12 }, (_, i) => ({ id: 'm' + (i + 1) })) };
}

async function realm(loaded) {
  const ctx = loadDomain(['srs.js', 'store.js', 'medals.js'], { now: T0, loaded });
  content(ctx.window);
  await ctx.window.Store.load();
  return ctx;
}

function allBattleStars() {
  const stars = {};
  for (let w = 1; w <= 5; w += 1) {
    for (let s = 1; s <= 4; s += 1) stars['w' + w + '-' + s] = 3;
  }
  return stars;
}

test('medals: a fresh save has six unearned medals, two families', async () => {
  const { window } = await realm(null);
  const M = window.Medals;

  assert.deepStrictEqual(
    toPlain(M.LIST.map((m) => m.id)),
    ['code-clash', 'signal-maze', 'streak-7', 'streak-30', 'streak-100', 'streak-365'],
    'two completion medals, then the check-in milestones in ascending order',
  );
  assert.deepStrictEqual(toPlain(M.LIST.map((m) => m.kind)), [
    'completion',
    'completion',
    'checkin',
    'checkin',
    'checkin',
    'checkin',
  ]);
  assert.deepStrictEqual(toPlain(M.progress('code-clash')), { done: 0, total: 20 });
  assert.deepStrictEqual(toPlain(M.progress('streak-30')), { done: 0, total: 30 });
  for (const medal of M.LIST) {
    assert.strictEqual(M.earned(medal.id), false, medal.id + ' starts locked');
  }
});

test('medals: a check-in milestone counts every day, not the unbroken run', async () => {
  const { window, setNow } = await realm(null);
  const M = window.Medals;

  // Seven active days, then a three-day gap, then three more: the current run
  // is 3, the accumulated total is 10.
  window.Store.data.streak = { count: 3, lastDay: '2023-11-20', total: 10 };
  assert.strictEqual(window.Store.streakTotal(), 10);
  assert.strictEqual(M.earned('streak-7'), true, 'ten days earned the seven-day medal');
  assert.strictEqual(M.earned('streak-30'), false);
  assert.deepStrictEqual(toPlain(M.progress('streak-30')), { done: 10, total: 30 });

  // The date of the seventh day comes from the daily buckets, not from now.
  window.Store.data.daily = {};
  for (let i = 1; i <= 9; i += 1) {
    window.Store.data.daily['2023-11-0' + i] = { focusMin: 5, reviewed: 0, sessions: 1 };
  }
  setNow(T0 + 5000000);
  assert.strictEqual(M.mark(), true, 'the milestone is dated when it is first seen');
  const at = new Date(M.state('streak-7').at);
  assert.strictEqual(at.getFullYear(), 2023, 'the date is the day the seventh check-in happened');
  assert.strictEqual(at.getMonth(), 10, 'November');
  assert.strictEqual(at.getDate(), 7, 'the seventh active day, not the day of the visit');
});

test('medals: a milestone over the line caps its progress at the milestone', async () => {
  const { window } = await realm({ version: 4, streak: { count: 0, lastDay: null, total: 400 } });
  const M = window.Medals;

  assert.strictEqual(M.earned('streak-365'), true);
  assert.deepStrictEqual(toPlain(M.progress('streak-365')), { done: 365, total: 365 });
  assert.strictEqual(M.state('streak-365').count, 400, 'the real total is still readable');
});

test('medals: progress counts stages with a star, not stages that were opened', async () => {
  const { window } = await realm(null);
  const M = window.Medals;

  // Two stages cleared, the rest merely unlocked.
  window.Store.data.battle.stars = { 'w1-1': 2, 'w1-2': 1 };
  window.Store.data.signal.stars = { m1: 3 };

  assert.strictEqual(M.progress('code-clash').done, 2);
  assert.strictEqual(M.progress('signal-maze').done, 1);
  assert.strictEqual(M.earned('code-clash'), false, '18 stages are still missing');
});

test('medals: clearing every stage earns it, and mark() dates it once', async () => {
  const { window, setNow } = await realm(null);
  const M = window.Medals;

  window.Store.data.battle.stars = allBattleStars();
  assert.strictEqual(M.earned('code-clash'), true);
  assert.strictEqual(M.state('code-clash').at, 0, 'nothing is dated before mark() runs');

  setNow(T0 + 60000);
  assert.strictEqual(M.mark(), true, 'the first mark stamps the medal');
  assert.strictEqual(M.state('code-clash').at, T0 + 60000);

  // A second call must not move the date — it is the day it was earned.
  setNow(T0 + 999000);
  assert.strictEqual(M.mark(), false, 'marking again must be a no-op');
  assert.strictEqual(M.state('code-clash').at, T0 + 60000);
});

test('medals: only an earned medal accepts engraving, and the line is capped', async () => {
  const { window } = await realm(null);
  const M = window.Medals;

  assert.strictEqual(M.setText('code-clash', 'too early'), false, 'a locked medal has no plate');
  assert.strictEqual(M.state('code-clash').text, '');
  assert.strictEqual(
    M.setText('streak-365', 'milestones have no plate'),
    false,
    'only the two completion medals take engraving',
  );

  window.Store.data.signal.stars = Object.fromEntries(
    Array.from({ length: 12 }, (_, i) => ['m' + (i + 1), 3]),
  );
  assert.strictEqual(M.earned('signal-maze'), true);

  assert.strictEqual(M.setText('signal-maze', '  把波形   接回家 '), true);
  assert.strictEqual(M.state('signal-maze').text, '把波形 接回家', 'whitespace is normalised');

  const long = '一二三四五六七八九十十一十二';
  M.setText('signal-maze', long);
  assert.strictEqual(
    M.state('signal-maze').text.length,
    M.MAX_TEXT,
    'the plate takes a fixed number of characters',
  );
  assert.strictEqual(
    M.state('signal-maze').text,
    long.slice(0, M.MAX_TEXT),
    'the tail is cut, the line is not reordered',
  );
});

test('medals: the record is part of the save, not of the session', async () => {
  const { window } = await realm({
    version: 4,
    medals: { 'code-clash': { at: T0, text: '只差一行' } },
    battle: { stars: allBattleStars() },
  });
  const M = window.Medals;

  const state = toPlain(M.state('code-clash'));
  assert.strictEqual(state.earned, true);
  assert.strictEqual(state.at, T0, 'the stored date survives a reload');
  assert.strictEqual(state.text, '只差一行', 'the engraved line survives a reload');
});

test('medals: a damaged medals slice is repaired instead of crashing the wall', async () => {
  const { window } = await realm({ version: 4, medals: 'not an object' });
  const M = window.Medals;

  assert.strictEqual(M.state('signal-maze').earned, false);
  assert.strictEqual(M.state('signal-maze').text, '');
  const slice = toPlain(M.store());
  assert.strictEqual(typeof slice, 'object', 'the slice is rebuilt as an object');
  assert.strictEqual(Array.isArray(slice), false);
  assert.strictEqual(slice['signal-maze'].text, '', 'the repaired record starts empty');
});
