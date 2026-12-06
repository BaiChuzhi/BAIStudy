'use strict';

/**
 * e2e-journal-save.js — the home journal's promises about the disk.
 *
 * Two claims are checked here, both of which used to be wrong:
 *   1. "Saved" is only shown after the write came back ok — a refused write
 *      says so and can be retried without retyping.
 *   2. Text that has not reached the disk yet is written when the window
 *      closes, instead of being eaten by the debounce.
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { makeWaitFor } = require('./helpers/wait.js');

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'bai-journal-')));
require('./helpers/e2e-env.js');
require('../main.js');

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
    `if (!document.getElementById('onboarding').hidden) document.getElementById('onboard-skip').click(); App.setLanguage('zh')`,
  );

  const step = (name) => console.log('  step: ' + name);
  const stateText = () => run(`document.querySelector('#note-state').textContent.trim()`);
  const failed = () => run(`document.querySelector('#note-state').classList.contains('is-failed')`);
  const type = (value) =>
    run(`(() => {
      const ta = document.querySelector('#journal');
      ta.value = ${JSON.stringify(value)};
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  const waitSaved = () =>
    waitFor(
      `document.querySelector('#note-state').textContent.trim() === '已保存'`,
      4000,
      '写盘成功',
    );

  step('1 输入与重绘');
  // 1. The text enters the save at once, so a re-render cannot lose it. The
  //    re-render also flushes what the debounce still owed the disk, so the
  //    hint on the fresh page starts empty rather than claiming anything.
  await type('第一段');
  assert.equal(await run(`Store.data.notes[Store.dayKey()]`), '第一段', '输入即刻进入存档');
  await run(`App.render()`);
  assert.equal(await run(`document.querySelector('#journal').value`), '第一段', '重绘后文字仍在');

  step('2 成功写盘');
  // 2. A successful write is what turns the hint into "saved".
  await type('第二段');
  assert.ok(await waitSaved(), '写盘成功后才显示已保存');

  step('3 失败与重试');
  // 3. A refused write says so, and a click retries without retyping.
  await run(`window.__realSave = Store.save; Store.save = async () => false; null`);
  await type('第三段');
  assert.ok(
    await waitFor(
      `document.querySelector('#note-state').classList.contains('is-failed')`,
      4000,
      '失败态',
    ),
    '写盘失败必须进入失败态',
  );
  assert.equal(await stateText(), '未保存，点击重试', '失败文案');
  await run(`Store.save = window.__realSave; document.querySelector('#note-state').click();`);
  assert.ok(await waitSaved(), '点击重试后写盘成功');
  assert.equal(await failed(), false, '成功后清除失败态');

  step('4 关窗落盘');
  // 4. Closing the window writes what the debounce has not written yet.
  await run(
    `window.__flushed = 0; Store.flushSync = () => { window.__flushed += 1; return true; }; null`,
  );
  await type('第四段');
  await run(`window.dispatchEvent(new Event('beforeunload'))`);
  assert.equal(await run(`window.__flushed`), 1, '关窗时把未落盘的文字写下去');

  step('5 已落盘不重复');
  // 5. Text that is already on disk is not written again on close.
  await run(`Store.save = async () => true; null`);
  await type('第五段');
  assert.ok(await waitSaved(), '第五段落盘');
  await run(`window.dispatchEvent(new Event('beforeunload'))`);
  assert.equal(await run(`window.__flushed`), 1, '已落盘的内容不再重复写');

  step('6 离页落盘');
  // 6. Leaving the page flushes once, and the listeners do not pile up.
  await run(`window.__flushed = 0;`);
  await type('第六段');
  await run(`App.go('hub'); App.go('home');`);
  assert.equal(await run(`window.__flushed`), 1, '离开首页时落盘一次');

  assert.deepEqual(errors, []);
  console.log('通过：写盘成功才显示已保存，失败可重试，关窗与离页都会把未落盘的文字写下去');
}

app
  .whenReady()
  .then(verify)
  .then(() => app.exit(0))
  .catch((err) => {
    console.error(err);
    app.exit(1);
  });
