'use strict';

/**
 * e2e-lang-switch.js — a language switch must not throw the learner out.
 *
 * Both modules used to be re-mounted by `App.setLanguage`, which meant the
 * dictation question they had half typed disappeared and the listening
 * session was saved (and counted) a second time. They now redraw their own
 * text in place, so the state survives and nothing is spoken or counted twice.
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { makeWaitFor } = require('./helpers/wait.js');

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'bai-lang-switch-')));
require('./helpers/e2e-env.js');
require('../main.js');

const deck = {
  id: 'switch-deck',
  title: '语言切换回归',
  cards: [
    { id: 'a', front: 'alpha', back: '阿尔法' },
    { id: 'b', front: 'beta', back: '贝塔' },
    { id: 'c', front: 'gamma', back: '伽马' },
  ],
};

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

  // Only the system voice is replaced; everything else is the real module.
  await run(`(() => {
    let pending = null;
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true,
      value: class { constructor(text) { this.text = text; } } });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      speak(u) { pending = u; window.__speaks = (window.__speaks || 0) + 1; u.onstart(); },
      cancel() { const old = pending; pending = null; if (old && old.onend) old.onend(); },
    } });
    window.__endSay = () => { const u = pending; pending = null; if (u) u.onend(); };
  })()`);

  await run(`Store.data.decks = ${JSON.stringify([deck])}; App.setLanguage('zh');`);

  /* ------------------------------ dictation ------------------------------ */

  await run(`App.go('dictation', { cardIds: ['a', 'b', 'c'] })`);
  assert.ok(await waitFor(`!!document.querySelector('#dict-input')`, 6000, '听写开题'));
  await run(`window.__endSay()`);
  assert.ok(
    await waitFor(`!document.querySelector('#dict-submit').disabled`, 6000, '第一题可提交'),
    '朗读结束后才允许提交',
  );

  // Answer the first question correctly, then move on.
  await run(`(() => {
    const input = document.querySelector('#dict-input');
    input.value = 'alpha';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#dict-submit').click();
  })()`);
  assert.ok(await waitFor(`!!document.querySelector('#dict-next')`, 6000, '第一题已判'), '判分');
  await run(`document.querySelector('#dict-next').click()`);
  await run(`window.__endSay()`);
  assert.ok(
    await waitFor(`!document.querySelector('#dict-submit').disabled`, 6000, '第二题可提交'),
    '第二题就绪',
  );

  // Halfway through the second answer.
  await run(`(() => {
    const input = document.querySelector('#dict-input');
    input.value = 'be';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  const before = await run(`({
    word: Luma.get('dictation').debugWord(),
    speaks: window.__speaks,
    hud: [...document.querySelectorAll('.dict-hud .pill')].map((p) => p.textContent.trim()),
    value: document.querySelector('#dict-input').value,
  })`);
  assert.equal(before.word, 'beta', '切语言前在第二题');
  assert.equal(before.value, 'be', '切语言前已输入一半');

  await run(`App.setLanguage('en')`);

  const after = await run(`({
    word: Luma.get('dictation').debugWord(),
    speaks: window.__speaks,
    hud: [...document.querySelectorAll('.dict-hud .pill')].map((p) => p.textContent.trim()),
    value: document.querySelector('#dict-input').value,
    submitReady: !document.querySelector('#dict-submit').disabled,
    eyebrow: document.querySelector('.eyebrow').textContent.trim(),
    expectedEyebrow: t('dict.eyebrow'),
  })`);
  assert.equal(after.word, 'beta', '切语言后仍是第二题');
  assert.equal(after.value, 'be', '输入一半的文字仍在');
  assert.equal(after.speaks, before.speaks, '切语言不重新朗读');
  assert.equal(after.submitReady, true, '切语言后仍可提交');
  assert.equal(after.eyebrow, after.expectedEyebrow, '页面文字已换成新语言');
  assert.deepEqual(after.hud.slice(1), before.hud.slice(1), '分数与统计不因切语言而变化');

  // The half-typed answer is still the one that gets graded.
  await run(`document.querySelector('#dict-submit').click()`);
  assert.ok(
    await waitFor(`!!document.querySelector('.dict-feedback')`, 6000, '第二题判分'),
    '判分',
  );
  const typed = await run(`document.querySelector('.dict-diff').textContent`);
  assert.ok(typed.includes('be'), '判分用的仍是切语言前输入的内容');

  /* -------------------------------- media -------------------------------- */

  await run(`App.setLanguage('zh'); App.go('media')`);
  assert.ok(
    await waitFor(`!!document.querySelector('.media-group[data-group="0"]')`, 6000, '听学选组'),
  );
  await run(`document.querySelector('.media-group[data-group="0"]').click()`);
  assert.ok(await waitFor(`!!document.querySelector('.media--play')`, 6000, '进入播放'), '播放态');

  // Let one word finish, then pause on the next.
  await run(`window.__endSay(); window.__endSay();`);
  await run(`document.querySelector('#media-toggle').click()`);
  const mediaBefore = await run(`({
    now: document.querySelector('.media-line.is-now').dataset.cardId,
    progress: Programs.media.progress('switch-deck', 0),
    today: Programs.media.today(),
    toggle: document.querySelector('#media-toggle').textContent.trim(),
    expectedToggle: t('media.resume'),
  })`);
  assert.equal(mediaBefore.toggle, mediaBefore.expectedToggle, '切语言前处于暂停');

  await run(`App.setLanguage('en')`);

  const mediaAfter = await run(`({
    playing: !!document.querySelector('.media--play'),
    now: document.querySelector('.media-line.is-now')?.dataset.cardId,
    progress: Programs.media.progress('switch-deck', 0),
    today: Programs.media.today(),
    toggle: document.querySelector('#media-toggle').textContent.trim(),
    expectedToggle: t('media.resume'),
    eyebrow: document.querySelector('.eyebrow').textContent.trim(),
    expectedEyebrow: t('media.eyebrow'),
  })`);
  assert.equal(mediaAfter.playing, true, '切语言后仍在播放页，而不是被踢回选组');
  assert.equal(mediaAfter.now, mediaBefore.now, '当前词不变');
  assert.equal(mediaAfter.toggle, mediaAfter.expectedToggle, '暂停状态保留');
  assert.deepEqual(mediaAfter.progress, mediaBefore.progress, '已听进度不重复记录');
  assert.equal(mediaAfter.today, mediaBefore.today, '今日时长不重复累计');
  assert.equal(mediaAfter.eyebrow, mediaAfter.expectedEyebrow, '页面文字已换成新语言');

  // Resuming after the switch still works on the same word.
  await run(`document.querySelector('#media-toggle').click()`);
  assert.ok(await waitFor(`!!document.querySelector('.media--play')`, 6000, '恢复播放'), '可恢复');

  assert.deepEqual(errors, []);
  console.log('通过：切换语言只刷新文字，听写的题号、输入与分数以及听学的当前词、暂停与进度都保留');
}

app
  .whenReady()
  .then(verify)
  .then(() => app.exit(0))
  .catch((err) => {
    console.error(err);
    app.exit(1);
  });
