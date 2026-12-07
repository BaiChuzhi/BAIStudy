'use strict';

// 跑真实的 store/DB IPC 与设置页面板，只有 Electron 外壳、时钟和数据库边界是替身。
// 不加载 mysql2、连接配置或真实应用，不管宿主机上有没有数据库凭据。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const Module = require('node:module');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const schema = require('../../renderer/js/domain/store-schema');

const ROOT = path.resolve(__dirname, '../..');

/** The caller identity main.js accepts: this app's own top-level page. */
const sender = { id: 'renderer' };
const fakeWindow = { webContents: sender, isDestroyed: () => false };
const trustedEvent = {
  sender,
  senderFrame: {
    parent: null,
    url: require('url').pathToFileURL(path.join(ROOT, 'renderer', 'index.html')).href,
  },
};
const data = (tag) => ({ version: schema.CURRENT_VERSION, decks: [], tag });
const connected = { ok: true, configured: true, autoSync: true };

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function isolatedMain(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bai-mirror-05-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const handlers = new Map();
  const pushes = [];
  const reads = [];
  const db = {
    push(payload, meta) {
      pushes.push({ payload, meta });
      return { ok: true };
    },
    status: () => connected,
    pull: () => ({ ok: true, data: data('remote'), meta: { createdAt: '2026-01-01' } }),
  };
  const read = (name) => () => {
    reads.push(name);
    return { ok: true };
  };
  db.courses = read('courses');
  db.test = read('test');
  const games = { catalog: read('catalog'), ranking: read('ranking'), recent: read('recent') };
  games.record = t.mock.fn(() => ({ ok: true }));
  const electron = {
    app: {
      getPath(name) {
        assert.equal(name, 'userData');
        return dir;
      },
      getVersion: () => 'test-build',
      requestSingleInstanceLock: () => true,
      whenReady: () => new Promise(() => {}),
      on() {},
    },
    // main.js checks WHO is calling before it touches the save or the
    // database, so the harness has to present a real window and a real frame.
    BrowserWindow: class {
      static getAllWindows() {
        return [fakeWindow];
      }
    },
    ipcMain: { handle: (ch, fn) => handlers.set(ch, fn), on() {} },
  };
  const deps = {
    electron,
    './main/db': db,
    './main/db/games': games,
    './main/video': {},
    './main/video/protocol': { registerScheme() {} },
    './renderer/js/domain/store-schema': schema,
    url: require('url'),
  };
  const filename = path.join(ROOT, 'main.js');
  const main = new Module(filename);
  main.filename = filename;
  main.require = (name) => {
    if (Object.hasOwn(deps, name)) return deps[name];
    assert.ok(['fs', 'path', 'crypto', 'child_process'].includes(name), `未隔离的依赖：${name}`);
    return require(name);
  };
  main._compile(fs.readFileSync(filename, 'utf8'), filename);
  const ipc = (ch, ...args) => handlers.get(ch)(trustedEvent, ...args);
  const file = path.join(dir, 'luma-data.json');
  return { dir, file, ipc, db, games, pushes, reads };
}

async function blocked(h) {
  const before = h.pushes.length;
  const res = await h.ipc('db:sync', data('renderer seed'), { force: true, writeBlocked: false });
  assert.equal(res.ok, false);
  assert.equal(res.code, 'WRITE_BLOCKED');
  assert.equal(h.pushes.length, before);
}

test('冷启动：只有实际保存过的主档可以推送；读查询与拉取不需要推送许可', async (t) => {
  const h = isolatedMain(t);
  // 缺档、不合法 JSON、形状异常和新版本都是直接 IPC，不经设置页。
  for (const raw of [null, '{broken', '{"version":4,"decks":"bad"}', '{"version":"999"}']) {
    if (raw !== null) fs.writeFileSync(h.file, raw);
    await blocked(h);
    assert.equal((await h.ipc('db:status')).pushRevision, null);
    assert.equal((await h.ipc('db:pull')).data.tag, 'remote');
    for (const ch of ['db:test', 'db:courses', 'games:catalog', 'games:ranking', 'games:recent']) {
      assert.equal((await h.ipc(ch)).ok, true);
    }
    assert.equal((await h.ipc('games:record', { slug: 'sample' })).ok, false);
    if (raw !== null) {
      assert.equal(h.ipc('store:save', data('remote')).ok, false);
      assert.equal(fs.readFileSync(h.file, 'utf8'), raw);
    } else assert.equal(fs.existsSync(h.file), false);
  }
  assert.equal(h.reads.length, 20);
  assert.equal(h.games.record.mock.callCount(), 0);
});

test('手动与自动都只取已提交字节；同一内容的新一代也拒绝旧的 status 结果', async (t) => {
  const h = isolatedMain(t);
  const saved = data('committed');
  assert.equal(h.ipc('store:save', saved).ok, true);
  const old = (await h.ipc('db:status')).pushRevision;
  assert.ok(old > 0);
  saved.tag = 'unsaved';
  const res = await h.ipc('db:sync', saved, { appVersion: 'renderer', revision: old });
  assert.equal(res.ok, true);
  assert.deepEqual(h.pushes[0].payload, data('committed'));
  assert.equal(h.pushes[0].meta.appVersion, 'test-build');
  assert.equal(h.ipc('store:save', data('committed')).ok, true);
  assert.equal((await h.ipc('db:sync', null, { revision: old })).code, 'WRITE_BLOCKED');
  assert.equal(h.pushes.length, 1);
  fs.writeFileSync(h.file, '{broken'); // 已有备份：DB 门禁不能擅自触发自动恢复。
  await blocked(h);
  assert.equal(fs.readFileSync(h.file, 'utf8'), '{broken');
  const loaded = h.ipc('store:load');
  assert.ok(loaded.recoveredFrom);
  await blocked(h);
  assert.equal(h.ipc('store:save', loaded.data).ok, true);
  assert.equal((await h.ipc('db:sync')).ok, true);
});

test('显式恢复（包括相同字节）和重置后，只有下一次普通安全保存可重启推送', async (t) => {
  const h = isolatedMain(t);
  assert.equal(h.ipc('store:save', data('first')).ok, true);
  const backup = path.join(h.dir, 'luma-data.1.json');
  assert.equal(h.ipc('store:restore', backup).ok, true);
  await blocked(h);
  assert.equal(h.ipc('store:save', data('after restore')).ok, true);
  assert.equal((await h.ipc('db:sync')).ok, true);
  assert.equal(h.ipc('store:reset', data('reset')).ok, true);
  await blocked(h);
  // 主档提交成功但 .1 写失败，不能算安全保存。
  fs.unlinkSync(backup);
  fs.mkdirSync(backup);
  const degraded = h.ipc('store:save', data('no backup'));
  assert.equal(degraded.ok, true);
  assert.ok(degraded.backupWarning);
  await blocked(h);
  fs.rmdirSync(backup);
  assert.equal(h.ipc('store:save', data('after reset')).ok, true);
  assert.equal((await h.ipc('db:sync')).ok, true);
  assert.deepEqual(
    h.pushes.map((p) => p.payload.tag),
    ['after restore', 'after reset'],
  );
});

test('02：健康主档归档失败仍是保护态；状态查询与拉取不清除门禁', async (t) => {
  const h = isolatedMain(t);
  assert.equal(h.ipc('store:save', data('keep')).ok, true);
  const raw = fs.readFileSync(h.file);
  const hash = crypto.createHash('sha1').update(raw).digest('hex').slice(0, 8);
  const obstruction = path.join(h.dir, `luma-data.pre-restore-${hash}.json`);
  fs.mkdirSync(obstruction);
  const target = path.join(h.dir, 'luma-data.1.json');
  assert.equal(h.ipc('store:restore', target).code, 'ARCHIVE_FAILED');
  // 先直调，不能依赖重新 load 或 renderer 广播来阻止这次推送。
  await blocked(h);
  assert.equal((await h.ipc('db:pull')).ok, true);
  assert.equal((await h.ipc('db:status')).pushRevision, null);
  assert.equal(h.ipc('store:load').status, 'error');
  assert.equal(h.ipc('store:save', data('remote')).ok, false);
  assert.deepEqual(fs.readFileSync(h.file), raw);
  fs.rmdirSync(obstruction);
  assert.equal(h.ipc('store:restore', target).ok, true);
  await blocked(h);
  assert.equal(h.ipc('store:save', data('after repair')).ok, true);
  assert.equal((await h.ipc('db:sync')).ok, true);
});

test('并发请求不排队、不倒序；失败保存撤销旧许可', async (t) => {
  const h = isolatedMain(t);
  const hold = deferred();
  const push = h.db.push;
  h.db.push = (...args) => {
    push(...args);
    return hold.promise;
  };
  h.ipc('store:save', data('first'));
  const first = h.ipc('db:sync');
  h.ipc('store:save', data('next'));
  assert.equal((await h.ipc('db:sync')).code, 'BUSY');
  assert.equal(h.ipc('store:save', null).ok, false);
  await blocked(h);
  hold.resolve({ ok: true });
  assert.equal((await first).ok, true);
  await blocked(h);
  assert.deepEqual(
    h.pushes.map((p) => p.payload.tag),
    ['first'],
  );
});

// 真实的 Store 发出 loaded、saved 和 save-error。只替换 DOM、计时器和 preload 运输层。
function panel(h) {
  const bus = new EventEmitter();
  const timers = new Map();
  const sent = [];
  const saves = [];
  const notices = [];
  let seq = 0;
  let click;
  const card = {
    addEventListener: (_evt, fn) => (click = fn),
    querySelectorAll: () => [],
  };
  const ctx = vm.createContext({
    Luma: { bus, esc: String },
    I18N: { locales: () => 'en-US' },
    t: (k) => k,
    UI: { toast: (msg) => notices.push(msg) },
    console,
    document: { getElementById: () => card },
    setTimeout(fn, ms) {
      timers.set(++seq, { fn, ms });
      return seq;
    },
    clearTimeout: (n) => timers.delete(n),
    luma: {
      store: {
        load: async () => h.ipc('store:load'),
        path: async () => h.file,
        save: async (value) => {
          saves.push(value);
          return h.ipc('store:save', value);
        },
        reset: async (value) => h.ipc('store:reset', value),
        restore: async (file) => h.ipc('store:restore', file),
      },
      db: {
        status: () => h.ipc('db:status'),
        sync: (...args) => {
          sent.push(args);
          return h.ipc('db:sync', ...args);
        },
        pull: () => h.ipc('db:pull'),
      },
    },
  });
  ctx.window = ctx;
  for (const src of ['domain/store-schema.js', 'domain/store.js', 'modules/settings/db-panel.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'renderer/js', src), 'utf8'), ctx, {
      filename: src,
    });
  }
  ctx.SettingsDb.bind(card);
  const queued = () => [...timers].filter(([, item]) => item.ms === 20000);
  return {
    ctx,
    card,
    sent,
    saves,
    notices,
    queued,
    click: (act) => click({ target: { closest: () => ({ dataset: { db: act } }) } }),
    tick() {
      const entries = queued();
      assert.equal(entries.length, 1);
      const [id, item] = entries[0];
      timers.delete(id);
      return item.fn();
    },
  };
}

test('设置页：等待 status 时进入保护并恢复；旧自动推送不能醒来，重置事件不算普通保存', async (t) => {
  const h = isolatedMain(t);
  const ui = panel(h);
  const store = ui.ctx.Store;
  await store.load();
  assert.equal(await store.save(true), true);
  const hold = deferred();
  h.db.status = () => hold.promise;
  const stale = ui.tick();
  fs.writeFileSync(h.file, '{broken');
  fs.unlinkSync(path.join(h.dir, 'luma-data.1.json'));
  await store.load();
  assert.equal(store.writeBlocked, true);
  assert.match(ui.card.innerHTML, /data-db="sync" disabled/);
  assert.match(ui.card.innerHTML, /db\.pullOnly/);
  assert.equal(ui.queued().length, 0);
  h.db.status = () => connected;
  await ui.click('sync'); // 即使事件来自旧按钮也不能发送 IPC。
  assert.equal(ui.sent.length, 0);
  const writes = ui.saves.length;
  await ui.click('restore');
  assert.ok(ui.notices.includes('db.pulledOnly'));
  assert.equal(ui.saves.length, writes);
  assert.equal(fs.readFileSync(h.file, 'utf8'), '{broken');
  assert.equal(await store.reset(), true);
  await ui.click('sync');
  assert.equal(ui.queued().length, 0);
  assert.equal(ui.sent.length, 0);
  assert.equal(await store.save(true), true);
  hold.resolve(connected);
  await stale;
  assert.equal(ui.sent.length, 0);
  await ui.tick();
  await ui.click('sync');
  assert.equal(ui.sent.length, 2);
  assert.equal(h.pushes.length, 2);
  assert.equal(ui.sent[0][0], undefined);
  assert.equal(ui.sent[1].length, 0);
});

test('07：冷启动迁移失败、页面展示种子时，手动和自动都不能发送种子', async (t) => {
  const h = isolatedMain(t);
  const ui = panel(h);
  const store = ui.ctx.Store;
  const legacy = { version: 2, decks: [{ id: 'keep' }], tag: 'original' };
  const raw = JSON.stringify(legacy);
  fs.writeFileSync(h.file, raw);
  const migrations = store.migrations.MIGRATIONS;
  const step = migrations[2];
  migrations[2] = () => {
    throw new Error('test migration failure');
  };
  await store.load();
  assert.equal(store.loadState, 'error');
  assert.equal(store.writeBlocked, true);
  assert.equal(store.data.tag, undefined);
  assert.equal(await store.save(true), false);
  await ui.click('sync');
  assert.equal(ui.sent.length, 0);
  assert.equal(ui.queued().length, 0);
  await blocked(h);
  assert.equal(fs.readFileSync(h.file, 'utf8'), raw);
  migrations[2] = step;
  await store.load();
  assert.equal(store.data.tag, 'original');
  await blocked(h);
  assert.equal(await store.save(true), true);
  await ui.tick();
  assert.equal(h.pushes.length, 1);
  assert.equal(h.pushes[0].payload.tag, 'original');
});

test('设置页：拉取期间换成未来版本，即使随后恢复正常，也不写入旧快照', async (t) => {
  const h = isolatedMain(t);
  const ui = panel(h);
  const store = ui.ctx.Store;
  await store.load();
  await store.save(true);
  await ui.click('restore');
  const hold = deferred();
  h.db.pull = () => hold.promise;
  const pending = ui.click('restore');
  const future = JSON.stringify({ version: schema.CURRENT_VERSION + 1, arbitrary: true });
  fs.writeFileSync(h.file, future);
  await store.load();
  assert.equal(store.loadState, 'future');
  assert.equal(fs.readFileSync(h.file, 'utf8'), future);
  fs.writeFileSync(h.file, JSON.stringify(data('owner repair')));
  await store.load();
  const writes = ui.saves.length;
  hold.resolve({ ok: true, data: data('remote') });
  await pending;
  assert.equal(ui.saves.length, writes);
  assert.equal(JSON.parse(fs.readFileSync(h.file)).tag, 'owner repair');
  assert.equal(ui.queued().length, 0);
  await blocked(h);
});
