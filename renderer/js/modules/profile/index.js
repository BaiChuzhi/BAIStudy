'use strict';

/**
 * profile — the person page, and the two panels under it.
 *
 * It replaces the old customisation slot: the same look panel is still here,
 * one level down, next to something the app did not have before — a wall for
 * the two completion medals. The header answers "who is this and how far did
 * they get"; the tabs are the second level.
 *
 *   overview  the numbers, plus a first look at both medals
 *   medals    the wall: rotate a card, engrave its plate when it is earned
 *   studio    the look panel (`StudioView`), unchanged, moved here from Settings
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const view = { tab: 'overview', el: null, timer: null };

  const TABS = ['overview', 'medals', 'studio'];

  function figures() {
    const S = window.Store;
    const cards = (S.data.decks || []).reduce((n, d) => n + ((d.cards || []).length || 0), 0);
    const stageDone = window.Medals.LIST.reduce((n, m) => n + window.Medals.progress(m.id).done, 0);
    const stageTotal = window.Medals.LIST.reduce(
      (n, m) => n + window.Medals.progress(m.id).total,
      0,
    );
    const earned = window.Medals.LIST.filter((m) => window.Medals.earned(m.id)).length;
    return { cards, stageDone, stageTotal, earned, medals: window.Medals.LIST.length };
  }

  function dateText(at) {
    if (!at) return '';
    return new Date(at).toLocaleDateString();
  }

  /* ------------------------------- header -------------------------------- */

  function header() {
    const S = window.Store;
    const name = (S.data.profile.name || '').trim() || t('profile.unnamed');
    const initial = name.slice(0, 1).toUpperCase();
    const f = figures();
    const joined = dateText(S.data.profile.joinedAt);
    return `
      <header class="pf-head">
        <div class="pf-avatar" aria-hidden="true">${esc(initial)}</div>
        <div class="pf-id">
          <h1>${esc(name)}</h1>
          <p class="pf-id__meta">
            ${joined ? esc(t('profile.joined', { date: joined })) : ''}
            ${S.data.streak.count ? `<span class="pf-dot"></span>${icon('flame', 12)} ${S.data.streak.count}` : ''}
          </p>
        </div>
        <div class="pf-figures">
          <div class="pf-figure">
            <span class="pf-figure__num">${f.cards.toLocaleString()}</span>
            <span class="pf-figure__label">${t('profile.stat.cards')}</span>
          </div>
          <div class="pf-figure">
            <span class="pf-figure__num">${f.stageDone}<small>/${f.stageTotal}</small></span>
            <span class="pf-figure__label">${t('profile.stat.stages')}</span>
          </div>
          <div class="pf-figure">
            <span class="pf-figure__num">${f.earned}<small>/${f.medals}</small></span>
            <span class="pf-figure__label">${t('profile.stat.medals')}</span>
          </div>
        </div>
      </header>`;
  }

  function tabs() {
    return `
      <nav class="pf-tabs" role="tablist">
        ${TABS.map(
          (id) => `
          <button class="pf-tab ${view.tab === id ? 'is-active' : ''}" role="tab"
                  aria-selected="${view.tab === id}" data-tab="${id}">
            ${t('profile.tab.' + id)}
          </button>`,
        ).join('')}
      </nav>`;
  }

  /* ------------------------------ overview ------------------------------- */

  function overview() {
    const chips = window.Medals.LIST.map((m) => {
      const s = window.Medals.state(m.id);
      return `
        <button class="pf-medal ${s.earned ? 'is-earned' : ''}" data-tab="medals">
          <span class="pf-medal__art">${window.Medal3D.markup({ id: m.id, text: s.text, size: 104 })}</span>
          <span class="pf-medal__body">
            <b>${esc(t('medal.' + m.id + '.name'))}</b>
            <span class="pf-medal__state">${
              s.earned
                ? esc(t('medal.earnedOn', { date: dateText(s.at) }))
                : esc(
                    s.kind === 'checkin'
                      ? t('medal.checkinProgress', {
                          done: s.progress.done,
                          total: s.progress.total,
                        })
                      : t('medal.progress', { done: s.progress.done, total: s.progress.total }),
                  )
            }</span>
          </span>
        </button>`;
    }).join('');

    return `
      <div class="pf-grid">
        <section class="pf-card pf-card--wide">
          <div class="pf-card__head">
            <h2>${t('profile.overview.medals')}</h2>
            <span class="pf-card__note">${t('profile.overview.medalsNote')}</span>
          </div>
          <div class="pf-medals">${chips}</div>
          <button class="linkbtn pf-link" data-tab="medals">
            ${t('profile.overview.openWall')} ${icon('chevronRight', 12)}
          </button>
        </section>

        <section class="pf-card">
          <div class="pf-card__head">
            <h2>${t('profile.overview.look')}</h2>
          </div>
          <p class="pf-card__text">${t('profile.overview.lookNote')}</p>
          <button class="linkbtn pf-link" data-tab="studio">
            ${t('profile.overview.openLook')} ${icon('chevronRight', 12)}
          </button>
        </section>

        <section class="pf-card">
          <div class="pf-card__head">
            <h2>${t('profile.stat.stages')}</h2>
          </div>
          ${window.Medals.LIST.filter((m) => m.kind === 'completion')
            .map((m) => {
              const p = window.Medals.progress(m.id);
              const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
              return `
              <div class="pf-bar">
                <span class="pf-bar__label">${esc(t('medal.' + m.id + '.name'))}</span>
                <span class="pf-bar__track"><span class="pf-bar__fill" style="width:${pct}%"></span></span>
                <span class="pf-bar__num">${p.done}/${p.total}</span>
              </div>`;
            })
            .join('')}
        </section>
      </div>`;
  }

  /* -------------------------------- wall --------------------------------- */

  function wallCard(medal) {
    const s = window.Medals.state(medal.id);
    const p = s.progress;
    const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
    const checkin = s.kind === 'checkin';
    const footer = s.earned
      ? s.editable
        ? `<label class="medal-edit">
             <span class="medal-edit__label">${t('medal.plate.label')}</span>
             <input class="input medal-edit__input" type="text" maxlength="${window.Medals.MAX_TEXT}"
                    value="${esc(s.text)}" placeholder="${esc(t('medal.plate.empty'))}"
                    data-plate-input="${medal.id}" />
             <span class="medal-edit__hint">${t('medal.plate.hint', { n: window.Medals.MAX_TEXT })}</span>
           </label>`
        : `<p class="medal-card__note">${esc(
            t('medal.checkinProgress', {
              done: Math.min(s.count, s.days),
              total: s.days,
            }),
          )}</p>`
      : `<p class="medal-card__locked">${
          checkin
            ? esc(t('medal.streakLeft', { n: Math.max(s.days - s.count, 0) }))
            : esc(t('medal.lockedHint'))
        }</p>`;
    return `
      <article class="medal-card ${s.earned ? 'is-earned' : 'is-locked'}" data-medal-card="${medal.id}">
        <div class="medal-card__stage">
          ${window.Medal3D.markup({ id: medal.id, text: s.text, size: 224 })}
          ${s.earned ? '' : `<span class="medal-card__lock">${icon('lock', 13)} ${t('medal.locked')}</span>`}
        </div>
        <div class="medal-card__body">
          <h3>${esc(t('medal.' + medal.id + '.name'))}</h3>
          <p class="medal-card__cond">${esc(t('medal.' + medal.id + '.condition'))}</p>
          ${
            s.earned
              ? `<p class="medal-card__date">${esc(t('medal.earnedOn', { date: dateText(s.at) }))}</p>`
              : `<div class="pf-bar pf-bar--tight">
                   <span class="pf-bar__track"><span class="pf-bar__fill" style="width:${pct}%"></span></span>
                   <span class="pf-bar__num">${p.done}/${p.total}</span>
                 </div>`
          }
          ${footer}
        </div>
      </article>`;
  }

  function wall() {
    const groups = [
      {
        kind: 'completion',
        title: t('profile.wall.completion'),
        note: '',
        list: window.Medals.LIST.filter((m) => m.kind === 'completion'),
      },
      {
        kind: 'checkin',
        title: t('profile.wall.checkin'),
        note: t('profile.wall.streakNote'),
        list: window.Medals.LIST.filter((m) => m.kind === 'checkin'),
      },
    ];
    return groups
      .filter((g) => g.list.length)
      .map(
        (g) => `
        <section class="medal-group" data-group="${g.kind}">
          <div class="medal-group__head">
            <h2>${g.title}</h2>
            ${g.note ? `<span class="medal-group__note">${g.note}</span>` : ''}
          </div>
          <div class="medal-wall">${g.list.map(wallCard).join('')}</div>
        </section>`,
      )
      .join('');
  }

  /* ------------------------------- panels -------------------------------- */

  function panel() {
    if (view.tab === 'medals') return wall();
    if (view.tab === 'studio') return `<div class="pf-studio" data-studio></div>`;
    return overview();
  }

  function paint() {
    const el = view.el;
    if (!el) return;
    const body = el.querySelector('.pf-body');
    if (!body) return;
    body.innerHTML = panel();
    el.querySelectorAll('.pf-tab').forEach((tab) => {
      const on = tab.dataset.tab === view.tab;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
    });

    if (view.tab === 'studio') {
      const host = body.querySelector('[data-studio]');
      if (host && window.StudioView) window.StudioView.render(host, {});
      return;
    }

    // The 3D cards are in the DOM now; wire the drag.
    body.querySelectorAll('.medal3d').forEach((node) => window.Medal3D.attach(node));

    // Overview thumbnails are static; the wall's editor is live.
    body.querySelectorAll('[data-plate-input]').forEach((input) => {
      input.addEventListener('input', () => {
        const id = input.dataset.plateInput;
        const card = body.querySelector(`.medal3d[data-medal="${id}"]`);
        const plate = card && card.querySelector('.medal3d__plate');
        if (plate) {
          const value = input.value.trim();
          plate.textContent = value || t('medal.plate.empty');
          plate.classList.toggle('has-text', Boolean(value));
        }
        // Save on a short idle instead of every keystroke: the plate is the
        // preview, so the typing already looks instant.
        clearTimeout(view.timer);
        view.timer = setTimeout(() => {
          window.Medals.setText(id, input.value);
        }, 320);
      });
      input.addEventListener('blur', () => {
        clearTimeout(view.timer);
        window.Medals.setText(input.dataset.plateInput, input.value);
      });
    });
  }

  function setTab(id) {
    if (!TABS.includes(id) || id === view.tab) return;
    if (view.timer) {
      clearTimeout(view.timer);
      view.timer = null;
    }
    view.tab = id;
    paint();
  }

  function render(el, params) {
    view.el = el;
    if (window.Medals.mark()) window.Store.save();
    if (params && TABS.includes(params.tab)) view.tab = params.tab;
    el.innerHTML = `
      <section class="pf">
        ${header()}
        ${tabs()}
        <div class="pf-body"></div>
      </section>`;
    paint();

    el.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-tab]');
      if (tab && el.contains(tab)) {
        e.preventDefault();
        setTab(tab.dataset.tab);
      }
    });
  }

  window.Luma.define({
    id: 'profile',
    group: 'system',
    surface: 'nav',
    icon: 'user',
    order: 0,
    status: 'live',
    phase: 1,
    capabilities: [],
    mount(el, ctx) {
      render(el, ctx && ctx.params);
    },
    unmount() {
      if (view.timer) {
        clearTimeout(view.timer);
        view.timer = null;
      }
      view.el = null;
    },
  });
})();
