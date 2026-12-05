'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadDomain, toPlain } = require('./helpers/load-domain.js');

async function sprint(at) {
  const ctx = loadDomain(['srs.js', 'store.js', 'programs.js'], { now: new Date(at).getTime() });
  const { Store, Programs } = ctx.window;
  await Store.load();
  return { Store, camp: Programs.bootcamp, move: (time) => ctx.setNow(new Date(time).getTime()) };
}

test('训练营跨年补回未打开页面的日期：取较大值、跳过未来、重复同步不写盘', async (t) => {
  const { Store, camp, move } = await sprint('2026-12-29T12:00:00');
  Store.logFocus(90, '', true);
  move('2026-12-30T23:58:00');
  camp.start({ days: 4, targetMin: 20 });
  Store.logFocus(12, '', true);
  move('2026-12-31T23:59:59');
  Store.logFocus(24, '', true);
  move('2027-01-01T00:00:00');
  camp.get().checkins = { '2026-12-30': 22, '2026-12-31': 3 };
  Store.logFocus(7, '', true);
  Store.data.daily['2027-01-02'] = { focusMin: 88 };
  const ledger = toPlain(Store.data.daily);
  const save = t.mock.method(Store, 'save', () => {});

  assert.equal(camp.syncToday(), 7);
  const expected = { '2026-12-30': 22, '2026-12-31': 24, '2027-01-01': 7 };
  assert.deepEqual(toPlain(camp.get().checkins), expected);
  assert.deepEqual(toPlain(camp.plan().days.map((d) => d.minutes)), [22, 24, 7, 0]);
  assert.equal(camp.plan().doneDays, 2);
  assert.equal(camp.streak(), 2);
  assert.equal(save.mock.callCount(), 1);
  assert.equal(camp.syncToday(), 7);
  assert.deepEqual(toPlain(camp.get().checkins), expected);
  assert.deepEqual(toPlain(Store.data.daily), ledger);
  assert.equal(save.mock.callCount(), 1);
});

test('训练营仅在本地首日到末日记账；结营后首访仍补末日，不计次日专注', async (t) => {
  const { Store, camp, move } = await sprint('2026-01-30T00:00:00');
  camp.start({ days: 3, targetMin: 20 });
  Store.data.daily = {
    '2026-01-29': { focusMin: 81 },
    '2026-01-30': { focusMin: 19 },
    '2026-01-31': { reviewed: 50 },
    '2026-02-01': { focusMin: 36 },
    '2026-02-02': { focusMin: 92 },
  };
  const save = t.mock.method(Store, 'save', () => {});
  move('2026-01-29T23:59:59.999');
  assert.equal(camp.plan().today, null);
  camp.syncToday();
  assert.deepEqual(toPlain(camp.get().checkins), {});
  assert.equal(save.mock.callCount(), 0);
  move('2026-01-30T00:00:00');
  assert.equal(camp.plan().today.index, 0);
  assert.deepEqual(toPlain(camp.get().checkins), { '2026-01-30': 19 });
  // 中间两天不打开训练营，结营报告是下次读取。
  move('2026-02-02T00:00:00');
  const report = camp.plan();
  assert.equal(report.finished, true);
  assert.equal(report.today, null);
  assert.equal(report.doneDays, 1);
  assert.deepEqual(toPlain(report.days.map((d) => d.minutes)), [19, 0, 36]);
  camp.checkIn(92);
  camp.syncToday();
  assert.deepEqual(toPlain(camp.get().checkins), { '2026-01-30': 19, '2026-02-01': 36 });
  assert.equal(save.mock.callCount(), 2);
});

test('夏令时回拨的 25 小时日不造成重复日期或漏掉训练营末日', async (t) => {
  const prior = process.env.TZ;
  process.env.TZ = 'America/New_York';
  t.after(() => {
    if (prior === undefined) delete process.env.TZ;
    else process.env.TZ = prior;
  });
  const { Store, camp, move } = await sprint('2026-10-31T12:00:00');
  camp.start({ days: 3, targetMin: 10 });
  move('2026-11-02T23:59:59');
  Store.logFocus(18, '', true);
  assert.equal(camp.plan().today.index, 2);
  assert.equal(camp.plan().finished, false);
  move('2026-11-03T00:00:00');
  camp.syncToday();
  const days = camp.plan().days;
  assert.deepEqual(toPlain(days.map((d) => d.key)), ['2026-10-31', '2026-11-01', '2026-11-02']);
  assert.equal(days[2].date - days[1].date, 25 * 3600000);
  assert.equal(days[2].minutes, 18);
});
