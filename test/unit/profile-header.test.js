'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadDomain } = require('./helpers/load-domain.js');

test('profile 页头：累计打卡 7 天只计入勋章，通一关只增加一关', async () => {
  const { window } = loadDomain(
    [
      '../core/kernel.js',
      '../core/i18n.js',
      '../core/ui.js',
      'store.js',
      'medals.js',
      '../content/code-quiz.js',
      '../content/signal-levels.js',
      '../modules/profile/index.js',
    ],
    { now: Date.UTC(2026, 0, 1) },
  );
  await window.Store.load();
  window.Store.data.streak.total = 7;

  function assertHeader(stages) {
    const host = { querySelector: () => null, addEventListener() {} };
    window.Luma.get('profile').mount(host);
    const header = host.innerHTML
      .split('</header>')[0]
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ');
    assert.ok(header.includes(` ${stages} ${window.t('profile.stat.stages')} `), header);
    assert.ok(header.includes(` 1/6 ${window.t('profile.stat.medals')} `), header);
  }

  assertHeader('0/32');
  window.Store.data.battle.stars['w1-1'] = 3;
  assertHeader('1/32');
});
