'use strict';

/**
 * challenge — challenge-based learning, one timed run per try.
 *
 * 10 questions, 90 seconds, scored on correctness plus speed. Runs are stored
 * per ISO week (`Programs.challenge`), so the board resets on Monday without
 * any scheduled job. Every answer is graded through the shared SRS engine, so
 * a challenge is also a real review session.
 *
 * Boundaries: no timers outlive unmount(); the question builder is
 * domain/quiz.js, never re-implemented here.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  // defaults come from Studio; both are read again when a run starts
  const LENGTH = 10;
  const SECONDS = 90;
  const BADGE_ICON = { first: 'flag', steady: 'target', sharp: 'star', perfect: 'crown' };

  const st = {
    phase: 'intro', // intro | run | done
    deckId: 'all',
    queue: [],
    index: 0,
    correct: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    remaining: SECONDS,
    length: LENGTH,
    seconds: SECONDS,
    endsAt: 0,
    ticker: null,
    askedAt: 0,
    locked: false,
    result: null,
  };

  let answerTimer = null;

  function clearTimers() {
    if (st.ticker) {
      clearInterval(st.ticker);
      st.ticker = null;
    }
    if (answerTimer) {
      clearTimeout(answerTimer);
      answerTimer = null;
    }
  }

  /* -------------------------------- pools -------------------------------- */

  function poolFor() {
    const decks =
      st.deckId === 'all'
        ? window.Store.data.decks
        : window.Store.data.decks.filter((d) => d.id === st.deckId);
    return window.Quiz.poolFrom(decks);
  }

  function buildQueue() {
    const pool = poolFor();
    if (pool.length < 3) return [];
    const out = [];
    const seen = [];
    for (let i = 0; i < st.length; i++) {
      const options = Number(window.Prefs.mod('challenge', 'choices')) || 3;
      const round = window.Quiz.buildRound(pool, { options, excludeIds: seen });
      if (!round) break;
      out.push(round);
      seen.push(round.answer.id);
      if (seen.length > Math.max(3, pool.length - 2)) seen.shift();
    }
    return out;
  }

  /* --------------------------------- intro -------------------------------- */

  function introView(el) {
    const S = window.Store;
    const P = window.Programs.challenge;
    const runs = P.runs();
    const best = P.best();
    const all = P.allTime();
    const badges = P.badges();

    el.innerHTML = `
      <section class="chal">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('chal.eyebrow')}</div>
            <h1>${t('chal.title')}</h1>
            <div class="sub">${t('chal.subtitle')}</div>
          </div>
          <div class="chip" style="height:34px">${icon('star', 15)} ${t('chal.best', { n: best })}</div>
        </div>

        <div class="grid-2">
          <div class="card chal-start">
            <div class="chal-start__badge">${icon('target', 26)}</div>
            <h2 class="chal-start__title">${t('chal.rulesTitle')}</h2>
            <ul class="chal-rules">
              <li>${icon('book', 14)} ${t('chal.rule1', { n: LENGTH })}</li>
              <li>${icon('timer', 14)} ${t('chal.rule2', { n: SECONDS })}</li>
              <li>${icon('flame', 14)} ${t('chal.rule3')}</li>
            </ul>

            <div class="setup-row">
              <span class="setup-row__label">${t('chal.deck')}</span>
              <div class="chips" id="chal-deck">
                <button class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('chal.allDecks')}</button>
                ${S.data.decks
                  .map(
                    (d) => `
                  <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">
                    ${esc(S.deckTitle(d))}
                  </button>`,
                  )
                  .join('')}
              </div>
            </div>

            <button class="btn btn--primary btn--block" id="chal-start" style="margin-top:16px">
              ${icon('play', 15)} ${t('chal.start')}
            </button>
            <p class="card__hint" style="margin-top:8px">${t('chal.startHint')}</p>
          </div>

          <div class="stack">
            <div class="card">
              <div class="card__head">
                <span class="card__title">${t('chal.weekBoard')}</span>
                <span class="card__hint">${t('chal.weekRuns', { n: runs.length })}</span>
              </div>
              ${
                runs.length
                  ? `
                <div class="board">
                  ${runs
                    .slice()
                    .sort((a, b) => b.score - a.score)
                    .slice(0, 5)
                    .map(
                      (r, i) => `
                    <div class="board__row ${i === 0 ? 'is-top' : ''}">
                      <span class="board__rank">${i + 1}</span>
                      <span class="board__score">${r.score}</span>
                      <span class="board__meta">${Math.round((r.correct / Math.max(1, r.total)) * 100)}% · ${window.UI.fmtTime(r.at)}</span>
                    </div>`,
                    )
                    .join('')}
                </div>`
                  : `<div class="empty-state" style="padding:18px 8px"><p>${t('chal.weekEmpty')}</p></div>`
              }
            </div>

            <div class="card">
              <div class="card__head">
                <span class="card__title">${t('chal.badges')}</span>
                <span class="card__hint">${all.runs} ${t('chal.runs')} · ${all.accuracy}%</span>
              </div>
              <div class="badges">
                ${badges
                  .map(
                    (b) => `
                  <div class="badge ${b.earned ? 'is-earned' : ''}" title="${t('chal.badge_' + b.id)}">
                    <span class="badge__ic">${icon(BADGE_ICON[b.id], 18)}</span>
                    <span class="badge__label">${t('chal.badge_' + b.id)}</span>
                  </div>`,
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      </section>`;

    const chips = el.querySelector('#chal-deck');
    chips.onclick = (e) => {
      const b = e.target.closest('[data-deck]');
      if (!b) return;
      st.deckId = b.dataset.deck;
      chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
    };

    el.querySelector('#chal-start').onclick = () => {
      st.length = Number(window.Prefs.mod('challenge', 'length')) || LENGTH;
      st.seconds = Number(window.Prefs.mod('challenge', 'seconds')) || SECONDS;
      const queue = buildQueue();
      if (!queue.length) {
        window.UI.toast(t('chal.notEnough'));
        return;
      }
      Object.assign(st, {
        phase: 'run',
        queue,
        index: 0,
        correct: 0,
        score: 0,
        combo: 0,
        bestCombo: 0,
        remaining: st.seconds,
        endsAt: Date.now() + st.seconds * 1000,
        locked: false,
        result: null,
      });
      render(el);
      st.ticker = setInterval(tick, 100);
      askNext(el);
    };
  }

  /* ---------------------------------- run --------------------------------- */

  function runView(el) {
    el.innerHTML = `
      <section class="chal chal--run">
        <div class="chal-hud">
          <div class="chal-hud__left">
            <span class="pill">${t('chal.progress', { n: Math.min(st.index + 1, st.length), total: st.length })}</span>
            <span class="pill is-live" id="chal-score">${st.score}</span>
          </div>
          <div class="chal-hud__time"><span id="chal-clock">${st.remaining}</span>s</div>
          <div class="chal-hud__combo" id="chal-combo">${st.combo >= 2 ? '×' + st.combo : ''}</div>
        </div>

        <div class="chal-bar"><div class="chal-bar__fill" id="chal-bar" style="width:100%"></div></div>

        <div class="chal-card" id="chal-card">
          <div class="chal-card__tag">${t('chal.prompt')}</div>
          <div class="chal-card__front" id="chal-front"></div>
          <div class="chal-card__feedback" id="chal-feedback"></div>
        </div>

        <div class="chal-choices" id="chal-choices"></div>
        <p class="card__hint" style="text-align:center">${t('chal.keys')}</p>
      </section>`;
  }

  function tick() {
    st.remaining = Math.max(0, Math.round((st.endsAt - Date.now()) / 1000));
    const clock = document.getElementById('chal-clock');
    const bar = document.getElementById('chal-bar');
    if (clock) clock.textContent = String(st.remaining);
    if (bar) bar.style.width = `${(st.remaining / st.seconds) * 100}%`;
    if (st.remaining <= 0) finish(document.getElementById('view'));
  }

  function askNext(el) {
    if (st.phase !== 'run') return;
    if (st.index >= st.queue.length || st.remaining <= 0) {
      finish(el);
      return;
    }

    const round = st.queue[st.index];
    st.askedAt = Date.now();
    st.locked = false;

    const front = el.querySelector('#chal-front');
    const choices = el.querySelector('#chal-choices');
    const feedback = el.querySelector('#chal-feedback');
    if (!front) return;

    front.textContent = round.answer.front;
    feedback.textContent = '';
    feedback.className = 'chal-card__feedback';
    el.querySelector('#chal-card').classList.remove('is-right', 'is-wrong');

    choices.innerHTML = round.choices
      .map(
        (c, i) => `
      <button class="chal-choice" data-choice="${c.id}">
        <kbd>${i + 1}</kbd>
        <span>${esc(c.back)}</span>
      </button>`,
      )
      .join('');

    choices.onclick = (e) => {
      const b = e.target.closest('[data-choice]');
      if (b) answer(el, b.dataset.choice, round);
    };
    if (choices.firstElementChild) choices.firstElementChild.dataset.first = '1';
  }

  function answer(el, choiceId, round) {
    if (st.locked || st.phase !== 'run') return;
    st.locked = true;

    const right = choiceId === round.answer.id;
    const card = round.answer;
    const elapsed = (Date.now() - st.askedAt) / 1000;

    el.querySelectorAll('.chal-choice').forEach((b) => {
      b.disabled = true;
      if (b.dataset.choice === round.answer.id) b.classList.add('is-right');
      else if (b.dataset.choice === choiceId) b.classList.add('is-wrong');
    });

    const feedback = el.querySelector('#chal-feedback');
    const cardEl = el.querySelector('#chal-card');

    if (right) {
      const bonusOn = window.Prefs.mod('challenge', 'bonus') !== false;
      const bonus = !bonusOn ? 0 : elapsed < 2 ? 5 : elapsed < 3.5 ? 3 : elapsed < 5 ? 1 : 0;
      st.correct += 1;
      st.combo += 1;
      st.bestCombo = Math.max(st.bestCombo, st.combo);
      st.score += 10 + bonus;
      cardEl.classList.add('is-right');
      feedback.textContent = bonus ? t('chal.fast', { n: 10 + bonus }) : t('chal.good', { n: 10 });
      window.SRS.grade(card, 'good');
    } else {
      st.combo = 0;
      cardEl.classList.add('is-wrong');
      feedback.textContent = t('chal.answerWas', { a: card.back });
      window.SRS.grade(card, 'again');
    }
    window.Store.recordReview(1);

    const scoreEl = el.querySelector('#chal-score');
    if (scoreEl) scoreEl.textContent = String(st.score);
    const comboEl = el.querySelector('#chal-combo');
    if (comboEl) comboEl.textContent = st.combo >= 2 ? '×' + st.combo : '';

    st.index += 1;
    answerTimer = setTimeout(() => askNext(el), right ? 420 : 900);
  }

  /* --------------------------------- finish ------------------------------- */

  function finish(el) {
    if (st.phase !== 'run') return;
    clearTimers();
    st.phase = 'done';

    const total = st.index;
    const full = st.queue.length;
    const accuracy = total ? Math.round((st.correct / total) * 100) : 0;

    // badges are derived from the run history, so "new" means "was not earned
    // before this run was written"
    const before = window.Programs.challenge
      .badges()
      .filter((b) => b.earned)
      .map((b) => b.id);
    // `full` is the number of questions this run actually dealt: leaving early
    // or running out of time settles a shorter run, and an accuracy badge must
    // not be read off a 1/1.
    window.Programs.challenge.record({ score: st.score, correct: st.correct, total, full });
    const after = window.Programs.challenge
      .badges()
      .filter((b) => b.earned)
      .map((b) => b.id);
    const fresh = after.filter((id) => !before.includes(id));

    const best = window.Programs.challenge.best();
    st.result = { total, accuracy, score: st.score, fresh, best, isBest: st.score >= best };

    if (!el) el = document.getElementById('view');
    doneView(el);
    window.chime && window.chime();
  }

  function doneView(el) {
    const r = st.result || { total: 0, accuracy: 0, score: 0, fresh: [], best: 0, isBest: false };
    const badges = window.Programs.challenge.badges();
    el.innerHTML = `
      <section class="chal chal--done">
        <div class="card chal-done">
          <div class="chal-done__top">${icon('flag', 26)} ${r.isBest ? `<span class="pill is-live">${t('chal.newBest')}</span>` : ''}</div>
          <h2 class="chal-done__score">${r.score}<small>${t('chal.points')}</small></h2>
          <p class="card__hint">${t('chal.doneSub', { n: r.total, acc: r.accuracy })}</p>

          <div class="chal-done__stats">
            <div class="stat">
              <span class="stat__label">${t('chal.accuracy')}</span>
              <span class="stat__value">${r.accuracy}<small>%</small></span>
            </div>
            <div class="stat">
              <span class="stat__label">${t('chal.answered')}</span>
              <span class="stat__value">${r.total}<small>/ ${st.length}</small></span>
            </div>
            <div class="stat">
              <span class="stat__label">${t('chal.weekBest')}</span>
              <span class="stat__value">${r.best}</span>
            </div>
          </div>

          ${
            r.fresh.length
              ? `
            <div class="chal-done__badges">
              <span class="card__hint">${t('chal.earned')}</span>
              ${r.fresh.map((id) => `<span class="pill is-live">${icon(BADGE_ICON[id], 13)} ${t('chal.badge_' + id)}</span>`).join('')}
            </div>`
              : ''
          }

          <p class="card__hint">${t('chal.badgeCount', { n: badges.filter((b) => b.earned).length, total: badges.length })}</p>

          <div class="chal-done__actions">
            <button class="btn btn--primary" id="chal-again">${icon('refresh', 15)} ${t('chal.again')}</button>
            <button class="btn btn--soft" id="chal-hub">${t('chal.backHub')}</button>
          </div>
        </div>
      </section>`;

    el.querySelector('#chal-again').onclick = () => {
      st.phase = 'intro';
      render(el);
      el.querySelector('#chal-start').click();
    };
    el.querySelector('#chal-hub').onclick = () => window.App.go('hub');
  }

  /* --------------------------------- shell -------------------------------- */

  function keyHandler(e) {
    if (st.phase !== 'run') return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.key === 'Escape') {
      finish(document.getElementById('view'));
      return;
    }
    const n = Number(e.key);
    if (!n) return;
    const btn = document.querySelectorAll('.chal-choice')[n - 1];
    if (btn && !btn.disabled) btn.click();
  }

  function render(el) {
    if (st.phase === 'run') {
      runView(el);
      askNext(el);
      return;
    }
    if (st.phase === 'done') {
      doneView(el);
      return;
    }
    introView(el);
  }

  window.Luma.define({
    id: 'challenge',
    group: 'practice',
    surface: 'hidden',
    icon: 'target',
    order: 50,
    status: 'live',
    phase: 2,
    capabilities: ['challenge'],
    mount(el, ctx) {
      st.phase = 'intro';
      st.queue = [];
      st.index = 0;
      render(el);
      document.addEventListener('keydown', keyHandler);
    },
    unmount() {
      clearTimers();
      st.phase = 'intro';
      document.removeEventListener('keydown', keyHandler);
    },
  });
})();
