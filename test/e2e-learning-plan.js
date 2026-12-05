'use strict';

// 在仓库根目录运行：npx electron test/e2e-learning-plan.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { app, BrowserWindow, ipcMain } = require('electron');
const { makeWaitFor } = require('./helpers/wait.js');

function day(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const today = day(0);
const yesterday = day(-1);
const legacy = {
  blended: {
    day: today,
    deckId: 'old-deck',
    createdAt: 12345,
    blocks: [
      { id: 'old-review', kind: 'review', minutes: 8, done: true },
      { id: 'old-focus', kind: 'focus', minutes: 25, done: false },
    ],
  },
  bootcamp: {
    deckId: 'old-deck',
    days: 14,
    targetMin: 20,
    startDay: yesterday,
    startedAt: 12300,
    checkins: { [yesterday]: 25, [today]: 6 },
    closedAt: null,
  },
};

// 先隔离 userData 再加载 main；从磁盘读取旧字段，而不是用新 UI 生成“旧”数据。
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-learning-plan-'));
app.setPath('userData', dir);
fs.writeFileSync(
  path.join(dir, 'luma-data.json'),
  JSON.stringify({
    version: 3,
    profile: { name: 'Plan test', onboarded: true },
    settings: {
      lang: 'en',
      focusMinutes: 47,
      modules: {
        micro: { length: 10 },
        blended: { rounds: 2, focus: 35 },
        bootcamp: { days: 30, target: 40 },
      },
    },
    decks: [
      {
        id: 'manual-deck',
        title: '手选卡组',
        cards: [{ id: 'c2', front: 'cloud', back: '云', dueAt: 1 }],
      },
      {
        id: 'old-deck',
        title: '旧卡组',
        cards: [{ id: 'c1', front: 'river', back: '河', dueAt: 1 }],
      },
    ],
    daily: { [today]: { focusMin: 6, sessions: 1, reviewed: 0, correct: 0, wrong: 0 } },
    programs: legacy,
  }),
);
require('./helpers/e2e-env.js');
require('../main.js');

async function verify() {
  const win = BrowserWindow.getAllWindows()[0];
  const wc = win.webContents;
  const errors = [];
  wc.on('console-message', (_e, level, msg) => {
    if (level >= 3) errors.push(msg);
  });
  wc.on('render-process-gone', (_e, details) => errors.push(details.reason));
  const run = (code) => wc.executeJavaScript(code);
  const waitFor = makeWaitFor(run, (ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const go = (id) => run(`App.go(${JSON.stringify(id)})`);
  const click = (sel) => run(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const check = async (name, expr) => {
    assert.equal(await run(expr), true, name);
    console.log('PASS', name);
  };
  const state = () =>
    run('({ blended: Store.data.programs.blended, bootcamp: Store.data.programs.bootcamp })');
  const current = (id) =>
    `document.querySelectorAll('.plan-head [aria-current="page"]').length === 1 && document.querySelector('.plan-head [aria-current="page"]').dataset.planView === '${id}'`;
  const onlyPlan = `document.querySelectorAll('#hub-grid [data-entry]').length === 1 && !!document.querySelector('#hub-grid [data-entry="blended"]')`;
  const search = (word) =>
    run(`(() => {
    const input = document.querySelector('#hub-search');
    input.value = ${JSON.stringify(word)};
    input.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  // 只替换本测试主进程的原生锁；页面、接收模块、预加载桥接和锁屏展示均走真实路径。
  const starts = [];
  ipcMain.removeHandler('focus:start');
  ipcMain.handle('focus:start', (_e, payload) => {
    starts.push(payload.minutes);
    return { ok: true, totalMs: payload.minutes * 60000 };
  });
  const startBlock = async (selector, minutes, task) => {
    const before = starts.length;
    await click(selector);
    assert.ok(await waitFor('FocusLock.active', 3000, '等待分段启动专注锁'));
    assert.deepEqual(starts.slice(before), [minutes]);
    assert.equal(await run(`document.getElementById('lock-task').textContent`), task);
    assert.equal(await run('Store.data.settings.focusMinutes'), 47);
    await run('FocusLock.hide()');
  };
  const routeRequest = (sel) =>
    run(`(() => {
    const go = App.go;
    let request;
    try {
      App.go = (...args) => { request = args; };
      document.querySelector(${JSON.stringify(sel)}).click();
      return request;
    } finally { App.go = go; }
  })()`);
  const ready = `!!document.querySelector('#view .hero')`;
  const bootInfo = `({ url: location.href, store: window.Store?.loadState, view: document.querySelector('#view')?.textContent.slice(0, 200) })`;
  assert.ok(await waitFor(ready, 12000, '等待旧存档完成启动', bootInfo), errors.join('\n'));
  await go('hub');
  await check(
    '两项能力可直达，中心只有一个计划按钮，侧栏没有第二入口',
    `['blended', 'bootcamp'].every(id => Luma.get(id).surface === 'hidden' && Catalog.byId(id).module === id) &&
    !!document.querySelector('#hub-grid button[data-entry="blended"]') &&
    !document.querySelector('#hub-grid [data-entry="bootcamp"], #nav [data-route="bootcamp"], #nav [data-route="blended"]') &&
    document.querySelectorAll('#hub-grid > .hub-card').length === Catalog.entries.filter(e => !e.hubParent).length`,
  );
  await click('#hub-cats [data-cat="model"]');
  await click('#hub-status [data-status="available"]');
  await search('bootcamp');
  assert.ok(await waitFor(onlyPlan, 3000, '旧英文名称只命中学习计划'));
  await click('#hub-grid [data-entry="blended"]');
  await check(
    '主入口默认今天，保留旧卡组、时段和勾选状态',
    `${current('blended')} && document.querySelector('#plan-title').textContent === 'Learning plan' &&
    !!document.querySelector('.blend-block.is-done [data-toggle="old-review"]') &&
    document.querySelector('.blend .sub').textContent.includes('旧卡组')`,
  );
  assert.deepEqual(await state(), legacy);
  assert.deepEqual(await routeRequest('[data-start="old-focus"]'), [
    'focus',
    { start: true, deckId: 'old-deck', minutes: 25 },
  ]);
  await startBlock('[data-start="old-focus"]', 25, '旧卡组');
  await click('#focus-stepper [data-step="5"]');
  await check(
    '临时调整计划专注只改本次分钟，不改全局默认',
    `document.querySelector('#focus-minutes').value === '30' && Store.data.settings.focusMinutes === 47`,
  );
  await go('blended');
  await click('[data-plan-view="bootcamp"]');
  await check(
    '长期目标显示原 14 天训练营，切换后键盘焦点仍在当前选项',
    `${current('bootcamp')} && document.activeElement.dataset.planView === 'bootcamp' &&
    document.querySelectorAll('.boot-day').length === 14 && !document.querySelector('.blend')`,
  );
  await run(`App.setLanguage('zh')`);
  await check(
    '切换语言仍在长期目标，两个视图都有中文名称',
    `${current('bootcamp')} && document.querySelector('#plan-title').textContent === '学习计划' &&
    [...document.querySelectorAll('[data-plan-view]')].map(b => b.textContent).join('/') === '今天/长期目标'`,
  );
  assert.deepEqual(await state(), legacy);
  assert.deepEqual(await routeRequest('#boot-focus'), [
    'focus',
    { start: true, minutes: 14, bootcamp: true },
  ]);
  await click('#boot-review');
  await check(
    '长期目标仍能复习所选卡组',
    `!!document.querySelector('#flashcard') && document.querySelector('#view h1').textContent === '旧卡组'`,
  );
  await go('bootcamp');
  await run(`Store.logFocus(14, '计划验收', true)`);
  await click('#boot-check');
  await click('#boot-check');
  await check(
    '重复打卡不双计，昨天的记录保留',
    `Programs.bootcamp.get().checkins[Store.dayKey()] === 20 && document.querySelectorAll('.boot-day.is-done').length === 2`,
  );

  await click('[data-plan-view="blended"]');
  await check(
    '从长期目标切回今天，仍选中原来已完成的时段',
    `${current('blended')} && !!document.querySelector('.is-done [data-toggle="old-review"]')`,
  );
  await go('micro');
  await click('#micro-deck [data-deck="manual-deck"]');
  await go('blended');
  await click('[data-toggle="old-review"]');
  assert.deepEqual(await routeRequest('[data-start="old-review"]'), [
    'micro',
    { deckId: 'old-deck', minutes: 8 },
  ]);
  await click('[data-start="old-review"]');
  await check(
    '微学习预选计划卡组和非预设的 8 分钟',
    `document.querySelector('#micro-deck .is-active').dataset.deck === 'old-deck' &&
     document.querySelector('#micro-len .is-active').dataset.min === '8'`,
  );
  await click('#micro-go');
  await check(
    '实际抽词和计时来自这一段，不使用手选卡组或 Studio 默认时长',
    `document.querySelector('.mcb-word').textContent === 'river' &&
     document.querySelectorAll('.mcb-dot').length === 1 && document.querySelector('#micro-time').textContent.endsWith('08:00')`,
  );
  await click('#mcb-next');
  await check(
    '计划卡组只有一个词，直接进入拼写而不出单选项题',
    `!!document.querySelector('#mcb-answer') && !document.querySelector('[data-choice]')`,
  );
  await run(
    `document.querySelector('#mcb-answer').value = 'river'; document.querySelector('#mcb-form').requestSubmit()`,
  );
  await click('#mcb-next');
  await check(
    '复习记录保留该段卡组和分钟，不改写全局设置',
    `Programs.micro.runs()[0].deckId === 'old-deck' && Programs.micro.runs()[0].minutes === 8 && Prefs.mod('micro', 'length') === 10`,
  );
  await go('blended');
  await go('micro');
  await check(
    '普通微学习入口保留手选卡组和默认时长，不残留计划选项',
    `document.querySelector('#micro-deck .is-active').dataset.deck === 'manual-deck' &&
     document.querySelector('#micro-len .is-active').dataset.min === '10' && document.querySelectorAll('#micro-len button').length === 3`,
  );
  await click('#micro-len [data-min="3"]');
  await click('#micro-go');
  await check(
    '普通入口仍能手选 3 分钟并使用自己的词池',
    `document.querySelector('.mcb-word').textContent === 'cloud' && document.querySelector('#micro-time').textContent.endsWith('03:00')`,
  );
  await go('blended');
  await click('[data-toggle="old-review"]');
  await click('[data-toggle="old-focus"]');
  await check(
    '旧时段完成后仍能切换',
    `${current('blended')} && !!document.querySelector('.blend-complete')`,
  );
  const completed = await state();
  assert.ok(completed.blended.blocks.every((b) => b.done));
  assert.deepEqual(completed.bootcamp, {
    ...legacy.bootcamp,
    checkins: { [yesterday]: 25, [today]: 20 },
  });
  assert.equal(await run('Store.save(true)'), true);
  const loaded = once(wc, 'did-finish-load');
  wc.reload();
  await loaded;
  assert.ok(await waitFor(ready, 12000, '等待重载后的存档'));
  assert.deepEqual(await state(), completed);

  await go('hub');
  await search('训练营');
  assert.ok(await waitFor(onlyPlan, 3000, '旧中文名称只命中学习计划'));
  await click('#hub-status [data-status="planned"]');
  await check('规划中筛选不会暴露第二入口', `!!document.querySelector('#hub-grid .empty-state')`);
  await run(`Store.data.programs.blended.day = ${JSON.stringify(yesterday)}`);
  await go('blended');
  await check(
    '昨天的日程按原规则过期，不清空旧数据或训练营',
    `!!document.querySelector('#blend-build') && Store.data.programs.blended.blocks[0].id === 'old-review'`,
  );
  await click('#blend-deck [data-deck="old-deck"]');
  await click('#blend-build');
  await check(
    '重新生成使用旧偏好的轮数和专注时长',
    `Programs.blended.get().blocks.map(b => b.kind).join() === 'review,focus,review,focus' && Programs.blended.get().blocks[1].minutes === 35`,
  );
  assert.deepEqual((await state()).bootcamp, completed.bootcamp);
  // 同一日程的第二轮指定另一卡组和长度，防止入口总取计划默认值或第一段。
  await run(`const blocks = Programs.blended.get().blocks;
    Object.assign(blocks[2], {deckId: 'manual-deck', minutes: 11});
    Object.assign(blocks[3], {deckId: 'manual-deck', minutes: 32})`);
  await go('blended');
  const rebuilt = (await state()).blended;
  await click(`[data-start="${rebuilt.blocks[2].id}"]`);
  await check(
    '第二轮复习使用自己的卡组与 11 分钟',
    `document.querySelector('#micro-deck .is-active').dataset.deck === 'manual-deck' &&
     document.querySelector('#micro-len .is-active').dataset.min === '11'`,
  );
  await go('blended');
  await startBlock(`[data-start="${rebuilt.blocks[3].id}"]`, 32, '手选卡组');
  await go('blended');
  await click('[data-plan-view="bootcamp"]');
  await click('#boot-abandon');
  await click('#modal-root [data-act="cancel"]');
  assert.deepEqual((await state()).bootcamp, completed.bootcamp);
  await click('#boot-abandon');
  await click('#modal-root [data-act="ok"]');
  await check(
    '放弃只清除长期目标，设置页仍取原训练营偏好',
    `Programs.bootcamp.get() === null && document.querySelector('#boot-days .is-active').dataset.days === '30' &&
    document.querySelector('#boot-target').value === '40'`,
  );
  await click('#boot-start');
  await check(
    '可按原逻辑开启新训练营',
    `${current('bootcamp')} && document.querySelectorAll('.boot-day').length === 30`,
  );
  assert.deepEqual((await state()).blended, rebuilt);
  const start = day(-30);
  await run(`Object.assign(Store.data.programs.bootcamp, {startDay: '${start}', checkins: {'${start}': 44}});
    Object.assign(Store.data.daily, {
      '${day(-31)}': {focusMin: 91}, '${start}': {focusMin: 13},
      '${day(-2)}': {focusMin: 12}, '${yesterday}': {focusMin: 50}
    })`);
  await go('bootcamp');
  await check(
    '结营报告按营内每日较大值计算总分钟、最佳日、日均和达标天数',
    `${current('bootcamp')} && [...document.querySelectorAll('.boot-report .stat__value')].map(el => parseInt(el.textContent)).join() === '106,50,4' &&
     document.querySelector('.boot .sub').textContent === t('boot.finishedSub', {done: 2, total: 30})`,
  );
  await go('bootcamp');
  const settled = { [start]: 44, [day(-2)]: 12, [yesterday]: 50 };
  assert.deepEqual((await state()).bootcamp.checkins, settled);
  assert.ok(
    await waitFor(
      `luma.store.load().then(res => res.data?.programs?.bootcamp?.checkins?.['${yesterday}'] === 50)`,
      3000,
      '等待结营回填自动保存',
    ),
  );
  assert.deepEqual(
    await run('luma.store.load().then(res => res.data.programs.bootcamp.checkins)'),
    settled,
  );
  await click('[data-plan-view="blended"]');
  assert.deepEqual((await state()).blended, rebuilt);

  await run(`Store.data.decks = Store.data.decks.filter(d => d.id !== 'old-deck')`);
  await click(`[data-start="${rebuilt.blocks[0].id}"]`);
  await check(
    '计划卡组已删除时显示可用的全部卡组，保留该段时长，等待用户确认',
    `document.querySelector('#micro-deck .is-active').dataset.deck === 'all' &&
     document.querySelector('#micro-len .is-active').dataset.min === '${rebuilt.blocks[0].minutes}' && !document.querySelector('#micro-go').disabled`,
  );
  await go('blended');
  await startBlock(`[data-start="${rebuilt.blocks[1].id}"]`, 35, '');
  await go('focus');
  await check(
    '普通专注保留全局分钟和手动选择',
    `document.querySelector('#focus-minutes').value === '47' && document.querySelector('#focus-task').value === ''`,
  );
  await click('#durations [data-min="15"]');
  await check('普通专注手选仍更新默认时长', `Store.data.settings.focusMinutes === 15`);
  assert.deepEqual(errors, []);
}

app
  .whenReady()
  .then(verify)
  .then(() => {
    console.log('学习计划专属验收通过');
    app.exit(0);
  })
  .catch((err) => {
    console.error(err);
    app.exit(1);
  });
