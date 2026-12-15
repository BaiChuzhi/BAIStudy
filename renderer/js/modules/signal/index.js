'use strict';

/**
 * modules/signal/index.js — Signal Maze: build a machine, not a line of code.
 *
 * The player wires gates, memory cells, delays and splitters on a board until
 * the output waveform matches the target. The visible sample is only the
 * entrance: submitting runs six hidden sequences from the level's reference
 * function, so a build that memorises the sample cannot pass.
 *
 * Screens: select (chapters + levels) → build → result (inline) and sandbox.
 * Progress lives in `Store.data.signal`.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = (value) => window.Luma.esc(String(value == null ? '' : value));
  const E = window.SignalEngine;
  const L = window.SignalLevels;

  const ROOT = '../assets/games/signal-maze/';
  const CELL = 60;
  const PAD = 12;
  const COLS = 9;
  const ROWS = 6;

  const FIXED = {
    a: { x: 0, y: 1 },
    b: { x: 0, y: 3 },
    out1: { x: 8, y: 2 },
    out2: { x: 8, y: 4 },
  };

  const PART_ART = (type) => `${ROOT}parts/${type}.png`;

  const PART_NAME = (type) => t(`signal.part.${type}`);

  const lang = () => ((window.I18N && window.I18N.lang) === 'en' ? 'en' : 'zh');
  const tr = (obj) => (obj ? obj[lang()] || obj.zh || obj.en : '');

  const $ = (sel, root) => (root || document).querySelector(sel);

  const st = {
    screen: 'select',
    level: null,
    circuit: null,
    sandbox: false,
    armed: null,
    selected: null,
    pending: null,
    viewCase: 0,
    result: null,
    hintOpen: false,
    // A kept baseline: a deep copy of the circuit plus the input it was kept
    // for. It is session state on purpose — nothing here is written to Store.
    baseline: null,
    cmpTick: null,
    cmpNote: '',
    cmpStale: false,
    sandboxInputs: {
      a: L.bits('001100110011'),
      b: L.bits('010101010101'),
    },
  };

  const view = { root: null, ctx: null, abort: null, video: null };

  function progress() {
    const data = window.Store.data;
    if (!data.signal) data.signal = { stars: {}, unlocked: 1, introSeen: false };
    if (!data.signal.stars) data.signal.stars = {};
    if (typeof data.signal.unlocked !== 'number') data.signal.unlocked = 1;
    if (typeof data.signal.introSeen !== 'boolean') data.signal.introSeen = false;
    return data.signal;
  }

  function levelNumber(level) {
    const index = L.levels.findIndex((l) => l.id === level.id);
    return index + 1;
  }

  function stars(n) {
    let html = '';
    for (let i = 0; i < 3; i += 1) {
      html += `<span class="sg-star ${i < n ? 'is-on' : ''}">${icon('star', 11)}</span>`;
    }
    return html;
  }

  /* -------------------------------- intro -------------------------------- */

  /**
   * First visit: the film plays before the level list. It is a plain <video>
   * with native controls, so it can be paused or scrubbed; skipping is one
   * click and is remembered in `signal.introSeen`.
   */
  function paintIntro(el, onDone) {
    st.screen = 'intro';
    const done = () => {
      if (view.video) {
        view.video.pause();
        view.video = null;
      }
      progress().introSeen = true;
      window.Store.save();
      onDone();
    };

    el.innerHTML = `
      <section class="sg sg--film">
        <div class="sg-film">
          <video class="sg-film__video" id="sg-film" controls autoplay playsinline preload="auto"
                 poster="${ROOT}intro/poster.jpg">
            <source src="${ROOT}intro/signal-maze-intro.mp4" type="video/mp4" />
          </video>
          <div class="sg-film__bar">
            <span class="sg-film__tag">${t('signal.intro.tag')}</span>
            <button class="sg-film__skip" data-skip>${t('signal.intro.skip')}</button>
            <button class="btn btn--primary" data-start>${t('signal.intro.start')}</button>
          </div>
        </div>
      </section>`;

    const video = $('#sg-film', el);
    view.video = video;
    el.querySelector('[data-skip]').addEventListener('click', done);
    el.querySelector('[data-start]').addEventListener('click', done);
    if (video) {
      const started = video.play();
      if (started && typeof started.catch === 'function') started.catch(() => {});
      video.addEventListener('ended', () => {
        const start = el.querySelector('[data-start]');
        if (start) start.classList.add('is-ready');
      });
    }
  }

  /* ------------------------------- select -------------------------------- */

  function paintSelect(el) {
    st.screen = 'select';
    st.level = null;
    st.circuit = null;
    dropBaseline(false);
    const data = progress();

    const chapters = L.chapters
      .map((chapter) => {
        const levels = L.levels.filter((l) => l.chapter === chapter.id);
        return `
          <section class="sg-chapter">
            <div class="sg-chapter__head">
              <span class="sg-chapter__no">${String(chapter.id).padStart(2, '0')}</span>
              <span class="sg-chapter__title">${esc(tr(chapter.title))}</span>
              <span class="sg-chapter__note">${esc(tr(chapter.note))}</span>
            </div>
            <div class="sg-levels">
              ${levels
                .map((level) => {
                  const index = L.levels.findIndex((l) => l.id === level.id);
                  const locked = index >= data.unlocked;
                  const best = data.stars[level.id] || 0;
                  return `
                    <button class="sg-level ${locked ? 'is-locked' : ''} ${best ? 'is-done' : ''}"
                            data-level="${level.id}" ${locked ? 'disabled' : ''}>
                      <span class="sg-level__no">${String(index + 1).padStart(2, '0')}</span>
                      <span class="sg-level__title">${esc(tr(level.title))}</span>
                      <span class="sg-level__stars">${locked ? icon('lock', 11) : stars(best)}</span>
                    </button>`;
                })
                .join('')}
            </div>
          </section>`;
      })
      .join('');

    el.innerHTML = `
      <section class="sg sg--select">
        <div class="sg-select__head">
          <div>
            <h1>${t('signal.name')}</h1>
            <p>${t('signal.sub')}</p>
          </div>
          <div class="sg-select__aside">
            <button class="sg-select__film ${
              window.Medals && window.Medals.earned('signal-maze') ? 'is-earned' : ''
            }" data-medal-open>${icon('medal', 11)} ${t('signal.medal')}</button>
            <button class="sg-select__film" data-film>${icon('play', 11)} ${t('signal.intro.replay')}</button>
            <span class="sg-select__total">${t('signal.stars', { n: Object.values(data.stars).reduce((a, b) => a + b, 0), total: L.levels.length * 3 })}</span>
          </div>
        </div>
        <div class="sg-chapters">${chapters}</div>
        <button class="sg-sandbox" data-sandbox>
          <img src="${ROOT}ui/cable.png" alt="" />
          <span class="sg-sandbox__body">
            <strong>${t('signal.sandbox')}</strong>
            <span>${esc(tr(L.sandbox.brief))}</span>
          </span>
          <span class="sg-sandbox__go">${icon('arrowRight', 14)}</span>
        </button>
      </section>`;

    el.querySelectorAll('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => startLevel(el, btn.dataset.level, false));
    });
    el.querySelector('[data-sandbox]').addEventListener('click', () => startLevel(el, null, true));
    const film = el.querySelector('[data-film]');
    if (film) film.addEventListener('click', () => paintIntro(el, () => paintSelect(el)));
    const medal = el.querySelector('[data-medal-open]');
    if (medal && window.Medal3D) {
      medal.addEventListener('click', () => window.Medal3D.preview('signal-maze'));
    }
  }

  /* -------------------------------- build -------------------------------- */

  function applySpec(circuit, spec) {
    if (!spec) return;
    const ids = {};
    for (const [name, type, x, y] of spec.parts || []) {
      ids[name] = E.addPart(circuit, type, x, y).id;
    }
    for (const [from, fromPort, to, toPort] of spec.wires || []) {
      E.connect(circuit, ids[from] || from, fromPort, ids[to] || to, toPort);
    }
  }

  function startLevel(el, id, sandbox) {
    st.sandbox = sandbox;
    st.level = sandbox
      ? {
          ...L.sandbox,
          limits: Object.fromEntries(Object.keys(E.TYPES).map((type) => [type, Infinity])),
          budget: Infinity,
          par: null,
        }
      : L.byId(id);
    st.circuit = E.createCircuit();
    if (!sandbox && st.level.preset) applySpec(st.circuit, st.level.preset);
    st.armed = null;
    st.selected = null;
    st.pending = null;
    st.viewCase = 0;
    st.result = null;
    st.hintOpen = false;
    dropBaseline(false);
    st.screen = 'build';
    paintBuild(el);
  }

  function allowedTypes(level) {
    if (st.sandbox || !level.limits) return Object.keys(E.TYPES);
    return Object.keys(level.limits).filter((type) => level.limits[type] > 0);
  }

  function typeCount(type) {
    return st.circuit.parts.filter((p) => p.type === type).length;
  }

  function costNow() {
    return E.cost(st.circuit);
  }

  /** A combinational cycle makes depth Infinity; show a dash, not "Infinity". */
  function depthNow() {
    const d = E.depth(st.circuit);
    return Number.isFinite(d) ? d : '—';
  }

  function paintBuild(el) {
    const level = st.level;
    const sandbox = st.sandbox;
    el.innerHTML = `
      <section class="sg sg--build ${sandbox ? 'is-sandbox' : ''}">
        <header class="sg-hud">
          <button class="sg-hud__back" data-action="back">${icon('chevronLeft', 14)} ${t('signal.back')}</button>
          <span class="sg-hud__chapter">${sandbox ? t('signal.sandbox') : `${t('signal.chapter', { n: level.chapter })} · ${String(levelNumber(level)).padStart(2, '0')}`}</span>
          <strong class="sg-hud__title">${esc(tr(level.title))}</strong>
          <span class="sg-chip" data-chip-cost>${t('signal.cost')} <b>${costNow()}</b>${sandbox ? '' : ` / ${level.budget}`}</span>
          <span class="sg-chip" data-chip-depth>${t('signal.delay')} <b>${depthNow()}</b></span>
        </header>

        <div class="sg-main">
          <aside class="sg-rail">
            <h3>${t('signal.palette')}</h3>
            <div class="sg-palette" id="sg-palette"></div>
            <p class="sg-rule">${t('signal.rules')}</p>
            <button class="sg-clear" data-action="reset">${icon('trash', 12)} ${t('signal.reset')}</button>
          </aside>

          <div class="sg-stage">
            <div class="sg-board" id="sg-board"></div>
            ${
              allowedTypes(level).length
                ? `<div class="sg-legendbar">
                     ${allowedTypes(level)
                       .slice(0, sandbox ? 7 : 4)
                       .map(
                         (type) =>
                           `<span><img src="${PART_ART(type)}" alt="" /><b>${PART_NAME(type)}</b>${t(
                             `signal.tip.${type}`,
                           )}</span>`,
                       )
                       .join('')}
                   </div>`
                : ''
            }
            <p class="sg-help">${t('signal.deleteHint')}</p>
          </div>

          <aside class="sg-side">
            <div class="sg-card sg-goal">
              <div class="sg-goal__head">
                <span class="sg-card__label">${t('signal.goal')}</span>
                <button class="sg-hintbtn" data-action="hint">${t('signal.hint')}</button>
              </div>
              <p class="sg-goal__text">${esc(tr(level.goal || level.brief))}</p>
              ${st.hintOpen ? `<p class="sg-goal__hint">${esc(tr(level.hint))}</p>` : ''}
            </div>
            <div class="sg-card sg-scope">
              <div class="sg-scope__head">
                <span class="sg-card__label" data-case-label></span>
                ${sandbox ? `<span class="sg-scope__hint">${t('signal.sandboxHint')}</span>` : ''}
              </div>
              <div class="sg-waves" id="sg-waves"></div>
            </div>
            <div class="sg-card sg-cmp">
              <div class="sg-cmp__bar">
                <span class="sg-card__label">${t('signal.compare.title')}</span>
                <span class="sg-cmp__btns">
                  <button class="sg-link" data-action="keep">${t('signal.compare.keep')}</button>
                  <button class="sg-link" data-action="drop" hidden>${t('signal.compare.drop')}</button>
                </span>
              </div>
              <div class="sg-cmp__body" id="sg-compare" tabindex="0"></div>
            </div>
            <div class="sg-result" id="sg-result" hidden></div>
            <div class="sg-actions">
              ${
                sandbox
                  ? `<button class="btn" data-action="test">${t('signal.run')}</button>`
                  : `<button class="btn" data-action="test">${t('signal.test')}</button>
                     <button class="btn btn--primary" data-action="submit">${t('signal.submit')}</button>`
              }
            </div>
          </aside>
        </div>
      </section>`;

    if (view.abort) view.abort.abort();
    view.abort = new AbortController();
    bind(el);
    refresh(el);
  }

  function bind(el) {
    const signal = { signal: view.abort.signal };
    const board = $('#sg-board', el);

    el.querySelector('[data-action="back"]').addEventListener(
      'click',
      () => paintSelect(el),
      signal,
    );
    el.querySelector('[data-action="reset"]').addEventListener(
      'click',
      () => {
        st.circuit = E.createCircuit();
        st.selected = null;
        st.pending = null;
        st.result = null;
        st.viewCase = 0;
        refresh(el);
      },
      signal,
    );
    el.querySelector('[data-action="test"]').addEventListener(
      'click',
      () => testSample(el),
      signal,
    );
    const submitBtn = el.querySelector('[data-action="submit"]');
    if (submitBtn) submitBtn.addEventListener('click', () => submit(el), signal);
    el.querySelector('[data-action="hint"]').addEventListener(
      'click',
      () => {
        st.hintOpen = !st.hintOpen;
        paintBuild(el);
      },
      signal,
    );

    el.addEventListener(
      'click',
      (event) => {
        const keep = event.target.closest('[data-action="keep"]');
        if (keep) {
          keepBaseline(el);
          return;
        }
        const drop = event.target.closest('[data-action="drop"]');
        if (drop) {
          dropBaseline(false);
          renderSide(el);
          return;
        }
        const cmpTick = event.target.closest('[data-cmp-tick]');
        if (cmpTick) {
          st.cmpTick = Number(cmpTick.dataset.cmpTick);
          renderSide(el);
          return;
        }
        const palette = event.target.closest('.sg-tool[data-type]');
        if (palette && !palette.disabled) {
          st.armed = st.armed === palette.dataset.type ? null : palette.dataset.type;
          st.pending = null;
          renderPalette(el);
          renderBoard(el);
          return;
        }
        const action = event.target.closest('[data-next]');
        if (action) {
          const index = L.levels.findIndex((l) => l.id === st.level.id);
          const next = L.levels[index + 1];
          if (next) startLevel(el, next.id, false);
          return;
        }
        const again = event.target.closest('[data-again]');
        if (again) {
          startLevel(el, st.level.id, st.sandbox);
          return;
        }
        const toSelect = event.target.closest('[data-to-select]');
        if (toSelect) {
          paintSelect(el);
          return;
        }
        const showSample = event.target.closest('[data-show-sample]');
        if (showSample) {
          st.viewCase = 0;
          renderSide(el);
          return;
        }
        const port = event.target.closest('[data-port]');
        if (port) {
          onPort(el, port);
          return;
        }
        const part = event.target.closest('.sg-part');
        if (part) {
          st.selected = st.selected === part.dataset.id ? null : part.dataset.id;
          st.pending = null;
          renderBoard(el);
          return;
        }
        const cell = event.target.closest('.sg-cell');
        if (cell && st.armed) {
          place(el, Number(cell.dataset.cx), Number(cell.dataset.cy));
          return;
        }
        const wave = event.target.closest('[data-wave-input]');
        if (wave && st.sandbox) {
          const key = wave.dataset.waveInput;
          const tick = Number(wave.dataset.tick);
          st.sandboxInputs[key][tick] = st.sandboxInputs[key][tick] ? 0 : 1;
          st.result = null;
          // The input the baseline was kept for no longer exists.
          dropBaseline(true);
          renderSide(el);
          return;
        }
        if (event.target === board) {
          st.selected = null;
          st.pending = null;
          renderBoard(el);
        }
      },
      signal,
    );

    // Right-click removes a part or a wire; it is the fastest way to undo.
    el.addEventListener(
      'contextmenu',
      (event) => {
        const wire = event.target.closest('[data-wire]');
        if (wire) {
          event.preventDefault();
          E.disconnect(st.circuit, Number(wire.dataset.wire));
          st.result = null;
          refresh(el);
          return;
        }
        const part = event.target.closest('.sg-part');
        if (part) {
          event.preventDefault();
          E.removePart(st.circuit, part.dataset.id);
          st.selected = null;
          st.result = null;
          refresh(el);
        }
      },
      signal,
    );

    // Drag a placed part to another cell.
    let drag = null;
    board.addEventListener(
      'pointerdown',
      (event) => {
        const part = event.target.closest('.sg-part');
        if (!part || event.target.closest('[data-port]')) return;
        const rect = board.getBoundingClientRect();
        drag = {
          id: part.dataset.id,
          node: part,
          startX: event.clientX,
          startY: event.clientY,
          rect,
          moved: false,
        };
      },
      signal,
    );

    window.addEventListener(
      'pointermove',
      (event) => {
        if (!drag) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
        drag.moved = true;
        drag.node.style.transform = `translate(${dx}px, ${dy}px)`;
        drag.node.classList.add('is-dragging');
      },
      signal,
    );

    window.addEventListener(
      'pointerup',
      (event) => {
        if (!drag) return;
        const { id, rect, moved } = drag;
        drag.node.style.transform = '';
        drag.node.classList.remove('is-dragging');
        drag = null;
        if (!moved) return;
        const x = Math.round((event.clientX - rect.left - PAD - CELL / 2) / CELL);
        const y = Math.round((event.clientY - rect.top - PAD - CELL / 2) / CELL);
        const part = st.circuit.parts.find((p) => p.id === id);
        if (!part) return;
        if (canPlaceAt(x, y, id)) {
          part.x = x;
          part.y = y;
          st.result = null;
          refresh(el);
        } else {
          renderBoard(el);
        }
      },
      signal,
    );

    // Live preview of the wire being drawn.
    board.addEventListener(
      'pointermove',
      (event) => {
        if (!st.pending) return;
        const rect = board.getBoundingClientRect();
        const preview = $('#sg-preview', el);
        if (!preview) return;
        const start = portPoint(st.pending.id, st.pending.port, 'out');
        if (!start) return;
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        preview.setAttribute('d', wirePath(start.x, start.y, x, y));
      },
      signal,
    );

    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') {
          st.armed = null;
          st.pending = null;
          st.selected = null;
          renderBoard(el);
          renderPalette(el);
        }
        if (event.key === 'Delete' || event.key === 'Backspace') {
          if (st.selected) {
            E.removePart(st.circuit, st.selected);
            st.selected = null;
            st.result = null;
            refresh(el);
          }
        }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          const tag = event.target && event.target.tagName;
          if (tag === 'TEXTAREA' || tag === 'INPUT') return;
          if (!st.baseline || !compareAllowed()) return;
          const max = st.level.ticks - 1;
          const current = st.cmpTick == null ? 0 : st.cmpTick;
          st.cmpTick = Math.min(max, Math.max(0, current + (event.key === 'ArrowRight' ? 1 : -1)));
          renderSide(el);
        }
      },
      signal,
    );

    // The explanation is session-only: it is kept in memory, never written out.
    el.addEventListener(
      'input',
      (event) => {
        const note = event.target.closest('[data-cmp-note]');
        if (note) st.cmpNote = note.value.slice(0, 400);
      },
      signal,
    );
  }

  /* ------------------------------ board ---------------------------------- */

  function cx(x) {
    return PAD + x * CELL + CELL / 2;
  }

  function cy(y) {
    return PAD + y * CELL + CELL / 2;
  }

  function portPoint(id, port, dir) {
    if (id === 'a' || id === 'b') {
      return { x: cx(FIXED[id].x) + CELL * 0.46, y: cy(FIXED[id].y) };
    }
    if (id === 'out1' || id === 'out2') {
      return { x: cx(FIXED[id].x) - CELL * 0.46, y: cy(FIXED[id].y) };
    }
    const part = st.circuit.parts.find((p) => p.id === id);
    if (!part) return null;
    const def = E.TYPES[part.type];
    if (!def) return null;
    if (dir === 'out') {
      const offset = def.outs === 2 ? (port === 0 ? -10 : 10) : 0;
      return { x: cx(part.x) + CELL * 0.44, y: cy(part.y) + offset };
    }
    const offset = def.ins === 2 ? (port === 0 ? -10 : 10) : 0;
    return { x: cx(part.x) - CELL * 0.44, y: cy(part.y) + offset };
  }

  function wirePath(x1, y1, x2, y2) {
    const dx = Math.max(24, Math.abs(x2 - x1) * 0.5);
    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  }

  function wireD(wire) {
    const from = portPoint(wire.from.id, wire.from.port, 'out');
    const to = portPoint(wire.to.id, wire.to.port, 'in');
    if (!from || !to) return '';
    return wirePath(from.x, from.y, to.x, to.y);
  }

  function cellOccupied(x, y, ignoreId) {
    if (Object.values(FIXED).some((f) => f.x === x && f.y === y)) return true;
    return st.circuit.parts.some((p) => p.x === x && p.y === y && p.id !== ignoreId);
  }

  function canPlaceAt(x, y, ignoreId) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    return !cellOccupied(x, y, ignoreId);
  }

  function place(el, x, y) {
    const type = st.armed;
    if (!type) return;
    const level = st.level;
    if (st.sandbox === false && level.limits) {
      const max = level.limits[type] || 0;
      if (typeCount(type) >= max) {
        toast(el, t('signal.errorLimit'));
        return;
      }
      if (costNow() + E.TYPES[type].cost > level.budget) {
        toast(el, t('signal.errorBudget'));
        return;
      }
    }
    if (!canPlaceAt(x, y)) return;
    E.addPart(st.circuit, type, x, y);
    st.result = null;
    st.viewCase = 0;
    // Keep the tool armed while the budget allows, so a row of gates is quick.
    if (!st.sandbox && level.limits) {
      const max = level.limits[type] || 0;
      if (typeCount(type) >= max || costNow() + E.TYPES[type].cost > level.budget) {
        st.armed = null;
      }
    }
    refresh(el);
  }

  function renderPalette(el) {
    const palette = $('#sg-palette', el);
    if (!palette) return;
    const level = st.level;
    const types = allowedTypes(level);
    if (!types.length) {
      palette.innerHTML = `<p class="sg-empty">${t('signal.noParts')}</p>`;
      return;
    }
    palette.innerHTML = types
      .map((type) => {
        const def = E.TYPES[type];
        const used = typeCount(type);
        const max = st.sandbox ? Infinity : level.limits[type];
        const left = max - used;
        const tooCostly = !st.sandbox && costNow() + def.cost > level.budget;
        const disabled = left <= 0 || tooCostly;
        return `
          <button class="sg-tool ${st.armed === type ? 'is-armed' : ''}" data-type="${type}" ${disabled ? 'disabled' : ''}>
            <img src="${PART_ART(type)}" alt="" />
            <span class="sg-tool__body">
              <span class="sg-tool__name">${PART_NAME(type)}</span>
              <span class="sg-tool__meta">${t('signal.costShort', { n: def.cost })}</span>
            </span>
            ${st.sandbox ? '' : `<span class="sg-tool__left">×${left}</span>`}
          </button>`;
      })
      .join('');
  }

  function renderBoard(el) {
    const board = $('#sg-board', el);
    if (!board) return;
    const level = st.level;
    const width = COLS * CELL + PAD * 2;
    const height = ROWS * CELL + PAD * 2;
    board.style.width = `${width}px`;
    board.style.height = `${height}px`;
    board.style.backgroundImage = `url('${ROOT}board/board.jpg')`;

    let cells = '';
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const fixed = Object.values(FIXED).some((f) => f.x === x && f.y === y);
        cells += `<div class="sg-cell ${fixed ? 'is-fixed' : ''} ${st.armed && !fixed ? 'is-target' : ''}"
                       data-cx="${x}" data-cy="${y}" style="left:${PAD + x * CELL}px;top:${PAD + y * CELL}px"></div>`;
      }
    }

    const sources = level.inputs
      .map((id) => {
        const p = FIXED[id];
        return `<div class="sg-node sg-node--in" data-node="${id}" style="left:${PAD + p.x * CELL}px;top:${PAD + p.y * CELL}px">
          <img src="${ROOT}parts/input.png" alt="" />
          <span class="sg-node__label">${id.toUpperCase()}</span>
          <span class="sg-port is-out" data-port="${id}:0:out" title="output"></span>
        </div>`;
      })
      .join('');

    const sinks = level.outputs
      .map((id) => {
        const p = FIXED[id];
        const label = level.labels && level.labels[id] ? tr(level.labels[id]) : id.toUpperCase();
        return `<div class="sg-node sg-node--out" data-node="${id}" style="left:${PAD + p.x * CELL}px;top:${PAD + p.y * CELL}px">
          <img src="${ROOT}parts/output.png" alt="" />
          <span class="sg-node__label">${esc(label)}</span>
          <span class="sg-port is-in" data-port="${id}:0:in" title="input"></span>
        </div>`;
      })
      .join('');

    const parts = st.circuit.parts
      .map((part) => {
        const def = E.TYPES[part.type];
        const selected = st.selected === part.id;
        let ports = '';
        for (let i = 0; i < def.ins; i += 1) {
          const top = def.ins === 2 ? (i === 0 ? 10 : 33) : 19;
          ports += `<span class="sg-port is-in" data-port="${part.id}:${i}:in" style="left:-6px;top:${top}px"></span>`;
        }
        for (let i = 0; i < def.outs; i += 1) {
          const top = def.outs === 2 ? (i === 0 ? 10 : 33) : 19;
          ports += `<span class="sg-port is-out" data-port="${part.id}:${i}:out" style="right:-6px;top:${top}px"></span>`;
        }
        return `<div class="sg-part ${selected ? 'is-selected' : ''}" data-id="${part.id}" data-type="${part.type}"
                     style="left:${PAD + part.x * CELL + 4}px;top:${PAD + part.y * CELL + 4}px">
          <img src="${PART_ART(part.type)}" alt="${esc(PART_NAME(part.type))}" draggable="false" />
          ${ports}
        </div>`;
      })
      .join('');

    const wires = st.circuit.wires
      .map((wire, index) => {
        const d = wireD(wire);
        if (!d) return '';
        return `<path class="sg-wire" data-wire="${index}" d="${d}" />`;
      })
      .join('');

    const pending = st.pending && portPoint(st.pending.id, st.pending.port, 'out');
    board.innerHTML = `
      ${cells}
      <svg class="sg-wires" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        ${wires}
        <path id="sg-preview" class="sg-wire is-preview" d="${pending ? `M ${pending.x} ${pending.y}` : ''}" />
      </svg>
      ${sources}
      ${sinks}
      ${parts}
      ${st.pending ? '<div class="sg-drawing" aria-hidden="true"></div>' : ''}`;

    board.classList.toggle('is-wiring', !!st.pending);
    board.classList.toggle('is-armed', !!st.armed);
  }

  function onPort(el, port) {
    const [id, indexRaw, dir] = port.dataset.port.split(':');
    const index = Number(indexRaw);
    if (dir === 'out') {
      if (st.pending && st.pending.id === id && st.pending.port === index) {
        st.pending = null;
        renderBoard(el);
        return;
      }
      const existing = st.circuit.wires.some((w) => w.from.id === id && w.from.port === index);
      const isSource = id === 'a' || id === 'b';
      if (existing && !isSource) {
        toast(el, t('signal.fanout'));
        return;
      }
      st.pending = { id, port: index };
      st.selected = null;
      renderBoard(el);
      return;
    }

    if (!st.pending) return;
    if (st.pending.id === id) {
      st.pending = null;
      renderBoard(el);
      return;
    }
    E.connect(st.circuit, st.pending.id, st.pending.port, id, index);
    st.pending = null;
    st.result = null;
    st.viewCase = 0;
    refresh(el);
  }

  function toast(el, message) {
    const node = document.createElement('div');
    node.className = 'sg-toast';
    node.textContent = message;
    el.appendChild(node);
    setTimeout(() => node.remove(), 1800);
  }

  /* ------------------------------- waves --------------------------------- */

  function currentCase() {
    if (st.sandbox) {
      const ticks = st.level.ticks;
      const a = st.sandboxInputs.a.slice(0, ticks);
      const b = st.sandboxInputs.b.slice(0, ticks);
      return { name: 'sandbox', a, b, expected: null };
    }
    return st.level.cases[st.viewCase] || st.level.cases[0];
  }

  function caseResult(testCase) {
    const result = E.simulate(st.circuit, {
      a: testCase.a,
      b: testCase.b,
      outputs: st.level.outputs,
    });
    return result;
  }

  function stepPath(bits, x0, yHigh, yLow, step) {
    if (!bits || !bits.length) return '';
    let d = '';
    let prev = bits[0];
    d += `M ${x0} ${prev ? yHigh : yLow}`;
    for (let i = 1; i < bits.length; i += 1) {
      const x = x0 + i * step;
      if (bits[i] !== prev) {
        d += ` L ${x} ${prev ? yHigh : yLow} L ${x} ${bits[i] ? yHigh : yLow}`;
        prev = bits[i];
      }
    }
    d += ` L ${x0 + bits.length * step} ${prev ? yHigh : yLow}`;
    return d;
  }

  function wavesSvg(level, testCase, result) {
    const rows = [];
    level.inputs.forEach((key) => {
      rows.push({
        key,
        label: key.toUpperCase(),
        bits: testCase[key],
        kind: 'in',
      });
    });
    level.outputs.forEach((key) => {
      const label = level.labels && level.labels[key] ? tr(level.labels[key]) : key.toUpperCase();
      rows.push({
        key,
        label,
        bits: result && result.outputs ? result.outputs[key] : null,
        expected: testCase.expected ? testCase.expected[key] : null,
        kind: 'out',
      });
    });

    const step = 16;
    const labelW = 58;
    const rowH = 30;
    const width = labelW + level.ticks * step + 12;
    const height = rows.length * rowH + 20;
    const mismatch = [];

    if (result && result.outputs && testCase.expected) {
      for (let i = 0; i < level.ticks; i += 1) {
        const bad = level.outputs.some(
          (key) => (result.outputs[key] || [])[i] !== (testCase.expected[key] || [])[i],
        );
        if (bad) mismatch.push(i);
      }
    }

    let body = '';
    mismatch.forEach((tick) => {
      body += `<rect class="sg-wave__bad" x="${labelW + tick * step}" y="4" width="${step}" height="${height - 18}" />`;
    });
    for (let i = 0; i <= level.ticks; i += 1) {
      if (i % 2 === 0) {
        body += `<line class="sg-wave__grid" x1="${labelW + i * step}" y1="4" x2="${labelW + i * step}" y2="${height - 18}" />`;
        body += `<text class="sg-wave__tick" x="${labelW + i * step + 1}" y="${height - 4}">${i}</text>`;
      }
    }

    rows.forEach((row, index) => {
      const top = 8 + index * rowH;
      const high = top + 6;
      const low = top + 20;
      body += `<text class="sg-wave__label" x="0" y="${top + 16}">${esc(row.label)}</text>`;
      if (row.bits) {
        body += `<path class="sg-wave__line ${row.kind}" d="${stepPath(row.bits, labelW, high, low, step)}" />`;
      }
      if (row.expected) {
        body += `<path class="sg-wave__target" d="${stepPath(row.expected, labelW, high, low, step)}" />`;
      }
      if (st.sandbox && row.kind === 'in') {
        for (let i = 0; i < level.ticks; i += 1) {
          body += `<rect class="sg-wave__hit" data-wave-input="${row.key}" data-tick="${i}"
                         x="${labelW + i * step}" y="${top}" width="${step}" height="26" />`;
        }
      }
    });

    return `<svg class="sg-wave" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
  }

  /* ------------------------------ compare -------------------------------- */

  function caseKey() {
    return st.sandbox ? 'sandbox' : `case-${st.viewCase}`;
  }

  /** Only the public sample and the sandbox may be compared — never a hidden case. */
  function compareAllowed() {
    return E.compareAllowed(st.sandbox, st.viewCase);
  }

  function dropBaseline(stale) {
    if (!st.baseline && !st.cmpStale) return;
    st.baseline = null;
    st.cmpTick = null;
    st.cmpNote = '';
    st.cmpStale = Boolean(stale);
  }

  function sameBits(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
    return true;
  }

  function baselineMatches(testCase) {
    const base = st.baseline;
    return (
      base.levelId === st.level.id &&
      base.caseKey === caseKey() &&
      sameBits(base.a, testCase.a) &&
      sameBits(base.b, testCase.b)
    );
  }

  function keepBaseline(el) {
    if (!compareAllowed()) {
      toast(el, t('signal.compare.notAllowed'));
      return;
    }
    const testCase = currentCase();
    if (caseResult(testCase).error) {
      toast(el, t('signal.compare.keepError'));
      return;
    }
    st.baseline = {
      levelId: st.level.id,
      caseKey: caseKey(),
      circuit: E.clone(st.circuit),
      a: testCase.a.slice(),
      b: testCase.b.slice(),
    };
    st.cmpTick = null;
    st.cmpNote = '';
    st.cmpStale = false;
    renderSide(el);
  }

  function outputLabel(level, key) {
    return level.labels && level.labels[key] ? tr(level.labels[key]) : key.toUpperCase();
  }

  /** Baseline (A) against the current build (B) on the same input. */
  function compareHtml(level, testCase, result) {
    if (!compareAllowed()) return `<p class="sg-cmp__hint">${t('signal.compare.notAllowed')}</p>`;
    if (!st.baseline) {
      return st.cmpStale
        ? `<p class="sg-cmp__stale">${t('signal.compare.stale')}</p>`
        : `<p class="sg-cmp__hint">${t('signal.compare.empty')}</p>`;
    }

    const base = E.simulate(st.baseline.circuit, {
      a: testCase.a,
      b: testCase.b,
      outputs: level.outputs,
    });
    if (base.error || result.error) {
      return `<p class="sg-cmp__stale">${esc(
        t('signal.compare.invalid', { reason: errorText(base.error || result.error) }),
      )}</p>`;
    }

    const diff = E.diffOutputs(base.outputs, result.outputs, level.outputs);
    const step = 16;
    const labelW = 58;
    const rowH = 30;
    const width = labelW + level.ticks * step + 12;
    const rows = [];
    level.outputs.forEach((key) => {
      const label = outputLabel(level, key);
      const ticks = diff.channels[key].ticks;
      rows.push({ label: `${label} · ${t('signal.compare.a')}`, bits: base.outputs[key], kind: 'base', ticks });
      rows.push({ label: `${label} · ${t('signal.compare.b')}`, bits: result.outputs[key], kind: 'cur', ticks });
    });
    const height = rows.length * rowH + 20;
    const sel = st.cmpTick == null ? (diff.first ? diff.first.tick : 0) : st.cmpTick;

    let body = '';
    for (let i = 0; i <= level.ticks; i += 1) {
      if (i % 2 === 0) {
        body += `<line class="sg-wave__grid" x1="${labelW + i * step}" y1="4" x2="${labelW + i * step}" y2="${height - 18}" />`;
        body += `<text class="sg-wave__tick" x="${labelW + i * step + 1}" y="${height - 4}">${i}</text>`;
      }
    }
    body += `<line class="sg-cmp__cursor" x1="${labelW + sel * step}" y1="2" x2="${labelW + sel * step}" y2="${height - 16}" />`;

    rows.forEach((row, index) => {
      const top = 8 + index * rowH;
      const high = top + 6;
      const low = top + 20;
      body += `<text class="sg-wave__label" x="0" y="${top + 16}">${esc(row.label)}</text>`;
      row.ticks.forEach((tick) => {
        body += `<rect class="sg-cmp__diff" x="${labelW + tick * step}" y="${top}" width="${step}" height="${rowH - 4}" />`;
        body += `<path class="sg-cmp__mark" d="M ${labelW + tick * step + 3} ${top + 2} l 5 0 l -2.5 5 z" />`;
      });
      if (row.bits) {
        body += `<path class="sg-wave__line ${row.kind === 'base' ? 'is-base' : 'out'}" d="${stepPath(row.bits, labelW, high, low, step)}" />`;
      }
    });
    for (let i = 0; i < level.ticks; i += 1) {
      body += `<rect class="sg-cmp__hit" data-cmp-tick="${i}" x="${labelW + i * step}" y="2" width="${step}" height="${height - 18}" />`;
    }

    const inputs = level.inputs.map((key) => `${key.toUpperCase()}=${testCase[key][sel] ? 1 : 0}`).join(' ');
    const lines = level.outputs.map((key) => {
      const target = testCase.expected ? (testCase.expected[key] || [])[sel] : undefined;
      return t('signal.compare.detailRow', {
        key: outputLabel(level, key),
        base: (base.outputs[key] || [])[sel] || 0,
        cur: (result.outputs[key] || [])[sel] || 0,
        target: target === undefined ? '—' : target,
      });
    });
    const headline = diff.identical
      ? t('signal.compare.same')
      : t('signal.compare.first', {
          key: outputLabel(level, diff.first.key),
          tick: diff.first.tick,
          left: diff.first.left,
          right: diff.first.right,
        });

    return `
      <p class="sg-cmp__head ${diff.identical ? 'is-same' : 'is-diff'}">${esc(headline)}</p>
      <svg class="sg-wave sg-cmp__svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>
      <div class="sg-cmp__detail">
        <p class="sg-cmp__tick">${t('signal.compare.tick', { tick: sel })} · ${esc(inputs)}</p>
        ${lines.map((line) => `<p>${esc(line)}</p>`).join('')}
      </div>
      <label class="sg-cmp__note">
        <span>${t('signal.compare.note')}</span>
        <textarea class="textarea" data-cmp-note maxlength="400"
                  placeholder="${t('signal.compare.notePlaceholder')}">${esc(st.cmpNote)}</textarea>
      </label>`;
  }

  function renderSide(el) {
    const level = st.level;
    const testCase = currentCase();
    const result = caseResult(testCase);
    const label = $('#sg-waves', el);
    const caseLabel = $('[data-case-label]', el);
    if (!label) return;

    if (caseLabel) {
      caseLabel.textContent = st.sandbox
        ? t('signal.sandbox')
        : st.viewCase === 0
          ? t('signal.sample')
          : t('signal.hidden', { n: st.viewCase });
    }

    const legend =
      st.sandbox || !testCase.expected
        ? ''
        : `<div class="sg-legend"><span><i class="is-actual"></i>${t('signal.actual')}</span><span><i class="is-target"></i>${t('signal.expect')}</span></div>`;

    label.innerHTML = `${legend}${wavesSvg(level, testCase, result)}`;

    // A baseline is only meaningful for the input it was kept for.
    if (st.baseline && (!compareAllowed() || !baselineMatches(testCase))) dropBaseline(true);
    const cmpNode = $('#sg-compare', el);
    if (cmpNode) cmpNode.innerHTML = compareHtml(level, testCase, result);
    const keepBtn = $('[data-action="keep"]', el);
    if (keepBtn) keepBtn.disabled = !compareAllowed();
    const dropBtn = $('[data-action="drop"]', el);
    if (dropBtn) dropBtn.hidden = !st.baseline;

    const resultNode = $('#sg-result', el);
    if (resultNode) {
      if (!st.result) {
        resultNode.hidden = true;
        resultNode.innerHTML = '';
      } else {
        resultNode.hidden = false;
        resultNode.className = `sg-result is-${st.result.kind}`;
        resultNode.innerHTML = `
          <p class="sg-result__text">${st.result.message}</p>
          ${
            st.result.kind === 'pass'
              ? `<div class="sg-result__stars">${stars(st.result.stars)}<span>${t('signal.stars', { n: st.result.stars })}</span></div>
                 <p class="sg-result__lesson">${esc(tr(level.lesson))}</p>
                 <div class="sg-result__row">
                   <button class="btn btn--primary" data-next>${t('signal.next')}</button>
                   <button class="btn" data-to-select>${t('signal.toSelect')}</button>
                 </div>`
              : st.result.kind === 'hidden'
                ? `<button class="sg-link" data-show-sample>${t('signal.showSample')}</button>`
                : ''
          }`;
      }
    }

    const cost = $('[data-chip-cost]', el);
    if (cost)
      cost.innerHTML = `${t('signal.cost')} <b>${costNow()}</b>${st.sandbox ? '' : ` / ${level.budget}`}`;
    const depth = $('[data-chip-depth]', el);
    if (depth) depth.innerHTML = `${t('signal.delay')} <b>${depthNow()}</b>`;
  }

  function refresh(el) {
    renderPalette(el);
    renderBoard(el);
    renderSide(el);
  }

  /* ------------------------------ testing -------------------------------- */

  function structureError(level) {
    const errors = E.validate(st.circuit, level);
    if (errors.length) {
      const limit = errors.find((e) => e.code === 'limit');
      if (limit) return t('signal.errorLimit');
      return t('signal.errorLimit');
    }
    if (!st.sandbox && costNow() > level.budget) return t('signal.errorBudget');
    return null;
  }

  function testSample(el) {
    if (st.sandbox) {
      st.result = null;
      renderSide(el);
      return;
    }
    const error = structureError(st.level);
    st.viewCase = 0;
    if (error) {
      st.result = { kind: 'error', message: error };
      renderSide(el);
      return;
    }
    const testCase = st.level.cases[0];
    const result = caseResult(testCase);
    if (result.error) {
      st.result = { kind: 'error', message: errorText(result.error) };
      renderSide(el);
      return;
    }
    const diff = firstDiff(st.level, result, testCase);
    if (diff) {
      st.result = {
        kind: 'fail',
        message: t('signal.mismatch', {
          tick: diff.tick,
          expected: diff.expected,
          actual: diff.actual,
        }),
      };
    } else {
      st.result = { kind: 'ready', message: t('signal.samplePass') };
    }
    renderSide(el);
  }

  function submit(el) {
    const error = structureError(st.level);
    if (error) {
      st.result = { kind: 'error', message: error };
      renderSide(el);
      return;
    }
    const cases = st.level.cases;
    for (let i = 0; i < cases.length; i += 1) {
      const testCase = cases[i];
      const result = caseResult(testCase);
      if (result.error) {
        st.viewCase = i;
        st.result = { kind: 'error', message: errorText(result.error) };
        renderSide(el);
        return;
      }
      const diff = firstDiff(st.level, result, testCase);
      if (diff) {
        st.viewCase = i;
        st.result = {
          kind: i === 0 ? 'fail' : 'hidden',
          message:
            i === 0
              ? t('signal.mismatch', {
                  tick: diff.tick,
                  expected: diff.expected,
                  actual: diff.actual,
                })
              : t('signal.hiddenFail', { n: i, tick: diff.tick }),
        };
        renderSide(el);
        return;
      }
    }

    // Everything passed: score by par cost and par delay.
    const scored = E.starsFor(st.level, st.circuit);
    const data = progress();
    const best = Math.max(data.stars[st.level.id] || 0, scored.stars);
    data.stars[st.level.id] = best;
    const index = L.levels.findIndex((l) => l.id === st.level.id);
    if (index + 2 > data.unlocked) data.unlocked = Math.min(L.levels.length, index + 2);
    window.Store.save();
    // Twelve cleared levels earn the medal; stamp the date here, not on the wall.
    if (window.Medals && window.Medals.mark()) window.Store.save();
    st.viewCase = 0;
    st.result = {
      kind: 'pass',
      stars: scored.stars,
      message: t('signal.allPass', { n: cases.length }),
    };
    renderSide(el);
    if (window.LumaGames && window.LumaGames.record) {
      window.LumaGames.record({
        slug: 'signal-maze',
        score: scored.stars * 100 - scored.cost,
        correct: cases.length,
        wrong: 0,
        meta: { level: st.level.id, cost: scored.cost, depth: scored.depth },
      });
    }
  }

  function firstDiff(level, result, testCase) {
    for (const key of level.outputs) {
      const diff = E.compare(result.outputs[key] || [], testCase.expected[key] || []);
      if (diff) return diff;
    }
    return null;
  }

  function errorText(error) {
    if (!error) return '';
    if (error.code === 'cycle') return t('signal.errorCycle');
    if (error.code === 'limit') return t('signal.errorLimit');
    return t('signal.errorGeneric');
  }

  /* ------------------------------ lifecycle ------------------------------ */

  window.Luma.define({
    id: 'signal',
    group: 'games',
    surface: 'hidden',
    icon: 'circuit',
    order: 7,
    status: 'live',
    phase: 3,
    capabilities: [],
    mount(el, ctx) {
      view.root = el;
      view.ctx = ctx;
      if (progress().introSeen) paintSelect(el);
      else paintIntro(el, () => paintSelect(el));
    },
    unmount() {
      if (view.abort) {
        view.abort.abort();
        view.abort = null;
      }
      if (view.video) {
        view.video.pause();
        view.video = null;
      }
      view.root = null;
    },
  });
})();
