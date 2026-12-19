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
const oldGroup = { at: 1700000000000 };
const shortDeck = {
  id: 'changing-deck',
  title: '听学变动回归',
  cards: [
    { id: 'alder', front: 'alder', back: '桤木' },
    { id: 'birch', front: 'birch', back: '桦木' },
  ],
};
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
// v3 迁移会装入实际内置词书。第一组只存首次日期，无逐卡 ID；第二组缺失日期。
fs.writeFileSync(
  file,
  JSON.stringify({
    version: 3,
    profile: { onboarded: true },
    settings: { lang: 'en' },
    decks: [shortDeck],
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
    waitFor(`!!document.querySelector('#view .hero')`, 30000, '等待真实 Store 完成启动');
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
  const reloadMedia = async () => {
    const loaded = once(wc, 'did-finish-load');
    wc.reload();
    await loaded;
    assert.ok(await ready());
    await installVoice();
    await run(`App.go('media')`);
  };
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
    '只有旧日期的组显示历史和 0/25，不打勾；坏记录不显示历史',
    `
    document.querySelectorAll('.media-group.is-done').length === 0 &&
    document.querySelector('.media-group.is-next').dataset.group === '0' &&
    document.querySelector('[data-group="0"]').textContent.includes('0/25') &&
    document.querySelector('[data-group="0"]').textContent.includes(t('media.historyOnly', { date: new Date(${oldGroup.at}).toLocaleDateString(I18N.locales()) })) &&
    !document.querySelector('[data-group="1"] small') &&
    !Programs.media.state.progress[${key}]`,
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
  await reloadMedia();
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
    `document.querySelector('[data-group="1"].is-partial .media-group__status').textContent.includes('2/25') &&
     document.querySelector('.media-group.is-next').dataset.group === '0'`,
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
    '真正完成的第二组打勾，下一组仍指向没有逐卡证据的第一组',
    `!!document.querySelector('[data-group="1"].is-done') && document.querySelector('.media-group.is-next').dataset.group === '0'`,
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
  const totals = await run(
    `(({ done, cards }) => ({ done, cards }))(Programs.media.deckTotals(${key}))`,
  );
  assert.deepEqual(totals, { done: 1, cards: 25 });
  assert.deepEqual(await run(`Programs.media.groups(${key})[1]`), firstFinish);
  assert.ok(
    await waitFor(
      `luma.store.load().then(({ data }) => data?.programs?.media?.groups?.[${key}]?.[1]?.at === ${firstFinish.at})`,
      6000,
      '等待首次完组记录写盘',
    ),
  );
  const shortKey = JSON.stringify(shortDeck.id);
  await click('#media-map');
  await click(`[data-deck="${shortDeck.id}"]`);
  await click('[data-group="0"]');
  await playCards(shortDeck.cards);
  await check(
    '两张短组自然播完，完成页为 2/2',
    `document.querySelector('.media-done__sub').textContent.trim() === t('media.heard', { n: 2, total: 2 }) && !!document.querySelector('.media-done__all')`,
  );
  const firstShort = await run(`Programs.media.groups(${shortKey})[0]`);
  assert.ok(firstShort.at > 0 && firstShort.cards === 2);
  await run(`App.go('home')`);
  const report = await run(
    `Curriculum.commit({ cards: [{ front: 'media-e2e appended cedar', back: '追加的雪松' }] }, { deckId: ${shortKey} })`,
  );
  assert.equal(report.cards, 1, '通过产品导入逻辑追加一张卡');
  const added = await run(`Store.deck(${shortKey}).cards[2]`);
  assert.ok(added.id);
  assert.ok(
    await waitFor(
      `luma.store.load().then(({ data }) => data?.decks.find(d => d.id === ${shortKey})?.cards[2]?.id === ${JSON.stringify(added.id)} && data?.programs.media.groups[${shortKey}][0].at === ${firstShort.at})`,
      6000,
      '等待新增卡和原完组记录一起写盘',
    ),
  );
  await reloadMedia();
  const historyText = `t('media.firstFinish', { date: new Date(${firstShort.at}).toLocaleDateString(I18N.locales()) })`;
  await check(
    '追加后重载：续听为 2/3，定位到新增词，不误进重听',
    `document.querySelector('.media-resume').textContent.includes(t('media.heard', { n: 2, total: 3 })) &&
     document.querySelector('.media-resume').textContent.includes(${historyText}) &&
     document.querySelector('#media-resume-word').textContent.includes(${JSON.stringify(added.front)}) &&
     document.querySelector('#media-start').textContent.trim() === t('media.resumeLast')`,
  );
  await click('#media-change-group');
  assert.ok(await waitFor(`!!document.querySelector('.media-group')`, 4000, '等待地图展开'));
  await check(
    '追加后地图为部分完成 2/3，仍是下一组，卡组进度为 67%',
    `!!document.querySelector('[data-group="0"].is-partial.is-next') && !document.querySelector('.media-group.is-done') &&
     document.querySelector('[data-group="0"]').textContent.includes('2/3') &&
     document.querySelector('.media-choices__groups .media-focus__title p').textContent.includes(t('media.deckCards', { done: 2, all: 3 })) &&
     document.querySelector('.media-progress > span').style.width === '67%'`,
  );
  await click('#media-start');
  await check(
    '播放器保留原两张已听标记，从新增卡续听',
    `document.querySelector('.media-line.is-now').dataset.cardId === ${JSON.stringify(added.id)} &&
     document.querySelectorAll('.media-line.is-done').length === 2 &&
     document.querySelector('#media-heard').textContent === t('media.heard', { n: 2, total: 3 })`,
  );
  await endFaces(added.front);
  await click('#media-finish');
  await check(
    '仅播正面仍保存为 2/3，不显示整组完成',
    `!!document.querySelector('#media-continue') && !document.querySelector('.media-done__all') &&
     document.querySelector('.media-done__sub').textContent.trim() === t('media.heard', { n: 2, total: 3 })`,
  );
  await click('#media-continue');
  await playCards([added]);
  await check(
    '补听反面后为 3/3，卡组和完成提示均为 100%',
    `document.querySelector('.media-done__sub').textContent.trim() === t('media.heard', { n: 3, total: 3 }) &&
     document.querySelector('.media-done__deck-head b').textContent === t('media.deckSummary', { done: 1, total: 1, pct: 100 }) &&
     !!document.querySelector('.media-done__all') && !document.querySelector('#media-continue')`,
  );
  await click('#media-map');
  await check(
    '地图恢复 3/3、无待听组；历史仍显示首次日期',
    `document.querySelector('[data-group="0"].is-done').textContent.includes('3/3') && !document.querySelector('.media-group.is-next') &&
     document.querySelector('[data-group="0"]').textContent.includes(${historyText}) &&
     document.querySelector('#media-start').textContent.trim() === t('media.replayGroup', { n: 1 })`,
  );
  assert.ok(
    await waitFor(
      `luma.store.load().then(({ data }) => data?.programs?.media?.progress?.[${shortKey}]?.[0]?.heard.includes(${JSON.stringify(added.id)}))`,
      6000,
      '等待第三张自然播完后写盘',
    ),
  );
  const disk = JSON.parse(fs.readFileSync(file, 'utf8')).programs;
  assert.deepEqual(disk.media.groups[shortDeck.id][0], firstShort, '补听不改首次日期或当时卡数');
  assert.deepEqual(disk.media.progress[shortDeck.id][0].heard, [
    ...shortDeck.cards.map((c) => c.id),
    added.id,
  ]);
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
