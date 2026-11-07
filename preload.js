'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('luma', {
  isDesktop: true,
  platform: process.platform,

  store: {
    load: () => ipcRenderer.invoke('store:load'),
    save: (data) => ipcRenderer.invoke('store:save', data),
    path: () => ipcRenderer.invoke('store:path'),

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
  },

  app: {
    info: () => ipcRenderer.invoke('app:info'),
    openExternal: (url) => ipcRenderer.invoke('shell:open-external', url),
  },

  file: {
    savePng: (payload) => ipcRenderer.invoke('file:save-png', payload),
    saveText: (payload) => ipcRenderer.invoke('file:save-text', payload),
  },

  win: {
    minimize: () => ipcRenderer.send('win:minimize'),
    maximize: () => ipcRenderer.send('win:maximize'),
    close: () => ipcRenderer.send('win:close'),
    isMaximized: () => ipcRenderer.invoke('win:is-maximized'),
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
