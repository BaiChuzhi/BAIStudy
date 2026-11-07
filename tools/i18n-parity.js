'use strict';

/**
 * i18n-parity.js — the interface dictionary must stay in step.
 *
 * The renderer has two languages in one flat dictionary (renderer/js/core/i18n.js).
 * A key that exists in EN but not in ZH silently falls back to English, which
 * is how a Chinese interface ends up with English sentences in it. This script
 * compares the two key sets and fails when they drift apart.
 *
 * It reads the dictionary literal straight out of the source and evaluates it,
 * so it checks the file that ships — not a copy of it.
 *
 * Run:  node tools/i18n-parity.js
 * Exit: 0 = the two languages carry the same keys, 1 = they do not.
 */

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'renderer', 'js', 'core', 'i18n.js');

/**
 * Pull the `const dict = { … }` literal out of the source and evaluate it.
 * The dictionary is plain data, so evaluating it is safe and gives the real
 * key sets instead of a regex approximation.
 */
function readDict(file) {
  const src = fs.readFileSync(file, 'utf8');
  const marker = 'const dict = ';
  const begin = src.indexOf(marker);
  if (begin < 0) throw new Error('no dictionary literal found in ' + file);
  const from = begin + marker.length;
  const end = src.indexOf('\n  };', from);
  if (end < 0) throw new Error('cannot find the end of the dictionary literal');
  const literal = src.slice(from, end + 4);   // includes the closing brace
  // eslint-disable-next-line no-eval
  return eval('(' + literal + ')');
}

function main() {
  const dict = readDict(FILE);
  const languages = Object.keys(dict);
  if (languages.length < 2) {
    console.error('i18n-parity: expected at least two languages, found ' + languages.join(', '));
    process.exit(1);
  }

  const [base, ...others] = languages;
  const baseKeys = Object.keys(dict[base]);
  const baseSet = new Set(baseKeys);

  let failed = false;
  console.log(`i18n-parity: ${languages.length} languages — ${base} carries ${baseKeys.length} keys`);
  for (const lang of others) {
    const keys = Object.keys(dict[lang]);
    const set = new Set(keys);
    const missing = baseKeys.filter((k) => !set.has(k));
    const extra = keys.filter((k) => !baseSet.has(k));
    const dupes = keys.filter((k, i) => keys.indexOf(k) !== i);
    console.log(`i18n-parity: ${lang} carries ${keys.length} keys`);
    if (missing.length) {
      failed = true;
      console.error(`  MISSING in ${lang} (${missing.length}): ${missing.join(', ')}`);
    }
    if (extra.length) {
      failed = true;
      console.error(`  NOT IN ${base} (${extra.length}): ${extra.join(', ')}`);
    }
    if (dupes.length) {
      failed = true;
      console.error(`  DUPLICATE in ${lang} (${dupes.length}): ${[...new Set(dupes)].join(', ')}`);
    }
  }

  if (failed) {
    console.error('i18n-parity: FAILED — the languages do not carry the same keys');
    process.exit(1);
  }
  console.log('i18n-parity: OK — every language carries the same keys');
}

main();
