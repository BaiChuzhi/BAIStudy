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
    { id: 'play', module: 'play', cover: 'word', art: 'play', icon: 'leaf', stat: 'best' },
    { id: 'study', module: 'study', cover: 'memory', art: 'study', icon: 'book', stat: 'due' },
    {
      id: 'dictation',
      module: 'dictation',
      cover: 'grammar',
      art: 'dictation',
      icon: 'mic',
      stat: 'today',
    },
    {
      id: 'scenario',
      module: 'scenario',
      cover: 'lab',
      art: 'scenario',
      icon: 'compass',
      stat: 'sessions',
    },
    {
      id: 'challenge',
      module: 'challenge',
      cover: 'math',
      art: 'challenge',
      icon: 'flag',
      stat: 'sessions',
    },
    {
      id: 'micro',
      module: 'micro',
      cover: 'focus',
      art: 'micro',
      icon: 'timer',
      stat: 'sessions',
    },
  ];

  /**
   * The rail is the lobby's own navigation now — five sections inside this
   * route, not five shortcuts out of it. Leaving the hall is the last button
   * (`data-exit`), which keeps the rail honest: everything above it changes
   * the page you are looking at, not the page you are on.
   */
  const SECTIONS = [
    { id: 'hall', icon: 'crown' },
    { id: 'games', icon: 'play' },
    { id: 'ranking', icon: 'star' },
    { id: 'records', icon: 'chart' },
    { id: 'settings', icon: 'gear' },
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
      <button class="lb-card ${c.art ? 'lb-card--art' : ''}" data-card="${c.id}"
        aria-haspopup="dialog" aria-label="${esc(name)} — ${esc(desc)}">
        <span class="lb-card__inner">
          ${
            c.art
              ? `<img class="lb-card__art" src="../assets/lobby/hall-${c.art}.jpg" alt=""
                      decoding="async" />`
              : ''
          }
          <span class="lb-card__cover lb-cover--${c.cover}">
            <span class="lb-card__badge">${esc(t('lobby.type.' + c.id))}</span>
            <span class="lb-card__glyph" aria-hidden="true">${c.art ? '' : icon(c.icon, 76)}</span>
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
    const buttons = SECTIONS.map(
      (item) => `
      <button class="lb-railbtn ${item.id === state.section ? 'is-active' : ''}"
        data-section="${item.id}" type="button"
        ${item.id === state.section ? 'aria-current="page"' : ''}>
        ${icon(item.icon, 23)}
        <span class="lb-railbtn__label">${esc(t('lobby.sec.' + item.id))}</span>
      </button>`,
    ).join('');
    return `${buttons}
      <button class="lb-railbtn lb-railbtn--exit" data-exit="1" type="button">
        ${icon('arrowLeft', 21)}
        <span class="lb-railbtn__label">${esc(t('lobby.rail.exit'))}</span>
      </button>`;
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

  /** The router context from mount(), kept for section-level navigation. */
  let ctxRef = null;

  const state = {
    root: null,
    modal: null,
    timer: null,
    lastFocus: null,
    card: null,
    offKey: null,
    offMascot: null,

    /* sections */
    section: 'hall',
    library: null, // games from games:catalog (or the local manifest)
    libSource: 'local', // 'db' | 'local'
    libError: '',
    libLoading: false,
    rankSlug: '', // '' means "every game"
    rankRows: null,
    rankLoading: false,
    recordRows: null, // null = not fetched yet
    recordLoading: false,
    recordSlug: '',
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

  /** The hall: six doors, the live numbers in the header, the start button. */
  function hallHtml() {
    const S = window.Store;
    const due = S.dueTotal();
    const today = S.today();
    const streak = S.data.streak.count || 0;
    return `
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
              </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* sections                                                            */
  /* ------------------------------------------------------------------ */

  const GAME_LIST = () => (window.LobbyGames ? window.LobbyGames.list() : []);

  const gameName = (slug) => t('lobby.g.' + slug + '.name');
  const gameDesc = (slug) => t('lobby.g.' + slug + '.desc');
  const statusLabel = (status) => t('lobby.status.' + (status || 'live'));

  /** Best score and play count from the offline mirror, for one game. */
  function localStat(slug) {
    const rows = window.LumaGames ? window.LumaGames.log(slug) : [];
    let best = 0;
    let lastAt = null;
    for (const row of rows) {
      if ((row.score || 0) > best) best = row.score;
      if (!lastAt || (row.at && row.at > lastAt)) lastAt = row.at || lastAt;
    }
    return { plays: rows.length, best, lastAt };
  }

  /**
   * The library rows. When the catalog answered, its numbers come from the
   * server (all devices); otherwise the local mirror fills them in and the
   * source chip says "local" instead of pretending.
   */
  function libraryRows() {
    if (state.library && state.library.length) return state.library;
    return GAME_LIST().map((g) => Object.assign({}, g, localStat(g.slug), { offline: true }));
  }

  function sourceChip() {
    const db = state.libSource === 'db';
    const label = db ? t('lobby.src.db') : t('lobby.src.local');
    const hint = db ? t('lobby.src.dbHint') : t('lobby.src.localHint');
    return `<span class="lb-src ${db ? 'is-db' : 'is-local'}" title="${esc(hint)}">
      ${icon(db ? 'check' : 'refresh', 12)} ${esc(label)}
    </span>`;
  }

  function sectionHead(eyebrowKey, titleKey, ledeKey) {
    return `
      <div class="lb-sec__head">
        <p class="lb-eyebrow">${esc(t(eyebrowKey))}</p>
        <h1 class="lb-title">${esc(t(titleKey))}</h1>
        <p class="lb-lede">${esc(t(ledeKey))}</p>
      </div>`;
  }

  /* ------------------------------- library ------------------------------ */

  function libraryCard(g) {
    const live = g.status !== 'planned' && g.module;
    const stat = typeof g.plays === 'number' ? g : localStat(g.slug);
    return `
      <article class="lb-gcard is-${g.status}" data-game="${esc(g.slug)}">
        <div class="lb-gcard__cover lb-cover--${esc(g.accent || 'gold')}">
          ${
            // A real <img>, not a CSS custom property: url() inside a custom
            // property resolves against the stylesheet, which would point at
            // renderer/assets instead of the app's assets folder.
            g.cover
              ? `<img class="lb-gcard__photo" src="../${esc(g.cover)}" alt="" decoding="async" />`
              : ''
          }
          <span class="lb-gcard__tag">${esc(statusLabel(g.status))}</span>
        </div>
        <div class="lb-gcard__body">
          <h3 class="lb-gcard__title">${esc(gameName(g.slug))}</h3>
          <p class="lb-gcard__desc">${esc(gameDesc(g.slug))}</p>
          <ul class="lb-gcard__plan">
            ${(g.plan || [])
              .slice(0, 3)
              .map((line) => `<li>${esc(line)}</li>`)
              .join('')}
          </ul>
        </div>
        <div class="lb-gcard__side">
          <span class="lb-metric"><b>${stat.best || 0}</b><i>${esc(t('lobby.lib.best'))}</i></span>
          <span class="lb-metric"><b>${stat.plays || 0}</b><i>${esc(t('lobby.lib.plays'))}</i></span>
          <button class="lb-btn ${live ? '' : 'is-ghost'}" type="button"
            data-act="${live ? 'open' : 'plan'}" data-game="${esc(g.slug)}">
            ${esc(live ? t('lobby.lib.enter') : t('lobby.lib.soon'))}
          </button>
        </div>
      </article>`;
  }

  function libraryHtml() {
    const rows = libraryRows();
    return `
      <div class="lb-sec">
        ${sectionHead('lobby.sec.games', 'lobby.lib.title', 'lobby.lib.lede')}
        <div class="lb-sec__bar">
          ${sourceChip()}
          <span class="lb-sec__count">${esc(t('lobby.lib.count', { n: rows.length }))}</span>
        </div>
        ${
          state.libLoading && !state.library
            ? `<p class="lb-sec__empty">${esc(t('lobby.lib.loading'))}</p>`
            : `<div class="lb-lib">${rows.map(libraryCard).join('')}</div>`
        }
      </div>`;
  }

  /* ------------------------------- ranking ------------------------------ */

  function rankChips() {
    const games = libraryRows();
    const items = [{ slug: '', name: t('lobby.rank.all') }].concat(
      games.map((g) => ({ slug: g.slug, name: gameName(g.slug) })),
    );
    return `<div class="lb-chips" id="lb-rank-chips">
      ${items
        .map(
          (item) => `<button class="lb-chip ${state.rankSlug === item.slug ? 'is-active' : ''}"
            type="button" data-rank="${esc(item.slug)}">${esc(item.name)}</button>`,
        )
        .join('')}
    </div>`;
  }

  function rankingHtml() {
    const rows = state.rankRows || [];
    return `
      <div class="lb-sec">
        ${sectionHead('lobby.sec.ranking', 'lobby.rank.title', 'lobby.rank.lede')}
        <div class="lb-sec__bar">${sourceChip()}${rankChips()}</div>
        ${
          state.rankLoading
            ? `<p class="lb-sec__empty">${esc(t('lobby.rank.loading'))}</p>`
            : rows.length
              ? `<ol class="lb-rank">
                  ${rows
                    .map(
                      (row) => `
                    <li class="lb-rank__row ${row.rank <= 3 ? 'is-top' : ''}">
                      <span class="lb-rank__no">${row.rank}</span>
                      <span class="lb-rank__name">${esc(row.player)}</span>
                      <span class="lb-rank__score">${row.score}</span>
                      <span class="lb-rank__plays">${esc(t('lobby.rank.plays', { n: row.plays }))}</span>
                    </li>`,
                    )
                    .join('')}
                </ol>`
              : `<div class="lb-empty">
                  <p class="lb-empty__title">${esc(t('lobby.rank.emptyTitle'))}</p>
                  <p class="lb-empty__text">${esc(t('lobby.rank.emptyText'))}</p>
                </div>`
        }
      </div>`;
  }

  /* ------------------------------- records ------------------------------ */

  function recordChips() {
    const games = libraryRows();
    const items = [{ slug: '', name: t('lobby.rec.all') }].concat(
      games.map((g) => ({ slug: g.slug, name: gameName(g.slug) })),
    );
    return `<div class="lb-chips" id="lb-rec-chips">
      ${items
        .map(
          (item) => `<button class="lb-chip ${state.recordSlug === item.slug ? 'is-active' : ''}"
            type="button" data-rec="${esc(item.slug)}">${esc(item.name)}</button>`,
        )
        .join('')}
    </div>`;
  }

  function recordRows() {
    const filter = state.recordSlug;
    const rows = state.recordRows;
    if (rows) return filter ? rows.filter((row) => row.slug === filter) : rows;
    return window.LumaGames ? window.LumaGames.log(filter) : [];
  }

  function fmtWhen(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function recordsHtml() {
    const rows = recordRows();
    return `
      <div class="lb-sec">
        ${sectionHead('lobby.sec.records', 'lobby.rec.title', 'lobby.rec.lede')}
        <div class="lb-sec__bar">${sourceChip()}${recordChips()}</div>
        ${
          state.recordLoading && !state.recordRows
            ? `<p class="lb-sec__empty">${esc(t('lobby.rec.loading'))}</p>`
            : rows.length
              ? `<ul class="lb-rec">
                  ${rows
                    .map(
                      (row) => `
                    <li class="lb-rec__row">
                      <span class="lb-rec__game">${esc(gameName(row.slug))}</span>
                      <span class="lb-rec__score">${row.score}</span>
                      <span class="lb-rec__meta">${esc(t('lobby.rec.acc', { c: row.correct || 0, w: row.wrong || 0 }))}</span>
                      <span class="lb-rec__when">${esc(fmtWhen(row.at || row.playedAt))}</span>
                    </li>`,
                    )
                    .join('')}
                </ul>`
              : `<div class="lb-empty">
                  <p class="lb-empty__title">${esc(t('lobby.rec.emptyTitle'))}</p>
                  <p class="lb-empty__text">${esc(t('lobby.rec.emptyText'))}</p>
                </div>`
        }
      </div>`;
  }

  /* ------------------------------- settings ----------------------------- */

  function settingsHtml() {
    const S = window.Store;
    const name = S.data.profile.name || '';
    const sound = S.data.settings.sound !== false;
    const reduced = document.documentElement.getAttribute('data-motion') === 'reduced';
    return `
      <div class="lb-sec">
        ${sectionHead('lobby.sec.settings', 'lobby.set.title', 'lobby.set.lede')}
        <div class="lb-set">
          <label class="lb-set__row">
            <span class="lb-set__label">${esc(t('lobby.set.name'))}</span>
            <input class="lb-input" id="lb-name" type="text" maxlength="32"
              value="${esc(name)}" placeholder="${esc(t('lobby.set.nameHint'))}" />
          </label>
          <label class="lb-set__row lb-set__row--switch">
            <span class="lb-set__label">${esc(t('lobby.set.sound'))}</span>
            <button class="lb-switch ${sound ? 'is-on' : ''}" id="lb-sound" type="button"
              aria-pressed="${sound}"><span></span></button>
          </label>
          <label class="lb-set__row lb-set__row--switch">
            <span class="lb-set__label">${esc(t('lobby.set.motion'))}</span>
            <button class="lb-switch ${reduced ? '' : 'is-on'}" id="lb-motion" type="button"
              aria-pressed="${!reduced}"><span></span></button>
          </label>
          <div class="lb-set__row lb-set__row--stack">
            <span class="lb-set__label">${esc(t('lobby.set.db'))}</span>
            ${sourceChip()}
            <button class="lb-btn is-ghost lb-btn--sm" id="lb-open-settings" type="button">
              ${esc(t('lobby.set.open'))}
            </button>
          </div>
          <p class="lb-set__hint">${esc(t('lobby.set.dbHint'))}</p>
        </div>
      </div>`;
  }

  /* ------------------------------ dispatch ------------------------------ */

  function sectionHtml() {
    if (state.section === 'games') return libraryHtml();
    if (state.section === 'ranking') return rankingHtml();
    if (state.section === 'records') return recordsHtml();
    if (state.section === 'settings') return settingsHtml();
    return hallHtml();
  }

  /**
   * Swap the main column without remounting the route: the crest, the tools
   * and (on the hall) the mascot keep their state, only the content changes.
   */
  function paintSection() {
    const root = state.root;
    if (!root) return;
    root.dataset.section = state.section;
    const main = root.querySelector('#lb-main');
    if (!main) return;
    main.innerHTML = sectionHtml();
    const active = root.querySelector(`.lb-railbtn[data-section="${state.section}"]`);
    root.querySelectorAll('.lb-railbtn[data-section]').forEach((btn) => {
      const on = btn === active;
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    bindSection(main);
  }

  /* ------------------------------- data --------------------------------- */

  async function loadCatalog(force) {
    if (state.library && !force) return;
    state.libLoading = true;
    const bridge = window.luma && window.luma.games;
    if (!bridge) {
      state.library = null;
      state.libSource = 'local';
      state.libLoading = false;
      return;
    }
    try {
      const res = await bridge.catalog();
      if (res && Array.isArray(res.games) && res.games.length) {
        state.library = res.games;
        state.libSource = res.source === 'db' ? 'db' : 'local';
        state.libError = '';
      } else {
        state.library = null;
        state.libSource = 'local';
        state.libError = (res && (res.code || res.error)) || '';
      }
    } catch (err) {
      state.library = null;
      state.libSource = 'local';
      state.libError = String((err && err.message) || '');
    }
    state.libLoading = false;
  }

  async function loadRanking(slug) {
    state.rankLoading = true;
    const bridge = window.luma && window.luma.games;
    if (!bridge) {
      state.rankRows = [];
      state.rankLoading = false;
      return;
    }
    try {
      const res = await bridge.ranking(slug || '', 10);
      state.rankRows = (res && res.rows) || [];
      if (res && res.source) state.libSource = res.source === 'db' ? 'db' : state.libSource;
    } catch {
      state.rankRows = [];
    }
    state.rankLoading = false;
  }

  async function loadRecords() {
    state.recordLoading = true;
    const bridge = window.luma && window.luma.games;
    if (!bridge) {
      state.recordRows = null; // fall back to the local mirror
      state.recordLoading = false;
      return;
    }
    try {
      const res = await bridge.recent(30);
      state.recordRows = res && res.ok && res.rows && res.rows.length ? res.rows : null;
      if (res && res.source) state.libSource = res.source === 'db' ? 'db' : state.libSource;
    } catch {
      state.recordRows = null;
    }
    state.recordLoading = false;
  }

  function openSection(id) {
    if (!id || state.section === id) return;
    state.section = id;
    paintSection();
    if (id === 'games' && !state.library) {
      loadCatalog().then(() => {
        if (state.section === 'games') paintSection();
      });
    }
    if (id === 'ranking') {
      if (!state.library) loadCatalog().then(() => paintSection());
      // Always re-read: a run finished five seconds ago must show up here.
      loadRanking(state.rankSlug).then(() => {
        if (state.section === 'ranking') paintSection();
      });
    }
    if (id === 'records') {
      loadRecords().then(() => {
        if (state.section === 'records') paintSection();
      });
    }
  }

  /**
   * Everything the main column can click. Called on mount and after every
   * section swap, so the listeners always belong to the nodes on screen.
   */
  function bindSection(main) {
    const grid = main.querySelector('#lb-grid');
    if (grid) {
      grid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-card]');
        if (!btn) return;
        const card = CARDS.find((c) => c.id === btn.dataset.card);
        if (!card) return;
        btn.classList.add('is-opening');
        setTimeout(() => {
          btn.classList.remove('is-opening');
          openCard(card);
        }, 200);
      });
    }

    const cta = main.querySelector('#lb-cta');
    if (cta) {
      cta.addEventListener('click', () => {
        const deck = window.Store.data.decks.find((d) => window.Store.dueCards(d).length);
        if (deck) ctxRef.go('study', { mode: 'review', deckId: deck.id });
        else ctxRef.go('study');
      });
    }

    main.querySelectorAll('[data-act][data-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.dataset.game;
        const game = libraryRows().find((g) => g.slug === slug);
        if (!game) return;
        if (btn.dataset.act === 'open' && game.module) ctxRef.go(game.module);
        else openGamePlan(game);
      });
    });

    const rankChips = main.querySelector('#lb-rank-chips');
    if (rankChips) {
      rankChips.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-rank]');
        if (!chip) return;
        state.rankSlug = chip.dataset.rank;
        state.rankRows = null;
        paintSection();
        loadRanking(state.rankSlug).then(() => {
          if (state.section === 'ranking') paintSection();
        });
      });
    }

    const recChips = main.querySelector('#lb-rec-chips');
    if (recChips) {
      recChips.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-rec]');
        if (!chip) return;
        state.recordSlug = chip.dataset.rec;
        paintSection();
      });
    }

    const nameInput = main.querySelector('#lb-name');
    if (nameInput) {
      nameInput.addEventListener('change', () => {
        window.Store.data.profile.name = nameInput.value.trim().slice(0, 32);
        window.Store.save();
        window.UI.toast(t('lobby.set.saved'));
      });
    }

    const soundSwitch = main.querySelector('#lb-sound');
    if (soundSwitch) {
      soundSwitch.addEventListener('click', () => {
        const next = !(window.Store.data.settings.sound !== false);
        window.Store.data.settings.sound = next;
        window.Store.save();
        soundSwitch.classList.toggle('is-on', next);
        soundSwitch.setAttribute('aria-pressed', String(next));
        if (next && window.chime) window.chime();
      });
    }

    const motionSwitch = main.querySelector('#lb-motion');
    if (motionSwitch) {
      motionSwitch.addEventListener('click', () => {
        // Motion is an appearance preference, not a lobby one: write it
        // through Prefs so every module and the next boot agree.
        const reduced = document.documentElement.getAttribute('data-motion') === 'reduced';
        const next = reduced ? 'full' : 'reduced';
        if (window.Prefs) window.Prefs.setAp('motion', next);
        else document.documentElement.setAttribute('data-motion', next);
        const on = next === 'full';
        motionSwitch.classList.toggle('is-on', on);
        motionSwitch.setAttribute('aria-pressed', String(on));
      });
    }

    const openSettings = main.querySelector('#lb-open-settings');
    if (openSettings) {
      openSettings.addEventListener('click', () => ctxRef.go('settings', { focus: 'db' }));
    }
  }

  /** The placeholder sheet: what the game will do once it exists. */
  function openGamePlan(game) {
    state.card = null;
    state.lastFocus = document.activeElement;
    openPanel(
      panelHtml({
        eyebrow: statusLabel(game.status),
        title: gameName(game.slug),
        desc: gameDesc(game.slug),
        stats: [
          { k: t('lobby.lib.best'), v: String(game.best || 0) },
          { k: t('lobby.lib.plays'), v: String(game.plays || 0) },
        ],
        actions: [{ act: 'ok', label: t('common.close'), variant: 'gold' }],
      }),
    );
  }

  /* ------------------------------------------------------------------ */
  /* mount                                                               */
  /* ------------------------------------------------------------------ */

  function mount(el, ctx) {
    state.offKey?.();
    state.offMascot?.();
    ctxRef = ctx;
    // The hall's own numbers are computed in hallHtml(); mount only needs the
    // sound flag for the top bar.
    const sound = window.Store.data.settings.sound !== false;

    el.innerHTML = `
      <div class="lb" id="lb-root" data-section="${state.section}">
        <div class="lb__bg" aria-hidden="true"></div>
        <div class="lb__veil" aria-hidden="true"></div>

        <div class="lb__stage">
          <header class="lb-top">
            <span class="lb-top__brand">${CREST}<span class="lb-top__name">BAISTUDY</span></span>
            <span class="lb-top__spacer"></span>
            <button type="button" class="sky-enter" data-world>${t('lobby.world')}</button>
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

            <main class="lb-main" id="lb-main">${sectionHtml()}</main>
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
    const launch = el.querySelector('[data-world]');
    launch.onclick = () => window.Academy.open();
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

    /* ---------------------------- main column -------------------------- */
    bindSection(el.querySelector('#lb-main'));

    /* ------------------------------- rail ----------------------------- */
    el.querySelector('.lb-rail').addEventListener('click', (e) => {
      const exit = e.target.closest('[data-exit]');
      if (exit) {
        ctx.go('hub');
        return;
      }
      const btn = e.target.closest('[data-section]');
      if (!btn) return;
      openSection(btn.dataset.section);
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
      if (idle && state.section === 'hall' && (e.key === 'Enter' || e.key === ' ')) {
        const cta = document.getElementById('lb-cta');
        if (!cta) return;
        e.preventDefault();
        cta.click();
      }
    };
    document.addEventListener('keydown', onKey);
    state.offKey = () => document.removeEventListener('keydown', onKey);

    // Academy launch and return are owned by the application shell.
    // Warm the catalog in the background: the library and the two pickers
    // all read it, and waiting for it on click would show a flash of empty.
    loadCatalog().catch(() => {});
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
    state.section = 'hall';
    state.rankRows = null;
    state.recordRows = null;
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
