'use strict';

/**
 * contrast — contrast drill for confusable pairs.
 *
 * Recognition drills ask "what does this word mean". This one asks the harder
 * question: two similar meanings, two words — which is which? The UI is a
 * two-column pairing board, not a list of options, and every pair you meet is
 * remembered in a 易混本 so you can revisit exactly the pairs that trip you up.
 *
 * Boundary: pairs are stored in `Curriculum.confusions`; grading goes through
 * SRS so both words land back in the review queue.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;
  const C = window.Curriculum;
  let routeParams = null;

  const st = {
    phase: 'setup', // setup | run | done | empty
    deckId: 'all',
    pair: null, // { a: card, b: card, assigns: {meaningId: front} }
    selected: null, // meaning side the learner clicked
    done: false,
    index: 0,
    total: 6,
    correct: 0,
    pairs: [],
    requestedPairs: null,
  };

  /* -------------------------------- pairing -------------------------------- */

  /** Similarity by shared tokens in the two meanings. */
  function similarity(a, b) {
    const tok = (s) =>
      String(s || '')
        .toLowerCase()
        .split(/[\s,，;；、/·]+/)
        .filter((x) => x.length > 1);
    const A = new Set(tok(a));
    const B = new Set(tok(b));
    if (!A.size || !B.size) return 0;
    let shared = 0;
    A.forEach((x) => {
      if (B.has(x)) shared += 1;
    });
    return shared / Math.min(A.size, B.size);
  }

  function buildPairs(deckId) {
    const decks =
      deckId === 'all'
        ? window.Store.data.decks
        : window.Store.data.decks.filter((d) => d.id === deckId);
    const cards = window.Quiz.poolFrom(decks).filter((c) => c.front && c.back);
    if (cards.length < 2) return [];

    // start from the most confusable pairs, then shuffle the order a little
    const scored = [];
    for (let i = 0; i < cards.length; i++) {
      for (let j = i + 1; j < cards.length; j++) {
        const sim = similarity(cards[i].back, cards[j].back);
        if (sim > 0) scored.push({ a: cards[i], b: cards[j], sim });
      }
    }
    scored.sort((x, y) => y.sim - x.sim);
    const picked = scored.slice(0, 12);
    const rest = window.Quiz.shuffle(cards.slice()).slice(
      0,
      Math.max(0, st.total * 2 - picked.length * 2),
    );
    for (let i = 0; i < rest.length - 1; i += 2)
      picked.push({ a: rest[i], b: rest[i + 1], sim: 0 });

    return window.Quiz.shuffle(picked.slice(0, st.total)).map(({ a, b }) => makePair(a, b));
  }

  function makePair(a, b) {
    return { a, b, assigns: Object.create(null), answer: { [a.id]: a.front, [b.id]: b.front } };
  }

  function resolvePairs(pairs) {
    const { targetCardIndex, formKey } = window.Quiz;
    const cards = targetCardIndex(window.Store.data.decks);
    const seen = new Set();
    const result = [];
    for (const ids of pairs) {
      if (!Array.isArray(ids) || ids.length !== 2) continue;
      const [a, b] = ids.map((id) => cards.get(id));
      if (!a || !b) continue;
      if (formKey(a.front) === formKey(b.front) || formKey(a.back) === formKey(b.back)) continue;
      const key = JSON.stringify([a.id, b.id].sort());
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(makePair(a, b));
    }
    return result;
  }

  function start() {
    st.pairs = st.requestedPairs === null ? buildPairs(st.deckId) : resolvePairs(st.requestedPairs);
    if (!st.pairs.length) {
      if (st.requestedPairs !== null) {
        st.phase = 'empty';
        render();
      } else window.UI.toast(t('con.noPairs'));
      return;
    }
    st.pair = st.pairs[0];
    st.selected = null;
    st.done = false;
    st.index = 0;
    st.correct = 0;
    st.phase = 'run';
    render();
  }

  function chooseWord(word) {
    if (st.done || !st.selected) return;
    if (st.pair.assigns[st.selected]) return; // that side already has a word
    st.pair.assigns[st.selected] = word;
    st.selected = null;
    const both = Object.keys(st.pair.answer).length;
    if (Object.keys(st.pair.assigns).length >= both) {
      st.done = true;
      const ok = Object.keys(st.pair.answer).every((k) => st.pair.assigns[k] === st.pair.answer[k]);
      if (ok) st.correct += 1;
      const cardA = st.pair.a;
      const cardB = st.pair.b;
      window.SRS.grade(cardA, ok ? 'good' : 'again');
      window.SRS.grade(cardB, ok ? 'good' : 'again');
      window.Store.recordReview(2);
      C.confusions.remember({ a: cardA.front, b: cardB.front });
      render();
    } else {
      render();
    }
  }

  function nextPair() {
    st.index += 1;
    if (st.index >= st.pairs.length) {
      st.phase = 'done';
      render();
      return;
    }
    st.pair = st.pairs[st.index];
    st.selected = null;
    st.done = false;
    render();
  }

  /* ---------------------------------- view --------------------------------- */

  function setupView() {
    const S = window.Store;
    const book = C.confusions.list();
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card__head">
            <span class="card__title">${t('con.setupTitle')}</span>
            <span class="card__hint">${t('con.setupHint')}</span>
          </div>
          <div class="setup-row">
            <span class="setup-row__label">${t('con.deck')}</span>
            <div class="chips" id="con-deck">
              <button class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('con.allDecks')}</button>
              ${S.data.decks
                .map(
                  (d) => `
                <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">${esc(S.deckTitle(d))}</button>`,
                )
                .join('')}
            </div>
          </div>
          <div class="setup-row">
            <span class="setup-row__label">${t('con.rounds')}</span>
            <div class="seg" id="con-rounds">
              ${[4, 6, 10]
                .map(
                  (n) => `
                <button class="seg__btn ${st.total === n ? 'is-active' : ''}" data-rounds="${n}">${n}</button>`,
                )
                .join('')}
            </div>
          </div>
          <button class="btn btn--primary btn--block" id="con-start">${icon('layers', 15)} ${t('con.start')}</button>
          <p class="card__hint" style="margin-top:10px">${t('con.hint')}</p>
        </div>

        <div class="card card--pad-sm">
          <div class="card__head">
            <span class="card__title">${t('con.bookTitle')}</span>
            <span class="card__hint">${book.length}</span>
          </div>
          ${
            book.length
              ? book
                  .slice(0, 8)
                  .map(
                    (p) => `
            <div class="con-book__row">
              <span>${esc(p.a)} <i>↔</i> ${esc(p.b)}</span>
              <span class="card__hint">${p.hits}×</span>
              <button class="icon-btn" data-drop="${p.id}">${icon('close', 12)}</button>
            </div>`,
                  )
                  .join('')
              : `<p class="card__hint">${t('con.bookEmpty')}</p>`
          }
        </div>
      </div>`;
  }

  function runView() {
    const p = st.pair;
    const words = window.Quiz.shuffle([p.a.front, p.b.front]);
    const meanings = [p.a, p.b];

    return `
      <div class="con-wrap">
        <div class="con-hud">
          <span class="pill">${t('con.progress', { n: st.index + 1, total: st.pairs.length })}</span>
          <span class="pill is-live">${icon('check', 12)} ${st.correct}</span>
          <button class="linkbtn" id="con-quit">${t('con.quit')}</button>
        </div>

        <div class="card con-board">
          <div class="con-board__hint">${t('con.instruction')}</div>

          <div class="con-board__grid">
            ${meanings
              .map((m) => {
                const assigned = p.assigns[m.id];
                const right = st.done && assigned === m.front;
                const wrong = st.done && assigned && assigned !== m.front;
                return `
                <button class="con-side ${st.selected === m.id ? 'is-selected' : ''} ${assigned ? 'is-used' : ''} ${right ? 'is-right' : ''} ${wrong ? 'is-wrong' : ''}"
                  data-meaning="${esc(m.id)}" ${st.done || assigned ? 'disabled' : ''}>
                  <span class="con-side__label">${t('con.meaning')}</span>
                  <span class="con-side__text">${esc(m.back)}</span>
                  <span class="con-side__slot">${assigned ? esc(assigned) : t('con.emptySlot')}</span>
                </button>`;
              })
              .join('')}
          </div>

          <div class="con-words">
            ${words
              .map(
                (w) => `
              <button class="con-word ${Object.values(p.assigns).includes(w) ? 'is-used' : ''}" data-word="${esc(w)}"
                ${st.done || Object.values(p.assigns).includes(w) ? 'disabled' : ''}>${esc(w)}</button>`,
              )
              .join('')}
          </div>

          ${
            st.done
              ? `
            <div class="con-verdict ${st.correct > 0 && Object.keys(p.assigns).every((k) => p.assigns[k] === p.answer[k]) ? 'is-right' : 'is-wrong'}">
              ${
                Object.keys(p.assigns).every((k) => p.assigns[k] === p.answer[k])
                  ? t('con.pairRight')
                  : t('con.pairWrong')
              }
            </div>
            <div class="con-contrast">
              <div class="con-contrast__row">
                <strong>${esc(p.a.front)}</strong><span>${esc(p.a.back)}</span>
              </div>
              <div class="con-contrast__row">
                <strong>${esc(p.b.front)}</strong><span>${esc(p.b.back)}</span>
              </div>
            </div>
            <button class="btn btn--primary btn--block" id="con-next">${t('con.next')}</button>`
              : ''
          }
        </div>
      </div>`;
  }

  function doneView() {
    const total = st.pairs.length;
    const acc = total ? Math.round((st.correct / total) * 100) : 0;
    return `
      <div class="card con-done">
        <div class="con-done__seal">${icon('layers', 24)}</div>
        <h2>${t('con.doneTitle')}</h2>
        <p class="card__hint">${t('con.doneSub', { acc, n: total })}</p>
        <div class="con-done__actions">
          <button class="btn btn--primary" id="con-again">${icon('refresh', 15)} ${t('con.again')}</button>
          <button class="btn btn--soft" id="con-book">${icon('book', 15)} ${t('con.bookTitle')}</button>
        </div>
      </div>`;
  }

  /* --------------------------------- render -------------------------------- */

  function render() {
    const el = document.getElementById('view');
    el.innerHTML = `
      <section class="con">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('con.eyebrow')}</div>
            <h1>${t('con.title')}</h1>
            <div class="sub">${t('con.subtitle')}</div>
          </div>
        </div>
        ${st.phase === 'empty' ? `<div class="empty-state"><strong>${t('con.noTargetPairs')}</strong><button class="btn btn--soft" id="con-book">${t('con.setupTitle')}</button></div>` : st.phase === 'setup' ? setupView() : st.phase === 'run' ? runView() : doneView()}
      </section>`;
    bind();
  }

  function bind() {
    const el = document.getElementById('view');

    if (st.phase === 'setup') {
      const chips = el.querySelector('#con-deck');
      if (chips) {
        chips.onclick = (e) => {
          const b = e.target.closest('[data-deck]');
          if (!b) return;
          st.deckId = b.dataset.deck;
          chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
        };
      }
      const rounds = el.querySelector('#con-rounds');
      if (rounds) {
        rounds.onclick = (e) => {
          const b = e.target.closest('[data-rounds]');
          if (!b) return;
          st.total = Number(b.dataset.rounds);
          rounds
            .querySelectorAll('.seg__btn')
            .forEach((x) => x.classList.toggle('is-active', x === b));
        };
      }
      const startBtn = el.querySelector('#con-start');
      if (startBtn) startBtn.onclick = start;
      el.querySelectorAll('[data-drop]').forEach((b) => {
        b.onclick = () => {
          C.confusions.remove(b.dataset.drop);
          render();
        };
      });
      return;
    }

    if (st.phase === 'run') {
      el.querySelectorAll('[data-meaning]').forEach((b) => {
        b.onclick = () => {
          if (st.done) return;
          st.selected = b.dataset.meaning;
          render();
        };
      });
      el.querySelectorAll('[data-word]').forEach((b) => {
        b.onclick = () => chooseWord(b.dataset.word);
      });
      const next = el.querySelector('#con-next');
      if (next) next.onclick = nextPair;
      const quit = el.querySelector('#con-quit');
      if (quit)
        quit.onclick = () => {
          st.phase = 'done';
          render();
        };
      return;
    }

    const again = el.querySelector('#con-again');
    if (again) again.onclick = st.requestedPairs === null ? () => window.App.go('contrast') : start;
    const book = el.querySelector('#con-book');
    if (book) book.onclick = () => window.App.go('contrast');
  }

  window.Luma.define({
    id: 'contrast',
    group: 'practice',
    surface: 'hidden',
    icon: 'layers',
    order: 140,
    status: 'live',
    phase: 3,
    capabilities: ['contrast'],
    mount(el, { params }) {
      if (params === routeParams) return render();
      routeParams = params;
      st.requestedPairs = Object.hasOwn(params, 'pairs')
        ? Array.isArray(params.pairs)
          ? params.pairs
          : []
        : null;
      st.phase = 'setup';
      if (st.requestedPairs !== null) start();
      else render();
    },
    unmount() {
      routeParams = null;
    },
  });
})();
