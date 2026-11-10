'use strict';

/**
 * micro — micro learning / fragmented learning.
 *
 * Short self-graded sessions (3 / 5 / 10 minutes) built on the shared SRS
 * engine. One card on screen at a time: recognise, reveal, self-grade.
 * Everything the session touches goes through ctx.store / ctx.srs — this
 * module owns no scheduling math of its own.
 *
 * States: setup → run → done
 */
(function () {
  const LENGTHS = [3, 5, 10];

  const st = {
    phase: 'setup',
    minutes: 5,
    deckId: 'all',
    pool: [],
    queue: [],
    current: null,
    revealed: false,
    counts: { again: 0, good: 0, easy: 0 },
    endAt: 0,
    timer: null,
    startedAt: 0,
    keyHandler: null,
  };

  function t(key, vars) {
    return window.t(key, vars);
  }

  function clearTimer() {
    if (st.timer) {
      clearInterval(st.timer);
      st.timer = null;
    }
  }

  function poolFor() {
    const decks = window.Store.data.decks;
    const picked = st.deckId === 'all' ? decks : decks.filter((d) => d.id === st.deckId);
    return window.Quiz.poolFrom(picked);
  }

  function nextCard() {
    st.revealed = false;
    if (!st.pool.length) {
      finish();
      return;
    }
    const seen = st.queue.slice(-4);
    const round = window.Quiz.buildRound(st.pool, { excludeIds: seen, options: 2 });
    if (!round) {
      finish();
      return;
    }
    st.current = round.answer;
    st.queue.push(round.answer.id);
    paintCard();
  }

  function grade(g) {
    if (!st.current || !st.revealed) return;
    window.SRS.grade(st.current, g);
    window.Store.recordReview(1);
    st.counts[g] += 1;
    if (Date.now() >= st.endAt) {
      finish();
      return;
    }
    nextCard();
  }

  function finish() {
    clearTimer();
    st.phase = 'done';
    st.current = null;
    window.Store.touch();
    window.Store.save(true);
    window.chime && window.chime();
    paint();
  }

  /* --------------------------------- views -------------------------------- */

  function setupView(el, ctx) {
    const decks = window.Store.data.decks;
    const total = window.Quiz.poolFrom(decks).length;
    el.innerHTML = `
      <section class="micro">
        <header class="view-head">
          <div class="eyebrow">${t('micro.eyebrow')}</div>
          <h1 class="view-title">${t('micro.title')}</h1>
          <p class="view-sub">${t('micro.subtitle')}</p>
        </header>

        <div class="card micro-setup">
          <div class="micro-setup__row">
            <span class="micro-setup__label">${t('micro.length')}</span>
            <div class="chips" id="micro-len">
              ${LENGTHS.map(
                (m) => `
                <button class="chip ${st.minutes === m ? 'is-active' : ''}" data-min="${m}">
                  ${m} ${t('common.min')}
                </button>`,
              ).join('')}
            </div>
          </div>
          <div class="micro-setup__row">
            <span class="micro-setup__label">${t('micro.deck')}</span>
            <div class="chips" id="micro-deck">
              <button class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('micro.allDecks')}</button>
              ${decks
                .map(
                  (d) => `
                <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">
                  ${window.Luma.esc(window.Store.deckTitle(d))}
                </button>`,
                )
                .join('')}
            </div>
          </div>
          <div class="micro-setup__hint">${t('micro.poolHint', { n: total })}</div>
          <button class="btn btn--primary btn--block" id="micro-go" ${total ? '' : 'disabled'}>
            ${t('micro.start')} ${window.UI.icon('arrowRight', 16)}
          </button>
        </div>
      </section>`;

    el.querySelector('#micro-len').addEventListener('click', (e) => {
      const b = e.target.closest('[data-min]');
      if (!b) return;
      st.minutes = Number(b.dataset.min);
      el.querySelectorAll('#micro-len .chip').forEach((x) =>
        x.classList.toggle('is-active', x === b),
      );
    });
    el.querySelector('#micro-deck').addEventListener('click', (e) => {
      const b = e.target.closest('[data-deck]');
      if (!b) return;
      st.deckId = b.dataset.deck;
      el.querySelectorAll('#micro-deck .chip').forEach((x) =>
        x.classList.toggle('is-active', x === b),
      );
    });
    el.querySelector('#micro-go').addEventListener('click', () => {
      st.pool = poolFor();
      if (!st.pool.length) return;
      st.phase = 'run';
      st.counts = { again: 0, good: 0, easy: 0 };
      st.queue = [];
      st.startedAt = Date.now();
      st.endAt = st.startedAt + st.minutes * 60000;
      clearTimer();
      st.timer = setInterval(tick, 250);
      bindKeys();
      paint();
      nextCard();
    });
  }

  function runView(el) {
    el.innerHTML = `
      <section class="micro micro--run">
        <header class="micro-hud">
          <button class="btn btn--sm btn--ghost" id="micro-quit">${window.UI.icon('arrowLeft', 15)} ${t('common.back')}</button>
          <div class="micro-hud__time" id="micro-time">--:--</div>
          <div class="micro-hud__count" id="micro-count">${t('micro.done', { n: st.counts.again + st.counts.good + st.counts.easy })}</div>
        </header>

        <div class="micro-card" id="micro-card" role="button" tabindex="0">
          <div class="micro-card__tag">${t('micro.tapHint')}</div>
          <div class="micro-card__front" id="micro-front"></div>
          <div class="micro-card__back" id="micro-back" hidden></div>
        </div>

        <div class="micro-grades" id="micro-grades" hidden>
          <button class="btn btn--soft micro-grade micro-grade--again" data-g="again">
            <kbd>1</kbd> ${t('micro.again')}</button>
          <button class="btn btn--soft micro-grade micro-grade--good" data-g="good">
            <kbd>2</kbd> ${t('micro.good')}</button>
          <button class="btn btn--primary micro-grade micro-grade--easy" data-g="easy">
            <kbd>3</kbd> ${t('micro.easy')}</button>
        </div>
      </section>`;

    el.querySelector('#micro-quit').addEventListener('click', () => finish());
    el.querySelector('#micro-card').addEventListener('click', reveal);
    el.querySelector('#micro-grades').addEventListener('click', (e) => {
      const b = e.target.closest('[data-g]');
      if (b) grade(b.dataset.g);
    });
    paintCard();
  }

  function doneView(el, ctx) {
    const done = st.counts.again + st.counts.good + st.counts.easy;
    const mins = Math.max(1, Math.round((Date.now() - st.startedAt) / 60000));
    el.innerHTML = `
      <section class="micro micro--done">
        <div class="card micro-done">
          <div class="micro-done__spark">${window.UI.icon('sparkle', 26)}</div>
          <h2 class="view-title">${t('micro.doneTitle', { n: done })}</h2>
          <p class="view-sub">${t('micro.doneSub', { min: mins })}</p>
          <div class="micro-done__row">
            <span class="pill is-soon">${t('micro.again')} · ${st.counts.again}</span>
            <span class="pill is-beta">${t('micro.good')} · ${st.counts.good}</span>
            <span class="pill is-live">${t('micro.easy')} · ${st.counts.easy}</span>
          </div>
          <div class="micro-done__actions">
            <button class="btn btn--primary" id="micro-again">${t('micro.oneMore')}</button>
            <button class="btn btn--soft" id="micro-hub">${t('micro.backHub')}</button>
          </div>
        </div>
      </section>`;
    el.querySelector('#micro-again').addEventListener('click', () => {
      st.phase = 'setup';
      paint();
    });
    el.querySelector('#micro-hub').addEventListener('click', () => ctx.go('hub'));
  }

  /* ------------------------------- behaviour ------------------------------ */

  function reveal() {
    if (!st.current || st.revealed) return;
    st.revealed = true;
    paintCard();
  }

  function tick() {
    const left = st.endAt - Date.now();
    const timeEl = document.getElementById('micro-time');
    if (timeEl) timeEl.textContent = window.UI.fmtClock(Math.max(0, left / 1000));
    if (left <= 0) finish();
  }

  function bindKeys() {
    st.keyHandler = (e) => {
      if (st.phase !== 'run' || !st.current) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.code === 'Space') {
        e.preventDefault();
        reveal();
        return;
      }
      if (!st.revealed) return;
      if (e.key === '1') grade('again');
      if (e.key === '2') grade('good');
      if (e.key === '3') grade('easy');
    };
    document.addEventListener('keydown', st.keyHandler);
  }

  function paintCard() {
    const front = document.getElementById('micro-front');
    const back = document.getElementById('micro-back');
    const grades = document.getElementById('micro-grades');
    const tag = document.querySelector('.micro-card__tag');
    if (!front || !st.current) return;
    front.textContent = st.current.front;
    back.textContent = st.revealed ? st.current.back : '';
    back.hidden = !st.revealed;
    if (grades) grades.hidden = !st.revealed;
    if (tag) tag.textContent = st.revealed ? t('micro.gradeHint') : t('micro.tapHint');
    const cardEl = document.getElementById('micro-card');
    if (cardEl) cardEl.classList.toggle('is-open', st.revealed);
    const count = document.getElementById('micro-count');
    if (count)
      count.textContent = t('micro.done', { n: st.counts.again + st.counts.good + st.counts.easy });
  }

  function paint() {
    const el = document.getElementById('view');
    if (!el) return;
    el.innerHTML = '';
    if (st.phase === 'setup') {
      unbindKeys();
      setupView(el, { go: (r, p) => window.App.go(r, p) });
    } else if (st.phase === 'run') runView(el);
    else doneView(el, { go: (r, p) => window.App.go(r, p) });
  }

  function unbindKeys() {
    if (st.keyHandler) {
      document.removeEventListener('keydown', st.keyHandler);
      st.keyHandler = null;
    }
  }

  window.Luma.define({
    id: 'micro',
    group: 'learn',
    surface: 'nav',
    icon: 'timer',
    order: 20,
    status: 'live',
    phase: 1,
    homeCard: true,
    capabilities: ['micro', 'fragmented'],
    mount(el, ctx) {
      // reset to setup on entry; start from the Studio default for length
      st.phase = 'setup';
      st.current = null;
      const preferred = Number(window.Prefs.mod('micro', 'length'));
      if (LENGTHS.includes(preferred)) st.minutes = preferred;
      paint();
    },
    unmount() {
      clearTimer();
      unbindKeys();
      if (st.phase === 'run') {
        // leaving mid-session counts as done, never as lost progress
        st.phase = 'setup';
        st.current = null;
      }
    },
  });
})();
