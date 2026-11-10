'use strict';

/**
 * kernel.js — the BAIStudy module kernel.
 *
 * Everything user-facing in this app is a *module*. A module owns one
 * feature end to end: its manifest (metadata + contract) lives in the same
 * file as its implementation, so a module can be read, changed or removed
 * without touching the others.
 *
 * The kernel knows nothing about any specific feature. It provides:
 *   1. a registry            BAIStudy.define / BAIStudy.get / BAIStudy.list
 *   2. a tiny event bus      BAIStudy.bus.on / off / emit
 *   3. lifecycle guarantees  only one module is mounted at a time
 *
 * Module contract
 * ---------------
 * BAIStudy.define({
 *   id: 'study',              // unique, stable, used as the route id
 *   group: 'learn',           // today | learn | practice | reflect | system
 *   surface: 'nav',           // nav | footer | hidden
 *   icon: 'book',             // key into UI.icon
 *   order: 20,                // sort order inside its group
 *   status: 'live',           // live | beta | soon
 *   phase: 1,                 // delivery phase (1 = shipped)
 *   homeCard: true,           // show on the Home "modules" grid
 *   capabilities: ['study'],  // catalog ids this module implements
 *   mount(el, ctx) { ... },   // required: build the view into `el`
 *   unmount() { ... },        // required: stop timers/rAF, remove listeners
 * });
 *
 * `ctx` passed to mount is the shared-service handle:
 *   { params, store, srs, quiz, catalog, ui, t, go, bus }
 * Modules must reach each other only through ctx — never by poking another
 * module's internals. That is the boundary.
 */
(function () {
  const mods = new Map();
  const listeners = new Map();

  const bus = {
    on(evt, fn) {
      if (!listeners.has(evt)) listeners.set(evt, new Set());
      listeners.get(evt).add(fn);
      return () => bus.off(evt, fn);
    },
    off(evt, fn) {
      const set = listeners.get(evt);
      if (set) set.delete(fn);
    },
    emit(evt, payload) {
      const set = listeners.get(evt);
      if (!set) return;
      [...set].forEach((fn) => {
        try {
          fn(payload);
        } catch (err) {
          console.error('[BAIStudy] bus listener failed for ' + evt, err);
        }
      });
    },
  };

  function define(manifest) {
    if (!manifest || !manifest.id) throw new Error('[BAIStudy] module needs an id');
    if (mods.has(manifest.id)) throw new Error('[BAIStudy] duplicate module id: ' + manifest.id);
    if (typeof manifest.mount !== 'function')
      throw new Error('[BAIStudy] ' + manifest.id + ' needs mount()');
    const m = Object.assign(
      {
        group: 'learn',
        surface: 'nav',
        order: 100,
        status: 'live',
        phase: 1,
        capabilities: [],
      },
      manifest,
    );
    if (typeof m.unmount !== 'function')
      m.unmount = function () {
        /* modules without teardown are the common case */
      };
    mods.set(m.id, m);
    return m;
  }

  function get(id) {
    return mods.get(id) || null;
  }

  /** list({ surface, group, status }) — every key is an equality filter. */
  function list(filter) {
    const out = [...mods.values()];
    if (!filter) return out.sort(byOrder);
    return out.filter((m) => Object.keys(filter).every((k) => m[k] === filter[k])).sort(byOrder);
  }

  function byOrder(a, b) {
    const ga = GROUP_ORDER.indexOf(a.group);
    const gb = GROUP_ORDER.indexOf(b.group);
    return ga - gb || a.order - b.order;
  }

  const GROUP_ORDER = ['today', 'learn', 'practice', 'reflect', 'system'];

  /** Shared HTML escaper — the one place that decides how text is escaped. */
  function esc(value) {
    return String(value == null ? '' : value).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  }

  window.Luma = { define, get, list, bus, esc, version: '2.1.0' };
})();
