'use strict';

/** Study — decks, card management and spaced review. */
(function () {
  const escapeHtml = window.Luma.esc;
  const t = window.t;
  const icon = window.UI.icon;

  const COLORS = ['sage', 'sand', 'sky'];

  function deckMark(deck) {
    const tone = deck.color && deck.color !== 'sage' ? ` deck__mark--${deck.color}` : '';
    return `<span class="deck__mark${tone}">${icon('book', 19)}</span>`;
  }

  function nextLabel(card, grade) {
    if (grade === 'again') return '10m';
    if (grade === 'good') {
      const d =
        card.interval > 0 ? Math.min(180, Math.round(card.interval * (card.ease || 2.5))) : 1;
      return d >= 1 ? `${d}d` : '<1d';
    }
    const d =
      card.interval > 0 ? Math.min(365, Math.round(card.interval * ((card.ease || 2.5) + 0.8))) : 3;
    return `${d}d`;
  }

  /* ------------------------------ deck modal ----------------------------- */

  /** How many card rows the manage dialog prints at once. */
  const CARD_PAGE = 60;

  function openDeckModal(deck) {
    const S = window.Store;
    // A built-in deck can hold 3000 cards. Printing every row would freeze
    // the dialog, so the list is filtered and paged; the search box is the
    // fast path to one word.
    const ui = { query: '', limit: CARD_PAGE };

    const matches = () => {
      const q = ui.query.trim().toLowerCase();
      if (!q) return deck.cards;
      return deck.cards.filter(
        (c) => c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q),
      );
    };

    const listHtml = () => {
      const rows = matches();
      if (!rows.length) {
        return `<div class="empty-state" style="padding:20px"><p>${
          ui.query ? t('study.noMatch', { q: escapeHtml(ui.query) }) : t('common.empty')
        }</p></div>`;
      }
      return rows
        .slice(0, ui.limit)
        .map(
          (c) => `
          <div class="mini-row">
            <span class="mini-row__title" style="flex:1.1">${escapeHtml(c.front)}</span>
            <span class="mini-row__meta" style="flex:1;text-align:right">${escapeHtml(c.back)}</span>
            <button class="icon-btn" data-del-card="${c.id}" style="width:26px;height:26px">${icon('close', 13)}</button>
          </div>`,
        )
        .join('');
    };

    const body = () => {
      const total = matches().length;
      return `
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <input class="input" id="new-front" placeholder="${t('study.frontPlaceholder')}" maxlength="80" />
        <input class="input" id="new-back" placeholder="${t('study.backPlaceholder')}" maxlength="120" />
        <button class="btn btn--primary btn--sm" id="add-card" style="height:38px">${icon('plus', 14)}</button>
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
        <input class="input" id="card-search" type="search" autocomplete="off"
          placeholder="${t('study.searchCards')}" value="${escapeHtml(ui.query)}" />
        <span id="card-count" style="margin-left:auto;font-size:11.5px;color:var(--ink-3);font-variant-numeric:tabular-nums;white-space:nowrap">
          ${t('study.showing', { shown: Math.min(ui.limit, total), total })}
        </span>
      </div>
      <div class="mini-list" id="card-list" style="max-height:300px;overflow:auto">
        ${listHtml()}
      </div>
      <button class="btn btn--soft btn--sm" id="more-cards" style="margin-top:8px"
        ${total > ui.limit ? '' : 'hidden'}>${t('study.loadMore')}</button>
    `;
    };

    window.UI.modal({
      title: S.deckTitle(deck),
      wide: true,
      body: body(),
      actions: [
        { id: 'close', label: t('common.close'), variant: 'ghost' },
        {
          id: 'review',
          label: t('study.review'),
          variant: 'primary',
          onClick: () => window.App.go('study', { mode: 'review', deckId: deck.id }),
        },
      ],
    });

    const root = document.getElementById('modal-root');

    /** Repaint only the rows and the counter: the search field keeps focus. */
    const paint = () => {
      const rows = matches();
      const list = root.querySelector('#card-list');
      if (!list) return;
      list.innerHTML = listHtml();
      const count = root.querySelector('#card-count');
      if (count) {
        count.textContent = t('study.showing', {
          shown: Math.min(ui.limit, rows.length),
          total: rows.length,
        });
      }
      const more = root.querySelector('#more-cards');
      if (more) more.hidden = rows.length <= ui.limit;
    };

    const add = () => {
      const f = root.querySelector('#new-front');
      const b = root.querySelector('#new-back');
      if (!f.value.trim() || !b.value.trim()) {
        (f.value.trim() ? b : f).focus();
        return;
      }
      deck.cards.unshift({
        id: S.uid(),
        front: f.value.trim(),
        back: b.value.trim(),
        ease: 2.5,
        interval: 0,
        dueAt: Date.now(),
        reps: 0,
        lapses: 0,
        lastReview: null,
      });
      S.save();
      window.UI.toast(t('toast.cardAdded'));
      f.value = '';
      b.value = '';
      // A new card belongs at the top of the list, not behind the filter.
      ui.query = '';
      ui.limit = CARD_PAGE;
      const search = root.querySelector('#card-search');
      if (search) search.value = '';
      paint();
      f.focus();
      window.App.refreshChrome();
    };

    const wire = () => {
      root.querySelector('#add-card').addEventListener('click', add);
      root.querySelectorAll('#new-front, #new-back').forEach((inp) => {
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') add();
        });
      });

      const search = root.querySelector('#card-search');
      search.addEventListener('input', () => {
        ui.query = search.value;
        ui.limit = CARD_PAGE;
        paint();
      });

      root.querySelector('#more-cards').addEventListener('click', () => {
        ui.limit += CARD_PAGE * 2;
        paint();
      });

      root.querySelector('#card-list').addEventListener('click', (e) => {
        const button = e.target.closest('[data-del-card]');
        if (!button) return;
        const i = deck.cards.findIndex((c) => c.id === button.dataset.delCard);
        if (i >= 0) deck.cards.splice(i, 1);
        S.save();
        paint();
      });
    };
    wire();
  }

  function newDeckModal() {
    const S = window.Store;
    window.UI.modal({
      title: t('study.newDeck'),
      body: `<div class="field"><label>${t('study.deckName')}</label>
        <input class="input" id="deck-name" placeholder="${t('study.deckNamePlaceholder')}" maxlength="40" /></div>`,
      actions: [
        { id: 'cancel', label: t('common.cancel'), variant: 'ghost' },
        {
          id: 'create',
          label: t('common.add'),
          variant: 'primary',
          onClick: (close) => {
            const name = document.getElementById('deck-name').value.trim();
            if (!name) return true;
            const deck = {
              id: S.uid(),
              title: name,
              color: COLORS[S.data.decks.length % COLORS.length],
              createdAt: Date.now(),
              cards: [],
            };
            S.data.decks.unshift(deck);
            S.save();
            close();
            window.UI.toast(t('toast.deckCreated'));
            window.App.go('study', { mode: 'review', deckId: deck.id, manage: true });
          },
        },
      ],
    });
    setTimeout(() => {
      const i = document.getElementById('deck-name');
      if (i) i.focus();
    }, 30);
  }

  /* -------------------------------- views -------------------------------- */

  const view = {
    render(el, params) {
      const S = window.Store;
      const p = params || {};

      if (p.mode === 'review') return renderReview(el, p);
      view.destroy();

      const decks = S.data.decks;
      el.innerHTML = `
        <div class="page-head">
          <div>
            <h1>${t('study.title')}</h1>
            <div class="sub">${t('study.subtitle')}</div>
          </div>
          <button class="btn btn--primary" data-act="new-deck">${icon('plus', 16)} ${t('study.newDeck')}</button>
        </div>
        ${
          decks.length
            ? `<div class="deck-grid">
          ${decks
            .map((d) => {
              const due = S.dueCards(d).length;
              return `
            <div class="deck" data-deck="${d.id}">
              <div class="deck__top">
                ${deckMark(d)}
                <div style="flex:1;min-width:0">
                  <div class="deck__title">${escapeHtml(S.deckTitle(d))}</div>
                  <div class="deck__meta">${t('study.cardCount', { n: d.cards.length })}</div>
                </div>
                <button class="icon-btn" data-del-deck="${d.id}" title="${t('common.delete')}">${icon('trash', 16)}</button>
              </div>
              <div class="deck__row">
                <span class="deck__due ${due ? '' : 'is-zero'}">${t('study.due', { n: due })}</span>
                <button class="btn btn--sm btn--soft" data-manage="${d.id}" style="margin-left:auto">${t('study.addCard')}</button>
                <button class="btn btn--sm btn--primary" data-review="${escapeHtml(d.id)}" ${due ? '' : 'data-all-cards'} ${d.cards.length ? '' : 'disabled'}>${due ? t('study.review') : t('study.studyAll')}</button>
              </div>
            </div>`;
            })
            .join('')}
        </div>`
            : `
        <div class="card"><div class="empty-state">
          <strong>${t('study.empty')}</strong>
          <button class="btn btn--primary" data-act="new-deck" style="margin-top:8px">${icon('plus', 16)} ${t('study.newDeck')}</button>
        </div></div>`
        }
      `;

      el.querySelectorAll('[data-act="new-deck"]').forEach((b) =>
        b.addEventListener('click', newDeckModal),
      );
      el.querySelectorAll('[data-review]').forEach((b) => {
        b.addEventListener('click', () =>
          window.App.go('study', {
            mode: 'review',
            deckId: b.dataset.review,
            allCards: b.hasAttribute('data-all-cards'),
          }),
        );
      });
      el.querySelectorAll('[data-manage]').forEach((b) => {
        b.addEventListener('click', () => openDeckModal(S.deck(b.dataset.manage)));
      });
      el.querySelectorAll('[data-del-deck]').forEach((b) => {
        b.addEventListener('click', async (e) => {
          e.stopPropagation();
          const deck = S.deck(b.dataset.delDeck);
          const ok = await window.UI.confirm(
            t('study.deleteDeck'),
            t('study.deleteDeckBody', { name: S.deckTitle(deck) }),
            t('common.delete'),
          );
          if (!ok) return;
          const i = S.data.decks.findIndex((d) => d.id === deck.id);
          if (i >= 0) S.data.decks.splice(i, 1);
          S.save();
          window.App.render();
        });
      });
    },

    destroy() {
      flushReview();
      reviewState = null;
      document.removeEventListener('keydown', reviewKeys);
    },
  };

  /* ------------------------------- review -------------------------------- */

  let reviewState = null;

  function renderReview(el, params) {
    const S = window.Store;
    const targeted = Array.isArray(params.dueSelection);
    const deck = S.deck(params.deckId);
    if (!targeted && !deck) {
      window.App.go('study');
      return;
    }

    if (reviewState?.params !== params) {
      view.destroy();
      const at = Date.now();
      let queue;
      if (targeted) {
        // 在所属卡组内取首页快照和当前到期卡的交集，不用别组同 ID 卡或新到期卡补位。
        queue = params.dueSelection.flatMap(({ deckId, cardIds }) => {
          const owner = S.deck(deckId);
          if (!owner) return [];
          const promised = new Set(cardIds);
          return S.dueCards(owner, at).filter((card) => promised.has(card.id));
        });
      } else {
        queue = params.allCards ? deck.cards.slice() : S.dueCards(deck, at);
      }
      reviewState = { params, queue, index: 0, flipped: false, reviewed: 0 };
    }
    const { queue } = reviewState;
    if (!queue.length) {
      el.innerHTML = `<div class="card"><div class="empty-state">
        <strong>${t(!targeted && !deck.cards.length ? 'study.emptyDeck' : 'study.selectionEmpty')}</strong>
        <button class="btn btn--soft" data-act="back" style="margin-top:10px">${t('common.back')}</button>
      </div></div>`;
      el.querySelector('[data-act="back"]').addEventListener('click', () => window.App.go('study'));
      return;
    }

    el.innerHTML = `
      <div class="page-head">
        <div>
          <h1>${escapeHtml(targeted ? t('study.dueReview') : S.deckTitle(deck))}</h1>
          <div class="sub">${t('study.sessionSize', { n: queue.length })}</div>
        </div>
        <button class="btn btn--ghost" data-act="exit">${icon('arrowLeft', 16)} ${t('common.back')}</button>
      </div>
      <div class="review" id="review-body"></div>
    `;

    el.querySelector('[data-act="exit"]').addEventListener('click', () => window.App.go('study'));

    document.addEventListener('keydown', reviewKeys);
    paintReview(el);
  }

  /** Persist the partial count once, whichever way the session ends. */
  function flushReview() {
    if (!reviewState || !reviewState.reviewed) return;
    const n = reviewState.reviewed;
    reviewState.reviewed = 0;
    window.Store.recordReview(n);
  }

  function currentCard() {
    return reviewState?.queue[reviewState.index];
  }

  function paintReview(el) {
    const body = el.querySelector('#review-body');
    if (!body) return;

    if (reviewState.index >= reviewState.queue.length) {
      const { params, index } = reviewState;
      flushReview();
      body.innerHTML = `<div class="card" style="max-width:520px;width:100%;margin:60px auto 0">
        <div class="empty-state">
          <span class="module__ic module__ic--sky" style="width:44px;height:44px;border-radius:14px">${icon('check', 22)}</span>
          <strong style="font-size:16px">${t('study.sessionDone')}</strong>
          <p>${t('study.sessionDoneBody', { n: index })}</p>
          <div style="display:flex;gap:8px;margin-top:12px">
            <button class="btn btn--soft" data-act="back">${t('common.back')}</button>
            ${params.dueSelection ? '' : `<button class="btn btn--primary" data-act="again">${t('study.studyAll')}</button>`}
          </div>
        </div>
      </div>`;
      body
        .querySelector('[data-act="back"]')
        .addEventListener('click', () => window.App.go('study'));
      body
        .querySelector('[data-act="again"]')
        ?.addEventListener('click', () =>
          window.App.go('study', { mode: 'review', deckId: params.deckId, allCards: true }),
        );
      return;
    }

    const card = currentCard();
    const pct = Math.round((reviewState.index / reviewState.queue.length) * 100);

    body.innerHTML = `
      <div class="review__bar">
        <div class="review__track"><div class="review__fill" style="width:${pct}%"></div></div>
        <span class="review__count">${reviewState.index + 1} / ${reviewState.queue.length}</span>
      </div>
      <div class="flashcard" id="flashcard">
        <span class="flashcard__tag">${reviewState.flipped ? t('study.back') : t('study.front')}</span>
        <div class="flashcard__word ${reviewState.flipped ? 'flashcard__word--answer' : ''}">
          ${escapeHtml(reviewState.flipped ? card.back : card.front)}
        </div>
        ${
          card.phonetic
            ? `<div class="flashcard__phonetic" style="margin-top:-6px;font-size:14px;color:var(--ink-3);letter-spacing:0.02em">/${escapeHtml(card.phonetic)}/</div>`
            : ''
        }
        <div class="flashcard__hint">${reviewState.flipped ? t('study.again') + ' · ' + t('study.good') + ' · ' + t('study.easy') : t('study.flip')}</div>
      </div>
      <div class="grades" ${reviewState.flipped ? '' : 'hidden'}>
        <button class="grade" data-grade="again">${t('study.again')}<span>${nextLabel(card, 'again')}</span></button>
        <button class="grade" data-grade="good">${t('study.good')}<span>${nextLabel(card, 'good')}</span></button>
        <button class="grade" data-grade="easy">${t('study.easy')}<span>${nextLabel(card, 'easy')}</span></button>
      </div>
    `;

    const fc = body.querySelector('#flashcard');
    fc.addEventListener('click', () => {
      reviewState.flipped = true;
      paintReview(el);
    });
    body.querySelectorAll('[data-grade]').forEach((b) => {
      b.addEventListener('click', () => grade(b.dataset.grade, el));
    });
  }

  function grade(g, el) {
    if (!reviewState || !reviewState.flipped) return;
    const card = currentCard();
    if (!card) return;
    window.Store.schedule(card, g);
    window.Store.save();
    reviewState.reviewed += 1;
    reviewState.index += 1;
    reviewState.flipped = false;
    paintReview(el);
  }

  function reviewKeys(e) {
    if (!reviewState) return;
    const root = document.getElementById('view');
    if (!root || !root.querySelector('.flashcard')) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      reviewState.flipped = true;
      paintReview(root);
    } else if (['1', '2', '3'].includes(e.key)) {
      grade({ 1: 'again', 2: 'good', 3: 'easy' }[e.key], root);
    } else if (e.key === 'Escape') {
      window.App.go('study');
    }
  }

  /* ------------------------------ manifest ------------------------------- */
  window.Luma.define({
    id: 'study',
    group: 'learn',
    surface: 'nav',
    icon: 'book',
    order: 10,
    status: 'live',
    phase: 1,
    homeCard: true,
    capabilities: ['study'],
    badge: () => window.Store.dueTotal(),
    mount(el, ctx) {
      view.render(el, ctx.params);
    },
    unmount() {
      if (view.destroy) view.destroy();
    },
  });
})();
