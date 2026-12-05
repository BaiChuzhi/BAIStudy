'use strict';

/**
 * e2e-focus.js — end-to-end check of the real focus lock path:
 * 验证真实键盘二次确认、取消后原计时不变，以及指针长按退出。
 *
 * Run: npx electron test/e2e-focus.js
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const { once } = require('node:events');
const { app, BrowserWindow } = require('electron');
const { storePath: waitStorePath } = require('./helpers/store-path');
const { makeWaitFor } = require('./helpers/wait');

/* ------------------------------------------------------------------ */
/* Test isolation                                                      */
/* ------------------------------------------------------------------ */
/**
 * Redirect the Electron/Chromium profile to a throw-away directory.
 *
 * This MUST happen BEFORE `require('../main.js')`:
 *   - main.js takes the single-instance lock at require time and that lock
 *     is keyed on the userData path, so redirecting afterwards would still
 *     leave every test contending for the shared %APPDATA% profile;
 *   - main.js resolves the data file lazily (`dataFile()` is a function),
 *     so a redirect before the `ready` event redirects the data file too.
 *
 * Without this the test wrote `luma-data.json` into the shared profile
 * (onboarded=true, focus sessions, background) — a real P0.
 */
const USER_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-e2e-focus-'));
app.setPath('userData', USER_DATA);
app.setPath('sessionData', USER_DATA);

// Chromium flags first: the suites wait on timers, and an unfocused
// window throttles them. See helpers/e2e-env.js.
require('./helpers/e2e-env.js');

require('../main.js');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0;
function check(name, pass) {
  if (!pass) throw new Error(name);
  passed++;
  console.log('PASS  ' + name);
}

async function run() {
  const [win] = BrowserWindow.getAllWindows();
  check('真实应用窗口已创建', win);
  const wc = win.webContents;
  if (wc.isLoadingMainFrame()) await once(wc, 'did-finish-load');
  const js = (code) => wc.executeJavaScript(code);
  const waitFor = makeWaitFor(js, wait, { defaultMs: 8000 });
  const expectUI = async (name, expr) => {
    check(name, await waitFor(expr, undefined, name, 'document.activeElement?.outerHTML'));
  };
  const key = (keyCode, modifiers = []) => {
    wc.sendInputEvent({ type: 'keyDown', keyCode, modifiers });
    // Electron 不会从注入的 keyDown 自动补出原生按钮激活所需的字符事件。
    if (keyCode === 'Enter' || keyCode === 'Space') {
      wc.sendInputEvent({ type: 'char', keyCode: keyCode === 'Enter' ? '\r' : ' ', modifiers });
    }
    wc.sendInputEvent({ type: 'keyUp', keyCode, modifiers });
  };
  const focusIs = (id) => `document.activeElement.id === '${id}'`;
  const dialogOpen = "document.getElementById('lock-confirm').open";
  const onLock = `FocusLock.active && !document.getElementById('lock').hidden && !${dialogOpen} && ${focusIs('lock-giveup')}`;
  const onCancel = `${dialogOpen} && ${focusIs('lock-continue')}`;
  const state = () => js('window.luma.focus.state()');
  const locked = () => win.isKiosk() && win.isAlwaysOnTop() && win.isFullScreen();
  const expectReleased = async (name) => {
    await expectUI(
      `${name}：遮罩和确认框关闭，焦点回到专注页开始按钮`,
      `!FocusLock.active && document.getElementById('lock').hidden && !${dialogOpen} &&
       !document.querySelector('.shell').inert && ${focusIs('start-focus')}`,
    );
    check(
      `${name}：主进程计时已停，退出 kiosk、置顶和全屏`,
      !(await state()).active && !win.isKiosk() && !win.isAlwaysOnTop() && !win.isFullScreen(),
    );
  };

  // 隔离不成立就中止，不点欢迎按钮、不改设置、更不启动锁机。
  const expectedPath = path.join(USER_DATA, 'luma-data.json');
  const storePath = await waitStorePath(js);
  console.log(`Electron ${process.versions.electron} | userData=${USER_DATA}`);
  check(
    '存档和 Chromium 会话均指向本次临时目录',
    storePath === expectedPath &&
      app.getPath('userData') === USER_DATA &&
      wc.session.storagePath === USER_DATA,
  );
  await expectUI('全新 profile 显示欢迎页', "!document.getElementById('onboarding').hidden");
  await js(`Object.assign(Store.data.settings, { pauseMedia: false, blockApps: [] });
    document.getElementById('onboard-begin').click(); App.go('focus');`);
  win.focus();
  wc.focus();
  await js("document.getElementById('start-focus').focus()");
  key('Enter');
  await expectUI('键盘启动后，焦点进入锁屏的退出按钮', onLock);
  const original = await state();
  check('专注锁由主进程计时，窗口处于 kiosk、置顶和全屏', original.active && locked());
  check(
    '锁屏提供可读的退出按钮和键盘提示',
    await js(`(() => {
    const btn = document.activeElement;
    return btn.tagName === 'BUTTON' && btn.textContent.trim() === t('focus.giveUp') &&
      /Enter/.test(document.getElementById(btn.getAttribute('aria-describedby')).textContent);
  })()`),
  );
  const timeText = "document.getElementById('lock-time').textContent";
  const initialTime = await js(timeText);
  check('锁屏显示分秒倒计时', /^\d{2}:\d{2}$/.test(initialTime));
  key('Tab');
  await expectUI('Tab 不会移到锁屏背后', onLock);
  key('Tab', ['shift']);
  await expectUI('Shift+Tab 也留在锁屏', onLock);
  key('Escape');
  await expectUI('未打开确认框时，Esc 也不会直接退出', onLock);
  win.close();
  check('锁机期间拒绝关闭窗口', !win.isDestroyed() && locked());

  key('Enter');
  await expectUI('Enter 只打开确认框，默认聚焦继续专注', onCancel);
  check(
    '确认框有可读的标题、后果说明和两个具名按钮',
    await js(`(() => {
    const d = document.getElementById('lock-confirm');
    const label = (attr) => document.getElementById(d.getAttribute(attr)).textContent.trim();
    return d.matches(':modal') && label('aria-labelledby') === t('focus.confirmTitle') &&
      label('aria-describedby') === t('focus.confirmBody') &&
      document.activeElement.textContent.trim() === t('focus.keepFocusing') &&
      document.getElementById('lock-confirm-exit').textContent.trim() === t('focus.confirmExit');
  })()`),
  );
  key('Enter', ['isAutoRepeat']);
  await expectUI('自动连发的回车不能代替第二次选择', onCancel);
  const dialogTime = await js(timeText);
  await expectUI('确认框打开时倒计时仍在走', `${timeText} < ${JSON.stringify(dialogTime)}`);
  key('Tab', ['shift']);
  await expectUI('确认框内反向 Tab 到提前结束按钮', focusIs('lock-confirm-exit'));
  key('Tab');
  await expectUI('确认框内正向 Tab 回到安全选项', onCancel);
  key('Escape');
  await expectUI('Esc 只关确认框并归还退出按钮焦点', onLock);
  const afterEsc = await state();
  check(
    'Esc 保留原会话截止时间及窗口锁定',
    afterEsc.active && afterEsc.endsAt === original.endsAt && locked(),
  );

  key('Space');
  await expectUI('空格也能打开二次确认', onCancel);
  key('Space');
  await expectUI('选择继续专注只关闭确认框', onLock);
  const afterCancel = await state();
  check(
    '取消没有重启倒计时或解除置顶',
    afterCancel.active && afterCancel.endsAt === original.endsAt && locked(),
  );
  const resumedTime = await js(timeText);
  await expectUI('取消后原倒计时继续递减', `${timeText} < ${JSON.stringify(resumedTime)}`);
  key('Enter');
  await expectUI('每次打开仍默认继续专注', onCancel);
  key('Tab');
  await expectUI('Tab 可明确选中确认结束', focusIs('lock-confirm-exit'));
  key('Space');
  await expectReleased('键盘确认');

  // 新会话、中文界面：短按不退出，完成原来的 3 秒指针长按仍可直接退出。
  await js("App.setLanguage('zh'); document.getElementById('start-focus').focus()");
  key('Enter');
  await expectUI('第二次会话重新聚焦退出按钮', onLock);
  check(
    '中文退出按钮与操作提示已翻译',
    await js(`document.activeElement.textContent.trim() === '结束专注' &&
    document.getElementById('giveup-hint').textContent.includes('空格')`),
  );
  const point = await js(`(() => {
    const r = document.activeElement.getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  })()`);
  const pointer = (type) => wc.sendInputEvent({ type, ...point, button: 'left', clickCount: 1 });
  const fill = "parseFloat(document.getElementById('giveup-fill').style.width)";
  pointer('mouseDown');
  await expectUI('真实指针按下后显示长按进度', `${fill} > 0`);
  pointer('mouseUp');
  await expectUI('提前松手清零进度，不退出也不弹确认框', `${onLock} && ${fill} === 0`);
  pointer('mouseDown');
  try {
    await expectReleased('指针长按');
  } finally {
    pointer('mouseUp');
  }
  check('测试存档仅写入临时 profile', fs.existsSync(expectedPath));
}

function exitSuite(code) {
  try {
    fs.rmSync(USER_DATA, { recursive: true, force: true });
  } catch (_) {
    // 在 Windows 上 Chromium 可能仍持有临时缓存句柄。
  }
  app.exit(code);
}

app
  .whenReady()
  .then(run)
  .then(() => {
    console.log(`RESULT: OK (${passed} passed)`);
    exitSuite(0);
  })
  .catch((err) => {
    console.error('RESULT: FAILED', err);
    exitSuite(1);
  });
