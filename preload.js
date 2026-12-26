'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('luma', {
  isDesktop: true,
  platform: process.platform,

  /**
   * Boot flags the renderer reads before the app has started.
   *
   * The opening clip is eight seconds of video; the e2e suites set
   * BAI_SKIP_SPLASH=1 so a test never has to wait for it (and never clicks
   * through it by accident). The shipped app never sets the variable.
   */
  boot: {
    skipSplash: process.env.BAI_SKIP_SPLASH === '1',
    classicStart: process.env.BAI_CLASSIC_START === '1',
  },

  store: {
    load: () => ipcRenderer.invoke('store:load'),
    save: (data) => ipcRenderer.invoke('store:save', data),
    path: () => ipcRenderer.invoke('store:path'),

    /**
     * Write the save now and wait for the answer, for the moment a window is
     * closing.
     *
     * `invoke` is a promise: a window that goes away while the write is still
     * in flight can lose the last keystrokes. This channel blocks until the
     * main process has written the file, so the renderer only leaves after the
     * bytes are on disk. It writes through the same `writeStore` as `save`.
     */
    flush: (data) => ipcRenderer.sendSync('store:flush', data),

    /**
     * The files a user could put back: the live save, the three-generation
     * backup ring and the damage archives, newest first.
     *
     * The renderer reaches this through Store.backups() in the domain layer.
     */
    backups: () => ipcRenderer.invoke('store:backups'),

    /**
     * Put one candidate back as the primary save.
     *
     * The renderer may hand over either the bare path or the contract's
     * `{ path }` envelope (docs/contracts/ipc-contract.yaml). The main
     * process handler takes the bare path, so the envelope is unwrapped here
     * — the bridge is the only place that knows both shapes. Only the
     * whitelisted methods above are exposed; there is no generic invoke.
     */
    restore: (candidate) => {
      const target = candidate && typeof candidate === 'object' ? candidate.path : candidate;
      if (typeof target !== 'string' || !target) {
        return Promise.resolve({ ok: false, error: 'no candidate path', code: 'INVALID_PAYLOAD' });
      }
      return ipcRenderer.invoke('store:restore', target);
    },

    /**
     * The explicit "start over": the only way to write over a primary that
     * is known to be damaged. The damaged bytes are archived by the main
     * process before this runs, so nothing is lost — but it is a decision
     * the user has to make, never something a save does on its own.
     */
    reset: (data) => ipcRenderer.invoke('store:reset', data),
  },

  app: {
    info: () => ipcRenderer.invoke('app:info'),
    openExternal: (url) => ipcRenderer.invoke('shell:open-external', url),
    /**
     * Reveal one of the save files in the file manager. It shows the file,
     * it never opens it — a damaged save is the user's raw data and the
     * system must not run it. The main process checks the path against the
     * known save files.
     */
    showItem: (p) => ipcRenderer.invoke('shell:show-item', p),
  },

  file: {
    savePng: (payload) => ipcRenderer.invoke('file:save-png', payload),
    saveText: (payload) => ipcRenderer.invoke('file:save-text', payload),
  },

  /**
   * The optional MySQL mirror.
   *
   * The renderer never sees a password back: `status()` and `save()` answer
   * with `hasPassword` rather than the credential, and the password travels
   * one way only, inside `save()`. The main process is the only place that
   * talks to the server.
   */
  db: {
    status: () => ipcRenderer.invoke('db:status'),
    test: (patch) => ipcRenderer.invoke('db:test', patch),
    save: (patch) => ipcRenderer.invoke('db:save', patch),
    repair: () => ipcRenderer.invoke('db:repair'),
    sync: (data, meta) => ipcRenderer.invoke('db:sync', data, meta),
    pull: () => ipcRenderer.invoke('db:pull'),
    courses: () => ipcRenderer.invoke('db:courses'),
    forget: () => ipcRenderer.invoke('db:forget'),
  },

  /**
   * The lobby's game ledger.
   *
   * Reads answer with `{ ok, connected, source, rows|games }` even when the
   * server is unreachable — "local records only" is an answer, not an error.
   */
  games: {
    catalog: () => ipcRenderer.invoke('games:catalog'),
    record: (entry) => ipcRenderer.invoke('games:record', entry),
    ranking: (slug, limit) => ipcRenderer.invoke('games:ranking', slug, limit),
    recent: (limit) => ipcRenderer.invoke('games:recent', limit),
  },

  /**
   * Video lessons.
   *
   * `render` is the only call that hands the main process content, and it
   * answers immediately with a job id — the actual film arrives as
   * `progress` events, so the UI can show a bar instead of a frozen button.
   */
  video: {
    status: () => ipcRenderer.invoke('video:status'),
    list: () => ipcRenderer.invoke('video:list'),
    render: (payload) => ipcRenderer.invoke('video:render', payload),
    cancel: () => ipcRenderer.invoke('video:cancel'),
    remove: (id) => ipcRenderer.invoke('video:remove', id),
    reveal: (id) => ipcRenderer.invoke('video:reveal', id),
    download: (id) => ipcRenderer.invoke('video:download', id),

    /**
     * The ffmpeg installer. `status()` reports whether the binary is there;
     * when it is not, the page offers this download instead of a dead button.
     */
    ffmpegDownload: () => ipcRenderer.invoke('video:ffmpeg-download'),
    ffmpegCancel: () => ipcRenderer.invoke('video:ffmpeg-cancel'),
    ffmpegReveal: () => ipcRenderer.invoke('video:ffmpeg-reveal'),
    onFfmpegProgress: (cb) => {
      const handler = (_e, patch) => cb(patch);
      ipcRenderer.on('video:ffmpeg-progress', handler);
      return () => ipcRenderer.removeListener('video:ffmpeg-progress', handler);
    },

    onProgress: (cb) => {
      const handler = (_e, patch) => cb(patch);
      ipcRenderer.on('video:progress', handler);
      return () => ipcRenderer.removeListener('video:progress', handler);
    },
  },

  win: {
    minimize: () => ipcRenderer.send('win:minimize'),
    maximize: () => ipcRenderer.send('win:maximize'),
    close: () => ipcRenderer.send('win:close'),
    isMaximized: () => ipcRenderer.invoke('win:is-maximized'),
    /**
     * Swap the window icon between the day and the night artwork. The shell
     * calls this on every theme change; the main process owns the file choice,
     * so the renderer never names a path.
     */
    setIcon: (dark) => ipcRenderer.send('win:icon', Boolean(dark)),
    onState: (cb) => ipcRenderer.on('win:state', (_e, v) => cb(v)),
  },

  focus: {
    start: (payload) => ipcRenderer.invoke('focus:start', payload),
    giveUp: () => ipcRenderer.invoke('focus:give-up'),
    state: () => ipcRenderer.invoke('focus:state'),
    onTick: (cb) => ipcRenderer.on('focus:tick', (_e, p) => cb(p)),
    onComplete: (cb) => ipcRenderer.on('focus:complete', (_e, p) => cb(p)),
    onAborted: (cb) => ipcRenderer.on('focus:aborted', () => cb()),
    onBlockedClose: (cb) => ipcRenderer.on('focus:blocked-close', () => cb()),
    onMedia: (cb) => ipcRenderer.on('focus:media', (_e, p) => cb(p)),
    probeMedia: () => ipcRenderer.invoke('media:probe'),
  },
});
