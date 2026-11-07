'use strict';

/**
 * i18n-dict.js — read the real dictionary out of `renderer/js/core/i18n.js`.
 *
 * The file keeps `dict` inside its IIFE, so the source is instrumented in
 * memory (one line) to publish it. If the shape of the file ever changes,
 * the instrumentation stops matching and the caller fails loudly instead of
 * quietly reporting "0 keys in both".
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const I18N_FILE = path.join(ROOT, 'renderer', 'js', 'core', 'i18n.js');

function loadDict() {
  const src = fs.readFileSync(I18N_FILE, 'utf8');
  const NEEDLE = 'const dict = {';
  const at = src.indexOf(NEEDLE);
  if (at === -1) {
    throw new Error(
      `i18n.js no longer contains ${JSON.stringify(NEEDLE)} — the dictionary reader has to be reworked`,
    );
  }

  const instrumented =
    src.slice(0, at) + 'const dict = globalThis.__dict = {' + src.slice(at + NEEDLE.length);

  const sandbox = {
    console,
    document: { documentElement: { setAttribute: () => {}, lang: 'en' } },
  };
  vm.createContext(sandbox);
  sandbox.window = sandbox;
  vm.runInContext(instrumented, sandbox, { filename: 'i18n.js' });

  const dict = sandbox.__dict;
  if (!dict || !dict.en || !dict.zh) {
    throw new Error('i18n.js should publish an en and a zh dictionary');
  }
  return dict;
}

/** Every `store.*` message value, per language. */
function storeMessages(lang) {
  const dict = loadDict();
  const table = dict[lang] || dict.en;
  return Object.keys(table)
    .filter((k) => k.startsWith('store.'))
    .map((k) => ({ key: k, value: table[k] }))
    .filter((entry) => typeof entry.value === 'string' && entry.value.trim().length > 0);
}

module.exports = { loadDict, storeMessages, I18N_FILE };
