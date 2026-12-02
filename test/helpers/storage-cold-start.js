'use strict';

// 父进程先布置临时存档；子 Electron 真正启动、重载并正常退出后，再由父进程验盘。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { once } = require('node:events');
const { promisify } = require('node:util');
const execFile = promisify(require('node:child_process').execFile);
const { setTimeout: wait } = require('node:timers/promises');
const { makeWaitFor } = require('./wait');

const CASES = ['archive-failed', 'future-no-settings', 'future-wrong-shape'];
const MARKER = 'ONLY-ON-DISK';
const PRIMARY = 'luma-data.json';
const PREFIX = 'baistudy-protected-';

function prepare(dir, name) {
  for (let n = 1; n <= 4; n++) {
    fs.writeFileSync(path.join(dir, `luma-data.${n}.json`), JSON.stringify({ version: 2, tag: n }));
  }
  let raw;
  if (name === 'archive-failed') {
    raw = Buffer.from([0x7b, 0x22, 0xff, 0x80, 0x00]);
    const hash = createHash('sha1').update(raw).digest('hex').slice(0, 8);
    // 归档目标被目录占用；不同权限和操作系统下都能稳定复现，四份备份均可读。
    fs.mkdirSync(path.join(dir, `luma-data.corrupt-${hash}.json`));
  } else {
    const future = { version: 999, privateFuture: MARKER };
    if (name === 'future-wrong-shape') {
      Object.assign(future, { decks: {}, sessions: 'v999', profile: null, settings: 1 });
    }
    raw = Buffer.from(JSON.stringify(future, null, 2) + '\r\n');
  }
  fs.writeFileSync(path.join(dir, PRIMARY), raw);
}

// 也检查文件清单和时间戳：不能把相同字节重写一遍，也不能悄悄轮转或新建备份。
function snapshot(dir) {
  return fs
    .readdirSync(dir)
    .filter((name) => name.startsWith('luma-data'))
    .sort()
    .map((name) => {
      const file = path.join(dir, name);
      const st = fs.statSync(file);
      return [name, st.mtimeMs, st.isFile() ? fs.readFileSync(file) : null];
    });
}

async function runColdStarts() {
  const exe = process.versions.electron ? process.execPath : require('electron');
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  for (const name of CASES) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), PREFIX));
    try {
      prepare(dir, name);
      const before = snapshot(dir);
      const args = [__filename, `--storage-case=${name}`, `--user-data-dir=${dir}`];
      const { stdout } = await execFile(exe, args, { env, timeout: 90000 });
      const prefix = `COLD_OK ${name} `;
      const proof = stdout.split(/\r?\n/).find((line) => line.startsWith(prefix));
      assert.ok(proof, `子进程未验证页面就退出：${stdout}`);
      assert.deepEqual(snapshot(dir), before, `${name}：退出后证据、主档或备份有改动`);
      console.log(`PASS  ${name}：冷启动、重载及退出后验盘（${proof.slice(prefix.length)}）`);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
    }
  }
}

async function bootCase() {
  const { app, BrowserWindow } = require('electron');
  const name = app.commandLine.getSwitchValue('storage-case');
  const dir = path.resolve(app.commandLine.getSwitchValue('user-data-dir'));
  assert.ok(CASES.includes(name));
  assert.equal(path.dirname(dir), path.resolve(os.tmpdir()));
  assert.ok(path.basename(dir).startsWith(PREFIX));
  app.setPath('userData', dir);
  app.setPath('sessionData', dir);
  const before = snapshot(dir);
  const errors = [];
  app.on('web-contents-created', (_event, contents) => {
    contents.on('console-message', (_e, level, message) => {
      if (level >= 3) errors.push(message);
    });
    contents.on('render-process-gone', (_e, details) => errors.push(details.reason));
  });
  require('./e2e-env');
  require('../../main.js');
  await app.whenReady();
  const contents = BrowserWindow.getAllWindows()[0].webContents;
  const js = (code) => contents.executeJavaScript(code);
  const waitFor = makeWaitFor(js, wait);
  const future = name !== 'archive-failed';
  for (const phase of ['cold', 'reload']) {
    if (phase === 'reload') {
      const loaded = once(contents, 'did-finish-load');
      contents.reload();
      await loaded;
    }
    assert.ok(await waitFor(`!!document.querySelector('#view .hero__title')`, 25000, phase));
    assert.equal(await js('Store.path'), path.join(dir, PRIMARY));
    assert.equal(await js('Store.status'), future ? 'future' : 'corrupt');
    assert.equal(await js('Store.writeBlocked && Store.data.profile.onboarded'), true);
    assert.equal(await js(`document.getElementById('onboarding').hidden`), true);
    assert.equal(
      await js(
        `Store.data.privateFuture === undefined && !document.body.textContent.includes('${MARKER}')`,
      ),
      true,
    );
    const envelope = await js('luma.store.load()');
    assert.equal(envelope.code, future ? 'FUTURE_SCHEMA' : 'ARCHIVE_FAILED');
    assert.equal(envelope.data, null);
    assert.equal(envelope.recoveredFrom, '');
    assert.equal(envelope.corruptPath, '');
    const banner = await js(
      `document.querySelector('#shell-banner:not([hidden])[role=alert]').textContent`,
    );
    assert.match(banner, future ? /read-only sample/i : /no backup was restored/i);
    assert.equal(await js('Store.save(true)'), false);
    const backup = JSON.stringify(path.join(dir, 'luma-data.1.json'));
    for (const [call, code] of [
      ['luma.store.save({version: 2})', future ? 'FUTURE_SCHEMA' : 'WRITE_BLOCKED'],
      ['luma.store.reset({version: 2})', future ? 'FUTURE_SCHEMA' : 'ARCHIVE_FAILED'],
      [`luma.store.restore(${backup})`, future ? 'FUTURE_SCHEMA' : 'ARCHIVE_FAILED'],
    ]) {
      const result = await js(call);
      assert.equal(result.ok, false, call);
      assert.equal(result.code, code, call);
    }
    await js(`document.querySelector('#shell-banner-action').click(); App.setLanguage('zh')`);
    const health = await js(`document.querySelector('#store-health').textContent`);
    assert.match(health, future ? /只读示例/ : /未从备份恢复/);
    assert.match(
      await js(`document.querySelector('#shell-banner').textContent`),
      future ? /请升级/ : /存档未恢复/,
    );
    if (future) assert.equal(await js(`document.querySelector('#reset-btn').disabled`), true);
    assert.deepEqual(errors, [], `${phase}：页面报错：${errors.join(' | ')}`);
    assert.deepEqual(snapshot(dir), before, `${phase}：存档有改动`);
  }
  console.log(`COLD_OK ${name} Electron/${process.versions.electron}`);
  app.quit(); // 走应用自己的 before-quit 和窗口关闭路径，不用 app.exit 跳过它们。
}

module.exports = { runColdStarts };
// Electron 的默认启动器会导入入口脚本，require.main 不一定是这个模块。
if (process.versions.electron && require('electron').app.commandLine.hasSwitch('storage-case')) {
  bootCase().catch((err) => {
    console.error(err);
    require('electron').app.exit(1);
  });
} else if (!process.versions.electron && require.main === module) {
  runColdStarts().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
