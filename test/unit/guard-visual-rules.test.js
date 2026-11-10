'use strict';

/**
 * guard-visual-rules.test.js — proves the visual-rules gate still bites.
 *
 * A gate that cannot fail is not a gate. This file runs the real
 * `test/guard-visual-rules.js` against fixture directories and asserts what
 * it does and does not let through.
 *
 * The sharpest case is the reviewed exception: QA-001 exempts the exact
 * star sequence `★★★☆☆☆` in the garden module. The exemption must be for
 * that ONE sequence — if somebody adds one more character to that line,
 * the gate has to report it again. A range exemption would let any
 * U+2600–U+26FF character through, which is exactly what must not happen.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const GUARD = path.join(ROOT, 'test', 'guard-visual-rules.js');

/** Write a fixture tree and run the guard against it. */
function runGuard(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-guard-'));
  try {
    for (const [relative, content] of Object.entries(files)) {
      const full = path.join(dir, relative);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content, 'utf8');
    }
    const result = spawnSync(process.execPath, [GUARD, dir], { encoding: 'utf8' });
    return {
      code: result.status,
      stdout: result.stdout || '',
      stderr: result.stderr || '',
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const GARDEN = 'renderer/js/modules/garden/index.js';

/* ------------------------------------------------------------------ */

test('the guard passes a tree with no violations', () => {
  const r = runGuard({
    'renderer/js/app.js': "const title = 'BAIStudy';\nconst welcome = 'Welcome to BAIStudy';\n",
  });

  assert.strictEqual(r.code, 0, `the guard should pass a clean tree:\n${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /OK — no violations/, 'the guard should say so');
});

test('the guard blocks a brand new character in the banned range', () => {
  const r = runGuard({
    'renderer/js/app.js': "const icon = '\u26A0';\n",
  });

  assert.strictEqual(r.code, 1, 'a U+2600–U+26FF character must fail the gate');
  assert.match(r.stderr, /P0 emoji-as-icon/, 'the finding must be reported as the emoji rule');
});

test('the guard blocks an emoji written as a source escape', () => {
  const r = runGuard({
    'renderer/js/app.js': "const icon = '\\u{1F525}';\n",
  });

  assert.strictEqual(r.code, 1, 'an escaped emoji must fail the gate just like a literal one');
  assert.match(r.stderr, /P0 emoji-as-icon/, 'the finding must be reported as the emoji rule');
});

test('the reviewed exception still lets its exact sequence through', () => {
  const r = runGuard({
    [GARDEN]: "const starText = (n) => '★★★☆☆☆'.slice(3 - n, 6 - n);\n",
  });

  assert.strictEqual(
    r.code,
    0,
    `the registered QA-001 exception must still apply:\n${r.stdout}${r.stderr}`,
  );
});

test('the reviewed exception does NOT cover one character more', () => {
  // This is the case a range exemption would let through: the same file,
  // the same line, one extra character from the same banned block.
  const r = runGuard({
    [GARDEN]: "const starText = (n) => '★★★☆☆☆★'.slice(3 - n, 6 - n);\n",
  });

  assert.strictEqual(
    r.code,
    1,
    'adding one character to the allowlisted line must lose the exemption',
  );
  assert.match(r.stderr, /P0 emoji-as-icon/, 'the extra character must be reported');
  assert.match(r.stderr, /garden/, 'the finding must name the file');
});

test('the reviewed exception does NOT cover a different character in the same file', () => {
  const r = runGuard({
    [GARDEN]: "const warning = '\u26A0';\nconst starText = '★★★☆☆☆';\n",
  });

  assert.strictEqual(
    r.code,
    1,
    'a different banned character in an allowlisted file must still be reported',
  );
  assert.match(r.stderr, /P0 emoji-as-icon/, 'the finding must be reported');
});

test('the reviewed exception does NOT travel to another file', () => {
  const r = runGuard({
    'renderer/js/modules/studio/index.js': "const starText = '★★★☆☆☆';\n",
  });

  assert.strictEqual(
    r.code,
    1,
    'the exemption belongs to one file — the same characters elsewhere must be reported',
  );
  assert.match(r.stderr, /P0 emoji-as-icon/, 'the finding must be reported');
});

test('the guard blocks a purple to pink gradient', () => {
  const r = runGuard({
    'renderer/css/theme.css': '.cta { background: linear-gradient(to right, #7C3AED, #EC4899); }\n',
  });

  assert.strictEqual(r.code, 1, 'a purple-to-pink gradient must fail the gate');
  assert.match(r.stderr, /P1 purple-pink-gradient/, 'the finding must name the gradient rule');
});

test('the guard blocks AI template placeholder copy', () => {
  const r = runGuard({
    'renderer/index.html': '<p>Lorem ipsum dolor sit amet</p>\n',
  });

  assert.strictEqual(r.code, 1, 'template copy must fail the gate');
  assert.match(r.stderr, /P1 ai-template-copy/, 'the finding must name the copy rule');
});

test('the guard allows real product copy that merely starts with "Welcome to"', () => {
  const r = runGuard({
    'renderer/index.html': '<h1>Welcome to BAIStudy</h1>\n',
  });

  assert.strictEqual(
    r.code,
    0,
    `"Welcome to BAIStudy" is the product's own headline, not a template placeholder:\n${r.stdout}${r.stderr}`,
  );
});

test('the guard registers every exception with a reason, an owner and a removal condition', () => {
  const src = fs.readFileSync(GUARD, 'utf8');
  const entries = src.match(/\{[^{}]*ticket:[^{}]*\}/gs) || [];

  assert.ok(entries.length > 0, 'the guard should register at least one reviewed exception');
  for (const entry of entries) {
    assert.match(entry, /file:/, 'every exception must name its file');
    assert.match(entry, /match:/, 'every exception must name the exact characters it allows');
    assert.match(entry, /module:/, 'every exception must name the owning module');
    assert.match(entry, /reason:/, 'every exception must say why it is legal');
    assert.match(entry, /removeWhen:/, 'every exception must say when it must be dropped');
  }
});
