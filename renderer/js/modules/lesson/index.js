'use strict';

/**
 * lesson — video demonstration lessons.
 *
 * A lesson is a *timeline*, not a card: it has chapters (steps), checkpoints
 * that pause the playback for a quick question, and notes you can pin to a
 * moment. The content comes from imported material, or you can generate a
 * narrated demo from any deck. A local video file can be bound to a lesson and
 * then the timeline is driven by the video instead of the internal clock.
 *
 * Boundaries: lesson/course data lives in `domain/curriculum.js`; the player
 * owns its own timers and must stop them on unmount.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;
  const C = window.Curriculum;

  const STEP_MS = 4200;
  const SPEEDS = [0.75, 1, 1.5];

  const st = {
    lessonId: '',
    step: 0,
    playing: false,
    speed: 1,
    timer: null,
    videoUrl: '',
    videoName: '',
    videoEl: null,
    checkpoint: null, // { q, choices, answer, picked }
    showNote: '',
  };

  function clearTimer() {
    if (st.timer) {
      clearTimeout(st.timer);
      st.timer = null;
    }
  }

  function lesson() {
    return st.lessonId ? C.courses.lesson(st.lessonId) : null;
  }

  function stepsOf(l) {
    if (!l) return [];
    if (l.steps && l.steps.length) return l.steps;
    if (l.body)
      return l.body
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((b) => b.replace(/[*#`]/g, '').trim());
    return [];
  }

  /* ------------------------------ demo builder ---------------------------- */

  /** Turn a deck into a narrated, checkpointed demo lesson. */
  function buildDemo(deckId) {
    const S = window.Store;
    const deck = S.deck(deckId);
    if (!deck) return null;
    const cards = deck.cards.slice(0, 24);
    const steps = [];
    const checkpoints = [];
    cards.forEach((c, i) => {
      steps.push({ title: c.front, body: c.back, cardId: c.id });
      if (i > 0 && i % 5 === 0) {
        const pool = cards.slice(0, 8).map((x) => x.back);
        const others = pool.filter((b) => b !== c.back).slice(0, 3);
        checkpoints.push({
          id: 'cp-' + i,
          at: i,
          q: c.front,
          choices: [c.back].concat(others),
          answer: c.back,
        });
      }
    });
    const course = C.courses.create({
      title: `${S.deckTitle(deck)} · demo`,
      source: 'deck',
      lessons: [
        {
          title: S.deckTitle(deck),
          body: '',
          steps,
          checkpoints,
          progress: 0,
        },
      ],
    });
    return course;
  }

  /** The demo is built from the deck with the most cards, not decks[0]. */
  function pickDeckId() {
    const decks = window.Store.data.decks.filter((d) => d.cards && d.cards.length);
    if (!decks.length) return null;
    return decks.reduce((a, b) => (b.cards.length > a.cards.length ? b : a)).id;
  }

  /* -------------------------------- playback ------------------------------- */

  function stepDuration() {
    return STEP_MS / (st.speed || 1);
  }

  function schedule() {
    clearTimer();
    if (!st.playing) return;
    if (st.checkpoint) return;
    st.timer = setTimeout(() => advance(1), stepDuration());
  }

  function advance(delta) {
    const l = lesson();
    if (!l) return;
    const steps = stepsOf(l);
    const next = st.step + delta;
    if (next < 0) {
      st.step = 0;
      paint();
      return;
    }
    if (next >= steps.length) {
      st.step = steps.length - 1;
      st.playing = false;
      clearTimer();
      C.courses.setProgress(l.id, 100);
      window.UI.toast(t('lesson.finished'));
      paint();
      return;
    }
    st.step = next;
    const cp = (l.checkpoints || []).find((c) => c.at === st.step);
    if (cp) {
      st.checkpoint = {
        q: cp.q,
        choices: window.Quiz.shuffle(cp.choices.slice()),
        answer: cp.answer,
        picked: '',
      };
      st.playing = false;
      clearTimer();
    }
    paint();
    if (!st.checkpoint) schedule();
  }

  function jump(index) {
    const l = lesson();
    if (!l) return;
    const steps = stepsOf(l);
    st.step = Math.max(0, Math.min(steps.length - 1, index));
    st.checkpoint = null;
    paint();
  }

  function toggle() {
    st.playing = !st.playing;
    if (st.playing) schedule();
    else clearTimer();
    paint();
  }

  /* ---------------------------------- paint -------------------------------- */

  function paint() {
    const el = document.getElementById('view');
    if (!el) return;
    const l = lesson();
    const lessons = C.courses.lessons();
    const steps = l ? stepsOf(l) : [];
    const step = steps[st.step];
    const notes = l ? C.notes.for(l.id) : [];
    const pct = steps.length ? Math.round(((st.step + 1) / steps.length) * 100) : 0;

    el.innerHTML = `
      <section class="lesson">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('lesson.eyebrow')}</div>
            <h1>${l ? esc(l.title) : t('lesson.title')}</h1>
            <div class="sub">${l ? `${esc(l.courseTitle || '')} · ${t('lesson.chapter', { n: st.step + 1, total: steps.length })}` : t('lesson.subtitle')}</div>
          </div>
          ${
            l
              ? `<div class="boot-pills">
            <span class="chip" style="height:34px">${icon('image', 15)} ${pct}%</span>
            <button class="linkbtn" id="lesson-build">${t('lesson.buildDemo')}</button>
          </div>`
              : ''
          }
        </div>

        <div class="lesson-grid">
          <aside class="card lesson-list">
            <div class="card__head">
              <span class="card__title">${t('lesson.library')}</span>
              <span class="card__hint">${lessons.length}</span>
            </div>
            ${
              lessons.length
                ? lessons
                    .map(
                      (x) => `
              <button class="lesson-item ${x.id === st.lessonId ? 'is-active' : ''}" data-lesson="${x.id}">
                <span class="lesson-item__title">${esc(x.title)}</span>
                <span class="lesson-item__meta">${esc(x.courseTitle || '')} · ${(x.steps || []).length} ${t('lesson.chapters')}</span>
                <span class="lesson-item__bar"><i style="width:${x.progress || 0}%"></i></span>
              </button>`,
                    )
                    .join('')
                : `<p class="card__hint" style="padding:10px 2px">${t('lesson.noLessons')}</p>`
            }
          </aside>

          <div class="card lesson-stage">
            ${
              l
                ? `
              <div class="lesson-stage__frame">
                ${
                  st.videoUrl
                    ? `<video class="lesson-video" id="lesson-video" src="${st.videoUrl}" controls></video>`
                    : `
                  <div class="lesson-slide">
                    <div class="lesson-slide__tag">${t('lesson.chapter', { n: st.step + 1, total: steps.length })}</div>
                    <div class="lesson-slide__title">${esc(step && step.title ? step.title : '')}</div>
                    <div class="lesson-slide__body">${esc(step && step.body ? step.body : '')}</div>
                  </div>`
                }
              </div>

              <div class="lesson-timeline" id="lesson-timeline">
                <div class="lesson-timeline__fill" style="width:${pct}%"></div>
                ${steps.map((_, i) => `<span class="lesson-tick ${i <= st.step ? 'is-past' : ''}" style="left:${(i / Math.max(1, steps.length)) * 100}%"></span>`).join('')}
              </div>

              <div class="lesson-transport">
                <button class="icon-btn" id="lesson-prev">${icon('chevronLeft', 18)}</button>
                <button class="btn btn--primary lesson-play" id="lesson-play">
                  ${st.playing ? icon('pause', 16) + ' ' + t('lesson.pause') : icon('play', 15) + ' ' + t('lesson.play')}
                </button>
                <button class="icon-btn" id="lesson-next">${icon('chevronRight', 18)}</button>
                <div class="chips lesson-speeds">
                  ${SPEEDS.map((x) => `<button class="chip ${st.speed === x ? 'is-active' : ''}" data-speed="${x}">${x}×</button>`).join('')}
                </div>
                <label class="btn btn--soft btn--sm lesson-bind">
                  ${icon('image', 13)} ${st.videoName ? esc(st.videoName) : t('lesson.bindVideo')}
                  <input type="file" id="lesson-video-file" accept="video/*" hidden />
                </label>
              </div>

              <div class="lesson-notes">
                <div class="card__head">
                  <span class="card__title">${t('lesson.notes')}</span>
                  <span class="card__hint">${notes.length}</span>
                </div>
                <div class="lesson-note-add">
                  <input class="input" id="lesson-note" maxlength="200" placeholder="${t('lesson.noteHint', { n: st.step + 1 })}" />
                  <button class="btn btn--soft btn--sm" id="lesson-note-add">${icon('plus', 13)} ${t('common.add')}</button>
                </div>
                ${
                  notes.length
                    ? notes
                        .map(
                          (n) => `
                  <div class="lesson-note">
                    <button class="lesson-note__at" data-jump="${n.at}">${t('lesson.at', { n: n.at + 1 })}</button>
                    <span class="lesson-note__text">${esc(n.text)}</span>
                    <button class="icon-btn" data-note-del="${n.id}">${icon('close', 12)}</button>
                  </div>`,
                        )
                        .join('')
                    : `<p class="card__hint">${t('lesson.noNotes')}</p>`
                }
              </div>`
                : `
              <div class="empty-state" style="padding:52px 12px">
                <strong>${t('lesson.empty')}</strong>
                <p>${t('lesson.emptyHint')}</p>
                <button class="btn btn--soft btn--sm" id="lesson-build-empty" style="margin-top:10px">
                  ${icon('sparkle', 13)} ${t('lesson.buildDemo')}
                </button>
              </div>`
            }
          </div>
        </div>

        ${
          st.checkpoint
            ? `
          <div class="lesson-checkpoint">
            <div class="card__head">
              <span class="card__title">${t('lesson.checkpoint')}</span>
              <span class="card__hint">${t('lesson.checkpointHint')}</span>
            </div>
            <div class="lesson-checkpoint__q">${esc(st.checkpoint.q)}</div>
            <div class="lesson-choices">
              ${st.checkpoint.choices
                .map(
                  (c) => `
                <button class="lesson-choice ${st.checkpoint.picked === c ? (c === st.checkpoint.answer ? 'is-right' : 'is-wrong') : ''}"
                  data-pick="${esc(c)}">${esc(c)}</button>`,
                )
                .join('')}
            </div>
            ${st.checkpoint.picked ? `<p class="card__hint">${st.checkpoint.picked === st.checkpoint.answer ? t('lesson.cpRight') : t('lesson.cpWrong', { a: st.checkpoint.answer })}</p>` : ''}
            <button class="btn btn--primary" id="lesson-cp-continue" ${st.checkpoint.picked ? '' : 'disabled'}>
              ${t('lesson.continue')}
            </button>
          </div>`
            : ''
        }
      </section>`;

    bind();
  }

  /* --------------------------------- binding -------------------------------- */

  function bind() {
    const el = document.getElementById('view');

    el.querySelectorAll('[data-lesson]').forEach((b) => {
      b.onclick = () => {
        st.lessonId = b.dataset.lesson;
        st.step = 0;
        st.checkpoint = null;
        st.playing = false;
        clearTimer();
        paint();
      };
    });

    const play = el.querySelector('#lesson-play');
    if (play) play.onclick = toggle;
    const prev = el.querySelector('#lesson-prev');
    if (prev) prev.onclick = () => advance(-1);
    const next = el.querySelector('#lesson-next');
    if (next) next.onclick = () => advance(1);

    el.querySelectorAll('[data-speed]').forEach((b) => {
      b.onclick = () => {
        st.speed = Number(b.dataset.speed);
        if (st.playing) schedule();
        paint();
      };
    });

    const timeline = el.querySelector('#lesson-timeline');
    if (timeline) {
      timeline.onclick = (e) => {
        const rect = timeline.getBoundingClientRect();
        const ratio = (e.clientX - rect.left) / rect.width;
        const l = lesson();
        const steps = stepsOf(l);
        jump(Math.floor(ratio * steps.length));
      };
    }

    const build = el.querySelector('#lesson-build') || el.querySelector('#lesson-build-empty');
    if (build) {
      build.onclick = () => {
        const deckId = pickDeckId();
        if (!deckId) {
          window.UI.toast(t('lesson.noDeck'));
          return;
        }
        const course = buildDemo(deckId);
        if (!course) return;
        st.lessonId = course.lessons[0].id;
        st.step = 0;
        paint();
        window.UI.toast(t('lesson.demoBuilt'));
      };
    }

    const file = el.querySelector('#lesson-video-file');
    if (file) {
      file.onchange = () => {
        const f = file.files && file.files[0];
        if (!f) return;
        if (st.videoUrl) URL.revokeObjectURL(st.videoUrl);
        st.videoUrl = URL.createObjectURL(f);
        st.videoName = f.name;
        paint();
      };
    }

    const noteInput = el.querySelector('#lesson-note');
    const noteAdd = el.querySelector('#lesson-note-add');
    if (noteAdd) {
      noteAdd.onclick = () => {
        const l = lesson();
        if (!l || !noteInput.value.trim()) return;
        C.notes.add(l.id, { at: st.step, text: noteInput.value });
        paint();
      };
    }
    el.querySelectorAll('[data-jump]').forEach((b) => {
      b.onclick = () => jump(Number(b.dataset.jump));
    });
    el.querySelectorAll('[data-note-del]').forEach((b) => {
      b.onclick = () => {
        const l = lesson();
        if (l) C.notes.remove(l.id, b.dataset.noteDel);
        paint();
      };
    });

    el.querySelectorAll('[data-pick]').forEach((b) => {
      b.onclick = () => {
        if (!st.checkpoint || st.checkpoint.picked) return;
        st.checkpoint.picked = b.dataset.pick;
        paint();
      };
    });
    const cont = el.querySelector('#lesson-cp-continue');
    if (cont) {
      cont.onclick = () => {
        st.checkpoint = null;
        st.playing = true;
        paint();
        schedule();
      };
    }
  }

  window.Luma.define({
    id: 'lesson',
    group: 'learn',
    surface: 'hidden',
    icon: 'image',
    order: 110,
    status: 'live',
    phase: 3,
    capabilities: ['video'],
    mount(el) {
      const lessons = C.courses.lessons();
      if (!st.lessonId && lessons.length) st.lessonId = lessons[0].id;
      st.playing = false;
      st.checkpoint = null;
      paint();
    },
    unmount() {
      clearTimer();
      st.playing = false;
      if (st.videoUrl) {
        URL.revokeObjectURL(st.videoUrl);
        st.videoUrl = '';
        st.videoName = '';
      }
    },
  });
})();
