'use strict';

/**
 * programs.js — the "programs" domain: bootcamp sprints, weekly challenges,
 * credentials, projects, skills, flipped packs, blended plans, media
 * progress, scenario runs and the micro-burst word memory.
 *
 * Why one module instead of nine: all nine features persist small amounts of
 * structured state and all of them need the same three things — a default
 * shape, a safe merge for old saves, and a single save call. Putting that in
 * one place keeps the feature modules free of storage code and means a schema
 * change is a one-file change.
 *
 * Boundary: this module never touches the DOM. Feature modules read/write
 * through the API here; the UI decides how to show it.
 *
 * Storage lives at `Store.data.programs` (one top-level key, lazily created so
 * phase-1 saves need no migration step).
 */
(function () {
  const DAY = 86400000;

  const DEFAULTS = {
    credentials: [], // { id, deckId, deckName, mastery, issuedAt, code }
    bootcamp: null, // { deckId, days, targetMin, startDay, startedAt, checkins, closedAt }
    challenge: { runs: [], badges: [] },
    projects: [], // { id, title, brief, milestones: [], retro, createdAt }
    skills: [], // { id, name, deckId, target, createdAt }
    flipped: [], // { id, deckId, day, previewed, questions, status, createdAt }
    blended: null, // { day, deckId, blocks: [{ id, kind, minutes, done }] }
    // 两张表都按 deckId、组号索引：groups 保留首次完组记录，progress 单独记录逐卡进度。
    media: { listened: {}, lastDeck: '', lastGroup: null, groups: {}, progress: {} },
    scenario: [], // { id, sceneId, deckId, accuracy, total, at }
    /**
     * Micro sessions remember which cards they already drew, so the next
     * burst asks for new words instead of repeating the same five:
     * `seen` is cardId -> timestamp, `runs` is the last 60 finished bursts.
     */
    micro: { seen: {}, runs: [] },
  };

  const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const uid = () => window.Store.uid();
  const save = () => window.Store.save();

  function recordAt(parent, key, create = true) {
    if (Object.hasOwn(parent, key) && isRecord(parent[key])) return parent[key];
    if (!create) return null;
    const value = {};
    // 导入的牌组 ID 也是普通数据键，即使它与对象的原型属性同名。
    Object.defineProperty(parent, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
    return value;
  }

  /**
   * The slice carries no version of its own: the top level `version` in
   * the save file is the single source of truth. A second version would be
   * a second truth that can disagree with the first.
   */

  /* ------------------------------ migration ---------------------------- */

  /**
   * A flipped pack is a snapshot of one class session. An older save can
   * hold a pack that predates a field (questions, notes, completedAt …).
   * Packs are repaired item by item: a missing field is filled in, a field
   * that is already there is never overwritten.
   */
  const FLIP_PACK = {
    id: '',
    deckId: 'all',
    day: '',
    cardIds: [],
    step: 'preview',
    known: [],
    confused: [],
    questions: [],
    notes: '',
    createdAt: 0,
    completedAt: 0,
  };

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

  function migrateFlipPack(pack, index) {
    const src = pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : {};
    const out = Object.assign({}, FLIP_PACK, src);
    out.cardIds = Array.isArray(src.cardIds) ? src.cardIds.slice() : [];
    out.known = Array.isArray(src.known) ? src.known.slice() : [];
    out.confused = Array.isArray(src.confused) ? src.confused.slice() : [];
    out.questions = Array.isArray(src.questions) ? src.questions.slice() : [];
    if (!src.id) out.id = legacyId('pack', index, src);
    if (typeof src.deckId !== 'string') out.deckId = 'all';
    if (typeof src.day !== 'string') out.day = '';
    if (typeof src.step !== 'string') out.step = 'preview';
    if (typeof src.notes !== 'string') out.notes = '';
    out.createdAt = typeof src.createdAt === 'number' ? src.createdAt : 0;
    out.completedAt = typeof src.completedAt === 'number' ? src.completedAt : 0;
    return out;
  }

  /**
   * Repair the program slice. Idempotent: migrating a slice that is
   * already migrated changes nothing. The slice carries no version of its
   * own — the top level version decides whether this runs at all.
   */
  function migrate(p) {
    const src = p && typeof p === 'object' && !Array.isArray(p) ? p : {};
    const out = Object.assign({}, src);
    out.flipped = (Array.isArray(src.flipped) ? src.flipped : []).map(migrateFlipPack);
    delete out.version; // the top level version is the only truth
    return out;
  }

  /**
   * One level of merging is enough for every slice here. `null` is a
   * meaningful value for bootcamp/blended ("not started"), so it is only
   * replaced when the key is missing entirely.
   */
  function ensure() {
    const p = recordAt(window.Store.data, 'programs');
    for (const key of Object.keys(DEFAULTS)) {
      const def = DEFAULTS[key];
      if (key === 'media') {
        mediaState(p);
      } else if (p[key] === undefined) {
        p[key] = clone(def);
      } else if (Array.isArray(def)) {
        if (!Array.isArray(p[key])) p[key] = clone(def);
      } else if (def && typeof def === 'object') {
        p[key] = Object.assign(clone(def), p[key]);
      }
    }
    // the slice carries no version: the top level one is the only truth
    delete p.version;
    // and every pack is repaired on its own
    p.flipped = (Array.isArray(p.flipped) ? p.flipped : []).map(migrateFlipPack);
    return p;
  }

  /* --------------------------------- dates -------------------------------- */

  function startOfDay(ts) {
    const d = new Date(ts || Date.now());
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  /** Local midnight for a `YYYY-MM-DD` key ("2026-11-06" + T00:00:00 stays
   *  in the local zone; a bare date string would be parsed as UTC). */
  function dayStart(key) {
    return new Date(key + 'T00:00:00').getTime();
  }

  /** ISO-8601 week key, e.g. 2026-W45 — the unit the weekly challenge resets on. */
  function weekKey(ts) {
    const d = new Date(startOfDay(ts));
    const day = (d.getDay() + 6) % 7; // Monday = 0
    d.setDate(d.getDate() - day + 3); // Thursday decides the year
    const firstThu = new Date(d.getFullYear(), 0, 4);
    const week = 1 + Math.round(((d - firstThu) / DAY - 3 + ((firstThu.getDay() + 6) % 7)) / 7);
    return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
  }

  /** Whole days between two day-keys (b - a). */
  function dayDiff(aKey, bKey) {
    const a = new Date(aKey + 'T00:00:00');
    const b = new Date(bKey + 'T00:00:00');
    return Math.round((b - a) / DAY);
  }

  /* ------------------------------ credentials ----------------------------- */

  const credentials = {
    list() {
      return ensure()
        .credentials.slice()
        .sort((a, b) => b.issuedAt - a.issuedAt);
    },
    has(deckId) {
      return ensure().credentials.some((c) => c.deckId === deckId);
    },
    find(deckId) {
      return ensure().credentials.find((c) => c.deckId === deckId) || null;
    },

    /** Issue once per deck; re-issuing returns the existing certificate. */
    issue(deckId, deckName, mastery) {
      const p = ensure();
      const existing = p.credentials.find((c) => c.deckId === deckId);
      if (existing) {
        if (mastery > existing.mastery) {
          existing.mastery = mastery;
          save();
        }
        return existing;
      }
      const cert = {
        id: uid(),
        deckId,
        deckName,
        mastery: Math.round(mastery),
        issuedAt: Date.now(),
        code: 'BAI-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      };
      p.credentials.unshift(cert);
      save();
      return cert;
    },

    remove(id) {
      const p = ensure();
      const i = p.credentials.findIndex((c) => c.id === id);
      if (i >= 0) {
        p.credentials.splice(i, 1);
        save();
      }
    },
  };

  /* -------------------------------- bootcamp ------------------------------ */

  const campMinutes = (value) => (Number.isFinite(value) ? Math.max(0, value) : 0);

  const bootcamp = {
    get() {
      return ensure().bootcamp;
    },

    start(config) {
      const p = ensure();
      p.bootcamp = {
        deckId: config.deckId || 'all',
        days: config.days || 7,
        targetMin: config.targetMin || 20,
        startDay: window.Store.dayKey(),
        startedAt: Date.now(),
        checkins: {},
        closedAt: null,
      };
      save();
      return p.bootcamp;
    },

    abandon() {
      const p = ensure();
      p.bootcamp = null;
      save();
    },

    plan() {
      const b = bootcamp.get();
      if (!b) return null;
      const S = window.Store;
      const todayKey = S.dayKey();
      const elapsed = dayDiff(b.startDay, todayKey);
      const days = [];
      const date = new Date(dayStart(b.startDay));
      let changed = false;
      // 按本地日历推进；夏令时回拨时，加固定 24 小时可能仍是同一天。
      for (let i = 0; i < b.days; i++, date.setDate(date.getDate() + 1)) {
        const key = S.dayKey(date);
        let minutes = 0;
        if (key <= todayKey) {
          const logged = campMinutes(b.checkins?.[key]);
          minutes = Math.max(logged, campMinutes(S.data.daily[key]?.focusMin));
          if (minutes > logged) {
            recordAt(b, 'checkins')[key] = minutes;
            changed = true;
          }
        }
        days.push({
          index: i,
          key,
          date: new Date(date),
          minutes,
          isToday: key === todayKey,
          isPast: key < todayKey,
          done: minutes >= b.targetMin,
        });
      }
      if (changed) save();
      const today = days.find((d) => d.isToday) || null;
      const doneDays = days.filter((d) => d.done).length;
      return {
        config: b,
        days,
        today,
        todayLive: {
          focusMin: today?.minutes || 0,
          reviewed: S.data.daily[todayKey]?.reviewed || 0,
        },
        doneDays,
        pct: Math.round((doneDays / b.days) * 100),
        index: Math.min(b.days - 1, Math.max(0, elapsed)),
        finished: elapsed >= b.days,
      };
    },

    syncToday() {
      const p = bootcamp.plan();
      return p ? p.today?.minutes || 0 : null;
    },

    // 打卡只确认账本，不把同一段专注作为增量再加一次。
    checkIn() {
      return bootcamp.syncToday();
    },

    /** Consecutive completed days up to today (or yesterday if today is open). */
    streak(p = bootcamp.plan()) {
      if (!p) return 0;
      let n = 0;
      for (let i = p.days.length - 1; i >= 0; i--) {
        const d = p.days[i];
        if (!d.isPast && !d.isToday) continue;
        if (d.done) n++;
        else if (d.isPast) break;
      }
      return n;
    },
  };

  /* -------------------------------- challenge ----------------------------- */

  const CHALLENGE_BADGES = [
    { id: 'first', at: 1, icon: 'flag' }, // first run
    { id: 'steady', at: 5, icon: 'target' }, // five runs
    { id: 'sharp', at: 85, icon: 'star' }, // 85%+ accuracy
    { id: 'perfect', at: 100, icon: 'crown' }, // 100% accuracy
  ];

  const challenge = {
    weekKey,

    runs() {
      const week = weekKey();
      return ensure().challenge.runs.filter((r) => r.week === week);
    },

    best() {
      return challenge.runs().reduce((m, r) => Math.max(m, r.score || 0), 0);
    },

    allTime() {
      const runs = ensure().challenge.runs;
      return {
        runs: runs.length,
        best: runs.reduce((m, r) => Math.max(m, r.score || 0), 0),
        accuracy: runs.length
          ? Math.round(
              (runs.reduce((s, r) => s + r.correct / Math.max(1, r.total), 0) / runs.length) * 100,
            )
          : 0,
      };
    },

    record(run) {
      const p = ensure();
      const row = {
        id: uid(),
        week: weekKey(),
        score: Math.round(run.score || 0),
        correct: run.correct || 0,
        total: run.total || 0,
        full: Number(run.full) || 0,
        at: Date.now(),
      };
      p.challenge.runs.unshift(row);
      if (p.challenge.runs.length > 60) p.challenge.runs.length = 60;
      if (run.badges)
        p.challenge.badges = Array.from(new Set(p.challenge.badges.concat(run.badges)));
      save();
      return row;
    },

    /**
     * Did this run answer the whole round?
     *
     * Leaving early or running out of time still settles a run, but `total` is
     * then only the number of questions answered: answering the first of ten
     * correctly and quitting reads as 1/1 = 100%. An accuracy badge must come
     * from a full round, so a run counts as complete only when `total` reaches
     * the number of questions the run dealt (`full`). Saves written before
     * `full` existed carry no planned length; they are treated as complete so
     * a badge that was already earned is not taken back.
     */
    complete(run) {
      const full = Number(run.full) || 0;
      return full ? (run.total || 0) >= full : true;
    },

    /** Badge list with earned flags, computed from the run history. */
    badges() {
      const p = ensure();
      const runs = p.challenge.runs;
      const whole = runs.filter((r) => challenge.complete(r));
      const acc = whole.length
        ? Math.max(...whole.map((r) => Math.round((r.correct / Math.max(1, r.total)) * 100)))
        : 0;
      return CHALLENGE_BADGES.map((b) => ({
        ...b,
        earned:
          b.id === 'first'
            ? runs.length >= 1
            : b.id === 'steady'
              ? runs.length >= 5
              : b.id === 'sharp'
                ? acc >= 85
                : acc === 100,
      }));
    },
  };

  /* -------------------------------- projects ------------------------------ */

  const projects = {
    list() {
      return ensure().projects;
    },
    get(id) {
      return ensure().projects.find((p) => p.id === id) || null;
    },

    add({ title, brief, deckId, tasks = [] }) {
      const p = ensure();
      const project = {
        id: uid(),
        title: title || 'Untitled project',
        brief: brief || '',
        deckId: deckId || 'all',
        milestones: tasks.map(({ title: name, requirement }) => ({
          id: uid(), title: name, requirement, deckId: '', done: false, doneAt: 0,
        })),
        retro: '',
        createdAt: Date.now(),
      };
      p.projects.unshift(project);
      save();
      return project;
    },

    remove(id) {
      const p = ensure();
      const i = p.projects.findIndex((x) => x.id === id);
      if (i >= 0) {
        p.projects.splice(i, 1);
        save();
      }
    },

    addMilestone(projectId, { title, deckId, requirement = '' }) {
      const project = projects.get(projectId);
      if (!project) return null;
      const m = {
        id: uid(),
        title: title || 'Milestone',
        requirement: requirement.trim().slice(0, 400),
        deckId: deckId || '',
        done: false,
        doneAt: 0,
      };
      project.milestones.push(m);
      save();
      return m;
    },

    removeMilestone(projectId, milestoneId) {
      const project = projects.get(projectId);
      if (!project) return null;
      project.milestones = project.milestones.filter((m) => m.id !== milestoneId);
      save();
      return project;
    },

    toggleMilestone(projectId, milestoneId) {
      const project = projects.get(projectId);
      if (!project) return null;
      const m = project.milestones.find((x) => x.id === milestoneId);
      if (!m || (m.requirement && (!m.evidence || !m.verification))) return null;
      m.done = !m.done;
      m.doneAt = m.done ? Date.now() : 0;
      save();
      return m;
    },

    submit(projectId, milestoneId, evidence, verification) {
      const m = projects.get(projectId)?.milestones.find((item) => item.id === milestoneId);
      const text = (value) => typeof value === 'string' ? value.trim().slice(0, 1600) : '';
      if (!m?.requirement || !text(evidence) || !text(verification)) return false;
      m.evidence = text(evidence);
      m.verification = text(verification);
      m.done = false;
      m.doneAt = 0;
      save();
      return true;
    },

    setRetro(projectId, text) {
      const project = projects.get(projectId);
      if (!project) return;
      project.retro = String(text || '').slice(0, 800);
      save();
    },

    progress(project) {
      const total = project.milestones.length;
      const done = project.milestones.filter((m) => m.done).length;
      return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
    },
  };

  /* --------------------------------- skills ------------------------------- */

  const LEVELS = [
    { level: 1, at: 0, zh: '入门', en: 'Novice' },
    { level: 2, at: 25, zh: '熟悉', en: 'Familiar' },
    { level: 3, at: 50, zh: '熟练', en: 'Practised' },
    { level: 4, at: 75, zh: '精通', en: 'Strong' },
    { level: 5, at: 90, zh: '掌握', en: 'Mastered' },
  ];

  const skills = {
    levels: LEVELS,

    list() {
      return ensure().skills;
    },

    add({ name, deckId, target }) {
      const p = ensure();
      const skill = {
        id: uid(),
        name: name || 'New skill',
        deckId: deckId || '',
        target: Math.min(100, Math.max(20, Math.round(target || 80))),
        createdAt: Date.now(),
      };
      p.skills.push(skill);
      save();
      return skill;
    },

    remove(id) {
      const p = ensure();
      const i = p.skills.findIndex((s) => s.id === id);
      if (i >= 0) {
        p.skills.splice(i, 1);
        save();
      }
    },

    /** A skill's mastery is the mastery of the deck it is mapped to. */
    mastery(skill) {
      const deck = window.Store.deck(skill.deckId);
      return deck ? window.Store.mastery(deck) : 0;
    },

    levelOf(mastery) {
      let out = LEVELS[0];
      for (const l of LEVELS) if (mastery >= l.at) out = l;
      return out;
    },

    /** 0–100 overall readiness: mean of (mastery / target), capped. */
    overall() {
      const list = skills.list();
      if (!list.length) return 0;
      const sum = list.reduce((acc, s) => acc + Math.min(1, skills.mastery(s) / s.target), 0);
      return Math.round((sum / list.length) * 100);
    },
  };

  /* ------------------------------ flipped packs --------------------------- */

  const flipped = {
    list() {
      return ensure()
        .flipped.slice()
        .sort((a, b) => b.createdAt - a.createdAt);
    },
    get(id) {
      return ensure().flipped.find((p) => p.id === id) || null;
    },

    /**
     * A pack snapshots the card ids it was built from, so the class session
     * still works if the deck is edited mid-flow.
     */
    create(deckId, cardIds) {
      const p = ensure();
      const pack = {
        id: uid(),
        deckId: deckId || 'all',
        day: window.Store.dayKey(),
        cardIds: (cardIds || []).slice(0, 8),
        step: 'preview',
        known: [],
        confused: [],
        questions: [],
        notes: '',
        createdAt: Date.now(),
        completedAt: 0,
      };
      p.flipped.unshift(pack);
      if (p.flipped.length > 20) p.flipped.length = 20;
      save();
      return pack;
    },

    update(id, patch) {
      const pack = flipped.get(id);
      if (!pack) return null;
      Object.assign(pack, patch);
      if (patch.step === 'done' && !pack.completedAt) pack.completedAt = Date.now();
      save();
      return pack;
    },

    /** The newest pack created today, if any — what the module resumes into. */
    todayPack() {
      const day = window.Store.dayKey();
      return flipped.list().find((p) => p.day === day) || null;
    },

    markCard(id, cardId, verdict) {
      const pack = flipped.get(id);
      if (!pack) return null;
      const list = verdict === 'confused' ? pack.confused : pack.known;
      if (!list.includes(cardId)) list.push(cardId);
      save();
      return pack;
    },

    addQuestion(id, text) {
      const pack = flipped.get(id);
      if (!pack) return null;
      const q = String(text || '')
        .trim()
        .slice(0, 160);
      if (!q || pack.questions.includes(q)) return pack;
      pack.questions.push(q);
      if (pack.questions.length > 5) pack.questions.shift();
      save();
      return pack;
    },

    removeQuestion(id, index) {
      const pack = flipped.get(id);
      if (!pack) return null;
      pack.questions.splice(index, 1);
      save();
      return pack;
    },
  };

  /* ------------------------------ blended plan ---------------------------- */

  const blended = {
    get() {
      const plan = ensure().blended;
      if (!plan) return null;
      // a plan only lives for one day
      return plan.day === window.Store.dayKey() ? plan : null;
    },

    /**
     * Build today's alternation from the workload: one review block per
     * 12 due cards (5–15 min), then a focus block, repeated 2–3 times.
     */
    build(deckId, opts) {
      const p = ensure();
      const o = opts || {};
      const decks =
        deckId && deckId !== 'all'
          ? window.Store.data.decks.filter((d) => d.id === deckId)
          : window.Store.data.decks;
      const due = decks.reduce((n, d) => n + window.Store.dueCards(d).length, 0);
      const blocks = [];
      // rounds=0 means "size it from the workload"; anything else is a user choice
      const rounds = Number(o.rounds) || (due > 24 ? 3 : due > 8 ? 2 : 1);
      const focusMin = Math.max(5, Number(o.focus) || 25);
      for (let i = 0; i < rounds; i++) {
        const reviewMin = Math.max(4, Math.min(15, Math.ceil(due / rounds / 3)));
        blocks.push({ id: uid(), kind: 'review', minutes: reviewMin, done: false });
        blocks.push({ id: uid(), kind: 'focus', minutes: focusMin, done: false });
      }
      p.blended = {
        day: window.Store.dayKey(),
        deckId: deckId || 'all',
        blocks,
        createdAt: Date.now(),
      };
      save();
      return p.blended;
    },

    toggle(blockId) {
      const plan = blended.get();
      if (!plan) return null;
      const b = plan.blocks.find((x) => x.id === blockId);
      if (!b) return null;
      b.done = !b.done;
      save();
      return b;
    },

    progress(plan) {
      if (!plan) return { done: 0, total: 0, pct: 0, minutes: 0 };
      const total = plan.blocks.length;
      const done = plan.blocks.filter((b) => b.done).length;
      return {
        done,
        total,
        pct: total ? Math.round((done / total) * 100) : 0,
        minutes: plan.blocks.reduce((n, b) => n + (b.done ? b.minutes : 0), 0),
      };
    },

    clear() {
      const p = ensure();
      p.blended = null;
      save();
    },
  };

  /* --------------------------------- media -------------------------------- */

  const MEDIA_GROUP_SIZE = 25;
  const isMediaId = (id) => typeof id === 'string' && id.trim().length > 0;
  const isGroupIndex = (i) => Number.isSafeInteger(i) && i >= 0;
  const firstFinishAt = (row) =>
    isRecord(row) && typeof row.at === 'number' && Number.isFinite(new Date(row.at).getTime())
      ? row.at
      : null;

  // 播放只访问 media，不反复迁移其他学习计划。
  function mediaState(p = recordAt(window.Store.data, 'programs')) {
    const m = recordAt(p, 'media');
    recordAt(m, 'listened');
    recordAt(m, 'groups');
    recordAt(m, 'progress');
    if (typeof m.lastDeck !== 'string') m.lastDeck = '';
    if (!isGroupIndex(m.lastGroup)) m.lastGroup = null;
    return m;
  }

  // 已听证据按卡组汇合：重排会让一张卡落到另一组，历史组号本身不是证据。
  function deckEvidence(deckId) {
    const m = mediaState();
    const progress = recordAt(m.progress, deckId, false);
    const heard = new Set();
    for (const row of Object.values(progress || {})) {
      if (Array.isArray(row?.heard)) {
        for (const id of row.heard) if (isMediaId(id)) heard.add(id);
      }
    }
    return { progress, heard, history: recordAt(m.groups, deckId, false) };
  }

  function currentGroup(deck, index, evidence) {
    const ids = new Set();
    // 先按原序切片，再排除坏卡和重复 ID，避免改变后面各组的边界。
    const start = index * MEDIA_GROUP_SIZE;
    const slice =
      isGroupIndex(index) && Array.isArray(deck?.cards)
        ? deck.cards.slice(start, start + MEDIA_GROUP_SIZE)
        : [];
    const cards = slice.filter((c) => {
      if (!isMediaId(c?.id) || ids.has(c.id)) return false;
      ids.add(c.id);
      return true;
    });
    const heard = new Set([...ids].filter((id) => evidence.heard.has(id)));
    const cursor = evidence.progress?.[index]?.cursor;
    return {
      index,
      cards,
      heard,
      cursor: ids.has(cursor) ? cursor : '',
      done: ids.size > 0 && heard.size === ids.size,
      firstAt: firstFinishAt(evidence.history?.[index]),
    };
  }

  const media = {
    groupSize: MEDIA_GROUP_SIZE,
    get state() {
      return mediaState();
    },
    setLastDeck(id) {
      const m = mediaState();
      if (typeof id !== 'string' || m.lastDeck === id) return;
      m.lastDeck = id;
      m.lastGroup = null;
      save();
    },
    addListened(minutes) {
      const key = window.Store.dayKey();
      const m = mediaState();
      m.listened[key] = (m.listened[key] || 0) + Math.max(0, Math.round(minutes));
      save();
      return m.listened[key];
    },
    today() {
      const key = window.Store.dayKey();
      return mediaState().listened[key] || 0;
    },
    total() {
      return Object.values(mediaState().listened).reduce((a, b) => a + b, 0);
    },

    /* ---- card-film groups (25 cards a sitting) ---- */

    groups(deckId) {
      return isMediaId(deckId) ? recordAt(mediaState().groups, deckId) : {};
    },

    group(deckId, index) {
      return currentGroup(window.Store.deck(deckId), index, deckEvidence(deckId));
    },

    groupDone(deckId, index) {
      return media.group(deckId, index).done;
    },

    progress(deckId, index) {
      const { heard, cursor } = media.group(deckId, index);
      return { heard: [...heard], cursor };
    },

    checkpoint(deckId, index, cardIds, cursorId, heardId) {
      if (!isMediaId(deckId) || !isGroupIndex(index) || !Array.isArray(cardIds)) return;
      const ids = new Set(cardIds.filter(isMediaId));
      if (!ids.size) return;

      const m = mediaState();
      const row = recordAt(recordAt(m.progress, deckId), index);
      // 不在这里删掉移出本组的证据；各组只在读取时与当前 ID 求交集。
      const heard = new Set(Array.isArray(row.heard) ? row.heard.filter(isMediaId) : []);
      const played = ids.has(heardId);
      if (played) heard.add(heardId);
      const next = [...heard];
      const cursor = ids.has(cursorId) ? cursorId : ids.has(row.cursor) ? row.cursor : '';
      const changed =
        m.lastDeck !== deckId ||
        m.lastGroup !== index ||
        row.cursor !== cursor ||
        !Array.isArray(row.heard) ||
        row.heard.length !== next.length ||
        next.some((id, i) => id !== row.heard[i]);
      if (changed) {
        m.lastDeck = deckId;
        m.lastGroup = index;
        row.heard = next;
        row.cursor = cursor;
      }
      if (played && firstFinishAt(media.groups(deckId)[index]) === null) {
        const g = media.group(deckId, index);
        if (g.done && g.heard.has(heardId)) {
          // 首次完组与最后一张卡共用一次保存；移动游标不生成历史日期。
          media.markGroup(deckId, index, g.cards.length);
          return;
        }
      }
      if (changed) save();
    },

    // 只写历史：重听或内容变化都不能覆盖首次日期，也不能以此推断任何已听 ID。
    markGroup(deckId, index, cards) {
      if (!isMediaId(deckId) || !isGroupIndex(index)) return false;
      const map = media.groups(deckId);
      if (firstFinishAt(map[index]) !== null) return false;
      const count = Math.round(cards);
      map[index] = { at: Date.now(), cards: Number.isSafeInteger(count) ? Math.max(0, count) : 0 };
      save();
      return true;
    },

    deckTotals(deckId) {
      const deck = window.Store.deck(deckId);
      const evidence = deckEvidence(deckId);
      const total = Math.ceil((deck?.cards?.length || 0) / MEDIA_GROUP_SIZE);
      const groups = [];
      let cards = 0;
      let totalCards = 0;
      let done = 0;
      for (let index = 0; index < total; index++) {
        const g = currentGroup(deck, index, evidence);
        groups.push(g);
        cards += g.heard.size;
        totalCards += g.cards.length;
        if (g.done) done++;
      }
      return {
        groups,
        done,
        total,
        cards,
        totalCards,
        pct: totalCards ? Math.round((100 * cards) / totalCards) : 0,
        next: groups.find((g) => g.cards.length && !g.done)?.index ?? -1,
      };
    },
  };

  /* ------------------------------- scenarios ------------------------------ */

  const scenario = {
    runs() {
      return ensure()
        .scenario.slice()
        .sort((a, b) => b.at - a.at);
    },

    record({ sceneId, deckId, correct, total }) {
      const p = ensure();
      const run = {
        id: uid(),
        sceneId,
        deckId,
        correct,
        total,
        accuracy: total ? Math.round((correct / total) * 100) : 0,
        at: Date.now(),
      };
      p.scenario.unshift(run);
      if (p.scenario.length > 40) p.scenario.length = 40;
      save();
      return run;
    },

    best(sceneId) {
      return scenario
        .runs()
        .filter((r) => !sceneId || r.sceneId === sceneId)
        .reduce((m, r) => Math.max(m, r.accuracy), 0);
    },

    played(sceneId) {
      return scenario.runs().some((r) => r.sceneId === sceneId);
    },

    clear() {
      const p = ensure();
      p.scenario = [];
      save();
    },
  };

  /* -------------------------------- micro --------------------------------- */

  /**
   * Micro bursts have no scheduling math of their own — they grade cards
   * through SRS. What they do own is a memory of *which* cards were already
   * drawn: a card written here is skipped by the next burst, which is the
   * whole point of "5 new words every 3 minutes".
   */
  const micro = {
    /** The slice, repaired in place: a corrupt save still yields usable shapes. */
    slice() {
      const s = ensure().micro;
      if (!s.seen || typeof s.seen !== 'object' || Array.isArray(s.seen)) s.seen = {};
      if (!Array.isArray(s.runs)) s.runs = [];
      return s;
    },

    /** cardId -> timestamp of the burst that drew it. */
    seen() {
      return micro.slice().seen;
    },

    /** Remember the cards of a finished burst; never resets the older ones. */
    markSeen(cardIds) {
      const seen = micro.seen();
      const at = Date.now();
      (cardIds || []).forEach((id) => {
        if (id) seen[id] = at;
      });
      save();
      return seen;
    },

    /** How many of these cards already appeared in a finished burst. */
    learnedIn(cards) {
      const seen = micro.seen();
      return (cards || []).filter((card) => card && seen[card.id]).length;
    },

    record({ deckId, minutes, words, picks, spells }) {
      const p = micro.slice();
      const run = {
        id: uid(),
        deckId: deckId || 'all',
        minutes: Math.max(1, Math.round(minutes || 0)),
        words: Math.max(0, Math.round(words || 0)),
        picks: Math.max(0, Math.round(picks || 0)),
        spells: Math.max(0, Math.round(spells || 0)),
        at: Date.now(),
      };
      p.runs.unshift(run);
      if (p.runs.length > 60) p.runs.length = 60;
      save();
      return run;
    },

    runs() {
      return micro.slice().runs.slice();
    },

    /** "Start over" for the word memory (kept for settings / tests). */
    resetSeen() {
      micro.slice().seen = {};
      save();
    },
  };

  window.Programs = {
    ensure,
    migrate,
    weekKey,
    dayDiff,
    credentials,
    bootcamp,
    challenge,
    projects,
    skills,
    flipped,
    blended,
    media,
    scenario,
    micro,
    defaults: () => clone(DEFAULTS),
  };
})();
