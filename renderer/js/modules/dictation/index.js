'use strict';

/**
 * dictation — listening and production by ear.
 *
 * The card is *hidden*: you hear a word and type what you heard. Grading is a
 * character diff (not a right/wrong tick), so near misses are visible and
 * useful. Replay, hint and speed are the controls; there is no multiple
 * choice anywhere in this mode.
 *
 * Boundary: speech uses the system voice, offline. Grading goes through SRS
 * so a missed word returns to the review queue like everything else.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const SPEEDS = [0.7, 0.85, 1];

  const st = {
    phase: 'setup', // setup | run | done | empty
    deckId: 'all',
    count: 5,
    speed: 0.85,
    queue: [],
    cardIds: null,
    index: 0,
    input: '',
    result: null, // { word, typed, diff, ok }
    voice: 'pending', // pending | ready | failed
    skipped: 0,
    stats: { right: 0, close: 0, wrong: 0 },
    missed: [],
    startedAt: 0,
  };

  const hasSpeech = () =>
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance === 'function';

  /* ------------------------------ speaking -------------------------------- */

  let routeParams = null;
  let utterance = null;
  let voiceTimer = null;

  function stopSpeak() {
    clearTimeout(voiceTimer);
    if (!utterance) return;
    // cancel 可能同步派发旧的 end；先让这次播放失效。
    utterance = null;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* 引擎可能已不可用。 */
    }
  }

  function setVoice(state) {
    st.voice = state;
    document.getElementById('dict-prompt').textContent = t(
      state === 'failed' ? 'dict.noVoice' : state === 'pending' ? 'dict.listening' : 'dict.prompt',
    );
    document.getElementById('dict-replay-label').textContent = t(
      state === 'failed' ? 'dict.retry' : 'dict.replay',
    );
    const submitBtn = document.getElementById('dict-submit');
    if (submitBtn) submitBtn.disabled = state !== 'ready';
  }

  function speakCurrent() {
    stopSpeak();
    const text = st.queue[st.index].front;
    if (!hasSpeech() || !text) return setVoice('failed');
    setVoice('pending');
    try {
      const u = new window.SpeechSynthesisUtterance(text);
      utterance = u;
      u.lang = /[\u3400-\u9fff]/.test(text) ? 'zh-CN' : 'en-US';
      u.rate = st.speed;
      const fail = () => {
        if (utterance !== u) return;
        stopSpeak();
        setVoice('failed');
      };
      let started = false;
      u.onstart = () => {
        if (utterance !== u || started) return;
        started = true;
        clearTimeout(voiceTimer);
        voiceTimer = setTimeout(fail, Math.max(12000, (text.length * 500) / st.speed + 4000));
      };
      u.onend = () => {
        if (utterance !== u) return;
        if (!started) return fail();
        utterance = null;
        clearTimeout(voiceTimer);
        setVoice('ready');
      };
      u.onerror = fail;
      voiceTimer = setTimeout(fail, 5000);
      window.speechSynthesis.speak(u);
    } catch {
      stopSpeak();
      setVoice('failed');
    }
  }

  /* ------------------------------- grading -------------------------------- */

  /** Character-level diff: 'ok' | 'close' | 'wrong'. */
  function grade(typed, word) {
    const a = String(typed || '')
      .trim()
      .toLowerCase();
    const b = String(word || '')
      .trim()
      .toLowerCase();
    if (!a) return { kind: 'wrong', distance: b.length };
    if (a === b) return { kind: 'ok', distance: 0 };
    const d = distance(a, b);
    if (d === 0) return { kind: 'ok', distance: 0 };
    if (d === 1 && b.length >= 4) return { kind: 'close', distance: d };
    if (d <= 2 && b.length >= 8) return { kind: 'close', distance: d };
    return { kind: 'wrong', distance: d };
  }

  /**
   * The Levenshtein table, shared by the grader and the renderer so the
   * distance shown in the score is exactly the one the diff is drawn from.
   */
  function levenshtein(a, b) {
    const dp = Array.from({ length: a.length + 1 }, (_, i) =>
      [i].concat(new Array(b.length).fill(0)),
    );
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        );
      }
    }
    return dp;
  }

  function distance(a, b) {
    return levenshtein(a, b)[a.length][b.length];
  }

  /**
   * Render the typed word against the right one, character by character.
   *
   * The alignment comes from the same Levenshtein table the grading uses, so
   * what the learner sees is exactly what the score is based on: characters
   * that line up are green, characters that were substituted are red, letters
   * the word has but the learner did not write are dashed, and letters the
   * learner wrote that the word does not have are struck through.
   */
  function diffHtml(typed, word) {
    const a = String(typed || '')
      .trim()
      .toLowerCase();
    const b = String(word || '')
      .trim()
      .toLowerCase();
    if (!b) return '';
    if (a === b) {
      return b
        .split('')
        .map((ch) => `<span class="dict-diff__ch is-same">${esc(ch)}</span>`)
        .join('');
    }

    // table[i][j] = cost of turning a.slice(0,i) into b.slice(0,j)
    const n = a.length;
    const m = b.length;
    const dp = levenshtein(a, b);

    // walk the table backwards to recover the alignment
    const ops = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
        ops.push(a[i - 1] === b[j - 1] ? { t: 'same', ch: b[j - 1] } : { t: 'diff', ch: b[j - 1] });
        i -= 1;
        j -= 1;
      } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
        ops.push({ t: 'extra', ch: a[i - 1] });
        i -= 1;
      } else {
        ops.push({ t: 'missing', ch: b[j - 1] });
        j -= 1;
      }
    }
    ops.reverse();

    return ops
      .map((op) => {
        const cls =
          op.t === 'same'
            ? 'is-same'
            : op.t === 'diff'
              ? 'is-diff'
              : op.t === 'extra'
                ? 'is-extra'
                : 'is-missing';
        return `<span class="dict-diff__ch ${cls}">${esc(op.ch)}</span>`;
      })
      .join('');
  }

  /* -------------------------------- session -------------------------------- */

  function poolFor() {
    const decks =
      st.deckId === 'all'
        ? window.Store.data.decks
        : window.Store.data.decks.filter((d) => d.id === st.deckId);
    return window.Quiz.poolFrom(decks);
  }

  function start() {
    if (st.cardIds !== null) {
      const cards = window.Quiz.targetCardIndex(window.Store.data.decks);
      st.queue = st.cardIds.map((id) => cards.get(id)).filter(Boolean);
    } else {
      st.queue = window.Quiz.shuffle(poolFor()).slice(0, st.count);
    }
    if (!st.queue.length) {
      if (st.cardIds !== null) {
        st.phase = 'empty';
        render();
      } else window.UI.toast(t('dict.noCards'));
      return;
    }
    st.index = 0;
    st.input = '';
    st.result = null;
    st.voice = 'pending';
    st.skipped = 0;
    st.stats = { right: 0, close: 0, wrong: 0 };
    st.missed = [];
    st.startedAt = Date.now();
    st.phase = 'run';
    render();
    speakCurrent();
  }

  function submit() {
    const card = st.queue[st.index];
    if (st.phase !== 'run' || !card || st.result || st.voice !== 'ready') return;
    // read the live field first: it is the source of truth for what was typed
    const field = document.getElementById('dict-input');
    if (field) st.input = field.value;
    const g = grade(st.input, card.front);
    st.result = { word: card.front, typed: st.input, kind: g.kind, distance: g.distance };
    if (g.kind === 'ok') {
      st.stats.right += 1;
      window.SRS.grade(card, 'good');
    } else if (g.kind === 'close') {
      st.stats.close += 1;
      window.SRS.grade(card, 'good');
    } else {
      st.stats.wrong += 1;
      st.missed.push(card.front);
      window.SRS.grade(card, 'again');
    }
    window.Store.recordReview(1);
    render();
  }

  function next(skip) {
    if (st.phase !== 'run' || (skip ? st.result : !st.result)) return;
    stopSpeak();
    if (skip) st.skipped += 1;
    st.index += 1;
    st.input = '';
    st.result = null;
    st.voice = 'pending';
    if (st.index >= st.queue.length) {
      st.phase = 'done';
      recordRun();
      render();
      return;
    }
    render();
    speakCurrent();
  }

  /**
   * Hand the finished session to the lobby ledger.
   *
   * Only a session that reached the end counts — quitting halfway is not a
   * score, and the records list would otherwise fill with abandoned runs.
   */
  function recordRun() {
    if (!window.LumaGames) return;
    const answered = st.stats.right + st.stats.close + st.stats.wrong;
    if (!answered) return;
    window.LumaGames.record({
      slug: 'dictation-rush',
      score: Math.max(0, st.stats.right * 10 + st.stats.close * 5 - st.stats.wrong * 2),
      correct: st.stats.right,
      wrong: st.stats.wrong,
      durationMs: st.startedAt ? Date.now() - st.startedAt : 0,
      meta: {
        deckId: st.cardIds === null ? st.deckId : 'all',
        words: answered,
        close: st.stats.close,
      },
    });
  }

  /* ---------------------------------- view --------------------------------- */

  function setupView() {
    const S = window.Store;
    const pool = poolFor();
    return `
      <div class="grid-2">
        <div class="card dict-setup-card">
          <div class="dict-scene dict-scene--setup" aria-hidden="true">
            <div class="dict-wave">
              ${Array.from({ length: 18 })
                .map((_, i) => `<i style="--d:${i}"></i>`)
                .join('')}
            </div>
          </div>
          <div class="card__head">
            <span class="card__title">${t('dict.setupTitle')}</span>
            <span class="card__hint">${t('dict.poolHint', { n: pool.length })}</span>
          </div>
          <div class="setup-row">
            <span class="setup-row__label">${t('dict.deck')}</span>
            <div class="chips" id="dict-deck">
              <button class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('dict.allDecks')}</button>
              ${S.data.decks
                .map(
                  (d) => `
                <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">${esc(S.deckTitle(d))}</button>`,
                )
                .join('')}
            </div>
          </div>
          <div class="setup-row">
            <span class="setup-row__label">${t('dict.count')}</span>
            <div class="seg" id="dict-count">
              ${[5, 10, 20]
                .map(
                  (n) => `
                <button class="seg__btn ${st.count === n ? 'is-active' : ''}" data-count="${n}">${n}</button>`,
                )
                .join('')}
            </div>
          </div>
          <div class="setup-row">
            <span class="setup-row__label">${t('dict.speed')}</span>
            <div class="seg" id="dict-speed">
              ${SPEEDS.map(
                (s) => `
                <button class="seg__btn ${st.speed === s ? 'is-active' : ''}" data-speed="${s}">${s}×</button>`,
              ).join('')}
            </div>
          </div>
          <button class="btn btn--primary btn--block" id="dict-start" ${pool.length ? '' : 'disabled'}>
            ${icon('mic', 15)} ${t('dict.start')}
          </button>
          <p class="card__hint" style="margin-top:10px">${hasSpeech() ? t('dict.offlineHint') : t('dict.noVoice')}</p>
        </div>

        <div class="card card--pad-sm">
          <div class="card__head"><span class="card__title">${t('dict.howTitle')}</span></div>
          <ol class="boot-how__list">
            <li>${t('dict.how1')}</li>
            <li>${t('dict.how2')}</li>
            <li>${t('dict.how3')}</li>
            <li>${t('dict.how4')}</li>
          </ol>
        </div>
      </div>`;
  }

  function runView() {
    const card = st.queue[st.index];
    const done = st.index + 1;
    const total = st.queue.length;

    return `
      <div class="dict-wrap">
        <div class="dict-hud">
          <span class="pill">${t('dict.progress', { n: done, total })}</span>
          <span class="pill is-live">${icon('check', 12)} ${st.stats.right}</span>
          <span class="pill is-beta">${st.stats.close}</span>
          <span class="pill is-soon">${st.stats.wrong}</span>
          <button class="linkbtn" id="dict-quit">${t('dict.quit')}</button>
        </div>

        <div class="card dict-card">
          <div class="dict-scene">
            <div class="dict-wave" id="dict-wave">
              ${Array.from({ length: 18 })
                .map((_, i) => `<i style="--d:${i}"></i>`)
                .join('')}
            </div>
            <div class="dict-prompt" id="dict-prompt" role="status">${t('dict.prompt')}</div>
          </div>

          ${
            st.result
              ? `
            <div class="dict-feedback is-${st.result.kind}">
              <div class="dict-feedback__head">
                ${
                  st.result.kind === 'wrong'
                    ? icon('close', 15) + ' ' + t('dict.wrong')
                    : st.result.kind === 'close'
                      ? icon('refresh', 15) + ' ' + t('dict.close')
                      : icon('check', 15) + ' ' + t('dict.right')
                }
              </div>
              <div class="dict-diff">${diffHtml(st.result.typed, st.result.word)}</div>
              <p class="card__hint">${esc(t('dict.meaning', { m: card.back }))}</p>
            </div>`
              : `
            <input class="input dict-input" id="dict-input" autocomplete="off" spellcheck="false"
              placeholder="${t('dict.placeholder')}" value="${esc(st.input)}" />`
          }

          <div class="dict-actions">
            <button class="btn btn--soft" id="dict-replay">${icon('refresh', 14)} <span id="dict-replay-label">${t('dict.replay')}</span></button>
            <button class="btn btn--ghost" id="dict-hint">${icon('bulb', 14)} ${t('dict.hint')}</button>
            ${
              st.result
                ? `<button class="btn btn--primary" id="dict-next">${t('dict.next')}</button>`
                : `<button class="btn btn--ghost" id="dict-skip">${t('dict.skip')}</button>
                   <button class="btn btn--primary" id="dict-submit" ${st.voice === 'ready' ? '' : 'disabled'}>${t('dict.submit')}</button>`
            }
          </div>
        </div>
      </div>`;
  }

  function doneView() {
    const total = st.stats.right + st.stats.close + st.stats.wrong;
    const acc = total ? Math.round(((st.stats.right + st.stats.close) / total) * 100) : 0;
    return `
      <div class="dict-wrap">
      <div class="card dict-done">
        <div class="dict-scene dict-scene--done">
          <div class="dict-done__seal">${icon('mic', 26)}</div>
        </div>
        <div class="dict-done__body">
          <h2>${t('dict.doneTitle')}</h2>
          <p class="card__hint">${total ? t('dict.doneSub', { acc }) : t('dict.noScore')}</p>
          ${st.skipped ? `<p class="card__hint">${t('dict.skipped', { n: st.skipped })}</p>` : ''}
          <div class="stat-row" style="margin-top:16px">
            <div class="stat"><span class="stat__label">${t('dict.statRight')}</span><span class="stat__value">${st.stats.right}</span></div>
            <div class="stat"><span class="stat__label">${t('dict.statClose')}</span><span class="stat__value">${st.stats.close}</span></div>
            <div class="stat"><span class="stat__label">${t('dict.statWrong')}</span><span class="stat__value">${st.stats.wrong}</span></div>
          </div>
          ${
            st.missed.length
              ? `
            <div class="dict-missed">
              <div class="card__hint" style="margin-bottom:8px">${t('dict.missedHead')}</div>
              <div class="chips">${st.missed.map((w) => `<span class="chip">${esc(w)}</span>`).join('')}</div>
            </div>`
              : ''
          }
          <div class="boot-report__actions">
            <button class="btn btn--primary" id="dict-again">${icon('refresh', 15)} ${t('dict.again')}</button>
            <button class="btn btn--soft" id="dict-study">${icon('book', 15)} ${t('dict.goStudy')}</button>
          </div>
        </div>
      </div>
      </div>`;
  }

  /* --------------------------------- render -------------------------------- */

  function render() {
    const el = document.getElementById('view');
    el.innerHTML = `
      <section class="dict" data-phase="${st.phase}">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('dict.eyebrow')}</div>
            <h1>${t('dict.title')}</h1>
            <div class="sub">${t('dict.subtitle')}</div>
          </div>
        </div>
        ${st.phase === 'empty' ? `<div class="empty-state"><strong>${t('dict.noTargetCards')}</strong><button class="btn btn--soft" id="dict-setup">${t('dict.setupTitle')}</button></div>` : st.phase === 'setup' ? setupView() : st.phase === 'run' ? runView() : doneView()}
      </section>`;
    bind();
  }

  function bind() {
    const el = document.getElementById('view');

    if (st.phase === 'setup') {
      const chips = el.querySelector('#dict-deck');
      if (chips) {
        chips.onclick = (e) => {
          const b = e.target.closest('[data-deck]');
          if (!b) return;
          st.deckId = b.dataset.deck;
          chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
        };
      }
      const count = el.querySelector('#dict-count');
      if (count) {
        count.onclick = (e) => {
          const b = e.target.closest('[data-count]');
          if (!b) return;
          st.count = Number(b.dataset.count);
          count
            .querySelectorAll('.seg__btn')
            .forEach((x) => x.classList.toggle('is-active', x === b));
        };
      }
      const speed = el.querySelector('#dict-speed');
      if (speed) {
        speed.onclick = (e) => {
          const b = e.target.closest('[data-speed]');
          if (!b) return;
          st.speed = Number(b.dataset.speed);
          speed
            .querySelectorAll('.seg__btn')
            .forEach((x) => x.classList.toggle('is-active', x === b));
        };
      }
      const startBtn = el.querySelector('#dict-start');
      if (startBtn) startBtn.onclick = start;
      return;
    }

    if (st.phase === 'run') {
      const input = el.querySelector('#dict-input');
      if (input) {
        input.focus();
        input.onkeydown = (e) => {
          if (e.key === 'Enter') submit();
        };
        // keep the typed text in state so a re-render never wipes it
        input.oninput = () => {
          st.input = input.value;
        };
      }
      const replay = el.querySelector('#dict-replay');
      if (replay) replay.onclick = () => speakCurrent();
      const hint = el.querySelector('#dict-hint');
      if (hint) {
        hint.onclick = () => {
          const card = st.queue[st.index];
          if (!card) return;
          window.UI.toast(t('dict.hintValue', { v: card.front[0] + ' · ' + card.front.length }));
        };
      }
      const submitBtn = el.querySelector('#dict-submit');
      if (submitBtn) submitBtn.onclick = submit;
      const skip = el.querySelector('#dict-skip');
      if (skip) skip.onclick = () => next(true);
      const nextBtn = el.querySelector('#dict-next');
      if (nextBtn) nextBtn.onclick = () => next(false);
      const quit = el.querySelector('#dict-quit');
      if (quit)
        quit.onclick = () => {
          stopSpeak();
          st.phase = 'done';
          render();
        };
      return;
    }

    const again = el.querySelector('#dict-again');
    if (again) again.onclick = st.cardIds === null ? () => window.App.go('dictation') : start;
    const setup = el.querySelector('#dict-setup');
    if (setup) setup.onclick = () => window.App.go('dictation');
    const study = el.querySelector('#dict-study');
    if (study) study.onclick = () => window.App.go('study');
  }

  window.Luma.define({
    id: 'dictation',
    group: 'practice',
    surface: 'hidden',
    icon: 'mic',
    order: 130,
    status: 'live',
    phase: 3,
    capabilities: ['dictation'],
    mount(el, { params }) {
      // 切换语言只是同一路由重绘，不能重开已计分的题或重新发声。
      if (params === routeParams) {
        render();
        if (st.phase === 'run') setVoice(st.voice);
        return;
      }
      routeParams = params;
      stopSpeak();
      st.cardIds = Object.hasOwn(params, 'cardIds')
        ? [...new Set(Array.isArray(params.cardIds) ? params.cardIds : [])]
        : null;
      st.phase = 'setup';
      st.result = null;
      st.queue = [];
      if (st.cardIds !== null) start();
      else render();
    },
    unmount() {
      routeParams = null;
      stopSpeak();
    },

    /**
     * Redraw the page in the new language, keeping the run exactly as it is.
     *
     * The question number, the score and whatever is half typed all live in
     * `st`, and the voice state is repainted rather than restarted — so a
     * language switch neither reopens a scored question nor speaks again.
     */
    relabel() {
      render();
      if (st.phase === 'run') setVoice(st.voice);
    },

    /**
     * Test hook: the word being played is deliberately never rendered, so an
     * automated check has no other way to type a correct answer.
     */
    debugWord() {
      const card = st.queue[st.index];
      return card ? card.front : '';
    },
  });
})();
