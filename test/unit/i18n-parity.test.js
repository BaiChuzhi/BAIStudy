'use strict';

/**
 * i18n-parity.test.js — the two dictionaries must stay in step.
 *
 * The renderer ships an English and a Chinese dictionary side by side. A
 * key that exists in one and not the other is invisible in review and
 * shows up in the app as a raw key string. While the backend adds the
 * `store.*` keys and the frontend adds the banner keys, the two tables are
 * edited in parallel — this test is what catches a half-finished edit.
 *
 * The dictionaries are read out of the real file in a VM realm, so the
 * count is the count of the real keys, not of a regex over the source.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..', '..');
const I18N_FILE = path.join(ROOT, 'renderer', 'js', 'core', 'i18n.js');

/**
 * Load the dictionary out of the real i18n.js.
 *
 * The file keeps `dict` inside its IIFE, so the source is instrumented in
 * memory (one line) to publish it. If the shape of the file ever changes,
 * the instrumentation stops matching and this test fails loudly instead of
 * quietly reporting "0 keys in both".
 */
function loadDict() {
  const src = fs.readFileSync(I18N_FILE, 'utf8');
  const NEEDLE = 'const dict = {';
  const at = src.indexOf(NEEDLE);
  assert.notStrictEqual(
    at,
    -1,
    `i18n.js no longer contains ${JSON.stringify(NEEDLE)} — the parity check has to be reworked`,
  );

  const instrumented =
    src.slice(0, at) + 'const dict = globalThis.__dict = {' + src.slice(at + NEEDLE.length);

  const sandbox = {
    console,
    document: {
      documentElement: { setAttribute: () => {}, lang: 'en' },
    },
  };
  vm.createContext(sandbox);
  // The module publishes itself on `window`, exactly like in the browser.
  sandbox.window = sandbox;
  vm.runInContext(instrumented, sandbox, { filename: 'i18n.js' });

  const dict = sandbox.__dict;
  assert.ok(dict && dict.en && dict.zh, 'i18n.js should publish an en and a zh dictionary');
  return dict;
}

test('i18n: the English and Chinese dictionaries have the same keys', () => {
  const dict = loadDict();
  const en = Object.keys(dict.en);
  const zh = Object.keys(dict.zh);

  const onlyEn = en.filter((k) => !Object.prototype.hasOwnProperty.call(dict.zh, k));
  const onlyZh = zh.filter((k) => !Object.prototype.hasOwnProperty.call(dict.en, k));

  assert.deepStrictEqual(
    onlyEn,
    [],
    `these keys exist in English but not in Chinese: ${onlyEn.join(', ')}`,
  );
  assert.deepStrictEqual(
    onlyZh,
    [],
    `these keys exist in Chinese but not in English: ${onlyZh.join(', ')}`,
  );
  assert.strictEqual(
    en.length,
    zh.length,
    'the two dictionaries must hold the same number of keys',
  );
});

test('i18n: no dictionary entry is empty', () => {
  const dict = loadDict();

  for (const [lang, table] of Object.entries(dict)) {
    for (const [key, value] of Object.entries(table)) {
      assert.ok(
        typeof value === 'string' && value.trim().length > 0,
        `i18n.${lang}.${key} must be a non-empty string`,
      );
    }
  }
});

test('i18n: the storage keys the backend owns are present in both languages', () => {
  const dict = loadDict();
  const storageKeys = Object.keys(dict.en).filter((k) => k.startsWith('store.'));

  assert.ok(
    storageKeys.length > 0,
    'the store domain should have its own message keys (store.*) — none were found',
  );
  for (const key of storageKeys) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(dict.zh, key),
      `the storage key ${key} is missing from the Chinese dictionary`,
    );
  }
});

test('i18n: the key counts are reported', () => {
  const dict = loadDict();
  const en = Object.keys(dict.en).length;
  const zh = Object.keys(dict.zh).length;

  // Printed so a regression run leaves the counts in the log — the review
  // checklist asks for the number of keys on each side.
  console.log(`  i18n keys: en=${en} zh=${zh}`);
  assert.strictEqual(en, zh, 'the two dictionaries must hold the same number of keys');
});
