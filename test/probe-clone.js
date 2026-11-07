'use strict';
/* probe: why does the store payload fail to clone over IPC? */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { app, BrowserWindow } = require('electron');
const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-probe4-'));
app.setPath('userData', sandbox);
require('D:/Astudy/main.js');
app.whenReady().then(async () => {
  const win = BrowserWindow.getAllWindows()[0];
  const run = (c) => win.webContents.executeJavaScript(c);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await wait(1500);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-probe4-w-'));
  app.setPath('userData', dir);
  console.log('load:', JSON.stringify(await run(`(async function () {
    await window.Store.load();
    return { s: window.Store.loadState, b: window.Store.writeBlocked };
  })()`)));
  console.log('clone test:', JSON.stringify(await run(`(function () {
    try { structuredClone(window.Store.data); return { cloneable: true }; }
    catch (e) { return { cloneable: false, error: String(e && e.message) }; }
  })()`)));
  console.log('json test:', JSON.stringify(await run(`(function () {
    try { var s = JSON.stringify(window.Store.data); return { ok: true, len: s.length }; }
    catch (e) { return { ok: false, error: String(e && e.message) }; }
  })()`)));
  console.log('direct save:', JSON.stringify(await run(`(function () {
    try {
      var r = window.luma.store.save(window.Store.data);
      return { started: true };
    } catch (e) { return { error: String(e && e.message) }; }
  })()`)));
  await wait(400);
  console.log('store save:', JSON.stringify(await run(`(async function () {
    try { return { ok: await window.Store.save(true) }; }
    catch (e) { return { error: String(e && e.message) }; }
  })()`)));
  app.exit(0);
});
