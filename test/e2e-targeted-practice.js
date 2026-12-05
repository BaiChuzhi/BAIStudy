'use strict';

// node test/run-suite.js --only targeted-practice
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const { app, BrowserWindow } = require('electron');
const { makeWaitFor } = require('./helpers/wait.js');

const legacyPair = {
  id: 'legacy',
  key: 'accept|except',
  a: 'accept',
  b: 'except',
  hits: 4,
  at: 12345,
};
const legacyRun = { slug: 'dictation-rush', score: 20, correct: 2, wrong: 0, at: '2025-01-02' };
const card = (id, front, back) => ({
  id,
  front,
  back,
  reps: 2,
  lapses: 1,
  interval: 3,
  dueAt: 123,
});
const decks = [
  {
    id: 'manual',
    title: '手选组',
    cards: [card('a', 'stationary', '静止的'), card('b', 'quiet', '安静的')],
  },
  {
    id: 'other',
    title: '另一组',
    cards: [card('c', 'stationery', '文具'), card('d', 'quite', '十分')],
  },
  {
    id: 'ambiguous',
    title: '旧导入',
    cards: [
      card('dup', 'first', '甲'),
      card('dup', 'last', '乙'),
      card('blank', '  ', '空词'),
      card('same-front', ' ＳＴＡＴＩＯＮＡＲＹ ', '另一义项'),
      card('same-back', 'still', ' 静止的 '),
    ],
  },
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-targeted-practice-'));
app.setPath('userData', dir);
fs.writeFileSync(
  path.join(dir, 'luma-data.json'),
  JSON.stringify({
    version: 4,
    profile: { onboarded: true },
    settings: { lang: 'zh' },
    decks,
    curriculum: { confusions: [legacyPair] },
    games: { log: [legacyRun] },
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
  const act = (code) => run(`(() => { ${code} })()`);
  const waitFor = makeWaitFor(run, wait);
  const click = (sel) => run(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const go = (id, params = {}) => run(`App.go(${JSON.stringify(id)}, ${JSON.stringify(params)})`);
  const expect = async (name, expr, expected = true) => {
    assert.deepEqual(await run(expr), expected, name);
    console.log('PASS', name);
  };
  const snapshot = () =>
    run(`({ decks: Store.data.decks, daily: Store.data.daily,
    log: LumaGames.log('dictation-rush'), book: Curriculum.confusions.list() })`);
  const word = `Luma.get('dictation').debugWord()`;
  const blocked = `document.querySelector('#dict-submit')?.disabled === true && !document.querySelector('.dict-feedback')`;
  const failed = `document.querySelector('#dict-replay')?.textContent.trim() === t('dict.retry')`;
  const attempt = (text) =>
    run(`(() => {
    const input = document.querySelector('#dict-input'), submit = document.querySelector('#dict-submit');
    input.value = ${JSON.stringify(text)};
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    submit.click();
  })()`);
  const choose = async (id, front) => {
    await click(`[data-meaning="${id}"]`);
    await click(`[data-word="${front}"]`);
  };
  const board = `[...document.querySelectorAll('.con-side')].map(b => b.dataset.meaning)`;
  const reviewed = `(Store.data.daily[Store.dayKey()]?.reviewed || 0)`;
  assert.ok(await waitFor(`!!document.querySelector('#view .hero')`, 12000, '等待临时存档加载'));
  await go('hub');
  await expect(
    '同一张专项卡提供两个可直接点击的练习，目录保留两个旧 ID',
    `
    document.querySelectorAll('#hub-grid > [data-practice-group]').length === 1 &&
    ['dictation', 'contrast'].every(id => Catalog.byId(id).module === id && Luma.get(id) &&
      document.querySelector('#hub-grid [data-practice-group] button[data-entry="' + id + '"]')) &&
    !document.querySelector('#hub-grid > [data-entry="dictation"], #hub-grid > [data-entry="contrast"]')`,
  );
  for (const term of [
    '专项练习',
    '听写与跟读',
    '对比辨析',
    'Dictation & Shadowing',
    'Contrast Drill',
    '易混',
  ]) {
    await act(`window.previousHit = document.querySelector('#hub-grid').firstElementChild;
      document.querySelector('#hub-search').value = ${JSON.stringify(term)};
      document.querySelector('#hub-search').dispatchEvent(new Event('input'))`);
    assert.ok(
      await waitFor(
        `document.querySelector('#hub-grid').firstElementChild !== previousHit &&
      document.querySelectorAll('#hub-grid > *').length === 1 && !!document.querySelector('[data-practice-group]')`,
        3000,
        term,
      ),
    );
  }
  await click('#hub-cats [data-cat="method"]');
  await click('#hub-status [data-status="available"]');
  await expect(
    '旧辨析分类和可用筛选仍能找到专项入口',
    `!!document.querySelector('[data-practice-group]')`,
  );
  await click('#hub-status [data-status="planned"]');
  await expect('规划中不显示已上线的专项练习', `!document.querySelector('[data-practice-group]')`);
  await click('#hub-status [data-status="all"]');
  await click('#hub-cats [data-cat="all"]');
  await click('[data-entry="contrast"]');
  await expect(
    '从合并卡直达辨析，旧易混本可见',
    `!!document.querySelector('#con-start') && document.querySelector('.con-book__row').textContent.includes('except')`,
  );
  await click('#con-deck [data-deck="manual"]');
  await go('hub');
  await click('[data-entry="dictation"]');
  await expect('从同一张卡直达普通听写设置', `!!document.querySelector('#dict-start')`);
  await click('#dict-deck [data-deck="manual"]');

  const before = await snapshot();
  assert.deepEqual(before.book, [legacyPair]);
  assert.deepEqual(before.log, [legacyRun]);
  await act(
    `Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined })`,
  );
  await go('dictation', { cardIds: ['c'] });
  await expect(
    '无语音时不经过设置，显示重试和无分跳过，禁止批改',
    `${word} === 'stationery' && ${blocked} && ${failed} && !!document.querySelector('#dict-skip')`,
  );
  await attempt('错误拼写');
  await click('#dict-skip');
  await expect(
    '全跳过无正确率、无错词',
    `document.querySelector('.dict-done').textContent.includes(t('dict.noScore')) && !document.querySelector('.dict-missed')`,
  );
  assert.deepEqual(await snapshot(), before, '无语音提交与跳过不得改卡、复习量、战绩或易混本');

  // 仅替换系统语音边界；不替换路由、计时、批改、SRS 或存档。cancel 故意投递迟到的回调。
  await act(`window.voice = { calls: [], cancelled: [], pending: null, throws: false,
    speak(u) { this.calls.push(u); this.pending = u; if (this.throws) throw Error('无语音设备'); },
    cancel() { const old = this.pending; this.pending = null; if (old) { this.cancelled.push(old); old.onend(); old.onerror(); } },
    last() { return this.calls.at(-1); }
  }; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: voice });`);
  await go('dictation', { cardIds: ['b'] });
  await act(`voice.last().onstart(); voice.last().onend()`);
  await expect(
    '已正常播完的词也可主动无分跳过',
    `!document.querySelector('#dict-submit').disabled`,
  );
  await click('#dict-skip');
  assert.deepEqual(await snapshot(), before, '已播完后跳过也不得写 SRS 或成绩');

  await go('dictation', { cardIds: ['c', 'deleted', 'dup', 'blank', 'c', 'b'] });
  await expect(
    '跨组按传入顺序练有效词，不重复也不补题',
    `${word} === 'stationery' && document.querySelector('.dict-hud .pill').textContent === '1 / 2' && voice.last().text === 'stationery'`,
  );
  await act(`voice.last().onend()`);
  await attempt('错误拼写');
  await expect('未报告开始就结束的语音不能批改，仍可重试', `${blocked} && ${failed}`);
  assert.deepEqual(await snapshot(), before, '未开始就结束不能写入任何学习数据');
  await click('#dict-replay');
  await act(`voice.last().onstart()`);
  await attempt('错误拼写');
  await act(
    `voice.last().onerror(); voice.last().onend(); App.setLanguage('en'); App.setLanguage('zh')`,
  );
  await expect('开始播放不算成功；异步报错与迟到 end 仍锁住提交', `${blocked} && ${failed}`);
  await attempt('错误拼写');
  await act(`voice.throws = true`);
  await click('#dict-replay');
  await expect('引擎同步抛错同样可重试', `${blocked} && ${failed}`);
  await act(`voice.throws = false`);
  for (const started of [false, true]) {
    await click('#dict-replay');
    if (started) await run(`voice.last().onstart()`);
    assert.ok(
      await waitFor(failed, started ? 17000 : 8500, started ? '播出后无结束回调' : '没有开始回调'),
    );
    await act(`voice.last().onend()`);
    await attempt('错误拼写');
    await expect(
      '超时取消当前朗读，迟到事件不解锁',
      `${blocked} && voice.cancelled.includes(voice.last())`,
    );
  }
  assert.deepEqual(await snapshot(), before, '所有失败及超时都未改动学习数据');
  await click('#dict-replay');
  await act(`voice.calls.at(-2).onend(); voice.last().onstart()`);
  await expect('新重试不能借用上一次的完成事件', blocked);
  await act(`voice.last().onend(); voice.last().onend(); voice.last().onerror()`);
  await attempt('stationery');
  await act(`App.render()`);
  await expect(
    '恢复后回车和点击同时触发仍只计一次',
    `!!document.querySelector('.dict-feedback.is-ok') && ${reviewed} === 1 && Store.deck('other').cards[0].reps === 3`,
  );
  await click('#dict-replay');
  await act(`window.gradedReplay = voice.last()`);
  await click('#dict-next');
  await act(`gradedReplay.onerror(); gradedReplay.onend()`);
  await expect(
    '下一题不会收到上一题重播的完成通知',
    `${word} === 'quiet' && ${blocked} && voice.cancelled.includes(gradedReplay)`,
  );
  await click('#dict-skip');
  await expect(
    '混合结算只按真正作答的一个词计分',
    `document.querySelector('.dict-done').textContent.includes(t('dict.doneSub', {acc:100})) &&
    document.querySelector('.dict-done').textContent.includes(t('dict.skipped', {n:1})) && ${reviewed} === 1 && voice.cancelled.includes(voice.last()) &&
    LumaGames.log('dictation-rush')[0].score === 10 && LumaGames.log('dictation-rush')[0].wrong === 0`,
  );
  const scored = await snapshot();
  assert.deepEqual(scored.decks[0].cards, before.decks[0].cards);
  assert.equal(scored.log.length, before.log.length + 1);
  await click('#dict-again');
  await expect('专项再练仍是指定队列', `${word} === 'stationery'`);
  await act(`window.previousWord = voice.last()`);
  await go('dictation', { cardIds: ['a'] });
  await act(`previousWord.onend()`);
  await expect(
    '同路由更换目标也取消旧语音',
    `${word} === 'stationary' && voice.cancelled.includes(previousWord) && ${blocked}`,
  );
  await click('#dict-quit');
  await expect(
    '提前结束取消朗读',
    `!!document.querySelector('.dict-done') && voice.cancelled.includes(voice.last())`,
  );
  await go('dictation', { cardIds: ['deleted'] });
  await expect(
    '失效目标不偷偷使用普通词池',
    `!!document.querySelector('#dict-setup') && !document.querySelector('#dict-input')`,
  );
  await click('#dict-setup');
  await click('#dict-start');
  await expect(
    '普通听写仍按先前手选卡组抽词',
    `['stationary','quiet'].includes(${word}) && document.querySelector('.dict-hud .pill').textContent === '1 / 2'`,
  );
  await act(`window.leaving = voice.last()`);

  await go('contrast', {
    pairs: [
      ['deleted', 'b'],
      ['dup', 'b'],
      ['blank', 'b'],
      ['a', 'a'],
      ['a', 'same-front'],
      ['a', 'same-back'],
      ['a', 'c'],
      ['c', 'a'],
      ['d', 'b'],
    ],
  });
  await act(`leaving.onend(); leaving.onerror()`);
  await expect('离页取消语音；辨析直接出现第一个真实错对', board, ['a', 'c']);
  await expect(
    '不拼凑失效词对、不使用普通轮数',
    `voice.cancelled.includes(leaving) && document.querySelector('.con-hud .pill').textContent === '1 / 2'`,
  );
  assert.deepEqual(await snapshot(), scored);
  await choose('a', 'stationery');
  await act(`App.setLanguage('en'); App.setLanguage('zh')`);
  await expect(
    '重绘不重开词对，也不会给只配了一边的题计分',
    `document.querySelector('[data-meaning="a"] .con-side__slot').textContent === 'stationery' && ${reviewed} === 1`,
  );
  await choose('c', 'stationary');
  await expect(
    '串错只调度这对真实卡，旧数据仍在',
    `!!document.querySelector('.con-verdict.is-wrong') && ${reviewed} === 3 &&
    Store.deck('manual').cards[0].lapses === 2 && Store.deck('other').cards[0].lapses === 2 &&
    Store.deck('manual').cards[1].reps === 2 && Store.deck('other').cards[1].reps === 2`,
  );
  await click('#con-next');
  await expect('第二对仍保留传入的两张卡', board, ['d', 'b']);
  await choose('d', 'quite');
  await choose('b', 'quiet');
  await click('#con-next');
  await expect(
    '两对结算，易混本继续沿用原格式',
    `!!document.querySelector('.con-done') && ${reviewed} === 5 && Curriculum.confusions.list().length === 3`,
  );
  await click('#con-again');
  await expect('专项辨析再练不会随机配对', board, ['a', 'c']);
  await go('contrast', { pairs: [['deleted', 'a']] });
  await expect(
    '只剩失效词对时显示空状态',
    `!!document.querySelector('.empty-state') && !document.querySelector('.con-board')`,
  );
  await click('#con-book');
  await click('#con-start');
  assert.deepEqual((await run(board)).sort(), ['a', 'b'], '普通辨析仍按原手选卡组出题');
  assert.ok(
    await waitFor(
      `luma.store.load().then(r => r.data?.curriculum?.confusions?.length === 3)`,
      4500,
      '等待旧格式存档写盘',
    ),
  );
  const disk = JSON.parse(fs.readFileSync(path.join(dir, 'luma-data.json'), 'utf8'));
  assert.deepEqual(
    disk.curriculum.confusions.find((p) => p.id === 'legacy'),
    legacyPair,
  );
  assert.deepEqual(disk.games.log.at(-1), legacyRun);
  assert.deepEqual(errors, []);
  console.log('PASS 普通入口、旧战绩和旧易混记录均保留');
}

app
  .whenReady()
  .then(verify)
  .then(() => app.exit(0))
  .catch((err) => {
    console.error(err);
    app.exit(1);
  });
