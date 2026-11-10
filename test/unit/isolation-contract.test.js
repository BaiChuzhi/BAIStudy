'use strict';

/**
 * isolation-contract.test.js — the permanent regression guard for the P0
 * "the end-to-end suites write into a profile they do not own".
 *
 * The behavioural check lives in `test/lib/isolation.js` (it compares the
 * shared %APPDATA% profiles before and after a run). This file is the
 * cheap, static half: it reads every end-to-end script and fails if one of
 * them stops redirecting `userData` — or starts redirecting it too late.
 *
 * Two rules, both learned the hard way:
 *
 *   1. the redirect must come BEFORE `require('../main.js')`. main.js takes
 *      the single-instance lock at require time and Electron keys that lock
 *      on the userData path, so a redirect afterwards still leaves every
 *      suite contending for the shared profile.
 *   2. the redirect must point at a throw-away directory (a mkdtemp), never
 *      at a fixed path.
 */

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const TEST_DIR = path.resolve(__dirname, '..'); // <root>/test
const ROOT = path.resolve(TEST_DIR, '..'); // <root>

/** Every end-to-end script in test/ that boots the real main process. */
function e2eScripts() {
  return fs
    .readdirSync(TEST_DIR)
    .filter((name) => /^e2e-.*\.js$/.test(name) || name === 'smoke.js')
    .map((name) => path.join(TEST_DIR, name));
}

/**
 * Strip comments so a doc comment that *mentions* `require('../main.js')`
 * cannot be mistaken for the real call.
 */
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

/** The expression passed to app.setPath('userData', ...). */
function redirectExpression(src) {
  // an inline call, e.g. app.setPath('userData', fs.mkdtempSync(...))
  const inline = src.match(/app\.setPath\(\s*'userData'\s*,\s*(fs\.mkdtempSync\([\s\S]*?\)\s*)\)/);
  if (inline) return inline[1];
  // a variable, e.g. app.setPath('userData', USER_DATA)
  const variable = src.match(/app\.setPath\(\s*'userData'\s*,\s*([A-Za-z_$][\w$]*)\s*\)/);
  return variable ? variable[1] : null;
}

/**
 * Follow a variable back to its initialiser, so `const USER_DATA =
 * fs.mkdtempSync(...)` is understood as a throw-away directory.
 */
function resolveExpression(src, expression) {
  if (!expression) return null;
  if (expression.includes('(')) return expression; // already an inline call
  const assignment = src.match(
    new RegExp(`(?:const|let|var)\\s+${expression.replace(/[.$]/g, '\\$&')}\\s*=\\s*([^;\\n]+)`),
  );
  return assignment ? assignment[1] : null;
}

/**
 * The two ways a script may give the run its own profile.
 *
 * The RULE is "this run must not write into a profile it does not own".
 * The mechanism is not the rule: `app.setPath('userData', tmp)` and
 * `app.commandLine.appendSwitch('user-data-dir', tmp)` both satisfy it.
 * The gate therefore accepts either, so a refactor that changes the
 * spelling does not turn into noise — but a run that stops isolating
 * itself is still caught.
 */
const ISOLATION_MECHANISMS = [
  { needle: "app.setPath('userData'", what: "app.setPath('userData', ...)" },
  {
    needle: "appendSwitch('user-data-dir'",
    what: "app.commandLine.appendSwitch('user-data-dir', ...)",
  },
  {
    needle: 'appendSwitch("user-data-dir"',
    what: 'app.commandLine.appendSwitch("user-data-dir", ...)',
  },
];

function findIsolation(src) {
  for (const mechanism of ISOLATION_MECHANISMS) {
    const at = src.indexOf(mechanism.needle);
    if (at !== -1) return { at, mechanism };
  }
  return null;
}

test('isolation contract: every e2e script that boots main.js gets its own profile first', () => {
  const scripts = e2eScripts();
  assert.ok(
    scripts.length >= 8,
    `expected the e2e scripts to still be there, found ${scripts.length}`,
  );

  for (const script of scripts) {
    const src = stripComments(fs.readFileSync(script, 'utf8'));
    const name = path.basename(script);
    const requiresMain = src.indexOf("require('../main.js')");
    if (requiresMain === -1) continue; // smoke.js builds its own window

    const isolation = findIsolation(src);
    assert.ok(
      isolation,
      `${name} boots main.js but never points the profile at a throw-away directory — ` +
        'it would write into the shared profile. Use ' +
        ISOLATION_MECHANISMS.map((m) => m.what).join(' or '),
    );
    assert.ok(
      isolation.at < requiresMain,
      `${name} redirects the profile AFTER require('../main.js'); the single-instance lock ` +
        'is already taken on the shared profile, so the redirect has to come first',
    );
  }
});

test('isolation contract: every e2e profile is a throw-away directory', () => {
  for (const script of e2eScripts()) {
    const src = stripComments(fs.readFileSync(script, 'utf8'));
    const name = path.basename(script);
    const isolation = findIsolation(src);
    if (!isolation) continue; // the previous test reports the missing redirect

    const expression =
      isolation.mechanism.needle.indexOf('setPath') !== -1
        ? redirectExpression(src)
        : (src.match(/appendSwitch\(\s*['"]user-data-dir['"]\s*,\s*([^)]+)\)/) || [])[1];
    assert.ok(
      expression,
      `${name} should point the profile at an expression (${isolation.mechanism.what})`,
    );

    const resolved = resolveExpression(src, expression) || '';
    assert.ok(
      /mkdtempSync/.test(resolved),
      `${name} must build the profile with fs.mkdtempSync(...) so every run gets its own directory`,
    );
    assert.ok(
      /tmpdir\(\)/.test(resolved),
      `${name} must put the throw-away profile under the system temp directory`,
    );
  }
});

test('isolation contract: no e2e script may point userData at a fixed path', () => {
  for (const script of e2eScripts()) {
    const src = stripComments(fs.readFileSync(script, 'utf8'));
    const name = path.basename(script);
    for (const line of src.split(/\r?\n/)) {
      if (!line.includes("app.setPath('userData'")) continue;
      assert.ok(
        !/['"][A-Za-z]:\\/.test(line),
        `${name} must not point userData at a hard-coded drive path`,
      );
      assert.ok(
        !/APPDATA/.test(line),
        `${name} must not point userData at APPDATA — that is the shared profile`,
      );
    }
  }
});

test('isolation contract: the aggregate runner compares the shared profiles around every suite', () => {
  const runner = fs.readFileSync(path.join(TEST_DIR, 'run-suite.js'), 'utf8');
  assert.ok(
    runner.includes("require('./lib/isolation.js')"),
    'run-suite.js must use the shared-profile guard',
  );
  assert.ok(
    /snapshot\(\)/.test(runner) && /diff\(/.test(runner),
    'run-suite.js must snapshot the profiles before a suite and diff them after',
  );
  assert.ok(
    /delete env\.ELECTRON_RUN_AS_NODE/.test(runner),
    'run-suite.js must clear ELECTRON_RUN_AS_NODE for the child processes',
  );
});

test('isolation contract: the shared-profile guard watches both profiles that matter', () => {
  const guard = fs.readFileSync(path.join(TEST_DIR, 'lib', 'isolation.js'), 'utf8');
  assert.ok(
    guard.includes("'Electron'"),
    'the guard must watch %APPDATA%\\Electron\\luma-data.json',
  );
  assert.ok(
    guard.includes("'BAIStudy'"),
    'the guard must watch %APPDATA%\\BAIStudy\\luma-data.json',
  );
});

test('isolation contract: the project root is where the guard expects it', () => {
  // The folder is allowed to be named anything: what matters is that ROOT is a
  // real BAIStudy checkout, not some parent directory the suite wandered into.
  const pkgPath = path.join(ROOT, 'package.json');
  assert.ok(fs.existsSync(path.join(ROOT, 'main.js')), 'the checkout should contain main.js');
  assert.ok(fs.existsSync(pkgPath), 'the checkout should contain package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  assert.strictEqual(pkg.name, 'baistudy', 'the test suite should be running against BAIStudy');
});
