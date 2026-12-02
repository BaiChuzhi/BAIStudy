'use strict';

/**
 * load-domain.js — loads the renderer's domain layer into an isolated VM
 * context so it can be unit-tested from plain Node.
 *
 * WHY A VM AND NOT require()
 * The domain layer is browser code: every file is an IIFE that publishes
 * itself on `window` (window.SRS / window.Quiz / window.Store /
 * window.Programs). There is no ESM export and the project has no build
 * step, so `require()` would throw on `window` — or, worse, leak globals
 * into the Node process and make tests order-dependent. `vm.createContext()`
 * gives every test its own realm: the modules see a window-like global,
 * and nothing leaks back into Node.
 *
 * THE CLOCK IS INJECTABLE
 * The context's own `Date.now` is replaced by a controllable stub, so the
 * scheduling maths (SRS intervals, day keys, week keys) can be asserted
 * exactly instead of with tolerance windows. Node's own Date is untouched.
 *
 * THE STORE BRIDGE IS STUBBED
 * `window.luma.store` is the preload's IPC bridge. The stub returns a
 * fixture on load and records every save, so the merge/migration behaviour
 * can be driven without Electron and without touching a real profile.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DOMAIN_DIR = path.resolve(__dirname, '..', '..', '..', 'renderer', 'js', 'domain');
// The generated wordbooks live next to the domain layer and are loaded by
// index.html before store.js; the test realm has to mirror that order or the
// factory seed would silently fall back to the three sample decks.
const WORDBOOKS = path.resolve(
  __dirname,
  '..',
  '..',
  '..',
  'renderer',
  'js',
  'data',
  'wordbooks.js',
);

// Installed inside the context: patches the *context's* Date, not Node's.
const CLOCK_BOOTSTRAP = `
  globalThis.__clock = { t: 0 };
  Date.now = function () { return globalThis.__clock.t; };
`;

/**
 * Load one or more domain modules into a fresh realm.
 *
 * @param {string[]} files  module names inside renderer/js/domain, e.g. ['srs.js']
 * @param {object}   [opts]
 * @param {*}        [opts.loaded]    payload the stubbed store:load returns
 * @param {string}   [opts.storePath] path the stubbed store:path returns
 * @param {number}   [opts.now]       initial value of the injected clock
 * @param {object}   [opts.localStorage] seed for the localStorage fallback
 * @param {boolean}  [opts.localStorageOnly]
 *        drop the IPC bridge entirely, so store.js takes its browser
 *        fallback path (localStorage) instead of the desktop path
 * @returns {{window: object, saves: object[], loadCount: Function, setNow: Function, now: Function, contextNow: Function}}
 */
function loadDomain(files, opts) {
  const options = opts || {};
  const saves = [];
  const state = { loads: 0 };

  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    queueMicrotask,
    Promise,
    localStorage: {
      _data: Object.assign({}, options.localStorage),
      getItem(k) {
        return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null;
      },
      setItem(k, v) {
        this._data[k] = String(v);
      },
      removeItem(k) {
        delete this._data[k];
      },
    },
  };

  // The desktop bridge is the preload's IPC surface. Without it the store
  // falls back to localStorage, exactly like the app in a plain browser.
  if (!options.localStorageOnly) {
    sandbox.luma = {
      isDesktop: true,
      platform: process.platform,
      store: {
        load: async () => {
          state.loads += 1;
          return options.loaded === undefined ? null : options.loaded;
        },
        save: async (data) => {
          saves.push(data);
          return { ok: true };
        },
        path: async () => options.storePath || 'memory://luma-data.json',
      },
      focus: {
        start: async () => ({ ok: true }),
        giveUp: async () => ({ ok: true }),
        state: async () => ({ active: false, endsAt: 0, total: 0 }),
        probeMedia: async () => 'UNAVAILABLE',
      },
    };
  }

  vm.createContext(sandbox);
  // After contextification `sandbox` is the realm's global proxy, so the
  // modules' `window` really is the global they publish themselves on.
  sandbox.window = sandbox;

  vm.runInContext(CLOCK_BOOTSTRAP, sandbox, { filename: 'luma-test-clock.js' });
  sandbox.__clock.t = options.now === undefined ? 0 : options.now;

  if (fs.existsSync(WORDBOOKS)) {
    vm.runInContext(fs.readFileSync(WORDBOOKS, 'utf8'), sandbox, { filename: 'wordbooks.js' });
  }

  const scripts = files.includes('store.js') ? ['store-schema.js', ...files] : files;
  for (const file of scripts) {
    const src = fs.readFileSync(path.join(DOMAIN_DIR, file), 'utf8');
    vm.runInContext(src, sandbox, { filename: file });
  }

  return {
    window: sandbox,
    saves,
    loadCount: () => state.loads,
    setNow(ts) {
      sandbox.__clock.t = ts;
    },
    now() {
      return sandbox.__clock.t;
    },
    // The context's intrinsics (Date, Math, ...) live in the realm, not on
    // the sandbox object, so they have to be read from inside the context.
    contextNow: () => vm.runInContext('Date.now()', sandbox),
  };
}

/**
 * Objects created inside the VM realm have that realm's prototypes, so
 * `assert.deepStrictEqual` would fail on a prototype mismatch even when the
 * data is identical. `structuredClone` re-creates the value in *this*
 * realm, which keeps the strict assertions honest.
 */
function toPlain(value) {
  return value === undefined ? undefined : structuredClone(value);
}

/** A card shaped like the ones the seed data produces. */
function makeCard(overrides) {
  return Object.assign(
    {
      id: 'card-1',
      front: 'serendipity',
      back: '偶然的美好发现',
      ease: 2.5,
      interval: 0,
      dueAt: 0,
      reps: 0,
      lapses: 0,
      lastReview: null,
    },
    overrides || {},
  );
}

module.exports = { loadDomain, toPlain, makeCard, DOMAIN_DIR };
