'use strict';

/**
 * competency — competency-based learning.
 *
 * A skill is a named ability mapped to a deck. Mastery is the deck's mastery,
 * so "levelling up" is a fact about the review history, not a self-assessment.
 * The radar is drawn from those numbers; a skill at or above its target is
 * marked as competent.
 *
 * Boundaries: skill records live in `Programs.skills`; mastery comes from
 * Store/SRS. No separate progress tracking.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const st = { name: '', deckId: '', target: 80 };

  function levelLabel(level) {
    return window.I18N.lang === 'zh' ? level.zh : level.en;
  }

  /* --------------------------------- radar -------------------------------- */

  function radar(skills) {
    const size = 260;
    const c = size / 2;
    const r = 96;
    const n = skills.length;
    const point = (i, ratio) => {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2;
      return [c + Math.cos(a) * r * ratio, c + Math.sin(a) * r * ratio];
    };

    const rings = [0.25, 0.5, 0.75, 1]
      .map((k) => {
        const pts = skills.map((_, i) => point(i, k).join(',')).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="var(--line)" stroke-width="1" />`;
      })
      .join('');

    const axes = skills
      .map((_, i) => {
        const [x, y] = point(i, 1);
        return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="var(--line)" stroke-width="1" />`;
      })
      .join('');

    const shape = skills
      .map((s, i) => {
        const v = Math.max(0.04, Math.min(1, window.Programs.skills.mastery(s) / 100));
        return point(i, v).join(',');
      })
      .join(' ');

    const dots = skills
      .map((s, i) => {
        const v = Math.max(0.04, Math.min(1, window.Programs.skills.mastery(s) / 100));
        const [x, y] = point(i, v);
        return `<circle cx="${x}" cy="${y}" r="2.6" fill="var(--sage-deep)" />`;
      })
      .join('');

    const labels = skills
      .map((s, i) => {
        const [x, y] = point(i, 1.16);
        const name = s.name.length > 9 ? s.name.slice(0, 8) + '…' : s.name;
        return `<text x="${x}" y="${y}" font-size="9.5" fill="var(--ink-3)" text-anchor="middle" dominant-baseline="middle">${esc(name)}</text>`;
      })
      .join('');

    return `
      <svg class="comp-radar" viewBox="0 0 ${size} ${size}" role="img">
        ${rings}${axes}
        <polygon points="${shape}" fill="rgba(124,139,126,0.22)" stroke="var(--sage)" stroke-width="1.6" />
        ${dots}${labels}
      </svg>`;
  }

  /* --------------------------------- view --------------------------------- */

  function skillRow(skill) {
    const P = window.Programs.skills;
    const mastery = P.mastery(skill);
    const level = P.levelOf(mastery);
    const deck = window.Store.deck(skill.deckId);
    const competent = mastery >= skill.target;

    return `
      <div class="comp-row">
        <div class="comp-row__main">
          <div class="comp-row__top">
            <span class="comp-row__name">${esc(skill.name)}</span>
            <span class="pill ${competent ? 'is-live' : ''}">${levelLabel(level)}</span>
            <span class="comp-row__pct">${mastery}%</span>
          </div>
          <div class="mastery-track comp-track">
            <div class="mastery-fill" style="width:${mastery}%"></div>
            <span class="cred-threshold" style="left:${skill.target}%"></span>
          </div>
          <div class="comp-row__foot">
            <span class="card__hint">${deck ? esc(window.Store.deckTitle(deck)) : t('cpt.noDeck')} · ${t('cpt.targetLine', { n: skill.target })}</span>
            <div class="comp-row__actions">
              ${deck ? `<button class="linkbtn" data-review="${deck.id}">${icon('book', 12)} ${t('cpt.review')}</button>` : ''}
              <button class="icon-btn" data-drop="${skill.id}">${icon('trash', 14)}</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function render(el) {
    const S = window.Store;
    const P = window.Programs.skills;
    const list = P.list();
    const overall = P.overall();
    const competent = list.filter((s) => P.mastery(s) >= s.target).length;
    const levels = P.levels;

    el.innerHTML = `
      <section class="comp">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('cpt.eyebrow')}</div>
            <h1>${t('cpt.title')}</h1>
            <div class="sub">${t('cpt.subtitle')}</div>
          </div>
          <div class="chip" style="height:34px">${icon('target', 15)} ${t('cpt.overall', { n: overall })}</div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('cpt.graph')}</span>
              <span class="card__hint">${t('cpt.competentCount', { n: competent, total: list.length })}</span>
            </div>
            ${
              list.length >= 3
                ? `<div class="comp-graph">${radar(list)}</div>`
                : list.length
                  ? `<div class="comp-bars">${list
                      .map((s) => {
                        const m = P.mastery(s);
                        return `<div class="comp-bar">
                      <span class="comp-bar__label">${esc(s.name)}</span>
                      <div class="mastery-track"><div class="mastery-fill" style="width:${m}%"></div></div>
                      <span class="comp-bar__pct">${m}%</span>
                    </div>`;
                      })
                      .join('')}</div>`
                  : `<div class="empty-state" style="padding:34px 8px"><strong>${t('cpt.empty')}</strong><p>${t('cpt.emptyHint')}</p></div>`
            }

            <div class="comp-legend">
              ${levels.map((l) => `<span><i style="--l:${l.level}"></i>${levelLabel(l)} · ${l.at}%+</span>`).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('cpt.addTitle')}</span>
              <span class="card__hint">${t('cpt.addHint')}</span>
            </div>
            <div class="field">
              <label>${t('cpt.skillName')}</label>
              <input class="input" id="comp-name" maxlength="30" placeholder="${t('cpt.skillPlaceholder')}" />
            </div>
            <div class="field">
              <label>${t('cpt.skillDeck')}</label>
              <select class="input" id="comp-deck">
                <option value="">${t('cpt.pickDeck')}</option>
                ${S.data.decks.map((d) => `<option value="${d.id}">${esc(S.deckTitle(d))}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>${t('cpt.skillTarget')}</label>
              <div class="stepper">
                <button class="stepper__btn" data-step="-5">${icon('minus', 14)}</button>
                <div class="stepper__field">
                  <input class="stepper__input" id="comp-target" type="number" min="20" max="100" value="${st.target}" />
                  <span class="stepper__unit">%</span>
                </div>
                <button class="stepper__btn" data-step="5">${icon('plus', 14)}</button>
              </div>
            </div>
            <button class="btn btn--primary btn--block" id="comp-add">${icon('plus', 15)} ${t('cpt.add')}</button>
          </div>
        </div>

        <div class="card" style="margin-top:16px">
          <div class="card__head">
            <span class="card__title">${t('cpt.skills')}</span>
            <span class="card__hint">${t('cpt.skillsHint')}</span>
          </div>
          ${
            list.length
              ? `<div class="comp-list">${list.map(skillRow).join('')}</div>`
              : `<div class="empty-state" style="padding:26px 8px"><p>${t('cpt.emptyList')}</p></div>`
          }
        </div>
      </section>`;

    const targetInput = el.querySelector('#comp-target');
    el.querySelectorAll('[data-step]').forEach((b) => {
      b.onclick = () => {
        st.target = Math.min(
          100,
          Math.max(20, Number(targetInput.value || 80) + Number(b.dataset.step)),
        );
        targetInput.value = st.target;
      };
    });
    targetInput.onchange = () => {
      st.target = Math.min(100, Math.max(20, Number(targetInput.value) || 80));
      targetInput.value = st.target;
    };

    el.querySelector('#comp-add').onclick = () => {
      const name = el.querySelector('#comp-name').value.trim();
      const deckId = el.querySelector('#comp-deck').value;
      if (!name) {
        window.UI.toast(t('cpt.nameRequired'));
        return;
      }
      if (!deckId) {
        window.UI.toast(t('cpt.deckRequired'));
        return;
      }
      window.Programs.skills.add({ name, deckId, target: st.target });
      window.UI.toast(t('cpt.added'));
      render(el);
    };

    el.querySelectorAll('[data-review]').forEach((b) => {
      b.onclick = () => window.App.go('study', { mode: 'review', deckId: b.dataset.review });
    });
    el.querySelectorAll('[data-drop]').forEach((b) => {
      b.onclick = () => {
        window.Programs.skills.remove(b.dataset.drop);
        render(el);
      };
    });
  }

  window.Luma.define({
    id: 'competency',
    group: 'reflect',
    surface: 'hidden',
    icon: 'compass',
    order: 20,
    status: 'live',
    phase: 2,
    capabilities: ['competency'],
    mount(el) {
      st.target = Number(window.Prefs.mod('competency', 'target')) || st.target;
      render(el);
    },
    unmount() {},
  });
})();
