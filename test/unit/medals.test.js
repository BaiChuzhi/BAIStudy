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

test('medals: a fresh save has two unearned medals', async () => {
  const { window } = await realm(null);
  const M = window.Medals;

  assert.strictEqual(M.LIST.length, 2, 'there should be one medal per mature game');
  assert.deepStrictEqual(
    toPlain(M.LIST.map((m) => m.id)),
    ['code-clash', 'signal-maze'],
    'the wall reads them in this order',
  );
  assert.deepStrictEqual(toPlain(M.progress('code-clash')), { done: 0, total: 20 });
  assert.deepStrictEqual(toPlain(M.progress('signal-maze')), { done: 0, total: 12 });
  assert.strictEqual(M.earned('code-clash'), false);
  assert.strictEqual(M.earned('signal-maze'), false);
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
