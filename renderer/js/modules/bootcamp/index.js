'use strict';

/**
 * bootcamp — 7 / 14 / 30 day sprints.
 *
 * A sprint is one number per day: minutes of real focus. Minutes come from
 * the focus ledger (`Store.today().focusMin`) rather than a separate "I did
 * it" button, so the sprint cannot drift from what actually happened.
 *
 * Boundaries: state lives in `Programs.bootcamp`; this module only renders
 * and navigates (review → study, block → focus).
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const setup = { deckId: 'all', days: 7, targetMin: 20 };
  const DAY_CHOICES = [7, 14, 30];

  /* -------------------------------- setup -------------------------------- */

  function setupView(el) {
    const S = window.Store;
    const decks = S.data.decks;

    el.innerHTML = `
      <section class="boot">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('boot.eyebrow')}</div>
            <h1>${t('boot.title')}</h1>
            <div class="sub">${t('boot.subtitle')}</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card__head"><span class="card__title">${t('boot.setupTitle')}</span></div>

            <div class="setup-row">
              <span class="setup-row__label">${t('boot.deck')}</span>
              <div class="chips" id="boot-deck">
                <button class="chip ${setup.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('boot.allDecks')}</button>
                ${decks
                  .map(
                    (d) => `
                  <button class="chip ${setup.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">
                    ${esc(S.deckTitle(d))}
                  </button>`,
                  )
                  .join('')}
              </div>
            </div>

            <div class="setup-row">
              <span class="setup-row__label">${t('boot.length')}</span>
              <div class="seg" id="boot-days">
                ${DAY_CHOICES.map(
                  (n) => `
                  <button class="seg__btn ${setup.days === n ? 'is-active' : ''}" data-days="${n}">${t('boot.days', { n })}</button>`,
                ).join('')}
              </div>
            </div>

            <div class="setup-row">
              <span class="setup-row__label">${t('boot.daily')}</span>
              <div class="stepper">
                <button class="stepper__btn" data-step="-5">${icon('minus', 14)}</button>
                <div class="stepper__field">
                  <input class="stepper__input" id="boot-target" type="number" min="5" max="180" value="${setup.targetMin}" />
                  <span class="stepper__unit">${t('common.min')}</span>
                </div>
                <button class="stepper__btn" data-step="5">${icon('plus', 14)}</button>
              </div>
            </div>

            <button class="btn btn--primary btn--block" id="boot-start" style="margin-top:18px">
              ${t('boot.start')} ${icon('arrowRight', 16)}
            </button>
            <p class="card__hint" style="margin-top:10px">${t('boot.setupHint')}</p>
          </div>

          <div class="card card--pad-sm boot-how">
            <div class="card__head"><span class="card__title">${t('boot.howTitle')}</span></div>
            <ol class="boot-how__list">
              <li>${t('boot.how1')}</li>
              <li>${t('boot.how2')}</li>
              <li>${t('boot.how3')}</li>
            </ol>
          </div>
        </div>
      </section>`;

    const chips = el.querySelector('#boot-deck');
    chips.onclick = (e) => {
      const b = e.target.closest('[data-deck]');
      if (!b) return;
      setup.deckId = b.dataset.deck;
      chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
    };

    const seg = el.querySelector('#boot-days');
    seg.onclick = (e) => {
      const b = e.target.closest('[data-days]');
      if (!b) return;
      setup.days = Number(b.dataset.days);
      seg.querySelectorAll('.seg__btn').forEach((x) => x.classList.toggle('is-active', x === b));
    };

    const target = el.querySelector('#boot-target');
    target.onchange = () => {
      setup.targetMin = Math.min(180, Math.max(5, Number(target.value) || 20));
      target.value = setup.targetMin;
    };
    el.querySelectorAll('[data-step]').forEach((b) => {
      b.onclick = () => {
        setup.targetMin = Math.min(180, Math.max(5, setup.targetMin + Number(b.dataset.step)));
        target.value = setup.targetMin;
      };
    });

    el.querySelector('#boot-start').onclick = () => {
      window.Programs.bootcamp.start(setup);
      window.UI.toast(t('boot.started'));
      render(el);
    };
  }

  /* -------------------------------- sprint ------------------------------- */

  function dayCell(d) {
    const cls = d.done ? 'is-done' : d.isToday ? 'is-today' : d.isPast ? 'is-missed' : '';
    return `
      <div class="boot-day ${cls}" title="${d.minutes} ${t('common.min')}">
        <span class="boot-day__n">${d.index + 1}</span>
        <span class="boot-day__dots">${d.done ? icon('check', 12) : d.isToday ? icon('timer', 12) : ''}</span>
      </div>`;
  }

  function sprintView(el) {
    const P = window.Programs.bootcamp;
    const S = window.Store;
    const plan = P.plan();
    const cfg = plan.config;
    const deckTitle =
      cfg.deckId === 'all' ? t('boot.allDecks') : esc(S.deckTitle(S.deck(cfg.deckId)) || '');
    const streak = P.streak();
    const today = plan.today;
    const live = plan.todayLive.focusMin;
    const target = cfg.targetMin;

    if (plan.finished) {
      const minutes = plan.days.reduce((n, d) => n + d.minutes, 0);
      const best = plan.days.reduce((m, d) => Math.max(m, d.minutes), 0);
      const avg = plan.days.length ? Math.round(minutes / plan.days.length) : 0;
      el.innerHTML = `
        <section class="boot">
          <div class="page-head">
            <div>
              <div class="eyebrow">${t('boot.eyebrow')}</div>
              <h1>${t('boot.finished')}</h1>
              <div class="sub">${t('boot.finishedSub', { done: plan.doneDays, total: cfg.days })}</div>
            </div>
            <div class="chip" style="height:34px">${icon('flag', 15)} ${deckTitle}</div>
          </div>

          <div class="card boot-report">
            <div class="boot-report__seal">${icon('medal', 34)}</div>
            <div class="stat-row" style="margin-top:0">
              <div class="stat"><span class="stat__label">${t('boot.totalMin')}</span><span class="stat__value">${minutes}<small>${t('common.min')}</small></span></div>
              <div class="stat"><span class="stat__label">${t('boot.bestDay')}</span><span class="stat__value">${best}<small>${t('common.min')}</small></span></div>
              <div class="stat"><span class="stat__label">${t('boot.avgDay')}</span><span class="stat__value">${avg}<small>${t('common.min')}</small></span></div>
            </div>
            <div class="boot-report__actions">
              <button class="btn btn--primary" id="boot-again">${t('boot.again')}</button>
              <button class="btn btn--soft" id="boot-cert">${icon('medal', 15)} ${t('cred.title')}</button>
            </div>
          </div>
        </section>`;

      el.querySelector('#boot-again').onclick = () => {
        P.abandon();
        render(el);
      };
      el.querySelector('#boot-cert').onclick = () => window.App.go('credential');
      return;
    }

    el.innerHTML = `
      <section class="boot">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('boot.eyebrow')}</div>
            <h1>${t('boot.dayOf', { n: plan.index + 1, total: cfg.days })}</h1>
            <div class="sub">${deckTitle} · ${t('boot.targetMin', { n: target })}</div>
          </div>
          <div class="boot-pills">
            <span class="chip" style="height:34px">${icon('flame', 15)} ${t('boot.streak', { n: streak })}</span>
            <button class="linkbtn" id="boot-abandon">${t('boot.abandon')}</button>
          </div>
        </div>

        <div class="card boot-today">
          <div class="boot-today__ring" style="--pct:${Math.min(100, Math.round((live / target) * 100))}">
            <div class="boot-today__inner">
              <strong>${live}</strong>
              <span>/ ${target} ${t('common.min')}</span>
            </div>
          </div>

          <div class="boot-today__body">
            <div class="boot-today__title">${today && today.done ? t('boot.checked', { n: live }) : t('boot.todayTitle')}</div>
            <p class="card__hint">${t('boot.todayHint')}</p>
            <div class="boot-today__stats">
              <span class="pill">${icon('timer', 13)} ${t('boot.focusToday')} · ${live} ${t('common.min')}</span>
              <span class="pill">${icon('book', 13)} ${t('boot.reviewToday')} · ${plan.todayLive.reviewed}</span>
            </div>
            <div class="boot-today__actions">
              <button class="btn btn--primary" id="boot-focus">${icon('timer', 16)} ${t('boot.startFocus')}</button>
              <button class="btn btn--soft" id="boot-review">${icon('book', 16)} ${t('boot.reviewCards')}</button>
              <button class="btn btn--ghost" id="boot-check">${t('boot.checkin')}</button>
            </div>
          </div>
        </div>

        <div class="card" style="margin-top:16px">
          <div class="card__head">
            <span class="card__title">${t('boot.progressDays', { done: plan.doneDays, total: cfg.days })}</span>
            <span class="card__hint">${plan.pct}%</span>
          </div>
          <div class="mastery-track" style="height:8px"><div class="mastery-fill" style="width:${plan.pct}%"></div></div>
          <div class="boot-days">${plan.days.map(dayCell).join('')}</div>
          <div class="boot-legend">
            <span><i class="boot-dot is-done"></i>${t('boot.done')}</span>
            <span><i class="boot-dot is-today"></i>${t('boot.today')}</span>
            <span><i class="boot-dot is-missed"></i>${t('boot.missed')}</span>
            <span><i class="boot-dot"></i>${t('boot.upcoming')}</span>
          </div>
        </div>
      </section>`;

    el.querySelector('#boot-focus').onclick = () => {
      const left = Math.max(5, target - live);
      window.App.go('focus', { start: true, minutes: left, bootcamp: true });
    };
    el.querySelector('#boot-review').onclick = () => {
      const deckId = cfg.deckId === 'all' ? undefined : cfg.deckId;
      window.App.go('study', { mode: 'review', deckId });
    };
    el.querySelector('#boot-check').onclick = () => {
      window.Programs.bootcamp.syncToday();
      window.UI.toast(t('boot.synced'));
      render(el);
    };
    el.querySelector('#boot-abandon').onclick = () => {
      window.UI.confirm(t('boot.abandon'), t('boot.abandonHint'), t('boot.abandon')).then((ok) => {
        if (!ok) return;
        window.Programs.bootcamp.abandon();
        render(el);
      });
    };
  }

  /* --------------------------------- entry ------------------------------- */

  function render(el) {
    // start the planner from the Studio defaults
    if (!window.Programs.bootcamp.get()) {
      setup.days = Number(window.Prefs.mod('bootcamp', 'days')) || setup.days;
      setup.targetMin = Number(window.Prefs.mod('bootcamp', 'target')) || setup.targetMin;
    }
    // pull today's minutes before drawing, so the sprint is always truthful
    window.Programs.bootcamp.syncToday();
    if (window.Programs.bootcamp.get()) sprintView(el);
    else setupView(el);
  }

  /* ------------------------------ manifest ------------------------------- */

  window.Luma.define({
    id: 'bootcamp',
    group: 'practice',
    surface: 'hidden',
    icon: 'flag',
    order: 40,
    status: 'live',
    phase: 2,
    capabilities: ['bootcamp'],
    mount(el) {
      render(el);
    },
    unmount() {},
  });
})();
