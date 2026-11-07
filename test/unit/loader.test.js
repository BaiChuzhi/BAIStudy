'use strict';

/**
 * loader.test.js — proves the domain loader itself is trustworthy.
 *
 * Every other unit test depends on this mechanism, so it gets its own
 * test: if the loader silently returned the wrong realm, leaked globals or
 * ignored the injected clock, the rest of the suite would be green for the
 * wrong reasons.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { loadDomain, toPlain, DOMAIN_DIR } = require('./helpers/load-domain.js');

test('loader: every domain module publishes its documented API surface', () => {
  const expected = {
    'srs.js': { global: 'SRS', keys: ['grade', 'due', 'mastery', 'isWeak'] },
    'quiz.js': { global: 'Quiz', keys: ['buildRound', 'weightedPick', 'shuffle', 'poolFrom'] },
    'store.js': {
      global: 'Store',
      keys: ['dayKey', 'uid', 'load', 'save', 'today', 'bucket', 'deck', 'schedule'],
    },
    'programs.js': {
      global: 'Programs',
      keys: ['ensure', 'weekKey', 'dayDiff'],
      namespaces: ['credentials', 'bootcamp', 'challenge'],
    },
  };

  for (const [file, spec] of Object.entries(expected)) {
    const { window } = loadDomain([file]);
    const published = window[spec.global];
    assert.ok(published, `loader: ${file} did not publish window.${spec.global}`);
    for (const key of spec.keys) {
      assert.strictEqual(
        typeof published[key],
        'function',
        `loader: window.${spec.global}.${key} should be a function`,
      );
    }
    for (const key of spec.namespaces || []) {
      assert.strictEqual(
        typeof published[key],
        'object',
        `loader: window.${spec.global}.${key} should be a namespace object`,
      );
      assert.ok(
        Object.keys(published[key]).length > 0,
        `loader: window.${spec.global}.${key} should expose at least one method`,
      );
    }
  }
});

test('loader: two loads produce independent realms', () => {
  const a = loadDomain(['srs.js']);
  const b = loadDomain(['srs.js']);

  assert.notStrictEqual(
    a.window.SRS,
    b.window.SRS,
    'loader: SRS should be a fresh object per load',
  );

  const card = { ease: 2.5, interval: 0, reps: 0, lapses: 0 };
  a.window.SRS.grade(card, 'easy');

  assert.strictEqual(card.ease, 2.65, 'loader: grading in realm A should apply to the card');
  assert.strictEqual(
    b.window.SRS.grade({ ease: 2.5, interval: 0, reps: 0, lapses: 0 }, 'easy').ease,
    2.65,
    'loader: realm B must not be affected by realm A',
  );
});

test('loader: nothing leaks into the Node global', () => {
  loadDomain(['srs.js', 'quiz.js', 'store.js', 'programs.js']);

  assert.strictEqual(globalThis.SRS, undefined, 'loader: globalThis.SRS must stay undefined');
  assert.strictEqual(globalThis.Quiz, undefined, 'loader: globalThis.Quiz must stay undefined');
  assert.strictEqual(globalThis.Store, undefined, 'loader: globalThis.Store must stay undefined');
  assert.strictEqual(
    globalThis.Programs,
    undefined,
    'loader: globalThis.Programs must stay undefined',
  );
});

test('loader: the injected clock drives the context Date and leaves Node Date alone', () => {
  const nodeBefore = Date.now();
  const ctx = loadDomain(['srs.js'], { now: 1700000000000 });

  assert.strictEqual(
    ctx.now(),
    1700000000000,
    'loader: the loader should honour the initial clock value',
  );

  ctx.setNow(1234567890);
  assert.strictEqual(
    ctx.contextNow(),
    1234567890,
    'loader: the context Date.now should follow the injected clock',
  );
  assert.ok(Math.abs(Date.now() - nodeBefore) < 5000, 'loader: Node Date.now must not be hijacked');
});

test('loader: the store bridge records saves and serves the load fixture', async () => {
  const fixture = { profile: { name: 'Aria' } };
  const ctx = loadDomain(['store.js'], {
    loaded: fixture,
    storePath: 'memory://fixture.json',
  });

  await ctx.window.Store.load();

  assert.strictEqual(
    ctx.loadCount(),
    1,
    'loader: the store should have asked the bridge for data exactly once',
  );
  assert.strictEqual(
    ctx.window.Store.path,
    'memory://fixture.json',
    'loader: the store should expose the bridge path',
  );
  assert.strictEqual(
    ctx.window.Store.data.profile.name,
    'Aria',
    'loader: the loaded fixture should have been merged',
  );

  ctx.window.Store.save(true);
  assert.strictEqual(ctx.saves.length, 1, 'loader: a save should have reached the bridge');
  assert.strictEqual(
    ctx.saves[0].profile.name,
    'Aria',
    'loader: the saved payload should carry the merged data',
  );
});

test('loader: a missing domain file fails loudly instead of silently passing', () => {
  assert.throws(
    () => loadDomain(['does-not-exist.js']),
    (err) => err && err.code === 'ENOENT',
    'loader: loading a missing module should raise ENOENT',
  );
});

test('loader: toPlain re-creates VM values in this realm so strict assertions work', () => {
  const { window } = loadDomain(['srs.js', 'quiz.js']);
  const round = window.Quiz.buildRound(
    [
      { id: 'a', front: 'a', back: 'A' },
      { id: 'b', front: 'b', back: 'B' },
      { id: 'c', front: 'c', back: 'C' },
      { id: 'd', front: 'd', back: 'D' },
    ],
    { options: 3, rand: () => 0.5 },
  );

  assert.deepStrictEqual(
    toPlain(round)
      .choices.map((c) => c.id)
      .sort(),
    ['a', 'b', 'c'],
    'loader: toPlain should give a deep-strict-comparable snapshot',
  );
});

test('loader: the domain directory it reads from is the real renderer tree', () => {
  assert.strictEqual(
    path.basename(DOMAIN_DIR),
    'domain',
    'loader: DOMAIN_DIR should point at renderer/js/domain',
  );
  for (const file of ['srs.js', 'quiz.js', 'store.js', 'programs.js']) {
    assert.ok(
      fs.existsSync(path.join(DOMAIN_DIR, file)),
      `loader: expected ${file} to exist in ${DOMAIN_DIR}`,
    );
  }
});
