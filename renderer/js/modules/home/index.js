'use strict';

/** Home — greeting, today's numbers, modules, note & goals. */
(function () {
  /** Escaping is a cross-module concern — the kernel owns the one implementation. */
  const escapeHtml = window.Luma.esc;

  /** Presentation-only tones for the Home card grid (per module id). */
  const TONES = { study: '', focus: 'sand', play: 'sky', micro: 'rose', companion: 'sage' };

  /** Home cards come straight from the registry — never a second list. */
  function homeCards() {
    return window.Luma.list().filter((m) => m.homeCard);
  }

  function greetingKey() {
    const h = new Date().getHours();
    if (h < 12) return 'home.morning';
    if (h < 18) return 'home.afternoon';
    return 'home.evening';
  }

  function goalText(g) {
    return g.builtinKey ? window.t(g.builtinKey) : g.text;
  }

  function weeklyProgress() {
    const s = window.Store.data.settings;
    const week = window.Store.weekStats();
    const done = week.reduce((sum, d) => sum + d.focusMin, 0);
    return { done, target: s.weeklyGoalMin || 150 };
  }

  function moodRow(active) {
    const moods = ['calm', 'good', 'focus', 'tired', 'heavy'];
    return moods
      .map(
        (m) =>
          `<button class="dot ${active === m ? 'is-active' : ''}" data-mood="${m}" title="${window.t('home.mood.' + m)}"><span></span></button>`,
      )
      .join('');
  }

  const view = {
    render(el) {
      const S = window.Store;
      const t = window.t;
      const data = S.data;
      const name = data.profile.name || t('home.anonymous');
      const today = S.today();
      const due = S.dueTotal();
      const streak = data.streak.count || 0;
      const todayKey = S.dayKey();
      const note = data.notes[todayKey] || '';
      const mood = data.moods[todayKey] || '';
      const wp = weeklyProgress();
      const pct = Math.min(100, Math.round((wp.done / wp.target) * 100));

      const goals = data.goals.slice(0, 5);

      const dateLine = window.UI.fmtHeaderDate(new Date());

      el.innerHTML = `
        <section class="hero">
          <div class="hero__text">
            <div class="hero__greet">${dateLine}</div>
            <h1 class="hero__title">${t(greetingKey())},<br><em>${escapeHtml(name)}</em></h1>
            <p class="hero__sub">${t('home.subtitle')}</p>
            <div class="hero__actions">
              <button class="btn btn--primary" data-act="continue">
                ${t('home.continue')} ${window.UI.icon('arrowRight', 16)}
              </button>
              <button class="btn btn--soft" data-act="focus">${window.UI.icon('timer', 16)} ${t('home.startFocus')}</button>
            </div>
          </div>
          <div class="hero__media">
            <img src="../assets/img/hero.png" alt="" />
          </div>
        </section>

        <div class="stat-row">
          <div class="stat">
            <span class="stat__label">${t('home.focusToday')}</span>
            <span class="stat__value">${today.focusMin}<small>${t('common.min')}</small></span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('home.cardsDue')}</span>
            <span class="stat__value">${due}<small>${t('common.cards')}</small></span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('home.streak')}</span>
            <span class="stat__value">${streak}<small>${t('home.streak').includes('Day') ? 'days' : '天'}</small></span>
          </div>
        </div>

        <div class="section-head">
          <h2 class="eyebrow">${t('home.modules')}</h2>
          <button class="linkbtn" data-module="hub">${t('home.explore', { n: window.Catalog.entries.length })}</button>
        </div>
        <div class="modules">
          ${homeCards()
            .map(
              (m) => `
            <button class="module" data-module="${m.id}">
              <span class="module__ic ${TONES[m.id] ? 'module__ic--' + TONES[m.id] : ''}">${window.UI.icon(m.icon, 19)}</span>
              <span class="module__name">${t('module.' + m.id)}</span>
              <span class="module__desc">${t('module.' + m.id + 'Desc', { n: due })}</span>
            </button>`,
            )
            .join('')}
        </div>

        <div class="grid-2" style="margin-top:16px">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('home.note')}</span>
              <div class="dots" id="mood-row">${moodRow(mood)}</div>
            </div>
            <textarea class="textarea" id="journal" maxlength="600"
              placeholder="${t('home.notePlaceholder')}" style="min-height:118px">${escapeHtml(note)}</textarea>
            <div class="card__hint" style="margin-top:8px;text-align:right" id="note-state"></div>
          </div>

          <div class="stack">
            <div class="card card--pad-sm">
              <div class="card__head" style="margin-bottom:10px">
                <span class="card__title">${t('home.goal')}</span>
                <span class="card__hint">${t('home.goalOf', { done: wp.done, target: wp.target })}</span>
              </div>
              <div class="goal-progress"><div class="goal-progress__fill" style="width:${pct}%"></div></div>
              <div style="margin-top:14px">
                ${
                  goals.length
                    ? goals
                        .map(
                          (g) => `
                  <div class="goal-row ${g.done ? 'is-done' : ''}">
                    <button class="goal-check ${g.done ? 'is-done' : ''}" data-goal="${g.id}">${window.UI.icon('check', 12)}</button>
                    <span class="goal-text">${escapeHtml(goalText(g))}</span>
                    <button class="icon-btn" data-goal-del="${g.id}" style="width:24px;height:24px">${window.UI.icon('close', 13)}</button>
                  </div>`,
                        )
                        .join('')
                    : `<p class="card__hint" style="padding:6px 0">${t('home.goals')} · ${t('common.empty')}</p>`
                }
                <div class="goal-row">
                  <span class="goal-check" style="border-style:dashed;color:var(--ink-3)">${window.UI.icon('plus', 11)}</span>
                  <input class="input" id="goal-input" style="border:none;background:transparent;padding:4px 0;height:28px"
                    placeholder="${t('home.goalAdd')}" maxlength="60" />
                </div>
              </div>
            </div>

            <div class="card card--pad-sm">
              <div class="card__head" style="margin-bottom:6px">
                <span class="card__title">${t('home.reviewNext')}</span>
                <button class="linkbtn" data-module="study">${t('nav.study')}</button>
              </div>
              ${
                due > 0
                  ? `
                <div class="mini-list">
                  ${data.decks
                    .filter((d) => S.dueCards(d).length)
                    .slice(0, 2)
                    .map(
                      (d) => `
                    <div class="mini-row">
                      <span class="badge-dot"></span>
                      <span class="mini-row__title">${escapeHtml(S.deckTitle(d))}</span>
                      <span class="mini-row__meta">${t('study.due', { n: S.dueCards(d).length })}</span>
                      <button class="btn btn--sm btn--soft" data-review="${d.id}">${t('study.review')}</button>
                    </div>`,
                    )
                    .join('')}
                </div>`
                  : `
                <div class="empty-state" style="padding:18px 8px">
                  <strong>${t('home.noDue')}</strong>
                  <p>${t('home.noDueHint')}</p>
                </div>`
              }
            </div>
          </div>
        </div>
      `;

      /* ------------------------------- wiring ------------------------------ */

      el.querySelector('[data-act="focus"]').addEventListener('click', () =>
        window.App.go('focus', { start: true }),
      );
      el.querySelector('[data-act="continue"]').addEventListener('click', () => {
        const deck = window.Store.data.decks.find((d) => window.Store.dueCards(d).length);
        if (deck) window.App.go('study', { mode: 'review', deckId: deck.id });
        else window.App.go('study');
      });
      el.querySelectorAll('[data-module]').forEach((b) => {
        b.addEventListener('click', () => {
          const target = b.dataset.module;
          if (target === 'note') {
            el.querySelector('#journal').focus();
            return;
          }
          window.App.go(target);
        });
      });
      el.querySelectorAll('[data-review]').forEach((b) => {
        b.addEventListener('click', () =>
          window.App.go('study', { mode: 'review', deckId: b.dataset.review }),
        );
      });

      // journal autosave
      const ta = el.querySelector('#journal');
      const state = el.querySelector('#note-state');
      let timer = null;
      ta.addEventListener('input', () => {
        clearTimeout(timer);
        state.textContent = '…';
        timer = setTimeout(() => {
          window.Store.data.notes[todayKey] = ta.value;
          window.Store.touch();
          window.Store.save();
          state.textContent = window.t('common.saved');
          setTimeout(() => {
            if (state.textContent === window.t('common.saved')) state.textContent = '';
          }, 1600);
        }, 500);
      });

      el.querySelectorAll('[data-mood]').forEach((b) => {
        b.addEventListener('click', () => {
          const m = b.dataset.mood;
          const next = window.Store.data.moods[todayKey] === m ? '' : m;
          window.Store.data.moods[todayKey] = next;
          window.Store.touch();
          window.Store.save();
          el.querySelectorAll('[data-mood]').forEach((x) =>
            x.classList.toggle('is-active', x.dataset.mood === next),
          );
        });
      });

      el.querySelectorAll('[data-goal]').forEach((b) => {
        b.addEventListener('click', () => {
          const g = window.Store.data.goals.find((x) => x.id === b.dataset.goal);
          if (g) {
            g.done = !g.done;
            window.Store.save();
            window.App.render();
          }
        });
      });
      el.querySelectorAll('[data-goal-del]').forEach((b) => {
        b.addEventListener('click', () => {
          const list = window.Store.data.goals;
          const i = list.findIndex((x) => x.id === b.dataset.goalDel);
          if (i >= 0) {
            list.splice(i, 1);
            window.Store.save();
            window.App.render();
          }
        });
      });
      const gi = el.querySelector('#goal-input');
      gi.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || !gi.value.trim()) return;
        window.Store.data.goals.push({
          id: window.Store.uid(),
          text: gi.value.trim(),
          done: false,
        });
        gi.value = '';
        window.Store.save();
        window.UI.toast(window.t('toast.goalAdded'));
        window.App.render();
      });
    },
  };

  /* ------------------------------ manifest ------------------------------- */
  window.Luma.define({
    id: 'home',
    group: 'today',
    surface: 'nav',
    icon: 'home',
    order: 0,
    status: 'live',
    phase: 1,
    capabilities: [],
    mount(el, ctx) {
      view.render(el, ctx.params);
    },
  });
})();
