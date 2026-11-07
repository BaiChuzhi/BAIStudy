'use strict';

/**
 * storage-contract.js — executable proof of the P0 storage contract.
 *
 * Implements the verification section of
 * docs/decisions/ADR-001-storage-versioned-migration.md
 *
 * It drives the REAL main.js (with the `electron` module stubbed out) and the
 * REAL renderer store.js (with a fake `window`), so what is tested is the code
 * that ships — not a copy of it.
 *
 * Run:  node test/storage-contract.js
 * Exit: 0 = every invariant holds, 1 = at least one invariant is broken.
 *
 * No third-party dependency. Plain Node.
 */

const Module = require('module');
const path = require('path');
const fs = require('fs');
const os = require('os');

const ROOT = path.join(__dirname, '..');

/* ------------------------------------------------------------------ */
/* tiny assertion harness                                              */
/* ------------------------------------------------------------------ */

let passed = 0;
const failures = [];

function check(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log('  PASS  ' + name);
  } else {
    failures.push(name + (detail ? '  -> ' + detail : ''));
    console.log('  FAIL  ' + name + (detail ? '  -> ' + detail : ''));
  }
}

function section(title) {
  console.log('\n=== ' + title + ' ===');
}

/* ------------------------------------------------------------------ */
/* stub the electron module so main.js can be required outside Electron */
/* ------------------------------------------------------------------ */

const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-contract-'));
const handlers = {};

const fakeElectron = {
  app: {
    getPath: (n) => (n === 'userData' ? userDir : os.tmpdir()),
    getVersion: () => '2.0.0',
    whenReady: () => new Promise(() => {}),
    on: () => {},
    requestSingleInstanceLock: () => true,
    setAppUserModelId: () => {},
  },
  BrowserWindow: class { constructor() {} static getAllWindows() { return []; } },
  Menu: { setApplicationMenu: () => {} },
  ipcMain: { handle: (ch, fn) => { handlers[ch] = fn; }, on: () => {} },
  globalShortcut: { register: () => true, unregister: () => {} },
  nativeImage: {}, shell: {}, dialog: {},
};

const origLoad = Module._load;
Module._load = function (request) {
  if (request === 'electron') return fakeElectron;
  return origLoad.apply(this, arguments);
};

require(path.join(ROOT, 'main.js'));

const dataFile = path.join(userDir, 'luma-data.json');
const mLoad = () => handlers['store:load']();
const mSave = (payload) => handlers['store:save'](null, payload);

const readIfExists = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (_) { return null; } };
const listFiles = () => fs.readdirSync(userDir);
const anyFileContains = (needle) => listFiles().some((f) => {
  const c = readIfExists(path.join(userDir, f));
  return c !== null && c.indexOf(needle) >= 0;
});

/* ------------------------------------------------------------------ */
/* PART 1 — main process                                               */
/* ------------------------------------------------------------------ */

section('T1/T2/T3 — damaged files are reported as corrupt, not as missing');

fs.writeFileSync(dataFile, '{"decks":[{"id":"x"}], TRUNCATED', 'utf8');
let res = mLoad();
check('truncated JSON -> status corrupt', res.status === 'corrupt', res.status);
check('truncated JSON -> data is null', res.data === null);
check('truncated JSON -> error is filled', !!res.error);
check('truncated JSON -> the bytes are archived', !!res.corruptPath && fs.existsSync(res.corruptPath));
check('truncated JSON -> the primary is untouched', readIfExists(dataFile).indexOf('TRUNCATED') >= 0);

fs.writeFileSync(dataFile, '[]', 'utf8');
res = mLoad();
check('JSON array root -> status corrupt', res.status === 'corrupt', res.status);
fs.writeFileSync(dataFile, 'null', 'utf8');
res = mLoad();
check('JSON null root -> status corrupt', res.status === 'corrupt', res.status);
fs.writeFileSync(dataFile, '42', 'utf8');
res = mLoad();
check('JSON number root -> status corrupt', res.status === 'corrupt', res.status);
fs.writeFileSync(dataFile, '', 'utf8');
res = mLoad();
check('empty file -> status corrupt', res.status === 'corrupt', res.status);

section('T1 — a missing file is missing, not corrupt');
try { fs.unlinkSync(dataFile); } catch (_) {}
res = mLoad();
check('no file -> status missing', res.status === 'missing', res.status);
check('no file -> no error', !res.error);

section('T7/T8 — a usable backup is restored and reported');
fs.writeFileSync(dataFile, JSON.stringify({ version: 2, decks: [{ id: 'gen0' }], tag: 'gen0' }), 'utf8');
mSave({ version: 2, decks: [{ id: 'gen1' }], tag: 'gen1' });
mSave({ version: 2, decks: [{ id: 'gen2' }], tag: 'gen2' });
fs.writeFileSync(dataFile, '{"broken":', 'utf8');
res = mLoad();
check('damaged primary + good backup -> status ok', res.status === 'ok', res.status);
check('damaged primary + good backup -> recoveredFrom is set', !!res.recoveredFrom);
check('damaged primary + good backup -> the primary holds the backup again',
  !!res.recoveredFrom && readIfExists(dataFile) === readIfExists(res.recoveredFrom));

section('T10 — a damaged file is archived once, never overwritten');
const corruptArchives = () => listFiles().filter((f) => /^luma-data\.corrupt/.test(f));
fs.writeFileSync(dataFile, '{"broken-A":', 'utf8');
mLoad();
const afterFirst = corruptArchives().length;
fs.writeFileSync(dataFile, '{"broken-B":', 'utf8');
mLoad();
const afterSecond = corruptArchives().length;
check('a second, different damage adds an archive instead of replacing the first',
  afterSecond > afterFirst || anyFileContains('broken-A'),
  'archives before=' + afterFirst + ' after=' + afterSecond);
check('the first damaged payload is still on disk', anyFileContains('broken-A'));

section('T11/T12 — the backup ring keeps the newest state AND real history');
fs.writeFileSync(dataFile, JSON.stringify({ version: 2, decks: [], tag: 'gen0' }), 'utf8');
for (let i = 1; i <= 5; i += 1) mSave({ version: 2, decks: [], tag: 'gen' + i });
const backups = listFiles().filter((f) => /^luma-data\.\d+\.json$/.test(f)).sort();
const ring = backups.map((f) => JSON.parse(readIfExists(path.join(userDir, f))).tag);
check('the ring holds at least four generations', backups.length >= 4, backups.join(','));
check('the ring holds the newest committed state (the mirror)', ring.indexOf('gen5') >= 0, ring.join(','));
check('the ring holds three older generations',
  ['gen4', 'gen3', 'gen2'].every((t) => ring.indexOf(t) >= 0), ring.join(','));
check('the ring has no duplicate generation', new Set(ring).size === ring.length, ring.join(','));

section('T11 — the newest state survives damage to the live file');
{
  // This is the property that decides the backup semantics: a user who
  // breaks the file by hand must not lose their LAST action.
  fs.writeFileSync(dataFile, JSON.stringify({ version: 2, decks: [], tag: 'gen5' }), 'utf8');
  fs.writeFileSync(dataFile, '{"user edited this and broke it":', 'utf8');
  const r = mLoad();
  check('the damaged file is restored from a backup', !!r.recoveredFrom, JSON.stringify(r.recoveredFrom));
  const restored = JSON.parse(readIfExists(dataFile));
  check('the restored save holds the LAST committed state, not an older one',
    restored && restored.tag === 'gen5', 'tag=' + (restored && restored.tag));
  check('the damaged bytes are still kept', anyFileContains('broke it'));
}

section('T14/T15/T16/T17 — the write path refuses bad payloads');
const probe = (label, payload, expectFail) => {
  const before = readIfExists(dataFile);
  const r = mSave(payload);
  const rejected = r.ok !== true;
  const diskUntouched = readIfExists(dataFile) === before;
  check(label + (expectFail ? ' -> rejected' : ' -> accepted'),
    rejected === expectFail, JSON.stringify({ ok: r.ok, error: r.error }));
  if (expectFail) check(label + ' -> the disk is untouched', diskUntouched);
};
probe('payload is an array', [1, 2, 3], true);
probe('payload is null', null, true);
probe('payload has no version', { decks: [] }, true);
probe('payload version is a string', { version: '2' }, true);
probe('payload version is 1.5', { version: 1.5 }, true);
probe('payload version is 0', { version: 0 }, true);
probe('payload version is negative', { version: -3 }, true);
probe('payload carries __proto__', JSON.parse('{"version":2,"__proto__":{"polluted":true}}'), true);

section('T18 — a write failure leaves the primary alone');
{
  const before = readIfExists(dataFile);
  const realWrite = fs.writeFileSync;
  fs.writeFileSync = function () { throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' }); };
  let r = null;
  try { r = mSave({ version: 2, decks: [], tag: 'should-not-land' }); } finally { fs.writeFileSync = realWrite; }
  check('a failing write reports ok=false', r && r.ok === false, JSON.stringify(r));
  check('a failing write leaves the primary byte-identical', readIfExists(dataFile) === before);
  const ringIntact = backups.every((f) => fs.existsSync(path.join(userDir, f)));
  check('a failing write does not destroy the backup ring', ringIntact);
}

section('T6 — an oversized file is refused without being parsed');
{
  const src = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const readFn = src.slice(src.indexOf('function readJsonFile'), src.indexOf('function readJsonFile') + 1200);
  check('the read path checks the size before parsing', /statSync/.test(readFn) || /MAX_STORE_BYTES/.test(readFn),
    'no size guard found in readJsonFile');
}

section('IPC surface');
check('store:load exists', typeof handlers['store:load'] === 'function');
check('store:save exists', typeof handlers['store:save'] === 'function');
check('store:path exists', typeof handlers['store:path'] === 'function');
check('store:backups exists (so the user can pick a backup)', typeof handlers['store:backups'] === 'function');
check('store:restore exists (so the user can restore a backup)', typeof handlers['store:restore'] === 'function');

{
  // The preload bridge is what the renderer can actually reach: a handler in
  // the main process that no bridge exposes is dead code.
  const preload = fs.readFileSync(path.join(ROOT, 'preload.js'), 'utf8');
  check('the preload bridge exposes store:backups', /store:backups/.test(preload),
    'preload.js has no store:backups bridge');
  check('the preload bridge exposes store:restore', /store:restore/.test(preload),
    'preload.js has no store:restore bridge');
  check('the preload bridge keeps store:load / store:save / store:path',
    /store:load/.test(preload) && /store:save/.test(preload) && /store:path/.test(preload));
}

/* ------------------------------------------------------------------ */
/* PART 2 — renderer store.js                                          */
/* ------------------------------------------------------------------ */

section('T30/T35 — the renderer protects a damaged save');

// Reuse the QA unit-test harness so there is one realm, not two: the domain
// layer is browser code, and the VM context keeps it off Node's globals.
const { loadDomain } = require('./unit/helpers/load-domain.js');

/**
 * A store realm whose save bridge can be made to fail, and which records
 * every payload that actually reaches the disk.
 */
function storeRealm(loaded) {
  const ctx = loadDomain(['srs.js', 'store.js'], { loaded, now: 1700000000000 });
  const sent = [];
  const toasts = [];
  ctx.window.UI = { toast: (m, k) => toasts.push(String(m).slice(0, 90) + ' [' + k + ']') };
  ctx.window.Luma = { bus: { emit: () => {}, on: () => {} } };
  ctx.window.luma.store.save = async (d) => {
    sent.push(d);
    return ctx.__saveResult || { ok: true, path: 'x' };
  };
  return { ctx, sent, toasts };
}

(async function () {
  // 7a — a damaged save must not be overwritten by the seed
  {
    const { ctx, sent, toasts } = storeRealm({
      status: 'corrupt', data: null, error: 'invalid JSON',
      recoveredFrom: '', corruptPath: path.join(userDir, 'luma-data.corrupt.json'),
    });
    const Store = ctx.window.Store;
    await Store.load();
    check('a corrupt load is reported as corrupt', String(Store.loadState) === 'corrupt', String(Store.loadState));
    check('a corrupt load blocks writing', Store.writeBlocked === true, String(Store.writeBlocked));
    check('a corrupt load still renders a usable shape', Array.isArray(Store.data.decks) && Store.data.decks.length > 0);
    check('a corrupt load does not ask the user to onboard (onboarding writes)',
      Store.data.profile.onboarded === true, 'onboarded=' + Store.data.profile.onboarded);
    const ok = await Store.save(true);
    check('a corrupt load refuses to write', ok === false, 'save() returned ' + ok);
    check('a corrupt load sends nothing to the disk', sent.length === 0, sent.length + ' payloads sent');
    check('a corrupt load tells the user', toasts.length > 0);
  }

  // 7b — a save from a newer build must not be rewritten by this build
  {
    const { ctx, sent } = storeRealm({
      status: 'ok', data: { version: 999, decks: [{ id: 'new' }], futureField: 'keep-me' },
      error: '', recoveredFrom: '',
    });
    const Store = ctx.window.Store;
    await Store.load();
    const future = String(Store.loadState) === 'future';
    check('a save from a newer build is detected', future, 'loadState=' + Store.loadState);
    check('a save from a newer build blocks writing', future ? Store.writeBlocked === true : true,
      'writeBlocked=' + Store.writeBlocked);
    await Store.save(true);
    check('a save from a newer build is not written back',
      future ? sent.length === 0 : true,
      sent.length + ' payloads sent');
  }

  // 7c — a structurally broken save must not fall back to the seed silently
  {
    const { ctx } = storeRealm({
      status: 'ok', data: { version: 2, decks: 'oops', sessions: [], daily: {}, notes: {}, moods: {} },
      error: '', recoveredFrom: '',
    });
    const Store = ctx.window.Store;
    await Store.load();
    check('decks of the wrong type is treated as damage', String(Store.loadState) === 'corrupt', String(Store.loadState));
    check('decks of the wrong type blocks writing', Store.writeBlocked === true, String(Store.writeBlocked));
  }

  // 7d — a failing save must be visible to the user
  {
    const { ctx, toasts } = storeRealm({ status: 'ok', data: { version: 2, decks: [] }, error: '', recoveredFrom: '' });
    ctx.__saveResult = { ok: false, error: 'ENOSPC: no space left on device' };
    const Store = ctx.window.Store;
    await Store.load();
    const ok = await Store.save(true);
    check('a failing save returns false', ok === false, String(ok));
    check('a failing save raises a toast', toasts.length > 0, toasts.join(' | '));
    check('the last save error is readable from the API', !!Store.lastSaveError, String(Store.lastSaveError));
    check('the save state is observable', !!Store.saveState, String(Store.saveState));
  }

  // 7e — the user-facing messages must go through i18n
  {
    const i18n = fs.readFileSync(path.join(ROOT, 'renderer/js/core/i18n.js'), 'utf8');
    const hasKeys = /store\.|saveFailed|corrupt|damaged|recovered/i.test(i18n);
    check('the storage messages have i18n keys in en and zh', hasKeys,
      'no storage-related key found in renderer/js/core/i18n.js');
    const storeSrc = fs.readFileSync(path.join(ROOT, 'renderer/js/domain/store.js'), 'utf8');
    const hardCoded = /notify\(\s*['"][A-Z]/.test(storeSrc);
    check('store.js does not hard-code user-facing English', !hardCoded,
      'store.js calls notify() with a literal English string');
  }

  // 7f — the recovery state must reach the shell
  {
    const appSrc = fs.readFileSync(path.join(ROOT, 'renderer/js/app.js'), 'utf8');
    const html = fs.readFileSync(path.join(ROOT, 'renderer/index.html'), 'utf8');
    check('the shell renders a persistent banner for storage problems',
      /shell-banner|save-banner|store-banner/.test(appSrc + html),
      'no banner element or handler found');
    check('the shell reacts to the store status', /Store\.(status|recovery)/.test(appSrc),
      'app.js never reads Store.status / Store.recovery');
  }

  /* ---------------------------------------------------------------- */
  console.log('\n---------------------------------------------');
  console.log('passed: ' + passed + '   failed: ' + failures.length);
  if (failures.length) {
    console.log('\nfailures:');
    failures.forEach((f) => console.log('  - ' + f));
  }
  console.log('---------------------------------------------');
  process.exit(failures.length ? 1 : 0);
})();
