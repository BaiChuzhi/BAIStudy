'use strict';

/**
 * scenario — scenario / simulation learning.
 *
 * A scene is a short scripted exchange (café, airport, interview, clinic).
 * Each turn asks you to *produce* one word from your chosen deck — typing it,
 * not picking it — with the scene line as the situation. That makes this
 * module the production counterpart to Micro's recognition drill instead of a
 * second copy of it.
 *
 * Boundaries: runs live in `Programs.scenario`; grading goes through SRS so a
 * missed word returns to the review queue like everywhere else.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const SCENES = [
    {
      id: 'cafe',
      icon: 'bulb',
      zh: { name: '咖啡店', setting: '靠窗的位置，你在点单。' },
      en: { name: 'Café', setting: 'A table by the window. You are ordering.' },
      lines: [
        { zh: '一位，靠窗可以吗？', en: 'A table for one, by the window?' },
        { zh: '决定之前要来点喝的吗？', en: 'Anything to drink while you decide?' },
        { zh: '今天的汤你觉得怎么样？', en: 'How is the soup today?' },
        { zh: '要现在结账吗？', en: 'Shall I bring the bill?' },
      ],
    },
    {
      id: 'airport',
      icon: 'globe',
      zh: { name: '机场', setting: '边检柜台，队伍在你身后。' },
      en: { name: 'Airport', setting: 'At the border desk, a queue behind you.' },
      lines: [
        { zh: '可以看下护照吗？', en: 'May I see your passport?' },
        { zh: '打算待多久？', en: 'How long are you staying?' },
        { zh: '包里有液体吗？', en: 'Any liquids in your bag?' },
        { zh: '登机口 B12，六点登机。', en: 'Gate B12, boarding at six.' },
      ],
    },
    {
      id: 'interview',
      icon: 'users',
      zh: { name: '面试', setting: '会议室的第二十分钟。' },
      en: { name: 'Interview', setting: 'Minute twenty in the meeting room.' },
      lines: [
        { zh: '说说你上一个项目。', en: 'Tell me about your last project.' },
        { zh: '最难的部分是什么？', en: 'What was the hardest part?' },
        { zh: '你怎么处理反馈？', en: 'How do you handle feedback?' },
        { zh: '你有什么想问我们的吗？', en: 'Any questions for us?' },
      ],
    },
    {
      id: 'clinic',
      icon: 'heartShield',
      zh: { name: '诊所', setting: '诊室，医生在写病历。' },
      en: { name: 'Clinic', setting: 'The consulting room. The doctor is taking notes.' },
      lines: [
        { zh: '今天哪里不舒服？', en: 'What brings you in today?' },
        { zh: '什么时候开始的？', en: 'When did it start?' },
        { zh: '有过敏史吗？', en: 'Any allergies?' },
        { zh: '这个一天吃两次。', en: 'Take this twice a day.' },
      ],
    },
  ];

  const st = {
    phase: 'pick', // pick | run | done
    sceneId: '',
    deckId: 'all',
    cards: [],
    index: 0,
    correct: 0,
    step: 'ask', // ask | feedback
    lastRight: false,
    lastAnswer: '',
    results: [], // [{ cardId, right }]
  };

  const pick = (obj) => (window.I18N.lang === 'zh' ? obj.zh : obj.en);

  /* ------------------------------- helpers -------------------------------- */

  function norm(s) {
    return String(s || '')
      .trim()
      .toLowerCase()
      .replace(/[.,!?;:'"`’“”。，！？；：]/g, '')
      .replace(/\s+/g, ' ');
  }

  /** Levenshtein distance capped at 2 — a typo should not feel like a fail. */
  function dist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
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
    return dp[a.length][b.length];
  }

  function hintFor(word) {
    const clean = String(word || '').trim();
    if (clean.length <= 2) return clean.slice(0, 1) + '·';
    return clean[0] + ' ' + '·'.repeat(Math.min(12, clean.length - 1));
  }

  function poolFor(deckId) {
    const decks =
      deckId === 'all'
        ? window.Store.data.decks
        : window.Store.data.decks.filter((d) => d.id === deckId);
    return window.Quiz.poolFrom(decks);
  }

  /* -------------------------------- pick ---------------------------------- */

  function pickView(el) {
    const P = window.Programs.scenario;
    const runs = P.runs().slice(0, 5);
    const S = window.Store;

    el.innerHTML = `
      <section class="scen">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('scen.eyebrow')}</div>
            <h1>${t('scen.title')}</h1>
            <div class="sub">${t('scen.subtitle')}</div>
          </div>
          <div class="chip" style="height:34px">${icon('users', 15)} ${t('scen.played', { n: P.runs().length })}</div>
        </div>

        <div class="setup-row">
          <span class="setup-row__label">${t('scen.deck')}</span>
          <div class="chips" id="scen-deck">
            <button class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('scen.allDecks')}</button>
            ${S.data.decks
              .map(
                (d) => `
              <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">${esc(S.deckTitle(d))}</button>`,
              )
              .join('')}
          </div>
        </div>

        <div class="scen-grid">
          ${SCENES.map((s) => {
            const best = P.best(s.id);
            const meta = pick(s);
            return `
              <button class="scen-card" data-scene="${s.id}">
                <span class="scen-card__ic">${icon(s.icon, 20)}</span>
                <span class="scen-card__body">
                  <span class="scen-card__name">${esc(meta.name)}</span>
                  <span class="scen-card__setting">${esc(meta.setting)}</span>
                  <span class="scen-card__meta">${s.lines.length} ${t('scen.turns')}${best ? ` · ${t('scen.best', { n: best })}` : ''}</span>
                </span>
                <span class="scen-card__go">${icon('arrowRight', 15)}</span>
              </button>`;
          }).join('')}
        </div>

        <div class="grid-2" style="margin-top:16px">
          <div class="card">
            <div class="card__head"><span class="card__title">${t('scen.howTitle')}</span></div>
            <ol class="boot-how__list">
              <li>${t('scen.how1')}</li>
              <li>${t('scen.how2')}</li>
              <li>${t('scen.how3')}</li>
            </ol>
          </div>
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('scen.recent')}</span>
              <span class="card__hint">${runs.length ? '' : t('scen.noRuns')}</span>
            </div>
            ${
              runs.length
                ? runs
                    .map((r) => {
                      const scene = SCENES.find((s) => s.id === r.sceneId);
                      return `<div class="scen-run">
                  <span>${esc(scene ? pick(scene).name : r.sceneId)}</span>
                  <span class="card__hint">${r.correct}/${r.total}</span>
                  <span class="pill ${r.accuracy >= 80 ? 'is-live' : ''}">${r.accuracy}%</span>
                  <span class="card__hint">${window.UI.fmtDate(new Date(r.at), { month: 'short', day: 'numeric' })}</span>
                </div>`;
                    })
                    .join('')
                : `<p class="card__hint">${t('scen.noRunsHint')}</p>`
            }
          </div>
        </div>
      </section>`;

    const chips = el.querySelector('#scen-deck');
    chips.onclick = (e) => {
      const b = e.target.closest('[data-deck]');
      if (!b) return;
      st.deckId = b.dataset.deck;
      chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
    };

    el.querySelectorAll('[data-scene]').forEach((b) => {
      b.onclick = () => {
        const scene = SCENES.find((s) => s.id === b.dataset.scene);
        const pool = poolFor(st.deckId);
        if (pool.length < 3) {
          window.UI.toast(t('scen.notEnough'));
          return;
        }
        const cards = window.Quiz.shuffle(pool.slice()).slice(0, scene.lines.length);
        Object.assign(st, {
          phase: 'run',
          sceneId: scene.id,
          cards,
          index: 0,
          correct: 0,
          step: 'ask',
          lastRight: false,
          lastAnswer: '',
          results: [],
        });
        render(el);
      };
    });
  }

  /* --------------------------------- run ---------------------------------- */

  function runView(el) {
    const scene = SCENES.find((s) => s.id === st.sceneId);
    const meta = pick(scene);
    const card = st.cards[st.index];
    if (!card) {
      finish(el);
      return;
    }
    const line = pick(scene.lines[st.index]);

    el.innerHTML = `
      <section class="scen scen--run">
        <div class="page-head">
          <div>
            <button class="linkbtn" id="scen-quit">${icon('arrowLeft', 13)} ${t('scen.backScenes')}</button>
            <h1 style="margin-top:8px">${esc(meta.name)}</h1>
            <div class="sub">${esc(meta.setting)}</div>
          </div>
          <div class="chip" style="height:34px">${t('scen.turnOf', { n: st.index + 1, total: st.cards.length })}</div>
        </div>

        <div class="scen-stage">
          <div class="scen-bubble scen-bubble--npc">
            <span class="scen-bubble__who">${t('scen.them')}</span>
            <span class="scen-bubble__text">${esc(line)}</span>
          </div>

          ${
            st.step === 'feedback'
              ? `
            <div class="scen-bubble scen-bubble--you ${st.lastRight ? 'is-right' : 'is-wrong'}">
              <span class="scen-bubble__who">${t('scen.you')}</span>
              <span class="scen-bubble__text">${esc(st.lastAnswer || '—')}</span>
            </div>
            <div class="scen-feedback ${st.lastRight ? 'is-right' : 'is-wrong'}">
              ${st.lastRight ? icon('check', 15) + ' ' + t('scen.right') : icon('close', 15) + ' ' + t('scen.wrong', { a: card.front })}
            </div>`
              : `
            <div class="scen-task">
              <span class="scen-task__label">${t('scen.sayIt')}</span>
              <span class="scen-task__meaning">${esc(card.back)}</span>
              ${window.Prefs.mod('scenario', 'hint') === false ? '' : `<span class="scen-task__hint">${hintFor(card.front)}</span>`}
            </div>
            <div class="scen-input">
              <input class="input" id="scen-answer" autocomplete="off" spellcheck="false"
                placeholder="${t('scen.typePlaceholder')}" />
              <button class="btn btn--primary" id="scen-submit">${t('scen.say')} ${icon('arrowRight', 14)}</button>
            </div>
            <button class="linkbtn" id="scen-skip">${t('scen.skip')}</button>`
          }
        </div>

        <div class="scen-progress">
          ${st.cards.map((_, i) => `<span class="scen-dot ${i < st.index ? 'is-done' : i === st.index ? 'is-now' : ''}"></span>`).join('')}
        </div>
        <p class="card__hint" style="text-align:center;margin-top:10px">${t('scen.frameNote')}</p>
      </section>`;

    el.querySelector('#scen-quit').onclick = () => {
      st.phase = 'pick';
      render(el);
    };

    if (st.step === 'feedback') {
      const advance = () => {
        st.index += 1;
        st.step = 'ask';
        if (st.index >= st.cards.length) {
          finish(el);
          return;
        }
        render(el);
      };
      const tmr = setTimeout(advance, st.lastRight ? 750 : 1500);
      const host = el.querySelector('.scen-stage');
      host.onclick = () => {
        clearTimeout(tmr);
        advance();
      };
      document.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          clearTimeout(tmr);
          advance();
        }
      };
      return;
    }

    const input = el.querySelector('#scen-answer');
    if (input) {
      input.focus();
      input.onkeydown = (e) => {
        if (e.key === 'Enter') submit(el);
      };
    }
    el.querySelector('#scen-submit').onclick = () => submit(el);
    el.querySelector('#scen-skip').onclick = () => grade(el, false, '');
  }

  function submit(el) {
    const input = el.querySelector('#scen-answer');
    if (!input) return;
    const value = input.value;
    const card = st.cards[st.index];
    const strict = window.Prefs.mod('scenario', 'strict') === true;
    const ok =
      norm(value) === norm(card.front) ||
      (!strict && norm(card.front).length > 4 && dist(norm(value), norm(card.front)) <= 1);
    grade(el, ok, value.trim());
  }

  function grade(el, ok, answer) {
    const card = st.cards[st.index];
    st.step = 'feedback';
    st.lastRight = ok;
    st.lastAnswer = answer || '—';
    st.results.push({ cardId: card.id, right: ok });
    if (ok) st.correct += 1;
    window.SRS.grade(card, ok ? 'good' : 'again');
    window.Store.recordReview(1);
    render(el);
  }

  /* -------------------------------- finish -------------------------------- */

  /** Record the run once, then hand over to the summary view. */
  function finish(el) {
    if (st.phase !== 'done') {
      window.Programs.scenario.record({
        sceneId: st.sceneId,
        deckId: st.deckId,
        correct: st.correct,
        total: st.cards.length,
      });
      st.phase = 'done';
      window.chime && window.chime();
    }
    doneView(el);
  }

  function doneView(el) {
    const scene = SCENES.find((s) => s.id === st.sceneId);
    const total = st.cards.length;
    const accuracy = total ? Math.round((st.correct / total) * 100) : 0;
    document.onkeydown = null;

    el.innerHTML = `
      <section class="scen">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('scen.eyebrow')}</div>
            <h1>${t('scen.doneTitle', { name: pick(scene).name })}</h1>
            <div class="sub">${t('scen.doneSub', { c: st.correct, total })}</div>
          </div>
        </div>

        <div class="card scen-done">
          <div class="scen-done__score">${accuracy}<small>%</small></div>
          <div class="mastery-track" style="height:8px"><div class="mastery-fill" style="width:${accuracy}%"></div></div>
          <div class="scen-transcript">
            ${st.cards
              .map((c, i) => {
                const r = st.results[i];
                const right = r && r.right;
                return `<div class="scen-transcript__row ${right ? 'is-right' : 'is-wrong'}">
                  <span class="scen-transcript__i">${right ? icon('check', 12) : icon('close', 12)}</span>
                  <span class="scen-transcript__front">${esc(c.front)}</span>
                  <span class="card__hint">${esc(c.back)}</span>
                </div>`;
              })
              .join('')}
          </div>
          <p class="card__hint">${t('scen.doneHint')}</p>
          <div class="boot-report__actions">
            <button class="btn btn--primary" id="scen-again">${icon('refresh', 15)} ${t('scen.again')}</button>
            <button class="btn btn--soft" id="scen-list">${t('scen.backScenes')}</button>
          </div>
        </div>
      </section>`;

    el.querySelector('#scen-again').onclick = () => {
      st.phase = 'pick';
      render(el);
      const card = el.querySelector(`[data-scene="${st.sceneId}"]`);
      if (card) card.click();
    };
    el.querySelector('#scen-list').onclick = () => {
      st.phase = 'pick';
      render(el);
    };
  }

  /* --------------------------------- entry -------------------------------- */

  function render(el) {
    document.onkeydown = null;
    if (st.phase === 'run') runView(el);
    else if (st.phase === 'done') doneView(el);
    else pickView(el);
  }

  window.Luma.define({
    id: 'scenario',
    group: 'practice',
    surface: 'hidden',
    icon: 'users',
    order: 60,
    status: 'live',
    phase: 2,
    capabilities: ['scenario'],
    mount(el) {
      st.phase = 'pick';
      render(el);
    },
    unmount() {
      document.onkeydown = null;
      st.phase = 'pick';
    },
  });
})();
