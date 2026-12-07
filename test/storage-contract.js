'use strict';

/**
 * storage-contract.js — executable proof of the P0 storage contract.
 *
 * ============================================================================
 * THIS FILE IS THE MECHANICAL EXECUTOR OF ADR-003 §6 (and ADR-001).
 * Changing an assertion in here is changing the ACCEPTANCE CRITERIA, not
 * changing a test. If a check in this file does not match the behaviour you
 * want, the ADR has to change first — with its own review — and only then
 * does this file follow.
 *
 * In particular: do NOT relax an assertion here to make the current
 * implementation pass. A gate that is loosened to fit the code is no longer
 * a gate. When an implementation and this file disagree, the file is right
 * until the ADR says otherwise.
 * ============================================================================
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
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');

/* ------------------------------------------------------------------ */
/* tiny assertion harness                                              */
/* ------------------------------------------------------------------ */

let passed = 0;
const failures = [];
const pending = [];

/**
 * One assertion.
 *
 * `opts.pending` marks an ACCEPTANCE LINE for work that is not implemented
 * yet. A pending line is reported loudly — never silently skipped — but it
 * does not fail the build, because it describes the future, not a
 * regression. Everything else is a hard failure.
 */
function check(name, condition, detail, opts) {
  const isPending = Boolean(opts && opts.pending);
  if (condition) {
    passed += 1;
    console.log('  PASS  ' + name);
    return;
  }
  if (isPending) {
    pending.push(name + (detail ? '  -> ' + detail : ''));
    console.log('  PENDING  ' + name + (detail ? '  -> ' + detail : ''));
    return;
  }
  failures.push(name + (detail ? '  -> ' + detail : ''));
  console.log('  FAIL  ' + name + (detail ? '  -> ' + detail : ''));
}

function section(title) {
  console.log('\n=== ' + title + ' ===');
}

/* ------------------------------------------------------------------ */
/* stub the electron module so main.js can be required outside Electron */
/* ------------------------------------------------------------------ */

let userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-contract-'));
let dataFile = path.join(userDir, 'luma-data.json');
// main.js resolves app.getPath('userData') lazily, so pointing the fake
// electron module at a fresh directory gives a scenario a clean profile
// (no leftover backups) without reloading main.js.
const freshProfile = () => {
  userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-contract-'));
  dataFile = path.join(userDir, 'luma-data.json');
  return userDir;
};
const handlers = {};

/**
 * The caller identity the IPC layer checks.
 *
 * main.js refuses any channel that does not come from the app's own top-level
 * page, so a scenario that drives a handler directly has to say who is
 * calling. `trusted` is what the real renderer looks like; the other builders
 * below are the shapes the check exists to reject.
 */
const senderStub = { id: 'renderer' };
const fakeWindow = { webContents: senderStub, isDestroyed: () => false };
const appEntry = require('url').pathToFileURL(path.join(ROOT, 'renderer', 'index.html')).href;

const trusted = () => ({
  sender: senderStub,
  senderFrame: { parent: null, url: appEntry },
});
const fromIframe = () => ({
  sender: senderStub,
  senderFrame: { parent: { url: appEntry }, url: appEntry },
});
const fromOtherPage = () => ({
  sender: senderStub,
  senderFrame: { parent: null, url: 'https://example.com/evil.html' },
});
const fromOtherWindow = () => ({
  sender: { id: 'other' },
  senderFrame: { parent: null, url: appEntry },
});

const fakeElectron = {
  app: {
    getPath: (n) => (n === 'userData' ? userDir : os.tmpdir()),
    getVersion: () => '2.0.0',
    whenReady: () => new Promise(() => {}),
    on: () => {},
    requestSingleInstanceLock: () => true,
    setAppUserModelId: () => {},
  },
  BrowserWindow: class {
    static getAllWindows() {
      return [fakeWindow];
    }
  },
  Menu: { setApplicationMenu: () => {} },
  ipcMain: {
    handle: (ch, fn) => {
      handlers[ch] = fn;
    },
    on: () => {},
  },
  globalShortcut: { register: () => true, unregister: () => {} },
  nativeImage: {},
  shell: {},
  dialog: {},
};

const origLoad = Module._load;

/**
 * A test double for `fs`, used ONLY by main.js.
 *
 * Some failures cannot be produced by poking at the filesystem: a full disk
 * or a read-only directory is hard to stage, and on Windows a directory
 * cannot be made read-only in a way that blocks writes. This double lets a
 * scenario make ONE operation fail — "the archive cannot be written" — and
 * nothing else, so the assertion is about the code's reaction and not about
 * the host's permissions.
 */
let failArchiveWrites = false;
const fsDouble = Object.create(fs);
const archiveWriteFailure = (file) => {
  if (failArchiveWrites && /luma-data\.corrupt-/.test(String(file))) {
    const err = new Error('ENOSPC: no space left on device');
    err.code = 'ENOSPC';
    throw err;
  }
};
fsDouble.writeFileSync = function (file, data, opts) {
  archiveWriteFailure(file);
  return fs.writeFileSync(file, data, opts);
};
// An atomic archive write opens the temp file first and writes through the
// resulting descriptor, so patching writeFileSync alone no longer reaches it.
// The open is intercepted too, keeping this scenario exactly one failing
// operation (the archive write) and nothing else.
fsDouble.openSync = function (file) {
  archiveWriteFailure(file);
  return fs.openSync.apply(fs, arguments);
};

Module._load = function (request, parent) {
  if (request === 'electron') return fakeElectron;
  if (request === 'fs' && parent && /main\.js$/.test(parent.filename || '')) return fsDouble;
  return origLoad.apply(this, arguments);
};

require(path.join(ROOT, 'main.js'));

const mLoad = () => handlers['store:load'](trusted());
const mSave = (payload) => handlers['store:save'](trusted(), payload);

const readIfExists = (p) => {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch (_) {
    return null;
  }
};
const listFiles = () => fs.readdirSync(userDir);
const anyFileContains = (needle) =>
  listFiles().some((f) => {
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
check(
  'truncated JSON -> the bytes are archived',
  !!res.corruptPath && fs.existsSync(res.corruptPath),
);
check(
  'truncated JSON -> the primary is untouched',
  readIfExists(dataFile).indexOf('TRUNCATED') >= 0,
);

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
try {
  fs.unlinkSync(dataFile);
} catch (_) {}
res = mLoad();
check('no file -> status missing', res.status === 'missing', res.status);
check('no file -> no error', !res.error);

section('T7/T8 — a usable backup is restored and reported');
fs.writeFileSync(
  dataFile,
  JSON.stringify({ version: 2, decks: [{ id: 'gen0' }], tag: 'gen0' }),
  'utf8',
);
mSave({ version: 2, decks: [{ id: 'gen1' }], tag: 'gen1' });
mSave({ version: 2, decks: [{ id: 'gen2' }], tag: 'gen2' });
fs.writeFileSync(dataFile, '{"broken":', 'utf8');
res = mLoad();
check('damaged primary + good backup -> status ok', res.status === 'ok', res.status);
check('damaged primary + good backup -> recoveredFrom is set', !!res.recoveredFrom);
check(
  'damaged primary + good backup -> the primary holds the backup again',
  !!res.recoveredFrom && readIfExists(dataFile) === readIfExists(res.recoveredFrom),
);

section('T8 — a damaged backup is skipped and the next usable one is taken');
{
  // T7 covers "the first backup is good". T8 is the harder case: the newest
  // backup is damaged too, and the recovery must walk past it instead of
  // giving up on the first thing it finds.
  freshProfile();
  fs.writeFileSync(dataFile, JSON.stringify({ version: 2, decks: [], tag: 'gen0' }), 'utf8');
  mSave({ version: 2, decks: [], tag: 'gen1' });
  mSave({ version: 2, decks: [], tag: 'gen2' });
  mSave({ version: 2, decks: [], tag: 'gen3' });
  // the newest backup is damaged on purpose
  fs.writeFileSync(path.join(userDir, 'luma-data.1.json'), '{"broken backup":', 'utf8');
  fs.writeFileSync(dataFile, '{"broken primary":', 'utf8');

  const r = mLoad();
  check('a damaged backup is skipped, an older one is used', r.status === 'ok', r.status);
  check(
    'the restore did not come from the damaged backup',
    !!r.recoveredFrom && !/luma-data\.1\.json$/.test(r.recoveredFrom),
    r.recoveredFrom,
  );
  const restored = JSON.parse(readIfExists(dataFile));
  check(
    'the restored save is a usable generation',
    restored && typeof restored.tag === 'string',
    'tag=' + (restored && restored.tag),
  );
}

section('T8 — a parseable backup with the wrong shape is skipped, not restored');
{
  // "It parses" is not "this build can load it". A backup whose `decks` is a
  // string is valid JSON and still unusable: restoring it over an older
  // healthy generation would trade the user's progress for a save the
  // renderer refuses.
  freshProfile();
  fs.writeFileSync(dataFile, JSON.stringify({ version: 2, decks: [], tag: 'gen0' }), 'utf8');
  mSave({ version: 2, decks: [], tag: 'gen1' });
  mSave({ version: 2, decks: [], tag: 'gen2' });
  mSave({ version: 2, decks: [], tag: 'gen3' });
  fs.writeFileSync(
    path.join(userDir, 'luma-data.1.json'),
    JSON.stringify({ version: 2, decks: 'oops', tag: 'bad-shape' }),
    'utf8',
  );
  fs.writeFileSync(dataFile, '{"broken primary":', 'utf8');

  const r = mLoad();
  check('a wrongly shaped backup is skipped, an older one is used', r.status === 'ok', r.status);
  check(
    'the restore did not come from the wrongly shaped backup',
    !!r.recoveredFrom && !/luma-data\.1\.json$/.test(r.recoveredFrom),
    r.recoveredFrom,
  );
  const restored = JSON.parse(readIfExists(dataFile));
  check(
    'the restored save is not the wrongly shaped one',
    restored && restored.tag !== 'bad-shape',
    'tag=' + (restored && restored.tag),
  );
}

section('T8 — a backup from a newer build is never restored over the primary');
{
  freshProfile();
  fs.writeFileSync(dataFile, JSON.stringify({ version: 2, decks: [], tag: 'gen0' }), 'utf8');
  mSave({ version: 2, decks: [], tag: 'gen1' });
  mSave({ version: 2, decks: [], tag: 'gen2' });
  fs.writeFileSync(
    path.join(userDir, 'luma-data.1.json'),
    JSON.stringify({ version: 99, decks: [], tag: 'future' }),
    'utf8',
  );
  fs.writeFileSync(dataFile, '{"broken primary":', 'utf8');

  const r = mLoad();
  check('a future backup is skipped', r.status === 'ok', r.status);
  check(
    'the restore did not come from the future backup',
    !!r.recoveredFrom && !/luma-data\.1\.json$/.test(r.recoveredFrom),
    r.recoveredFrom,
  );
  const restored = JSON.parse(readIfExists(dataFile));
  check(
    'the primary does not hold the future save',
    restored && restored.tag !== 'future',
    'tag=' + (restored && restored.tag),
  );

  // The list has to say WHY a candidate cannot be used: "incompatible" and
  // "damaged" are different problems with different answers.
  const listed = handlers['store:backups'](trusted()).find((b) =>
    /luma-data\.1\.json$/.test(b.path),
  );
  check(
    'the future backup is listed as unusable',
    listed && listed.valid === false,
    'listed=' + !!listed,
  );
  check(
    'the future backup is labelled incompatible, not merely invalid',
    listed && listed.code === 'FUTURE_SCHEMA',
    listed && listed.code,
  );
  check(
    'the healthy backup is still listed as usable',
    handlers['store:backups'](trusted()).some((b) => b.kind === 'backup' && b.valid === true),
  );
}

section('T1 — a deleted primary is recovered from the ring, not treated as a first run');
{
  // "The file is gone" and "this user is new" are different events. Reporting
  // the first as the second makes the renderer seed a fresh save, and the
  // next write rotates the real progress out of the ring.
  freshProfile();
  fs.writeFileSync(
    dataFile,
    JSON.stringify({ version: 2, decks: [{ id: 'keep-me' }], tag: 'gen0' }),
    'utf8',
  );
  mSave({ version: 2, decks: [{ id: 'keep-me' }], tag: 'gen1' });
  mSave({ version: 2, decks: [{ id: 'keep-me' }], tag: 'gen2' });
  fs.unlinkSync(dataFile);

  const r = mLoad();
  check('deleted primary + healthy backup -> status ok', r.status === 'ok', r.status);
  check('deleted primary -> recoveredFrom is set', !!r.recoveredFrom, r.recoveredFrom);
  check(
    'deleted primary -> the progress is back on disk',
    (readIfExists(dataFile) || '').indexOf('keep-me') >= 0,
  );
  check(
    'deleted primary -> the backup it came from is still there',
    !!r.recoveredFrom && fs.existsSync(r.recoveredFrom),
    r.recoveredFrom,
  );
}

section('T1 — unusable backup material is not enough to look like a first run with progress');
{
  freshProfile();
  fs.writeFileSync(path.join(userDir, 'luma-data.1.json'), '{"broken":', 'utf8');
  fs.writeFileSync(
    path.join(userDir, 'luma-data.2.json'),
    JSON.stringify({ version: 2, decks: 'oops' }),
    'utf8',
  );
  fs.writeFileSync(
    path.join(userDir, 'luma-data.3.json'),
    JSON.stringify({ version: 99, decks: [] }),
    'utf8',
  );

  const r = mLoad();
  check('only unusable backups -> status missing', r.status === 'missing', r.status);
  check('only unusable backups -> no primary is invented', !fs.existsSync(dataFile));
  check(
    'only unusable backups -> nothing claims to have been recovered',
    !r.recoveredFrom,
    r.recoveredFrom,
  );
}

section('T1 — with no save material at all it is still a first run');
{
  freshProfile();
  const r = mLoad();
  check('no primary and no backup -> status missing', r.status === 'missing', r.status);
  check('no primary and no backup -> no error', !r.error);
}

section('T35 — only the app window may touch the save or the database');
{
  // The preload bridge decides what a caller MAY do; these checks are about
  // WHO is calling. An iframe, a navigated page and a second window all reach
  // the same ipcRenderer with the same privileges as the app itself.
  freshProfile();
  fs.writeFileSync(
    dataFile,
    JSON.stringify({ version: 2, decks: [{ id: 'keep' }], tag: 'gen0' }),
    'utf8',
  );
  mSave({ version: 2, decks: [{ id: 'keep' }], tag: 'gen1' });
  const before = readIfExists(dataFile);
  const filesBefore = listFiles().sort().join(',');

  const refused = (fn) => {
    try {
      fn();
      return null;
    } catch (err) {
      return err;
    }
  };

  for (const [label, event] of [
    ['an iframe', fromIframe()],
    ['a navigated page', fromOtherPage()],
    ['another window', fromOtherWindow()],
    ['no sender at all', undefined],
  ]) {
    const err = refused(() =>
      handlers['store:save'](event, { version: 2, decks: [], tag: 'evil' }),
    );
    check(`${label} cannot save`, !!err && err.code === 'UNTRUSTED_SENDER', err && err.code);

    const loadErr = refused(() => handlers['store:load'](event));
    check(
      `${label} cannot read the save`,
      !!loadErr && loadErr.code === 'UNTRUSTED_SENDER',
      loadErr && loadErr.code,
    );

    const restoreErr = refused(() =>
      handlers['store:restore'](event, path.join(userDir, 'luma-data.1.json')),
    );
    check(
      `${label} cannot restore`,
      !!restoreErr && restoreErr.code === 'UNTRUSTED_SENDER',
      restoreErr && restoreErr.code,
    );

    const resetErr = refused(() => handlers['store:reset'](event, { version: 2, decks: [] }));
    check(
      `${label} cannot reset`,
      !!resetErr && resetErr.code === 'UNTRUSTED_SENDER',
      resetErr && resetErr.code,
    );
  }

  check(
    'a refused save leaves the primary byte-for-byte unchanged',
    readIfExists(dataFile) === before,
  );
  check(
    'a refused call creates no file at all',
    listFiles().sort().join(',') === filesBefore,
    listFiles().sort().join(','),
  );

  // The database channels go through the same wrapper, so a refused call must
  // come back as the channel's own error shape rather than a driver message.
  const dbRefused = refused(() => handlers['db:status'](fromIframe()));
  check(
    'an iframe cannot reach the database',
    !!dbRefused && dbRefused.code === 'UNTRUSTED_SENDER',
    dbRefused && dbRefused.code,
  );

  // And the app itself is still allowed to work.
  const okSave = handlers['store:save'](trusted(), {
    version: 2,
    decks: [{ id: 'keep' }],
    tag: 'gen2',
  });
  check('the app window can still save', okSave && okSave.ok === true, JSON.stringify(okSave));
  check('the app window can still read', handlers['store:load'](trusted()).status === 'ok');
}

section('T35 — a refused sync call answers instead of writing');
{
  // store:flush is the blocking channel used when the window closes. A refusal
  // there cannot throw — the renderer is waiting for a value — so it has to
  // come back as a failed write.
  freshProfile();
  const events = [];
  const fakeIpcOn = (channel, fn) => events.push({ channel, fn });
  const refusal = fakeIpcOn; // the double below drives the registered handler

  // Re-register is not possible here (main.js already registered), so the
  // behaviour is asserted through the exported checker instead.
  const { ipc } = require(path.join(ROOT, 'main.js'));
  check('an iframe is not a trusted sender', ipc.trustedSender(fromIframe()) === false);
  check('a navigated page is not a trusted sender', ipc.trustedSender(fromOtherPage()) === false);
  check('another window is not a trusted sender', ipc.trustedSender(fromOtherWindow()) === false);
  check('no sender is not a trusted sender', ipc.trustedSender(undefined) === false);
  check('the app window is a trusted sender', ipc.trustedSender(trusted()) === true);
  check(
    'the app entry is recognised with a hash route',
    ipc.isAppEntry(appEntry + '#/dictation') === true,
  );
  check(
    'a file URL from somewhere else is not the app entry',
    ipc.isAppEntry('file:///C:/Windows/System32/evil.html') === false,
  );
  void refusal;
}

section('T10 — a damaged file is archived once, never overwritten');
const corruptArchives = () => listFiles().filter((f) => /^luma-data\.corrupt/.test(f));
fs.writeFileSync(dataFile, '{"broken-A":', 'utf8');
mLoad();
const afterFirst = corruptArchives().length;
fs.writeFileSync(dataFile, '{"broken-B":', 'utf8');
mLoad();
const afterSecond = corruptArchives().length;
check(
  'a second, different damage adds an archive instead of replacing the first',
  afterSecond > afterFirst || anyFileContains('broken-A'),
  'archives before=' + afterFirst + ' after=' + afterSecond,
);
check('the first damaged payload is still on disk', anyFileContains('broken-A'));

section('T10 — archiving the SAME damage twice is idempotent');
{
  freshProfile();
  const same = '{"same damage every time":';
  fs.writeFileSync(dataFile, same, 'utf8');
  mLoad();
  const once = corruptArchives().length;
  fs.writeFileSync(dataFile, same, 'utf8');
  mLoad();
  const twice = corruptArchives().length;
  check(
    'the same damaged bytes are archived exactly once',
    once === twice && once >= 1,
    'archives after 1st=' + once + ' after 2nd=' + twice,
  );
}

section('02 — 归档成功才恢复，保全实际字节而不是重新编码的文本');
{
  const good = Buffer.from('{ "version": 2, "decks": [], "tag": "usable" }\r\n');
  for (const damaged of [Buffer.alloc(0), Buffer.from([0x7b, 0x22, 0xff, 0, 0x81])]) {
    freshProfile();
    const backup = path.join(userDir, 'luma-data.1.json');
    fs.writeFileSync(dataFile, damaged);
    fs.writeFileSync(backup, good);
    const r = mLoad();
    check('主档有可归档字节时允许从备份恢复', r.status === 'ok' && r.recoveredFrom === backup);
    check(
      '损坏归档与原件逐字节相等',
      !!r.corruptPath && fs.readFileSync(r.corruptPath).equals(damaged),
    );
    check('恢复保留格式和换行，不重新序列化', fs.readFileSync(dataFile).equals(good));
    check('恢复未改动备份', fs.readFileSync(backup).equals(good));
  }
}

section('02 — 读不到的现有主档不是缺档，自动恢复、保存、重置和手工恢复均不能覆盖');
{
  freshProfile();
  const backup = path.join(userDir, 'luma-data.1.json');
  const good = Buffer.from('{"version":2,"tag":"usable"}');
  fs.writeFileSync(backup, good);
  fs.writeFileSync(dataFile, 'keep');
  // 稀疏文件触发真实大小上限，不把整份超大档读入内存。
  const size = require(path.join(ROOT, 'main.js')).storage.MAX_STORE_BYTES + 1;
  fs.truncateSync(dataFile, size);
  const before = fs.statSync(dataFile);
  const r = mLoad();
  check(
    '超限现有主档返回受保护且明确未恢复',
    r.status === 'corrupt' &&
      r.code === 'ARCHIVE_FAILED' &&
      r.data === null &&
      !r.recoveredFrom &&
      !r.corruptPath,
  );
  for (const attempt of [
    mSave({ version: 2 }),
    handlers['store:reset'](trusted(), { version: 2 }),
    handlers['store:restore'](trusted(), backup),
  ]) {
    check('不能保全原件时拒绝替换', attempt.ok === false && attempt.code === 'ARCHIVE_FAILED');
  }
  const after = fs.statSync(dataFile);
  check('超限主档大小和写入时间不变', after.size === size && after.mtimeMs === before.mtimeMs);
  check(
    '备份保留且没有生成新备份或空归档',
    fs.readFileSync(backup).equals(good) && listFiles().length === 2,
  );
  fs.rmSync(userDir, { recursive: true, force: true });
}

section('T18 — store:restore refuses a path outside the profile');
{
  freshProfile();
  fs.writeFileSync(dataFile, JSON.stringify({ version: 2, decks: [], tag: 'good' }), 'utf8');
  const outside = path.join(os.tmpdir(), 'luma-not-ours-' + Date.now() + '.json');
  fs.writeFileSync(outside, JSON.stringify({ version: 2, decks: [], tag: 'hostile' }), 'utf8');
  const before = readIfExists(dataFile);
  const r = handlers['store:restore'](trusted(), outside);
  check('a path outside the profile is refused', r && r.ok === false, JSON.stringify(r));
  check('the primary is untouched by the refused restore', readIfExists(dataFile) === before);
  check(
    'the file outside the profile is untouched',
    readIfExists(outside) === JSON.stringify({ version: 2, decks: [], tag: 'hostile' }),
  );
  try {
    fs.unlinkSync(outside);
  } catch (_) {
    /* nothing to clean up */
  }
}

section('T26 — a migration is written back, and the pre-migration file survives');
{
  // The save that follows a migration must leave the ORIGINAL v1 file in the
  // ring: that is the safety net if the migration itself is wrong.
  freshProfile();
  const v1 = JSON.stringify({ version: 1, decks: [{ id: 'legacy' }], profile: { name: 'Legacy' } });
  fs.writeFileSync(dataFile, v1, 'utf8');
  const r = mLoad();
  check('a v1 file is read', r.status === 'ok', r.status);
  // the renderer migrates and writes back; drive the same write here
  mSave({ version: 3, decks: [{ id: 'legacy' }], profile: { name: 'Legacy' } });
  const onDisk = JSON.parse(readIfExists(dataFile));
  check(
    'the disk now carries the new version',
    onDisk && onDisk.version === 3,
    'version=' + (onDisk && onDisk.version),
  );
  const ringHasV1 = listFiles()
    .filter((f) => /^luma-data\.\d+\.json$/.test(f))
    .some((f) => {
      try {
        return JSON.parse(readIfExists(path.join(userDir, f))).version === 1;
      } catch (_) {
        return false;
      }
    });
  check(
    'the pre-migration file survives in the ring',
    ringHasV1,
    'no v1 generation left in the ring',
  );
}

section('T11/T12 — the backup ring keeps the newest state AND real history');
fs.writeFileSync(dataFile, JSON.stringify({ version: 2, decks: [], tag: 'gen0' }), 'utf8');
for (let i = 1; i <= 5; i += 1) mSave({ version: 2, decks: [], tag: 'gen' + i });
const backups = listFiles()
  .filter((f) => /^luma-data\.\d+\.json$/.test(f))
  .sort();
const ring = backups.map((f) => JSON.parse(readIfExists(path.join(userDir, f))).tag);
check('the ring holds at least four generations', backups.length >= 4, backups.join(','));
check(
  'the ring holds the newest committed state (the mirror)',
  ring.indexOf('gen5') >= 0,
  ring.join(','),
);
check(
  'the ring holds three older generations',
  ['gen4', 'gen3', 'gen2'].every((t) => ring.indexOf(t) >= 0),
  ring.join(','),
);
check('the ring has no duplicate generation', new Set(ring).size === ring.length, ring.join(','));

section('T11 — the newest state survives damage to the live file');
{
  // This is the property that decides the backup semantics: a user who
  // breaks the file by hand must not lose their LAST action.
  fs.writeFileSync(dataFile, JSON.stringify({ version: 2, decks: [], tag: 'gen5' }), 'utf8');
  fs.writeFileSync(dataFile, '{"user edited this and broke it":', 'utf8');
  const r = mLoad();
  check(
    'the damaged file is restored from a backup',
    !!r.recoveredFrom,
    JSON.stringify(r.recoveredFrom),
  );
  const restored = JSON.parse(readIfExists(dataFile));
  check(
    'the restored save holds the LAST committed state, not an older one',
    restored && restored.tag === 'gen5',
    'tag=' + (restored && restored.tag),
  );
  check('the damaged bytes are still kept', anyFileContains('broke it'));
}

section('T14/T15/T16/T17 — the write path refuses bad payloads');
const probe = (label, payload, expectFail) => {
  const before = readIfExists(dataFile);
  const r = mSave(payload);
  const rejected = r.ok !== true;
  const diskUntouched = readIfExists(dataFile) === before;
  check(
    label + (expectFail ? ' -> rejected' : ' -> accepted'),
    rejected === expectFail,
    JSON.stringify({ ok: r.ok, error: r.error }),
  );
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
  fs.writeFileSync = function () {
    throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' });
  };
  let r = null;
  try {
    r = mSave({ version: 2, decks: [], tag: 'should-not-land' });
  } finally {
    fs.writeFileSync = realWrite;
  }
  check('a failing write reports ok=false', r && r.ok === false, JSON.stringify(r));
  check('a failing write leaves the primary byte-identical', readIfExists(dataFile) === before);
  const ringIntact = backups.every((f) => fs.existsSync(path.join(userDir, f)));
  check('a failing write does not destroy the backup ring', ringIntact);
}

section('T6 — an oversized file is refused without being parsed');
{
  const src = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const readFn = src.slice(
    src.indexOf('function readJsonFile'),
    src.indexOf('function readJsonFile') + 1200,
  );
  check(
    'the read path checks the size before parsing',
    /statSync/.test(readFn) || /MAX_STORE_BYTES/.test(readFn),
    'no size guard found in readJsonFile',
  );
}

section('IPC surface');
check('store:load exists', typeof handlers['store:load'] === 'function');
check('store:save exists', typeof handlers['store:save'] === 'function');
check('store:path exists', typeof handlers['store:path'] === 'function');
check(
  'store:backups exists (so the user can pick a backup)',
  typeof handlers['store:backups'] === 'function',
);
check(
  'store:restore exists (so the user can restore a backup)',
  typeof handlers['store:restore'] === 'function',
);

{
  // A channel the main process implements but the preload bridge does not
  // expose is DEAD CODE: the renderer cannot reach it. That has already
  // happened once this round — store:reset, the only "start over" escape
  // hatch out of a protected state — so the gap is now asserted rather than
  // discovered by a user.
  const mainSrc = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
  const preloadSrc = fs.readFileSync(path.join(ROOT, 'preload.js'), 'utf8');
  // Channels are registered through the caller-checked wrappers, so the scan
  // has to know those names too — otherwise it silently finds nothing and the
  // "dead code" check below passes by accident.
  const channels = [
    ...mainSrc.matchAll(/(?:ipcMain\.handle|secureHandle|secureOn)\('(store:[a-z-]+)'/g),
  ].map((m) => m[1]);
  for (const ch of channels) {
    check(
      'the preload bridge exposes ' + ch,
      preloadSrc.indexOf("'" + ch + "'") >= 0,
      'main.js implements ' +
        ch +
        ' but preload.js never invokes it — the renderer cannot reach it',
    );
  }
  check(
    'the main process declares at least the five documented store channels',
    ['store:load', 'store:save', 'store:path', 'store:backups', 'store:restore'].every(
      (c) => channels.indexOf(c) >= 0,
    ),
    channels.join(','),
  );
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
function storeRealm(loaded, opts) {
  const options = opts || {};
  const ctx = loadDomain(['srs.js', 'store.js'], { loaded, now: 1700000000000 });
  const sent = [];
  const toasts = [];
  ctx.window.UI = { toast: (m, k) => toasts.push(String(m).slice(0, 90) + ' [' + k + ']') };
  ctx.window.Luma = { bus: { emit: () => {}, on: () => {} } };
  // the preload bridge now exposes reset(): it is the only path that may
  // replace a damaged primary, so the realm has to mirror it.
  ctx.window.luma.store.reset = async (d) => {
    sent.push(d);
    if (options.realMain) return handlers['store:reset'](trusted(), d);
    return { ok: true, path: 'x' };
  };
  ctx.window.luma.store.save = async (d) => {
    sent.push(d);
    // realMain: let the actual main-process handler decide, so a refusal
    // (WRITE_BLOCKED over a damaged primary) is reproduced here too.
    if (options.realMain) return handlers['store:save'](trusted(), d);
    return ctx.__saveResult || { ok: true, path: 'x' };
  };
  return { ctx, sent, toasts };
}

(async function () {
  // 7a — a damaged save must not be overwritten by the seed
  {
    const { ctx, sent, toasts } = storeRealm({
      status: 'corrupt',
      data: null,
      error: 'invalid JSON',
      recoveredFrom: '',
      corruptPath: path.join(userDir, 'luma-data.corrupt.json'),
    });
    const Store = ctx.window.Store;
    await Store.load();
    check(
      'a corrupt load is reported as corrupt',
      String(Store.loadState) === 'corrupt',
      String(Store.loadState),
    );
    check('a corrupt load blocks writing', Store.writeBlocked === true, String(Store.writeBlocked));
    check(
      'a corrupt load still renders a usable shape',
      Array.isArray(Store.data.decks) && Store.data.decks.length > 0,
    );
    check(
      'a corrupt load does not ask the user to onboard (onboarding writes)',
      Store.data.profile.onboarded === true,
      'onboarded=' + Store.data.profile.onboarded,
    );
    const ok = await Store.save(true);
    check('a corrupt load refuses to write', ok === false, 'save() returned ' + ok);
    check(
      'a corrupt load sends nothing to the disk',
      sent.length === 0,
      sent.length + ' payloads sent',
    );
    check('a corrupt load tells the user', toasts.length > 0);
  }

  // 7b — a save from a newer build must not be rewritten by this build
  {
    const { ctx, sent } = storeRealm({
      status: 'ok',
      data: { version: 999, decks: [{ id: 'new' }], futureField: 'keep-me' },
      error: '',
      recoveredFrom: '',
    });
    const Store = ctx.window.Store;
    await Store.load();
    const future = String(Store.loadState) === 'future';
    check('a save from a newer build is detected', future, 'loadState=' + Store.loadState);
    check(
      'a save from a newer build blocks writing',
      future ? Store.writeBlocked === true : true,
      'writeBlocked=' + Store.writeBlocked,
    );
    await Store.save(true);
    check(
      'a save from a newer build is not written back',
      future ? sent.length === 0 : true,
      sent.length + ' payloads sent',
    );
  }

  // 7c — a structurally broken save must not fall back to the seed silently
  {
    const { ctx } = storeRealm({
      status: 'ok',
      data: { version: 2, decks: 'oops', sessions: [], daily: {}, notes: {}, moods: {} },
      error: '',
      recoveredFrom: '',
    });
    const Store = ctx.window.Store;
    await Store.load();
    check(
      'decks of the wrong type is treated as damage',
      String(Store.loadState) === 'corrupt',
      String(Store.loadState),
    );
    check(
      'decks of the wrong type blocks writing',
      Store.writeBlocked === true,
      String(Store.writeBlocked),
    );
  }

  // 7d — a failing save must be visible to the user
  {
    const { ctx, toasts } = storeRealm({
      status: 'ok',
      data: { version: 2, decks: [] },
      error: '',
      recoveredFrom: '',
    });
    ctx.__saveResult = { ok: false, error: 'ENOSPC: no space left on device' };
    const Store = ctx.window.Store;
    await Store.load();
    const ok = await Store.save(true);
    check('a failing save returns false', ok === false, String(ok));
    check('a failing save raises a toast', toasts.length > 0, toasts.join(' | '));
    check(
      'the last save error is readable from the API',
      !!Store.lastSaveError,
      String(Store.lastSaveError),
    );
    check('the save state is observable', !!Store.saveState, String(Store.saveState));
  }

  // 7g — ADR-001 T25 / T28: the migration chain's own guards
  // (added by QA; these two are the ADR scenarios that were not asserted
  //  anywhere before. They belong here because they are acceptance lines
  //  for work that is still in flight, not yet a green unit assertion.)
  {
    // T25 — a migration that would shrink the deck list must be refused.
    // The chain is exported by reference, so a shrinking step can be
    // injected and the guard can be observed directly.
    const ctx = loadDomain(['srs.js', 'store.js'], { now: 1700000000000 });
    const Store = ctx.window.Store;
    const MIGRATIONS = Store.migrations.MIGRATIONS;
    const original = MIGRATIONS[1];
    let threw = null;
    try {
      MIGRATIONS[1] = (data) => Object.assign({}, data, { decks: (data.decks || []).slice(0, 1) });
      Store.migrations.runMigrations({
        version: 1,
        decks: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      });
    } catch (err) {
      threw = String((err && err.message) || err);
    } finally {
      MIGRATIONS[1] = original;
    }
    check(
      'T25: a migration that would shrink the decks is refused',
      threw !== null,
      'runMigrations accepted a migration that drops decks',
    );
    check(
      'T25: the refusal names the problem',
      threw !== null && /deck/i.test(threw),
      threw === null ? 'no error was raised' : threw,
    );
  }

  {
    // T28 — programs.version is a second source of truth and must go away:
    // the v1->v2 migration deletes it and ensure() must not bring it back.
    const ctx = loadDomain(['srs.js', 'store.js', 'programs.js'], {
      now: 1700000000000,
      loaded: { version: 1, programs: { version: 1, credentials: [] } },
    });
    const Store = ctx.window.Store;
    await Store.load();
    const afterMigration = ctx.window.Programs.ensure();
    check(
      'T28: the slice version is deleted by the migration',
      afterMigration.version === undefined,
      'programs.version=' + JSON.stringify(afterMigration.version),
    );
    check(
      'T28: ensure() does not resurrect the slice version',
      afterMigration.version === undefined,
      'ensure() re-created programs.version=' + JSON.stringify(afterMigration.version),
    );
  }

  // 7h — QA-006: the damaged scene must survive a save attempt
  //
  // THE INVARIANT, STATED PRECISELY
  // The damaged bytes are the only evidence of what happened, so they must
  // not disappear from the disk. Where they LIVE is the implementation's
  // business: archiving the damage and then writing the new state over the
  // primary is legitimate — the bytes are then in
  // `luma-data.corrupt-<sha8>.json`, and the primary is free to hold the
  // new state again.
  //
  // So the invariant is "the damaged bytes are still on disk somewhere",
  // not "the damaged primary is never replaced". An earlier version of
  // this check asserted the latter and was wrong: it made "start over"
  // impossible, which is the opposite of what the user needs.
  //
  // The hard part of the invariant — "and if the archive cannot be written,
  // the save must be refused rather than eating the only copy" — is A14
  // below.
  {
    freshProfile();
    const damaged = '{"decks":[{"id":"x"}], TRUNCATED-BY-HAND';
    fs.writeFileSync(dataFile, damaged, 'utf8');
    const loaded = mLoad();

    // the implicit boot save, straight at the real main-process handler
    mSave({ version: 2, decks: [], profile: { onboarded: true } });

    const onDisk = listFiles().filter(
      (f) => (readIfExists(path.join(userDir, f)) || '').indexOf('TRUNCATED-BY-HAND') >= 0,
    );

    check(
      'QA-006: a damaged primary is reported as corrupt',
      loaded.status === 'corrupt',
      loaded.status,
    );
    check(
      'QA-006: the damaged bytes are still on disk',
      onDisk.length > 0,
      'the damage is not on disk anywhere',
    );

    // and the renderer must not even send the payload
    const { ctx, sent } = storeRealm({ status: 'corrupt', data: null, error: 'invalid JSON' });
    await ctx.window.Store.load();
    await ctx.window.Store.save(true);
    check(
      'QA-006: the renderer does not send a payload in the corrupt state',
      sent.length === 0,
      sent.length + ' payloads sent',
    );
  }

  // 7j — A14: when the archive cannot be written, the save must be refused
  //
  // If the damaged bytes cannot be archived, writing the new state over
  // the primary would destroy the only copy of the damage — silently. The
  // refusal is the whole point: a save that cannot be stored is better
  // than a save that eats the evidence.
  {
    freshProfile();
    const damaged = '{"decks":[{"id":"x"}], ARCHIVE-MUST-FAIL';
    fs.writeFileSync(dataFile, damaged, 'utf8');
    // make the archive write fail (a full disk, a read-only directory)
    failArchiveWrites = true;
    const before = readIfExists(dataFile);

    const res = mSave({ version: 2, decks: [], profile: { onboarded: true } });
    failArchiveWrites = false;
    const after = readIfExists(dataFile);

    check(
      'A14: a save is refused when the damaged file cannot be archived',
      res && res.ok === false,
      'the save was accepted although the archive failed',
    );
    check(
      'A14: the refusal says why',
      res && res.code === 'ARCHIVE_FAILED',
      'code=' + (res && res.code),
    );
    check(
      'A14: the damaged primary is untouched when the archive fails',
      before !== null && before === after,
      'the damaged primary was rewritten although the archive failed',
    );
  }

  // 7j2 — A14, second failure mode: the archive PATH is occupied by a
  // directory.
  //
  // The test above makes the archive WRITE throw (a full disk, a read-only
  // directory). There is a second way the archive can fail that does not
  // involve a write at all: the path is already taken by something that is
  // not a file.
  //
  // fs.existsSync() returns true for a DIRECTORY. So the idempotency
  // shortcut "if (existsSync(target)) return target" — whose job is "the
  // same bytes are never archived twice" — reports "already archived"
  // when NOTHING was archived. The caller then believes the evidence is
  // safe, writes over the damaged primary, and the only copy of the damage
  // is destroyed without a word.
  //
  // The scenario is real: the primary can be corrupted by something else
  // WHILE the app is running (an editor, a sync client, a backup tool).
  {
    freshProfile();
    // 1. the app starts on a healthy save
    fs.writeFileSync(
      dataFile,
      JSON.stringify({ version: 2, decks: [{ id: 'live' }], tag: 'live' }),
      'utf8',
    );
    mLoad();
    // 2. something outside the app corrupts the file
    const damaged = '{"decks":[{"id":"x"}], CORRUPTED-WHILE-RUNNING';
    fs.writeFileSync(dataFile, damaged, 'utf8');
    // 3. and the archive path is taken by a directory
    const sha8 = crypto.createHash('sha1').update(damaged).digest('hex').slice(0, 8);
    const occupied = path.join(userDir, 'luma-data.corrupt-' + sha8 + '.json');
    fs.mkdirSync(occupied, { recursive: true });
    const before = readIfExists(dataFile);

    const res = mSave({ version: 2, decks: [], profile: { onboarded: true } });
    const after = readIfExists(dataFile);

    check(
      'A14: a save is refused when the archive path is taken by a directory',
      res && res.ok === false,
      'the save was accepted although the archive never happened',
    );
    check(
      'A14: the damaged primary is untouched when the archive path is a directory',
      before !== null && before === after,
      'the damaged primary was rewritten although the archive never happened',
    );
    check(
      'A14: the damaged bytes survive when the archive path is a directory',
      fs.readdirSync(userDir).some((f) => {
        const p = path.join(userDir, f);
        try {
          return (
            fs.statSync(p).isFile() &&
            fs.readFileSync(p, 'utf8').includes('CORRUPTED-WHILE-RUNNING')
          );
        } catch (_) {
          return false;
        }
      }),
      'the only copy of the damage is gone',
    );
  }

  // 7j3 — A14, third failure mode: the archive on disk is a TRUNCATED file.
  //
  // The archive write is a direct writeFileSync to the target path. A crash
  // or a full disk mid-write leaves a partial file there. A partial file IS
  // a regular file, so the "is it already archived?" shortcut accepts it —
  // and the caller believes the evidence is safe while the archive on disk
  // holds only part of the damage.
  //
  // The archive name carries the content hash, so the intended bytes are
  // known: the shortcut has to verify the file actually holds them, and the
  // archive write itself has to be atomic (tmp + rename) so that a partial
  // archive can never exist in the first place.
  {
    freshProfile();
    // the app starts on a healthy save
    fs.writeFileSync(
      dataFile,
      JSON.stringify({ version: 2, decks: [{ id: 'live' }], tag: 'live' }),
      'utf8',
    );
    mLoad();
    // something outside the app corrupts the file
    const damaged =
      '{"decks":[{"id":"x","cards":[{"front":"the evidence the user needs"}]}], TRUNCATED-ARCHIVE';
    fs.writeFileSync(dataFile, damaged, 'utf8');
    // a previous archive write died half way, leaving a partial file
    const sha8 = crypto.createHash('sha1').update(damaged).digest('hex').slice(0, 8);
    const partial = path.join(userDir, 'luma-data.corrupt-' + sha8 + '.json');
    fs.writeFileSync(partial, damaged.slice(0, 30), 'utf8');
    const before = readIfExists(dataFile);

    const res = mSave({ version: 2, decks: [], profile: { onboarded: true } });
    const after = readIfExists(dataFile);

    const archiveBytes = fs.existsSync(partial) ? fs.readFileSync(partial, 'utf8') : null;
    const archiveIsComplete = archiveBytes !== null && archiveBytes.length === damaged.length;

    check(
      'A14: a partial archive is not accepted as valid evidence',
      res && res.ok === false,
      'the save was accepted although the archive on disk was only part of the damage',
    );
    check(
      'A14: the damaged primary is untouched when the archive is partial',
      before !== null && before === after,
      'the damaged primary was rewritten although the archive was only part of the damage',
    );
    check(
      'A14: the archive holds the whole damage after the refusal',
      archiveIsComplete,
      'the archive holds ' +
        (archiveBytes ? archiveBytes.length : 0) +
        ' of ' +
        damaged.length +
        ' bytes',
    );
  }

  // 7j4 — A14, mode 3b: the archive path holds a file with DIFFERENT bytes.
  //
  // 7j3 covers a half written archive (a previous archive write died mid
  // way). 7j4 covers a file that is complete but holds something else —
  // a leftover, a stale archive from an older naming scheme, anything.
  //
  // The archive file name ENCODES the content hash. That is the strongest
  // check available, and the shortcut was not using it: `isFile()` only
  // says "there is a file here", not "it holds these bytes". So a file
  // full of unrelated content was accepted as the evidence, the damaged
  // primary was overwritten, and the real bytes were gone.
  {
    freshProfile();
    fs.writeFileSync(
      dataFile,
      JSON.stringify({ version: 2, decks: [{ id: 'live' }], tag: 'live' }),
      'utf8',
    );
    mLoad();
    const damaged = '{"decks":[{"id":"x"}], STALE-CONTENT-TEST';
    fs.writeFileSync(dataFile, damaged, 'utf8');
    const sha8 = crypto.createHash('sha1').update(damaged).digest('hex').slice(0, 8);
    const stale = path.join(userDir, 'luma-data.corrupt-' + sha8 + '.json');
    fs.writeFileSync(stale, 'OLD-CONTENT-NOT-THE-SAME-BYTES-AT-ALL', 'utf8');
    const before = readIfExists(dataFile);

    const res = mSave({ version: 2, decks: [], profile: { onboarded: true } });
    const after = readIfExists(dataFile);

    const archived = fs.existsSync(stale) ? fs.readFileSync(stale, 'utf8') : null;

    check(
      'A14: an archive holding other bytes is not accepted as the evidence',
      res && res.ok === false,
      'the save was accepted although the archive held unrelated content',
    );
    check(
      'A14: the damaged primary is untouched when the archive holds other bytes',
      before !== null && before === after,
      'the damaged primary was rewritten although the archive held unrelated content',
    );
    check(
      'A14: the archive holds the whole damage after the refusal',
      archived !== null && archived.length === damaged.length,
      'the archive holds ' + (archived ? archived.length : 0) + ' of ' + damaged.length + ' bytes',
    );
  }

  // 7k — A11: restoring an older backup must not silently destroy the
  // current primary.
  //
  // "Restore" is a destructive action the user takes deliberately, but it
  // still has to leave a way back: the state that was there before the
  // restore must exist somewhere afterwards.
  {
    freshProfile();
    const marker = 'PRE-RESTORE-MARKER';
    fs.writeFileSync(
      dataFile,
      JSON.stringify({ version: 2, decks: [{ id: 'current' }], profile: { name: marker } }),
      'utf8',
    );
    const current = mLoad();
    check(
      'A11: the current save is readable before the restore',
      current.status === 'ok',
      current.status,
    );

    // build a backup generation, then damage the primary so it is restorable
    mSave({ version: 2, decks: [{ id: 'older' }], profile: { name: 'older' } });
    const backups = handlers['store:backups'](trusted());
    const candidate = (backups || []).find(
      (b) => b && b.path && /luma-data\.\d+\.json$/.test(b.path),
    );
    check('A11: there is a backup to restore from', !!candidate, JSON.stringify(backups));

    const restored = handlers['store:restore'](trusted(), candidate.path);
    check('A11: the restore succeeds', restored && restored.ok === true, JSON.stringify(restored));

    const stillThere = listFiles().filter(
      (f) => (readIfExists(path.join(userDir, f)) || '').indexOf(marker) >= 0,
    );
    check(
      'A11: the pre-restore primary is still on disk after the restore',
      stillThere.length > 0,
      'the state that was there before the restore is gone',
    );
  }

  // 7l — A12: the write path has to fsync before it renames.
  //
  // The rename is atomic for the DIRECTORY ENTRY, not for the content: the
  // page cache can still hold the bytes when the rename lands, so a power
  // cut can leave an empty or half-written primary. fsync is what makes
  // the content durable first.
  //
  // LIMITATION, stated plainly: fsync cannot be observed from JavaScript,
  // so this is a STATIC check on the write path — it proves the call is
  // there, not that the disk honoured it. The behavioural half (the bytes
  // that come back are complete) is covered by the write checks above.
  // This limitation is registered in docs/TESTING.md as a known boundary.
  {
    const mainSrc = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
    const writeFn = (mainSrc.match(/function writeAtomic\([\s\S]*?\n\}/) || [''])[0];
    check(
      'A12: the atomic write fsyncs the content before it renames',
      /fs\.fsyncSync|fsyncSync/.test(writeFn),
      'main.js writeAtomic() does not fsync — a power cut can leave a half-written primary',
    );
    check(
      'A12: the fsync happens before the rename, not after',
      writeFn.indexOf('fsync') !== -1 &&
        writeFn.indexOf('renameSync') !== -1 &&
        writeFn.indexOf('fsync') < writeFn.indexOf('renameSync'),
      'the fsync must come before the rename',
    );
  }

  // 7i — the "start over" escape hatch has to be reachable
  //
  // A16 is closed: preload.js exposes reset(), Store.reset() calls it, and
  // the main process handles `store:reset` as the one channel that may
  // replace a damaged primary. Before the bridge was wired, these two lines
  // were PENDING acceptance lines so a known gap would not fail the build.
  // The bridge exists now, so a regression here is a hard failure.
  {
    const { ctx, sent } = storeRealm(
      { status: 'corrupt', data: null, error: 'invalid JSON' },
      { realMain: true },
    );
    await ctx.window.Store.load();
    const resetResult = await ctx.window.Store.reset();
    check(
      'a reset in the corrupt state returns the store to a healthy state',
      resetResult === true && ctx.window.Store.status === 'ok',
      'reset() returned ' + resetResult + ', status=' + ctx.window.Store.status,
    );
    check(
      'a reset in the corrupt state writes the seed over the damaged primary',
      sent.length > 0 && sent[0] && sent[0].version,
      'the reset produced no payload — the bridge fell back to an ordinary save',
    );
  }

  // 7e — the user-facing messages must go through i18n
  {
    const i18n = fs.readFileSync(path.join(ROOT, 'renderer/js/core/i18n.js'), 'utf8');
    const hasKeys = /store\.|saveFailed|corrupt|damaged|recovered/i.test(i18n);
    check(
      'the storage messages have i18n keys in en and zh',
      hasKeys,
      'no storage-related key found in renderer/js/core/i18n.js',
    );
    const storeSrc = fs.readFileSync(path.join(ROOT, 'renderer/js/domain/store.js'), 'utf8');
    const hardCoded = /notify\(\s*['"][A-Z]/.test(storeSrc);
    check(
      'store.js does not hard-code user-facing English',
      !hardCoded,
      'store.js calls notify() with a literal English string',
    );
  }

  // 7f — the recovery state must reach the shell
  {
    const appSrc = fs.readFileSync(path.join(ROOT, 'renderer/js/app.js'), 'utf8');
    const html = fs.readFileSync(path.join(ROOT, 'renderer/index.html'), 'utf8');
    check(
      'the shell renders a persistent banner for storage problems',
      /shell-banner|save-banner|store-banner/.test(appSrc + html),
      'no banner element or handler found',
    );
    check(
      'the shell reacts to the store status',
      /Store\.(status|recovery)/.test(appSrc),
      'app.js never reads Store.status / Store.recovery',
    );
  }

  /* ---------------------------------------------------------------- */
  console.log('\n---------------------------------------------');
  console.log(
    'passed: ' + passed + '   failed: ' + failures.length + '   pending: ' + pending.length,
  );
  if (failures.length) {
    console.log('\nfailures:');
    failures.forEach((f) => console.log('  - ' + f));
  }
  if (pending.length) {
    console.log(
      '\npending acceptance lines (not implemented yet — reported, not silently skipped):',
    );
    pending.forEach((f) => console.log('  - ' + f));
  }
  console.log('---------------------------------------------');
  process.exit(failures.length ? 1 : 0);
})();
