'use strict';

/** Progress — weekly rhythm, totals and per-deck mastery. */
(function () {
  const t = window.t;
  const icon = window.UI.icon;

  const view = {
    render(el) {
      const S = window.Store;
      const week = S.weekStats();
      const weekFocus = week.reduce((n, d) => n + d.focusMin, 0);
      const weekReviewed = week.reduce((n, d) => n + d.reviewed, 0);
      const weekSessions = week.reduce((n, d) => n + d.sessions, 0);
      const g = S.data.game;
      const attempts = (g.correct || 0) + (g.wrong || 0);
      const accuracy = attempts ? Math.round((g.correct / attempts) * 100) : 0;
      const total = S.focusMinutesTotal();
      const bestDay = week.reduce((best, d) => (d.focusMin > (best.focusMin || 0) ? d : best), {
        focusMin: 0,
      });
      const maxMin = Math.max(30, ...week.map((d) => d.focusMin));
      const todayKey = S.dayKey();

      el.innerHTML = `
        <div class="page-head">
          <div>
            <h1>${t('stats.title')}</h1>
            <div class="sub">${t('stats.subtitle')}</div>
          </div>
          <div class="chip" style="height:34px">${icon('flame', 15)} ${S.data.streak.count || 0} ${t('home.streak').toLowerCase()}</div>
        </div>

        <div class="stat-row" style="grid-template-columns:repeat(4,1fr);margin-top:0">
          <div class="stat">
            <span class="stat__label">${t('stats.focusMinutes')}</span>
            <span class="stat__value">${weekFocus}<small>${t('common.min')}</small></span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('stats.cardsReviewed')}</span>
            <span class="stat__value">${weekReviewed}<small>${t('common.cards')}</small></span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('stats.sessions')}</span>
            <span class="stat__value">${weekSessions}</span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('stats.accuracy')}</span>
            <span class="stat__value">${accuracy}<small>%</small></span>
          </div>
        </div>

        <div class="card" style="margin-top:16px">
          <div class="card__head">
            <span class="card__title">${t('stats.week')}</span>
            <span class="card__hint">${t('stats.totalFocus')} · ${window.UI.fmtMinutes(total)}</span>
          </div>
          <div class="chart">
            ${
              weekFocus === 0
                ? `<div class="empty-state" style="width:100%;height:100%;justify-content:center;padding:0">
              <strong>${t('stats.empty')}</strong>
              <button class="btn btn--soft btn--sm" style="margin-top:6px" data-go-focus>${icon('timer', 14)} ${t('home.startFocus')}</button>
            </div>`
                : week
                    .map(
                      (d) => `
              <div class="chart__col ${d.key === todayKey ? 'is-today' : ''}" title="${d.focusMin} ${t('common.min')}">
                <span class="chart__value">${d.focusMin || ''}</span>
                <div class="chart__bar-wrap">
                  <div class="chart__bar" style="height:${Math.round((d.focusMin / maxMin) * 100)}%"></div>
                </div>
                <span class="chart__label">${window.UI.weekdayShort(d.date)}</span>
              </div>`,
                    )
                    .join('')
            }
          </div>
          ${
            weekFocus === 0
              ? ''
              : `
            <p class="card__hint" style="margin-top:12px">${t('stats.bestDay')} · ${window.UI.fmtDate(bestDay.date || new Date(), { month: 'short', day: 'numeric' })} · ${bestDay.focusMin} ${t('common.min')}</p>`
          }
        </div>

        <div class="grid-2" style="margin-top:16px">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('stats.mastery')}</span>
              <span class="card__hint">${t('stats.masteryHint')}</span>
            </div>
            ${S.data.decks
              .map((d) => {
                const pct = S.mastery(d);
                return `
                <div class="mastery-row">
                  <div class="mastery-row__top">
                    <span>${window.Luma.esc(S.deckTitle(d))}</span>
                    <span class="mastery-row__pct">${pct}%</span>
                  </div>
                  <div class="mastery-track"><div class="mastery-fill" style="width:${pct}%"></div></div>
                </div>`;
              })
              .join('')}
          </div>

          <div class="card">
            <div class="card__head"><span class="card__title">${t('play.title')}</span></div>
            <div class="mini-list">
              <div class="mini-row"><span class="mini-row__title">${t('play.best')}</span><strong>${g.best}</strong></div>
              <div class="mini-row"><span class="mini-row__title">${t('play.rounds')}</span><strong>${g.rounds}</strong></div>
              <div class="mini-row"><span class="mini-row__title">${t('stats.accuracy')}</span><strong>${accuracy}%</strong></div>
              <div class="mini-row"><span class="mini-row__title">${t('play.lastScore')}</span><strong>${g.lastScore}</strong></div>
            </div>
          </div>
        </div>
      `;

      el.querySelectorAll('[data-go-focus]').forEach((b) => {
        b.addEventListener('click', () => window.App.go('focus'));
      });
    },
  };

  /* ------------------------------ manifest ------------------------------- */
  window.Luma.define({
    id: 'stats',
    group: 'reflect',
    surface: 'nav',
    icon: 'chart',
    order: 0,
    status: 'live',
    phase: 1,
    capabilities: [],
    mount(el, ctx) {
      view.render(el, ctx.params);
    },
  });
})();
