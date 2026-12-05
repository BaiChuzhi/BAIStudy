'use strict';

/**
 * hub — the Learning Hub.
 *
 * Renders the capability catalog (see js/catalog.js): everything BAIStudy does
 * today, everything in beta, and everything on the roadmap — organised by
 * the four product pillars. Live entries navigate to their module; planned
 * entries open a roadmap sheet. This module owns *no* learning logic; it is
 * a window over Catalog + BAIStudy.
 */
(function () {
  const state = { cat: 'all', q: '', status: 'all' };
  let searchTimer = null;

  const TONES = { ai: 'sage', model: 'sand', method: 'sky', eco: 'rose' };

  function pill(status) {
    const cls = { live: 'is-live', beta: 'is-beta', soon: 'is-soon' }[status];
    return `<span class="pill ${cls}">${window.t('hub.status.' + status)}</span>`;
  }

  // 同一入口下的能力一起展示；搜索任一子项也应找到可打开的主卡。
  const groups = window.Catalog.entries
    .filter((entry) => !entry.hubParent)
    .map((entry) => [entry, ...window.Catalog.entries.filter((e) => e.hubParent === entry.id)]);

  function gridContent() {
    const lang = window.I18N.lang;
    const q = state.q.trim().toLowerCase();
    const matches = (e) => {
      if (state.cat !== 'all' && e.cat !== state.cat) return false;
      if (state.status === 'available' && e.status === 'soon') return false;
      if (state.status === 'planned' && e.status !== 'soon') return false;
      if (!q) return true;
      const c = window.Catalog.localize(e, lang);
      const terms = [c.t, c.d];
      if (e.id === 'dictation' || e.hubParent === 'dictation') {
        terms.push(window.t('hub.practiceTitle'), window.t('hub.practice.' + e.id), e.zh.t, e.en.t);
      }
      return terms.join(' ').toLowerCase().includes(q);
    };
    return (
      groups
        .filter((group) => group.some(matches))
        .map(([entry, ...included]) => card(entry, included))
        .join('') || `<div class="empty-state"><strong>${window.t('hub.noMatch')}</strong></div>`
    );
  }

  /** Entries whose outside icon is a photograph instead of a line icon. */
  const PHOTO_ICONS = {
    scenario: '../assets/scenarios/cafe.png',
    micro: '../assets/micro/entry.png',
    video: '../assets/lessons/entry.png',
    dictation: '../assets/dictation/entry.png',
  };

  function includedCard(entry) {
    const c = window.Catalog.localize(entry);
    return `<span class="hub-card hub-card--included">
      <span class="hub-card__title">${window.Luma.esc(c.t)} ${pill(entry.status)}</span>
      <span class="hub-card__desc">${window.Luma.esc(c.d)}</span>
    </span>`;
  }

  function card(entry, included) {
    if (entry.id === 'dictation') {
      return `<section class="hub-card" data-practice-group aria-labelledby="hub-practice-title">
        <span class="hub-card__ic hub-card__ic--photo"><img src="${PHOTO_ICONS.dictation}" alt="" decoding="async" /></span>
        <div class="hub-card__body">
          <strong class="hub-card__title" id="hub-practice-title">${window.t('hub.practiceTitle')} ${pill(entry.status)}</strong>
          <span class="hub-card__desc">${window.t('hub.practiceDesc')}</span>
          <div class="chips">${[entry, ...included]
            .map(
              (e) =>
                `<button class="chip" data-entry="${e.id}">${window.t('hub.practice.' + e.id)}</button>`,
            )
            .join('')}</div>
        </div>
      </section>`;
    }
    const c = window.Catalog.localize(entry, window.I18N.lang);
    const tone = TONES[entry.cat] || 'sage';
    const photo = PHOTO_ICONS[entry.id];
    return `
      <button class="hub-card ${entry.module ? '' : 'is-static'}" data-entry="${entry.id}">
        <span class="hub-card__ic ${photo ? 'hub-card__ic--photo' : 'hub-card__ic--' + tone}">${
          // Eager on purpose: three local images, all above the fold — lazy
          // would defer them for no saving at all.
          photo ? `<img src="${photo}" alt="" decoding="async" />` : window.UI.icon(entry.icon, 20)
        }</span>
        <span class="hub-card__body">
          <span class="hub-card__title">${window.Luma.esc(c.t)} ${pill(entry.status)}</span>
          <span class="hub-card__desc">${window.Luma.esc(c.d)}</span>
          ${included.map(includedCard).join('')}
        </span>
        <span class="hub-card__go">${window.UI.icon(entry.module ? 'chevronRight' : 'timer', 16)}</span>
      </button>`;
  }

  function roadmapModal(entry) {
    const c = window.Catalog.localize(entry, window.I18N.lang);
    const cat = window.Catalog.categories.find((k) => k.id === entry.cat);
    const catName = window.I18N.lang === 'zh' ? cat.zh : cat.en;
    window.UI.modal({
      title: `${c.t} · ${window.t('hub.roadmap')}`,
      wide: true,
      body: `
        <p class="modal__text">${window.Luma.esc(c.d)}</p>
        <div class="roadmap">
          <div class="roadmap__head">
            <span class="pill is-soon">${window.t('hub.status.soon')}</span>
            <span class="pill">${window.Luma.esc(catName)}</span>
            <span class="pill">${window.t('hub.phase', { n: entry.phase })}</span>
          </div>
          <ol class="roadmap__list">
            ${c.plan.map((p) => `<li>${window.Luma.esc(p)}</li>`).join('')}
          </ol>
          ${relatedSuggestion(entry)}
        </div>`,
      actions: [{ id: 'ok', label: window.t('common.close'), variant: 'primary' }],
    });
  }

  /** If a planned capability overlaps a shipped one, point the way. */
  function relatedSuggestion(entry) {
    const overlap = { fragmented: 'micro', ondemand: 'companion', scenario: 'micro', game: 'play' }[
      entry.id
    ];
    const mod = overlap && window.Luma.get(overlap);
    if (!mod) return '';
    return `
      <div class="roadmap__alt">
        <span>${window.t('hub.tryNow')}</span>
        <button class="btn btn--sm btn--soft" data-jump="${mod.id}">${window.UI.icon(mod.icon, 15)} ${window.t('nav.' + mod.id)}</button>
      </div>`;
  }

  let offJump = null;

  function mount(el, ctx) {
    const s = window.Catalog.stats();
    const lang = window.I18N.lang;
    const cats = [{ id: 'all', zh: '全部', en: 'All' }].concat(window.Catalog.categories);

    el.innerHTML = `
      <section class="hub">
        <header class="hub__head">
          <div>
            <div class="eyebrow">${window.t('hub.eyebrow')}</div>
            <h1 class="hub__title">${window.t('hub.title')}</h1>
            <p class="hub__sub">${window.t('hub.subtitle', { live: s.live, beta: s.beta, soon: s.soon, total: s.total })}</p>
          </div>
          <img src="../assets/brand/png/lockup-stacked.png" alt="" class="hub__brand" />
        </header>

        <div class="hub__bar">
          <div class="chips" id="hub-cats">
            ${cats
              .map(
                (c) => `
              <button class="chip ${state.cat === c.id ? 'is-active' : ''}" data-cat="${c.id}">
                ${lang === 'zh' ? c.zh : c.en}
              </button>`,
              )
              .join('')}
          </div>
          <input class="input hub__search" id="hub-search" type="search"
            placeholder="${window.t('hub.search')}" value="${window.Luma.esc(state.q)}" />
        </div>

        <div class="hub__filters" id="hub-status">
          ${[
            ['all', window.t('hub.filterAll')],
            ['available', window.t('hub.filterAvailable', { n: s.live + s.beta })],
            ['planned', window.t('hub.filterPlanned', { n: s.soon })],
          ]
            .map(
              ([id, label]) => `
              <button class="chip chip--sm ${state.status === id ? 'is-active' : ''}" data-status="${id}">${label}</button>`,
            )
            .join('')}
        </div>

        <div class="hub-grid" id="hub-grid">
          ${gridContent()}
        </div>
      </section>`;

    const grid = el.querySelector('#hub-grid');
    const search = el.querySelector('#hub-search');

    el.querySelector('#hub-cats').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      state.cat = b.dataset.cat;
      window.App.go('hub'); // re-render through the router so state survives
    });

    el.querySelector('#hub-status').addEventListener('click', (e) => {
      const b = e.target.closest('[data-status]');
      if (!b) return;
      state.status = b.dataset.status;
      window.App.go('hub');
    });

    search.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.q = search.value;
        grid.innerHTML = gridContent();
      }, 120);
    });

    grid.addEventListener('click', (e) => {
      const b = e.target.closest('[data-entry]');
      if (!b) return;
      const entry = window.Catalog.byId(b.dataset.entry);
      if (!entry) return;
      if (entry.module && window.Luma.get(entry.module)) ctx.go(entry.module);
      else roadmapModal(entry);
    });

    // "try this instead" inside roadmap sheets
    offJump = window.Luma.bus.on('hub:jump', (id) => ctx.go(id));
    document.getElementById('modal-root').addEventListener('click', onModalClick);
  }

  function onModalClick(e) {
    const b = e.target.closest('[data-jump]');
    if (!b) return;
    window.UI.closeModal();
    window.Luma.bus.emit('hub:jump', b.dataset.jump);
  }

  function unmount() {
    clearTimeout(searchTimer);
    searchTimer = null;
    if (offJump) {
      offJump();
      offJump = null;
    }
    const root = document.getElementById('modal-root');
    if (root) root.removeEventListener('click', onModalClick);
  }

  window.Luma.define({
    id: 'hub',
    group: 'learn',
    surface: 'nav',
    icon: 'map',
    order: 0,
    status: 'live',
    phase: 1,
    capabilities: [],
    mount,
    unmount,
  });
})();
