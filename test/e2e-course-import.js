'use strict';

/**
 * e2e-course-import.js — imported questions must be askable, in their own
 * lesson, and answering one must let the lesson go on.
 *
 * The import used to hand the first four questions to every lesson, with
 * neither a step to fire on nor choices to pick from, so an imported course
 * played as a text with no questions at all.
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { makeWaitFor } = require('./helpers/wait.js');

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'bai-course-import-')));
require('./helpers/e2e-env.js');
require('../main.js');

const MATERIAL = `# 导入回归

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

async function verify() {
  const wc = BrowserWindow.getAllWindows()[0].webContents;
  const errors = [];
  wc.on('console-message', (_e, level, message) => {
    if (level >= 3) errors.push(message);
  });
  const run = (js) => wc.executeJavaScript(js);
  const waitFor = makeWaitFor(run, (ms) => new Promise((resolve) => setTimeout(resolve, ms)));

  assert.ok(await waitFor(`!!document.querySelector('#view .hero')`, 12000, '等待隔离首页'));
  await run(
    `if (!document.getElementById('onboarding').hidden) document.getElementById('onboard-skip').click();`,
  );

  const report = await run(`(() => {
    const parsed = Curriculum.parse(${JSON.stringify(MATERIAL)}, 'course.md');
    return Curriculum.commit(parsed, { mode: 'lessons' });
  })()`);
  assert.equal(report.lessons, 2, '两节课都已导入');
  assert.equal(report.cards, 0, '课程导入不建卡片');

  await run(`App.go('lesson')`);
  assert.ok(
    await waitFor(`document.querySelectorAll('.lesson-item').length >= 2`, 8000, '大纲列出两节课'),
    '两节课都在大纲里',
  );

  const pickLesson = (title) =>
    run(`(() => {
      const b = [...document.querySelectorAll('.lesson-item')].find((x) => x.textContent.includes(${JSON.stringify(title)}));
      if (!b) throw new Error('找不到课时 ' + ${JSON.stringify(title)});
      b.click();
    })()`);
  const question = () =>
    run(`document.querySelector('.lesson-checkpoint__q')?.textContent.trim() || ''`);
  const choices = () =>
    run(`[...document.querySelectorAll('.lesson-choice')].map((b) => b.dataset.pick)`);

  /** Walk forward until a question appears; report every question that showed. */
  const walkToQuestion = async (limit = 6) => {
    const seen = [];
    for (let i = 0; i < limit; i += 1) {
      if (await run(`!!document.querySelector('.lesson-checkpoint')`)) {
        seen.push(await question());
        break;
      }
      await run(`document.getElementById('lesson-next').click()`);
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    return seen;
  };

  /* ------------------------------ 第一课 ------------------------------ */

  await pickLesson('第一课');
  const firstSeen = await walkToQuestion();
  assert.deepEqual(firstSeen, ['第一课的问题'], '第一课只出现自己的题');
  const firstChoices = await choices();
  assert.ok(firstChoices.includes('第一课的答案'), '正确答案在选项里');
  assert.ok(firstChoices.length >= 2, '有干扰项');

  await run(`document.querySelector('.lesson-choice[data-pick="第一课的答案"]').click()`);
  assert.equal(
    await run(`document.getElementById('lesson-cp-continue').disabled`),
    false,
    '作答后可继续',
  );
  await run(`document.getElementById('lesson-cp-continue').click()`);
  assert.equal(
    await run(`!!document.querySelector('.lesson-checkpoint')`),
    false,
    '继续后题目消失',
  );

  // Walk the rest of the lesson: the other lesson's question must not show up.
  const restSeen = await walkToQuestion(4);
  assert.deepEqual(restSeen, [], '第一课后面没有别的题');

  /* ------------------------------ 第二课 ------------------------------ */

  await pickLesson('第二课');
  const secondSeen = await walkToQuestion();
  assert.deepEqual(secondSeen, ['第二课的问题'], '第二课只出现自己的题');
  const secondChoices = await choices();
  assert.ok(secondChoices.includes('第二课的答案'), '第二课正确答案在选项里');

  await run(`document.querySelector('.lesson-choice[data-pick="第二课的答案"]').click()`);
  await run(`document.getElementById('lesson-cp-continue').click()`);
  assert.equal(
    await run(`!!document.querySelector('.lesson-checkpoint')`),
    false,
    '第二课作答后可继续',
  );

  // The questions survive a reload: they were written into the save.
  await run(`luma.store.save(Store.data)`);
  const onDisk = await run(`luma.store.load().then((r) => {
    const course = (r.data.curriculum.courses || [])[0];
    return course.lessons.map((l) => ({ title: l.title, q: l.checkpoints.map((c) => c.q) }));
  })`);
  assert.deepEqual(
    onDisk,
    [
      { title: '第一课', q: ['第一课的问题'] },
      { title: '第二课', q: ['第二课的问题'] },
    ],
    '导入的题目按课时落盘',
  );

  assert.deepEqual(errors, []);
  console.log('通过：导入的两节课各自只出现自己的题，作答后可继续，题目按课时落盘');
}

app
  .whenReady()
  .then(verify)
  .then(() => app.exit(0))
  .catch((err) => {
    console.error(err);
    app.exit(1);
  });
