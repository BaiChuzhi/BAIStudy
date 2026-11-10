'use strict';

/**
 * live — a live classroom session.
 *
 * The difference from every other mode: this one *runs*. A session has a live
 * clock, an agenda, a whiteboard the teacher writes on while the transcript
 * fills up, a poll in the middle, and a Q&A queue at the end. You are in a
 * class, not in a drill.
 *
 * The teacher is a local, rule-based host (no model, no network) — it reads
 * the same cards you are learning and writes them on the board. The UI says so
 * plainly; the roadmap for a real model lives in the catalog.
 *
 * Boundary: session records go to `Curriculum.sessions`; the whiteboard and
 * timers are local to this module and must be torn down on unmount.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;
  const C = window.Curriculum;

  const SEGMENT_MS = 8000; // fallback; Studio owns the real pacing

  const st = {
    phase: 'setup', // setup | live | done
    deckId: 'all',
    segments: [],
    idx: 0,
    timer: null,
    startedAt: 0,
    elapsed: 0,
    stage: 'opening', // opening | teach | poll | qa | closing
    transcript: [],
    poll: null,
    qa: [],
    summary: null,
    writing: 0, // whiteboard reveal progress 0..1
    raf: null,
  };

  function clearTimer() {
    if (st.timer) {
      clearTimeout(st.timer);
      st.timer = null;
    }
    if (st.raf) {
      cancelAnimationFrame(st.raf);
      st.raf = null;
    }
  }

  /* ------------------------------- teacher -------------------------------- */

  /** The host is rule based: it can only speak about cards it can find. */
  function replyTo(question) {
    const q = String(question || '')
      .trim()
      .toLowerCase();
    if (!q) return t('live.teacherIdle');
    const pool = window.Quiz.poolFrom(window.Store.data.decks);
    const hit = pool.find(
      (c) =>
        c.front.toLowerCase().includes(q) ||
        String(c.back || '')
          .toLowerCase()
          .includes(q),
    );
    if (hit) return t('live.teacherAbout', { w: hit.front, m: hit.back });
    const near = pool.find((c) =>
      c.back
        .toLowerCase()
        .split(/[,，;；]/)
        .some((part) => part.trim() && q.includes(part.trim())),
    );
    if (near) return t('live.teacherAbout', { w: near.front, m: near.back });
    return t('live.teacherUnknown');
  }

  function push(role, text) {
    st.transcript.push({ role, text, at: Date.now() - st.startedAt });
    const box = document.getElementById('live-transcript');
    if (box) box.scrollTop = box.scrollHeight;
  }

  /* ------------------------------- whiteboard ------------------------------ */

  function drawBoard() {
    const canvas = document.getElementById('live-board');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle =
      getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#fff';
    ctx.fillRect(0, 0, W, H);

    // faint grid, like a real board
    ctx.strokeStyle = 'rgba(120,130,125,0.10)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#9aa39d';
    ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(t('live.board'), 22, 30);

    const done = st.segments.slice(0, st.idx);
    ctx.font = '600 17px "Georgia", serif';
    done.slice(-7).forEach((seg, i) => {
      const y = 74 + i * 26;
      ctx.fillStyle = '#243029';
      ctx.fillText(seg.front, 26, y);
      ctx.font = '400 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#8b938d';
      ctx.fillText(seg.back.slice(0, 46), 210, y);
      ctx.font = '600 17px "Georgia", serif';
    });

    const cur = st.segments[st.idx];
    if (cur && st.stage === 'teach') {
      const y = 74 + Math.min(done.length, 7) * 26 + 12;
      ctx.font = '600 26px "Georgia", serif';
      ctx.fillStyle = '#16241e';
      const full = cur.front;
      const shown = full.slice(0, Math.max(1, Math.round(full.length * st.writing)));
      ctx.fillText(shown, 26, y);
      ctx.font = '400 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#5c6660';
      ctx.fillText(cur.back.slice(0, 60), 26, y + 24);
    }
  }

  function animateWrite() {
    const dur = 900;
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / dur);
      st.writing = k;
      drawBoard();
      if (k < 1 && st.stage === 'teach') st.raf = requestAnimationFrame(step);
    };
    step();
  }

  /* --------------------------------- agenda -------------------------------- */

  const AGENDA = [
    { id: 'opening', label: 'live.aOpening' },
    { id: 'teach', label: 'live.aTeach' },
    { id: 'poll', label: 'live.aPoll' },
    { id: 'qa', label: 'live.aQa' },
    { id: 'closing', label: 'live.aClosing' },
  ];

  function agendaIndex() {
    if (st.stage === 'teach') return 1;
    return AGENDA.findIndex((a) => a.id === st.stage);
  }

  /* -------------------------------- session -------------------------------- */

  function startSession() {
    const S = window.Store;
    const decks =
      st.deckId === 'all' ? S.data.decks : S.data.decks.filter((d) => d.id === st.deckId);
    const pool = window.Quiz.poolFrom(decks);
    st.segments = pool.slice(0, 10).map((c) => ({ cardId: c.id, front: c.front, back: c.back }));
    if (!st.segments.length) {
      window.UI.toast(t('live.noCards'));
      return;
    }

    st.phase = 'live';
    st.idx = 0;
    st.stage = 'opening';
    st.transcript = [];
    st.poll = null;
    st.qa = [];
    st.startedAt = Date.now();
    st.elapsed = 0;
    st.writing = 0;

    push('teacher', t('live.hello'));
    push('teacher', t('live.agendaLine', { n: st.segments.length }));
    render();
    st.timer = setTimeout(() => beginTeach(), 2200);
  }

  function beginTeach() {
    st.stage = 'teach';
    st.writing = 0;
    const seg = st.segments[st.idx];
    if (seg) push('teacher', `${seg.front} — ${seg.back}`);
    render();
    animateWrite();
    st.timer = setTimeout(
      () => {
        st.idx += 1;
        if (st.idx >= st.segments.length) beginPoll();
        else beginTeach();
      },
      Number(window.Prefs.mod('live', 'segmentMs')) || SEGMENT_MS,
    );
  }

  function beginPoll() {
    st.stage = 'poll';
    const pool = window.Quiz.poolFrom(window.Store.data.decks);
    const round = window.Quiz.buildRound(pool, { options: 3 });
    if (!round) {
      beginQa();
      return;
    }
    st.poll = {
      q: round.answer.front,
      choices: window.Quiz.shuffle(round.choices.map((c) => c.back)),
      answer: round.answer.back,
      picked: '',
    };
    push('teacher', t('live.pollAsk'));
    render();
  }

  function beginQa() {
    st.stage = 'qa';
    push('teacher', t('live.qaOpen'));
    render();
  }

  function endSession() {
    clearTimer();
    st.phase = 'done';
    const answered = st.poll && st.poll.picked ? 1 : 0;
    const right = st.poll && st.poll.picked === st.poll.answer ? 1 : 0;
    st.summary = {
      topic:
        st.deckId === 'all'
          ? t('live.allDecks')
          : window.Store.deckTitle(window.Store.deck(st.deckId)) || '',
      segments: st.segments.length,
      minutes: Math.max(1, Math.round((Date.now() - st.startedAt) / 60000)),
      pollRight: right,
      pollAnswered: answered,
      questions: st.qa.slice(),
      transcript: st.transcript.slice(),
    };
    C.sessions.record(st.summary);
    render();
  }

  /* ---------------------------------- view --------------------------------- */

  function setupView() {
    const S = window.Store;
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card__head">
            <span class="card__title">${t('live.setupTitle')}</span>
            <span class="card__hint">${t('live.setupHint')}</span>
          </div>
          <div class="setup-row">
            <span class="setup-row__label">${t('live.topic')}</span>
            <div class="chips" id="live-deck">
              <button class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">${t('live.allDecks')}</button>
              ${S.data.decks
                .map(
                  (d) => `
                <button class="chip ${st.deckId === d.id ? 'is-active' : ''}" data-deck="${d.id}">${esc(S.deckTitle(d))}</button>`,
                )
                .join('')}
            </div>
          </div>
          <button class="btn btn--primary btn--block" id="live-start" style="margin-top:6px">
            ${icon('play', 15)} ${t('live.start')}
          </button>
          <p class="card__hint" style="margin-top:10px">${t('live.localNote')}</p>
        </div>

        <div class="card card--pad-sm">
          <div class="card__head"><span class="card__title">${t('live.agendaTitle')}</span></div>
          <ol class="boot-how__list">
            <li>${t('live.agenda1')}</li>
            <li>${t('live.agenda2')}</li>
            <li>${t('live.agenda3')}</li>
            <li>${t('live.agenda4')}</li>
          </ol>
          ${
            C.sessions.list().length
              ? `
            <div class="card__hint" style="margin:14px 0 6px">${t('live.pastSessions')}</div>
            ${C.sessions
              .list()
              .slice(0, 4)
              .map(
                (s) => `
              <div class="live-history">
                <span>${esc(s.topic || '')}</span>
                <span class="card__hint">${window.UI.fmtDate(new Date(s.startedAt), { month: 'short', day: 'numeric' })} · ${s.segments} ${t('live.words')}</span>
              </div>`,
              )
              .join('')}`
              : ''
          }
        </div>
      </div>`;
  }

  function liveView() {
    const elapsed = Math.floor((Date.now() - st.startedAt) / 1000);
    const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const ss = String(elapsed % 60).padStart(2, '0');
    const stage = agendaIndex();

    return `
      <div class="live-grid">
        <div class="card live-stage-card">
          <div class="live-head">
            <span class="live-dot"></span>
            <span class="live-head__title">${t('live.nowTitle')}</span>
            <span class="live-head__time">${mm}:${ss}</span>
            <button class="linkbtn" id="live-end">${t('live.end')}</button>
          </div>

          <canvas class="live-board" id="live-board" width="760" height="330"></canvas>

          ${
            st.stage === 'poll' && st.poll
              ? `
            <div class="live-poll">
              <div class="live-poll__q">${t('live.pollQ', { q: st.poll.q })}</div>
              <div class="live-poll__choices">
                ${st.poll.choices
                  .map(
                    (c) => `
                  <button class="live-poll__choice ${st.poll.picked === c ? (c === st.poll.answer ? 'is-right' : 'is-wrong') : ''}"
                    data-pick="${esc(c)}">${esc(c)}</button>`,
                  )
                  .join('')}
              </div>
              ${st.poll.picked ? `<p class="card__hint">${st.poll.picked === st.poll.answer ? t('live.pollRight') : t('live.pollWrong', { a: st.poll.answer })}</p>` : ''}
              ${st.poll.picked ? `<button class="btn btn--primary btn--sm" id="live-to-qa">${t('live.toQa')}</button>` : ''}
            </div>`
              : ''
          }

          ${
            st.stage === 'qa'
              ? `
            <div class="live-qa">
              <div class="live-qa__list">
                ${
                  st.qa.length
                    ? st.qa
                        .map(
                          (q) => `
                  <div class="live-qa__row">
                    <span class="live-qa__q">${esc(q.q)}</span>
                    <span class="live-qa__a">${esc(q.a)}</span>
                  </div>`,
                        )
                        .join('')
                    : `<p class="card__hint">${t('live.qaEmpty')}</p>`
                }
              </div>
              <div class="live-qa__add">
                <input class="input" id="live-question" maxlength="120" placeholder="${t('live.qaHint')}" />
                <button class="btn btn--soft btn--sm" id="live-ask">${t('live.ask')}</button>
              </div>
              <button class="btn btn--primary btn--sm" id="live-close">${t('live.closeClass')}</button>
            </div>`
              : ''
          }
        </div>

        <aside class="card live-side">
          <div class="card__head">
            <span class="card__title">${t('live.agendaTitle')}</span>
            <span class="card__hint">${AGENDA[stage] ? t(AGENDA[stage].label) : ''}</span>
          </div>
          <ol class="live-agenda">
            ${AGENDA.map(
              (a, i) => `
              <li class="live-agenda__item ${i === stage ? 'is-now' : i < stage ? 'is-past' : ''}">
                <span class="live-agenda__dot">${i < stage ? icon('check', 11) : i + 1}</span>
                <span>${t(a.label)}</span>
              </li>`,
            ).join('')}
          </ol>

          <div class="card__head" style="margin-top:16px">
            <span class="card__title">${t('live.transcript')}</span>
          </div>
          <div class="live-transcript" id="live-transcript">
            ${st.transcript
              .map(
                (line) => `
              <div class="live-line ${line.role === 'you' ? 'is-you' : 'is-teacher'}">
                <span class="live-line__who">${line.role === 'you' ? t('live.you') : t('live.teacher')}</span>
                <span class="live-line__text">${esc(line.text)}</span>
              </div>`,
              )
              .join('')}
          </div>
        </aside>
      </div>`;
  }

  function doneView() {
    const s = st.summary || {};
    return `
      <div class="card live-done">
        <div class="live-done__seal">${icon('graduation', 26)}</div>
        <h2>${t('live.doneTitle')}</h2>
        <p class="card__hint">${t('live.doneSub', { n: s.segments, m: s.minutes })}</p>
        <div class="live-done__stats">
          <div class="stat"><span class="stat__label">${t('live.statWords')}</span><span class="stat__value">${s.segments}</span></div>
          <div class="stat"><span class="stat__label">${t('live.statPoll')}</span><span class="stat__value">${s.pollRight ? '1' : '0'}<small>/ 1</small></span></div>
          <div class="stat"><span class="stat__label">${t('live.statQa')}</span><span class="stat__value">${(s.questions || []).length}</span></div>
        </div>
        <div class="live-notes-out">
          <div class="card__hint">${t('live.outline')}</div>
          <textarea class="textarea" id="live-out" readonly>${esc(t('live.outlineTemplate', { topic: s.topic, lines: (s.transcript || []).map((l) => '- ' + l.text).join('\n') }))}</textarea>
        </div>
        <div class="boot-report__actions">
          <button class="btn btn--primary" id="live-again">${icon('refresh', 15)} ${t('live.again')}</button>
          <button class="btn btn--soft" id="live-save">${icon('download', 15)} ${t('live.saveNotes')}</button>
        </div>
      </div>`;
  }

  /* --------------------------------- render -------------------------------- */

  function render() {
    const el = document.getElementById('view');
    el.innerHTML = `
      <section class="live">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('live.eyebrow')}</div>
            <h1>${t('live.title')}</h1>
            <div class="sub">${t('live.subtitle')}</div>
          </div>
        </div>
        ${st.phase === 'setup' ? setupView() : st.phase === 'live' ? liveView() : doneView()}
      </section>`;
    bind();
    if (st.phase === 'live') drawBoard();
  }

  function bind() {
    const el = document.getElementById('view');

    const chips = el.querySelector('#live-deck');
    if (chips) {
      chips.onclick = (e) => {
        const b = e.target.closest('[data-deck]');
        if (!b) return;
        st.deckId = b.dataset.deck;
        chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('is-active', x === b));
      };
    }

    const start = el.querySelector('#live-start');
    if (start) start.onclick = startSession;

    const endBtn = el.querySelector('#live-end');
    if (endBtn) endBtn.onclick = endSession;

    el.querySelectorAll('[data-pick]').forEach((b) => {
      b.onclick = () => {
        if (!st.poll || st.poll.picked) return;
        st.poll.picked = b.dataset.pick;
        const card = window.Quiz.poolFrom(window.Store.data.decks).find(
          (c) => c.front === st.poll.q,
        );
        if (card && st.poll.picked === st.poll.answer) window.SRS.grade(card, 'good');
        render();
      };
    });

    const toQa = el.querySelector('#live-to-qa');
    if (toQa) {
      toQa.onclick = () => {
        beginQa();
      };
    }

    const ask = el.querySelector('#live-ask');
    if (ask) {
      const askFn = () => {
        const input = el.querySelector('#live-question');
        const q = input ? input.value.trim() : '';
        if (!q) return;
        const answer = replyTo(q);
        st.qa.push({ q, a: answer });
        push('you', q);
        push('teacher', answer);
        render();
      };
      ask.onclick = askFn;
      const input = el.querySelector('#live-question');
      if (input)
        input.onkeydown = (e) => {
          if (e.key === 'Enter') askFn();
        };
    }

    const close = el.querySelector('#live-close');
    if (close) close.onclick = endSession;

    const again = el.querySelector('#live-again');
    if (again) {
      again.onclick = () => {
        st.phase = 'setup';
        st.summary = null;
        render();
      };
    }

    const save = el.querySelector('#live-save');
    if (save) {
      save.onclick = async () => {
        const out = el.querySelector('#live-out');
        const content = out ? out.value : '';
        const payload = { name: `luma-class-${Date.now()}.md`, content, mime: 'text/markdown' };
        if (window.luma && window.luma.file) {
          const res = await window.luma.file.saveText(payload);
          if (res && res.ok) window.UI.toast(t('imp.saved', { path: res.path }));
          else if (res && res.canceled) window.UI.toast(t('imp.canceled'));
          else window.UI.toast(t('imp.saveFailed'));
          return;
        }
        const a = document.createElement('a');
        a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(content);
        a.download = payload.name;
        a.click();
      };
    }
  }

  window.Luma.define({
    id: 'live',
    group: 'learn',
    surface: 'hidden',
    icon: 'graduation',
    order: 120,
    status: 'live',
    phase: 3,
    capabilities: ['ai-classroom'],
    mount(el) {
      st.phase = 'setup';
      st.summary = null;
      render();
    },
    unmount() {
      clearTimer();
    },
  });
})();
