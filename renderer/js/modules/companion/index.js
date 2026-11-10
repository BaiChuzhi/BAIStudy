'use strict';

/**
 * companion — the study companion (local edition).
 *
 * Status: beta. Today it is a *rule-based* companion: it reads the same
 * Store/SRS data as every other module and turns it into (1) a daily plan
 * and (2) an on-demand card lookup. It intentionally does not pretend to be
 * an LLM — the UI labels it "local edition" and the roadmap for real model
 * tutoring lives in the catalog (ai-companion).
 *
 * Boundaries: reads Store via ctx, navigates via ctx.go, emits nothing.
 */
(function () {
  let searchTimer = null;

  function esc(v) {
    return window.Luma.esc(v);
  }

  /* ------------------------------ daily plan ------------------------------ */

  function planItems() {
    const S = window.Store;
    const data = S.data;
    const items = [];
    const due = S.dueTotal();

    if (due > 0) {
      items.push({
        ic: 'book',
        text: window.t('comp.planDue', { n: due }),
        cta: window.t('study.review'),
        go: ['study', {}],
      });
    }

    const decks = data.decks.filter((d) => d.cards.length);
    if (decks.length > 1) {
      const weakest = decks.reduce((a, b) => (S.mastery(b) < S.mastery(a) ? b : a));
      if (S.mastery(weakest) < 100) {
        items.push({
          ic: 'droplet',
          text: window.t('comp.planWeak', {
            deck: S.deckTitle(weakest),
            n: S.mastery(weakest),
          }),
          cta: window.t('micro.title'),
          go: ['micro', {}],
        });
      }
    }

    const goal = data.settings.weeklyGoalMin || 150;
    const perDay = Math.max(10, Math.round(goal / 7 / 5) * 5);
    const todayFocus = S.today().focusMin;
    if (todayFocus < perDay) {
      items.push({
        ic: 'timer',
        text: window.t('comp.planFocus', { done: todayFocus, target: perDay }),
        cta: window.t('home.startFocus'),
        go: ['focus', {}],
      });
    }

    if (!window.Store.gameDaily().played) {
      items.push({
        ic: 'leaf',
        text: window.t('comp.planGarden'),
        cta: window.t('nav.play'),
        go: ['play', {}],
      });
    }

    if (!items.length) {
      items.push({
        ic: 'sparkle',
        text: window.t('comp.planClear'),
        cta: window.t('micro.title'),
        go: ['micro', {}],
      });
    }
    return items;
  }

  function streakLine() {
    const n = window.Store.data.streak.count || 0;
    return n > 0 ? window.t('comp.streak', { n }) : window.t('comp.streakZero');
  }

  /* ------------------------------- lookup -------------------------------- */

  function search(q) {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    const hits = [];
    for (const d of window.Store.data.decks) {
      for (const c of d.cards) {
        const hay = (c.front + ' ' + c.back).toLowerCase();
        if (hay.includes(needle)) {
          hits.push({ card: c, deck: d });
          if (hits.length >= 6) return hits;
        }
      }
    }
    return hits;
  }

  /* --------------------------------- view -------------------------------- */

  function mount(el, ctx) {
    const items = planItems();

    el.innerHTML = `
      <section class="comp">
        <header class="view-head">
          <div class="eyebrow">${window.t('comp.eyebrow')}</div>
          <h1 class="view-title">${window.t('comp.title')}</h1>
          <p class="view-sub">${window.t('comp.subtitle')}</p>
        </header>

        <div class="grid-2">
          <div class="card comp-plan">
            <div class="card__head">
              <span class="card__title">${window.t('comp.planTitle')}</span>
              <span class="pill is-beta">Beta · ${window.t('comp.local')}</span>
            </div>
            <p class="comp-streak">${window.UI.icon('flame', 15)} ${esc(streakLine())}</p>
            <div class="comp-plan__list">
              ${items
                .map(
                  (it, i) => `
                <div class="comp-plan__item">
                  <span class="comp-plan__ic">${window.UI.icon(it.ic, 17)}</span>
                  <span class="comp-plan__text">${esc(it.text)}</span>
                  <button class="btn btn--sm btn--soft" data-plan="${i}">${esc(it.cta)}</button>
                </div>`,
                )
                .join('')}
            </div>
            <div class="card__hint">${window.t('comp.planHint')}</div>
          </div>

          <div class="card comp-ask">
            <div class="card__head">
              <span class="card__title">${window.t('comp.askTitle')}</span>
            </div>
            <div class="comp-ask__row">
              <input class="input" id="comp-q" type="search"
                placeholder="${window.t('comp.askPlaceholder')}" maxlength="60" />
              <button class="btn btn--primary" id="comp-ask">${window.t('comp.ask')}</button>
            </div>
            <div class="comp-ask__out" id="comp-out">
              <div class="comp-ask__empty">${window.t('comp.askEmpty')}</div>
            </div>
            <div class="card__hint">${window.t('comp.askHint')}</div>
          </div>
        </div>
      </section>`;

    el.querySelectorAll('[data-plan]').forEach((b) => {
      b.addEventListener('click', () => {
        const it = items[Number(b.dataset.plan)];
        if (it) ctx.go(it.go[0], it.go[1]);
      });
    });

    const input = el.querySelector('#comp-q');
    const out = el.querySelector('#comp-out');
    const run = () => renderHits(out, input.value);
    el.querySelector('#comp-ask').addEventListener('click', run);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') run();
    });
    input.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(run, 200);
    });
  }

  function renderHits(out, q) {
    const hits = search(q);
    if (!q.trim()) {
      out.innerHTML = `<div class="comp-ask__empty">${window.t('comp.askEmpty')}</div>`;
      return;
    }
    if (!hits.length) {
      out.innerHTML = `<div class="comp-ask__empty">${window.t('comp.askNone', { q: q.trim() })}</div>`;
      return;
    }
    out.innerHTML =
      hits
        .map(
          (h) => `
      <div class="comp-hit">
        <div class="comp-hit__main">
          <span class="comp-hit__front">${esc(h.card.front)}</span>
          <span class="comp-hit__back">${esc(h.card.back)}</span>
        </div>
        <div class="comp-hit__side">
          <span class="comp-hit__deck">${esc(window.Store.deckTitle(h.deck))}</span>
          <button class="btn btn--sm btn--soft" data-review="${h.deck.id}">${window.t('study.review')}</button>
        </div>
      </div>`,
        )
        .join('') +
      `<div class="comp-ask__note">${window.t('comp.askNote', { n: hits.length })}</div>`;

    out.querySelectorAll('[data-review]').forEach((b) => {
      b.addEventListener('click', () =>
        window.App.go('study', { mode: 'review', deckId: b.dataset.review }),
      );
    });
  }

  function unmount() {
    clearTimeout(searchTimer);
    searchTimer = null;
  }

  window.Luma.define({
    id: 'companion',
    group: 'practice',
    surface: 'nav',
    icon: 'sparkle',
    order: 30,
    status: 'beta',
    phase: 1,
    homeCard: true,
    capabilities: ['ai-companion', 'ondemand'],
    mount,
    unmount,
  });
})();
