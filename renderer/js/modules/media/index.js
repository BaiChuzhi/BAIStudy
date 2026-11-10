'use strict';

/**
 * media — podcast / video learning.
 *
 * Turns a deck into something you can consume without looking: a spoken
 * playlist (Web Speech, fully offline) or an auto-advancing card film. Both
 * modes walk the same queue; only the presentation differs.
 *
 * Boundaries: no audio files, no network. Progress lives in `Programs.media`;
 * the speech engine is cancelled on every unmount so nothing keeps talking
 * after you leave the page.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const SPEEDS = [0.8, 1, 1.2];
  const SLIDE_MS = 2400; // fallback; Studio owns the real value

  const st = {
    phase: 'setup', // setup | play | done
    deckId: 'all',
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

  function poolFor(deckId) {
    const decks =
      deckId === 'all'
        ? window.Store.data.decks
        : window.Store.data.decks.filter((d) => d.id === deckId);
    return window.Quiz.poolFrom(decks);
  }

  /* -------------------------------- setup --------------------------------- */

  function setupView(el) {
    const S = window.Store;
    const M = window.Programs.media;
    const cards = poolFor(st.deckId).length;

    el.innerHTML = `
      <section class="media">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('media.eyebrow')}</div>
            <h1>${t('media.title')}</h1>
            <div class="sub">${t('media.subtitle')}</div>
          </div>
          <div class="chip" style="height:34px">${icon('music', 15)} ${t('media.listenedToday', { n: M.today() })}</div>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('media.setupTitle')}</span>
              <span class="card__hint">${t('media.cardsInDeck', { n: cards })}</span>
            </div>

            <div class="setup-row">
              <span class="setup-row__label">${t('media.mode')}</span>
              <div class="seg" id="media-mode">
                <button class="seg__btn ${st.mode === 'podcast' ? 'is-active' : ''}" data-mode="podcast">${icon('mic', 13)} ${t('media.podcast')}</button>
                <button class="seg__btn ${st.mode === 'slides' ? 'is-active' : ''}" data-mode="slides">${icon('image', 13)} ${t('media.slides')}</button>
              </div>
            </div>

            <div class="setup-row">
              <span class="setup-row__label">${t('media.deck')}</span>
              <div class="chips" id="media-deck">
                <button class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('media.allDecks')}</button>
                ${S.data.decks
                  .map(
                    (d) => `
                  <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">${esc(S.deckTitle(d))}</button>`,
                  )
                  .join('')}
              </div>
            </div>

            <div class="setup-row">
              <span class="setup-row__label">${t('media.speed')}</span>
              <div class="chips" id="media-speed">
                ${SPEEDS.map(
                  (s) => `
                  <button class="chip ${Number(window.Prefs.mod('media', 'speed')) === s ? 'is-active' : ''}" data-speed="${s}">${s}×</button>`,
                ).join('')}
              </div>
            </div>

            <button class="btn btn--primary btn--block" id="media-start" style="margin-top:8px">
              ${icon('play', 15)} ${t('media.start')}
            </button>
            <p class="card__hint" style="margin-top:10px">${st.mode === 'podcast' ? t('media.hintPodcast') : t('media.hintSlides')}</p>
          </div>

          <div class="card card--pad-sm">
            <div class="card__head"><span class="card__title">${t('media.whyTitle')}</span></div>
            <ol class="boot-how__list">
              <li>${t('media.why1')}</li>
              <li>${t('media.why2')}</li>
              <li>${t('media.why3')}</li>
            </ol>
          </div>
        </div>
      </section>`;

    const mode = el.querySelector('#media-mode');
    mode.onclick = (e) => {
      const b = e.target.closest('[data-mode]');
      if (!b) return;
      st.mode = b.dataset.mode;
      mode.querySelectorAll('.seg__btn').forEach((x) => x.classList.toggle('is-active', x === b));
      render(el);
    };

    const deck = el.querySelector('#media-deck');
    deck.onclick = (e) => {
      const b = e.target.closest('[data-deck]');
      if (!b) return;
      st.deckId = b.dataset.deck;
      deck.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
    };

    const speed = el.querySelector('#media-speed');
    speed.onclick = (e) => {
      const b = e.target.closest('[data-speed]');
      if (!b) return;
      window.Prefs.setMod('media', 'speed', Number(b.dataset.speed));
      speed.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
    };

    el.querySelector('#media-start').onclick = () => {
      const cards = window.Quiz.shuffle(poolFor(st.deckId).slice());
      if (!cards.length) {
        window.UI.toast(t('media.empty'));
        return;
      }
      Object.assign(st, {
        cards,
        index: 0,
        phase: 'play',
        playing: true,
        showBack: false,
        activeSince: Date.now(),
        listenedMs: 0,
      });
      if (!hasSpeech() && st.mode === 'podcast') {
        window.UI.toast(t('media.unsupported'));
        st.mode = 'slides';
      }
      window.Programs.media.setLastDeck(st.deckId);
      render(el);
      step(el);
    };
  }

  /* --------------------------------- play --------------------------------- */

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
    });
    const playBtn = el.querySelector('#media-toggle');
    if (playBtn)
      playBtn.innerHTML = st.playing
        ? `${icon('pause', 15)} ${t('media.pause')}`
        : `${icon('play', 15)} ${t('media.resume')}`;
  }

  function playView(el) {
    const deckTitle =
      st.deckId === 'all'
        ? t('media.allDecks')
        : esc(window.Store.deckTitle(window.Store.deck(st.deckId)) || '');

    el.innerHTML = `
      <section class="media media--play">
        <div class="page-head">
          <div>
            <div class="eyebrow">${st.mode === 'podcast' ? t('media.podcast') : t('media.slides')}</div>
            <h1>${t('media.nowPlaying')}</h1>
            <div class="sub">${deckTitle} · <span id="media-count">1 / ${st.cards.length}</span></div>
          </div>
          <button class="linkbtn" id="media-finish">${t('media.finish')}</button>
        </div>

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
    st.phase = 'done';
    doneView(el);
  }

  function doneView(el) {
    const minutes = st.lastMinutes || 0;
    el.innerHTML = `
      <section class="media">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('media.eyebrow')}</div>
            <h1>${t('media.doneTitle')}</h1>
            <div class="sub">${minutes ? t('media.doneSub', { n: st.cards.length, m: minutes }) : t('media.doneSubShort', { n: st.cards.length })}</div>
          </div>
        </div>
        <div class="card media-done">
          <div class="media-done__seal">${icon('music', 26)}</div>
          <h2>${t('media.doneHead', { m: window.Programs.media.today() })}</h2>
          <p class="card__hint">${t('media.doneHint')}</p>
          <div class="boot-report__actions">
            <button class="btn btn--primary" id="media-again">${icon('refresh', 15)} ${t('media.again')}</button>
            <button class="btn btn--soft" id="media-study">${icon('book', 15)} ${t('media.goStudy')}</button>
          </div>
        </div>
      </section>`;

    el.querySelector('#media-again').onclick = () => {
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
