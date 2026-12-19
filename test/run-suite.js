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
 *   node test/run-suite.js --list-json      # 仅输出套件名 JSON 数组，不启动 Electron
 *   node test/run-suite.js --skip ui,game   # everything but those
 *
 * Exit code: 0 when every selected suite passed and touched nothing shared,
 * 1 otherwise.
 */

const path = require('path');
const fs = require('fs');
const { spawn, spawnSync } = require('child_process');
const { snapshot, diff, describe } = require('./lib/isolation.js');

const ROOT = path.resolve(__dirname, '..');

// 本地默认运行与 CI 矩阵共用的常规套件，按执行顺序排列。需要外部 MySQL 的 test:db 保持手动。
const SUITES = [
  { name: 'ui', file: 'test/smoke.js', label: 'visual smoke (screenshots + console errors)' },
  { name: 'modules', file: 'test/e2e-modules.js', label: 'kernel / nav / hub / micro / companion' },
  { name: 'micro-targets', file: 'test/e2e-micro-targets.js', label: '微学习指定卡片与定向复盘' },
  { name: 'programs', file: 'test/e2e-programs.js', label: 'the nine phase-2 programs' },
  { name: 'media', file: 'test/e2e-media.js', label: '真实播放器、逐词进度与磁盘续听' },
  { name: 'learning-plan', file: 'test/e2e-learning-plan.js', label: '旧学习计划兼容' },
  { name: 'home-study', file: 'test/e2e-home-study.js', label: '首页实际到期卡与新词直达' },
  { name: 'journal-save', file: 'test/e2e-journal-save.js', label: '日记写盘结果与关窗落盘' },
  { name: 'lang-switch', file: 'test/e2e-lang-switch.js', label: '切换语言不重置听写与听学' },
  {
    name: 'course-import',
    file: 'test/e2e-course-import.js',
    label: '导入课程的题目归属与触发位置',
  },
  { name: 'studio', file: 'test/e2e-studio.js', label: 'personalisation' },
  { name: 'modes', file: 'test/e2e-modes.js', label: 'the five new learning modes' },
  {
    name: 'targeted-practice',
    file: 'test/e2e-targeted-practice.js',
    label: '专项入口、真实易混词对与听写计分',
  },
  {
    name: 'world',
    file: 'test/e2e-world.js',
    label: 'Offline 3D academy',
    // Software WebGL renders every frame slowly; this suite walks six flights
    // and restarts twice, so it needs more than the default single-suite cap.
    timeoutMs: 16 * 60 * 1000,
  },
  { name: 'game', file: 'test/e2e-game.js', label: 'the word garden' },
  {
    name: 'signal-compare',
    file: 'test/e2e-signal-compare.js',
    label: '信号迷宫基线对照：快照、差异、失效与零进度写入',
  },
  {
    name: 'storage',
    file: 'test/e2e-storage.js',
    label: 'save safety: restart, damage, backup, migration',
  },
  {
    name: 'features',
    file: 'test/e2e-features.js',
    label: 'wallpaper / media probe / free duration',
  },
  {
    name: 'banner',
    file: 'test/e2e-banner.js',
    label: 'the storage warning banner (persistent, SVG, translated)',
  },
  { name: 'focus', file: 'test/e2e-focus.js', label: 'the real focus lock' },
];

function parseArgs(argv) {
  const out = { only: [], skip: [], listJson: argv.includes('--list-json') };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--only' && argv[i + 1])
      out.only.push(...argv[i + 1].split(',').map((s) => s.trim()));
    else if (argv[i] === '--skip' && argv[i + 1])
      out.skip.push(...argv[i + 1].split(',').map((s) => s.trim()));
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
  // The real executable, not the .cmd wrapper: with a shell in between the
  // 'exit' event belongs to the shell, not to Electron, so a suite that
  // hangs takes the whole run down with it.
  const exe = path.join(
    ROOT,
    'node_modules',
    'electron',
    'dist',
    process.platform === 'win32' ? 'electron.exe' : 'electron',
  );
  if (fs.existsSync(exe)) return exe;
  return path.join(
    ROOT,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'electron.cmd' : 'electron',
  );
}

/** How long a single suite may take before it is called hung. */
const SUITE_TIMEOUT_MS = 6 * 60 * 1000;

/**
 * A short silence between two suites.
 *
 * Chromium keeps a GPU process, a network service and a renderer alive for
 * a moment after the main process is gone, and the profile lock is only
 * released when they are. Starting the next suite while those are still
 * winding down is what makes an order-dependent suite flaky: the focus
 * lock takes the screen, the previous window is still there, and the
 * single-instance lock is still held.
 */
const SUITE_GAP_MS = 900;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Kill the process tree of a PID we spawned ourselves.
 *
 * ONLY the PID is used — never a name, never an app id. The user may be
 * running the app right now, and that instance has a different PID and a
 * different profile; a name-based sweep would take it down with it.
 */
function killTree(pid) {
  if (!pid) return;
  if (process.platform !== 'win32') {
    try {
      process.kill(-pid, 'SIGKILL');
    } catch (_) {
      try {
        process.kill(pid, 'SIGKILL');
      } catch (__) {
        /* already gone */
      }
    }
    return;
  }
  try {
    // /T kills the children (the GPU / renderer / network processes) too.
    spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    });
  } catch (_) {
    /* already gone */
  }
}

function runSuite(suite) {
  return new Promise((resolve) => {
    const env = Object.assign({}, process.env);
    // The documented trap: with ELECTRON_RUN_AS_NODE set, electron runs as
    // plain Node and every `ipcMain` call blows up.
    delete env.ELECTRON_RUN_AS_NODE;

    const before = snapshot();
    const skips = [];
    const bin = electronBin();
    const useShell = bin.endsWith('.cmd');
    const child = spawn(
      bin,
      useShell ? [bin, path.join(ROOT, suite.file)] : [path.join(ROOT, suite.file)],
      {
        cwd: ROOT,
        env,
        stdio: ['inherit', 'pipe', 'pipe'],
        shell: useShell,
      },
    );

    // The output is passed through untouched, but it is also scanned: a
    // skipped case has to be visible in the summary, never silent. A suite
    // that says "SKIP (needs-sandbox)" is telling the reader that something
    // was NOT covered — that has to reach the person reading the log.
    const scan = (chunk) => {
      const text = String(chunk || '');
      for (const line of text.split(/\r?\n/)) {
        if (/\bSKIP\b/.test(line)) skips.push(line.trim());
      }
      process.stdout.write(text);
    };
    child.stdout.on('data', scan);
    child.stderr.on('data', scan);

    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(Object.assign({ suite, changes: diff(before), skips, pid: child.pid }, result));
    };

    // A suite that never exits must not wedge the whole run: kill it and
    // report it as a failure, so the summary still lists every suite.
    const timeoutMs = suite.timeoutMs || SUITE_TIMEOUT_MS;
    const timer = setTimeout(() => {
      killTree(child.pid);
      finish({
        code: -1,
        error: new Error(`timed out after ${timeoutMs}ms`),
        timedOut: true,
      });
    }, timeoutMs);

    child.on('error', (err) => {
      // the process never started — that is different from a process that
      // started and was killed
      finish({ code: -1, error: err, spawnFailed: true });
    });

    /**
     * `close` rather than `exit`: `exit` fires when the process is gone,
     * `close` fires when the process is gone AND its stdio streams are
     * closed. Electron can outlive its exit in ways that matter here (the
     * GPU and renderer children), and a suite that starts while the
     * previous one is still winding down is exactly the flake we are
     * chasing.
     */
    child.on('close', (code, signal) => {
      if (signal) {
        // killed by a signal: name the signal instead of a bare -1
        killTree(child.pid);
        finish({ code: -1, error: null, signal });
        return;
      }
      finish({ code: code === null ? -1 : code, error: null, signal: null });
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const suites = selectSuites(args);

  if (!suites.length) {
    console.error('run-suite: no suite matched the filter');
    process.exit(1);
  }

  if (args.listJson) {
    console.log(JSON.stringify(suites.map((s) => s.name)));
    return;
  }

  console.log(`run-suite: ${suites.length} suite(s): ${suites.map((s) => s.name).join(', ')}`);
  console.log('run-suite: every suite runs against its own throw-away profile');
  console.log('');

  const results = [];
  for (const suite of suites) {
    console.log(`\n================ ${suite.name} — ${suite.label} ================`);
    const r = await runSuite(suite);
    const isolated = r.changes.length === 0;
    results.push({ suite, code: r.code, isolated, changes: r.changes, skips: r.skips || [] });

    if (!isolated) {
      console.error(`\n!! ${suite.name} TOUCHED A SHARED PROFILE !!`);
      console.error(describe(r.changes));
    } else {
      console.log(`[isolation] ${suite.name}: shared profiles untouched`);
    }

    // Let the previous Electron wind down completely before the next suite
    // starts: its GPU/renderer children and the profile lock outlive the
    // main process for a moment, and starting the next suite in that
    // window is what makes a suite order-dependent.
    await wait(SUITE_GAP_MS);
  }

  console.log('\n================ summary ================');
  let failed = 0;
  let skipped = 0;
  for (const r of results) {
    const ok = r.code === 0 && r.isolated;
    if (!ok) failed += 1;
    skipped += r.skips.length;
    console.log(
      `${ok ? 'OK  ' : 'FAIL'}  ${r.suite.name.padEnd(10)} exit=${r.code} isolated=${r.isolated}` +
        (r.skips.length ? ` skipped=${r.skips.length}` : '') +
        (r.timedOut ? ' TIMED-OUT' : '') +
        (r.signal ? ` signal=${r.signal}` : '') +
        (r.spawnFailed ? ' SPAWN-FAILED' : ''),
    );
    if (r.timedOut)
      console.error(`  !! ${r.suite.name} timed out after ${SUITE_TIMEOUT_MS}ms and was killed`);
    if (r.signal) console.error(`  !! ${r.suite.name} was killed by ${r.signal}`);
    if (r.spawnFailed)
      console.error(`  !! ${r.suite.name} could not be started: ${r.error && r.error.message}`);
  }

  // A skip is a hole in the coverage. It is never silent: the count is in
  // the summary line and the reasons are printed underneath.
  if (skipped) {
    console.log('\n---- skipped cases (NOT covered by this run) ----');
    for (const r of results) {
      for (const line of r.skips) console.log(`  ${r.suite.name}: ${line}`);
    }
  }

  console.log(`\nrun-suite: ${results.length - failed}/${results.length} suite(s) passed`);
  process.exit(failed ? 1 : 0);
}

main();
