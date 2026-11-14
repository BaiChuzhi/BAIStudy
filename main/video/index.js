'use strict';

/**
 * video/index.js — the façade main.js talks to.
 *
 * One rule holds the whole surface together: the renderer names *content*
 * (a deck, a chapter, the words), never a path. Backdrops are chosen by key,
 * fonts are found by the main process, and a finished file is only ever
 * reached through its library id — so an IPC call cannot be turned into a
 * read or a write anywhere else on the disk.
 */

const fs = require('fs');
const path = require('path');
const { app, dialog, shell } = require('electron');

const ffmpeg = require('./ffmpeg');
const tts = require('./tts');
const library = require('./library');
const engine = require('./render');
const downloader = require('./ffmpeg-download');
const { BACKGROUNDS, LIMITS } = require('./render');
const protocol = require('./protocol');

function decorate(item) {
  return Object.assign({}, item, {
    url: item.exists ? protocol.urlFor(item.id, '.mp4') : '',
    posterUrl: item.poster ? protocol.urlFor(item.id, '.jpg') : '',
    seconds: Math.round((item.seconds || 0) * 10) / 10,
  });
}

/* ----------------------------- ffmpeg install ---------------------------- */

/**
 * One download at a time, and its state lives here — not in the renderer — so
 * closing the dialog (or leaving the page) does not lose the progress, and
 * re-opening it picks the bar up where it is.
 */
const dl = {
  running: false,
  pct: 0,
  stage: '',
  received: 0,
  total: 0,
  error: '',
  controller: null,
};

const ffmpegDir = () => path.join(app.getPath('userData'), 'ffmpeg');

function downloadState() {
  return {
    running: dl.running,
    pct: Math.round(dl.pct || 0),
    stage: dl.stage,
    received: dl.received,
    total: dl.total,
    error: dl.error,
    dir: ffmpegDir(),
    installed: fs.existsSync(
      path.join(ffmpegDir(), process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'),
    ),
  };
}

function emitDownload(win, patch) {
  const p = patch || {};
  // A chunk that was already in flight when the user cancelled must not
  // resurrect the progress bar: once the stage is `cancelled`, only something
  // that is not a download tick may move it forward again.
  if (dl.stage === 'cancelled' && p.stage === 'download') return;
  // A terminal event ends the job, so the snapshot must not still say
  // `running: true` — the finish runs after the event is sent.
  if (p.stage === 'done' || p.stage === 'cancelled' || p.stage === 'error') dl.running = false;
  if (typeof p.pct === 'number') dl.pct = p.pct;
  if (p.stage) dl.stage = p.stage;
  if (p.received !== undefined) dl.received = p.received;
  if (p.total !== undefined) dl.total = p.total;
  if (p.error !== undefined) dl.error = p.error;
  if (!win || typeof win.isDestroyed !== 'function' || win.isDestroyed()) return;
  win.webContents.send('video:ffmpeg-progress', Object.assign({ at: Date.now() }, downloadState()));
}

/** Start the install; answers immediately, progress arrives as events. */
async function ffmpegDownload(win) {
  if (dl.running) return { ok: false, code: 'BUSY', error: 'a download is already running' };
  const controller = new AbortController();
  Object.assign(dl, {
    running: true,
    pct: 0,
    stage: 'download',
    received: 0,
    total: 0,
    error: '',
    controller,
  });
  emitDownload(win, { stage: 'download', pct: 0 });

  downloader
    .install({
      dir: ffmpegDir(),
      signal: controller.signal,
      onProgress: (patch) => emitDownload(win, patch),
    })
    .then(async () => {
      // A freshly written 105 MB exe can be locked for a moment by the virus
      // scanner, so the first spawn may fail. Retry briefly instead of
      // reporting "not found" right after a successful install.
      for (let attempt = 0; attempt < 8; attempt++) {
        if ((await ffmpeg.resolve(true)).ok) break;
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
      emitDownload(win, { stage: 'done', pct: 100, ok: true });
    })
    .catch((err) => {
      const code = (err && err.code) || 'DOWNLOAD_FAILED';
      emitDownload(win, {
        stage: code === 'CANCELLED' ? 'cancelled' : 'error',
        error: code === 'CANCELLED' ? '' : String((err && err.message) || code).slice(0, 240),
      });
    })
    .finally(() => {
      dl.running = false;
      dl.controller = null;
    });

  return { ok: true, dir: ffmpegDir() };
}

function ffmpegCancel() {
  if (!dl.controller) return { ok: false };
  // Report the cancel before the fetch notices: the renderer must not flash
  // another progress tick from a chunk that was already in flight.
  dl.stage = 'cancelled';
  emitDownload(dl.win, { stage: 'cancelled' });
  dl.controller.abort();
  return { ok: true };
}

/** Show the installed ffmpeg.exe (or the folder it should live in). */
function ffmpegReveal() {
  const exe = path.join(ffmpegDir(), process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
  if (fs.existsSync(exe)) {
    shell.showItemInFolder(exe);
    return { ok: true, path: exe };
  }
  if (fs.existsSync(ffmpegDir())) {
    shell.openPath(ffmpegDir());
    return { ok: true, path: ffmpegDir() };
  }
  return { ok: false, code: 'MISSING' };
}

async function status() {
  const bin = await ffmpeg.resolve();
  const voices = await tts.voices();
  const items = library.list();
  return {
    ok: true,
    ffmpeg: bin.ok
      ? { ok: true, version: bin.version, source: bin.source }
      : { ok: false, code: bin.code, error: bin.error },
    fonts: ffmpeg.fonts(),
    voices: voices.slice(0, 6),
    dir: library.dir(),
    count: items.length,
    busy: engine.busy(),
    download: downloadState(),
    backgrounds: Object.keys(BACKGROUNDS),
    limits: { scenes: LIMITS.scenes, seconds: LIMITS.totalSeconds },
  };
}

async function start(payload, win) {
  // `win` is a BrowserWindow in the app and a plain callback in the tests.
  // Either way, a listener that throws must never take the render down with it.
  const emit = (patch) => {
    try {
      if (typeof win === 'function') return win(patch);
      if (win && typeof win.isDestroyed === 'function' && !win.isDestroyed()) {
        win.webContents.send('video:progress', patch);
      }
    } catch (err) {
      console.warn('[video] progress listener failed', err && err.message);
    }
  };
  return engine.start(payload, emit);
}

function list() {
  return { ok: true, items: library.list().map(decorate), busy: engine.busy() };
}

function remove(id) {
  const ok = library.remove(String(id || ''));
  return { ok, items: library.list().map(decorate) };
}

function reveal(id) {
  const paths = library.paths(String(id || ''));
  if (!fs.existsSync(paths.mp4)) return { ok: false, code: 'MISSING' };
  shell.showItemInFolder(paths.mp4);
  return { ok: true };
}

/** Copy one finished video wherever the user wants it (Videos by default). */
async function download(id, win) {
  const item = library.get(String(id || ''));
  if (!item || !item.exists) return { ok: false, code: 'MISSING' };
  const safe = String(item.title || 'lesson')
    .replace(/[\\/:*?"<>|]/g, '-')
    .slice(0, 60);
  const res = await dialog.showSaveDialog(win, {
    title: 'Save video',
    defaultPath: path.join(app.getPath('videos'), safe + '.mp4'),
    filters: [{ name: 'MP4 video', extensions: ['mp4'] }],
  });
  if (res.canceled || !res.filePath) return { ok: false, canceled: true };
  try {
    fs.copyFileSync(library.paths(item.id).mp4, res.filePath);
    return { ok: true, path: res.filePath };
  } catch (err) {
    return { ok: false, error: String(err && err.message) };
  }
}

module.exports = {
  status,
  start,
  list,
  remove,
  reveal,
  download,
  cancel: engine.cancel,
  busy: engine.busy,
  ffmpegDownload,
  ffmpegCancel,
  ffmpegReveal,
};
