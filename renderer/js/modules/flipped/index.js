'use strict';

/**
 * flipped — flipped classroom.
 *
 * The order is the whole point: meet the material first, bring questions to
 * "class", and let the class session feed the same SRS queue as everything
 * else. One pack walks four steps: preview → questions → class → wrap-up.
 *
 * Boundaries: pack state lives in `Programs.flipped`; grading goes through
 * `SRS` + `Store.recordReview`, so post-class mistakes flow back into reviews
 * automatically instead of needing a special path.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  // pack size is a Studio preference; keep the fallback for a missing value
  const PACK_SIZE = 5;
  const st = { deckId: 'all', idx: 0, flipped: false, grading: false };

  function pack() {
    return window.Programs.flipped.todayPack();
  }

  function cardsOf(p) {
    if (!p) return [];
    const all = window.Quiz.poolFrom(window.Store.data.decks);
    const byId = new Map(all.map((c) => [c.id, c]));
    return p.cardIds.map((id) => byId.get(id)).filter(Boolean);
  }

  function deckName(deckId) {
    if (deckId === 'all') return t('flip.allDecks');
    const d = window.Store.deck(deckId);
    return d ? window.Store.deckTitle(d) : '';
  }

  /* ------------------------------- step rail ------------------------------- */

  function rail(p) {
    const steps = ['preview', 'questions', 'class', 'done'];
    const at = steps.indexOf(p ? p.step : 'preview');
    return `
      <div class="flip-rail">
        ${steps
          .map(
            (s, i) => `
          <span class="flip-rail__step ${i < at ? 'is-past' : i === at ? 'is-now' : ''}">
            <i>${i < at ? icon('check', 11) : i + 1}</i>${t('flip.step_' + s)}
          </span>`,
          )
          .join('')}
      </div>`;
  }

  /* -------------------------------- create -------------------------------- */

  function createView(el) {
    const S = window.Store;
    const packs = window.Programs.flipped
      .list()
      .filter((p) => p.step === 'done')
      .slice(0, 4);

    el.innerHTML = `
      <section class="flip">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('flip.eyebrow')}</div>
            <h1>${t('flip.title')}</h1>
            <div class="sub">${t('flip.subtitle')}</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('flip.newPack')}</span>
              <span class="card__hint">${t('flip.packSize', { n: Number(window.Prefs.mod('flipped', 'size')) || PACK_SIZE })}</span>
            </div>
            ${rail(null)}

            <div class="setup-row">
              <span class="setup-row__label">${t('flip.deck')}</span>
              <div class="chips" id="flip-deck">
                <button class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('flip.allDecks')}</button>
                ${S.data.decks
                  .map(
                    (d) => `
                  <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">${esc(S.deckTitle(d))}</button>`,
                  )
                  .join('')}
              </div>
            </div>

            <button class="btn btn--primary btn--block" id="flip-create" style="margin-top:6px">
              ${icon('refresh', 16)} ${t('flip.create')}
            </button>
            <p class="card__hint" style="margin-top:10px">${t('flip.createHint')}</p>
          </div>

          <div class="card card--pad-sm">
            <div class="card__head"><span class="card__title">${t('flip.howTitle')}</span></div>
            <ol class="boot-how__list">
              <li>${t('flip.how1')}</li>
              <li>${t('flip.how2')}</li>
              <li>${t('flip.how3')}</li>
            </ol>
            ${
              packs.length
                ? `
              <div class="flip-history">
                <div class="card__hint" style="margin:14px 0 8px">${t('flip.history')}</div>
                ${packs
                  .map(
                    (p) => `
                  <div class="flip-history__row">
                    <span>${esc(deckName(p.deckId))}</span>
                    <span class="card__hint">${p.cardIds.length} ${t('common.cards')} · ${p.questions.length} ${t('flip.questionsShort')}</span>
                  </div>`,
                  )
                  .join('')}
              </div>`
                : ''
            }
          </div>
        </div>
      </section>`;

    const chips = el.querySelector('#flip-deck');
    chips.onclick = (e) => {
      const b = e.target.closest('[data-deck]');
      if (!b) return;
      st.deckId = b.dataset.deck;
      chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
    };

    el.querySelector('#flip-create').onclick = () => {
      const decks =
        st.deckId === 'all'
          ? window.Store.data.decks
          : window.Store.data.decks.filter((d) => d.id === st.deckId);
      const pool = window.Quiz.poolFrom(decks);
      if (pool.length < 3) {
        window.UI.toast(t('flip.notEnough'));
        return;
      }
      // weakest first: the preview should surface what is not yet solid
      const size = Number(window.Prefs.mod('flipped', 'size')) || PACK_SIZE;
      const picked = window.Quiz.shuffle(pool.slice()).slice(0, size);
      window.Programs.flipped.create(
        st.deckId,
        picked.map((c) => c.id),
      );
      st.idx = 0;
      st.flipped = false;
      render(el);
    };
  }

  /* -------------------------------- preview -------------------------------- */

  function previewView(el, p) {
    const cards = cardsOf(p);
    const card = cards[st.idx];
    if (!card) {
      window.Programs.flipped.update(p.id, { step: 'questions' });
      render(el);
      return;
    }

    el.innerHTML = `
      <section class="flip">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('flip.eyebrow')}</div>
            <h1>${t('flip.previewTitle')}</h1>
            <div class="sub">${esc(deckName(p.deckId))} · ${t('flip.previewProgress', { n: st.idx + 1, total: cards.length })}</div>
          </div>
          <div class="chip" style="height:34px">${icon('book', 15)} ${t('flip.noGrade')}</div>
        </div>

        ${rail(p)}

        <div class="flip-card" id="flip-card">
          <div class="flip-card__tag">${t('flip.meet')}</div>
          <div class="flip-card__front">${esc(card.front)}</div>
          <div class="flip-card__back ${st.flipped ? '' : 'is-hidden'}">${esc(card.back)}</div>
          ${st.flipped ? '' : `<button class="linkbtn" id="flip-reveal">${t('flip.reveal')}</button>`}
        </div>

        <div class="flip-actions">
          <button class="btn btn--soft" id="flip-known">${icon('check', 15)} ${t('flip.knowIt')}</button>
          <button class="btn btn--primary" id="flip-confused">${icon('bulb', 15)} ${t('flip.confused')}</button>
        </div>
        <p class="card__hint" style="text-align:center;margin-top:10px">${t('flip.previewHint')}</p>
      </section>`;

    const reveal = () => {
      st.flipped = true;
      previewView(el, p);
    };
    const rev = el.querySelector('#flip-reveal');
    if (rev) rev.onclick = reveal;
    el.querySelector('#flip-card').onclick = (e) => {
      if (e.target.closest('button')) return;
      if (!st.flipped) reveal();
    };

    const next = (verdict) => {
      window.Programs.flipped.markCard(p.id, card.id, verdict);
      st.idx += 1;
      st.flipped = false;
      if (st.idx >= cards.length) {
        window.Programs.flipped.update(p.id, { step: 'questions' });
      }
      render(el);
    };
    el.querySelector('#flip-known').onclick = () => next('known');
    el.querySelector('#flip-confused').onclick = () => next('confused');
  }

  /* ------------------------------- questions ------------------------------- */

  function questionsView(el, p) {
    const cards = cardsOf(p);
    const confused = cards.filter((c) => p.confused.includes(c.id));

    el.innerHTML = `
      <section class="flip">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('flip.eyebrow')}</div>
            <h1>${t('flip.questionsTitle')}</h1>
            <div class="sub">${t('flip.questionsSub')}</div>
          </div>
          <div class="chip" style="height:34px">${icon('bulb', 15)} ${p.questions.length}/5</div>
        </div>

        ${rail(p)}

        <div class="grid-2">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('flip.yourQuestions')}</span>
              <span class="card__hint">${t('flip.questionsHint')}</span>
            </div>

            <div class="flip-ask">
              <input class="input" id="flip-q" maxlength="120" placeholder="${t('flip.questionPlaceholder')}" />
              <button class="btn btn--primary" id="flip-add">${t('common.add')}</button>
            </div>

            ${
              p.questions.length
                ? `
              <ul class="flip-qlist">
                ${p.questions
                  .map(
                    (q, i) => `
                  <li>
                    <span>${esc(q)}</span>
                    <button class="icon-btn" data-drop="${i}">${icon('close', 13)}</button>
                  </li>`,
                  )
                  .join('')}
              </ul>`
                : `<div class="empty-state" style="padding:20px 8px"><p>${t('flip.noQuestions')}</p></div>`
            }

            ${
              confused.length
                ? `
              <div class="flip-suggest">
                <div class="card__hint" style="margin-bottom:8px">${t('flip.suggest')}</div>
                ${confused
                  .map(
                    (c) => `
                  <button class="chip" data-suggest="${c.id}">${icon('plus', 12)} ${esc(c.front)}</button>`,
                  )
                  .join('')}
              </div>`
                : ''
            }

            <button class="btn btn--primary btn--block" id="flip-class" style="margin-top:18px">
              ${icon('graduation', 16)} ${t('flip.startClass')}
            </button>
          </div>

          <div class="card card--pad-sm">
            <div class="card__head"><span class="card__title">${t('flip.markedConfused')}</span></div>
            ${
              confused.length
                ? confused
                    .map(
                      (c) => `
              <div class="flip-confused-row">
                <span class="flip-confused-row__front">${esc(c.front)}</span>
                <span class="card__hint">${esc(c.back)}</span>
              </div>`,
                    )
                    .join('')
                : `<p class="card__hint">${t('flip.noneConfused')}</p>`
            }
          </div>
        </div>
      </section>`;

    const input = el.querySelector('#flip-q');
    const addQ = (text) => {
      const v = (text || input.value || '').trim();
      if (!v) return;
      window.Programs.flipped.addQuestion(p.id, v);
      render(el);
    };
    el.querySelector('#flip-add').onclick = () => addQ();
    input.onkeydown = (e) => {
      if (e.key === 'Enter') addQ();
    };

    el.querySelectorAll('[data-drop]').forEach((b) => {
      b.onclick = () => {
        window.Programs.flipped.removeQuestion(p.id, Number(b.dataset.drop));
        render(el);
      };
    });
    el.querySelectorAll('[data-suggest]').forEach((b) => {
      b.onclick = () => {
        const card = cards.find((c) => c.id === b.dataset.suggest);
        if (card) addQ(t('flip.suggestText', { w: card.front }));
      };
    });

    el.querySelector('#flip-class').onclick = () => {
      window.Programs.flipped.update(p.id, { step: 'class' });
      st.idx = 0;
      st.flipped = false;
      render(el);
    };
  }

  /* --------------------------------- class --------------------------------- */

  function classView(el, p) {
    const cards = cardsOf(p);
    const card = cards[st.idx];
    if (!card) {
      window.Programs.flipped.update(p.id, { step: 'done' });
      render(el);
      return;
    }

    el.innerHTML = `
      <section class="flip">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('flip.eyebrow')}</div>
            <h1>${t('flip.classTitle')}</h1>
            <div class="sub">${t('flip.classProgress', { n: st.idx + 1, total: cards.length })}</div>
          </div>
          <div class="chip" style="height:34px">${icon('graduation', 15)} ${t('flip.step_class')}</div>
        </div>

        ${rail(p)}

        <div class="flip-class">
          <div class="flip-card flip-card--class" id="flip-class-card">
            <div class="flip-card__tag">${st.flipped ? t('flip.meaning') : t('flip.tapToReveal')}</div>
            <div class="flip-card__front">${esc(card.front)}</div>
            <div class="flip-card__back ${st.flipped ? '' : 'is-hidden'}">${esc(card.back)}</div>
          </div>

          <div class="card flip-questions-note">
            <div class="card__head"><span class="card__title">${t('flip.yourQuestions')}</span></div>
            ${
              p.questions.length
                ? `<ul class="flip-qlist flip-qlist--read">${p.questions.map((q) => `<li><span>${esc(q)}</span></li>`).join('')}</ul>`
                : `<p class="card__hint">${t('flip.noQuestions')}</p>`
            }
            <p class="card__hint" style="margin-top:10px">${t('flip.classHint')}</p>
          </div>
        </div>

        <div class="flip-grades ${st.flipped ? '' : 'is-hidden'}">
          <button class="btn btn--soft" data-grade="again"><kbd>1</kbd> ${t('flip.again')}</button>
          <button class="btn btn--soft" data-grade="good"><kbd>2</kbd> ${t('flip.good')}</button>
          <button class="btn btn--primary" data-grade="easy"><kbd>3</kbd> ${t('flip.easy')}</button>
        </div>
      </section>`;

    const cardEl = el.querySelector('#flip-class-card');
    cardEl.onclick = () => {
      st.flipped = true;
      classView(el, p);
    };

    el.querySelectorAll('[data-grade]').forEach((b) => {
      b.onclick = () => {
        if (!st.flipped || st.grading) return;
        st.grading = true;
        window.SRS.grade(card, b.dataset.grade);
        window.Store.recordReview(1);
        st.grading = false;
        st.idx += 1;
        st.flipped = false;
        if (st.idx >= cards.length) window.Programs.flipped.update(p.id, { step: 'done' });
        render(el);
      };
    });
  }

  /* ---------------------------------- done -------------------------------- */

  function doneView(el, p) {
    const cardCount = p.cardIds.length;
    el.innerHTML = `
      <section class="flip">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('flip.eyebrow')}</div>
            <h1>${t('flip.doneTitle')}</h1>
            <div class="sub">${esc(deckName(p.deckId))}</div>
          </div>
        </div>

        ${rail(p)}

        <div class="card flip-done">
          <div class="boot-report__seal">${icon('check', 26)}</div>
          <h2>${t('flip.doneSub', { n: cardCount, q: p.questions.length })}</h2>
          <p class="card__hint">${t('flip.doneHint')}</p>
          <div class="boot-report__actions">
            <button class="btn btn--primary" id="flip-again">${t('flip.another')}</button>
            <button class="btn btn--soft" id="flip-study">${icon('book', 15)} ${t('flip.goReview')}</button>
          </div>
        </div>
      </section>`;

    el.querySelector('#flip-again').onclick = () => {
      window.Programs.flipped.update(p.id, { step: 'archived' });
      render(el);
    };
    el.querySelector('#flip-study').onclick = () => window.App.go('study');
  }

  /* --------------------------------- entry -------------------------------- */

  /** Space reveals, 1/2/3 grade — the same muscle memory as Study/Micro. */
  function keyHandler(e) {
    const p = pack();
    if (!p || p.step !== 'class') return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.code === 'Space' && !st.flipped) {
      e.preventDefault();
      st.flipped = true;
      render(document.getElementById('view'));
      return;
    }
    if (!st.flipped) return;
    const map = { 1: 'again', 2: 'good', 3: 'easy' };
    if (!map[e.key]) return;
    const btn = document.querySelector(`[data-grade="${map[e.key]}"]`);
    if (btn) btn.click();
  }

  function render(el) {
    el.onclick = null;
    const p = pack();
    if (!p || p.step === 'archived') {
      createView(el);
      return;
    }
    if (p.step === 'preview') previewView(el, p);
    else if (p.step === 'questions') questionsView(el, p);
    else if (p.step === 'class') classView(el, p);
    else doneView(el, p);
  }

  window.Luma.define({
    id: 'flipped',
    group: 'learn',
    surface: 'hidden',
    icon: 'refresh',
    order: 70,
    status: 'live',
    phase: 2,
    capabilities: ['flipped'],
    mount(el) {
      const p = pack();
      st.idx =
        p && p.step === 'preview' ? Math.min(p.known.length + p.confused.length, PACK_SIZE) : 0;
      st.flipped = false;
      render(el);
      document.addEventListener('keydown', keyHandler);
    },
    unmount() {
      document.removeEventListener('keydown', keyHandler);
    },
  });
})();
