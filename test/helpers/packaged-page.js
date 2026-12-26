'use strict';

// 只驱动本次启动的 EXE：端口由 Chromium 分配，只连接其私有 profile 所报的本机页面。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { fileURLToPath } = require('node:url');

// During startup Chromium can hold the port file open exclusively on Windows.
// Only these reads are retryable; do not suppress errors in the other probes.
function probePort(portFile, logFile, read = fs.readFileSync) {
  const text = (file) => {
    try {
      return read(file, 'utf8');
    } catch (err) {
      if (['ENOENT', 'EBUSY'].includes(err.code)) return '';
      throw err;
    }
  };
  const valid = (s) => /^\d+$/.test(s) && Number(s) > 0 && Number(s) <= 65535 && Number(s);
  const first = /^(\d+)\r?\n/.exec(text(portFile));
  return (
    valid(first?.[1]) ||
    valid(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(text(logFile))?.[1])
  );
}

/**
 * Is this the page this EXE serves — its own app.asar entry?
 *
 * A harness that reads `location.href` right after connecting can catch the
 * renderer mid-navigation: the evaluate then answers with no value at all, and
 * handing that to `fileURLToPath` fails far away from the cause. Anything that
 * is not a file URL, or that cannot be turned into a path, is simply not the
 * page yet — the caller keeps waiting instead of crashing on a guess.
 */
function isEntryUrl(href, entry) {
  if (typeof href !== 'string' || !href.startsWith('file:')) return false;
  try {
    return path.relative(entry, fileURLToPath(href)) === '';
  } catch {
    return false;
  }
}

async function until(label, probe, deadline, child) {
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode) {
      throw new Error(`${label}：应用提前退出 (${child.exitCode ?? child.signalCode})`);
    }
    const result = await probe();
    if (result) return result;
    await delay(100);
  }
  throw new Error(`等待超时：${label}`);
}

// 一个页面、一条连接；不打开主进程调试端口，也不为产品增加测试 IPC。
async function connect(url, errors, timeout) {
  const endpoint = new URL(url);
  assert.equal(endpoint.protocol, 'ws:');
  assert.equal(endpoint.hostname, '127.0.0.1');
  const ws = new WebSocket(url);
  const pending = new Map();
  let next = 0;
  ws.addEventListener('message', ({ data }) => {
    const { id, result, error, method, params } = JSON.parse(data);
    if (id && pending.has(id)) {
      const { resolve, reject } = pending.get(id);
      pending.delete(id);
      if (error) reject(new Error(error.message));
      else resolve(result);
    } else if (method === 'Runtime.exceptionThrown') {
      const detail = params.exceptionDetails;
      const source = detail.url || detail.stackTrace?.callFrames?.[0]?.url || 'renderer';
      errors.push(
        `${source}:${detail.lineNumber + 1} ${detail.exception?.description || detail.text}`,
      );
    } else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
      errors.push(params.args.map((arg) => arg.description ?? arg.value).join(' '));
    }
  });
  ws.addEventListener('close', () => {
    for (const { reject } of pending.values()) reject(new Error('页面调试连接已关闭'));
    pending.clear();
  });
  try {
    await once(ws, 'open', { signal: AbortSignal.timeout(timeout) });
  } catch (error) {
    ws.close();
    throw error;
  }
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++next;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  return { send, close: () => ws.close() };
}

async function exercisePage(report, root, timeout) {
  const { exe, asar, version } = report;
  const cwd = path.join(root, 'cwd');
  const userData = path.join(root, 'userData');
  const home = path.join(root, 'home');
  const roaming = path.join(home, 'AppData', 'Roaming');
  const local = path.join(home, 'AppData', 'Local');
  const temp = path.join(root, 'temp');
  for (const dir of [cwd, userData, roaming, local, temp]) fs.mkdirSync(dir, { recursive: true });
  assert.deepEqual(fs.readdirSync(cwd), []);
  assert.deepEqual(fs.readdirSync(userData), []);
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (
      /^(BAI_DB_.*|ELECTRON_RUN_AS_NODE|NODE_PATH|BAI_SKIP_SPLASH|HOME|USERPROFILE|APPDATA|LOCALAPPDATA|TMP|TEMP)$/i.test(
        key,
      )
    )
      delete env[key];
  }
  Object.assign(env, {
    HOME: home,
    USERPROFILE: home,
    APPDATA: roaming,
    LOCALAPPDATA: local,
    TMP: temp,
    TEMP: temp,
  });
  const args = [
    `--user-data-dir=${userData}`,
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
  ];
  Object.assign(report, { cwd, userData, args, rendererErrors: [] });
  const log = fs.openSync(path.join(root, 'application.log'), 'w');
  const child = spawn(exe, args, { cwd, env, stdio: ['ignore', log, log] });
  fs.closeSync(log);
  const closed = once(child, 'close');
  // 启动失败的 error 先于 close；两者都必须让 CI 失败。
  const earlyExit = closed.then(([code, signal]) => {
    throw new Error(`应用提前退出 (${code ?? signal})`);
  });
  const deadline = Date.now() + timeout;
  let timer;
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`页面验证超时 (${timeout} ms)`)), timeout);
  });
  let client;
  async function interact() {
    const wait = (label, probe) => until(label, probe, deadline, child);
    const portFile = path.join(userData, 'DevToolsActivePort');
    const port = await wait('本次 EXE 的临时调试端口', () =>
      probePort(portFile, path.join(root, 'application.log')),
    );
    const entry = path.join(asar, 'renderer', 'index.html');
    const page = await wait('本次 app.asar 中的 renderer/index.html', async () => {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`, {
        redirect: 'error',
        signal: AbortSignal.timeout(3000),
      });
      assert.ok(response.ok, `本机页面列表：HTTP ${response.status}`);
      return (await response.json()).find((p) => p.type === 'page' && isEntryUrl(p.url, entry));
    });
    assert.equal(new URL(page.webSocketDebuggerUrl).port, String(port));
    client = await connect(
      page.webSocketDebuggerUrl,
      report.rendererErrors,
      Math.max(1, deadline - Date.now()),
    );
    const { send } = client;
    await send('Runtime.enable');
    const read = async (expression) => {
      const reply = await send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (!reply) throw new Error(`页面未应答：${expression}`);
      const { result, exceptionDetails } = reply;
      if (exceptionDetails)
        throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    const click = async (selector) => {
      const point = await wait(`可点击的 ${selector}`, () =>
        read(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el || el.disabled) return null;
        el.scrollIntoView({block:'center', behavior:'instant'});
        const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
        return r.width && r.height && el.contains(document.elementFromPoint(x, y)) ? {x, y} : null;
      })()`),
      );
      for (const type of ['mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      }
    };
    // The renderer can still be navigating when the socket opens, so the URL
    // is polled rather than read once: a mid-navigation answer has no value.
    report.page = await wait('当前页面就是本次 app.asar 中的 index.html', async () => {
      const href = await read('location.href');
      return isEntryUrl(href, entry) ? href : null;
    });
    assert.equal(path.relative(entry, fileURLToPath(report.page)), '');
    await wait('首次启动引导及 preload', () =>
      read(
        `window.luma?.isDesktop && !document.querySelector('#onboarding').hidden && !document.documentElement.classList.contains('is-booting')`,
      ),
    );
    const save = path.join(userData, 'luma-data.json');
    assert.equal(
      path.relative(save, await read('window.luma.store.path()')),
      '',
      '存档不在指定 userData 中',
    );
    const info = await read('window.luma.app.info()');
    assert.deepEqual(info, { version, platform: 'win32' });
    const userAgent = await read('navigator.userAgent');
    report.electronVersion = /\bElectron\/([^\s]+)/.exec(userAgent)?.[1];
    assert.equal(report.electronVersion, report.expectedElectron, '实际 Electron 与锁定版本不一致');
    const db = await read('window.luma.db.status()');
    assert.ok(db.ok && !db.configured && !db.hasPassword && !db.connected);
    const catalog = await read('window.luma.games.catalog()');
    assert.ok(catalog.ok && catalog.source === 'local' && catalog.games.length > 0);
    const videos = await read('window.luma.video.list()');
    assert.ok(videos.ok && videos.items.length === 0);
    report.ipc = {
      version,
      database: 'unconfigured',
      localGames: catalog.games.length,
      videos: videos.items.length,
    };

    const name = 'Packaged Smoke';
    await click('#onboard-name');
    await send('Input.insertText', { text: name });
    await click('#onboard-begin');
    await wait('启动进入学园或经典首页', () =>
      read(`!!document.querySelector('.sky-world,.hero__title')`),
    );
    if (await read(`!!document.querySelector('.sky-world')`)) {
      await wait('学园模型与碰撞加载', () =>
        read(`document.querySelector('.sky-world')?.dataset.state==='ready'`),
      );
      await click('[data-ui-toggle]');
      await wait('八向星盘可见', () =>
        read(
          `document.querySelector('.sky-world nav')?.offsetWidth>0 && document.querySelectorAll('.sky-world [data-stop]').length===8`,
        ),
      );
      await click('.astrolabe-bar [data-leaf="2"]');
      await wait('行旅设置展开', () =>
        read(
          `document.querySelector('[data-leave]')?.offsetWidth>0 && !document.querySelector('.sky-head').getAnimations().some(a=>a.playState==='running')`,
        ),
      );
      await click('[data-leave]');
    }
    await wait('首页显示引导中输入的名字', () =>
      read(
        `document.querySelector('#onboarding').hidden && document.querySelector('.hero__title em')?.textContent === ${JSON.stringify(name)}`,
      ),
    );
    await click('#nav-settings');
    const theme =
      (await read('document.documentElement.dataset.theme')) === 'dark' ? 'light' : 'dark';
    await click(`[data-theme-set="${theme}"]`);
    await wait('设置页选中并应用新主题', () =>
      read(
        `document.querySelector('#nav-settings').classList.contains('is-active') && document.documentElement.dataset.theme === '${theme}' && !!document.querySelector('[data-theme-set="${theme}"].is-active')`,
      ),
    );
    await wait('独立存档中的名字和新主题', () => {
      if (!fs.existsSync(save)) return false;
      const state = JSON.parse(fs.readFileSync(save, 'utf8'));
      return (
        state.profile?.onboarded && state.profile.name === name && state.settings?.theme === theme
      );
    });
    report.ui = { name, theme, save };
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(root, 'settings.png'), Buffer.from(data, 'base64'));
    assert.deepEqual(report.rendererErrors, []);
    await read('setTimeout(() => window.luma.win.close(), 25); true');
  }
  try {
    await Promise.race([interact(), earlyExit, expired]);
    const [code, signal] = await Promise.race([closed, expired]);
    assert.equal(signal, null);
    assert.equal(code, 0, '应用未正常退出');
    report.exitCode = code;
  } finally {
    clearTimeout(timer);
    client?.close();
    if (child.pid && child.exitCode === null && !child.signalCode) child.kill(); // 仅本脚本创建的子进程
    await closed.catch(() => {});
  }
}

module.exports = { exercisePage, probePort, isEntryUrl };
