'use strict';

/**
 * lobby — 游戏大厅 / Game Lobby.
 *
 * An *immersive* route: while mounted it hides the app sidebar
 * (`body.is-lobby`) and draws the hall edge to edge. The layout is fluid
 * (clamped gutters, flexible card rows) while the type keeps its px sizes:
 * the desktop window is 1200×780 by default, and scaling a 1920 canvas down
 * to that leaves 7px body copy.
 *
 * The six cards are not decoration: each one is a real module, and the
 * numbers on them (due cards, best score, sessions today) are read from
 * Store at mount time. The panel's "看详情" tab shows the catalog copy for
 * that capability, so the lobby never invents a description that the rest
 * of the app disagrees with.
 *
 * This module owns no learning logic — it is a doorway.
 */
(function () {
  const t = (key, vars) => window.t(key, vars);
  const esc = window.Luma.esc;
  const icon = (name, size) => window.UI.icon(name, size);

  /**
   * The hall's six doors.
   *
   * `stat` names the live number the card and the panel show — keeping it
   * declarative means the copy and the figure can never drift apart.
   */
  const CARDS = [
    { id: 'play', module: 'play', cover: 'word', icon: 'leaf', stat: 'best' },
    { id: 'study', module: 'study', cover: 'memory', icon: 'book', stat: 'due' },
    { id: 'dictation', module: 'dictation', cover: 'grammar', icon: 'mic', stat: 'today' },
    { id: 'scenario', module: 'scenario', cover: 'lab', icon: 'compass', stat: 'sessions' },
    { id: 'challenge', module: 'challenge', cover: 'math', icon: 'flag', stat: 'sessions' },
    { id: 'micro', module: 'micro', cover: 'focus', icon: 'timer', stat: 'sessions' },
  ];

  /** The rail mirrors the hall, so the app sidebar can step out of the way. */
  const RAIL = [
    { id: 'home', route: 'home', icon: 'home' },
    { id: 'hub', route: 'hub', icon: 'book' },
    { id: 'lobby', route: 'lobby', icon: 'crown' },
    { id: 'stats', route: 'stats', icon: 'chart' },
    { id: 'settings', route: 'settings', icon: 'gear' },
  ];

  const CREST = `
    <svg class="lb-crest" viewBox="0 0 44 44" aria-hidden="true">
      <defs>
        <linearGradient id="lbCrestGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#F7E7A8" />
          <stop offset=".45" stop-color="#D4AF37" />
          <stop offset="1" stop-color="#8A6A22" />
        </linearGradient>
      </defs>
      <path d="M22 2.6 39 9v13.4c0 8.4-6.6 15.6-17 19.4C11.6 38 5 30.8 5 22.4V9z"
        fill="none" stroke="url(#lbCrestGold)" stroke-width="1.3" />
      <path d="M22 7.4 34.6 12v10.4c0 6.4-5 12-12.6 15.2C14.4 34.4 9.4 28.8 9.4 22.4V12z"
        fill="none" stroke="rgba(212,175,55,.42)" stroke-width=".9" />
      <path d="M22 13.6 27.4 21 22 28.4 16.6 21z" fill="url(#lbCrestGold)" opacity=".92" />
      <path d="M15 21h14" stroke="#0E1A2F" stroke-width="1.1" opacity=".55" />
    </svg>`;

  /* ------------------------------------------------------------------ */
  /* live numbers                                                        */
  /* ------------------------------------------------------------------ */

  /**
   * The figure behind one card.
   *
   * Every branch reads Store — none of them is a placeholder, and none of
   * them is cached: the hall is remounted on every visit, so a session
   * finished a minute ago is already reflected.
   */
  function liveStat(kind, due) {
    const S = window.Store;
    const today = S.today();
    if (kind === 'best') {
      return {
        value: String(S.data.game.best || 0),
        unit: t('lobby.unit.point'),
        label: t('lobby.stat.best'),
      };
    }
    if (kind === 'due') {
      return { value: String(due), unit: t('lobby.unit.card'), label: t('lobby.stat.due') };
    }
    if (kind === 'today') {
      return {
        value: String(today.reviewed || 0),
        unit: t('lobby.unit.card'),
        label: t('lobby.stat.today'),
      };
    }
    return {
      value: String(today.sessions || 0),
      unit: t('lobby.unit.times'),
      label: t('lobby.stat.today'),
    };
  }

  /** Catalog copy for a module — the one source the panel is allowed to quote. */
  function catalogDetail(moduleId) {
    const entry = window.Catalog.entries.find((e) => e.module === moduleId);
    if (!entry) return null;
    const copy = window.Catalog.localize(entry, window.I18N.lang);
    return { text: copy.d, plan: (copy.plan || []).slice(0, 3) };
  }

  /* ------------------------------------------------------------------ */
  /* markup                                                              */
  /* ------------------------------------------------------------------ */

  function cardHtml(c, due) {
    const name = t('lobby.card.' + c.id + '.name');
    const kicker = t('lobby.card.' + c.id + '.kicker');
    const desc = t('lobby.card.' + c.id + '.desc');
    const time = t('lobby.card.' + c.id + '.time');
    return `
      <button class="lb-card" data-card="${c.id}" aria-haspopup="dialog"
        aria-label="${esc(name)} — ${esc(desc)}">
        <span class="lb-card__inner">
          <span class="lb-card__cover lb-cover--${c.cover}">
            <span class="lb-card__badge">${esc(t('lobby.type.' + c.id))}</span>
            <span class="lb-card__glyph" aria-hidden="true">${
              c.id === 'scenario'
                ? '<img class="lb-card__scene-image" src="../assets/scenarios/cafe.png" alt="" />'
                : c.id === 'micro'
                  ? '<img class="lb-card__micro-image" src="../assets/micro/entry.png" alt="" />'
                  : icon(c.icon, 76)
            }</span>
            <span class="lb-card__kicker">${esc(kicker)}</span>
            <span class="lb-card__name">${esc(name)}</span>
            <span class="lb-card__play" aria-hidden="true">
              <span class="lb-card__playbtn">${icon('play', 13)}</span>
              <span class="lb-card__playtxt">${esc(t('lobby.enter'))}</span>
            </span>
          </span>
          <span class="lb-card__info">
            <span class="lb-card__row">
              <span class="lb-card__title">${esc(name)}</span>
              <span class="lb-card__meta">${esc(time)}</span>
            </span>
            <span class="lb-card__desc">${esc(desc)}</span>
          </span>
        </span>
      </button>`;
  }

  function railHtml() {
    return RAIL.map(
      (item) => `
      <button class="lb-railbtn ${item.id === 'lobby' ? 'is-active' : ''}"
        data-route="${item.route}" ${item.id === 'lobby' ? 'aria-current="page"' : ''}>
        ${icon(item.icon, 23)}
        <span class="lb-railbtn__label">${esc(t('lobby.rail.' + item.id))}</span>
      </button>`,
    ).join('');
  }

  function panelHtml(spec) {
    const stats = spec.stats
      ? `<dl class="lb-panel__meta">${spec.stats
          .map(
            (s) => `
          <div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`,
          )
          .join('')}</dl>`
      : '';
    const detail = spec.detail
      ? `<div class="lb-panel__detail" id="lb-m-detail" hidden>
          <p class="lb-detail__text">${esc(spec.detail.text)}</p>
          ${
            spec.detail.plan.length
              ? `<p class="lb-detail__label">${esc(t('lobby.detail.next'))}</p>
               <ul class="lb-detail__list">${spec.detail.plan.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`
              : ''
          }
        </div>`
      : '';
    return `
      <div class="lb-panel" role="dialog" aria-modal="true" aria-labelledby="lb-m-title">
        <span class="lb-panel__ring" aria-hidden="true"></span>
        <span class="lb-panel__diamond lb-panel__diamond--tl" aria-hidden="true"></span>
        <span class="lb-panel__diamond lb-panel__diamond--tr" aria-hidden="true"></span>
        <span class="lb-panel__diamond lb-panel__diamond--bl" aria-hidden="true"></span>
        <span class="lb-panel__diamond lb-panel__diamond--br" aria-hidden="true"></span>
        <button class="lb-panel__close" data-close aria-label="${esc(t('common.close'))}">
          ${icon('close', 18)}
        </button>
        <p class="lb-panel__eyebrow">${esc(spec.eyebrow)}</p>
        <h2 class="lb-panel__title" id="lb-m-title">${esc(spec.title)}</h2>
        <p class="lb-panel__desc">${esc(spec.desc)}</p>
        ${detail}
        ${stats}
        <div class="lb-panel__actions">
          ${spec.actions
            .map(
              (a) => `
            <button class="lb-btn lb-btn--${a.variant}" data-act="${a.act}"${
              a.expanded ? ' aria-expanded="false" aria-controls="lb-m-detail"' : ''
            }>${a.icon ? icon(a.icon, 16) : ''}<span class="lb-btn__label">${esc(a.label)}</span></button>`,
            )
            .join('')}
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* state                                                               */
  /* ------------------------------------------------------------------ */

  const state = {
    root: null,
    modal: null,
    timer: null,
    lastFocus: null,
    card: null,
    offKey: null,
    offMascot: null,
  };

  /* ------------------------------------------------------------------ */
  /* panel                                                               */
  /* ------------------------------------------------------------------ */

  function openPanel(html) {
    const modal = state.modal;
    if (!modal) return;
    modal.innerHTML = `<div class="lb-modal__backdrop" data-close></div>${html}`;
    modal.hidden = false;
    // A forced reflow instead of rAF: the window can be hidden while the
    // transition is being set up, and a hidden window never paints a frame.
    void modal.offsetWidth;
    modal.classList.add('is-open');
    const first = modal.querySelector('[data-act], [data-close]');
    if (first) first.focus({ preventScroll: true });
  }

  function closePanel() {
    const modal = state.modal;
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      modal.hidden = true;
      modal.innerHTML = '';
      if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
        state.lastFocus.focus({ preventScroll: true });
      }
    }, 240);
  }

  function openCard(card) {
    const copy = {
      name: t('lobby.card.' + card.id + '.name'),
      desc: t('lobby.card.' + card.id + '.desc'),
      time: t('lobby.card.' + card.id + '.time'),
      level: t('lobby.card.' + card.id + '.level'),
    };
    const live = liveStat(card.stat);
    state.card = card;
    state.lastFocus = document.activeElement;
    openPanel(
      panelHtml({
        eyebrow: t('lobby.panel.eyebrow'),
        title: copy.name,
        desc: copy.desc,
        detail: catalogDetail(card.module),
        stats: [
          { k: t('lobby.stat.length'), v: copy.time },
          { k: t('lobby.stat.level'), v: copy.level },
          { k: live.label, v: live.value + ' ' + live.unit },
        ],
        actions: [
          { act: 'start', label: t('lobby.panel.start'), variant: 'gold', icon: 'play' },
          {
            act: 'detail',
            label: t('lobby.panel.detail'),
            variant: 'ghost',
            icon: 'bulb',
            expanded: true,
          },
        ],
      }),
    );
  }

  function openHelp() {
    state.card = null;
    state.lastFocus = document.activeElement;
    openPanel(
      panelHtml({
        eyebrow: t('lobby.help.eyebrow'),
        title: t('lobby.help.title'),
        desc: t('lobby.help.desc'),
        stats: null,
        actions: [{ act: 'ok', label: t('common.close'), variant: 'gold' }],
      }),
    );
  }

  /* ------------------------------------------------------------------ */
  /* mount                                                               */
  /* ------------------------------------------------------------------ */

  function mount(el, ctx) {
    const S = window.Store;
    const due = S.dueTotal();
    const today = S.today();
    const streak = S.data.streak.count || 0;
    const sound = S.data.settings.sound !== false;

    el.innerHTML = `
      <div class="lb" id="lb-root">
        <div class="lb__bg" aria-hidden="true"></div>
        <div class="lb__veil" aria-hidden="true"></div>

        <div class="lb__stage">
          <header class="lb-top">
            <span class="lb-top__brand">${CREST}<span class="lb-top__name">BAISTUDY</span></span>
            <span class="lb-top__spacer"></span>
            <div class="lb-tools">
              <button class="lb-tool" data-tool="settings" aria-label="${esc(t('lobby.tool.settings'))}">
                ${icon('sliders', 20)}<span class="lb-tool__tip">${esc(t('lobby.tool.settings'))}</span>
              </button>
              <button class="lb-tool ${sound ? '' : 'is-off'}" data-tool="sound"
                aria-pressed="${sound}" aria-label="${esc(t('lobby.tool.sound'))}">
                ${icon('music', 20)}<span class="lb-tool__tip">${esc(t('lobby.tool.sound'))}</span>
              </button>
              <button class="lb-tool" data-tool="tasks" aria-label="${esc(t('lobby.tool.tasks'))}">
                ${icon('target', 20)}<span class="lb-tool__tip">${esc(t('lobby.tool.tasks'))}</span>
              </button>
              <button class="lb-tool" data-tool="help" aria-label="${esc(t('lobby.tool.help'))}">
                ${icon('bulb', 20)}<span class="lb-tool__tip">${esc(t('lobby.tool.help'))}</span>
              </button>
            </div>
          </header>

          <div class="lb-body">
            <nav class="lb-rail" aria-label="${esc(t('lobby.rail.label'))}">${railHtml()}</nav>

            <main class="lb-main">
              <div class="lb-head">
                <div class="lb-head__left">
                  <p class="lb-eyebrow">${esc(t('lobby.eyebrow'))}</p>
                  <div class="lb-head__row">
                    <h1 class="lb-title">${esc(t('lobby.title'))}</h1>
                    <p class="lb-lede">${esc(t('lobby.lede'))}</p>
                  </div>
                </div>
                <dl class="lb-stats">
                  <div class="lb-stat">
                    <dt>${esc(t('lobby.streak'))}</dt>
                    <dd><b>${streak}</b><em>${esc(t('lobby.unit.day'))}</em></dd>
                  </div>
                  <div class="lb-stat">
                    <dt>${esc(t('lobby.focus'))}</dt>
                    <dd><b>${today.focusMin || 0}</b><em>${esc(t('lobby.unit.min'))}</em></dd>
                  </div>
                  <div class="lb-stat">
                    <dt>${esc(t('lobby.reviewed'))}</dt>
                    <dd><b>${today.reviewed || 0}</b><em>${esc(t('lobby.unit.card'))}</em></dd>
                  </div>
                </dl>
              </div>

              <div class="lb-grid" id="lb-grid">${CARDS.map((c) => cardHtml(c, due)).join('')}</div>

              <div class="lb-dock">
                <button class="lb-cta" id="lb-cta">
                  <span class="lb-cta__label">${esc(t('lobby.cta'))}</span>
                  <span class="lb-cta__sheen" aria-hidden="true"></span>
                </button>
              </div>
            </main>
          </div>

          <div class="lb-mascot" aria-hidden="true">
            <span class="lb-mascot__halo"></span>
            <span class="lb-mascot__float">
              <video class="lb-mascot__video" id="lb-mascot" autoplay muted loop playsinline
                poster="../assets/lobby/mascot.png" src="../assets/lobby/mascot.webm"></video>
              <img class="lb-mascot__fallback" id="lb-mascot-fallback" src="../assets/lobby/mascot.png" alt="" hidden />
            </span>
            <span class="lb-mascot__shadow"></span>
          </div>

          <div class="lb-modal" id="lb-modal" hidden></div>
        </div>
      </div>`;

    state.root = el.querySelector('#lb-root');
    state.modal = el.querySelector('#lb-modal');
    document.body.classList.add('is-lobby');

    /* ----------------------------- mascot ----------------------------- */
    const video = el.querySelector('#lb-mascot');
    const fallback = el.querySelector('#lb-mascot-fallback');
    if (video && fallback) {
      video.addEventListener('error', () => {
        video.hidden = true;
        fallback.hidden = false;
      });
      // Autoplay is refused while the window is still hidden or occluded, and a
      // <video> that gets re-attached can pause itself. Keep nudging it until it
      // really runs — the poster frame covers the gap in the meantime.
      const ac = new AbortController();
      const opts = { signal: ac.signal };
      let tries = 0;
      const wake = () => {
        if (!video.paused || document.hidden || tries++ > 6) return;
        const played = video.play();
        if (played && typeof played.catch === 'function') played.catch(() => {});
      };
      wake();
      video.addEventListener('canplay', wake, opts);
      document.addEventListener('visibilitychange', wake, opts);
      window.addEventListener('pointerdown', wake, Object.assign({ passive: true }, opts));
      state.offMascot = () => ac.abort();
    }

    /* ------------------------------ cards ----------------------------- */
    el.querySelector('#lb-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-card]');
      if (!btn) return;
      const card = CARDS.find((c) => c.id === btn.dataset.card);
      if (!card) return;
      // 210ms of "the card is coming forward" before the panel takes over.
      btn.classList.add('is-opening');
      setTimeout(() => {
        btn.classList.remove('is-opening');
        openCard(card);
      }, 200);
    });

    /* ------------------------------- rail ----------------------------- */
    el.querySelector('.lb-rail').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-route]');
      if (!btn) return;
      const route = btn.dataset.route;
      if (route === 'lobby') return;
      ctx.go(route);
    });

    /* ------------------------------ tools ----------------------------- */
    el.querySelector('.lb-tools').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tool]');
      if (!btn) return;
      const tool = btn.dataset.tool;
      if (tool === 'settings') return ctx.go('settings');
      if (tool === 'tasks') return ctx.go('challenge');
      if (tool === 'help') return openHelp();
      // sound: the single preference the whole app already honours
      const next = !(window.Store.data.settings.sound !== false);
      window.Store.data.settings.sound = next;
      window.Store.save();
      btn.classList.toggle('is-off', !next);
      btn.setAttribute('aria-pressed', String(next));
      if (next && window.chime) window.chime();
      window.UI.toast(t(next ? 'lobby.soundOn' : 'lobby.soundOff'));
    });

    /* ------------------------------- cta ------------------------------ */
    const cta = el.querySelector('#lb-cta');
    cta.addEventListener('click', () => {
      const deck = window.Store.data.decks.find((d) => window.Store.dueCards(d).length);
      if (deck) ctx.go('study', { mode: 'review', deckId: deck.id });
      else ctx.go('study');
    });

    /* ------------------------------ panel ----------------------------- */
    state.modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) {
        closePanel();
        return;
      }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const which = act.dataset.act;
      if (which === 'start') {
        const target = state.card && state.card.module;
        closePanel();
        if (target) setTimeout(() => ctx.go(target), 120);
        return;
      }
      if (which === 'detail') {
        const detail = state.modal.querySelector('#lb-m-detail');
        if (!detail) return;
        const open = detail.hidden;
        detail.hidden = !open;
        act.setAttribute('aria-expanded', String(open));
        const label = act.querySelector('.lb-btn__label');
        if (label) label.textContent = t(open ? 'lobby.panel.collapse' : 'lobby.panel.detail');
        return;
      }
      closePanel();
    });

    /* ---------------------------- keyboard ---------------------------- */
    const onKey = (e) => {
      if (state.modal && !state.modal.hidden) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closePanel();
          return;
        }
        if (e.key === 'Tab') {
          const items = Array.from(state.modal.querySelectorAll('button:not([hidden])')).filter(
            (b) => b.offsetParent !== null,
          );
          if (!items.length) return;
          const first = items[0];
          const last = items[items.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }
      // Space/Enter on nothing in particular starts the session.
      const idle = !document.activeElement || document.activeElement === document.body;
      if (idle && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        cta.click();
      }
    };
    document.addEventListener('keydown', onKey);
    state.offKey = () => document.removeEventListener('keydown', onKey);
  }

  /* ------------------------------------------------------------------ */
  /* unmount                                                             */
  /* ------------------------------------------------------------------ */

  function unmount() {
    clearTimeout(state.timer);
    state.timer = null;
    if (state.offKey) {
      state.offKey();
      state.offKey = null;
    }
    if (state.offMascot) {
      state.offMascot();
      state.offMascot = null;
    }
    const video = document.getElementById('lb-mascot');
    if (video && !video.hidden) video.pause();
    document.body.classList.remove('is-lobby');
    state.root = null;
    state.modal = null;
    state.card = null;
  }

  /* ------------------------------ manifest ------------------------------- */
  window.Luma.define({
    id: 'lobby',
    group: 'practice',
    surface: 'nav',
    icon: 'crown',
    order: 0,
    status: 'live',
    phase: 1,
    capabilities: ['game'],
    mount,
    unmount,
  });
})();
