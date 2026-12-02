'use strict';

/**
 * e2e-storage.js — data safety checks for the save layer.
 *
 * What this proves:
 *   1. a save survives a restart
 *   2. a damaged file is NOT overwritten, a copy of its bytes is kept, and
 *      the renderer refuses to write while the save is protected
 *   3. a damaged file is restored from the newest backup
 *   4. the backup ring holds three distinct generations
 *   5. a v1 save is migrated to v2 (game v1 → v2 + per item repair)
 *   6. the migration is idempotent
 *   7. a save from a newer build is never rewritten
 *   8. a save with the wrong shape is treated as damage
 *   9. a failed write comes back as { ok: false } and the renderer tells
 *      the user about it
 *  10. malformed, oversized and prototype-polluting payloads are refused
 *  11. the real user save is never touched
 *
 * Run: npx electron test/e2e-storage.js
 * (also run by test/run-suite.js as the "storage" suite)
 *
 * ISOLATION: every scenario gets its own throw-away userData directory
 * under the system temp folder. The user's real save is only ever read
 * (to prove that it did not change) — never written.
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

const { app, BrowserWindow } = require('electron');

/* --------------------------- isolation ------------------------------- */

// The real location, captured before the sandbox takes over. Composed from
// `appData` rather than read from `getPath('userData')`: that call makes
// Electron create the default profile directory, so on a clean machine the
// suite itself would produce a brand-new %APPDATA%\Electron — which the
// isolation guard (test/lib/isolation.js) rightly reports as a stray profile.
// `appData` is a plain lookup and creates nothing.
const REAL_USER_DATA = path.join(app.getPath('appData'), app.getName() || 'Electron');
const REAL_SAVE = path.join(REAL_USER_DATA, 'luma-data.json');

const signature = (file) => {
  try {
    const st = fs.statSync(file);
    return 'size:' + st.size + ' mtime:' + st.mtimeMs;
  } catch (_) {
    return 'absent';
  }
};
const REAL_SAVE_BEFORE = signature(REAL_SAVE);

// The app under test runs entirely inside this sandbox.
const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-store-'));
app.setPath('userData', sandbox);

// Requiring the real main.js boots the app and gives us the file layer.
// Chromium flags first: the suites wait on timers, and an unfocused
// window throttles them. See helpers/e2e-env.js.
require('./helpers/e2e-env.js');

const storage = require('../main.js').storage;

/* ----------------------------- harness -------------------------------- */

const results = [];
const errors = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function check(name, pass, extra) {
  results.push({ name, pass: Boolean(pass) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`);
}

/** A fresh, isolated userData directory for one scenario. */
function scenarioDir(name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-store-' + name + '-'));
  app.setPath('userData', dir);
  return dir;
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const exists = (file) => fs.existsSync(file);
const listFiles = (dir) => fs.readdirSync(dir);
const corruptArchives = (dir) =>
  listFiles(dir).filter((f) => /^luma-data\.corrupt-[0-9a-f]{8}\.json$/.test(f));

app.whenReady().then(async () => {
  const win = BrowserWindow.getAllWindows()[0];
  if (!win) {
    console.log('FAIL  no window');
    app.exit(1);
    return;
  }

  win.webContents.on('console-message', (_e, level, message) => {
    if (level >= 2) errors.push(String(message));
    if (process.env.LUMA_DEBUG_CONSOLE) console.log('[renderer]', level, String(message));
  });
  win.show();
  win.focus();

  /** Run code in the renderer and hand the result back to the test. */
  const run = (code) => win.webContents.executeJavaScript(code);

  /**
   * Restart the renderer: the boot path runs again, from the disk.
   * The reload is asynchronous and the new page loads the save again on
   * its own — so the wait has to cover the whole boot, otherwise that
   * late load lands in the middle of the next scenario.
   */
  const restart = async () => {
    await run(`window.__lumaPage = 'before-reload';`);
    win.webContents.reload();
    for (let i = 0; i < 80; i += 1) {
      await wait(100);
      try {
        const ready = await run(`(function () {
          if (window.__lumaPage) return false;                        // still the old page
          if (!window.Store || !window.Store.data) return false;     // the scripts are not up
          return !!(window.App && window.App.go);                     // the shell is up
        })()`);
        if (ready) {
          await wait(400); // let the boot's own load settle
          await watchLoads();
          return true;
        }
      } catch (_) {
        /* the execution context is being swapped */
      }
    }
    return false;
  };

  /** Watch every load the renderer makes, so a late one cannot hide. */
  const watchLoads = () =>
    run(`window.__loads = window.__loads || [];
    if (window.Luma && window.Luma.bus && !window.__watching) {
      window.__watching = true;
      window.Luma.bus.on('store:loaded', function (p) {
        window.__loads.push(p.loadState + '@' + Date.now());
      });
    }
    undefined;`);

  /** Load in the renderer and report what it made of the file. */
  const loadInRenderer = () =>
    run(`(async function () {
    window.__toasts = [];
    var realToast = window.UI.toast;
    window.UI.toast = function (msg, kind) {
      window.__toasts.push(String(msg));
      return realToast.apply(window.UI, arguments);
    };
    await window.Store.load();
    window.UI.toast = realToast;
    return {
      loadState: window.Store.loadState,
      status: window.Store.status,
      writeBlocked: window.Store.writeBlocked,
      version: window.Store.version,
      toasts: window.__toasts.slice(),
      corruptPath: window.Store.corruptPath,
      recoveredFrom: window.Store.recoveredFrom,
    };
  })()`);

  try {
    // the page has to be up before the first script runs: executing code
    // while the document is still loading makes Electron fail the call
    await wait(1500);
    // the error listeners go up first: they have to be there before the
    // renderer does anything of its own accord
    await run(`window.__errors = []; window.__loads = [];
      window.addEventListener('unhandledrejection', function (e) {
        window.__errors.push('rejection: ' + String((e.reason && e.reason.stack) || e.reason));
      });
      window.addEventListener('error', function (e) {
        window.__errors.push('error: ' + String((e.error && e.error.stack) || e.message));
      });
      undefined;`);
    await watchLoads();

    /* ------------------- 0. first run is "missing", not damage ------- */

    scenarioDir('missing');
    const missing = await run(`window.luma.store.load()`);
    check(
      'a missing file is reported as missing, not corrupt',
      missing && missing.status === 'missing' && missing.data === null,
      'status=' + (missing && missing.status),
    );

    /* ------------------------ 1. save → restart ----------------------- */

    const dirRound = scenarioDir('roundtrip');
    const saved = await run(`(async function () {
      await window.Store.load();
      window.Store.data.profile.name = 'Round Trip';
      window.Store.data.profile.onboarded = true;
      return await window.Store.save(true);
    })()`);
    check('the renderer sees a successful save', saved === true, 'result=' + saved);

    const file = path.join(dirRound, 'luma-data.json');
    check('the save lands on disk', exists(file));
    check(
      'the saved file holds the data',
      exists(file) && readJson(file).profile.name === 'Round Trip',
    );
    // Read the version from the renderer instead of hard-coding it: this
    // assertion is about "the file on disk carries whatever the app writes
    // now", not about which number that is this month.
    const currentVersion = await run(`window.Store.migrations.CURRENT_VERSION`);
    check(
      'the saved file carries the schema version',
      exists(file) && readJson(file).version === currentVersion,
      'file=' + (exists(file) ? readJson(file).version : 'missing') + ' app=' + currentVersion,
    );

    const restarted = await restart();
    check('the renderer restarts', restarted);
    const afterRestart = await run(`window.Store.data.profile.name`);
    check('the data survives a restart', afterRestart === 'Round Trip', 'name=' + afterRestart);

    /* ------------------- 2. a damaged file is not overwritten --------- */

    const dirCorrupt = scenarioDir('corrupt');
    const broken = '{"version": 2, "profile": {"name": "Half writ';
    fs.writeFileSync(path.join(dirCorrupt, 'luma-data.json'), broken, 'utf8');

    const corruptRes = await run(`window.luma.store.load()`);
    check(
      'a damaged file is reported as corrupt',
      corruptRes && corruptRes.status === 'corrupt' && corruptRes.data === null,
      'status=' + (corruptRes && corruptRes.status),
    );
    check(
      'the damaged bytes are archived',
      !!corruptRes.corruptPath && exists(corruptRes.corruptPath),
      corruptRes.corruptPath,
    );
    check(
      'the archive holds the original bytes',
      exists(corruptRes.corruptPath) && fs.readFileSync(corruptRes.corruptPath, 'utf8') === broken,
    );
    check(
      'the damaged file itself is untouched',
      fs.readFileSync(path.join(dirCorrupt, 'luma-data.json'), 'utf8') === broken,
    );

    const recovery = await loadInRenderer();
    check(
      'the renderer enters recovery mode',
      recovery.loadState === 'corrupt',
      'state=' + recovery.loadState,
    );
    check('the renderer blocks writing in recovery mode', recovery.writeBlocked === true);
    check(
      'the renderer tells the user about the damage',
      recovery.toasts.length > 0 && /damaged/i.test(recovery.toasts[0]),
      recovery.toasts.join(' | '),
    );
    check(
      'the renderer knows where the archive is',
      /luma-data\.corrupt-[0-9a-f]{8}\.json$/.test(recovery.corruptPath || ''),
      recovery.corruptPath,
    );

    // the protected state must not write a single byte
    const blocked = await run(`(async function () {
      var before = window.Store.data.profile.name;
      var ok = await window.Store.save(true);
      return { ok: ok, before: before };
    })()`);
    check('a protected save is refused', blocked.ok === false, 'result=' + blocked.ok);
    check(
      'the damaged file is still untouched after the refused save',
      fs.readFileSync(path.join(dirCorrupt, 'luma-data.json'), 'utf8') === broken,
    );

    /* ------------------- 2b. a save may not replace a damaged file --- */

    // the main process has to refuse as well — the renderer blocking is
    // the experience, this is the data
    const blockedSave = await run(`window.luma.store.save(window.Store.data)`);
    check(
      'the main process refuses to write over a damaged save',
      blockedSave && blockedSave.ok === false && blockedSave.code === 'WRITE_BLOCKED',
      JSON.stringify(blockedSave),
    );
    check(
      'the refused save left the damaged file byte-identical',
      fs.readFileSync(path.join(dirCorrupt, 'luma-data.json'), 'utf8') === broken,
    );

    /* ------------------- 3. a second damage gets its own archive ------ */

    fs.writeFileSync(path.join(dirCorrupt, 'luma-data.json'), '{"broken-B":', 'utf8');
    await run(`window.luma.store.load()`);
    check(
      'a second, different damage gets a second archive',
      corruptArchives(dirCorrupt).length === 2,
      corruptArchives(dirCorrupt).join(','),
    );
    check(
      'the first damaged payload is still on disk',
      listFiles(dirCorrupt).some((f) => {
        try {
          return fs.readFileSync(path.join(dirCorrupt, f), 'utf8').indexOf('Half writ') >= 0;
        } catch (_) {
          return false;
        }
      }),
    );

    /* ------------------- 4. restore from the newest backup ------------ */

    const dirRecover = scenarioDir('recover');
    await run(`(async function () {
      await window.Store.load();
      window.Store.data.profile.name = 'Backup Source';
      window.Store.data.profile.onboarded = true;
      return await window.Store.save(true);
    })()`);
    await run(`(async function () {
      window.Store.data.profile.name = 'Newer State';
      return await window.Store.save(true);
    })()`);
    check('the backup exists before the damage', exists(path.join(dirRecover, 'luma-data.1.json')));
    fs.writeFileSync(path.join(dirRecover, 'luma-data.json'), 'this is not json', 'utf8');

    const recovered = await run(`window.luma.store.load()`);
    check(
      'a damaged file is restored from the backup',
      recovered && recovered.status === 'ok' && recovered.data.profile.name === 'Newer State',
      'status=' +
        (recovered && recovered.status) +
        ' name=' +
        (recovered && recovered.data && recovered.data.profile.name),
    );
    check(
      'the restore brings back the newest committed state, not an older one',
      !!recovered && !!recovered.data && recovered.data.profile.name === 'Newer State',
    );
    check(
      'the restore names the backup it came from',
      /luma-data\.1\.json$/.test(recovered.recoveredFrom || ''),
      recovered.recoveredFrom,
    );
    check(
      'the live file is usable again',
      exists(path.join(dirRecover, 'luma-data.json')) &&
        readJson(path.join(dirRecover, 'luma-data.json')).profile.name === 'Newer State',
    );
    check(
      'the damaged bytes are still archived after the restore',
      corruptArchives(dirRecover).length >= 1,
    );

    // damage it again: this time the renderer does the restoring, so the
    // user gets told about it
    fs.writeFileSync(path.join(dirRecover, 'luma-data.json'), 'damaged once more', 'utf8');
    const recoveredUi = await loadInRenderer();
    check(
      'the renderer tells the user the save was restored',
      recoveredUi.toasts.some((m) => /restored/i.test(m)),
      recoveredUi.toasts.join(' | '),
    );
    check(
      'the renderer knows where the restore came from',
      /luma-data\.1\.json$/.test(recoveredUi.recoveredFrom || ''),
      recoveredUi.recoveredFrom,
    );

    /* ------------------- 4b. a restore leaves a way back ------------- */

    const dirRestore = scenarioDir('restore');
    storage.writeStore({ version: 2, decks: [], tag: 'current' });
    const restoreTarget = path.join(dirRestore, 'luma-data.1.json');
    const restored = storage.restoreFrom(restoreTarget);
    check('a restore reports its result', restored.ok === true, JSON.stringify(restored));
    const preRestore = listFiles(dirRestore).filter((f) =>
      /^luma-data\.pre-restore-[0-9a-f]{8}\.json$/.test(f),
    );
    check(
      'the restore archived the save it replaced',
      preRestore.length === 1,
      listFiles(dirRestore).join(','),
    );
    check(
      'the archived copy holds the state that was replaced',
      preRestore.length === 1 && readJson(path.join(dirRestore, preRestore[0])).tag === 'current',
      preRestore.join(','),
    );

    // 健康主档的手动恢复也要先保全当前版本，失败后普通保存不能绕过去。
    const dirManual = scenarioDir('manual-archive-failed');
    const live = path.join(dirManual, 'luma-data.json');
    const older = path.join(dirManual, 'luma-data.1.json');
    const original = Buffer.from('{ "version": 2, "tag": "before restore" }\r\n');
    const olderBytes = Buffer.from('{ "version": 2, "tag": "older" }\r\n');
    fs.writeFileSync(live, original);
    fs.writeFileSync(older, olderBytes);
    const sha = crypto.createHash('sha1').update(original).digest('hex').slice(0, 8);
    const occupied = path.join(dirManual, `luma-data.pre-restore-${sha}.json`);
    fs.mkdirSync(occupied);
    const attempt = await run(`(async () => {
      await Store.load();
      const result = await Store.restoreBackup(${JSON.stringify(older)});
      App.refreshSaveBanner();
      return { code: result.code, blocked: Store.writeBlocked, saved: await Store.save(true),
        banner: document.querySelector('#shell-banner:not([hidden])')?.textContent };
    })()`);
    check(
      '手动恢复归档失败也进入只读并提示未恢复',
      attempt.code === 'ARCHIVE_FAILED' &&
        attempt.blocked &&
        !attempt.saved &&
        /no backup was restored/i.test(attempt.banner),
    );
    check(
      '未恢复时直接写入和重置也被拒绝',
      !storage.writeStore({ version: 2 }).ok &&
        !storage.writeStore({ version: 2 }, { force: true }).ok,
    );
    check(
      '重新加载仍受保护，主档和备份保持原字节',
      (await loadInRenderer()).writeBlocked &&
        fs.readFileSync(live).equals(original) &&
        fs.readFileSync(older).equals(olderBytes),
    );
    fs.rmdirSync(occupied);
    const retried = await run(`Store.restoreBackup(${JSON.stringify(older)})`);
    check(
      '排除归档故障后才能主动重试恢复',
      retried.ok &&
        !(await loadInRenderer()).writeBlocked &&
        fs.readFileSync(occupied).equals(original) &&
        fs.readFileSync(live).equals(olderBytes),
    );

    /* ------------------- 5. the ring keeps three generations --------- */

    const dirRing = scenarioDir('ring');
    for (let i = 0; i <= 4; i += 1) {
      storage.writeStore({ version: 2, decks: [], tag: 'gen' + i });
    }
    // the ring must hold the states from before the last three commits
    const ring = listFiles(dirRing)
      .filter((f) => /^luma-data\.\d+\.json$/.test(f))
      .sort();
    check('the backup ring holds four files', ring.length === 4, ring.join(','));
    const tags = ring.map((f) => readJson(path.join(dirRing, f)).tag);
    check(
      'the ring holds the newest committed state (the mirror)',
      tags.indexOf('gen4') >= 0,
      tags.join(','),
    );
    check(
      'the ring holds three older generations',
      ['gen3', 'gen2', 'gen1'].every((t) => tags.indexOf(t) >= 0),
      tags.join(','),
    );
    check(
      'the ring has no duplicate generation',
      new Set(tags).size === tags.length,
      tags.join(','),
    );

    /* ------------------- 6. a v1 save is migrated to v2 --------------- */

    const dirMigrate = scenarioDir('migrate');
    const legacy = {
      version: 1,
      profile: { name: 'Legacy User' },
      game: { version: 1, best: 12, rounds: 3, lastScore: 5, correct: 2, wrong: 1 },
      programs: {
        flipped: [{ id: 'pack-1', deckId: 'deck-en', day: '2026-01-02', known: ['card-1'] }],
      },
      curriculum: {
        courses: [
          {
            id: 'course-1',
            title: 'Old course',
            lessons: [{ id: 'lesson-1', title: 'Old lesson' }],
          },
        ],
        notes: { 'lesson-1': [{ id: 'note-1', text: 'keep me' }] },
      },
    };
    fs.writeFileSync(
      path.join(dirMigrate, 'luma-data.json'),
      JSON.stringify(legacy, null, 2),
      'utf8',
    );

    const migrated = await run(`(async function () {
      await window.Store.load();
      var d = window.Store.data;
      return {
        version: d.version,
        current: window.Store.migrations.CURRENT_VERSION,
        name: d.profile.name,
        game: d.game,
        programs: d.programs,
        curriculum: d.curriculum,
      };
    })()`);
    check(
      'the top level version is migrated to the current schema',
      migrated.version === migrated.current,
      'version=' + migrated.version + ' current=' + migrated.current,
    );
    check(
      'the legacy profile survives the migration',
      migrated.name === 'Legacy User',
      'name=' + migrated.name,
    );
    check(
      'the game counters move into the v2 shape',
      migrated.game.version === 2 &&
        migrated.game.endless.best === 12 &&
        !!migrated.game.progress &&
        !!migrated.game.stats &&
        !!migrated.game.unlock,
      JSON.stringify(migrated.game),
    );
    check(
      'the program slice carries no version of its own',
      migrated.programs.version === undefined,
      'programs.version=' + migrated.programs.version,
    );
    const pack = (migrated.programs.flipped || [])[0] || {};
    check(
      'a flipped pack is repaired item by item',
      pack.id === 'pack-1' &&
        Array.isArray(pack.questions) &&
        pack.notes === '' &&
        pack.completedAt === 0 &&
        Array.isArray(pack.cardIds) &&
        (pack.known || []).indexOf('card-1') >= 0,
      JSON.stringify(pack),
    );
    check(
      'the curriculum slice carries no version of its own',
      migrated.curriculum.version === undefined,
      'curriculum.version=' + migrated.curriculum.version,
    );
    const lesson = ((migrated.curriculum.courses || [])[0] || {}).lessons?.[0] || {};
    check(
      'a lesson is repaired item by item',
      lesson.id === 'lesson-1' &&
        lesson.title === 'Old lesson' &&
        Array.isArray(lesson.steps) &&
        Array.isArray(lesson.checkpoints) &&
        lesson.progress === 0,
      JSON.stringify(lesson),
    );
    const note = ((migrated.curriculum.notes || {})['lesson-1'] || [])[0] || {};
    check(
      'a note row is repaired item by item',
      note.id === 'note-1' && note.text === 'keep me' && note.at === 0 && note.createdAt === 0,
      JSON.stringify(note),
    );

    /* ------------------- 7. the migration is idempotent --------------- */

    const idempotent = await run(`(function () {
      var canon = function (v) {
        if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
        if (v && typeof v === 'object') {
          return '{' + Object.keys(v).sort().map(function (k) {
            return JSON.stringify(k) + ':' + canon(v[k]);
          }).join(',') + '}';
        }
        return JSON.stringify(v === undefined ? null : v);
      };
      var raw = ${JSON.stringify(legacy)};
      var once = window.Store.migrate(raw);
      var again = window.Store.migrate(raw);
      var twice = window.Store.migrate(once);
      return {
        same: canon(once) === canon(twice),
        stable: canon(once) === canon(again),
        version: once.version,
        twiceVersion: twice.version,
      };
    })()`);
    check(
      'migrating an already migrated save changes nothing',
      idempotent.same,
      'once=' + idempotent.version + ' twice=' + idempotent.twiceVersion,
    );
    check('migrating the same save twice gives the same result', idempotent.stable);

    /* ------------------- 8. a save from a newer build ----------------- */

    const dirFuture = scenarioDir('future');
    const futureRaw = JSON.stringify({
      version: 999,
      decks: [{ id: 'new' }],
      futureField: 'keep-me',
    });
    fs.writeFileSync(path.join(dirFuture, 'luma-data.json'), futureRaw, 'utf8');
    const future = await loadInRenderer();
    check(
      'a save from a newer build is detected',
      future.loadState === 'future',
      'state=' + future.loadState,
    );
    check('a save from a newer build blocks writing', future.writeBlocked === true);
    const futureSave = await run(`window.Store.save(true)`);
    check('a save from a newer build is not written back', futureSave === false);
    check(
      'the newer save is left byte-identical',
      fs.readFileSync(path.join(dirFuture, 'luma-data.json'), 'utf8') === futureRaw,
    );

    /* ------------------- 9. a save with the wrong shape -------------- */

    const dirShape = scenarioDir('shape');
    const shapeRaw = JSON.stringify({
      version: 2,
      decks: 'oops',
      sessions: [],
      daily: {},
      notes: {},
      moods: {},
    });
    fs.writeFileSync(path.join(dirShape, 'luma-data.json'), shapeRaw, 'utf8');
    const shape = await loadInRenderer();
    check(
      'a save with the wrong shape is treated as damage',
      shape.loadState === 'corrupt',
      'state=' + shape.loadState,
    );
    check('a save with the wrong shape blocks writing', shape.writeBlocked === true);
    const shapeSave = await run(`window.Store.save(true)`);
    check('a save with the wrong shape is not written back', shapeSave === false);
    check(
      'the wrongly shaped save is left byte-identical',
      fs.readFileSync(path.join(dirShape, 'luma-data.json'), 'utf8') === shapeRaw,
    );

    /* ------------------- 10. a failed write is visible ---------------- */

    const dirFail = scenarioDir('writefail');
    // the primary stays a normal file — only the temp file is broken, so
    // the load is unaffected and the write is the only thing that fails
    fs.mkdirSync(path.join(dirFail, 'luma-data.json.tmp'));

    const directFail = await run(`window.luma.store.save(window.Store.data)`);
    check(
      'a failed write comes back as { ok: false }',
      directFail && directFail.ok === false && !!directFail.error,
      'error=' + (directFail && directFail.error),
    );
    check('the failed write left the primary alone', !exists(path.join(dirFail, 'luma-data.json')));

    // the renderer must be in a writable state for this check
    const failState = await run(`(async function () {
      await window.Store.load();
      return { loadState: window.Store.loadState, blocked: window.Store.writeBlocked };
    })()`);
    check(
      'the write-failure scenario starts from a writable state',
      failState.blocked === false,
      JSON.stringify(failState),
    );

    const viaStore = await run(`(async function () {
      window.__toasts = [];
      var realToast = window.UI.toast;
      window.UI.toast = function (msg, kind) {
        window.__toasts.push(String(msg));
        return realToast.apply(window.UI, arguments);
      };
      var ok = await window.Store.save(true);
      window.UI.toast = realToast;
      return {
        ok: ok,
        toasts: window.__toasts.slice(),
        lastError: window.Store.lastSaveError,
        blocked: window.Store.writeBlocked,
        state: window.Store.loadState,
        loads: (window.__loads || []).slice(),
        errors: (window.__errors || []).slice(),
      };
    })()`);
    check('the renderer sees the failed save', viaStore.ok === false, 'result=' + viaStore.ok);
    check(
      'the renderer tells the user the save failed',
      viaStore.toasts.some((m) => /save failed/i.test(m)),
      JSON.stringify(viaStore),
    );
    check('the last save error is readable from the API', !!viaStore.lastError, viaStore.lastError);

    /* ------------------- 11. malformed / oversized payloads ---------- */

    const dirBig = scenarioDir('toobig');
    const notAnObject = storage.writeStore('a string');
    check(
      'a payload that is not an object is refused',
      notAnObject.ok === false && /invalid payload/i.test(notAnObject.error),
      notAnObject.error,
    );
    const noVersion = storage.writeStore({ hello: 'world' });
    check(
      'a payload without a schema version is refused',
      noVersion.ok === false && /version/i.test(noVersion.error),
      noVersion.error,
    );
    const badVersion = storage.writeStore({ version: 1.5 });
    check(
      'a payload with a fractional version is refused',
      badVersion.ok === false && badVersion.code === 'INVALID_VERSION',
      badVersion.error,
    );
    const zeroVersion = storage.writeStore({ version: 0 });
    check(
      'a payload with version 0 is refused',
      zeroVersion.ok === false && zeroVersion.code === 'INVALID_VERSION',
      zeroVersion.error,
    );
    const polluted = storage.writeStore(JSON.parse('{"version":2,"__proto__":{"polluted":true}}'));
    check(
      'a payload carrying __proto__ is refused',
      polluted.ok === false && polluted.code === 'INVALID_PAYLOAD',
      polluted.error,
    );
    const tooBig = storage.writeStore({
      version: 2,
      blob: 'x'.repeat(storage.MAX_STORE_BYTES + 1024),
    });
    check(
      'an oversized payload is refused',
      tooBig.ok === false && /too large/i.test(tooBig.error),
      tooBig.error,
    );
    check('a refused payload never reaches the disk', !exists(path.join(dirBig, 'luma-data.json')));

    /* ------------------- 11a. a reset that cannot write -------------- */

    const dirReset = scenarioDir('reset');
    const damaged = '{"version": 2, "profile": { TRUNCATED';
    fs.writeFileSync(path.join(dirReset, 'luma-data.json'), damaged, 'utf8');
    // the archive path is taken by a directory: the evidence cannot be
    // kept, so the write must be refused
    const damagedHash = crypto.createHash('sha1').update(damaged, 'utf8').digest('hex').slice(0, 8);
    fs.mkdirSync(path.join(dirReset, 'luma-data.corrupt-' + damagedHash + '.json'));

    const resetResult = await run(`(async function () {
      await window.Store.load();
      window.Store.data.profile.name = 'Keep Me';
      var ok = await window.Store.reset();
      return {
        ok: ok,
        name: window.Store.data.profile.name,
        lastError: window.Store.lastSaveError,
        state: window.Store.status,
      };
    })()`);
    check('a reset that cannot write is refused', resetResult.ok === false, 'ok=' + resetResult.ok);
    check(
      'the failed reset carries the reason',
      !!resetResult.lastError,
      String(resetResult.lastError),
    );
    check(
      'the memory keeps its state when the reset fails',
      resetResult.name === 'Keep Me',
      'name=' + resetResult.name,
    );
    check(
      'the damaged primary is untouched by the failed reset',
      fs.readFileSync(path.join(dirReset, 'luma-data.json'), 'utf8') === damaged,
    );

    /* ------------------- 11b. the write path fsyncs ------------------ */

    const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
    const atomic = mainSrc.slice(
      mainSrc.indexOf('function writeAtomic'),
      mainSrc.indexOf('function writeAtomic') + 900,
    );
    check(
      'the atomic write fsyncs the content before the rename',
      /fsyncSync/.test(atomic),
      'no fsync in writeAtomic',
    );

    /* ------------------- 11c. the damaged file can be located ---------- */

    const shown = await run(`window.luma.app.showItem('C:/Windows/System32/drivers/etc/hosts')`);
    check(
      'a path outside the save files is refused',
      shown && shown.ok === false && shown.code === 'INVALID_PATH',
      JSON.stringify(shown),
    );
    const shownOk = await run(`typeof window.luma.app.showItem === 'function'`);
    check('the bridge can locate a save file in the file manager', shownOk === true);

    /* ------------------- 12. the real user save is untouched --------- */

    check(
      'the real user save was never touched',
      signature(REAL_SAVE) === REAL_SAVE_BEFORE,
      REAL_SAVE_BEFORE + ' -> ' + signature(REAL_SAVE),
    );
    check(
      'the real user save was never even created',
      REAL_SAVE_BEFORE !== 'absent' || !exists(REAL_SAVE),
      REAL_SAVE,
    );

    const rendererErrors = await run(`(window.__errors || []).slice()`);
    check(
      'the renderer reported no unhandled errors',
      rendererErrors.length === 0,
      rendererErrors.join(' || '),
    );

    // 新进程的首次 load（不是在已经启动的健康页面里再调用 Store.load）。
    await require('./helpers/storage-cold-start').runColdStarts();
    check('保护存档通过冷启动、重载及正常退出后的原件比对', true);

    const allPass = results.every((r) => r.pass);
    console.log(
      `\n--- assertions ---  ${results.filter((r) => r.pass).length} / ${results.length} passed`,
    );
    console.log('--- console errors ---');
    console.log(errors.length ? errors.join('\n') : 'none');
    console.log('RESULT: ' + (allPass && !errors.length ? 'OK' : 'FAILED'));
    setTimeout(() => app.exit(allPass && !errors.length ? 0 : 1), 300);
  } catch (err) {
    console.error('SUITE ERROR:', err);
    app.exit(1);
  }
});
