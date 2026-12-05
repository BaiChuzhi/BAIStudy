'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { app, BrowserWindow } = require('electron');
const { makeWaitFor } = require('./helpers/wait.js');

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'bai-home-study-')));
require('./helpers/e2e-env.js');
require('../main.js');

const future = Date.UTC(2100, 0, 1);
const card = (id, front, due = false, extra = {}) => ({
  id,
  front,
  back: '释义 ' + front,
  dueAt: due ? 1 : future,
  reps: 0,
  ...extra,
});
const deck = (id, cards) => ({ id, title: id, cards });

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

  const click = (selector) => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const text = (selector) =>
    run(`document.querySelector(${JSON.stringify(selector)}).textContent.trim()`);
  const load = (decks, seen = {}) =>
    run(`Store.data.decks = ${JSON.stringify(decks)};
    Programs.micro.slice().seen = ${JSON.stringify(seen)}; App.go('home')`);
  const home = () => run(`App.go('home')`);
  const review = '.hero [data-act="continue"]';
  const learn = '.hero [data-act="new-words"]';
  const grade = async () => {
    await click('#flashcard');
    await click('[data-grade="good"]');
  };

  await load([
    deck('a', [
      card('shared', 'left', true),
      card('old', 'old', true),
      card('changed', 'changed', true),
      card('late', 'late'),
    ]),
    deck('b', [
      card('shared', 'right', true),
      card('beta', 'beta', true),
      card('future', 'future'),
    ]),
    deck('gone', [card('gone1', 'gone1', true), card('gone2', 'gone2', true)]),
  ]);
  assert.equal(await text(review), '复习 7 张到期卡片');
  assert.equal(await text('.next-card[data-act="continue"] .next-card__title'), '7 张卡片到期');
  assert.equal(await text('.stat:nth-child(2) .stat__value'), '7张卡片');
  // 首页画好后删除一组，延后旧卡，加入新到期卡；不能从首页没承诺的卡里补足七张。
  await run(`Store.data.decks.pop(); Store.deck('a').cards[2].dueAt = ${future};
    Store.deck('a').cards[3].dueAt = 1; Store.deck('b').cards.push(${JSON.stringify(card('extra', 'extra', true))})`);
  await click('.next-card[data-act="continue"]');
  assert.equal(await text('.page-head .sub'), '本轮共 4 张卡片');
  for (const [i, front] of ['left', 'old', 'right', 'beta'].entries()) {
    if (i === 1) await run(`App.setLanguage('en')`);
    assert.equal(await text('.review__count'), `${i + 1} / 4`);
    assert.equal(await text('.flashcard__word'), front);
    await grade();
  }
  await run(`App.setLanguage('zh')`);
  assert.equal(await text('#review-body p'), '本轮已复习 4 张卡片。');
  assert.equal(await run(`!!document.querySelector('#review-body [data-act="again"]')`), false);
  assert.equal(await run('Store.today().reviewed'), 4);
  assert.deepEqual(await run(`Store.data.decks.map(d => d.cards.map(c => c.reps))`), [
    [1, 1, 0, 0],
    [1, 1, 0, 0],
  ]);
  console.log('通过：跨组到期快照、重号归属、语言重绘与实际结算');

  await home();
  await run(`Store.deck('a').cards[3].dueAt = ${future}; Store.deck('a').cards[0].dueAt = 1;`);
  await click('[data-review="a"]');
  assert.equal(await text('#view .empty-state strong'), '所选卡片中已没有需要复习的到期卡片。');
  assert.equal(await run(`!!document.querySelector('#flashcard')`), false);
  await home();
  await run(`Store.deck('a').cards[1].dueAt = 1; App.render()`);
  await click('[data-review="a"]');
  assert.equal(await text('.review__count'), '1 / 2');
  await grade();
  await click('[data-act="exit"]');
  assert.equal(await run('Store.today().reviewed'), 5);
  console.log('通过：单组入口不串组，过期快照不回退，提前退出只计已评卡');

  await load(
    [
      deck('a', [
        card('seen', 'seen'),
        card('dup', 'ambiguous A'),
        card('empty-back', 'invalid', false, { back: ' ' }),
        card('blank', ' '),
        card(' ', 'no ID'),
        card('one', 'alpha', false, { reps: 8, interval: 9 }),
      ]),
      deck('b', [
        card('two', 'beta'),
        card('dup', 'ambiguous B'),
        card('epoch', 'already learned'),
        card('three', 'gamma'),
        card('four', 'delta'),
        card('five', 'epsilon'),
        card('six', 'spare'),
      ]),
    ],
    { seen: 123, epoch: 0 },
  );
  assert.equal(await text(learn), '学 5 个新词');
  assert.equal(await run(`document.querySelector('${review}').disabled`), true);
  // 记录实际路由的同时仍转发给真正的 micro，分别验证参数与接收端开始的词。
  const request = await run(`(() => {
    const go = App.go; let args;
    App.go = function (...a) { args = a; return go.apply(this, a); };
    try { document.querySelector('${learn}').click(); return args; } finally { App.go = go; }
  })()`);
  assert.deepEqual(request, [
    'micro',
    { newCardIds: ['one', 'two', 'three', 'four', 'five'], deckId: 'all' },
  ]);
  for (const [i, word] of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'].entries()) {
    if (i) await click('#mcb-next');
    assert.equal(await text('.mcb--run[data-step="learn"] .mcb-word'), word);
  }
  await home();
  await run(`Programs.micro.markSeen(['two','three','four','five']); App.render()`);
  assert.equal(await text(learn), '学 2 个新词');
  await run(
    `Programs.micro.markSeen(['one']); Store.deck('a').cards.push(${JSON.stringify(card('later', 'not promised'))})`,
  );
  await click(learn);
  assert.equal(await text('.mcb-word'), 'spare');
  assert.equal(await text('.mcb-foot span'), '第 1 / 1 个词');
  console.log('通过：新词上限与实际余量、精确直达、失效不补词');

  await load([deck('only', [card('only', 'only', true)])], { only: 1 });
  assert.equal(await text(review), '复习 1 张到期卡片');
  assert.equal(await text(learn), '暂无可学新词');
  assert.equal(await run(`document.querySelector('${learn}').disabled`), true);
  await click(review);
  assert.equal(await text('.flashcard__word'), 'only');
  await grade();
  await home();
  assert.equal(await text(review), '当前没有到期卡片');
  await click(learn);
  await click(review);
  assert.equal(await run(`!!document.querySelector('.hero')`), true);
  await click('.next-card[data-module="study"]');
  assert.equal(
    await run(`!!document.querySelector('.deck-grid') && !document.querySelector('#flashcard')`),
    true,
  );
  assert.equal(await text('[data-review="only"]'), '练习整组卡片');
  await click('[data-review="only"]');
  assert.equal(await text('.page-head .sub'), '本轮共 1 张卡片');
  assert.equal(await text('.flashcard__word'), 'only');
  await load([]);
  assert.equal(await text(review), '当前没有到期卡片');
  assert.equal(await text(learn), '暂无可学新词');
  assert.deepEqual(
    await run(`['${review}', '${learn}'].map(s => document.querySelector(s).disabled)`),
    [true, true],
  );
  assert.deepEqual(errors, []);
  console.log('通过：零到期、零新词及空库不假报，只有明确选择整组练习才开练');
}

app
  .whenReady()
  .then(verify)
  .then(() => app.exit(0))
  .catch((err) => {
    console.error(err);
    app.exit(1);
  });
