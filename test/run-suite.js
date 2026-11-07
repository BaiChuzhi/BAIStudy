'use strict';

/**
 * run-suite.js — runs the end-to-end suites and proves they stay isolated.
 *
 * Every suite is executed through the shared-profile guard: the shared
 * %APPDATA% profiles are fingerprinted before the run and compared after
 * it, so a suite that writes into a profile it does not own fails loudly
 * instead of quietly destroying somebody's save.
 *
 * Usage:
 *   node test/run-suite.js                  # every suite, in order
 *   node test/run-suite.js --only focus     # one suite
 *   node test/run-suite.js --skip ui,game   # everything but those
 *
 * Exit code: 0 when every selected suite passed and touched nothing shared,
 * 1 otherwise.
 */

const path = require('path');
const { spawn } = require('child_process');
const { snapshot, diff, describe } = require('./lib/isolation.js');

const ROOT = path.resolve(__dirname, '..');

// The end-to-end suites, in the order they should run.
const SUITES = [
  { name: 'ui', file: 'test/smoke.js', label: 'visual smoke (screenshots + console errors)' },
  { name: 'modules', file: 'test/e2e-modules.js', label: 'kernel / nav / hub / micro / companion' },
  { name: 'programs', file: 'test/e2e-programs.js', label: 'the nine phase-2 programs' },
  { name: 'studio', file: 'test/e2e-studio.js', label: 'personalisation' },
  { name: 'modes', file: 'test/e2e-modes.js', label: 'the five new learning modes' },
  { name: 'game', file: 'test/e2e-game.js', label: 'the word garden' },
  { name: 'storage', file: 'test/e2e-storage.js', label: 'save safety: restart, damage, backup, migration' },
  { name: 'features', file: 'test/e2e-features.js', label: 'wallpaper / media probe / free duration' },
  { name: 'focus', file: 'test/e2e-focus.js', label: 'the real focus lock' },
];

function parseArgs(argv) {
  const out = { only: [], skip: [] };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--only' && argv[i + 1]) out.only.push(...argv[i + 1].split(',').map((s) => s.trim()));
    else if (argv[i] === '--skip' && argv[i + 1]) out.skip.push(...argv[i + 1].split(',').map((s) => s.trim()));
  }
  return out;
}

function selectSuites(args) {
  let list = SUITES;
  if (args.only.length) list = list.filter((s) => args.only.includes(s.name));
  if (args.skip.length) list = list.filter((s) => !args.skip.includes(s.name));
  return list;
}

function electronBin() {
  const bin = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'electron.cmd' : 'electron');
  return bin;
}

function runSuite(suite) {
  return new Promise((resolve) => {
    const env = Object.assign({}, process.env);
    // The documented trap: with ELECTRON_RUN_AS_NODE set, electron runs as
    // plain Node and every `ipcMain` call blows up.
    delete env.ELECTRON_RUN_AS_NODE;

    const before = snapshot();
    const started = Date.now();
    const child = spawn(electronBin(), [path.join(ROOT, suite.file)], {
      cwd: ROOT,
      env,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });

    child.on('error', (err) => resolve({ suite, code: -1, error: err, changes: diff(before) }));
    child.on('exit', (code) => {
      resolve({ suite, code: code === null ? -1 : code, error: null, changes: diff(before) });
    });
    void started;
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const suites = selectSuites(args);

  if (!suites.length) {
    console.error('run-suite: no suite matched the filter');
    process.exit(1);
  }

  console.log(`run-suite: ${suites.length} suite(s): ${suites.map((s) => s.name).join(', ')}`);
  console.log('run-suite: every suite runs against its own throw-away profile');
  console.log('');

  const results = [];
  for (const suite of suites) {
    console.log(`\n================ ${suite.name} — ${suite.label} ================`);
    const r = await runSuite(suite);
    const isolated = r.changes.length === 0;
    results.push({ suite, code: r.code, isolated, changes: r.changes });

    if (!isolated) {
      console.error(`\n!! ${suite.name} TOUCHED A SHARED PROFILE !!`);
      console.error(describe(r.changes));
    } else {
      console.log(`[isolation] ${suite.name}: shared profiles untouched`);
    }
  }

  console.log('\n================ summary ================');
  let failed = 0;
  for (const r of results) {
    const ok = r.code === 0 && r.isolated;
    if (!ok) failed += 1;
    console.log(`${ok ? 'OK  ' : 'FAIL'}  ${r.suite.name.padEnd(10)} exit=${r.code} isolated=${r.isolated}`);
  }
  console.log(`\nrun-suite: ${results.length - failed}/${results.length} suite(s) passed`);
  process.exit(failed ? 1 : 0);
}

main();
