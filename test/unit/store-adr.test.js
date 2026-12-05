'use strict';

/**
 * store-adr.test.js — the ADR-001 scenarios that belong to the renderer
 * layer, asserted against the real `renderer/js/domain/store.js`.
 *
 * ADR-001 §"T. 必须被测试覆盖的场景清单" (T1–T44) is the specification.
 * This file owns the scenarios whose subject is the renderer's own logic —
 * the migration chain, the shape rules, the protected states — because the
 * VM harness here can drive them exactly and without a browser.
 *
 * The scenarios that belong to the main process (the write path, the backup
 * ring, the archive) live in `test/e2e-storage.js` (real Electron) and
 * `test/storage-contract.js` (the ADR's executable acceptance line).
 * `docs/TESTING.md` holds the full T1–T44 → suite map.
 *
 * Every test name carries its ADR number so a gap can be traced back to
 * the specification instead of to a test file.
 */

const { test } = require('node:test');
const assert = require('node:assert');

const { loadDomain, toPlain } = require('./helpers/load-domain.js');

const T0 = 1700000000000;
const KEY = 'luma.study.v1';

function store(loaded, opts) {
  return loadDomain(['srs.js', 'store.js'], Object.assign({ now: T0 }, opts || {}, { loaded }));
}

/* ------------------------------------------------------------------ */
/* T20 — the migration chain has no gap                                */
/* ------------------------------------------------------------------ */

test('T20: the migration chain has no gap and ends at the current version', () => {
  const { window } = store(null);
  const { MIGRATIONS, CURRENT_VERSION } = window.Store.migrations;

  const expected = [];
  for (let v = 1; v < CURRENT_VERSION; v += 1) expected.push(v);
  const actual = Object.keys(MIGRATIONS)
    .map(Number)
    .sort((a, b) => a - b);

  assert.deepStrictEqual(
    actual,
    expected,
    `the migration chain must have exactly one step for every version below ${CURRENT_VERSION} — no gaps, no steps above it`,
  );
  assert.ok(CURRENT_VERSION >= 1, 'the store should declare a current schema version');
});

test('T20: running the migration chain lands on the current version', async () => {
  const ctx = store({ version: 1, profile: { name: 'Aria' } });
  const data = toPlain(await ctx.window.Store.load());

  assert.strictEqual(
    data.version,
    ctx.window.Store.migrations.CURRENT_VERSION,
    'a migrated save should carry the current schema version',
  );
});

/* ------------------------------------------------------------------ */
/* T21 / T22 — version handling                                        */
/* ------------------------------------------------------------------ */

test('T21: a save without a version is treated as v1 and migrated', async () => {
  const ctx = store({ profile: { name: 'Aria' } });
  const data = toPlain(await ctx.window.Store.load());

  assert.notStrictEqual(
    ctx.window.Store.status,
    'corrupt',
    'a save without a version field is an old save, not damage',
  );
  assert.strictEqual(
    data.version,
    ctx.window.Store.migrations.CURRENT_VERSION,
    'a version-less save should end up on the current schema version',
  );
  assert.strictEqual(data.profile.name, 'Aria', 'the migration should keep the user data');
});

test('T22: a string or missing version is treated as v1, never as damage', async () => {
  for (const version of ['1', null, undefined]) {
    const ctx = store({ version, profile: { name: 'Aria' } });
    const data = toPlain(await ctx.window.Store.load());

    assert.notStrictEqual(
      ctx.window.Store.status,
      'corrupt',
      `version ${JSON.stringify(version)} should not put the save into the corrupt state`,
    );
    assert.strictEqual(
      data.version,
      ctx.window.Store.migrations.CURRENT_VERSION,
      `version ${JSON.stringify(version)} should still be migrated to the current version`,
    );
  }
});

test('T23: 未来版本在结构校验前被隔离，视图不是原档，任何保存都不送出', async () => {
  const unknown = { version: 999, profile: null, decks: 'new format', marker: 'future-only' };
  const bytes = JSON.stringify(unknown);
  for (const ctx of [
    store({ status: 'future', data: null }),
    store({ status: 'ok', data: unknown }),
    loadDomain(['store.js'], { localStorageOnly: true, localStorage: { [KEY]: bytes } }),
  ]) {
    const S = ctx.window.Store;
    const view = await S.load();
    assert.strictEqual(S.status, 'future');
    assert.strictEqual(S.writeBlocked, true);
    assert.strictEqual(view, S.data);
    assert.strictEqual(view.marker, undefined);
    assert.strictEqual(view.version, S.SCHEMA_VERSION);
    assert.strictEqual(view.settings.lang, 'en');
    assert.strictEqual(view.profile.onboarded, true);
    assert.ok(Array.isArray(view.decks));
    assert.strictEqual(await S.save(true), false);
    assert.strictEqual(await S.reset(), false);
    assert.strictEqual(ctx.saves.length, 0);
    if (!ctx.window.luma) assert.strictEqual(ctx.window.localStorage.getItem(KEY), bytes);
  }
  assert.strictEqual(JSON.stringify(unknown), bytes);
});

/* ------------------------------------------------------------------ */
/* T29 — the migration leaves the game schema alone                    */
/* ------------------------------------------------------------------ */

test('T29: the migration does not touch data.game.version', async () => {
  const ctx = store({ version: 1, game: { version: 2, best: 500 } });
  const data = toPlain(await ctx.window.Store.load());

  assert.strictEqual(
    data.game.version,
    2,
    'data.game.version is a sub-schema marker and must survive the migration unchanged',
  );
  assert.strictEqual(data.game.best, 500, 'the migrated game counters should survive as well');
});

/* ------------------------------------------------------------------ */
/* T30 — critical fields versus preference fields                      */
/* ------------------------------------------------------------------ */

test('T30: a wrongly typed critical collection puts the save into the corrupt state', async () => {
  const critical = {
    decks: 'not an array',
    sessions: 'not an array',
    daily: 'not an object',
    notes: 'not an object',
    moods: 'not an object',
  };

  for (const [key, wrong] of Object.entries(critical)) {
    const ctx = store({ version: 2, [key]: wrong });
    await ctx.window.Store.load();

    assert.strictEqual(
      ctx.window.Store.status,
      'corrupt',
      `"${key}" holds data the user cannot regenerate — a wrong type must be judged damage, not silently replaced`,
    );
    assert.strictEqual(
      ctx.window.Store.writeBlocked,
      true,
      `"${key}" being the wrong type must block writing so the save is not overwritten`,
    );
  }
});

test('T30: a wrongly typed preference field is filled with defaults instead', async () => {
  // Only the critical path (data the user cannot regenerate) is judged
  // damage. A preference that has the wrong type is repaired — turning
  // "marked dirty" into "data lost" would be the wrong call.
  const soft = {
    settings: 'not an object',
    profile: 'not an object',
    game: 'not an object',
    streak: 'not an object',
    goals: 'not an array',
  };

  for (const [key, wrong] of Object.entries(soft)) {
    const ctx = store({ version: 2, [key]: wrong });
    const data = toPlain(await ctx.window.Store.load());

    assert.notStrictEqual(
      ctx.window.Store.status,
      'corrupt',
      `"${key}" is a preference — a wrong type should be repaired, not judged damage`,
    );
    assert.strictEqual(
      ctx.window.Store.writeBlocked,
      false,
      `"${key}" being the wrong type must not block writing`,
    );
    assert.strictEqual(
      data.settings.lang,
      'en',
      'the settings should have been refilled from the defaults',
    );
  }
});

/* ------------------------------------------------------------------ */
/* T34 — what save() resolves to                                       */
/* ------------------------------------------------------------------ */

test('T34: a successful save resolves true', async () => {
  const ctx = store(null);
  await ctx.window.Store.load();

  const result = await ctx.window.Store.save(true);

  assert.strictEqual(result, true, 'a successful save should resolve true');
  assert.strictEqual(ctx.window.Store.saveState, 'ok', 'the save state should be ok');
  assert.strictEqual(ctx.window.Store.lastSaveError, '', 'no error should be recorded');
});

test('T34: a refused save resolves false', async () => {
  const ctx = store({ status: 'corrupt', data: null, error: 'damaged' });
  await ctx.window.Store.load();

  const result = await ctx.window.Store.save(true);

  assert.strictEqual(result, false, 'a refused save should resolve false');
  assert.strictEqual(ctx.window.Store.saveState, 'error', 'the save state should be error');
  assert.ok(ctx.window.Store.lastSaveError, 'the reason should be readable');
});

/* ------------------------------------------------------------------ */
/* T35 — the corrupt state refuses to write                            */
/* ------------------------------------------------------------------ */

test('T35: ten saves in the corrupt state are all refused', async () => {
  const ctx = store({ status: 'corrupt', data: null, error: 'damaged' });
  await ctx.window.Store.load();

  const results = [];
  for (let i = 0; i < 10; i += 1) results.push(await ctx.window.Store.save(true));

  assert.ok(
    results.every((r) => r === false),
    'every save in the corrupt state must be refused',
  );
  assert.strictEqual(ctx.window.Store.saveState, 'error', 'the save state should stay error');
  assert.strictEqual(ctx.window.Store.writeBlocked, true, 'writing must stay blocked');
  assert.strictEqual(ctx.saves.length, 0, 'nothing may reach the disk in the corrupt state');
});

/* ------------------------------------------------------------------ */
/* T36 / T37 — the recovered state                                     */
/* ------------------------------------------------------------------ */

test('T36: a recovered save can be written again', async () => {
  const ctx = store({
    status: 'recovered',
    data: { version: 2, decks: [] },
    recoveredFrom: 'C:/tmp/luma-e2e/.bak1',
  });
  await ctx.window.Store.load();

  const result = await ctx.window.Store.save(true);

  assert.strictEqual(
    ctx.window.Store.status,
    'recovered',
    'the save should report itself recovered',
  );
  assert.strictEqual(result, true, 'a recovered save must be writable again');
  assert.strictEqual(ctx.window.Store.writeBlocked, false, 'the write block must be lifted');
});

test('T37: reset() in the recovered state lifts the block and writes the seed', async () => {
  const ctx = store({
    status: 'recovered',
    data: { version: 2, decks: [] },
    recoveredFrom: 'C:/tmp/luma-e2e/.bak1',
  });
  await ctx.window.Store.load();

  // ADR-001 A19: reset() writes FIRST and only swaps the in-memory state
  // once the write is confirmed. So the state changes in a promise
  // callback — it must be awaited before it can be observed. Asserting
  // synchronously here would read the pre-reset state and pass/fail for
  // the wrong reason.
  const written = await ctx.window.Store.reset();

  assert.strictEqual(
    ctx.window.Store.writeBlocked,
    false,
    'reset() is the explicit way out of a protected state, so it must lift the block',
  );
  assert.strictEqual(
    ctx.window.Store.data.decks.length,
    7,
    'reset() should leave the factory decks behind (four exam decks + three samples)',
  );
  assert.strictEqual(written, true, 'the reset write should succeed');
  assert.strictEqual(
    ctx.window.Store.status,
    'ok',
    'a successful reset moves the load state back to ok',
  );
  assert.strictEqual(ctx.window.Store.saveState, 'ok', 'the save state should be ok');
  assert.strictEqual(
    ctx.window.Store.corruptPath,
    '',
    'the recovered-from reference should be cleared after a reset',
  );
});

/* ------------------------------------------------------------------ */
/* T38 — the browser (localStorage) path                               */
/* ------------------------------------------------------------------ */

test('T38: the localStorage path migrates an old save like the desktop path', async () => {
  const ctx = loadDomain(['srs.js', 'store.js'], {
    now: T0,
    localStorageOnly: true,
    localStorage: { [KEY]: JSON.stringify({ version: 1, profile: { name: 'Aria' } }) },
  });
  const data = toPlain(await ctx.window.Store.load());

  assert.strictEqual(ctx.window.Store.status, 'ok', 'a localStorage save should load cleanly');
  assert.strictEqual(
    data.version,
    ctx.window.Store.migrations.CURRENT_VERSION,
    'the localStorage path should migrate to the current version too',
  );
  assert.strictEqual(data.profile.name, 'Aria', 'the localStorage path should keep the user data');
});

test('T38: a wrongly shaped localStorage save is damage, not a fresh install', async () => {
  const ctx = loadDomain(['srs.js', 'store.js'], {
    now: T0,
    localStorageOnly: true,
    localStorage: { [KEY]: JSON.stringify({ version: 2, decks: 'oops' }) },
  });
  await ctx.window.Store.load();

  assert.strictEqual(
    ctx.window.Store.status,
    'corrupt',
    'the browser path must judge the shape too — a fresh install would silently drop the decks',
  );
  assert.strictEqual(
    ctx.window.Store.writeBlocked,
    true,
    'a damaged localStorage save must not be overwritten',
  );
});
