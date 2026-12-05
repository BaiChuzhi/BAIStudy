'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { makeWaitFor } = require('./helpers/wait.js');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-micro-targets-'));
app.setPath('userData', dir);
fs.writeFileSync(
  path.join(dir, 'luma-data.json'),
  JSON.stringify({
    version: 3,
    profile: { name: '微学习验收', onboarded: true },
    settings: { lang: 'zh', modules: { micro: { length: 3 } } },
    decks: [],
  }),
);
require('./helpers/e2e-env.js');
require('../main.js');

async function verify() {
  const wc = BrowserWindow.getAllWindows()[0].webContents;
  const errors = [];
  wc.on('console-message', (_e, level, message) => {
    if (level >= 3) errors.push(message);
  });
  wc.on('render-process-gone', (_e, details) => errors.push(details.reason));
  const run = (code) => wc.executeJavaScript(code);
  const waitFor = makeWaitFor(run, (ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  assert.ok(await waitFor(`!!document.querySelector('#view .hero')`, 12000, '等待隔离存档启动'));

  const card = (id, front, back) => ({ id, front, back });
  const library = (...groups) =>
    run(
      `Store.data.decks = ${JSON.stringify(groups.map((cards, i) => ({ id: 'deck-' + i, title: '词库 ' + i, cards })))}; void 0`,
    );
  const start = (ids) =>
    run(`App.go('micro', { newCardIds: ${JSON.stringify(ids)}, deckId: 'all' })`);
  const click = (sel) => run(`document.querySelector(${JSON.stringify(sel)}).click()`);
  const text = (sel) => run(`document.querySelector(${JSON.stringify(sel)}).textContent.trim()`);
  const exists = (sel) => run(`!!document.querySelector(${JSON.stringify(sel)})`);
  const options = () =>
    run(`[...document.querySelectorAll('.mcb-option__w')].map(el => el.textContent)`);
  const next = () => click('#mcb-next');
  const remember = async (meanings) => {
    for (const back of meanings) {
      assert.equal(await text('.mcb-meaning'), back, '记忆阶段应保留指定卡片和顺序');
      await next();
    }
  };
  const choose = async (back, selected, right) => {
    assert.equal(await text('.mcb-prompt'), back);
    const labels = await options();
    const forms = labels.map((s) => s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' '));
    assert.ok(labels.length >= 2 && labels.length <= 4);
    assert.equal(new Set(forms).size, labels.length, `按钮词形不能重复：${labels}`);
    const index = labels.indexOf(selected);
    assert.notEqual(index, -1, `选项中应有 ${selected}：${labels}`);
    await click(`[data-choice="${index}"]`);
    assert.equal(
      await text(`.mcb-option.is-${right ? 'right' : 'wrong'} .mcb-option__w`),
      selected,
    );
    await next();
  };
  const spell = async (back, attempt, right) => {
    assert.equal(await text('.mcb-prompt'), back);
    await run(
      `document.querySelector('#mcb-answer').value = ${JSON.stringify(attempt)}; document.querySelector('#mcb-form').requestSubmit()`,
    );
    assert.ok(await exists(`#mcb-feedback.is-${right ? 'right' : 'wrong'}`));
    await next();
  };
  // 观察真实点击发出的参数；需要联调时，还原样调用真实路由并核对接收页。
  const request = (sel, follow = true) =>
    run(`(() => {
    const go = App.go;
    let args;
    try {
      App.go = (...a) => { args = structuredClone(a); if (${follow}) go.apply(App, a); };
      document.querySelector(${JSON.stringify(sel)}).click();
      return args;
    } finally { App.go = go; }
  })()`);

  const six = Array.from({ length: 6 }, (_, i) => card('s' + i, 'word' + i, '义' + i));
  six[5].reps = 4; // 共享 SRS 的旧进度不等于微学习的已学记录。
  await library(
    [
      ...six.slice(0, 3),
      card('collision', 'one', '一'),
      card('seen', 'old', '旧'),
      card('blank', ' ', '空'),
    ],
    [
      ...six.slice(3),
      card('collision', 'two', '二'),
      card('no-back', 'bad', ' '),
      card('spare', 'spare', '备用'),
    ],
  );
  await run(`Programs.micro.markSeen(['seen']); Programs.micro.seen().seen = 0`);
  for (const invalid of [[], ['deleted', 'seen', 'collision', 'blank', 'no-back'], 's5']) {
    await start(invalid);
    assert.ok(await exists('#micro-go'));
    assert.ok(!(await exists('.mcb--run')));
    assert.equal(await text('#toasts .toast:last-child'), await run(`t('micro.noTargets')`));
  }
  await start([
    's5',
    'collision',
    's4',
    's5',
    'deleted',
    'seen',
    's3',
    'no-back',
    's2',
    's1',
    'blank',
    's0',
  ]);
  assert.equal(await run(`document.querySelectorAll('.mcb-dot').length`), 6);
  await remember(['义5', '义4', '义3', '义2', '义1', '义0']);
  await click('#mcb-quit');
  await run('App.render()');
  assert.ok(await exists('#micro-go'));
  assert.deepEqual(await run('Object.keys(Programs.micro.seen())'), ['seen']);
  assert.equal(await run('Programs.micro.runs().length'), 0);
  console.log('PASS 精确 ID 原序开练，过期、重号和空卡不补位，不受时长截断，中退不消耗卡片');

  await library(
    [
      card('bank-river', 'bank', '河岸'),
      card('reed-other', 'reed', '银行'),
      card('tone-other', ' ＴＯＮＥ ', '色调'),
      card('spare-loan', 'loan', '贷款'),
    ],
    [
      card('bank-money', 'bank', '银行'),
      card('tone-sound', 'tone', '声调'),
      card('reed-plant', 'reed', '芦苇'),
    ],
  );
  await start(['bank-money', 'tone-sound', 'bank-river', 'reed-plant']);
  await remember(['银行', '声调', '河岸', '芦苇']);
  const before = await options();
  await run(`App.setLanguage('en'); App.setLanguage('zh')`);
  assert.deepEqual(await options(), before, '重绘不能重开本轮或改变选项');
  assert.ok(!before.includes('reed'), '另一张 reed 也匹配本题释义，不能拿这个词形判错');
  await choose('银行', 'loan', false);
  // 题面以外还有一张同形 reed；用户点的是本轮的 reed-plant，而非词库中的首个 reed。
  await choose('声调', 'reed', false);
  await choose('河岸', 'bank', true);
  await choose('芦苇', 'reed', true);
  await spell('银行', 'other', false);
  await spell('声调', 'other', false);
  await spell('河岸', 'bank', true);
  await spell('芦苇', 'reed', true);
  assert.equal((await text('#micro-dictation')).replace(/\s+/g, ''), '听写这2个词');
  assert.deepEqual(await request('#micro-dictation', false), [
    'dictation',
    { cardIds: ['bank-money', 'tone-sound'] },
  ]);
  assert.deepEqual(
    await run(
      `Quiz.poolFrom(Store.data.decks).filter(c => c.reps).map(c => [c.id, c.lapses || 0]).sort()`,
    ),
    [
      ['bank-money', 1],
      ['bank-river', 0],
      ['reed-plant', 0],
      ['tone-sound', 1],
    ],
  );
  assert.deepEqual(await request('#micro-contrast'), [
    'contrast',
    {
      pairs: [
        ['bank-money', 'spare-loan'],
        ['tone-sound', 'reed-plant'],
      ],
    },
  ]);
  assert.deepEqual(
    await run(`[...document.querySelectorAll('.con-side')].map(b => b.dataset.meaning)`),
    ['bank-money', 'spare-loan'],
  );
  await click('[data-meaning="bank-money"]');
  await click('[data-word="bank"]');
  await click('[data-meaning="spare-loan"]');
  await click('[data-word="loan"]');
  await click('#con-next');
  assert.deepEqual(
    await run(`[...document.querySelectorAll('.con-side')].map(b => b.dataset.meaning)`),
    ['tone-sound', 'reed-plant'],
  );
  console.log('PASS 混合错题只传本轮拼错 ID 与实际所选卡对，辨析依次打开正确的跨库卡片');

  await library([card('row-line', 'row', '一行')], [card('row-boat', 'ＲＯＷ', '划船')]);
  await start(['row-line', 'row-boat']);
  await remember(['一行', '划船']);
  assert.ok(await exists('#mcb-answer'));
  assert.ok(!(await exists('[data-choice]')));
  await spell('一行', 'row', true);
  await spell('划船', 'wrong', false);
  assert.equal(await text('.mcb--done .page-head .chip'), '50%');
  assert.equal(await run(`document.querySelectorAll('.mcb-wordrow .pill').length`), 2);
  assert.ok(!(await exists('#micro-contrast')));
  assert.deepEqual(await request('#micro-dictation'), ['dictation', { cardIds: ['row-boat'] }]);
  assert.ok(await exists('.dict[data-phase="run"]'));
  assert.equal(await run(`Luma.get('dictation').debugWord()`), 'ＲＯＷ');
  console.log('PASS 全部同形直接拼写，跳过的选词不计分；听写只打开拼错的那张同形卡');

  await library([
    card('bank-a', 'bank', '岸'),
    card('bank-b', 'bank', '银行'),
    card('shore-c', 'shore', '岸'),
  ]);
  await start(['bank-a', 'bank-b', 'shore-c']);
  await remember(['岸', '银行', '岸']);
  assert.equal(await run(`document.querySelectorAll('.mcb-dot').length`), 1);
  await choose('银行', 'shore', false);
  await spell('岸', 'bank', true);
  await spell('银行', 'bank', true);
  await spell('岸', 'shore', true);
  assert.equal(await text('.mcb--done .page-head .chip'), '75%');
  assert.ok(!(await exists('#micro-dictation')));
  assert.deepEqual(await request('#micro-contrast', false), [
    'contrast',
    { pairs: [['bank-b', 'shore-c']] },
  ]);
  console.log('PASS 混合题组只略过不可区分题，拼写全对时只推荐实际混淆的一对');

  await library([card('seen', 'old', '旧')], [card('home-new', 'oak', '橡树')]);
  await run(`App.go('home')`);
  await click('[data-act="new-words"]');
  await remember(['橡树']);
  await choose('橡树', 'oak', true);
  await spell('橡树', 'oak', true);
  assert.equal(await text('.mcb--done .page-head .chip'), '100%');
  assert.ok(!(await exists('#micro-contrast, #micro-dictation')));
  await run(`App.go('micro')`);
  assert.ok(await exists('#micro-go'));
  assert.deepEqual(errors, []);
  console.log('PASS 首页真实按钮直达本轮，新一轮全对时不推荐专项；普通入口仍为设置页');
}

app
  .whenReady()
  .then(verify)
  .then(() => app.exit(0))
  .catch((err) => {
    console.error(err);
    app.exit(1);
  });
