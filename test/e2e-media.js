'use strict';

// node test/run-suite.js --only media
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { setTimeout: wait } = require('node:timers/promises');
const { app, BrowserWindow } = require('electron');
const { makeWaitFor } = require('./helpers/wait.js');

const deckId = 'deck-cet6';
const oldGroup = { at: 1700000000000, cards: 25 };
const day = '2025-01-15';
const plans = {
  blended: {
    day,
    deckId,
    createdAt: 12345,
    blocks: [{ id: 'old-review', kind: 'review', minutes: 8, done: true }],
  },
  bootcamp: {
    deckId,
    days: 14,
    targetMin: 20,
    startDay: day,
    startedAt: 12300,
    checkins: { [day]: 20 },
    closedAt: null,
  },
};
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-e2e-media-'));
app.setPath('userData', dir);
const file = path.join(dir, 'luma-data.json');
// v3 迁移会装入实际内置词书。旧版有完组时间和卡数，没有逐卡 ID；第二组是损坏的记录。
fs.writeFileSync(
  file,
  JSON.stringify({
    version: 3,
    profile: { onboarded: true },
    settings: { lang: 'en' },
    decks: [],
    programs: {
      ...plans,
      media: { lastDeck: 'deck-cet4', groups: { [deckId]: { 0: oldGroup, 1: { cards: 25 } } } },
    },
  }),
);
require('./helpers/e2e-env.js');
require('../main.js');

async function verify() {
  const wc = BrowserWindow.getAllWindows()[0].webContents;
  const errors = [];
  wc.on('console-message', (_e, level, msg) => {
    if (level >= 2) errors.push(msg);
  });
  wc.on('render-process-gone', (_e, details) => errors.push(details.reason));
  const run = (expr) => wc.executeJavaScript(expr);
  const waitFor = makeWaitFor(run, wait);
  const ready = () =>
    waitFor(`!!document.querySelector('#view .hero')`, 12000, '等待真实 Store 完成启动');
  const click = (sel) => run(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const check = async (name, expr) => {
    assert.equal(await run(expr), true, name);
    console.log('PASS', name);
  };

  // 只替换系统语音边界。cancel 还会投递旧 end，播放器必须丢弃它。
  const installVoice = () =>
    run(`(() => {
    let pending;
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true,
      value: class { constructor(text) { this.text = text; } } });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      speak(u) { pending = u; u.onstart(); },
      cancel() { const old = pending; pending = null; old?.onend(); },
    } });
    window.endMediaFace = (text) => {
      if (!pending || pending.text !== text) throw new Error('期望朗读 ' + text + '，实际为 ' + pending?.text);
      const u = pending; pending = null; u.onend();
    };
  })()`);
  const endFaces = (...texts) => run(`${JSON.stringify(texts)}.forEach(window.endMediaFace)`);
  const playCards = (list) => endFaces(...list.flatMap((c) => [c.front, c.back]));
  const key = JSON.stringify(deckId);
  assert.ok(await ready());
  const cards = await run(
    `Store.data.decks.find(d => d.id === ${key}).cards.slice(25, 50).map(({ id, front, back }) => ({ id, front, back }))`,
  );
  assert.equal(cards.length, 25);
  const progress = async (indices, cursor, done = false) => {
    const p = await run(`Programs.media.progress(${key}, 1)`);
    assert.deepEqual(p.heard.sort(), indices.map((i) => cards[i].id).sort(), '已听卡片 ID');
    assert.equal(p.cursor, cards[cursor].id, '保存的游标');
    assert.equal(await run(`Programs.media.groupDone(${key}, 1)`), done, '第二组完组标记');
  };
  const current = (i) =>
    check(
      '播放器定位到组内第 ' + (i + 1) + ' 词',
      `document.querySelector('.media-line.is-now').dataset.cardId === ${JSON.stringify(cards[i].id)}`,
    );

  await installVoice();
  await run(`App.go('media')`);
  await click(`[data-deck="${deckId}"]`);
  assert.deepEqual(await run(`Programs.media.progress(${key}, 0)`), { heard: [], cursor: '' });
  await check(
    '旧完组仍打勾，缺少时间的坏记录不占用下一组',
    `
    document.querySelectorAll('.media-group.is-done').length === 1 &&
    !!document.querySelector('[data-group="0"].is-done') &&
    document.querySelector('.media-group.is-next').dataset.group === '1'`,
  );
  await click('[data-group="1"]');
  await endFaces(cards[0].front); // 已展示释义，但还没有听完反面。
  await click('#media-next');
  await click('.media-line[data-i="24"]');
  await click('#media-finish');
  await progress([], 24);
  await check(
    '跳到末词后保存退出，不补记跳过的卡或分钟',
    `
    !!document.querySelector('.media--done #media-continue') && !document.querySelector('#media-next-group') &&
    document.querySelector('.media-done__sub').textContent.trim() === t('media.heard', { n: 0, total: 25 }) && Programs.media.today() === 0`,
  );

  await click('#media-continue');
  await current(24);
  await playCards([cards[24]]);
  await progress([24], 0);
  await check(
    '只自然听完末词仍是部分完成，可以回到首个漏词',
    `
    !!document.querySelector('#media-continue') && document.querySelector('.media-done__sub').textContent.trim() === t('media.heard', { n: 1, total: 25 })`,
  );
  await click('#media-continue');
  await playCards([cards[0]]);
  await click('#media-prev');
  await endFaces(cards[0].front);
  await click('#media-repeat');
  await playCards([cards[0]]);
  await progress([0, 24], 1);
  await check(
    '重听同一词后列表仍只有两个已听标记',
    `document.querySelectorAll('.media-line.is-done').length === 2`,
  );

  await click('.media-line[data-i="6"]');
  await endFaces(cards[6].front);
  await run(`App.go('home')`);
  await progress([0, 24], 6);
  // 等产品自己的防抖写盘；测试主动调用 Store.save 会掩盖漏存。
  assert.ok(
    await waitFor(
      `luma.store.load().then(({ data }) => data?.programs?.media?.progress?.[${key}]?.[1]?.cursor === ${JSON.stringify(cards[6].id)})`,
      6000,
      '等待离页游标写入临时存档',
    ),
  );
  const loaded = once(wc, 'did-finish-load');
  wc.reload();
  await loaded;
  assert.ok(await ready());
  await installVoice();
  await run(`App.go('media')`);
  await progress([0, 24], 6);
  await check(
    '重载后仍提供上次词与首个漏词两个入口',
    `
    document.querySelector('#media-resume-word').textContent.includes(${JSON.stringify(cards[6].front)}) &&
    !!document.querySelector('#media-first-unheard') && !document.querySelector('#media-picker').open`,
  );
  await click('#media-start');
  await current(6);
  await click('#media-finish');
  await click('#media-map');
  await check(
    '分组列表保留 2/25 的部分进度',
    `document.querySelector('[data-group="1"].is-partial.is-next .media-group__status').textContent.includes('2/25')`,
  );
  await click('#media-first-unheard');
  await current(1);
  await playCards(cards.slice(1, 23));
  await endFaces(cards[23].front);
  const indices = cards.map((_, i) => i);
  await progress(
    indices.filter((i) => i !== 23),
    23,
  );
  await endFaces(cards[23].back);
  await progress(indices, 0, true);
  await check(
    '最后一个漏词的反面自然结束才开放下一组',
    `!!document.querySelector('.media--done #media-next-group') && !document.querySelector('#media-continue')`,
  );
  const firstFinish = await run(`Programs.media.groups(${key})[1]`);
  assert.ok(firstFinish.at > 0 && firstFinish.cards === 25);
  await click('#media-map');
  await check(
    '真正完成后地图才打勾，下一组移至第三组',
    `!!document.querySelector('[data-group="1"].is-done') && document.querySelector('.media-group.is-next').dataset.group === '2'`,
  );

  await click('#media-start');
  await check(
    '已完成组重听时本轮从零开始',
    `document.querySelector('#media-heard').textContent === t('media.heardReplay', { n: 0, total: 25 })`,
  );
  await playCards(cards); // 连播整组，只送达 50 次真实播放器请求的正反面结束事件。
  await check(
    '连播整组自然结束，重听单独显示 25/25',
    `document.querySelector('.media--done .media-done__sub').textContent.trim() === t('media.heardReplay', { n: 25, total: 25 })`,
  );
  await progress(indices, 0, true);
  assert.deepEqual(await run(`Programs.media.deckTotals(${key}, 2)`), { done: 2, cards: 50 });
  assert.deepEqual(await run(`Programs.media.groups(${key})[1]`), firstFinish);
  assert.ok(
    await waitFor(
      `luma.store.load().then(({ data }) => data?.programs?.media?.groups?.[${key}]?.[1]?.at === ${firstFinish.at})`,
      6000,
      '等待首次完组记录写盘',
    ),
  );
  const disk = JSON.parse(fs.readFileSync(file, 'utf8')).programs;
  assert.deepEqual(disk.media.groups[deckId][0], oldGroup);
  assert.deepEqual(disk.media.groups[deckId][1], firstFinish);
  assert.deepEqual(disk.media.progress[deckId][1].heard.sort(), cards.map((c) => c.id).sort());
  assert.deepEqual({ blended: disk.blended, bootcamp: disk.bootcamp }, plans);
  assert.deepEqual(errors, []);
  console.log('PASS 旧组与旧学习计划均原样保留，重听不改变首次完组记录');
}

app
  .whenReady()
  .then(verify)
  .then(() => app.exit(0))
  .catch((err) => {
    console.error(err);
    app.exit(1);
  });
