'use strict';

/**
 * media — podcast / card film, one group at a time.
 *
 * A deck can hold thousands of cards. The old flow took a whole deck, shuffled
 * it and walked the lot, which is both un-finishable and expensive to render
 * (a 3,000-line playlist). Now a deck is split into **groups of 25** and the
 * page is a map of them:
 *
 *   setup   pick a deck, see which groups are done, start the next one
 *   play    one group — 25 cards, a playlist you can actually finish
 *   done    record the group, then offer the next one or the map
 *
 * Progress lives in `Programs.media.groups` (deck -> { [group]: { at, cards } }),
 * so "which groups have I heard" and "how much of the deck is that" survive a
 * restart and are computed from the same place the UI reads.
 *
 * Boundaries: no audio files, no network. The speech engine is cancelled on
 * every unmount so nothing keeps talking after you leave the page.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const SPEEDS = [0.8, 1, 1.2];
  const SLIDE_MS = 2400; // fallback; Studio owns the real value
  const GROUP = 25;

  const st = {
    phase: 'setup', // setup | play | done
    deckId: '',
    group: 0,
    mode: 'podcast', // podcast | slides
    index: 0,
    cards: [],
    playing: false,
    showBack: false,
    timer: null,
    activeSince: 0,
    listenedMs: 0,
    lastMinutes: 0,
  };

  const hasSpeech = () =>
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  function clearTimer() {
    if (st.timer) {
      clearTimeout(st.timer);
      st.timer = null;
    }
  }

  function stopSpeech() {
    if (hasSpeech()) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        /* engine gone */
      }
    }
  }

  /** Flush the listening time accumulated since the last checkpoint. */
  function flushTime() {
    if (!st.activeSince) return;
    st.listenedMs += Date.now() - st.activeSince;
    st.activeSince = st.playing ? Date.now() : 0;
  }

  /**
   * Flush listening time. Anything past 20s counts as a minute (otherwise a
   * short but real session would vanish from the stats); below that it is
   * reported as "less than a minute" instead of being rounded up twice.
   */
  function commitListened() {
    flushTime();
    const ms = st.listenedMs;
    const minutes = ms >= 20000 ? Math.max(1, Math.round(ms / 60000)) : 0;
    if (minutes > 0) window.Programs.media.addListened(minutes);
    st.lastMinutes = minutes;
    st.listenedMs = 0;
    return minutes;
  }

  /* ------------------------------- grouping -------------------------------- */

  function decks() {
    return (window.Store.data && window.Store.data.decks) || [];
  }

  function deckById(id) {
    return decks().find((d) => d.id === id) || null;
  }

  /** The deck in focus: the remembered one if it still exists, else the first. */
  function activeDeck() {
    const found = deckById(st.deckId);
    if (found) return found;
    const first = decks()[0] || null;
    st.deckId = first ? first.id : '';
    return first;
  }

  /** A deck cut into 25-card sittings, in deck order so group numbers are stable. */
  function deckGroups(deck) {
    const cards = (deck && deck.cards) || [];
    const out = [];
    for (let i = 0; i < cards.length; i += GROUP) {
      const to = Math.min(i + GROUP, cards.length);
      out.push({ index: out.length, from: i, to, count: to - i, cards: cards.slice(i, to) });
    }
    return out;
  }

  function deckProgress(deck) {
    const M = window.Programs.media;
    if (!deck) {
      return {
        groups: [],
        total: 0,
        done: 0,
        cards: 0,
        doneCards: 0,
        pct: 0,
        next: 0,
        allDone: false,
      };
    }
    const groups = deckGroups(deck);
    let done = 0;
    let doneCards = 0;
    let next = -1;
    for (const g of groups) {
      if (M.groupDone(deck.id, g.index)) {
        done += 1;
        doneCards += g.count;
      } else if (next < 0) {
        next = g.index;
      }
    }
    const cards = (deck.cards || []).length;
    return {
      groups,
      total: groups.length,
      done,
      cards,
      doneCards,
      pct: cards ? Math.round((doneCards / cards) * 100) : 0,
      next: next < 0 ? 0 : next,
      allDone: groups.length > 0 && done === groups.length,
    };
  }

  /* -------------------------------- setup --------------------------------- */

  function deckRow(deck, active) {
    const p = deckProgress(deck);
    return `
      <button class="media-deck ${active ? 'is-active' : ''}" data-deck="${deck.id}">
        <span class="media-deck__top">
          <span class="media-deck__name">${esc(window.Store.deckTitle(deck))}</span>
          <span class="media-deck__pct">${p.pct}%</span>
        </span>
        <span class="media-deck__bar"><span style="width:${p.pct}%"></span></span>
        <span class="media-deck__meta">${
          p.total ? t('media.deckSummary', { done: p.done, total: p.total, pct: p.pct }) : '—'
        }</span>
      </button>`;
  }

  function groupChip(group, p) {
    const M = window.Programs.media;
    const deck = activeDeck();
    const done = M.groupDone(deck.id, group.index);
    const isNext = !done && group.index === p.next;
    return `
      <button class="media-group ${done ? 'is-done' : ''} ${isNext ? 'is-next' : ''}"
              data-group="${group.index}"
              title="${t('media.groupOf', { n: group.index + 1, total: p.total })} · ${t(
                'media.groupCards',
                { n: group.count },
              )}"
              aria-label="${t('media.groupOf', { n: group.index + 1, total: p.total })}">
        <span class="media-group__n">${done ? icon('check', 15) : group.index + 1}</span>
      </button>`;
  }

  function setupView(el) {
    const M = window.Programs.media;
    const deck = activeDeck();
    const p = deckProgress(deck);
    const hasDeck = Boolean(deck);

    el.innerHTML = `
      <section class="media">
        <header class="media-hero">
          <div class="media-hero__text">
            <div class="eyebrow">${t('media.eyebrow')}</div>
            <h1>${t('media.title')}</h1>
            <p class="media-hero__sub">${t('media.subtitle')}</p>
          </div>
          <div class="media-hero__stat">
            <b>${M.today()}</b>
            <span>${t('media.minutesToday')}</span>
          </div>
        </header>

        <div class="media-body">
          <aside class="media-decks">
            <h2 class="media-side__title">${t('media.pickDeck')}</h2>
            ${
              decks().length
                ? decks()
                    .map((d) => deckRow(d, deck && d.id === deck.id))
                    .join('')
                : `<p class="media-side__empty">${t('media.emptyDeck')}</p>`
            }
          </aside>

          <div class="media-focus">
            ${
              hasDeck
                ? `
              <div class="media-focus__head">
                <div class="media-focus__title">
                  <h2>${esc(window.Store.deckTitle(deck))}</h2>
                  <p>${t('media.deckCards', { done: p.doneCards, all: p.cards })} · ${t(
                    'media.deckSummary',
                    { done: p.done, total: p.total, pct: p.pct },
                  )}</p>
                </div>
                <div class="media-focus__tools">
                  <div class="seg" id="media-mode">
                    <button class="seg__btn ${st.mode === 'podcast' ? 'is-active' : ''}" data-mode="podcast">${icon('mic', 13)} ${t('media.podcast')}</button>
                    <button class="seg__btn ${st.mode === 'slides' ? 'is-active' : ''}" data-mode="slides">${icon('image', 13)} ${t('media.slides')}</button>
                  </div>
                  <div class="chips chips--tight" id="media-speed">
                    ${SPEEDS.map(
                      (s) => `
                      <button class="chip ${Number(window.Prefs.mod('media', 'speed')) === s ? 'is-active' : ''}" data-speed="${s}">${s}×</button>`,
                    ).join('')}
                  </div>
                </div>
              </div>

              <div class="media-progress"><span style="width:${p.pct}%"></span></div>

              <div class="media-map">
                <div class="media-map__head">
                  <span class="media-map__title">${t('media.groupMap')}</span>
                  <span class="media-map__meta">${t('media.groupSize', { n: GROUP })}</span>
                </div>
                <div class="media-groups">
                  ${p.groups.map((g) => groupChip(g, p)).join('')}
                </div>
              </div>

              <div class="media-cta">
                <button class="btn btn--primary media-cta__go" id="media-start">
                  ${icon('play', 16)}
                  <span>${
                    p.allDone
                      ? t('media.replayGroup', { n: 1 })
                      : t(p.done ? 'media.continueGroup' : 'media.startGroup', { n: p.next + 1 })
                  }</span>
                  <small>${t('media.groupCards', {
                    n: p.groups[p.next] ? p.groups[p.next].count : GROUP,
                  })}</small>
                </button>
                <p class="media-cta__note">${t('media.groupNote')}</p>
              </div>

              <p class="media-hint">${st.mode === 'podcast' ? t('media.hintPodcast') : t('media.hintSlides')}</p>
            `
                : `<div class="media-focus__empty">
                     <p>${t('media.emptyDeck')}</p>
                     <button class="btn btn--soft" id="media-import">${t('media.addCards')}</button>
                   </div>`
            }
          </div>
        </div>
      </section>`;

    const mode = el.querySelector('#media-mode');
    if (mode) {
      mode.onclick = (e) => {
        const b = e.target.closest('[data-mode]');
        if (!b) return;
        st.mode = b.dataset.mode;
        render(el);
      };
    }

    const speed = el.querySelector('#media-speed');
    if (speed) {
      speed.onclick = (e) => {
        const b = e.target.closest('[data-speed]');
        if (!b) return;
        window.Prefs.setMod('media', 'speed', Number(b.dataset.speed));
        speed.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
      };
    }

    el.querySelectorAll('[data-deck]').forEach((b) => {
      b.onclick = () => {
        st.deckId = b.dataset.deck;
        window.Programs.media.setLastDeck(st.deckId);
        render(el);
      };
    });

    el.querySelectorAll('[data-group]').forEach((b) => {
      b.onclick = () => startGroup(el, Number(b.dataset.group));
    });

    const start = el.querySelector('#media-start');
    if (start) start.onclick = () => startGroup(el, deckProgress(activeDeck()).next);

    const importBtn = el.querySelector('#media-import');
    if (importBtn) importBtn.onclick = () => window.App.go('import');
  }

  /* --------------------------------- play --------------------------------- */

  function startGroup(el, index) {
    const deck = activeDeck();
    if (!deck) {
      window.UI.toast(t('media.emptyDeck'));
      return;
    }
    const groups = deckGroups(deck);
    const group = groups[index];
    if (!group) {
      window.UI.toast(t('media.empty'));
      return;
    }
    const cards = window.Quiz.shuffle(group.cards.slice());
    Object.assign(st, {
      cards,
      index: 0,
      phase: 'play',
      group: index,
      playing: true,
      showBack: false,
      activeSince: Date.now(),
      listenedMs: 0,
      lastMinutes: 0,
    });
    if (!hasSpeech() && st.mode === 'podcast') {
      window.UI.toast(t('media.unsupported'));
      st.mode = 'slides';
    }
    window.Programs.media.setLastDeck(deck.id);
    render(el);
    step(el);
  }

  function paintPlay(el) {
    const card = st.cards[st.index];
    if (!card) return;
    const front = el.querySelector('#media-front');
    const back = el.querySelector('#media-back');
    if (front) front.textContent = card.front;
    if (back) {
      back.textContent = card.back;
      back.classList.toggle('is-hidden', !st.showBack);
    }
    const count = el.querySelector('#media-count');
    if (count) count.textContent = `${st.index + 1} / ${st.cards.length}`;
    const bar = el.querySelector('#media-bar');
    if (bar) bar.style.width = `${((st.index + 1) / st.cards.length) * 100}%`;
    el.querySelectorAll('.media-line').forEach((n) => {
      n.classList.toggle('is-now', Number(n.dataset.i) === st.index);
      const num = n.querySelector('.media-line__n');
      if (num) num.classList.toggle('is-done', Number(n.dataset.i) < st.index);
    });
    const playBtn = el.querySelector('#media-toggle');
    if (playBtn)
      playBtn.innerHTML = st.playing
        ? `${icon('pause', 15)} ${t('media.pause')}`
        : `${icon('play', 15)} ${t('media.resume')}`;
  }

  function playView(el) {
    const deck = activeDeck();
    const p = deckProgress(deck);
    const deckTitle = deck ? esc(window.Store.deckTitle(deck)) : '';

    el.innerHTML = `
      <section class="media media--play">
        <header class="media-hero media-hero--play">
          <div class="media-hero__text">
            <div class="eyebrow">${st.mode === 'podcast' ? t('media.podcast') : t('media.slides')}</div>
            <h1>${t('media.groupOf', { n: st.group + 1, total: p.total })}</h1>
            <p class="media-hero__sub">${deckTitle} · <span id="media-count">1 / ${st.cards.length}</span></p>
          </div>
          <button class="btn btn--soft" id="media-finish">${t('media.finish')}</button>
        </header>

        <div class="media-stage">
          <div class="media-card ${st.mode === 'slides' ? 'is-slides' : ''}">
            <div class="media-card__tag">${st.mode === 'podcast' ? icon('mic', 13) + ' ' + t('media.nowPlaying') : icon('image', 13) + ' ' + t('media.slides')}</div>
            <div class="media-card__front" id="media-front"></div>
            <div class="media-card__back is-hidden" id="media-back"></div>
          </div>

          <div class="card media-transcript">
            <div class="card__head">
              <span class="card__title">${t('media.transcript')}</span>
              <span class="card__hint">${t('media.speed')} ${Number(window.Prefs.mod('media', 'speed')) || 1}×</span>
            </div>
            <div class="media-lines">
              ${st.cards
                .map(
                  (c, i) => `
                <button class="media-line ${i === st.index ? 'is-now' : ''}" data-i="${i}">
                  <span class="media-line__n">${i + 1}</span>
                  <span class="media-line__front">${esc(c.front)}</span>
                  <span class="media-line__back">${esc(c.back)}</span>
                </button>`,
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="media-bar"><div class="media-bar__fill" id="media-bar" style="width:0%"></div></div>

        <div class="media-controls">
          <button class="icon-btn" id="media-prev" title="${t('media.prev')}">${icon('chevronLeft', 18)}</button>
          <button class="btn btn--primary media-toggle" id="media-toggle">${icon('pause', 15)} ${t('media.pause')}</button>
          <button class="icon-btn" id="media-next" title="${t('media.next')}">${icon('chevronRight', 18)}</button>
        </div>
        <p class="card__hint" style="text-align:center">${st.mode === 'podcast' ? t('media.keysPodcast') : t('media.keysSlides')}</p>
      </section>`;

    el.querySelector('#media-finish').onclick = () => end(el);
    el.querySelector('#media-prev').onclick = () => go(el, st.index - 1);
    el.querySelector('#media-next').onclick = () => go(el, st.index + 1);
    el.querySelector('#media-toggle').onclick = () => toggle(el);
    el.querySelectorAll('.media-line').forEach((b) => {
      b.onclick = () => go(el, Number(b.dataset.i));
    });

    paintPlay(el);
  }

  /* ------------------------------- playback ------------------------------- */

  function step(el) {
    clearTimer();
    stopSpeech();
    st.showBack = false;
    paintPlay(el);
    if (!st.playing) return;

    const card = st.cards[st.index];
    if (!card) {
      end(el);
      return;
    }

    if (st.mode === 'podcast' && hasSpeech()) {
      const rate = Number(window.Prefs.mod('media', 'speed')) || 1;
      const u1 = new SpeechSynthesisUtterance(card.front);
      u1.lang = 'en-US';
      u1.rate = rate;
      u1.onend = () => {
        if (!st.playing) return;
        st.showBack = true;
        paintPlay(el);
        const u2 = new SpeechSynthesisUtterance(card.back);
        u2.lang = /[\u3400-\u9fff]/.test(card.back) ? 'zh-CN' : 'en-US';
        u2.rate = rate;
        u2.onend = () => {
          if (!st.playing) return;
          st.timer = setTimeout(() => go(el, st.index + 1), 700);
        };
        try {
          window.speechSynthesis.speak(u2);
        } catch (e) {
          st.timer = setTimeout(() => go(el, st.index + 1), 1200);
        }
      };
      try {
        window.speechSynthesis.speak(u1);
      } catch (e) {
        st.timer = setTimeout(() => go(el, st.index + 1), 1500);
      }
      return;
    }

    // slides: front → back → next
    const slideMs = Number(window.Prefs.mod('media', 'slideMs')) || SLIDE_MS;
    st.timer = setTimeout(() => {
      if (!st.playing) return;
      st.showBack = true;
      paintPlay(el);
      st.timer = setTimeout(() => go(el, st.index + 1), slideMs * 0.9);
    }, slideMs * 0.6);
  }

  function go(el, index) {
    if (index < 0) index = 0;
    if (index >= st.cards.length) {
      end(el);
      return;
    }
    st.index = index;
    step(el);
  }

  function toggle(el) {
    st.playing = !st.playing;
    if (!st.playing) {
      clearTimer();
      stopSpeech();
      flushTime();
      paintPlay(el);
      return;
    }
    st.activeSince = Date.now();
    step(el);
  }

  function end(el) {
    clearTimer();
    stopSpeech();
    st.playing = false;
    commitListened();
    const deck = activeDeck();
    if (deck) window.Programs.media.markGroup(deck.id, st.group, st.cards.length);
    st.phase = 'done';
    doneView(el);
  }

  function doneView(el) {
    const minutes = st.lastMinutes || 0;
    const deck = activeDeck();
    const p = deckProgress(deck);
    const next = p.allDone ? -1 : p.next;
    el.innerHTML = `
      <section class="media media--done">
        <div class="media-done__card">
          <div class="media-done__seal">${icon('check', 26)}</div>
          <h1>${t('media.groupDone', { n: st.group + 1 })}</h1>
          <p class="media-done__sub">${
            minutes
              ? t('media.groupDoneSub', { n: st.cards.length, m: minutes })
              : t('media.doneSubShort', { n: st.cards.length })
          }</p>

          <div class="media-done__deck">
            <div class="media-done__deck-head">
              <span>${deck ? esc(window.Store.deckTitle(deck)) : ''}</span>
              <b>${t('media.deckSummary', { done: p.done, total: p.total, pct: p.pct })}</b>
            </div>
            <div class="media-progress"><span style="width:${p.pct}%"></span></div>
          </div>

          <div class="media-done__actions">
            ${
              next >= 0
                ? `<button class="btn btn--primary" id="media-next-group">${icon('play', 15)} ${t(
                    'media.nextGroup',
                  )} · ${next + 1}</button>`
                : `<span class="media-done__all">${t('media.allGroupsDone')}</span>`
            }
            <button class="btn btn--soft" id="media-map">${t('media.backToMap')}</button>
            <button class="btn btn--ghost" id="media-study">${t('media.goStudy')}</button>
          </div>
          <p class="media-done__hint">${t('media.doneHint')}</p>
        </div>
      </section>`;

    const nextBtn = el.querySelector('#media-next-group');
    if (nextBtn) nextBtn.onclick = () => startGroup(el, next);
    el.querySelector('#media-map').onclick = () => {
      st.phase = 'setup';
      render(el);
    };
    el.querySelector('#media-study').onclick = () => window.App.go('study');
  }

  /* --------------------------------- entry -------------------------------- */

  function keyHandler(e) {
    if (st.phase !== 'play') return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.code === 'Space') {
      e.preventDefault();
      const btn = document.getElementById('media-toggle');
      if (btn) btn.click();
      return;
    }
    if (e.key === 'ArrowRight') {
      const btn = document.getElementById('media-next');
      if (btn) btn.click();
    }
    if (e.key === 'ArrowLeft') {
      const btn = document.getElementById('media-prev');
      if (btn) btn.click();
    }
  }

  function render(el) {
    if (st.phase === 'play') playView(el);
    else if (st.phase === 'done') doneView(el);
    else setupView(el);
  }

  window.Luma.define({
    id: 'media',
    group: 'learn',
    surface: 'hidden',
    icon: 'music',
    order: 90,
    status: 'live',
    phase: 2,
    capabilities: ['media'],
    mount(el) {
      st.phase = 'setup';
      st.playing = false;
      const preferred = window.Prefs.mod('media', 'mode');
      if (preferred === 'podcast' || preferred === 'slides') st.mode = preferred;
      // Resume on the deck last listened to, if it is still there.
      const last = window.Programs.media.state.lastDeck;
      st.deckId = deckById(last) ? last : (decks()[0] || {}).id || '';
      render(el);
      document.addEventListener('keydown', keyHandler);
    },
    unmount() {
      clearTimer();
      stopSpeech();
      if (st.playing) {
        st.playing = false;
        commitListened();
      }
      document.removeEventListener('keydown', keyHandler);
      st.phase = 'setup';
    },
  });
})();
