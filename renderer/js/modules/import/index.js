'use strict';

/**
 * import — bring your own classroom material.
 *
 * A wizard, not a card screen: pick a source (file / paste / sample), read the
 * parse result, decide what the material should become (cards, lessons, or
 * both), then commit and see exactly what was added and what was skipped as a
 * duplicate. The other tab exports decks and courses so material can leave
 * the app again.
 *
 * Boundary: parsing and committing live in `domain/curriculum.js`; this module
 * only renders the steps and reports the outcome.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;
  const C = window.Curriculum;
  const S = window.Store;

  const st = {
    tab: 'import', // import | export
    parsed: null,
    preview: null,
    mode: 'cards', // cards | lessons | both
    deckId: 'new',
    deckTitle: '',
    report: null,
    fileName: '',
  };

  const SAMPLE_MD = `# Cell Biology · Week 1

## What is a cell?

An **organelle** is a small structure inside a cell that does one job well.

**cytoplasm** is the jelly-like fluid where organelles float around.

Q: Why does the cytoplasm matter?
A: It is where most of the cell's chemistry happens.

- Organelles come in many shapes and sizes
- Each one has a very specific job

## Looking closer

A **chromosome** is a thread of DNA that carries instructions for the cell.

Q: What does a chromosome hold?
A: The instructions for building proteins.
`;

  const SAMPLE_CSV = `front,back
lysosome,溶酶体；细胞内的分解酶仓
ribosome,核糖体；合成蛋白质的场所
`;

  /* ------------------------------- import tab ------------------------------ */

  function importTab() {
    const pv = st.preview;

    return `
      <div class="grid-2 imp-grid">
        <div class="card">
          <div class="card__head">
            <span class="card__title">${t('imp.source')}</span>
            <span class="card__hint">${t('imp.sourceHint')}</span>
          </div>

          <label class="imp-drop" for="imp-file">
            ${icon('download', 18)}
            <span class="imp-drop__title">${t('imp.choose')}</span>
            <span class="imp-drop__hint">${t('imp.formats')}</span>
          </label>
          <input type="file" id="imp-file" accept=".md,.txt,.markdown,.csv,.tsv,.json" hidden />

          <div class="imp-samples">
            <button class="btn btn--soft btn--sm" data-sample="md">${icon('bulb', 13)} ${t('imp.sampleMd')}</button>
            <button class="btn btn--soft btn--sm" data-sample="csv">${icon('bulb', 13)} ${t('imp.sampleCsv')}</button>
          </div>

          <div class="field" style="margin-top:14px">
            <label>${t('imp.paste')}</label>
            <textarea class="textarea" id="imp-text" style="min-height:120px"
              placeholder="${t('imp.pasteHint')}"></textarea>
          </div>
          <button class="btn btn--primary btn--block" id="imp-parse">${icon('sparkle', 15)} ${t('imp.parse')}</button>
        </div>

        <div class="card">
          <div class="card__head">
            <span class="card__title">${t('imp.preview')}</span>
            <span class="card__hint">${st.fileName ? esc(st.fileName) : ''}</span>
          </div>
          ${pv ? previewBody(pv) : `<div class="empty-state" style="padding:40px 10px"><strong>${t('imp.empty')}</strong><p>${t('imp.emptyHint')}</p></div>`}
        </div>
      </div>

      ${
        pv && pv.canCommit
          ? `
        <div class="card" style="margin-top:16px">
          <div class="card__head">
            <span class="card__title">${t('imp.convert')}</span>
            <span class="card__hint">${t('imp.convertHint')}</span>
          </div>

          <div class="seg" id="imp-mode">
            ${[
              ['cards', t('imp.asCards')],
              ['lessons', t('imp.asLessons')],
              ['both', t('imp.asBoth')],
            ]
              .map(
                ([id, label]) => `
              <button class="seg__btn ${st.mode === id ? 'is-active' : ''}" data-mode="${id}">${label}</button>`,
              )
              .join('')}
          </div>

          ${
            st.mode !== 'lessons'
              ? `
            <div class="setup-row" style="margin-top:14px">
              <span class="setup-row__label">${t('imp.targetDeck')}</span>
              <div class="chips" id="imp-deck">
                <button class="chip ${st.deckId === 'new' ? 'is-active' : ''}" data-deck="new">${t('imp.newDeck')}</button>
                ${S.data.decks
                  .map(
                    (d) => `
                  <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">${esc(S.deckTitle(d))}</button>`,
                  )
                  .join('')}
              </div>
            </div>`
              : ''
          }

          ${
            st.deckId === 'new' && st.mode !== 'lessons'
              ? `
            <div class="field" style="margin-top:10px">
              <label>${t('imp.deckName')}</label>
              <input class="input" id="imp-deck-title" maxlength="40" value="${esc(st.deckTitle || pv.title)}" />
            </div>`
              : ''
          }

          <button class="btn btn--primary" id="imp-commit" style="margin-top:8px">
            ${icon('check', 15)} ${t('imp.commit')}
          </button>
        </div>`
          : ''
      }

      ${
        st.report
          ? `
        <div class="card imp-report" style="margin-top:16px">
          <div class="imp-report__seal">${icon('check', 20)}</div>
          <div>
            <div class="imp-report__title">${t('imp.done')}</div>
            <p class="card__hint">${t('imp.reportLine', { cards: st.report.cards, skipped: st.report.skipped, lessons: st.report.lessons })}</p>
            ${st.report.deckTitle ? `<p class="card__hint">${t('imp.reportDeck', { deck: st.report.deckTitle })}</p>` : ''}
          </div>
        </div>`
          : ''
      }`;
  }

  function previewBody(pv) {
    if (pv.error) {
      return `<div class="empty-state" style="padding:30px 10px"><strong>${t('imp.parseError')}</strong><p>${esc(pv.error)}</p></div>`;
    }
    return `
      <div class="imp-stats">
        <div class="imp-stat"><span>${t('imp.statTerms')}</span><strong>${pv.terms.length}</strong></div>
        <div class="imp-stat"><span>${t('imp.statCards')}</span><strong>${pv.cards.length}</strong></div>
        <div class="imp-stat"><span>${t('imp.statLessons')}</span><strong>${pv.lessons}</strong></div>
        <div class="imp-stat"><span>${t('imp.statQa')}</span><strong>${pv.qa}</strong></div>
      </div>
      ${
        pv.total
          ? `
        <div class="imp-bar">
          <div class="imp-bar__fresh" style="width:${Math.round((pv.fresh / pv.total) * 100)}%"></div>
        </div>
        <p class="card__hint">${t('imp.freshLine', { fresh: pv.fresh, dup: pv.duplicates, total: pv.total })}</p>`
          : ''
      }

      ${
        pv.terms.length
          ? `
        <div class="imp-list-head">${t('imp.termsHead')}</div>
        <div class="imp-list">
          ${pv.terms
            .slice(0, 12)
            .map(
              (x) => `
            <div class="imp-row ${x.duplicate ? 'is-dup' : ''}">
              <span class="imp-row__front">${esc(x.front)}</span>
              <span class="imp-row__back">${esc(x.back)}</span>
              <span class="pill ${x.duplicate ? 'is-soon' : 'is-live'}">${x.duplicate ? t('imp.dup') : t('imp.new')}</span>
            </div>`,
            )
            .join('')}
          ${pv.terms.length > 12 ? `<p class="card__hint">+${pv.terms.length - 12}</p>` : ''}
        </div>`
          : ''
      }

      ${
        pv.cards.length
          ? `
        <div class="imp-list-head">${t('imp.cardsHead')}</div>
        <div class="imp-list">
          ${pv.cards
            .slice(0, 12)
            .map(
              (x) => `
            <div class="imp-row ${x.duplicate ? 'is-dup' : ''}">
              <span class="imp-row__front">${esc(x.front)}</span>
              <span class="imp-row__back">${esc(x.back)}</span>
              <span class="pill ${x.duplicate ? 'is-soon' : 'is-live'}">${x.duplicate ? t('imp.dup') : t('imp.new')}</span>
            </div>`,
            )
            .join('')}
        </div>`
          : ''
      }`;
  }

  /* -------------------------------- export tab ----------------------------- */

  function exportTab() {
    const decks = S.data.decks;
    const courses = C.courses.list();
    const deck = st.exportDeckId ? S.deck(st.exportDeckId) : null;
    const payload = deck ? C.exportDeck(deck.id, st.exportFormat) : null;

    return `
      <div class="grid-2">
        <div class="card">
          <div class="card__head">
            <span class="card__title">${t('imp.exportTitle')}</span>
            <span class="card__hint">${t('imp.exportHint')}</span>
          </div>

          <div class="setup-row">
            <span class="setup-row__label">${t('imp.whatToExport')}</span>
            <div class="chips" id="imp-export-kind">
              <button class="chip ${st.exportKind !== 'course' ? 'is-active' : ''}" data-kind="deck">${t('imp.deckExport')}</button>
              <button class="chip ${st.exportKind === 'course' ? 'is-active' : ''}" data-kind="course">${t('imp.courseExport')}</button>
            </div>
          </div>

          ${
            st.exportKind === 'course'
              ? `
            <div class="setup-row">
              <span class="setup-row__label">${t('imp.course')}</span>
              <div class="chips" id="imp-export-course">
                ${
                  courses.length
                    ? courses
                        .map(
                          (c) => `
                  <button class="chip ${st.exportCourseId === c.id ? 'is-active' : ''}" data-course="${c.id}">${esc(c.title)}</button>`,
                        )
                        .join('')
                    : `<span class="card__hint">${t('imp.noCourses')}</span>`
                }
              </div>
            </div>`
              : `
            <div class="setup-row">
              <span class="setup-row__label">${t('imp.deck')}</span>
              <div class="chips" id="imp-export-deck">
                ${decks
                  .map(
                    (d) => `
                  <button class="chip ${st.exportDeckId === d.id ? 'is-active' : ''}" data-deck2="${d.id}">${esc(S.deckTitle(d))}</button>`,
                  )
                  .join('')}
              </div>
            </div>`
          }

          <div class="setup-row">
            <span class="setup-row__label">${t('imp.format')}</span>
            <div class="seg" id="imp-format">
              ${[
                ['csv', 'CSV'],
                ['json', 'JSON'],
                ['markdown', 'Markdown'],
              ]
                .map(
                  ([id, label]) => `
                <button class="seg__btn ${st.exportFormat === id ? 'is-active' : ''}" data-fmt="${id}">${label}</button>`,
                )
                .join('')}
            </div>
          </div>

          <button class="btn btn--primary btn--block" id="imp-save" ${payload ? '' : 'disabled'}>
            ${icon('download', 15)} ${t('imp.save')}
          </button>
        </div>

        <div class="card">
          <div class="card__head">
            <span class="card__title">${t('imp.previewOut')}</span>
            <span class="card__hint">${payload ? payload.filename : ''}</span>
          </div>
          <textarea class="textarea imp-preview" readonly spellcheck="false">${payload ? esc(payload.content) : ''}</textarea>
        </div>
      </div>`;
  }

  /* --------------------------------- wiring -------------------------------- */

  function parseText(text, name) {
    st.fileName = name;
    st.parsed = C.parse(text, name);
    st.preview = C.preview(st.parsed);
    st.report = null;
    st.deckTitle = st.preview && st.preview.title ? st.preview.title : '';
    render();
  }

  function render() {
    const el = document.getElementById('view');
    el.innerHTML = `
      <section class="imp">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('imp.eyebrow')}</div>
            <h1>${t('imp.title')}</h1>
            <div class="sub">${t('imp.subtitle')}</div>
          </div>
          <div class="seg" id="imp-tabs">
            <button class="seg__btn ${st.tab === 'import' ? 'is-active' : ''}" data-tab="import">${t('imp.tabImport')}</button>
            <button class="seg__btn ${st.tab === 'export' ? 'is-active' : ''}" data-tab="export">${t('imp.tabExport')}</button>
          </div>
        </div>
        ${st.tab === 'import' ? importTab() : exportTab()}
      </section>`;
    bind();
  }

  function bind() {
    const el = document.getElementById('view');

    el.querySelector('#imp-tabs').onclick = (e) => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      st.tab = b.dataset.tab;
      render();
    };

    if (st.tab !== 'import') {
      const kind = el.querySelector('#imp-export-kind');
      if (kind) {
        kind.onclick = (e) => {
          const b = e.target.closest('[data-kind]');
          if (!b) return;
          st.exportKind = b.dataset.kind;
          render();
        };
      }
      const deckChips = el.querySelector('#imp-export-deck');
      if (deckChips) {
        deckChips.onclick = (e) => {
          const b = e.target.closest('[data-deck2]');
          if (!b) return;
          st.exportDeckId = b.dataset.deck2;
          render();
        };
      }
      const courseChips = el.querySelector('#imp-export-course');
      if (courseChips) {
        courseChips.onclick = (e) => {
          const b = e.target.closest('[data-course]');
          if (!b) return;
          st.exportCourseId = b.dataset.course;
          render();
        };
      }
      const fmt = el.querySelector('#imp-format');
      if (fmt) {
        fmt.onclick = (e) => {
          const b = e.target.closest('[data-fmt]');
          if (!b) return;
          st.exportFormat = b.dataset.fmt;
          render();
        };
      }
      const save = el.querySelector('#imp-save');
      if (save) {
        save.onclick = async () => {
          const payload =
            st.exportKind === 'course'
              ? C.exportCourse(st.exportCourseId)
              : C.exportDeck(st.exportDeckId, st.exportFormat);
          if (!payload) {
            window.UI.toast(t('imp.nothingToExport'));
            return;
          }
          if (window.luma && window.luma.file) {
            const res = await window.luma.file.saveText(payload);
            if (res && res.ok) window.UI.toast(t('imp.saved', { path: res.path }));
            else if (res && res.canceled) window.UI.toast(t('imp.canceled'));
            else window.UI.toast(t('imp.saveFailed'));
            return;
          }
          const a = document.createElement('a');
          a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(payload.content);
          a.download = payload.filename;
          a.click();
        };
      }
      return;
    }

    const file = el.querySelector('#imp-file');
    if (file) {
      file.onchange = () => {
        const f = file.files && file.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => parseText(String(reader.result || ''), f.name);
        reader.onerror = () => window.UI.toast(t('imp.readFailed'));
        reader.readAsText(f, 'utf-8');
      };
    }

    el.querySelectorAll('[data-sample]').forEach((b) => {
      b.onclick = () => {
        parseText(
          b.dataset.sample === 'csv' ? SAMPLE_CSV : SAMPLE_MD,
          b.dataset.sample === 'csv' ? 'sample.csv' : 'sample.md',
        );
      };
    });

    const parseBtn = el.querySelector('#imp-parse');
    if (parseBtn) {
      parseBtn.onclick = () => {
        const text = el.querySelector('#imp-text').value.trim();
        if (!text) {
          window.UI.toast(t('imp.pasteHint'));
          return;
        }
        parseText(text, 'pasted.md');
      };
    }

    const mode = el.querySelector('#imp-mode');
    if (mode) {
      mode.onclick = (e) => {
        const b = e.target.closest('[data-mode]');
        if (!b) return;
        st.mode = b.dataset.mode;
        render();
      };
    }

    const deckChips = el.querySelector('#imp-deck');
    if (deckChips) {
      deckChips.onclick = (e) => {
        const b = e.target.closest('[data-deck]');
        if (!b) return;
        st.deckId = b.dataset.deck;
        render();
      };
    }

    const commit = el.querySelector('#imp-commit');
    if (commit) {
      commit.onclick = () => {
        const titleInput = el.querySelector('#imp-deck-title');
        const deckTitle = titleInput ? titleInput.value.trim() : st.deckTitle;
        st.report = C.commit(st.parsed, {
          mode: st.mode,
          deckId: st.deckId,
          deckTitle: deckTitle || st.preview.title,
        });
        st.parsed = null;
        st.preview = null;
        window.UI.toast(t('imp.done'));
        render();
      };
    }
  }

  window.Luma.define({
    id: 'import',
    group: 'learn',
    surface: 'hidden',
    icon: 'download',
    order: 100,
    status: 'live',
    phase: 3,
    capabilities: ['import'],
    mount(el) {
      st.parsed = null;
      st.preview = null;
      st.report = null;
      st.exportDeckId = st.exportDeckId || (S.data.decks[0] && S.data.decks[0].id);
      st.exportFormat = st.exportFormat || 'csv';
      st.exportKind = st.exportKind || 'deck';
      render();
    },
    unmount() {},
  });
})();
