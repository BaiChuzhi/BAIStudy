'use strict';

/**
 * curriculum.test.js — importing a course must keep each question where the
 * author put it.
 *
 * The player looks a checkpoint up by the step it fires on and needs choices
 * plus an answer. An imported Q&A is only a question and an answer, and the
 * parser used to hand the first four questions to *every* lesson with neither
 * a position nor choices — so no imported question was ever asked.
 */

const { test } = require('node:test');
const assert = require('node:assert');

const { loadDomain, toPlain } = require('./helpers/load-domain.js');

const COURSE = `# 导入回归

## 第一课
- 步骤一
- 步骤二
Q: 第一课的问题
A: 第一课的答案

## 第二课
- 步骤一
Q: 第二课的问题
A: 第二课的答案
`;

async function realm() {
  const ctx = loadDomain(['srs.js', 'store.js', 'curriculum.js'], { now: 1700000000000 });
  await ctx.window.Store.load();
  return ctx;
}

const plain = (ctx, parsed) => toPlain(ctx.window.Curriculum.parse(parsed, 'course.md'));

test('curriculum.parse: a question keeps the lesson it was written in and its position', async () => {
  const ctx = await realm();
  const parsed = plain(ctx, COURSE);

  assert.strictEqual(parsed.lessons.length, 2, 'two lessons were parsed');
  assert.deepStrictEqual(
    parsed.qa.map((q) => [q.q, q.lesson, q.at]),
    [
      ['第一课的问题', 0, 2],
      ['第二课的问题', 1, 1],
    ],
    'each question carries its lesson index and the steps that came before it',
  );
});

test('curriculum.commit: every lesson gets its own question, in the shape the player reads', async () => {
  const ctx = await realm();
  const parsed = ctx.window.Curriculum.parse(COURSE, 'course.md');
  ctx.window.Curriculum.commit(parsed, { mode: 'lessons' });

  const course = toPlain(ctx.window.Curriculum.courses.list())[0];
  assert.strictEqual(course.lessons.length, 2, 'both lessons were written');

  const [first, second] = course.lessons;
  assert.strictEqual(first.checkpoints.length, 1, 'the first lesson has exactly its own question');
  assert.strictEqual(
    second.checkpoints.length,
    1,
    'the second lesson has exactly its own question',
  );
  assert.strictEqual(first.checkpoints[0].q, '第一课的问题');
  assert.strictEqual(second.checkpoints[0].q, '第二课的问题');

  for (const lesson of course.lessons) {
    const cp = lesson.checkpoints[0];
    assert.strictEqual(cp.answer, cp.choices[0], 'the right answer is one of the choices');
    assert.ok(cp.choices.length >= 2, 'a distractor from the other answers is offered');
    assert.ok(Number.isInteger(cp.at), 'the checkpoint carries a step to fire on');
    assert.ok(cp.at >= 0 && cp.at < lesson.steps.length, 'that step exists in the lesson');
  }
  assert.notStrictEqual(
    first.checkpoints[0].q,
    second.checkpoints[0].q,
    'a question never leaks into the other lesson',
  );
});

test('curriculum.commit: a question written before any step still lands on a reachable step', async () => {
  const ctx = await realm();
  const parsed = ctx.window.Curriculum.parse(
    `# 早问\n\n## 早课\nQ: 先问的问题\nA: 先问的答案\n- 步骤一\n- 步骤二\n- 步骤三\n`,
    'course.md',
  );
  ctx.window.Curriculum.commit(parsed, { mode: 'lessons' });

  const lesson = toPlain(ctx.window.Curriculum.courses.list())[0].lessons[0];
  assert.strictEqual(lesson.steps.length, 3);
  assert.strictEqual(
    lesson.checkpoints[0].at,
    1,
    'step 0 is never reached by advancing, so the question moves to the first reachable step',
  );
});

test('curriculum.commit: a lesson with a single step fires its question on that step', async () => {
  const ctx = await realm();
  const parsed = ctx.window.Curriculum.parse(
    `# 单步\n\n## 单步课\n- 只有一步\nQ: 单步问题\nA: 单步答案\n`,
    'course.md',
  );
  ctx.window.Curriculum.commit(parsed, { mode: 'lessons' });

  const lesson = toPlain(ctx.window.Curriculum.courses.list())[0].lessons[0];
  assert.strictEqual(lesson.checkpoints[0].at, 0, 'the only position the player can show');
});

test('curriculum.commit: a question with no answer is not imported as a checkpoint', async () => {
  const ctx = await realm();
  const parsed = ctx.window.Curriculum.parse(
    `# 残缺\n\n## 残缺课\n- 步骤一\n- 步骤二\nQ: 只有问题\n`,
    'course.md',
  );
  ctx.window.Curriculum.commit(parsed, { mode: 'lessons' });

  const lesson = toPlain(ctx.window.Curriculum.courses.list())[0].lessons[0];
  assert.deepStrictEqual(lesson.checkpoints, [], 'a question the player cannot grade is dropped');
});

test('curriculum.parse: a JSON course keeps the checkpoints it brought with it', async () => {
  const ctx = await realm();
  const parsed = ctx.window.Curriculum.parse(
    JSON.stringify({
      title: 'JSON 课程',
      lessons: [
        {
          title: '第一课',
          steps: ['a', 'b', 'c'],
          checkpoints: [
            { at: 2, q: '自带问题', choices: ['对', '错'], answer: '对' },
            { at: 1, q: '缺答案的问题' },
            'not an object',
          ],
        },
      ],
    }),
    'course.json',
  );
  ctx.window.Curriculum.commit(parsed, { mode: 'lessons' });

  const lesson = toPlain(ctx.window.Curriculum.courses.list())[0].lessons[0];
  assert.strictEqual(lesson.checkpoints.length, 1, 'only the usable checkpoint survives');
  assert.strictEqual(lesson.checkpoints[0].q, '自带问题');
  assert.strictEqual(lesson.checkpoints[0].at, 2);
  assert.deepStrictEqual(lesson.checkpoints[0].choices, ['对', '错']);
});

test('curriculum.commit: an imported course leaves the decks alone', async () => {
  const ctx = await realm();
  const before = toPlain(ctx.window.Store.data.decks).length;
  const parsed = ctx.window.Curriculum.parse(COURSE, 'course.md');
  const report = toPlain(ctx.window.Curriculum.commit(parsed, { mode: 'lessons' }));

  assert.strictEqual(report.lessons, 2, 'the report counts the lessons');
  assert.strictEqual(report.cards, 0, 'no cards were created');
  assert.strictEqual(
    toPlain(ctx.window.Store.data.decks).length,
    before,
    'the decks are untouched',
  );
});
