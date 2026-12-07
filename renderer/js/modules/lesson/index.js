'use strict';

/**
 * lesson — video demonstration lessons.
 *
 * Two things live here, and they answer the same question ("show me this
 * properly, not as cards"):
 *
 *   1. The studio: pick a deck or a course chapter, and the main process
 *      renders a real MP4 with ffmpeg — photo backdrop, slow zoom, the words
 *      on screen, optional narration from the system voices. Rendering takes
 *      seconds, so the studio owns a progress bar and refuses a second job.
 *   2. The player: the finished film plays here, and the history below it is
 *      the same library the renderer writes into (`userData/videos`).
 *
 * When nothing is playing, the stage falls back to the chapter outline — the
 * timeline with checkpoints and pinned notes that this module had before. That
 * is the reading mode, not a second product: same chapters, same notes.
 *
 * Boundaries: content comes from `window.Store` (cards), `window.CourseData`
 * (bundled courses) or `db:courses` (the MySQL mirror); the ffmpeg call is a
 * single IPC request, and every path stays in the main process.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;
  const C = window.Curriculum;

  const STEP_MS = 4200;
  const SPEEDS = [0.75, 1, 1.5];
  const COUNTS = [4, 6, 10];

  const st = {
    /* ---- studio ---- */
    tab: 'words',
    deckId: '',
    count: 6,
    courseKey: '',
    chapterIndex: 0,
    voice: true,
    background: 'lecture',
    status: null,
    courses: [],
    courseSource: 'local', // 'db' | 'local'
    busy: false,
    progress: null, // { pct, stage, index, total }
    error: '',
    download: null, // ffmpeg installer state from the main process
    ffmpegMissing: false,

    /* ---- library ---- */
    items: [],
    currentId: '',

    /* ---- outline (reading mode) ---- */
    lessonId: '',
    step: 0,
    playing: false,
    speed: 1,
    timer: null,
    checkpoint: null,
    /** The checkpoint ids this visit has already answered. */
    answered: new Set(),
  };

  let root = null;
  let listeners = null;
  let offProgress = null;
  let offFfmpeg = null;
  let booted = false;
  /** Set while a cancelled download's last chunks are still arriving. */
  let dlCancelling = false;

  const hasDesktopVideo = () => Boolean(window.luma && window.luma.video);

  /* ------------------------------- helpers -------------------------------- */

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

  const currentItem = () => st.items.find((item) => item.id === st.currentId) || null;

  const clock = (seconds) => {
    const total = Math.max(0, Math.round(seconds || 0));
    const m = Math.floor(total / 60);
    const s = String(total % 60).padStart(2, '0');
    return m + ':' + s;
  };

  const mb = (bytes) =>
    bytes > 1048576
      ? (bytes / 1048576).toFixed(1) + ' MB'
      : Math.round((bytes || 0) / 1024) + ' KB';

  /* ------------------------------- content -------------------------------- */

  /** One deck per page-load default: the biggest deck is the useful one. */
  function defaultDeckId() {
    const decks = (window.Store.data.decks || []).filter((deck) => deck.cards && deck.cards.length);
    if (!decks.length) return '';
    return decks.reduce((a, b) => (b.cards.length > a.cards.length ? b : a)).id;
  }

  /** Bundled courses, in the shape the picker and the scene builder want. */
  function localCourses() {
    const all = (window.CourseData && window.CourseData.courses) || [];
    // Lessons follow the shelf: editions in the current UI language first, then
    // the rest, so a chapter never becomes unreachable by switching language.
    const lang = (window.I18N && window.I18N.lang) || 'zh';
    const here = all.filter((c) => (c.lang || 'zh') === lang);
    const list = here.concat(all.filter((c) => (c.lang || 'zh') !== lang));
    return list.map((course) => ({
      id: course.id,
      title: course.title,
      level: course.level || '',
      chapters: (course.chapters || []).map((chapter, index) => ({
        id: chapter.id,
        ordinal: index + 1,
        title: chapter.title,
        intro: chapter.lead || '',
        lines: chapterLines(chapter.blocks || [], chapter.takeaways || []),
      })),
    }));
  }

  /** The same extraction the main process does for database rows. */
  function chapterLines(blocks, takeaways) {
    const strip = (text) =>
      String(text || '')
        .replace(/\*\*/g, '')
        .replace(/==/g, '')
        .replace(/`/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const out = [];
    for (const block of blocks) {
      if (!block || out.length >= 3) break;
      if (block.t !== 'p' && block.t !== 'h') continue;
      const text = strip(block.text);
      if (text) out.push(text.length > 90 ? text.slice(0, 88) + '…' : text);
    }
    for (const item of takeaways) {
      if (out.length >= 5) break;
      const text = strip(item);
      if (text) out.push(text.length > 90 ? text.slice(0, 88) + '…' : text);
    }
    return out;
  }

  const currentCourse = () =>
    st.courses.find((course) => course.id === st.courseKey) || st.courses[0] || null;

  const currentChapter = () => {
    const course = currentCourse();
    if (!course || !course.chapters.length) return null;
    return course.chapters[Math.min(st.chapterIndex, course.chapters.length - 1)];
  };

  /** A heading out of a sentence: its first clause, or its first 18 glyphs. */
  function headingOf(line) {
    const text = String(line || '').trim();
    const cut = text.split(/[，。；：,.;:]/)[0];
    const head = cut.length >= 4 ? cut : text;
    return head.length > 20 ? head.slice(0, 19) + '…' : head;
  }

  function wordsPayload() {
    const deck = window.Store.deck(st.deckId);
    if (!deck) return null;
    const pool = (deck.cards || []).slice();
    // Weak cards first: a video is a review tool before it is a showcase.
    pool.sort((a, b) =>
      window.SRS.isWeak(a) === window.SRS.isWeak(b) ? 0 : window.SRS.isWeak(a) ? -1 : 1,
    );
    const cards = pool.slice(0, st.count);
    if (!cards.length) return null;
    const deckTitle = window.Store.deckTitle(deck);
    const scenes = [
      {
        kicker: deckTitle,
        title: t('lesson.video.wordsCover', { n: cards.length }),
        body: t('lesson.video.wordsCoverBody'),
        foot: t('lesson.video.wordsFoot', { n: cards.length }),
        speak: deckTitle,
        seconds: 5,
      },
    ].concat(
      cards.map((card, index) => ({
        kicker: card.phonetic ? '/' + card.phonetic + '/' : '',
        title: card.front,
        body: card.back,
        foot: t('lesson.video.index', { n: index + 1, total: cards.length }),
        speak: card.front,
        seconds: 4.2,
      })),
    );
    return {
      kind: 'words',
      title: deckTitle + ' · ' + t('lesson.video.wordsTitle', { n: cards.length }),
      subtitle: deckTitle,
      size: '720p',
      voice: st.voice,
      background: st.background,
      scenes,
    };
  }

  function chapterPayload() {
    const course = currentCourse();
    const chapter = currentChapter();
    if (!course || !chapter) return null;
    const lines = chapter.lines || [];
    const scenes = [
      {
        kicker: course.title,
        title: chapter.title,
        body: chapter.intro || '',
        foot: t('lesson.video.chapterFoot', { n: chapter.ordinal }),
        speak: chapter.title,
        seconds: 8,
      },
    ];
    lines.slice(0, 4).forEach((line, index) => {
      const heading = headingOf(line);
      scenes.push({
        kicker: t('lesson.video.point', { n: index + 1 }),
        title: heading,
        body: heading.length < line.length - 2 ? line : '',
        foot: t('lesson.video.chapterFoot', { n: chapter.ordinal }),
        speak: line,
        seconds: line.length > 60 ? 8.5 : 7,
      });
    });
    return {
      kind: 'chapter',
      title: course.title + ' · ' + chapter.title,
      subtitle: course.title,
      size: '720p',
      voice: st.voice,
      background: st.background,
      scenes,
    };
  }

  const payloadFor = () => (st.tab === 'words' ? wordsPayload() : chapterPayload());

  function estimate() {
    const payload = payloadFor();
    if (!payload) return { scenes: 0, seconds: 0 };
    return {
      scenes: payload.scenes.length,
      seconds: payload.scenes.reduce((sum, scene) => sum + scene.seconds, 0),
    };
  }

  /* ---------------------------------- data -------------------------------- */

  async function loadStatus() {
    if (!hasDesktopVideo()) {
      st.ffmpegMissing = true;
      return;
    }
    try {
      const res = await window.luma.video.status();
      st.status = res && res.ok ? res : null;
      if (res && res.download) st.download = res.download;
      st.ffmpegMissing = !(res && res.ok && res.ffmpeg && res.ffmpeg.ok);
      if (res && res.busy && res.busy.running) {
        st.busy = true;
        st.progress = { pct: 0, stage: 'scene', index: 0, total: res.busy.scenes || 0 };
      }
    } catch {
      // No bridge (a renderer-only harness, or a main process without the
      // channel): the page still has to open, it just cannot render.
      st.status = null;
      st.ffmpegMissing = true;
    }
  }

  async function loadLibrary() {
    if (!hasDesktopVideo()) return;
    try {
      const res = await window.luma.video.list();
      if (res && res.ok) st.items = res.items || [];
      if (!st.currentId && st.items.length) st.currentId = st.items[0].id;
    } catch {
      st.items = [];
    }
  }

  async function loadCourses() {
    let dbCourses = [];
    let connected = false;
    if (window.luma && window.luma.db) {
      try {
        const res = await window.luma.db.courses();
        if (res && res.ok && res.connected && Array.isArray(res.courses) && res.courses.length) {
          dbCourses = res.courses;
          connected = true;
        }
      } catch {
        /* a dead server must not break the page */
      }
    }
    st.courses = connected ? dbCourses : localCourses();
    st.courseSource = connected ? 'db' : 'local';
    if (!st.courses.some((course) => course.id === st.courseKey)) {
      st.courseKey = st.courses.length ? st.courses[0].id : '';
      st.chapterIndex = 0;
    }
  }

  async function boot() {
    if (!st.deckId) st.deckId = defaultDeckId();
    const lessons = C.courses.lessons();
    if (!st.lessonId && lessons.length) st.lessonId = lessons[0].id;
    await Promise.all([loadStatus(), loadLibrary(), loadCourses()]);
    // A burst that finished while the page was closed still belongs on screen.
    if (st.items.length && !st.currentId) st.currentId = st.items[0].id;
  }

  /* --------------------------------- views -------------------------------- */

  function ffmpegVersion() {
    // "ffmpeg version 9.0.2-essentials_build-www.gyan.dev" → "9.0.2"
    const raw = /ffmpeg version (\S+)/i.exec(
      (st.status && st.status.ffmpeg && st.status.ffmpeg.version) || '',
    );
    return raw ? raw[1].split('-')[0] : '';
  }

  /** Three states: found (green), downloading (amber with %), missing (a button). */
  function ffmpegChip() {
    const d = st.download || {};
    if (d.running) {
      return `<button type="button" class="chip vls-chip is-warn" id="vls-get-ffmpeg">
        ${icon('refresh', 12)} ${t('lesson.video.ffmpeg.chipBusy', { p: d.pct || 0 })}
      </button>`;
    }
    if (st.ffmpegMissing) {
      return `<button type="button" class="chip vls-chip is-warn" id="vls-get-ffmpeg">
        ${icon('download', 12)} ${t('lesson.video.ffmpeg.chipMissing')}
      </button>`;
    }
    return `<span class="chip vls-chip is-ok">${icon('check', 12)} ffmpeg ${esc(
      ffmpegVersion() || t('lesson.video.ffmpeg.chipReady'),
    )}</span>`;
  }

  function statusChips() {
    return `<span class="vls-chip-slot" id="vls-ffmpeg-slot">${ffmpegChip()}</span>
      <span class="chip vls-chip">${icon('book', 12)} ${
        st.courseSource === 'db' ? t('lesson.video.sourceDb') : t('lesson.video.sourceLocal')
      }</span>`;
  }

  function stageHtml() {
    const item = currentItem();
    if (item && item.url) {
      return `
        <div class="vls-frame">
          <video class="vls-video" id="vls-video" src="${esc(item.url)}" controls playsinline
            poster="${esc(item.posterUrl || '')}"></video>
          <div class="vls-frame__badge">${icon('play', 13)} ${esc(item.kind === 'words' ? t('lesson.video.kindWords') : t('lesson.video.kindChapter'))}</div>
        </div>`;
    }
    const l = lesson();
    const steps = stepsOf(l);
    const step = steps[st.step];
    if (!l || !step) {
      return `
        <div class="vls-frame vls-frame--empty">
          <span class="vls-frame__icon">${icon('image', 30)}</span>
          <strong>${t('lesson.empty')}</strong>
          <p>${t('lesson.emptyHint')}</p>
        </div>`;
    }
    const pct = steps.length ? Math.round(((st.step + 1) / steps.length) * 100) : 0;
    return `
      <div class="vls-frame vls-frame--slide">
        <div class="lesson-slide">
          <div class="lesson-slide__tag">${t('lesson.chapter', { n: st.step + 1, total: steps.length })}</div>
          <div class="lesson-slide__title">${esc(step.title || l.title || '')}</div>
          <div class="lesson-slide__body">${esc(step.body || t('lesson.video.slideEmpty'))}</div>
        </div>
        <div class="vls-overlay">
          <div class="lesson-timeline" id="lesson-timeline">
            <div class="lesson-timeline__fill" style="width:${pct}%"></div>
            ${steps
              .map(
                (_, i) =>
                  `<span class="lesson-tick ${i <= st.step ? 'is-past' : ''}" style="left:${(i / Math.max(1, steps.length)) * 100}%"></span>`,
              )
              .join('')}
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
          </div>
        </div>
      </div>`;
  }

  function stageBarHtml() {
    const item = currentItem();
    if (!item) {
      return `<div class="vls-under">
        <span class="vls-under__hint">${t('lesson.video.outlineHint')}</span>
      </div>`;
    }
    return `<div class="vls-under">
      <div class="vls-under__meta">
        <strong>${esc(item.title)}</strong>
        <span>${clock(item.seconds)} · ${item.scenes} ${t('lesson.video.scenes')} · ${item.width}×${item.height} · ${mb(item.size)}</span>
      </div>
      <div class="vls-under__actions">
        <button class="btn btn--soft btn--sm" data-video-download="${item.id}">${icon('download', 13)} ${t('lesson.video.download')}</button>
        <button class="btn btn--ghost btn--sm" data-video-reveal="${item.id}">${icon('image', 13)} ${t('lesson.video.reveal')}</button>
      </div>
    </div>`;
  }

  function genPanelHtml() {
    const size = estimate();
    const deckId = st.deckId;
    const course = currentCourse();
    const chapter = currentChapter();
    const running = st.busy;
    const progress = st.progress || { pct: 0, stage: 'prepare' };

    return `
      <aside class="card vls-gen" id="vls-gen">
        <div class="card__head">
          <span class="card__title">${t('lesson.video.studio')}</span>
          <span class="card__hint">${st.voice ? t('lesson.video.voiceOn') : t('lesson.video.voiceOff')}</span>
        </div>

        <div class="chips vls-tabs" role="tablist">
          <button class="chip ${st.tab === 'words' ? 'is-active' : ''}" data-tab="words">
            ${icon('book', 12)} ${t('lesson.video.tabWords')}
          </button>
          <button class="chip ${st.tab === 'chapter' ? 'is-active' : ''}" data-tab="chapter">
            ${icon('layers', 12)} ${t('lesson.video.tabChapter')}
          </button>
        </div>

        ${
          st.tab === 'words'
            ? `
          <label class="vls-field">
            <span>${t('lesson.video.deck')}</span>
            <select class="input" id="vls-deck">
              ${(window.Store.data.decks || [])
                .filter((deck) => deck.cards && deck.cards.length)
                .map(
                  (deck) =>
                    `<option value="${esc(deck.id)}" ${deck.id === deckId ? 'selected' : ''}>${esc(window.Store.deckTitle(deck))} · ${deck.cards.length}</option>`,
                )
                .join('')}
            </select>
          </label>
          <div class="vls-field">
            <span>${t('lesson.video.count')}</span>
            <div class="chips">
              ${COUNTS.map(
                (n) =>
                  `<button class="chip ${st.count === n ? 'is-active' : ''}" data-count="${n}">${t('lesson.words', { n })}</button>`,
              ).join('')}
            </div>
          </div>`
            : `
          <label class="vls-field">
            <span>${t('lesson.video.course')}</span>
            <select class="input" id="vls-course">
              ${st.courses
                .map(
                  (item) =>
                    `<option value="${esc(item.id)}" ${item.id === st.courseKey ? 'selected' : ''}>${esc(item.title)}</option>`,
                )
                .join('')}
            </select>
          </label>
          <label class="vls-field">
            <span>${t('lesson.video.chapterPick')}</span>
            <select class="input" id="vls-chapter">
              ${((course && course.chapters) || [])
                .map(
                  (item, index) =>
                    `<option value="${index}" ${index === st.chapterIndex ? 'selected' : ''}>${esc(item.title)}</option>`,
                )
                .join('')}
            </select>
          </label>`
        }

        <div class="vls-field">
          <span>${t('lesson.video.backdrop')}</span>
          <div class="chips">
            ${['lecture', 'studio', 'notes', 'dark']
              .map(
                (key) =>
                  `<button class="chip vls-bg ${st.background === key ? 'is-active' : ''}" data-bg="${key}" aria-label="${esc(t('lesson.video.bg.' + key))}">
                    <i class="vls-bg__dot" data-dot="${key}"></i>${t('lesson.video.bg.' + key)}
                  </button>`,
              )
              .join('')}
          </div>
        </div>

        <label class="vls-switch">
          <input type="checkbox" id="vls-voice" ${st.voice ? 'checked' : ''} />
          <span>${t('lesson.video.voice')}</span>
          <em>${t('lesson.video.voiceHint')}</em>
        </label>

        <p class="vls-est">${t('lesson.video.estimate', { n: size.scenes, s: Math.round(size.seconds) })}</p>

        <div class="vls-progress" id="vls-progress" data-state="${running ? 'run' : st.error ? 'error' : 'idle'}">
          ${
            running
              ? `<div class="vls-bar"><i style="width:${progress.pct || 0}%"></i></div>
                 <div class="vls-progress__meta">
                   <span>${t('lesson.video.stage.' + (progress.stage || 'prepare'))}${
                     progress.total
                       ? ' · ' +
                         Math.min(progress.index || 1, progress.total) +
                         '/' +
                         progress.total
                       : ''
                   }</span>
                   <strong>${Math.round(progress.pct || 0)}%</strong>
                 </div>`
              : st.error
                ? `<p class="vls-error">${esc(st.error)}</p>`
                : `<p class="vls-idle">${t('lesson.video.idle')}</p>`
          }
        </div>

        <div class="vls-actions">
          ${
            running
              ? `<button class="btn btn--soft btn--block" id="vls-cancel">${icon('close', 14)} ${t('lesson.video.cancel')}</button>`
              : `<button class="btn btn--primary btn--block" id="vls-generate" ${
                  st.ffmpegMissing || !size.scenes ? 'disabled' : ''
                }>${icon('sparkle', 15)} ${t('lesson.video.generate')}</button>`
          }
        </div>
        ${
          st.ffmpegMissing
            ? `<p class="vls-hint">${t('lesson.video.noFfmpegHint')} <code>npm run fetch:ffmpeg</code></p>`
            : ''
        }
        ${
          chapter && st.tab === 'chapter'
            ? `<p class="vls-hint">${t('lesson.video.chapterHint', { n: chapter.lines.length })}</p>`
            : ''
        }
      </aside>`;
  }

  function outlineHtml() {
    const lessons = C.courses.lessons();
    return `
      <section class="card vls-outline">
        <div class="card__head">
          <span class="card__title">${t('lesson.library')}</span>
          <button class="linkbtn" id="lesson-build">${icon('sparkle', 12)} ${t('lesson.buildDemo')}</button>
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
      </section>`;
  }

  function notesHtml() {
    const l = lesson();
    const notes = l ? C.notes.for(l.id) : [];
    return `
      <section class="card vls-notes">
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
      </section>`;
  }

  function historyHtml() {
    if (!st.items.length) {
      return `<section class="card vls-history">
        <div class="card__head">
          <span class="card__title">${t('lesson.video.history')}</span>
          <span class="card__hint">0</span>
        </div>
        <p class="vls-history__empty">${t('lesson.video.historyEmpty')}</p>
      </section>`;
    }
    return `<section class="card vls-history">
      <div class="card__head">
        <span class="card__title">${t('lesson.video.history')}</span>
        <span class="card__hint">${st.items.length} · ${t('lesson.video.historyHint')}</span>
      </div>
      <div class="vls-history__grid">
        ${st.items
          .map(
            (item) => `
          <article class="vls-card ${item.id === st.currentId ? 'is-active' : ''}" data-video-play="${item.id}">
            <div class="vls-card__poster" ${item.posterUrl ? `style="background-image:url('${esc(item.posterUrl)}')"` : ''}>
              <span class="vls-card__play">${icon('play', 16)}</span>
              <span class="vls-card__time">${clock(item.seconds)}</span>
            </div>
            <div class="vls-card__body">
              <strong title="${esc(item.title)}">${esc(item.title)}</strong>
              <span>${item.scenes} ${t('lesson.video.scenes')} · ${esc(item.width + '×' + item.height)} · ${
                item.voice ? t('lesson.video.voiceOn') : t('lesson.video.voiceOff')
              }</span>
              <span>${window.UI.fmtDate(new Date(item.createdAt), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div class="vls-card__tools">
              <button class="icon-btn" data-video-download="${item.id}" title="${t('lesson.video.download')}">${icon('download', 14)}</button>
              <button class="icon-btn" data-video-remove="${item.id}" title="${t('lesson.video.delete')}">${icon('trash', 14)}</button>
            </div>
          </article>`,
          )
          .join('')}
      </div>
    </section>`;
  }

  function checkpointHtml() {
    if (!st.checkpoint) return '';
    const cp = st.checkpoint;
    return `
      <div class="lesson-checkpoint">
        <div class="card__head">
          <span class="card__title">${t('lesson.checkpoint')}</span>
          <span class="card__hint">${t('lesson.checkpointHint')}</span>
        </div>
        <div class="lesson-checkpoint__q">${esc(cp.q)}</div>
        <div class="lesson-choices">
          ${cp.choices
            .map(
              (c) =>
                `<button class="lesson-choice ${cp.picked === c ? (c === cp.answer ? 'is-right' : 'is-wrong') : ''}" data-pick="${esc(c)}">${esc(c)}</button>`,
            )
            .join('')}
        </div>
        ${cp.picked ? `<p class="card__hint">${cp.picked === cp.answer ? t('lesson.cpRight') : t('lesson.cpWrong', { a: cp.answer })}</p>` : ''}
        <button class="btn btn--primary" id="lesson-cp-continue" ${cp.picked ? '' : 'disabled'}>${t('lesson.continue')}</button>
      </div>`;
  }

  function paint() {
    if (!root) return;
    const l = lesson();
    const steps = stepsOf(l);
    const item = currentItem();
    root.innerHTML = `
      <section class="vls" data-bg="${st.background}">
        <div class="page-head vls-head">
          <div>
            <div class="eyebrow">${t('lesson.eyebrow')}</div>
            <h1>${item ? esc(item.title) : l ? esc(l.title) : t('lesson.title')}</h1>
            <div class="sub">${
              item
                ? `${clock(item.seconds)} · ${item.scenes} ${t('lesson.video.scenes')} · ${esc(item.width + '×' + item.height)}`
                : l
                  ? `${esc(l.courseTitle || '')} · ${t('lesson.chapter', { n: st.step + 1, total: steps.length })}`
                  : t('lesson.subtitle')
            }</div>
          </div>
          <div class="vls-chips">${statusChips()}</div>
        </div>

        <div class="vls-hero">
          <div class="vls-stage">
            ${stageHtml()}
            ${stageBarHtml()}
            ${historyHtml()}
          </div>
          ${genPanelHtml()}
        </div>

        ${checkpointHtml()}

        <div class="vls-body">
          ${outlineHtml()}
          ${notesHtml()}
        </div>
      </section>`;
    bind();
  }

  /** Only the progress block changes while a render runs — no full repaint. */
  function paintProgress() {
    if (!root) return;
    const host = root.querySelector('#vls-progress');
    if (!host) return;
    const progress = st.progress || { pct: 0, stage: 'prepare' };
    host.dataset.state = st.busy ? 'run' : st.error ? 'error' : 'idle';
    if (st.busy) {
      host.innerHTML = `<div class="vls-bar"><i style="width:${progress.pct || 0}%"></i></div>
        <div class="vls-progress__meta">
          <span>${t('lesson.video.stage.' + (progress.stage || 'prepare'))}${
            progress.total
              ? ' · ' + Math.min(progress.index || 1, progress.total) + '/' + progress.total
              : ''
          }</span>
          <strong>${Math.round(progress.pct || 0)}%</strong>
        </div>`;
    } else if (st.error) {
      host.innerHTML = `<p class="vls-error">${esc(st.error)}</p>`;
    } else {
      host.innerHTML = `<p class="vls-idle">${t('lesson.video.idle')}</p>`;
    }
    const actions = root.querySelector('.vls-actions');
    if (actions) {
      actions.innerHTML = st.busy
        ? `<button class="btn btn--soft btn--block" id="vls-cancel">${icon('close', 14)} ${t('lesson.video.cancel')}</button>`
        : `<button class="btn btn--primary btn--block" id="vls-generate" ${
            st.ffmpegMissing ? 'disabled' : ''
          }>${icon('sparkle', 15)} ${t('lesson.video.generate')}</button>`;
      bindActions(actions);
    }
  }

  /* -------------------------------- actions ------------------------------- */

  function bindActions(scope) {
    const gen = scope.querySelector('#vls-generate');
    if (gen) gen.onclick = generate;
    const cancel = scope.querySelector('#vls-cancel');
    if (cancel) cancel.onclick = cancelRender;
  }

  async function generate() {
    // The button is disabled while busy, but a double click can still arrive
    // between two paints — the flag is the real guard.
    if (st.busy) return;
    const payload = payloadFor();
    if (!payload || !payload.scenes.length) {
      window.UI.toast(t('lesson.video.err.EMPTY'));
      return;
    }
    if (!hasDesktopVideo()) {
      window.UI.toast(t('lesson.video.err.NO_FFMPEG'));
      return;
    }
    st.busy = true;
    st.error = '';
    st.progress = { pct: 0, stage: 'prepare', index: 0, total: payload.scenes.length };
    paint();
    let res = null;
    try {
      res = await window.luma.video.render(payload);
    } catch (err) {
      res = { ok: false, code: 'VIDEO_FAILED', error: String(err && err.message) };
    }
    if (!res || !res.ok) {
      st.busy = false;
      st.error = errorText(res && res.code, res && res.error);
      paint();
      return;
    }
  }

  async function cancelRender() {
    if (!hasDesktopVideo()) return;
    try {
      await window.luma.video.cancel();
    } catch {
      /* the job may already be over */
    }
    st.busy = false;
    st.progress = null;
    paint();
  }

  function errorText(code, detail) {
    const known = t('lesson.video.err.' + (code || 'VIDEO_FAILED'));
    return known && !known.startsWith('lesson.')
      ? known
      : detail || t('lesson.video.err.VIDEO_FAILED');
  }

  async function playItem(id) {
    st.currentId = id;
    st.playing = false;
    clearTimer();
    paint();
  }

  async function downloadItem(id) {
    if (!hasDesktopVideo()) return;
    let res = null;
    try {
      res = await window.luma.video.download(id);
    } catch (err) {
      res = { ok: false, code: 'VIDEO_FAILED', error: String(err && err.message) };
    }
    if (res && res.ok) window.UI.toast(t('lesson.video.saved'));
    else if (res && !res.canceled) window.UI.toast(errorText(res.code, res.error));
  }

  /** Deleting a film also deletes its files — ask first, it is not undoable. */
  function removeItem(id) {
    if (!hasDesktopVideo()) return;
    const item = st.items.find((x) => x.id === id);
    window.UI.modal({
      title: t('lesson.video.delete'),
      body: `<p class="card__hint">${esc(t('lesson.video.deleteAsk', { t: (item && item.title) || '' }))}</p>`,
      actions: [
        { id: 'cancel', label: t('common.cancel'), variant: 'ghost' },
        { id: 'delete', label: t('lesson.video.delete'), variant: 'primary' },
      ],
    });
    const host = document.getElementById('modal-root');
    const confirm = host.querySelector('[data-act="delete"]');
    if (confirm) {
      confirm.onclick = async () => {
        host.classList.remove('is-open');
        let res = null;
        try {
          res = await window.luma.video.remove(id);
        } catch {
          res = null;
        }
        if (!res || !res.ok) return;
        st.items = res.items || [];
        if (st.currentId === id) st.currentId = st.items.length ? st.items[0].id : '';
        paint();
        window.UI.toast(t('lesson.video.deleted'));
      };
    }
  }

  /* ------------------------------ ffmpeg setup ----------------------------- */

  function dlBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
    return Math.round(n / 1024) + ' KB';
  }

  const dlReady = (d) =>
    Boolean(
      d && (d.installed || (st.status && st.status.download && st.status.download.installed)),
    );

  /**
   * The installer dialog body. It is re-rendered from `st.download` on every
   * progress tick, so opening the dialog mid-download shows the live bar —
   * the job itself lives in the main process and survives closing the modal.
   */
  function dlBodyHtml() {
    const d = st.download || {};
    const dir = (st.status && st.status.download && st.status.download.dir) || d.dir || '';
    const actions = [];

    if (d.running) {
      const extracting = d.stage === 'extract';
      return `<div class="vls-dl" data-state="run">
        <p class="vls-dl__lead">${extracting ? t('lesson.video.ffmpeg.extracting') : t('lesson.video.ffmpeg.downloading')}</p>
        <div class="vls-bar"><i style="width:${Math.min(100, Math.round(d.pct || 0))}%"></i></div>
        <div class="vls-progress__meta">
          <span>${d.total ? dlBytes(d.received) + ' / ' + dlBytes(d.total) : dlBytes(d.received)}</span>
          <strong>${Math.round(d.pct || 0)}%</strong>
        </div>
        <div class="vls-dl__actions">
          <button type="button" class="btn btn--soft btn--sm" id="vls-dl-cancel">
            ${icon('close', 13)} ${t('lesson.video.ffmpeg.cancel')}
          </button>
        </div>
      </div>`;
    }

    if (d.stage === 'done' || dlReady(d)) {
      return `<div class="vls-dl" data-state="done">
        <p class="vls-dl__lead vls-dl__lead--ok">${icon('check', 14)} ${t('lesson.video.ffmpeg.done')}</p>
        <p class="vls-dl__path">${esc(dir)}</p>
        <div class="vls-dl__actions">
          <button type="button" class="btn btn--soft btn--sm" id="vls-dl-reveal">
            ${icon('image', 13)} ${t('lesson.video.ffmpeg.reveal')}
          </button>
        </div>
      </div>`;
    }

    if (d.stage === 'error' || d.stage === 'cancelled') {
      const message =
        d.stage === 'cancelled'
          ? t('lesson.video.ffmpeg.cancelled')
          : t('lesson.video.ffmpeg.error', { e: d.error || '' });
      actions.push(
        `<button type="button" class="btn btn--primary btn--sm" id="vls-dl-start">
          ${icon('refresh', 13)} ${t('lesson.video.ffmpeg.retry')}
        </button>`,
      );
      return `<div class="vls-dl" data-state="error">
        <p class="vls-dl__lead vls-dl__lead--bad">${esc(message)}</p>
        <div class="vls-dl__actions">${actions.join('')}</div>
      </div>`;
    }

    return `<div class="vls-dl" data-state="intro">
      <p class="vls-dl__lead">${t('lesson.video.ffmpeg.intro')}</p>
      <p class="vls-dl__path">${t('lesson.video.ffmpeg.target', { dir: esc(dir) })}</p>
      <p class="vls-dl__hint">${t('lesson.video.ffmpeg.hint')}</p>
      <div class="vls-dl__actions">
        <button type="button" class="btn btn--primary btn--sm" id="vls-dl-start">
          ${icon('download', 13)} ${t('lesson.video.ffmpeg.start')}
        </button>
      </div>
    </div>`;
  }

  function bindDl() {
    const host = document.getElementById('modal-root');
    if (!host) return;
    const start = host.querySelector('#vls-dl-start');
    if (start) start.onclick = startFfmpegDownload;
    const cancel = host.querySelector('#vls-dl-cancel');
    if (cancel)
      cancel.onclick = (event) => {
        event.stopPropagation();
        dlCancelling = true;
        window.luma.video.ffmpegCancel();
        st.download = Object.assign({}, st.download, { running: false, stage: 'cancelled' });
        paintDl();
        updateFfmpegSlot();
      };
    const reveal = host.querySelector('#vls-dl-reveal');
    if (reveal) reveal.onclick = () => window.luma.video.ffmpegReveal();
  }

  function paintDl() {
    const host = document.getElementById('modal-root');
    if (!host || !host.classList.contains('is-open')) return;
    const body = host.querySelector('.modal__body');
    if (!body) return;
    body.innerHTML = dlBodyHtml();
    bindDl();
  }

  function openFfmpegDialog() {
    window.UI.modal({
      title: t('lesson.video.ffmpeg.title'),
      body: dlBodyHtml(),
      actions: [{ id: 'close', label: t('common.close'), variant: 'ghost' }],
    });
    bindDl();
  }

  async function startFfmpegDownload() {
    if (!hasDesktopVideo()) return;
    st.download = {
      running: true,
      stage: 'download',
      pct: 0,
      received: 0,
      total: 0,
      dir: st.download && st.download.dir,
    };
    paintDl();
    updateFfmpegSlot();
    let res = null;
    try {
      res = await window.luma.video.ffmpegDownload();
    } catch (err) {
      res = { ok: false, error: String(err && err.message) };
    }
    if (!res || !res.ok) {
      st.download = Object.assign({}, st.download, {
        running: false,
        stage: 'error',
        error: (res && res.error) || '',
      });
      paintDl();
      updateFfmpegSlot();
    }
  }

  /** A repaint of the chip only — the rest of the page must not remount. */
  function updateFfmpegSlot() {
    if (!root) return;
    const slot = root.querySelector('#vls-ffmpeg-slot');
    if (!slot) return;
    slot.innerHTML = ffmpegChip();
    const button = slot.querySelector('#vls-get-ffmpeg');
    if (button) button.onclick = openFfmpegDialog;
  }

  function onFfmpegProgress(patch) {
    if (!patch) return;
    // A cancel already won: drop the chunk that was in flight when it landed,
    // and keep dropping until a new download starts.
    if (patch.stage === 'download' && dlCancelling) return;
    if (patch.stage === 'cancelled') dlCancelling = true;
    else if (patch.stage === 'error' || patch.stage === 'done') dlCancelling = false;
    st.download = patch;
    if (patch.stage === 'done') {
      st.ffmpegMissing = false;
      loadStatus().then(() => {
        updateFfmpegSlot();
        paintDl();
      });
      return;
    }
    if (patch.stage === 'error' || patch.stage === 'cancelled') {
      updateFfmpegSlot();
      paintDl();
      return;
    }
    updateFfmpegSlot();
    paintDl();
  }

  /* -------------------------------- outline ------------------------------- */

  function stepDuration() {
    return STEP_MS / (st.speed || 1);
  }

  function schedule() {
    clearTimer();
    if (!st.playing || st.checkpoint) return;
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
    enterCheckpoint(l);
    paint();
    if (!st.checkpoint) schedule();
  }

  /**
   * Fire the checkpoint that belongs to the current step, once.
   *
   * `advance()` used to be the only place that looked a checkpoint up, so a
   * question on the first step — or on a step the learner jumps to — was never
   * asked. Imported courses put their questions wherever the author wrote
   * them, so landing on a step has to ask as well. An answered question is not
   * asked again, and a checkpoint without choices is left alone instead of
   * breaking the player.
   */
  function enterCheckpoint(l) {
    if (st.checkpoint || !l) return;
    const cp = (l.checkpoints || []).find((c) => c.at === st.step);
    if (!cp || !Array.isArray(cp.choices) || !cp.choices.length) return;
    // A checkpoint written by hand may carry no id; its step is then the
    // identity, so two questions in one lesson are still two questions.
    const id = cp.id || `at-${cp.at}`;
    if (st.answered.has(id)) return;
    st.checkpoint = {
      id,
      q: cp.q,
      choices: window.Quiz.shuffle(cp.choices.slice()),
      answer: cp.answer,
      picked: '',
    };
    st.playing = false;
    clearTimer();
  }

  function jump(index) {
    const l = lesson();
    if (!l) return;
    const steps = stepsOf(l);
    st.step = Math.max(0, Math.min(steps.length - 1, index));
    st.checkpoint = null;
    enterCheckpoint(l);
    paint();
  }

  function toggle() {
    st.playing = !st.playing;
    if (st.playing) schedule();
    else clearTimer();
    paint();
  }

  /** Turn a deck into a checkpointed outline — the reading half of a demo. */
  function buildDemo() {
    const deckId = st.deckId || defaultDeckId();
    const deck = window.Store.deck(deckId);
    if (!deck) {
      window.UI.toast(t('lesson.noDeck'));
      return;
    }
    const cards = deck.cards.slice(0, 24);
    const steps = cards.map((card) => ({ title: card.front, body: card.back, cardId: card.id }));
    const checkpoints = [];
    cards.forEach((card, i) => {
      if (i > 0 && i % 5 === 0) {
        const others = cards
          .slice(0, 8)
          .map((x) => x.back)
          .filter((b) => b !== card.back)
          .slice(0, 3);
        checkpoints.push({
          id: 'cp-' + i,
          at: i,
          q: card.front,
          choices: [card.back].concat(others),
          answer: card.back,
        });
      }
    });
    const course = C.courses.create({
      title: `${window.Store.deckTitle(deck)} · demo`,
      source: 'deck',
      lessons: [{ title: window.Store.deckTitle(deck), body: '', steps, checkpoints, progress: 0 }],
    });
    if (!course) return;
    st.lessonId = course.lessons[0].id;
    st.step = 0;
    st.checkpoint = null;
    st.answered = new Set();
    st.currentId = '';
    paint();
    window.UI.toast(t('lesson.demoBuilt'));
  }

  /* -------------------------------- binding ------------------------------- */

  function bind() {
    const el = root;
    if (!el) return;

    el.querySelectorAll('[data-tab]').forEach((button) => {
      button.onclick = () => {
        st.tab = button.dataset.tab;
        st.error = '';
        paint();
      };
    });
    el.querySelectorAll('[data-count]').forEach((button) => {
      button.onclick = () => {
        st.count = Number(button.dataset.count);
        paint();
      };
    });
    el.querySelectorAll('[data-bg]').forEach((button) => {
      button.onclick = () => {
        if (!button.dataset.bg) return;
        st.background = button.dataset.bg;
        paint();
      };
    });
    const deck = el.querySelector('#vls-deck');
    if (deck)
      deck.onchange = () => {
        st.deckId = deck.value;
        paint();
      };
    const course = el.querySelector('#vls-course');
    if (course)
      course.onchange = () => {
        st.courseKey = course.value;
        st.chapterIndex = 0;
        paint();
      };
    const chapter = el.querySelector('#vls-chapter');
    if (chapter)
      chapter.onchange = () => {
        st.chapterIndex = Number(chapter.value);
        paint();
      };
    const voice = el.querySelector('#vls-voice');
    if (voice)
      voice.onchange = () => {
        st.voice = voice.checked;
        paint();
      };

    bindActions(el);

    const getFfmpeg = el.querySelector('#vls-get-ffmpeg');
    if (getFfmpeg) getFfmpeg.onclick = openFfmpegDialog;

    el.querySelectorAll('[data-video-play]').forEach((card) => {
      card.onclick = (event) => {
        if (event.target.closest('[data-video-download],[data-video-remove]')) return;
        playItem(card.dataset.videoPlay);
      };
    });
    el.querySelectorAll('[data-video-download]').forEach((button) => {
      button.onclick = (event) => {
        event.stopPropagation();
        downloadItem(button.dataset.videoDownload);
      };
    });
    el.querySelectorAll('[data-video-reveal]').forEach((button) => {
      button.onclick = () => window.luma.video.reveal(button.dataset.videoReveal);
    });
    el.querySelectorAll('[data-video-remove]').forEach((button) => {
      button.onclick = (event) => {
        event.stopPropagation();
        removeItem(button.dataset.videoRemove);
      };
    });

    el.querySelectorAll('[data-lesson]').forEach((button) => {
      button.onclick = () => {
        st.lessonId = button.dataset.lesson;
        st.step = 0;
        st.checkpoint = null;
        st.answered = new Set();
        st.playing = false;
        st.currentId = '';
        clearTimer();
        enterCheckpoint(lesson());
        paint();
      };
    });

    const play = el.querySelector('#lesson-play');
    if (play) play.onclick = toggle;
    const prev = el.querySelector('#lesson-prev');
    if (prev) prev.onclick = () => advance(-1);
    const next = el.querySelector('#lesson-next');
    if (next) next.onclick = () => advance(1);
    el.querySelectorAll('[data-speed]').forEach((button) => {
      button.onclick = () => {
        st.speed = Number(button.dataset.speed);
        if (st.playing) schedule();
        paint();
      };
    });

    const timeline = el.querySelector('#lesson-timeline');
    if (timeline) {
      timeline.onclick = (event) => {
        const rect = timeline.getBoundingClientRect();
        const ratio = (event.clientX - rect.left) / rect.width;
        const steps = stepsOf(lesson());
        jump(Math.floor(ratio * steps.length));
      };
    }

    const build = el.querySelector('#lesson-build');
    if (build) build.onclick = buildDemo;

    const noteAdd = el.querySelector('#lesson-note-add');
    if (noteAdd) {
      noteAdd.onclick = () => {
        const input = el.querySelector('#lesson-note');
        const l = lesson();
        if (!l || !input.value.trim()) return;
        C.notes.add(l.id, { at: st.step, text: input.value });
        paint();
      };
    }
    el.querySelectorAll('[data-jump]').forEach((button) => {
      button.onclick = () => jump(Number(button.dataset.jump));
    });
    el.querySelectorAll('[data-note-del]').forEach((button) => {
      button.onclick = () => {
        const l = lesson();
        if (l) C.notes.remove(l.id, button.dataset.noteDel);
        paint();
      };
    });

    el.querySelectorAll('[data-pick]').forEach((button) => {
      button.onclick = () => {
        if (!st.checkpoint || st.checkpoint.picked) return;
        st.checkpoint.picked = button.dataset.pick;
        paint();
      };
    });
    const cont = el.querySelector('#lesson-cp-continue');
    if (cont) {
      cont.onclick = () => {
        if (st.checkpoint) st.answered.add(st.checkpoint.id);
        st.checkpoint = null;
        st.playing = true;
        paint();
        schedule();
      };
    }
  }

  /* --------------------------------- mount -------------------------------- */

  function onProgress(patch) {
    if (!patch || !patch.jobId) return;
    if (!st.busy && patch.stage !== 'done') return;
    if (patch.stage === 'done') {
      st.busy = false;
      st.progress = { pct: 100, stage: 'done', index: patch.total, total: patch.total };
      st.error = '';
      // The event carries the library row, not the playable one: `url` and
      // `posterUrl` are added when the list is read back. Re-read it, then
      // point the stage at the new film.
      const fresh = patch.item && patch.item.id;
      loadLibrary().then(() => {
        if (fresh) st.currentId = fresh;
        paint();
        window.UI.toast(t('lesson.video.done'));
      });
      return;
    }
    if (patch.stage === 'error') {
      st.busy = false;
      st.progress = null;
      st.error = patch.error || t('lesson.video.err.VIDEO_FAILED');
      paint();
      return;
    }
    if (patch.stage === 'cancelled') return;
    st.progress = {
      pct: patch.pct || 0,
      stage: patch.stage || 'scene',
      index: patch.index || 0,
      total: patch.total || 0,
    };
    paintProgress();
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
      root = el;
      if (listeners) listeners.abort();
      listeners = new AbortController();
      st.playing = false;
      st.checkpoint = null;
      clearTimer();

      if (!booted) {
        booted = true;
        if (hasDesktopVideo()) {
          offProgress = window.luma.video.onProgress(onProgress);
          if (typeof window.luma.video.onFfmpegProgress === 'function') {
            offFfmpeg = window.luma.video.onFfmpegProgress(onFfmpegProgress);
          }
        }
        paint();
        boot().then(() => paint());
        return;
      }
      // language / theme repaint: keep the playing item and the job state.
      paint();
    },
    unmount() {
      clearTimer();
      st.playing = false;
      if (listeners) listeners.abort();
      listeners = null;
      root = null;
      if (offProgress) {
        offProgress();
        offProgress = null;
      }
      if (offFfmpeg) {
        offFfmpeg();
        offFfmpeg = null;
      }
      // A render started here keeps running in the main process; coming back
      // re-reads the status and the library, so nothing is lost.
      booted = false;
    },
  });
})();
