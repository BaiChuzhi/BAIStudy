'use strict';

/**
 * quiz.test.js — unit tests for the shared question builder.
 *
 * `weightedPick` and `shuffle` both accept an injectable RNG (the project
 * designed them that way so the Daily can seed them), which is what makes
 * them testable at all: a fixed RNG turns "random" into a deterministic,
 * assertable function.
 */

const { test } = require('node:test');
const assert = require('node:assert');

const { loadDomain, toPlain } = require('./helpers/load-domain.js');

function quiz() {
  return loadDomain(['srs.js', 'quiz.js']).window.Quiz;
}

/** Deterministic 32-bit LCG — same seed, same sequence, every run. */
function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const WEAK = { id: 'weak', front: 'w', back: 'W', interval: 0, ease: 2.5 };
const STRONG = { id: 'strong', front: 's', back: 'S', interval: 30, ease: 2.5 };

/* --------------------------- weightedPick --------------------------- */

test('quiz.weightedPick: an empty candidate list yields null', () => {
  assert.strictEqual(
    quiz().weightedPick([], () => 0.5),
    null,
    'quiz.weightedPick should return null when there is nothing to pick',
  );
});

test('quiz.weightedPick: a weak card is twice as likely as a strong one', () => {
  const api = quiz();
  const rand = lcg(20261107);
  const N = 20000;
  let weakPicks = 0;

  for (let i = 0; i < N; i += 1) {
    const picked = api.weightedPick([WEAK, STRONG], rand);
    if (picked.id === 'weak') weakPicks += 1;
  }

  const share = weakPicks / N;
  assert.ok(
    Math.abs(share - 2 / 3) < 0.02,
    `quiz.weightedPick should pick the weak card about 2/3 of the time (expected ~0.667, got ${share.toFixed(4)})`,
  );
});

test('quiz.weightedPick: the 2:1 boundary is exact', () => {
  const api = quiz();

  // weights are [2, 1] so the total mass is 3 and the weak card owns the
  // first two units of the roll.
  assert.strictEqual(
    api.weightedPick([WEAK, STRONG], () => 0).id,
    'weak',
    'quiz.weightedPick should pick the weak card for a roll of 0',
  );
  assert.strictEqual(
    api.weightedPick([WEAK, STRONG], () => 0.65).id,
    'weak',
    'quiz.weightedPick should pick the weak card while the roll is inside its 2/3 share',
  );
  assert.strictEqual(
    api.weightedPick([WEAK, STRONG], () => 0.7).id,
    'strong',
    'quiz.weightedPick should pick the strong card once the roll passes the weak share',
  );
  assert.strictEqual(
    api.weightedPick([WEAK, STRONG], () => 0.999).id,
    'strong',
    'quiz.weightedPick should pick the strong card at the top of the roll',
  );
});

test('quiz.weightedPick: the same RNG always yields the same pick', () => {
  const api = quiz();
  const first = api.weightedPick([WEAK, STRONG], lcg(7));
  const second = api.weightedPick([WEAK, STRONG], lcg(7));

  assert.strictEqual(
    first.id,
    second.id,
    'quiz.weightedPick should be reproducible for a fixed RNG',
  );
});

test('quiz.weightedPick: without an RNG it still returns one of the candidates', () => {
  const api = quiz();
  const picked = api.weightedPick([WEAK, STRONG]);
  assert.ok(
    picked === WEAK || picked === STRONG,
    'quiz.weightedPick should return one of the candidates',
  );
});

/* ------------------------------ shuffle ------------------------------ */

test('quiz.shuffle: a fixed RNG produces an exact, reproducible order', () => {
  const api = quiz();

  assert.deepStrictEqual(
    api.shuffle([1, 2, 3, 4, 5], () => 0),
    [2, 3, 4, 5, 1],
    'quiz.shuffle with an RNG of 0 should walk the first element to the front',
  );
  assert.deepStrictEqual(
    api.shuffle([1, 2, 3, 4, 5], () => 0.999),
    [1, 2, 3, 4, 5],
    'quiz.shuffle with an RNG of ~1 should leave the order untouched',
  );
});

test('quiz.shuffle: the same RNG yields the same permutation', () => {
  const api = quiz();
  const input = [1, 2, 3, 4, 5, 6, 7, 8];

  assert.deepStrictEqual(
    api.shuffle(input, lcg(20261107)),
    api.shuffle(input, lcg(20261107)),
    'quiz.shuffle should be reproducible for a fixed RNG',
  );
});

test('quiz.shuffle: the result is always a permutation of the input', () => {
  const api = quiz();
  const input = [1, 2, 3, 4, 5, 6, 7, 8];
  const output = api.shuffle(input, lcg(99));

  assert.deepStrictEqual(
    output.slice().sort((a, b) => a - b),
    input.slice().sort((a, b) => a - b),
    'quiz.shuffle must not lose or invent elements',
  );
});

test('quiz.shuffle: the input array is left untouched', () => {
  const api = quiz();
  const input = [1, 2, 3, 4, 5];

  api.shuffle(input, lcg(3));

  assert.deepStrictEqual(
    input,
    [1, 2, 3, 4, 5],
    'quiz.shuffle must not mutate the array it was given',
  );
});

test('quiz.shuffle: empty and single element lists survive', () => {
  const api = quiz();
  assert.deepStrictEqual(
    api.shuffle([], () => 0.5),
    [],
    'quiz.shuffle of an empty list should be empty',
  );
  assert.deepStrictEqual(
    api.shuffle(['only'], () => 0.5),
    ['only'],
    'quiz.shuffle of a one element list should return that element',
  );
});

/* ----------------------------- buildRound ---------------------------- */

const POOL = [
  { id: 'a', front: 'alpha', back: 'Alpha' },
  { id: 'b', front: 'beta', back: 'Beta' },
  { id: 'c', front: 'gamma', back: 'Gamma' },
  { id: 'd', front: 'delta', back: 'Delta' },
];

test('quiz.buildRound: an empty pool yields no round', () => {
  assert.strictEqual(
    quiz().buildRound([], { rand: () => 0.5 }),
    null,
    'quiz.buildRound should return null for an empty pool',
  );
});

test('quiz.buildRound: the round has exactly the requested number of choices', () => {
  const api = quiz();
  const round = toPlain(api.buildRound(POOL, { options: 3, rand: () => 0.1 }));

  assert.strictEqual(
    round.choices.length,
    3,
    'quiz.buildRound should return exactly `options` choices',
  );
  assert.strictEqual(
    round.choices.length,
    new Set(round.choices.map((c) => c.id)).size,
    'quiz.buildRound must not repeat a card in the choices',
  );
});

test('quiz.buildRound: the answer is one of the choices and appears once', () => {
  const api = quiz();
  const round = toPlain(api.buildRound(POOL, { options: 4, rand: () => 0.1 }));

  assert.ok(
    round.choices.some((c) => c.id === round.answer.id),
    'quiz.buildRound should include the answer in the choices',
  );
  assert.strictEqual(
    round.choices.filter((c) => c.id === round.answer.id).length,
    1,
    'quiz.buildRound should include the answer exactly once',
  );
});

test('quiz.buildRound: the distractors never repeat the answer text', () => {
  const api = quiz();
  const round = toPlain(api.buildRound(POOL, { options: 4, rand: () => 0.1 }));

  const answerBack = round.answer.back.toLowerCase();
  const distractors = round.choices.filter((c) => c.id !== round.answer.id);
  for (const d of distractors) {
    assert.notStrictEqual(
      d.back.toLowerCase(),
      answerBack,
      'quiz.buildRound should never offer a distractor with the answer text',
    );
  }
});

test('quiz.buildRound: excluded cards stay out of the round', () => {
  const api = quiz();
  // Two options means the pool can satisfy the request without padding, so
  // this exercises the documented rule: "an exclude list lets callers avoid
  // recently-seen cards".
  const round = toPlain(
    api.buildRound(POOL, {
      options: 2,
      excludeIds: ['a', 'b'],
      rand: () => 0.1,
    }),
  );

  assert.ok(
    !round.choices.some((c) => c.id === 'a' || c.id === 'b'),
    'quiz.buildRound should honour the exclude list',
  );
  assert.notStrictEqual(
    round.answer.id,
    'a',
    'quiz.buildRound should never pick an excluded card as the answer',
  );
});

test('quiz.buildRound: the padding path honours the exclude list too (QA-002, fixed)', () => {
  const api = quiz();
  // QA-002: the padding loop used to re-add cards from the whole pool
  // without checking `excludeIds`, so a card the caller explicitly
  // excluded could reappear in the round. Fixed in quiz.js — the padding
  // loop now skips the excluded cards as well.
  const round = toPlain(
    api.buildRound(POOL, {
      options: 3,
      excludeIds: ['a', 'b'],
      rand: () => 0.1,
    }),
  );

  assert.ok(
    !round.choices.some((c) => c.id === 'a' || c.id === 'b'),
    'quiz.buildRound should honour the exclude list in the padding path too',
  );
  assert.ok(
    round.choices.some((c) => c.id === round.answer.id),
    'quiz.buildRound should still include the answer',
  );
});

test('quiz.buildRound: one excluded card stays out even when the pool is too small', () => {
  // The exact regression shape: a single card is excluded and the pool is
  // too small to fill the options without padding. The padding loop must
  // not reach back for the excluded card.
  const api = quiz();
  const smallPool = [
    { id: 'keep-1', front: 'k1', back: 'K1' },
    { id: 'keep-2', front: 'k2', back: 'K2' },
    { id: 'drop-me', front: 'd', back: 'D' },
  ];
  const round = toPlain(
    api.buildRound(smallPool, {
      options: 3,
      excludeIds: ['drop-me'],
      rand: () => 0.1,
    }),
  );

  assert.ok(
    !round.choices.some((c) => c.id === 'drop-me'),
    'the excluded card must not come back as a distractor, however small the pool is',
  );
  assert.notStrictEqual(round.answer.id, 'drop-me', 'the excluded card must never be the answer');
  assert.ok(
    round.choices.length >= 2,
    'the round should still be playable with the cards that are left',
  );
});

test('quiz.buildRound: a pool too small to fill the options is padded, not failed', () => {
  const api = quiz();
  const tiny = [
    { id: 'x', front: 'x', back: 'X' },
    { id: 'y', front: 'y', back: 'Y' },
  ];
  const round = toPlain(api.buildRound(tiny, { options: 3, rand: () => 0.1 }));

  assert.ok(round, 'quiz.buildRound should still return a round for a tiny pool');
  assert.strictEqual(
    round.choices.length,
    2,
    'quiz.buildRound can only offer the cards the pool actually holds',
  );
  assert.ok(
    round.choices.some((c) => c.id === round.answer.id),
    'quiz.buildRound should keep the answer in a padded round',
  );
});

test('quiz.buildRound: padding may reuse a text the answer already uses', () => {
  const api = quiz();
  // Three cards but only two distinct texts, and three options requested:
  // the builder prefers unique texts and only falls back to a repeat when
  // the pool cannot supply enough of them.
  const dupes = [
    { id: 'p', front: 'p', back: 'Same' },
    { id: 'q', front: 'q', back: 'Same' },
    { id: 'r', front: 'r', back: 'Other' },
  ];
  const round = toPlain(api.buildRound(dupes, { options: 3, rand: () => 0.1 }));

  assert.ok(round, 'quiz.buildRound should return a round when texts repeat');
  assert.strictEqual(
    round.choices.length,
    3,
    'quiz.buildRound should pad the round up to the requested size',
  );
  assert.strictEqual(
    round.choices.filter((c) => c.id === round.answer.id).length,
    1,
    'quiz.buildRound should still include the answer exactly once',
  );
});

/* ------------------------------ poolFrom ------------------------------ */

test('quiz.poolFrom: every deck contributes its cards', () => {
  const api = quiz();
  const pool = api.poolFrom([
    { id: 'd1', cards: [{ id: 'a' }, { id: 'b' }] },
    { id: 'd2', cards: [{ id: 'c' }] },
  ]);

  assert.deepStrictEqual(
    toPlain(pool).map((c) => c.id),
    ['a', 'b', 'c'],
    'quiz.poolFrom should concatenate the cards of every deck',
  );
});

test('quiz.poolFrom: empty and malformed input produce an empty pool', () => {
  const api = quiz();
  assert.deepStrictEqual(
    toPlain(api.poolFrom([])),
    [],
    'quiz.poolFrom of no decks should be empty',
  );
  assert.deepStrictEqual(
    toPlain(api.poolFrom(undefined)),
    [],
    'quiz.poolFrom of undefined should be empty',
  );
  assert.deepStrictEqual(
    toPlain(api.poolFrom([{ id: 'd1' }])),
    [],
    'quiz.poolFrom should skip a deck that has no cards array',
  );
});
