'use strict';

/**
 * blended — blended learning.
 *
 * Pairs online review with offline focus into one alternating schedule for
 * today. The plan is generated from the real workload (how many cards are
 * due) and lives for one day only — a schedule you did not follow yesterday
 * is noise today.
 *
 * Boundaries: plan state lives in `Programs.blended`; the blocks navigate to
 * existing modules (micro for review, focus for lock sessions) instead of
 * re-implementing them here.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const st = { deckId: 'all' };

  function blockMeta(kind) {
    return kind === 'review'
      ? { icon: 'book', title: t('blend.review'), hint: t('blend.reviewHint'), tone: 'sage' }
      : { icon: 'timer', title: t('blend.focus'), hint: t('blend.focusHint'), tone: 'sand' };
  }

  /* -------------------------------- builder ------------------------------- */

  function builderView(el) {
    const S = window.Store;
    if (st.deckId !== 'all' && !S.deck(st.deckId)) st.deckId = 'all';
    const decks =
      st.deckId === 'all' ? S.data.decks : S.data.decks.filter((d) => d.id === st.deckId);
    const due = decks.reduce((n, d) => n + S.dueCards(d).length, 0);

    el.innerHTML = `
      <section class="blend">
        <div class="page-head">
          <div>
            <h2>${t('blend.title')}</h2>
            <div class="sub">${t('blend.subtitle')}</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('blend.buildTitle')}</span>
              <span class="card__hint">${t('blend.dueNow', { n: due })}</span>
            </div>

            <div class="setup-row">
              <span class="setup-row__label">${t('blend.deck')}</span>
              <div class="chips" id="blend-deck">
                <button class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('blend.allDecks')}</button>
                ${S.data.decks
                  .map(
                    (d) => `
                  <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${esc(d.id)}">${esc(S.deckTitle(d))}</button>`,
                  )
                  .join('')}
              </div>
            </div>

            <div class="blend-preview">
              <div class="blend-preview__row">${icon('book', 15)} <span>${t('blend.reviewBlock')}</span></div>
              <div class="blend-preview__arrow">${icon('arrowRight', 14)}</div>
              <div class="blend-preview__row">${icon('timer', 15)} <span>${t('blend.focusBlock')}</span></div>
              <div class="blend-preview__arrow">${icon('refresh', 14)}</div>
              <div class="blend-preview__row">${t('blend.repeat')}</div>
            </div>

            <button class="btn btn--primary btn--block" id="blend-build" style="margin-top:16px">
              ${icon('layers', 16)} ${t('blend.gen')}
            </button>
            <p class="card__hint" style="margin-top:10px">${t('blend.buildHint')}</p>
          </div>

          <div class="card card--pad-sm">
            <div class="card__head"><span class="card__title">${t('blend.whyTitle')}</span></div>
            <ol class="boot-how__list">
              <li>${t('blend.why1')}</li>
              <li>${t('blend.why2')}</li>
              <li>${t('blend.why3')}</li>
            </ol>
          </div>
        </div>
      </section>`;

    const chips = el.querySelector('#blend-deck');
    chips.onclick = (e) => {
      const b = e.target.closest('[data-deck]');
      if (!b) return;
      st.deckId = b.dataset.deck;
      chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
    };

    el.querySelector('#blend-build').onclick = () => {
      window.Programs.blended.build(st.deckId, {
        rounds: Number(window.Prefs.mod('blended', 'rounds')) || 0,
        focus: Number(window.Prefs.mod('blended', 'focus')) || 25,
      });
      window.UI.toast(t('blend.built'));
      render(el);
    };
  }

  /* --------------------------------- plan --------------------------------- */

  function planView(el, plan) {
    const P = window.Programs.blended;
    const progress = P.progress(plan);
    const nextId = (plan.blocks.find((b) => !b.done) || {}).id;
    const deckTitle =
      plan.deckId === 'all'
        ? t('blend.allDecks')
        : esc(window.Store.deckTitle(window.Store.deck(plan.deckId)) || t('blend.deckRemoved'));

    el.innerHTML = `
      <section class="blend">
        <div class="page-head">
          <div>
            <h2>${t('blend.todayTitle')}</h2>
            <div class="sub">${deckTitle} · ${t('blend.progress', { done: progress.done, total: progress.total })} · ${progress.minutes} ${t('common.min')}</div>
          </div>
          <div class="boot-pills">
            <span class="chip" style="height:34px">${icon('layers', 15)} ${t('blend.blocks', { n: progress.total })}</span>
            <button class="linkbtn" id="blend-rebuild">${t('blend.regenerate')}</button>
          </div>
        </div>

        ${
          progress.done === progress.total
            ? `
          <div class="card blend-complete">
            <div class="blend-complete__seal">${icon('check', 26)}</div>
            <h2>${t('blend.completed')}</h2>
            <p class="card__hint">${t('blend.completedSub', { n: progress.minutes })}</p>
            <div class="boot-report__actions">
              <button class="btn btn--primary" id="blend-again">${t('blend.regenerate')}</button>
              <button class="btn btn--soft" id="blend-cert">${icon('chart', 15)} ${t('nav.stats')}</button>
            </div>
          </div>`
            : `
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('blend.timeline')}</span>
              <span class="card__hint">${Math.round((progress.done / progress.total) * 100)}%</span>
            </div>
            <div class="mastery-track" style="height:6px;margin-bottom:16px">
              <div class="mastery-fill" style="width:${(progress.done / progress.total) * 100}%"></div>
            </div>

            <ol class="blend-timeline">
              ${plan.blocks
                .map((b, i) => {
                  const meta = blockMeta(b.kind);
                  return `
                  <li class="blend-block ${b.done ? 'is-done' : ''} ${b.id === nextId ? 'is-next' : ''}">
                    <span class="blend-block__rail">
                      <span class="blend-block__dot">${b.done ? icon('check', 12) : i + 1}</span>
                    </span>
                    <div class="blend-block__body">
                      <div class="blend-block__top">
                        <span class="blend-block__ic is-${meta.tone}">${icon(meta.icon, 16)}</span>
                        <span class="blend-block__title">${meta.title}</span>
                        <span class="blend-block__min">${b.minutes} ${t('common.min')}</span>
                      </div>
                      <p class="card__hint">${meta.hint}</p>
                      <div class="blend-block__actions">
                        <button class="btn btn--sm ${b.done ? 'btn--ghost' : 'btn--soft'}" data-toggle="${esc(b.id)}">
                          ${b.done ? icon('refresh', 13) + ' ' + t('blend.undo') : icon('check', 13) + ' ' + t('blend.markDone')}
                        </button>
                        ${b.done ? '' : `<button class="btn btn--sm btn--primary" data-start="${esc(b.id)}">${t('blend.start')} ${icon('arrowRight', 13)}</button>`}
                      </div>
                    </div>
                  </li>`;
                })
                .join('')}
            </ol>
          </div>`
        }
      </section>`;

    el.querySelector('#blend-rebuild').onclick = () => {
      window.Programs.blended.clear();
      render(el);
    };

    const again = el.querySelector('#blend-again');
    if (again) {
      again.onclick = () => {
        window.Programs.blended.clear();
        render(el);
      };
      el.querySelector('#blend-cert').onclick = () => window.App.go('stats');
    }

    el.onclick = (e) => {
      const toggle = e.target.closest('[data-toggle]');
      if (toggle) {
        window.Programs.blended.toggle(toggle.dataset.toggle);
        render(el);
        return;
      }
      const start = e.target.closest('[data-start]');
      if (start) {
        const current = P.get();
        const block = current?.blocks.find((b) => b.id === start.dataset.start);
        if (!block || block.done) return render(el);
        const params = { deckId: block.deckId || current.deckId || 'all', minutes: block.minutes };
        if (block.kind === 'review') window.App.go('micro', params);
        else if (block.kind === 'focus') window.App.go('focus', { start: true, ...params });
      }
    };
  }

  function render(el) {
    const plan = window.Programs.blended.get();
    if (plan) planView(el, plan);
    else builderView(el);
  }

  // 两个旧路由共用页头；把内容挂在独立节点上，原视图重绘不会移除切换器。
  function mountPlan(el, ctx, active, draw) {
    const title = (id) => esc(window.Catalog.localize(window.Catalog.byId(id)).t);
    const choices = [
      ['blended', t('common.today')],
      ['bootcamp', title('bootcamp')],
    ];
    const buttons = choices.map(([id, label]) => {
      const current = id === active;
      return `<button type="button" class="seg__btn${current ? ' is-active' : ''}"
        data-plan-view="${id}"${current ? ' aria-current="page"' : ''}>${label}</button>`;
    });
    el.innerHTML = `
      <header class="page-head plan-head">
        <h1 id="plan-title">${title('blended')}</h1>
        <nav class="seg" aria-labelledby="plan-title">${buttons.join('')}</nav>
      </header>
      <div class="plan-body"></div>`;
    el.querySelector('.plan-head nav').onclick = (e) => {
      const button = e.target.closest('[data-plan-view]');
      if (!button || button.dataset.planView === active) return;
      ctx.go(button.dataset.planView);
      el.querySelector('.plan-head [aria-current="page"]').focus();
    };
    draw(el.querySelector('.plan-body'));
  }

  window.LearningPlan = { mount: mountPlan };

  window.Luma.define({
    id: 'blended',
    group: 'learn',
    surface: 'hidden',
    icon: 'layers',
    order: 60,
    status: 'live',
    phase: 2,
    capabilities: ['blended'],
    mount(el, ctx) {
      mountPlan(el, ctx, 'blended', render);
    },
    unmount() {},
  });
})();
