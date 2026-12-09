'use strict';

/**
 * pbl — project-based learning.
 *
 * A project is a title, a one-line brief, and a list of deliverable
 * milestones. Each milestone can point at a deck, so "work on the project"
 * has an obvious next action instead of being a motivational poster.
 *
 * Boundaries: projects live in `Programs.projects`; this module renders them
 * and navigates to Study for the deck-backed milestones.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const st = { selected: null };

  function deckLabel(deckId) {
    if (!deckId || deckId === 'all') return t('pbl.allDecks');
    const d = window.Store.deck(deckId);
    return d ? window.Store.deckTitle(d) : '';
  }

  /* --------------------------------- list --------------------------------- */

  function listView(el) {
    const list = window.Programs.projects.list();

    el.innerHTML = `
      <section class="pbl">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('pbl.eyebrow')}</div>
            <h1>${t('pbl.title')}</h1>
            <div class="sub">${t('pbl.subtitle')}</div>
          </div>
          <button class="btn btn--soft" id="pbl-template">${t('pbl.caseTitle')}</button>
          <button class="btn btn--primary" id="pbl-new">${icon('plus', 15)} ${t('pbl.newProject')}</button>
        </div>

        ${
          list.length
            ? `
          <div class="pbl-grid">
            ${list
              .map((p) => {
                const prog = window.Programs.projects.progress(p);
                return `
                <div class="pbl-card" data-open="${p.id}" role="button" tabindex="0">
                  <div class="pbl-card__top">
                    <span class="pbl-card__title">${esc(p.title)}</span>
                    <span class="pbl-card__pct">${prog.pct}%</span>
                  </div>
                  <p class="pbl-card__brief">${esc(p.brief || t('pbl.noBrief'))}</p>
                  <div class="mastery-track"><div class="mastery-fill" style="width:${prog.pct}%"></div></div>
                  <div class="pbl-card__foot">
                    <span class="card__hint">${t('pbl.progress', { done: prog.done, total: prog.total })}</span>
                    <span class="card__hint">${esc(deckLabel(p.deckId))}</span>
                  </div>
                </div>`;
              })
              .join('')}
          </div>`
            : `
          <div class="card">
            <div class="empty-state" style="padding:44px 16px">
              <strong>${t('pbl.empty')}</strong>
              <p>${t('pbl.emptyHint')}</p>
              <button class="btn btn--soft btn--sm" id="pbl-new-empty" style="margin-top:10px">${icon('plus', 13)} ${t('pbl.newProject')}</button>
            </div>
          </div>`
        }
      </section>`;

    el.querySelector('#pbl-template').onclick = () => {
      const project = window.Programs.projects.add({
        title: t('pbl.caseTitle'), brief: t('pbl.caseBrief'),
        tasks: ['diagnose', 'repair', 'check'].map((key) => ({
          title: t('pbl.' + key), requirement: t('pbl.' + key + 'Rule'),
        })),
      });
      st.selected = project.id;
      render(el);
    };
    const openCreate = () => createModal(el);
    const btn = el.querySelector('#pbl-new');
    if (btn) btn.onclick = openCreate;
    const btn2 = el.querySelector('#pbl-new-empty');
    if (btn2) btn2.onclick = openCreate;

    el.querySelectorAll('[data-open]').forEach((b) => {
      b.onclick = () => {
        st.selected = b.dataset.open;
        render(el);
      };
      b.onkeydown = (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        st.selected = b.dataset.open;
        render(el);
      };
    });
  }

  function createModal(el) {
    const S = window.Store;
    window.UI.modal({
      title: t('pbl.newProject'),
      body: `
        <div class="field">
          <label>${t('pbl.projectTitle')}</label>
          <input class="input" id="pbl-title" maxlength="60" placeholder="${t('pbl.projectTitlePlaceholder')}" />
        </div>
        <div class="field">
          <label>${t('pbl.projectBrief')}</label>
          <textarea class="textarea" id="pbl-brief" maxlength="200" style="min-height:70px"
            placeholder="${t('pbl.projectBriefPlaceholder')}"></textarea>
        </div>
        <div class="field">
          <label>${t('pbl.projectDeck')}</label>
          <select class="input" id="pbl-deck">
            <option value="all">${t('pbl.allDecks')}</option>
            ${S.data.decks.map((d) => `<option value="${d.id}">${esc(S.deckTitle(d))}</option>`).join('')}
          </select>
        </div>`,
      actions: [
        { id: 'cancel', label: t('common.cancel'), variant: 'ghost' },
        {
          id: 'create',
          label: t('common.create'),
          variant: 'primary',
          onClick: (_close, host) => {
            const title = host.querySelector('#pbl-title').value.trim();
            if (!title) {
              window.UI.toast(t('pbl.titleRequired'));
              return true;
            }
            const project = window.Programs.projects.add({
              title,
              brief: host.querySelector('#pbl-brief').value.trim(),
              deckId: host.querySelector('#pbl-deck').value,
            });
            st.selected = project.id;
            window.UI.toast(t('pbl.created'));
            render(el);
          },
        },
      ],
    });
  }

  /* -------------------------------- detail -------------------------------- */

  function detailView(el, project) {
    const prog = window.Programs.projects.progress(project);
    const S = window.Store;

    el.innerHTML = `
      <section class="pbl">
        <div class="page-head">
          <div>
            <button class="linkbtn" id="pbl-back">${icon('arrowLeft', 13)} ${t('pbl.back')}</button>
            <h1 style="margin-top:8px">${esc(project.title)}</h1>
            <div class="sub">${esc(project.brief || t('pbl.noBrief'))}</div>
          </div>
          <div class="boot-pills">
            <span class="chip" style="height:34px">${icon('map', 15)} ${esc(deckLabel(project.deckId))}</span>
            <button class="linkbtn" id="pbl-delete">${t('pbl.deleteProject')}</button>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('pbl.milestones')}</span>
              <span class="card__hint">${t('pbl.progress', { done: prog.done, total: prog.total })}</span>
            </div>
            <div class="mastery-track" style="height:6px;margin-bottom:16px"><div class="mastery-fill" style="width:${prog.pct}%"></div></div>

            ${
              project.milestones.length
                ? `
              <ul class="pbl-ms">
                ${project.milestones
                  .map(
                    (m) => `
                  <li class="pbl-ms__row ${m.done ? 'is-done' : ''}">
                    <button class="goal-check ${m.done ? 'is-done' : ''}" data-toggle="${esc(m.id)}" aria-label="${t('pbl.reviewSelf')}" ${m.requirement && !m.verification ? 'disabled' : ''}>${icon('check', 12)}</button>
                    ${m.requirement ? `<button class="chip" data-delivery="${esc(m.id)}">${t(m.done ? 'pbl.accepted' : m.verification ? 'pbl.submitted' : 'pbl.deliver')}</button>` : ''}
                    <span class="pbl-ms__title">${esc(m.title)}</span>
                    ${m.deckId ? `<button class="chip" data-review="${m.deckId}">${icon('book', 12)} ${esc(deckLabel(m.deckId))}</button>` : ''}
                    <button class="icon-btn" data-drop="${m.id}">${icon('close', 13)}</button>
                  </li>`,
                  )
                  .join('')}
              </ul>`
                : `<div class="empty-state" style="padding:22px 8px"><p>${t('pbl.noMilestones')}</p></div>`
            }

            <label class="field">${t('pbl.rule')}<input class="input" id="pbl-rule" maxlength="400" /></label>
            <div class="pbl-add">
              <input class="input" id="pbl-ms-title" maxlength="70" placeholder="${t('pbl.milestonePlaceholder')}" />
              <select class="input pbl-add__deck" id="pbl-ms-deck">
                <option value="">${t('pbl.deckOptional')}</option>
                ${S.data.decks.map((d) => `<option value="${d.id}">${esc(S.deckTitle(d))}</option>`).join('')}
              </select>
              <button class="btn btn--primary" id="pbl-ms-add">${icon('plus', 14)} ${t('pbl.addMilestone')}</button>
            </div>
          </div>

          <div class="stack">
            <div class="card">
              <div class="card__head">
                <span class="card__title">${t('pbl.retro')}</span>
                <span class="card__hint" id="pbl-retro-state"></span>
              </div>
              <textarea class="textarea" id="pbl-retro" maxlength="800" style="min-height:130px"
                placeholder="${t('pbl.retroPlaceholder')}">${esc(project.retro || '')}</textarea>
              <p class="card__hint" style="margin-top:8px">${t('pbl.retroHint')}</p>
            </div>

            <div class="card card--pad-sm">
              <div class="card__head"><span class="card__title">${t('pbl.nextAction')}</span></div>
              ${nextAction(project, prog)}
            </div>
          </div>
        </div>
      </section>`;

    el.querySelector('#pbl-back').onclick = () => {
      st.selected = null;
      render(el);
    };

    el.querySelector('#pbl-delete').onclick = () => {
      window.UI.confirm(t('pbl.deleteProject'), t('pbl.deleteHint'), t('common.delete')).then(
        (ok) => {
          if (!ok) return;
          window.Programs.projects.remove(project.id);
          st.selected = null;
          window.UI.toast(t('pbl.deleted'));
          render(el);
        },
      );
    };

    el.querySelectorAll('[data-delivery]').forEach((b) => {
      b.onclick = () => {
        const m = project.milestones.find((item) => item.id === b.dataset.delivery);
        window.UI.modal({
          title: m.title,
          body: `<p>${esc(m.requirement)}</p>
            <label class="field">${t('pbl.evidence')}<textarea class="textarea" id="pbl-evidence" maxlength="1600">${esc(m.evidence || '')}</textarea></label>
            <label class="field">${t('pbl.verification')}<textarea class="textarea" id="pbl-verification" maxlength="1600">${esc(m.verification || '')}</textarea></label>`,
          actions: [{ id: 'cancel', label: t('common.cancel'), variant: 'ghost' }, {
            id: 'submit', label: t('pbl.submit'), variant: 'primary',
            onClick: (_close, host) => {
              if (!window.Programs.projects.submit(project.id, m.id,
                host.querySelector('#pbl-evidence').value, host.querySelector('#pbl-verification').value)) {
                window.UI.toast(t('pbl.required')); return true;
              }
              render(el);
            },
          }],
        });
      };
    });
    el.querySelectorAll('[data-toggle]').forEach((b) => {
      b.onclick = () => {
        window.Programs.projects.toggleMilestone(project.id, b.dataset.toggle);
        render(el);
      };
    });
    el.querySelectorAll('[data-drop]').forEach((b) => {
      b.onclick = () => {
        window.Programs.projects.removeMilestone(project.id, b.dataset.drop);
        render(el);
      };
    });
    el.querySelectorAll('[data-review]').forEach((b) => {
      b.onclick = () => window.App.go('study', { mode: 'review', deckId: b.dataset.review });
    });

    const msTitle = el.querySelector('#pbl-ms-title');
    const addMs = () => {
      const v = msTitle.value.trim();
      if (!v) return;
      window.Programs.projects.addMilestone(project.id, {
        title: v,
        deckId: el.querySelector('#pbl-ms-deck').value,
        requirement: el.querySelector('#pbl-rule').value,
      });
      render(el);
    };
    el.querySelector('#pbl-ms-add').onclick = addMs;
    msTitle.onkeydown = (e) => {
      if (e.key === 'Enter') addMs();
    };

    const retro = el.querySelector('#pbl-retro');
    const state = el.querySelector('#pbl-retro-state');
    let timer = null;
    retro.oninput = () => {
      clearTimeout(timer);
      state.textContent = '…';
      timer = setTimeout(() => {
        window.Programs.projects.setRetro(project.id, retro.value);
        state.textContent = t('common.saved');
      }, 500);
    };
  }

  /** The single most useful next thing to do on this project. */
  function nextAction(project, prog) {
    if (!project.milestones.length) {
      return `<p class="card__hint">${t('pbl.nextEmpty')}</p>`;
    }
    const open = project.milestones.find((m) => !m.done);
    if (!open) {
      return `<p class="card__hint">${t('pbl.allDone')}</p>
        <p class="card__hint" style="margin-top:6px">${t('pbl.allDoneHint')}</p>`;
    }
    if (open.deckId) {
      return `
        <p class="card__hint">${t('pbl.nextDeck', { m: esc(open.title) })}</p>
        <button class="btn btn--soft btn--sm" data-review="${open.deckId}" style="margin-top:10px">
          ${icon('book', 13)} ${t('pbl.reviewDeck')}
        </button>`;
    }
    const deckId = project.deckId && project.deckId !== 'all' ? project.deckId : '';
    if (deckId) {
      return `
        <p class="card__hint">${t('pbl.nextProjectDeck', { m: esc(open.title) })}</p>
        <button class="btn btn--soft btn--sm" data-review="${deckId}" style="margin-top:10px">
          ${icon('book', 13)} ${t('pbl.reviewDeck')}
        </button>`;
    }
    return `<p class="card__hint">${t('pbl.nextHint')}</p>`;
  }

  /* --------------------------------- entry -------------------------------- */

  function render(el) {
    const project = st.selected ? window.Programs.projects.get(st.selected) : null;
    if (project) detailView(el, project);
    else listView(el);
  }

  window.Luma.define({
    id: 'pbl',
    group: 'learn',
    surface: 'hidden',
    icon: 'map',
    order: 80,
    status: 'live',
    phase: 2,
    capabilities: ['pbl'],
    mount(el) {
      st.selected = null;
      render(el);
    },
    unmount() {
      st.selected = null;
    },
  });
})();
