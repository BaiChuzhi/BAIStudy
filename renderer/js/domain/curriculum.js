'use strict';

/**
 * curriculum.js — the course/content layer.
 *
 * Phase 3 introduced learning modes that are *not* card drills: video lessons,
 * a live classroom, imported course material. They all need the same three
 * things, so they share one model instead of three:
 *
 *   1. parsing external material into a structured draft (courses / lessons /
 *      terms / question-answer pairs) — `parse()`;
 *   2. turning a draft into real objects (cards, lessons) without creating
 *      duplicates — `commit()`;
 *   3. exporting what you already have, so material can leave the app again —
 *      `exportDeck()`, `exportCourse()`.
 *
 * Boundary: no DOM here. The import wizard renders the preview; this module
 * only produces data and reports what changed.
 */
(function () {
  const uid = () => window.Store.uid();
  const now = () => Date.now();

  const save = () => window.Store.save(true);

  /* ------------------------------- storage -------------------------------- */

  const DEFAULTS = {
    courses: [], // { id, title, source, createdAt, lessons: [lesson] }
    notes: {}, // lessonId -> [{ id, at, text, createdAt }]
    sessions: [], // live classroom session logs
    confusions: [], // contrast pairs collected by the 对比辨析 drill
  };

  /**
   * The slice carries no version of its own: the top level `version` in
   * the save file is the single source of truth. A second version would be
   * a second truth that can disagree with the first.
   */

  /* ------------------------------ migration ------------------------------ */

  const NOTE = { id: '', at: 0, text: '', createdAt: 0 };
  const LESSON = { id: '', title: 'Untitled', body: '', steps: [], checkpoints: [], progress: 0 };
  const COURSE = { id: '', title: 'Untitled course', source: 'local', createdAt: 0, lessons: [] };

  /**
   * A stable id for an item that has none. The same save always yields the
   * same id, so migrating a save twice cannot produce two different
   * results (a random id would).
   */
  function legacyId(prefix, index, item) {
    const src = JSON.stringify(item || {});
    let h = 0;
    for (let i = 0; i < src.length; i += 1) h = (h * 31 + src.charCodeAt(i)) | 0;
    return prefix + '-' + index + '-' + (h >>> 0).toString(36);
  }

  /** One note row: a missing field is filled, an existing one is kept. */
  function migrateNote(note, index) {
    const src = note && typeof note === 'object' && !Array.isArray(note) ? note : {};
    const out = Object.assign({}, NOTE, src);
    if (!src.id) out.id = legacyId('note', index, src);
    if (typeof src.text !== 'string') out.text = '';
    out.at = typeof src.at === 'number' ? src.at : 0;
    out.createdAt = typeof src.createdAt === 'number' ? src.createdAt : 0;
    return out;
  }

  /** One lesson: the steps and checkpoints are lists, the rest is scalar. */
  function migrateLesson(lesson, index) {
    const src = lesson && typeof lesson === 'object' && !Array.isArray(lesson) ? lesson : {};
    const out = Object.assign({}, LESSON, src);
    if (!src.id) out.id = legacyId('lesson', index, src);
    if (typeof src.title !== 'string') out.title = 'Untitled';
    if (typeof src.body !== 'string') out.body = '';
    out.steps = Array.isArray(src.steps) ? src.steps.slice() : [];
    out.checkpoints = Array.isArray(src.checkpoints) ? src.checkpoints.slice() : [];
    out.progress = typeof src.progress === 'number' ? src.progress : 0;
    return out;
  }

  /** One course and the lessons inside it. */
  function migrateCourse(course, index) {
    const src = course && typeof course === 'object' && !Array.isArray(course) ? course : {};
    const out = Object.assign({}, COURSE, src);
    if (!src.id) out.id = legacyId('course', index, src);
    if (typeof src.title !== 'string') out.title = 'Untitled course';
    if (typeof src.source !== 'string') out.source = 'local';
    out.createdAt = typeof src.createdAt === 'number' ? src.createdAt : 0;
    out.lessons = (Array.isArray(src.lessons) ? src.lessons : []).map(migrateLesson);
    return out;
  }

  /**
   * Repair the curriculum slice. Idempotent: migrating a slice that is
   * already migrated changes nothing. The slice carries no version of its
   * own — the top level version decides whether this runs at all.
   */
  function migrate(c) {
    const src = c && typeof c === 'object' && !Array.isArray(c) ? c : {};
    const out = Object.assign({}, src);
    out.courses = (Array.isArray(src.courses) ? src.courses : []).map(migrateCourse);
    const notes = {};
    const rawNotes =
      src.notes && typeof src.notes === 'object' && !Array.isArray(src.notes) ? src.notes : {};
    Object.keys(rawNotes).forEach((lessonId) => {
      const list = rawNotes[lessonId];
      // a note list may have been written as a single note
      const rows = Array.isArray(list) ? list : list && typeof list === 'object' ? [list] : [];
      notes[lessonId] = rows.map(migrateNote);
    });
    out.notes = notes;
    out.sessions = Array.isArray(src.sessions) ? src.sessions.slice() : [];
    out.confusions = Array.isArray(src.confusions) ? src.confusions.slice() : [];
    delete out.version; // the top level version is the only truth
    return out;
  }

  function ensure() {
    const data = window.Store.data;
    if (!data.curriculum || typeof data.curriculum !== 'object') data.curriculum = {};
    const c = data.curriculum;
    for (const key of Object.keys(DEFAULTS)) {
      if (c[key] === undefined) c[key] = JSON.parse(JSON.stringify(DEFAULTS[key]));
    }
    if (!Array.isArray(c.courses)) c.courses = [];
    if (!Array.isArray(c.sessions)) c.sessions = [];
    if (!Array.isArray(c.confusions)) c.confusions = [];
    if (!c.notes || typeof c.notes !== 'object') c.notes = {};
    // the slice carries no version: the top level one is the only truth
    delete c.version;
    // and every course / lesson / note is repaired on its own
    c.courses = c.courses.map(migrateCourse);
    const notes = {};
    Object.keys(c.notes).forEach((lessonId) => {
      const list = c.notes[lessonId];
      const rows = Array.isArray(list) ? list : list && typeof list === 'object' ? [list] : [];
      notes[lessonId] = rows.map(migrateNote);
    });
    c.notes = notes;
    return c;
  }

  /* ------------------------------- helpers -------------------------------- */

  const norm = (s) =>
    String(s == null ? '' : s)
      .trim()
      .toLowerCase();

  /** First sentence of a text block, used as the meaning behind a term. */
  function firstSentence(text, max) {
    const clean = String(text || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return '';
    const m = clean.match(/^[^.!?。！？]*[.!?。！？]?/);
    const out = (m ? m[0] : clean).trim();
    return out.length > (max || 70) ? out.slice(0, max || 70).trim() + '…' : out;
  }

  /* -------------------------------- parsing ------------------------------- */

  /**
   * Parse a piece of material into a structured draft.
   * `filename` decides the dialect: .csv → table, .json → structured,
   * anything else → markdown-ish text.
   */
  function parse(text, filename) {
    const name = String(filename || 'material.md');
    const lower = name.toLowerCase();
    if (lower.endsWith('.csv') || lower.endsWith('.tsv'))
      return parseTable(text, lower.endsWith('.tsv'));
    if (lower.endsWith('.json')) return parseJson(text);
    return parseMarkdown(text, name);
  }

  /** Markdown / plain text → course title, lessons, bold terms, Q&A pairs. */
  function parseMarkdown(text, name) {
    const lines = String(text || '').split(/\r?\n/);
    const lessons = [];
    const qa = [];
    let title = name.replace(/\.[^.]+$/, '');
    let current = null;

    const push = () => {
      if (!current) return;
      current.body = current.body.join('\n').trim();
      if (current.title || current.body) lessons.push(current);
      current = null;
    };

    for (const raw of lines) {
      const line = raw.trim();
      const heading = line.match(/^(#{1,4})\s+(.*)$/);
      if (heading) {
        push();
        const level = heading[1].length;
        const text2 = heading[2].trim();
        if (level === 1 && !lessons.length) title = text2;
        else current = { title: text2, body: [], steps: [] };
        continue;
      }
      if (!line) continue;

      const q = line.match(/^(?:Q[:：]|问[:：])\s*(.+)$/i);
      if (q) {
        current = current || { title: 'Q&A', body: [], steps: [] };
        // The question belongs to the lesson it was written in, and it fires
        // after the steps listed above it. Both are lost if only the text is
        // kept: every lesson then gets the same questions, at no position.
        qa.push({ q: q[1].trim(), a: '', lesson: lessons.length, at: current.steps.length });
        continue;
      }
      const a = line.match(/^(?:A[:：]|答[:：])\s*(.+)$/i);
      if (a && qa.length) {
        qa[qa.length - 1].a = a[1].trim();
        continue;
      }

      if (!current) current = { title: '', body: [], steps: [] };
      const bullet = line.match(/^[-*•]\s+(.*)$/);
      if (bullet) current.steps.push(bullet[1].trim());
      else current.body.push(raw);
    }
    push();

    const terms = [];
    lessons.forEach((l) => {
      const blocks = l.body.split(/\n{2,}/).filter(Boolean);
      blocks.forEach((b) => {
        const re = /\*\*([^*\n]{1,40})\*\*/g;
        let m;
        while ((m = re.exec(b))) {
          const term = m[1].trim();
          if (!term || term.length > 40) continue;
          terms.push({
            front: term,
            back: firstSentence(b.replace(/\*\*[^*\n]{1,40}\*\*/g, '').trim(), 70),
            source: l.title,
          });
        }
      });
    });

    return {
      kind: 'markdown',
      title,
      lessons: lessons.map((l) => ({ title: l.title || 'Untitled', body: l.body, steps: l.steps })),
      terms: dedupeTerms(terms),
      qa,
      cards: [],
    };
  }

  /** CSV / TSV → cards. */
  function parseTable(text, isTsv) {
    const rows = String(text || '')
      .split(/\r?\n/)
      .filter((l) => l.trim());
    const sep = isTsv ? '\t' : ',';
    const split = (line) => line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    if (!rows.length)
      return { kind: 'table', title: 'Imported table', lessons: [], terms: [], qa: [], cards: [] };

    const head = split(rows[0]).map((h) => h.toLowerCase());
    const hasHeader =
      head.some((h) => /^(front|term|word|词|正面)$/.test(h)) &&
      head.some((h) => /^(back|meaning|definition|释义|背面)$/.test(h));
    const frontIdx = hasHeader ? head.findIndex((h) => /^(front|term|word|词|正面)$/.test(h)) : 0;
    const backIdx = hasHeader
      ? head.findIndex((h) => /^(back|meaning|definition|释义|背面)$/.test(h))
      : 1;
    const deckIdx = hasHeader ? head.findIndex((h) => /^(deck|group|卡组|分类)$/.test(h)) : -1;

    const cards = [];
    rows.slice(hasHeader ? 1 : 0).forEach((row) => {
      const cells = split(row);
      const front = cells[frontIdx];
      const back = cells[backIdx];
      if (!front || !back) return;
      cards.push({
        front,
        back,
        deck: deckIdx >= 0 ? cells[deckIdx] : '',
      });
    });

    return {
      kind: 'table',
      title: (hasHeader ? split(rows[0])[0] : 'Imported table') || 'Imported table',
      lessons: [],
      terms: [],
      qa: [],
      cards: dedupeTerms(cards),
    };
  }

  /** JSON → cards or a syllabus. */
  function parseJson(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (err) {
      return {
        kind: 'json',
        error: 'invalid json',
        title: 'Invalid JSON',
        lessons: [],
        terms: [],
        qa: [],
        cards: [],
      };
    }
    const list = Array.isArray(data) ? data : null;
    const obj = !list && typeof data === 'object' ? data : null;

    const cardsOf = (arr) =>
      (arr || [])
        .map((x) => {
          if (typeof x === 'string') return null;
          if (!x) return null;
          const front = x.front || x.term || x.word || x.q || '';
          const back = x.back || x.meaning || x.definition || x.a || '';
          if (!front) return null;
          return { front: String(front), back: String(back), deck: x.deck || x.group || '' };
        })
        .filter(Boolean);

    if (list) {
      const cards = cardsOf(list);
      if (cards.length)
        return {
          kind: 'json',
          title: 'Imported JSON',
          lessons: [],
          terms: [],
          qa: [],
          cards: dedupeTerms(cards),
        };
    }
    if (obj) {
      if (Array.isArray(obj.cards)) {
        const cards = cardsOf(obj.cards);
        return {
          kind: 'json',
          title: obj.title || 'Imported JSON',
          lessons: [],
          terms: [],
          qa: [],
          cards: dedupeTerms(cards),
        };
      }
      if (Array.isArray(obj.lessons)) {
        const lessons = obj.lessons.map((l) => ({
          title: l.title || 'Untitled',
          body: l.body || l.text || '',
          steps: Array.isArray(l.steps) ? l.steps.map(String) : [],
          // A JSON course may already carry its own questions; they stay with
          // the lesson they were written on instead of being dropped.
          checkpoints: Array.isArray(l.checkpoints)
            ? l.checkpoints.map(cleanCheckpoint).filter(Boolean)
            : [],
        }));
        return {
          kind: 'json',
          title: obj.title || 'Imported course',
          lessons,
          terms: [],
          qa: [],
          cards: [],
        };
      }
      if (obj.title || obj.steps) {
        return {
          kind: 'json',
          title: obj.title || 'Imported lesson',
          lessons: [
            {
              title: obj.title || 'Imported lesson',
              body: obj.body || obj.text || '',
              steps: (obj.steps || []).map(String),
              checkpoints: Array.isArray(obj.checkpoints)
                ? obj.checkpoints.map(cleanCheckpoint).filter(Boolean)
                : [],
            },
          ],
          terms: [],
          qa: [],
          cards: [],
        };
      }
    }
    return {
      kind: 'json',
      error: 'unrecognised shape',
      title: 'Unrecognised JSON',
      lessons: [],
      terms: [],
      qa: [],
      cards: [],
    };
  }

  function dedupeTerms(list) {
    const seen = new Set();
    const out = [];
    for (const item of list || []) {
      const key = norm(item.front);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  }

  /* ------------------------------ checkpoints ------------------------------ */

  /**
   * One checkpoint in the shape the player reads: a question, the choices and
   * the right one, plus `at` — the step it fires on. Anything else is dropped
   * rather than imported, because the player would either skip it or trip on it.
   */
  function cleanCheckpoint(raw, index) {
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
    if (!src) return null;
    const q = String(src.q || '').trim();
    const answer = String(src.answer !== undefined ? src.answer : src.a || '').trim();
    if (!q || !answer) return null;
    const choices = Array.isArray(src.choices)
      ? src.choices.map((c) => String(c)).filter(Boolean)
      : [answer];
    if (!choices.includes(answer)) choices.unshift(answer);
    return {
      id: src.id ? String(src.id) : `cp-${index}`,
      at: Number.isInteger(src.at) && src.at >= 0 ? src.at : 0,
      q,
      choices,
      answer,
    };
  }

  /** The number of steps the player will show — its rule, repeated here. */
  function stepCountOf(lesson) {
    if (Array.isArray(lesson.steps) && lesson.steps.length) return lesson.steps.length;
    const body = String(lesson.body || '');
    if (!body) return 0;
    return body.split(/\n{2,}/).filter(Boolean).length;
  }

  /**
   * Where a question may fire.
   *
   * The player looks a checkpoint up by the step it lands on, so a question
   * written before any step would never be asked. Clamp it into a step the
   * player actually reaches; with a single step (or none) the only reachable
   * position is the first one.
   */
  function clampAt(at, count) {
    const wanted = Number.isInteger(at) && at >= 0 ? at : 0;
    if (count <= 1) return 0;
    return Math.min(Math.max(1, wanted), count - 1);
  }

  /**
   * The questions of one lesson, in the player's shape.
   *
   * An imported Q&A is only a question and an answer, so the choices are built
   * from the other answers in the same course — a question with no distractor
   * still plays, it is just an easy one.
   */
  function checkpointsFor(lesson, index, qa, lastIndex) {
    const count = stepCountOf(lesson);
    return qa
      .filter((q) => (q.lesson === undefined ? index === lastIndex : q.lesson === index))
      .map((q, i) => {
        const answer = String(q.a || '').trim();
        const others = qa
          .map((x) => String(x.a || '').trim())
          .filter((a) => a && a !== answer)
          .filter((a, n, all) => all.indexOf(a) === n)
          .slice(0, 3);
        return {
          id: `cp-${index}-${i}`,
          at: clampAt(q.at, count),
          q: String(q.q || '').trim(),
          choices: [answer].concat(others),
          answer,
        };
      })
      .filter((cp) => cp.q && cp.answer);
  }

  /* -------------------------------- preview ------------------------------- */

  /** Compare a draft with what the user already has. */
  function preview(parsed) {
    const existing = new Map();
    window.Store.data.decks.forEach((d) => {
      d.cards.forEach((c) => existing.set(norm(c.front), { deck: d, card: c }));
    });

    const terms = (parsed.terms || []).map((t) => ({
      ...t,
      duplicate: existing.has(norm(t.front)),
    }));
    const cards = (parsed.cards || []).map((c) => ({
      ...c,
      duplicate: existing.has(norm(c.front)),
    }));

    const total = terms.length + cards.length;
    const duplicates =
      terms.filter((t) => t.duplicate).length + cards.filter((c) => c.duplicate).length;

    return {
      title: parsed.title,
      kind: parsed.kind,
      error: parsed.error || '',
      lessons: (parsed.lessons || []).length,
      qa: (parsed.qa || []).length,
      terms,
      cards,
      total,
      duplicates,
      fresh: total - duplicates,
      canCommit: total > 0 || (parsed.lessons || []).length > 0,
    };
  }

  /* -------------------------------- commit -------------------------------- */

  /**
   * Write a draft into the app.
   * mode: 'cards' | 'lessons' | 'both'
   * Returns a report so the wizard can tell the user exactly what happened.
   */
  function commit(parsed, opts) {
    const o = opts || {};
    const mode = o.mode || 'cards';
    const S = window.Store;
    const report = { cards: 0, skipped: 0, lessons: 0, courseId: '', deckTitle: '' };

    const incoming = (parsed.terms || []).concat(parsed.cards || []);
    if (mode !== 'lessons' && incoming.length) {
      let deck = null;
      if (o.deckId && o.deckId !== 'new') deck = S.deck(o.deckId);
      if (!deck) {
        deck = {
          id: S.uid(),
          title: o.deckTitle || parsed.title || 'Imported',
          color: 'sage',
          createdAt: now(),
          cards: [],
        };
        S.data.decks.unshift(deck);
      }
      const known = new Set(deck.cards.map((c) => norm(c.front)));
      S.data.decks.forEach((d) => {
        if (d.id !== deck.id) d.cards.forEach((c) => known.add(norm(c.front)));
      });

      incoming.forEach((item) => {
        const key = norm(item.front);
        if (!item.front || !item.back) {
          report.skipped += 1;
          return;
        }
        if (known.has(key)) {
          report.skipped += 1;
          return;
        }
        known.add(key);
        deck.cards.push({
          id: S.uid(),
          front: item.front,
          back: item.back,
          ease: 2.5,
          interval: 0,
          dueAt: Date.now() - 1000,
          reps: 0,
          lapses: 0,
          lastReview: null,
        });
        report.cards += 1;
      });
      report.deckTitle = S.deckTitle(deck);
    }

    if (mode !== 'cards' && (parsed.lessons || []).length) {
      const c = ensure();
      const qa = (parsed.qa || []).filter((q) => q && q.q && q.a);
      const lastIndex = parsed.lessons.length - 1;
      const course = {
        id: uid(),
        title: o.courseTitle || parsed.title || 'Imported course',
        source: parsed.kind,
        createdAt: now(),
        lessons: parsed.lessons.map((l, index) => ({
          id: uid(),
          title: l.title || 'Untitled',
          body: l.body || '',
          steps: l.steps || [],
          // A lesson's own questions stay on that lesson, at the position the
          // author wrote them; JSON courses that brought their own keep them.
          checkpoints: (l.checkpoints || []).concat(checkpointsFor(l, index, qa, lastIndex)),
          progress: 0,
        })),
      };
      c.courses.unshift(course);
      report.lessons = course.lessons.length;
      report.courseId = course.id;
    }

    S.touch();
    save();
    return report;
  }

  /* -------------------------------- courses ------------------------------- */

  const courses = {
    list() {
      return ensure().courses;
    },
    get(id) {
      return ensure().courses.find((c) => c.id === id) || null;
    },
    /** Create a course from scratch (used by the lesson player and the demo builder). */
    create({ title, source, lessons }) {
      const c = ensure();
      const course = {
        id: uid(),
        title: title || 'Untitled course',
        source: source || 'local',
        createdAt: now(),
        lessons: (lessons || []).map((l) =>
          Object.assign(
            {
              id: uid(),
              title: 'Untitled',
              body: '',
              steps: [],
              checkpoints: [],
              progress: 0,
            },
            l,
          ),
        ),
      };
      c.courses.unshift(course);
      save();
      return course;
    },

    remove(id) {
      const c = ensure();
      const i = c.courses.findIndex((x) => x.id === id);
      if (i >= 0) {
        c.courses.splice(i, 1);
        save();
      }
    },
    /** Every lesson across every course, newest first. */
    lessons() {
      const out = [];
      ensure().courses.forEach((c) =>
        c.lessons.forEach((l) =>
          out.push(Object.assign({ courseId: c.id, courseTitle: c.title }, l)),
        ),
      );
      return out;
    },
    lesson(id) {
      for (const c of ensure().courses) {
        const l = c.lessons.find((x) => x.id === id);
        if (l) return Object.assign({ courseId: c.id, courseTitle: c.title }, l);
      }
      return null;
    },
    setProgress(lessonId, pct) {
      const l = courses.lesson(lessonId);
      if (!l) return null;
      const course = courses.get(l.courseId);
      const real = course.lessons.find((x) => x.id === lessonId);
      real.progress = Math.max(real.progress || 0, Math.min(100, Math.round(pct)));
      save();
      return real.progress;
    },
  };

  /* --------------------------------- notes -------------------------------- */

  const notes = {
    for(lessonId) {
      return (ensure().notes[lessonId] || []).slice();
    },
    add(lessonId, note) {
      const c = ensure();
      if (!c.notes[lessonId]) c.notes[lessonId] = [];
      const row = {
        id: uid(),
        at: note.at || 0,
        text: String(note.text || '').slice(0, 400),
        createdAt: now(),
      };
      c.notes[lessonId].push(row);
      save();
      return row;
    },
    remove(lessonId, id) {
      const list = ensure().notes[lessonId];
      if (!list) return;
      const i = list.findIndex((n) => n.id === id);
      if (i >= 0) {
        list.splice(i, 1);
        save();
      }
    },
  };

  /* -------------------------------- exports ------------------------------- */

  function exportDeck(deckId, format) {
    const deck = window.Store.deck(deckId);
    if (!deck) return null;
    const title = window.Store.deckTitle(deck);
    const fmt = format || 'csv';

    if (fmt === 'json') {
      return {
        filename: `${slug(title)}.json`,
        mime: 'application/json',
        content: JSON.stringify(
          {
            title,
            cards: deck.cards.map((c) => ({ front: c.front, back: c.back })),
          },
          null,
          2,
        ),
      };
    }
    if (fmt === 'markdown') {
      const lines = [`# ${title}`, ''];
      deck.cards.forEach((c) => lines.push(`- **${c.front}** — ${c.back}`));
      return { filename: `${slug(title)}.md`, mime: 'text/markdown', content: lines.join('\n') };
    }
    const rows = [['front', 'back'].join(',')];
    deck.cards.forEach((c) => rows.push(`${csvCell(c.front)},${csvCell(c.back)}`));
    return { filename: `${slug(title)}.csv`, mime: 'text/csv', content: rows.join('\n') };
  }

  function exportCourse(courseId) {
    const course = courses.get(courseId);
    if (!course) return null;
    const lines = [`# ${course.title}`, ''];
    course.lessons.forEach((l) => {
      lines.push(`## ${l.title}`, '');
      if (l.body) lines.push(l.body, '');
      l.steps.forEach((s) => lines.push(`- ${s}`));
      if (l.steps.length) lines.push('');
    });
    return {
      filename: `${slug(course.title)}.md`,
      mime: 'text/markdown',
      content: lines.join('\n'),
    };
  }

  function csvCell(value) {
    const s = String(value == null ? '' : value);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function slug(s) {
    return (
      String(s || 'export')
        .toLowerCase()
        .replace(/[^a-z0-9一-龥]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'export'
    );
  }

  /* ------------------------------- sessions ------------------------------- */

  const sessions = {
    list() {
      return ensure()
        .sessions.slice()
        .sort((a, b) => b.startedAt - a.startedAt);
    },
    record(session) {
      const c = ensure();
      const row = Object.assign({ id: uid(), startedAt: now() }, session);
      c.sessions.unshift(row);
      if (c.sessions.length > 30) c.sessions.length = 30;
      save();
      return row;
    },
  };

  /* ----------------------------- confusions ------------------------------- */

  const confusions = {
    list() {
      return ensure().confusions.slice();
    },
    remember(pair) {
      const c = ensure();
      const key = [pair.a, pair.b].sort().join('|');
      const found = c.confusions.find((x) => x.key === key);
      if (found) {
        found.hits += 1;
        found.at = now();
        save();
        return found;
      }
      const row = { id: uid(), key, a: pair.a, b: pair.b, hits: 1, at: now() };
      c.confusions.unshift(row);
      if (c.confusions.length > 60) c.confusions.length = 60;
      save();
      return row;
    },
    remove(id) {
      const c = ensure();
      const i = c.confusions.findIndex((x) => x.id === id);
      if (i >= 0) {
        c.confusions.splice(i, 1);
        save();
      }
    },
  };

  window.Curriculum = {
    ensure,
    migrate,
    parse,
    preview,
    commit,
    confusions,
    courses,
    notes,
    sessions,
    exportDeck,
    exportCourse,
    helpers: { norm, firstSentence, slug },
  };
})();
