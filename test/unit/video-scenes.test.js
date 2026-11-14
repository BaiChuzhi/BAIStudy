'use strict';

/**
 * video-scenes.test.js — the rules that decide what a film may contain.
 *
 * The renderer (ffmpeg) is not involved here: these are the pure decisions
 * that keep a request renderable — how many scenes, how long each one runs,
 * how a line wraps at 720p, and which characters may not reach a filename.
 * Everything that could produce a broken frame is checked before a single
 * encoder process starts.
 */

const { test } = require('node:test');
const assert = require('node:assert');

const {
  normalize,
  wrap,
  measure,
  slug,
  VideoError,
  LIMITS,
} = require('../../main/video/scenes.js');

const scene = (title, extra) => Object.assign({ title, seconds: 4 }, extra || {});

test('normalize: keeps order, sums the length and defaults to 720p', () => {
  const film = normalize({
    kind: 'words',
    title: 'cat deck',
    scenes: [scene('alpha'), scene('beta'), scene('gamma')],
  });

  assert.strictEqual(film.scenes.length, 3);
  assert.deepStrictEqual(
    film.scenes.map((s) => s.title),
    ['alpha', 'beta', 'gamma'],
  );
  assert.strictEqual(film.seconds, 12);
  assert.strictEqual(film.width, 1280);
  assert.strictEqual(film.height, 720);
  assert.strictEqual(film.fps, 25);
  assert.strictEqual(film.voice, true);
});

test('normalize: an unknown size falls back instead of failing', () => {
  const film = normalize({ size: '4k', fps: 12, scenes: [scene('alpha')] });
  assert.strictEqual(film.width, 1280);
  assert.strictEqual(film.fps, 25, 'a stray fps must not reach the encoder');
});

test('normalize: a scene speaks its title unless told otherwise', () => {
  const film = normalize({
    scenes: [scene('serendipity'), scene('alpha', { speak: 'read this instead' })],
  });
  assert.strictEqual(film.scenes[0].speak, 'serendipity');
  assert.strictEqual(film.scenes[1].speak, 'read this instead');
});

test('normalize: a wild duration is clamped into the allowed window', () => {
  const film = normalize({
    scenes: [scene('short', { seconds: 0.2 }), scene('long', { seconds: 900 })],
  });
  assert.strictEqual(film.scenes[0].seconds, LIMITS.seconds[0]);
  assert.strictEqual(film.scenes[1].seconds, LIMITS.seconds[1]);
});

test('normalize: an empty film is refused with a code the UI can translate', () => {
  assert.throws(
    () => normalize({ scenes: [] }),
    (err) => err instanceof VideoError && err.code === 'EMPTY',
  );
});

test('normalize: a scene without a title is refused, naming the scene', () => {
  assert.throws(
    () => normalize({ scenes: [scene('alpha'), scene('   ')] }),
    (err) => err.code === 'BAD_SCENE' && /2/.test(err.message),
  );
});

test('normalize: more scenes than one film may hold is refused', () => {
  const many = Array.from({ length: LIMITS.scenes + 1 }, (_, i) => scene('s' + i));
  assert.throws(
    () => normalize({ scenes: many }),
    (err) => err.code === 'TOO_MANY',
  );
});

test('normalize: a film longer than the ceiling is refused', () => {
  const long = Array.from({ length: 40 }, () => scene('s', { seconds: 16 }));
  assert.throws(
    () => normalize({ scenes: long }),
    (err) => err.code === 'TOO_LONG',
  );
});

test('measure: a Chinese glyph is twice a Latin one', () => {
  assert.strictEqual(measure('ab'), 1.04);
  assert.strictEqual(measure('中文'), 2);
});

test('wrap: Chinese breaks at the width, not mid-punctuation-less', () => {
  const lines = wrap('数组靠一次地址加法就跳到位链表只能从头一步步数', 10, 4);
  assert.ok(lines.length >= 2, 'a 24-glyph line must wrap at 10');
  assert.ok(
    lines.every((line) => measure(line) <= 10),
    JSON.stringify(lines),
  );
});

test('wrap: Latin wraps on spaces and never splits a word', () => {
  const lines = wrap('one small step for a language learner', 12, 4);
  assert.ok(lines.length >= 2);
  for (const line of lines) {
    assert.ok(!line.startsWith(' '), 'no leading space: ' + JSON.stringify(line));
    for (const word of line.split(' ')) {
      assert.ok(word.length > 0);
    }
  }
  assert.ok(measure(lines[0]) <= 12, JSON.stringify(lines));
});

test('wrap: overflow is cut at the line limit and marked with an ellipsis', () => {
  const lines = wrap('一二三四五六七八九十一二三四五六七八九十一二三四五六七八九十', 8, 3);
  assert.strictEqual(lines.length, 3);
  assert.ok(lines[2].endsWith('…'));
});

test('wrap: empty input yields no lines at all', () => {
  assert.deepStrictEqual(wrap('   ', 10, 3), []);
});

test('slug: drops the characters Windows will not take', () => {
  const name = slug('数据结构 / 第 1 章: "数组" * 链表 <ok>');
  assert.ok(!/[\\/:*?"<>|]/.test(name), name);
  assert.ok(name.length > 0 && name.length <= 60);
});

test('slug: a title made only of forbidden characters still yields a name', () => {
  assert.strictEqual(slug('////'), 'lesson');
  assert.strictEqual(slug(''), 'lesson');
});
