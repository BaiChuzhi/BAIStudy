'use strict';

/**
 * store.test.js — unit tests for the persistence layer.
 *
 * `mergeDefaults` is not exported: it is the private half of `load()`. So
 * the tests drive it through the public path — `Store.load()` with a
 * stubbed IPC bridge — which is the same function the app runs, and keeps
 * the assertions black-box: input save in, merged save out.
 *
 * The load bridge speaks two dialects: the current envelope
 * ({status, data}) and the older plain-object one. Both are covered.
 */

const { test } = require('node:test');
const assert = require('node:assert');

const { loadDomain, toPlain } = require('./helpers/load-domain.js');

const T0 = 1700000000000; // fixed "now" for every test in this file

/** A store realm with the domain loaded and the clock pinned. */
function store(loaded, opts) {
  return loadDomain(['srs.js', 'store.js'], Object.assign({ now: T0 }, opts || {}, { loaded }));
}

async function load(loaded, opts) {
  const ctx = store(loaded, opts);
  const data = toPlain(await ctx.window.Store.load());
  return { ctx, data };
}

/* --------------------------- the empty save --------------------------- */

test('store.load: a missing save yields the factory seed', async () => {
  const { data } = await load(null);

  assert.strictEqual(
    data.decks.length,
    7,
    'the seed should ship the four exam decks plus three sample decks',
  );
  assert.strictEqual(data.settings.lang, 'en', 'the seed language should be English');
  assert.strictEqual(data.settings.theme, 'light', 'the seed theme should be light');
  assert.strictEqual(data.settings.focusMinutes, 30, 'the seed focus length should be 30 minutes');
  assert.strictEqual(
    data.settings.weeklyGoalMin,
    150,
    'the seed weekly goal should be 150 minutes',
  );
  assert.strictEqual(
    data.settings.pauseMedia,
    true,
    'the seed should pause other media by default',
  );
  assert.deepStrictEqual(
    data.settings.background,
    { custom: '', name: '', dim: 0.58 },
    'the seed background should be the empty wallpaper',
  );
  assert.strictEqual(data.profile.onboarded, false, 'a fresh profile has not been onboarded');
  assert.strictEqual(data.profile.name, '', 'a fresh profile has no name');
  assert.strictEqual(data.game.version, 2, 'the game slice should start at version 2');
  assert.deepStrictEqual(data.game.progress, {}, 'the seed game has no level progress');
  assert.deepStrictEqual(data.sessions, [], 'the seed has no focus sessions');
  assert.deepStrictEqual(data.daily, {}, 'the seed has no daily buckets');
  assert.deepStrictEqual(data.notes, {}, 'the seed has no notes');
  assert.deepStrictEqual(data.moods, {}, 'the seed has no moods');
  assert.deepStrictEqual(
    data.streak,
    { count: 0, lastDay: null, total: 0 },
    'the seed has no streak',
  );
});

test('store.load: the bundled exam decks carry the full core lists', async () => {
  const { data } = await load(null);
  const cet4 = data.decks.find((deck) => deck.builtinKey === 'deck.cet4');
  const cet6 = data.decks.find((deck) => deck.builtinKey === 'deck.cet6');
  const ielts = data.decks.find((deck) => deck.builtinKey === 'deck.ielts');
  const toefl = data.decks.find((deck) => deck.builtinKey === 'deck.toefl');

  assert.ok(cet4, 'the CET-4 deck should ship with the seed');
  assert.ok(cet6, 'the CET-6 deck should ship with the seed');
  assert.ok(ielts, 'the IELTS deck should ship with the seed');
  assert.ok(toefl, 'the TOEFL deck should ship with the seed');
  assert.strictEqual(cet4.cards.length, 2000, 'CET-4 should hold 2000 core words');
  assert.strictEqual(cet6.cards.length, 3000, 'CET-6 should hold 3000 core words');
  assert.strictEqual(ielts.cards.length, 1200, 'IELTS should hold 1200 core words');
  assert.strictEqual(toefl.cards.length, 2700, 'TOEFL should hold 2700 core words');

  for (const card of cet4.cards.concat(cet6.cards, ielts.cards, toefl.cards)) {
    assert.match(card.front, /^[a-z][a-z'-]*$/, 'a card front should be a single lowercase word');
    assert.match(card.back, /[\u4e00-\u9fff]/, 'a card back should carry a Chinese meaning');
    assert.strictEqual(typeof card.phonetic, 'string', 'the phonetic column should always exist');
    assert.strictEqual(typeof card.interval, 'number', 'every card should carry SRS state');
    assert.strictEqual(card.interval, 0, 'a bundled card should start unreviewed');
  }

  // The exam decks are a ladder, not four copies: every word appears once
  // across all four, so one word never carries two independent SRS states.
  const seen = new Map();
  for (const deck of [cet4, cet6, ielts, toefl]) {
    for (const card of deck.cards) {
      const owner = seen.get(card.front);
      assert.strictEqual(
        owner,
        undefined,
        `${deck.builtinKey} repeats "${card.front}" from ${owner}`,
      );
      seen.set(card.front, deck.builtinKey);
    }
  }
});

test('store.load: a v2 save gains the exam decks once, without duplicating one', async () => {
  // The user already has a CET-4 deck (possibly edited): the migration must
  // leave it alone and only add the decks that are missing.
  const { data } = await load({
    version: 2,
    decks: [
      { id: 'deck-cet4', builtinKey: 'deck.cet4', color: 'sand', createdAt: 1, cards: [] },
      { id: 'deck-en', builtinKey: 'deck.en', color: 'sage', createdAt: 1, cards: [] },
    ],
  });

  assert.strictEqual(data.version, 4, 'a v2 save should be lifted to the current version');
  assert.strictEqual(data.decks.length, 5, 'the two decks it had, plus CET-6, IELTS and TOEFL');
  assert.strictEqual(
    data.decks.filter((deck) => deck.builtinKey === 'deck.cet4').length,
    1,
    'the existing CET-4 deck must not be duplicated or replaced',
  );
  assert.strictEqual(
    data.decks.find((deck) => deck.builtinKey === 'deck.cet4').cards.length,
    0,
    'an edited built-in deck must keep its cards',
  );
});

test('store.load: a v3 save gains IELTS and TOEFL, and keeps its own CET decks', async () => {
  // The interesting case for v3 -> v4: the save already carries CET-4 and
  // CET-6 (possibly with cards the user edited), so only the two new exam
  // decks may be appended — and nothing may be re-ordered.
  const cet4 = {
    id: 'deck-cet4',
    builtinKey: 'deck.cet4',
    color: 'sand',
    createdAt: 1,
    cards: [{ id: 'x', front: 'kept', back: '保留' }],
  };
  const { data } = await load({
    version: 3,
    decks: [cet4, { id: 'deck-en', builtinKey: 'deck.en', color: 'sage', createdAt: 1, cards: [] }],
  });

  assert.strictEqual(data.version, 4, 'a v3 save should be lifted to v4');
  assert.deepStrictEqual(
    data.decks.map((deck) => deck.builtinKey),
    ['deck.cet4', 'deck.en', 'deck.cet6', 'deck.ielts', 'deck.toefl'],
    'only the missing exam decks are appended, in wordbook order',
  );
  assert.strictEqual(
    data.decks.find((deck) => deck.builtinKey === 'deck.cet4').cards[0].front,
    'kept',
    'the existing CET-4 deck keeps its edited cards',
  );
});

test('store.migrate: a save migrates to the same bytes whatever the clock says', () => {
  // A migration step must not stamp the wall clock: the v2 -> v3 step used to
  // create the exam decks with `createdAt: Date.now()`, so the same save
  // migrated twice (or migrated and then compared against a backup) differed.
  const ctx = store(null);
  const raw = { version: 1, profile: { name: 'Legacy', joinedAt: T0 } };
  const once = JSON.stringify(ctx.window.Store.migrate(raw));

  ctx.setNow(T0 + 5 * 60000);
  const again = JSON.stringify(ctx.window.Store.migrate(raw));

  assert.strictEqual(again, once, 'the same save must migrate to the same result');
  assert.strictEqual(
    ctx.window.Store.migrate(raw).version,
    ctx.window.Store.migrations.CURRENT_VERSION,
    'a v1 save should still be lifted to the current version',
  );
});

test('store.load: a corrupt save still gives the UI a usable shape', async () => {
  // The main process reports damage instead of handing over a broken object.
  const ctx = loadDomain(['srs.js', 'store.js'], {
    now: T0,
    loaded: { status: 'corrupt', data: null, error: 'Unexpected token }' },
  });
  const data = toPlain(await ctx.window.Store.load());

  assert.strictEqual(
    data.decks.length,
    7,
    'a damaged save should still leave the UI with the factory shape',
  );
  assert.strictEqual(
    ctx.window.Store.status,
    'corrupt',
    'a damaged save should be reported as corrupt',
  );
  assert.strictEqual(
    ctx.window.Store.writeBlocked,
    true,
    'a damaged save must not be written over - writing has to be blocked',
  );
  assert.strictEqual(
    data.profile.onboarded,
    true,
    'a damaged save must not show the onboarding: starting is a write, and writes are refused',
  );
});

// The protected-state rules (a wrongly typed critical collection is judged
// damage, a wrongly typed preference field is repaired) are asserted in
// store-adr.test.js as T30, next to the ADR they come from.

/* ------------------------- the game migration ------------------------- */

test('store.mergeDefaults: a v1 game save is migrated to v2', async () => {
  const { data } = await load({
    version: 1,
    game: { version: 1, best: 900, rounds: 5, lastScore: 400, correct: 10, wrong: 2 },
  });

  assert.strictEqual(data.game.version, 2, 'the game save should be migrated to version 2');
  assert.strictEqual(
    data.game.endless.best,
    900,
    'the legacy best score should seed the endless best',
  );
  assert.strictEqual(data.game.best, 900, 'the legacy best score should stay on the top level');
  assert.strictEqual(data.game.rounds, 5, 'the legacy round counter should be preserved');
  assert.strictEqual(data.game.correct, 10, 'the legacy correct counter should be preserved');
  assert.strictEqual(data.game.wrong, 2, 'the legacy wrong counter should be preserved');
  assert.deepStrictEqual(
    data.game.progress,
    {},
    'a migrated save should start with a clean level map',
  );
  assert.strictEqual(
    data.game.endless.runs,
    0,
    'a migrated save should start with no endless runs',
  );
});

test('store.mergeDefaults: a v2 game save is preserved as it is', async () => {
  const { data } = await load({
    version: 2,
    game: {
      version: 2,
      best: 1200,
      rounds: 9,
      lastScore: 700,
      correct: 30,
      wrong: 4,
      progress: { 'w1-1': { stars: 3, best: 500, clearedAt: 111 } },
      endless: { best: 1500, bestCombo: 12, runs: 5 },
      daily: { day: '2026-11-06', score: 300, stars: 2 },
      unlock: { level: 'w2-3', failStreak: 2 },
      stats: { fever: 4, gold: 7, boss: 1, blooms: 9 },
    },
  });

  assert.strictEqual(data.game.version, 2, 'a v2 game save should stay at version 2');
  assert.strictEqual(
    data.game.endless.best,
    1500,
    'the endless best must not be overwritten by the legacy top-level best',
  );
  assert.deepStrictEqual(
    data.game.progress,
    { 'w1-1': { stars: 3, best: 500, clearedAt: 111 } },
    'the level progress should survive the merge untouched',
  );
  assert.strictEqual(data.game.unlock.level, 'w2-3', 'the unlocked level should survive');
  assert.strictEqual(data.game.unlock.failStreak, 2, 'the fail streak should survive');
  assert.strictEqual(data.game.stats.blooms, 9, 'the lifetime counters should survive');
  assert.strictEqual(data.game.daily.score, 300, 'the daily score should survive');
  assert.strictEqual(data.game.endless.runs, 5, 'the endless run count should survive');
});

/* -------------------------- the layer merges -------------------------- */

test('store.mergeDefaults: a partial settings save keeps the other defaults', async () => {
  const { data } = await load({ settings: { theme: 'dark' } });

  assert.strictEqual(data.settings.theme, 'dark', 'the saved theme should win');
  assert.strictEqual(data.settings.lang, 'en', 'an unset language should fall back to the default');
  assert.strictEqual(
    data.settings.focusMinutes,
    30,
    'an unset focus length should fall back to the default',
  );
  assert.strictEqual(
    data.settings.weeklyGoalMin,
    150,
    'an unset weekly goal should fall back to the default',
  );
  assert.deepStrictEqual(
    data.settings.background,
    { custom: '', name: '', dim: 0.58 },
    'the background layer should be filled in from the defaults',
  );
});

test('store.mergeDefaults: a saved wallpaper keeps its data but regains the missing dim', async () => {
  const { data } = await load({
    settings: { background: { custom: 'data:image/jpeg;base64,AAA', name: 'wallpaper.jpg' } },
  });

  assert.strictEqual(
    data.settings.background.custom,
    'data:image/jpeg;base64,AAA',
    'the wallpaper data should survive',
  );
  assert.strictEqual(
    data.settings.background.name,
    'wallpaper.jpg',
    'the wallpaper name should survive',
  );
  assert.strictEqual(
    data.settings.background.dim,
    0.58,
    'a missing dim should fall back to the default',
  );
});

test('store.mergeDefaults: a partial profile save keeps the other defaults', async () => {
  const { data } = await load({ profile: { name: 'Aria' } });

  assert.strictEqual(data.profile.name, 'Aria', 'the saved name should win');
  assert.strictEqual(
    data.profile.onboarded,
    false,
    'an unset onboarding flag should fall back to the default',
  );
  assert.strictEqual(
    typeof data.profile.joinedAt,
    'number',
    'joinedAt should be filled in from the defaults',
  );
});

test('store.touch: counts a day once, and keeps the run and the total apart', async () => {
  const ctx = store(null);
  await ctx.window.Store.load();
  const S = ctx.window.Store;

  S.touch();
  assert.strictEqual(S.data.streak.count, 1, 'the first active day starts a run');
  assert.strictEqual(S.data.streak.total, 1, 'and it is the first day ever counted');

  // Same day again: neither counter moves.
  S.touch();
  assert.strictEqual(S.data.streak.total, 1, 'a second visit on the same day is not a new day');

  // Two days later the run restarts, but the total keeps climbing.
  ctx.setNow(T0 + 2 * 86400000);
  S.touch();
  assert.strictEqual(S.data.streak.count, 1, 'a missed day breaks the run');
  assert.strictEqual(S.data.streak.total, 2, 'the milestone counter never forgets a day');
});

test('store.streakTotal: a save without the counter derives it from the daily buckets', async () => {
  const { data, ctx } = await load({
    version: 4,
    // A pre-`total` save: three active days on disk, no counter.
    streak: { count: 1, lastDay: '2023-11-13' },
    daily: {
      '2023-11-11': { focusMin: 25, reviewed: 0, sessions: 1 },
      '2023-11-12': { focusMin: 0, reviewed: 12, sessions: 0 },
      '2023-11-13': { focusMin: 0, reviewed: 0, sessions: 0 },
    },
  });

  assert.strictEqual(data.streak.total, 0, 'the merged default is still zero');
  assert.strictEqual(
    ctx.window.Store.streakTotal(),
    2,
    'only days with activity count; an empty bucket is not a check-in',
  );
});

test('store.mergeDefaults: a partial streak save keeps the other defaults', async () => {
  const { data } = await load({ streak: { count: 7 } });

  assert.strictEqual(data.streak.count, 7, 'the saved streak count should win');
  assert.strictEqual(data.streak.lastDay, null, 'an unset lastDay should fall back to the default');
});

test('store.mergeDefaults: a wrongly typed optional collection falls back to the default', async () => {
  // `goals` is not a critical shape: a wrong type there is repaired by the
  // merge instead of protecting the whole save.
  const ctx = loadDomain(['srs.js', 'store.js'], {
    now: T0,
    loaded: { version: 2, goals: null },
  });
  const data = toPlain(await ctx.window.Store.load());

  assert.deepStrictEqual(data.goals, [], 'a null goals value should fall back to an empty list');
  assert.strictEqual(
    ctx.window.Store.writeBlocked,
    false,
    'a save that is only wrong about an optional collection should still be usable',
  );
});

/* ------------------------------- language ------------------------------- */

test('store.load: an unsupported language falls back to English, Chinese is kept', async () => {
  const fr = await load({ settings: { lang: 'fr' } });
  assert.strictEqual(
    fr.data.settings.lang,
    'en',
    'a language the app does not ship should fall back to English',
  );

  const zh = await load({ settings: { lang: 'zh' } });
  assert.strictEqual(zh.data.settings.lang, 'zh', 'Chinese should be kept as it is');
});

/* -------------------------------- dayKey -------------------------------- */

test('store.dayKey: the key changes at local midnight', () => {
  const { window } = store(null);

  const beforeMidnight = window.Store.dayKey(new Date(2026, 10, 6, 23, 59, 59, 999).getTime());
  const afterMidnight = window.Store.dayKey(new Date(2026, 10, 7, 0, 0, 0, 0).getTime());

  assert.strictEqual(beforeMidnight, '2026-11-06', 'the evening of the 6th belongs to the 6th');
  assert.strictEqual(afterMidnight, '2026-11-07', 'the first millisecond of the 7th is the 7th');
});

test('store.dayKey: the key crosses month and year boundaries', () => {
  const { window } = store(null);

  assert.strictEqual(
    window.Store.dayKey(new Date(2026, 9, 31, 12, 0, 0).getTime()),
    '2026-10-31',
    'the last day of October should be keyed 2026-10-31',
  );
  assert.strictEqual(
    window.Store.dayKey(new Date(2026, 10, 1, 12, 0, 0).getTime()),
    '2026-11-01',
    'the first day of November should be keyed 2026-11-01',
  );
  assert.strictEqual(
    window.Store.dayKey(new Date(2026, 11, 31, 12, 0, 0).getTime()),
    '2026-12-31',
    'the last day of the year should be keyed 2026-12-31',
  );
  assert.strictEqual(
    window.Store.dayKey(new Date(2027, 0, 1, 12, 0, 0).getTime()),
    '2027-01-01',
    'the first day of the next year should be keyed 2027-01-01',
  );
});

test('store.dayKey: the month is zero padded and leap days are keyed', () => {
  const { window } = store(null);

  assert.strictEqual(
    window.Store.dayKey(new Date(2026, 0, 5, 12, 0, 0).getTime()),
    '2026-01-05',
    'January should be padded to two digits',
  );
  assert.strictEqual(
    window.Store.dayKey(new Date(2026, 8, 9, 12, 0, 0).getTime()),
    '2026-09-09',
    'September should be padded to two digits',
  );
  assert.strictEqual(
    window.Store.dayKey(new Date(2024, 1, 29, 12, 0, 0).getTime()),
    '2024-02-29',
    'the leap day should be keyed 2024-02-29',
  );
});

test('store.dayKey: with no argument it uses the injected clock', () => {
  const ctx = store(null);
  const stamp = new Date(T0);
  const expected = `${stamp.getFullYear()}-${String(stamp.getMonth() + 1).padStart(2, '0')}-${String(stamp.getDate()).padStart(2, '0')}`;

  assert.strictEqual(
    ctx.window.Store.dayKey(),
    expected,
    'store.dayKey() should use the current time when no timestamp is given',
  );
});

/* ------------------------------- helpers ------------------------------- */

test('store.bucket: a day bucket starts at zero and is reused', () => {
  const { window } = store(null);
  const bucket = window.Store.bucket('2026-11-06');

  assert.strictEqual(bucket.focusMin, 0, 'a fresh day bucket should start with no focus minutes');
  assert.strictEqual(bucket.reviewed, 0, 'a fresh day bucket should start with no reviews');
  assert.strictEqual(bucket.sessions, 0, 'a fresh day bucket should start with no sessions');

  bucket.reviewed += 3;
  assert.strictEqual(
    window.Store.bucket('2026-11-06').reviewed,
    3,
    'store.bucket should hand back the same bucket for the same day',
  );
  assert.strictEqual(
    window.Store.bucket('2026-11-07').reviewed,
    0,
    'store.bucket should keep days apart',
  );
});

test('store.uid: ids are unique strings', () => {
  const { window } = store(null);
  const ids = new Set();
  for (let i = 0; i < 500; i += 1) ids.add(window.Store.uid());

  assert.strictEqual(ids.size, 500, 'store.uid should not repeat itself');
  for (const id of ids) {
    assert.strictEqual(typeof id, 'string', 'store.uid should return a string');
    assert.ok(id.length > 0, 'store.uid should return a non-empty string');
  }
});

/* ----------------------------- focus total ----------------------------- */

test('store.focusMinutesTotal: the lifetime total survives the 300-session detail cap', async () => {
  const { ctx } = await load(null);
  const S = ctx.window.Store;

  for (let i = 0; i < 301; i += 1) S.logFocus(5, '', true);

  assert.strictEqual(S.data.sessions.length, 300, 'the detail list stays capped at 300 entries');
  assert.strictEqual(
    S.focusMinutesTotal(),
    1505,
    'the lifetime total must still count the session the detail list dropped',
  );
});

test('store.focusMinutesTotal: a reloaded save keeps the total the detail list cannot prove', async () => {
  const { ctx } = await load({
    version: 4,
    daily: { '2023-11-14': { focusMin: 1505, reviewed: 0, sessions: 301 } },
    sessions: Array.from({ length: 300 }, (_, i) => ({
      id: `s${i}`,
      minutes: 5,
      note: '',
      completed: true,
      startedAt: T0,
      endedAt: T0,
    })),
  });

  assert.strictEqual(
    ctx.window.Store.focusMinutesTotal(),
    1505,
    'restarting must not shrink the total to what the truncated detail list holds',
  );
});

test('store.focusMinutesTotal: an old save without daily focus minutes falls back to the detail list', async () => {
  const { ctx } = await load({
    version: 4,
    daily: { '2023-11-14': { reviewed: 3, sessions: 2 } },
    sessions: [
      { id: 'a', minutes: 25 },
      { id: 'b', minutes: 40 },
    ],
  });

  assert.strictEqual(
    ctx.window.Store.focusMinutesTotal(),
    65,
    'a save that never recorded daily focus minutes must not read as zero',
  );
});

/* ------------------------------ flushSync ------------------------------ */

test('store.flushSync: the blocking channel writes the save and reports success', async () => {
  const { ctx } = await load(null);
  const S = ctx.window.Store;
  const seen = [];
  ctx.window.luma.store.flush = (data) => {
    seen.push(data);
    return { ok: true };
  };

  assert.strictEqual(S.flushSync(), true, 'a confirmed write reports success');
  assert.strictEqual(seen.length, 1, 'the whole save goes through the blocking channel');
  assert.strictEqual(S.saveState, 'ok', 'the save state follows the write');
});

test('store.flushSync: a refused write reports failure instead of claiming success', async () => {
  const { ctx } = await load(null);
  const S = ctx.window.Store;
  ctx.window.luma.store.flush = () => ({ ok: false, error: 'disk full' });

  assert.strictEqual(S.flushSync(), false, 'a refused write must not read as saved');
  assert.strictEqual(S.saveState, 'error', 'the save state records the failure');
});

test('store.flushSync: without a blocking channel the result stays unconfirmed', async () => {
  const { ctx } = await load(null);

  assert.strictEqual(
    ctx.window.Store.flushSync(),
    false,
    'a write that cannot be waited for must not claim success',
  );
});

test('store.flushSync: a protected save writes nothing, even on the close path', async () => {
  const { ctx } = await load({ status: 'corrupt', data: null, error: 'damaged' });
  const S = ctx.window.Store;
  let calls = 0;
  ctx.window.luma.store.flush = () => {
    calls += 1;
    return { ok: true };
  };

  assert.strictEqual(S.flushSync(), false, 'the close path must not bypass the write block');
  assert.strictEqual(calls, 0, 'nothing may reach the disk while writing is blocked');
});
