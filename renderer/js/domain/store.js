'use strict';

/**
 * Store — single source of truth for persisted app data.
 * Persists through Electron IPC (userData/luma-data.json) and falls back
 * to localStorage when the app is opened in a plain browser.
 */
(function () {
  const KEY = 'luma.study.v1';
  const DAY = 86400000;

  /**
   * The version of the save format this build writes.
   *
   * The top level `version` field in the save file is the single source of
   * truth: the program and curriculum slices mirror it (see their
   * `migrate()` helpers) instead of keeping a version of their own, so the
   * save can never disagree with itself.
   */
  const { CURRENT_VERSION: SCHEMA_VERSION, isFutureVersion } = window.StoreSchema;

  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  const now = () => Date.now();
  const dayKey = (ts) => {
    const d = new Date(ts || Date.now());
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  };

  /** A day counts when the bucket carries any activity at all. */
  function hasActivity(bucket) {
    if (!bucket || typeof bucket !== 'object') return false;
    return (
      (bucket.focusMin || 0) > 0 ||
      (bucket.reviewed || 0) > 0 ||
      (bucket.sessions || 0) > 0 ||
      (bucket.correct || 0) > 0 ||
      (bucket.wrong || 0) > 0
    );
  }

  /** Every active day strictly before `today` — the backfill for old saves. */
  function countedBefore(today) {
    const daily = (data && data.daily) || {};
    return Object.keys(daily).filter((k) => k < today && hasActivity(daily[k])).length;
  }

  /* ------------------------------ seed ------------------------------ */

  const seedCards = (pairs) =>
    pairs.map(([front, back]) => ({
      id: uid(),
      front,
      back,
      ease: 2.5,
      interval: 0,
      dueAt: now() - 1000,
      reps: 0,
      lapses: 0,
      lastReview: null,
    }));

  /**
   * The exam decks that ship with the app.
   *
   * The word lists live in `renderer/js/data/wordbooks.js` (generated from
   * ECDICT, MIT) instead of this file: thousands of cards are content, not
   * schema, and keeping them out of the seed literal makes both files
   * readable. If the data file is missing the app still boots with the three
   * small sample decks — a broken wordbook must never block the whole store.
   *
   * Order is the order they appear in the library, and it matters: each deck
   * is built from the exam list *minus* the words in the decks above it, so a
   * word never ends up with two independent SRS states.
   */
  const WORDBOOK_DECKS = [
    { key: 'cet4', id: 'deck-cet4', color: 'sand' },
    { key: 'cet6', id: 'deck-cet6', color: 'sky' },
    { key: 'ielts', id: 'deck-ielts', color: 'rose' },
    { key: 'toefl', id: 'deck-toefl', color: 'violet' },
  ];

  /**
   * The bundled exam decks, built on the fly from the generated wordbooks.
   * `stamp` exists for the migration: a step has to be reproducible, so it
   * cannot stamp the decks it adds with "now" (that made two runs over the
   * same save differ). Callers that just need the factory seed omit it.
   */
  function wordbookDecks(stamp) {
    const books = window.Wordbooks;
    if (!books) return [];
    const at = Number.isFinite(stamp) ? stamp : now();
    const dueAt = at - 1000;
    return WORDBOOK_DECKS.reduce((decks, meta) => {
      const book = books[meta.key];
      if (!book || !Array.isArray(book.words) || !book.words.length) return decks;
      decks.push({
        id: meta.id,
        builtinKey: 'deck.' + meta.key,
        color: meta.color,
        createdAt: at,
        cards: book.words.map(([front, phonetic, back]) => ({
          id: meta.id + '-' + front,
          front,
          back,
          phonetic: phonetic || '',
          ease: 2.5,
          interval: 0,
          dueAt,
          reps: 0,
          lapses: 0,
          lastReview: null,
        })),
      });
      return decks;
    }, []);
  }

  /** The Word Garden state on its own — the game migration needs it too. */
  function seedGame() {
    return {
      version: 2,
      best: 0,
      rounds: 0,
      lastScore: 0,
      correct: 0,
      wrong: 0,
      progress: {},
      endless: { best: 0, bestCombo: 0, runs: 0 },
      daily: { day: '', score: 0, stars: 0 },
      unlock: { level: 'w1-1', failStreak: 0 },
      stats: { fever: 0, gold: 0, boss: 0, blooms: 0 },
    };
  }

  function seedData() {
    return {
      version: SCHEMA_VERSION,
      profile: { name: '', joinedAt: now(), onboarded: false },
      settings: {
        lang: 'en',
        theme: 'light',
        focusMinutes: 30,
        blockApps: [],
        sound: true,
        weeklyGoalMin: 150,
        pauseMedia: true,
        background: { custom: '', name: '', dim: 0.58 },
      },
      decks: [
        ...wordbookDecks(),
        {
          id: 'deck-en',
          builtinKey: 'deck.en',
          color: 'sage',
          createdAt: now(),
          cards: seedCards([
            ['serendipity', '偶然的美好发现'],
            ['resilient', '有韧性的，能恢复的'],
            ['ambiguous', '模棱两可的'],
            ['meticulous', '一丝不苟的'],
            ['ephemeral', '短暂的'],
            ['candid', '坦率的'],
            ['nuance', '细微差别'],
            ['ponder', '沉思，仔细考虑'],
            ['threshold', '门槛；临界点'],
            ['coherent', '连贯的'],
            ['diligent', '勤奋的'],
            ['spontaneous', '自发的，即兴的'],
          ]),
        },
        {
          id: 'deck-design',
          builtinKey: 'deck.design',
          color: 'sand',
          createdAt: now(),
          cards: seedCards([
            ['contrast', '对比'],
            ['hierarchy', '层级'],
            ['negative space', '留白'],
            ['saturation', '饱和度'],
            ['kerning', '字距调整'],
            ['palette', '配色方案'],
            ['rhythm', '节奏（重复与间距）'],
            ['balance', '平衡'],
          ]),
        },
        {
          id: 'deck-bio',
          builtinKey: 'deck.bio',
          color: 'sky',
          createdAt: now(),
          cards: seedCards([
            ['mitochondria', '线粒体（细胞的能量工厂）'],
            ['photosynthesis', '光合作用'],
            ['enzyme', '酶'],
            ['osmosis', '渗透作用'],
            ['nucleus', '细胞核'],
            ['respiration', '呼吸作用'],
            ['homeostasis', '稳态'],
            ['protein', '蛋白质'],
          ]),
        },
      ],
      sessions: [],
      daily: {},
      goals: [
        { id: uid(), builtinKey: 'goal.sample1', text: '', done: false },
        { id: uid(), builtinKey: 'goal.sample2', text: '', done: false },
      ],
      notes: {},
      moods: {},
      /**
       * The lobby's offline mirror of finished runs (see domain/games.js).
       * Small on purpose: the leaderboard lives in MySQL, this is what the
       * records section can still show with the server down.
       */
      games: { log: [] },
      /**
       * One Line Apart progress. `hero` empty means the character screen still
       * has to run; `unlock` is the furthest stage reached, `stars` a map from
       * stage id to 0–3; `introSeen` gates the intro film to the first visit.
       */
      battle: { hero: '', stars: {}, unlock: 'w1-1', introSeen: false },
      /**
       * Signal Maze progress: best stars per level, how many levels are open
       * (1-based count, so a fresh profile can play level 1) and whether the
       * intro film has been shown.
       */
      signal: { stars: {}, unlocked: 1, introSeen: false },
      /**
       * Completion medals: `{ [medalId]: { at, text } }`. Whether a medal is
       * earned is derived from the two games' star maps, never stored — only
       * the date it was first earned and the line engraved on its plate live
       * here, because the progress cannot remember either.
       */
      medals: {},
      /**
       * The cat. `decayAt` is the anchor for the "you stopped feeding me"
       * penalty, so opening the page repeatedly cannot charge twice.
       */
      pet: {
        affection: 0,
        food: { kibble: 0, can: 0 },
        tasks: [],
        refreshedAt: 0,
        lastFedAt: 0,
        decayAt: 0,
      },
      game: seedGame(),
      /**
       * `count` is the run that is still alive, `total` is every day that ever
       * counted — the streak medals are milestones of `total`, so a single
       * missed Sunday must not take 200 days of work away.
       */
      streak: { count: 0, lastDay: null, total: 0 },
    };
  }

  /* ---------------------------- game (v2) --------------------------- */

  /**
   * Word Garden v2 migration (GDD §6).
   * `mergeDefaults` can only merge the top level — `progress / endless /
   * daily / unlock / stats` are nested, so an old save would otherwise
   * overwrite them wholesale and drop every new field. Merge layer by layer.
   * `best / rounds / lastScore / correct / wrong` keep their names: home.js
   * and stats.js still read them directly.
   */
  function migrateGame(base, loaded) {
    const g = Object.assign({}, base, loaded || {});
    g.progress = Object.assign({}, loaded && loaded.progress);
    g.endless = Object.assign({}, base.endless, (loaded && loaded.endless) || {});
    g.daily = Object.assign({}, base.daily, (loaded && loaded.daily) || {});
    g.unlock = Object.assign({}, base.unlock, (loaded && loaded.unlock) || {});
    g.stats = Object.assign({}, base.stats, (loaded && loaded.stats) || {});
    if (!loaded || loaded.version !== 2) {
      // Old save = the endless prototype: inherit its best score, keep the
      // five legacy counters untouched, start with a clean map.
      g.endless.best = Math.max(g.endless.best || 0, (loaded && loaded.best) || 0);
      g.version = 2;
    }
    return g;
  }

  /* ---------------------------- schema ---------------------------- */

  /**
   * The migration chain, keyed by the version the data comes FROM:
   * MIGRATIONS[1] upgrades a v1 save to v2, MIGRATIONS[2] would upgrade a
   * v2 save to v3, and so on. A step must be idempotent: running it on a
   * save that is already migrated changes nothing.
   */
  const MIGRATIONS = {
    1: (data) => migrateV1toV2(data),
    2: (data) => migrateV2toV3(data),
    3: (data) => migrateV3toV4(data),
  };

  /**
   * v1 -> v2.
   *  - the Word Garden counters move into their nested v2 shape (this is
   *    the migration that used to be an orphan case in `mergeDefaults`);
   *  - the phase-2 / phase-3 slices get their version stamped and their
   *    items repaired one by one (a flipped pack or a lesson note written
   *    before a field existed);
   *  - the top level version becomes 2.
   */
  function migrateV1toV2(raw) {
    const data = Object.assign({}, raw);
    data.game = migrateGame(seedGame(), data.game);
    if (window.Programs && typeof window.Programs.migrate === 'function') {
      data.programs = window.Programs.migrate(data.programs);
    }
    if (window.Curriculum && typeof window.Curriculum.migrate === 'function') {
      data.curriculum = window.Curriculum.migrate(data.curriculum);
    }
    data.version = 2;
    return data;
  }

  /**
   * Add every bundled wordbook deck the save does not have yet.
   *
   * A migration, not a one-off seed edit, because an existing save already
   * has a `decks` array and `mergeDefaults` would keep it wholesale. The
   * step only fills the gap: a deck with the same id or builtinKey is left
   * alone, so running it twice adds nothing (the migration contract).
   *
   * Returns the deck array rather than mutating, so both version steps can
   * share it and a caller can see exactly what was appended.
   */
  function addWordbookDecks(raw) {
    const decks = Array.isArray(raw.decks) ? raw.decks.slice() : [];
    const present = new Set(decks.map((deck) => deck.builtinKey || deck.id));
    // Anchor the new decks to the save itself (join time, else the epoch):
    // the same save must always migrate to the same bytes.
    const stamp = Number(raw.profile && raw.profile.joinedAt) || 0;
    for (const deck of wordbookDecks(stamp)) {
      if (present.has(deck.builtinKey) || present.has(deck.id)) continue;
      decks.push(deck);
      present.add(deck.builtinKey);
    }
    return decks;
  }

  /** v2 -> v3: the save predates the exam decks, so it gets whichever ones
   *  the shipped wordbook carries (CET-4 / CET-6 originally, and now also
   *  IELTS / TOEFL — a v2 save skips straight to the current list). */
  function migrateV2toV3(raw) {
    const data = Object.assign({}, raw);
    data.decks = addWordbookDecks(raw);
    data.version = 3;
    return data;
  }

  /** v3 -> v4: add the IELTS and TOEFL decks to a save that already has
   *  CET-4 / CET-6. Idempotent: an already-present deck is skipped. */
  function migrateV3toV4(raw) {
    const data = Object.assign({}, raw);
    data.decks = addWordbookDecks(raw);
    data.version = 4;
    return data;
  }

  /**
   * A migration step must never eat user data. The lists the app cannot
   * work without are counted before and after every step: a step that
   * makes them smaller is a bug, and a bug must not be written back to the
   * disk as if it were an upgrade.
   */
  const GUARDED_LISTS = ['decks', 'sessions'];

  function guardShrink(before, after, step) {
    for (const key of GUARDED_LISTS) {
      const had = Array.isArray(before[key]) ? before[key].length : 0;
      const has = Array.isArray(after[key]) ? after[key].length : 0;
      if (has < had) {
        throw new Error(
          'migration to v' +
            step +
            ' dropped ' +
            key +
            ' (' +
            had +
            ' -> ' +
            has +
            '): the user data would be lost',
        );
      }
    }
  }

  /**
   * Run the migration chain over a loaded save.
   * A save without a usable version is a v1 save — that is the format this
   * app wrote first, and the one where the missing fields live.
   */
  function migrateSchema(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const parsed = Number(raw.version);
    let version = Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
    let data = raw;
    if (version > SCHEMA_VERSION) {
      // A save from a newer build: leave its shape alone and never claim
      // it is older than it is.
      return Object.assign({}, raw);
    }
    while (version < SCHEMA_VERSION) {
      const step = MIGRATIONS[version];
      // A gap in the chain is a bug, not a reason to skip: the data would
      // be half migrated and written back as if it were fine.
      if (!step) throw new Error('missing migration for version ' + version);
      const before = data;
      const next = step(data);
      if (!next || typeof next !== 'object')
        throw new Error('migration for version ' + version + ' returned nothing');
      guardShrink(before, next, version + 1);
      data = next;
      version += 1;
    }
    if (version >= SCHEMA_VERSION) data.version = SCHEMA_VERSION;
    return data;
  }

  /** Migrate a save object without touching the caller's copy. */
  function migrateCopy(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    let copy = null;
    try {
      copy = JSON.parse(JSON.stringify(raw));
    } catch (_) {
      return null;
    }
    return migrateSchema(copy);
  }

  /* ----------------------------- storage ---------------------------- */

  let data = seedData();
  let saveTimer = null;
  let dataPath = '';
  let storeVersion = SCHEMA_VERSION;

  /**
   * The six states of a load:
   *   ok        the file is there and fits the schema
   *   missing   first run — the factory seed is the right answer
   *   recovered the file was damaged and a backup was put back
   *   corrupt   the file is damaged (or has the wrong shape) and no backup
   *             could be used: the file on disk stays untouched and writing
   *             is blocked until the user restores or resets
   *   future    the file was written by a newer build: nothing is merged,
   *             nothing is migrated, nothing is written
   *   error     the read or the migration chain broke unexpectedly
   */
  let loadState = 'missing';
  let loadError = '';
  let loadCode = '';
  let recoveredFrom = '';
  let corruptPath = '';
  let writeBlocked = false;

  let lastSaveError = '';
  let saveState = 'idle';
  let lastNotice = '';
  let lastNoticeAt = 0;
  const saveListeners = new Set();

  const fileName = (p) =>
    String(p || '')
      .split(/[\\/]/)
      .pop();

  /* ------------------------------ messages ---------------------------- */

  /**
   * The strings of the storage layer. The shared dictionary wins as soon as
   * it carries the key; until it does, both languages live here so the user
   * is never left with an English only message.
   */
  const MESSAGES = {
    en: {
      corrupt:
        'Your save file was damaged. A copy of it was kept as {file} and nothing was overwritten.',
      archiveFailed:
        'The original save could not be safely archived. No backup was restored. The original and backups are unchanged, and writing is paused. Check free space and folder permissions before retrying.',
      recovered: 'Your save was restored from the backup {file}.',
      saveFailed: 'Save failed: {error}',
      writeBlocked:
        'Your save is protected: nothing is written until you restore a backup or reset the app.',
      future:
        'This save was written by a newer version of BAIStudy. It was left untouched — please update the app.',
      shapeInvalid: 'Your save file has an unexpected shape ({error}). It was left untouched.',
      readFailed: 'Your save file could not be read ({error}). Nothing was changed.',
    },
    zh: {
      corrupt: '存档文件已损坏。原始内容已另存为 {file}，原文件没有被覆盖。',
      archiveFailed:
        '无法安全归档原存档，未从备份恢复。原件和备份均未改动，写入已暂停。请检查磁盘空间和目录权限后再试。',
      recovered: '存档已从备份 {file} 恢复。',
      saveFailed: '保存失败：{error}',
      writeBlocked: '存档处于保护状态：在恢复备份或重置应用之前，不会写入任何内容。',
      future: '这份存档由更新版本的 BAIStudy 写入，已原样保留，请升级应用后再打开。',
      shapeInvalid: '存档文件的结构异常（{error}），已原样保留，未做任何改动。',
      readFailed: '存档文件无法读取（{error}），未做任何改动。',
    },
  };

  function text(key, vars) {
    const dictKey = 'store.' + key;
    if (typeof window.t === 'function') {
      const viaDict = window.t(dictKey, vars);
      if (viaDict && viaDict !== dictKey) return viaDict;
    }
    const lang = (window.I18N && window.I18N.lang) || 'en';
    const table = MESSAGES[lang] || MESSAGES.en;
    let out = table[key] || MESSAGES.en[key] || key;
    if (vars) {
      out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
    }
    return out;
  }

  function emit(evt, payload) {
    try {
      if (window.Luma && window.Luma.bus && typeof window.Luma.bus.emit === 'function') {
        window.Luma.bus.emit(evt, payload);
      }
    } catch (_) {
      /* the bus may not be up yet */
    }
  }

  function notify(message, kind) {
    try {
      if (window.UI && typeof window.UI.toast === 'function')
        window.UI.toast(message, kind || 'warn');
    } catch (_) {
      /* the UI may not be up yet */
    }
    emit('store:notice', { message, kind: kind || 'warn' });
  }

  /** One notice per failure — a failing disk must not spam the user. */
  function notifyOnce(message) {
    const at = now();
    if (message === lastNotice && at - lastNoticeAt < 5000) return;
    lastNotice = message;
    lastNoticeAt = at;
    notify(message, 'warn');
  }

  function setSaveState(state, error) {
    saveState = state;
    if (state === 'error') lastSaveError = String(error || 'unknown error');
    if (state === 'ok') lastSaveError = '';
    saveListeners.forEach((fn) => {
      try {
        fn(saveState, lastSaveError);
      } catch (_) {
        /* a listener must not break the save */
      }
    });
    emit(state === 'error' ? 'store:save-error' : 'store:saved', { error: lastSaveError });
  }

  /** The paths the app cannot work without. */
  const CRITICAL_SHAPE = {
    decks: 'array',
    sessions: 'array',
    daily: 'object',
    notes: 'object',
    moods: 'object',
  };

  /**
   * A save with the wrong shape is damage too: valid JSON with
   * `decks: "oops"` used to be silently replaced by the three factory
   * decks, and the user never learned about it.
   */
  function validateDocument(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ok: false, error: 'the save is not an object' };
    }
    for (const key of Object.keys(CRITICAL_SHAPE)) {
      const want = CRITICAL_SHAPE[key];
      const value = raw[key];
      if (value === undefined || value === null) continue; // absent: the defaults fill it
      const actual = Array.isArray(value) ? 'array' : typeof value;
      if (actual !== want) {
        return { ok: false, error: `"${key}" should be ${want}, found ${actual}` };
      }
    }
    return { ok: true, error: '' };
  }

  /**
   * The first value in the store that the IPC layer cannot clone (a
   * function, a DOM node …). It is only used to explain a failed write.
   */
  function findUncloneable(value, path, depth) {
    const p = path || 'data';
    if (depth > 14 || value === null || typeof value !== 'object') return null;
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i += 1) {
        const hit = findUncloneable(value[i], p + '[' + i + ']', depth + 1);
        if (hit) return hit;
      }
      return null;
    }
    for (const key of Object.keys(value)) {
      const hit = findUncloneable(value[key], p + '.' + key, depth + 1);
      if (hit) return hit;
    }
    return null;
  }

  function mergeDefaults(loaded) {
    const base = seedData();
    if (!loaded || typeof loaded !== 'object' || Array.isArray(loaded)) return base;
    // The version comes from the save itself, not from the merged result:
    // a save without a version field is a v1 save.
    const migrated = migrateSchema(loaded) || loaded;
    const out = Object.assign({}, base, migrated);
    out.profile = Object.assign({}, base.profile, migrated.profile || {});
    out.settings = Object.assign({}, base.settings, migrated.settings || {});
    out.settings.background = Object.assign(
      { custom: '', name: '', dim: 0.58 },
      (migrated.settings && migrated.settings.background) || {},
    );
    out.game = migrateGame(base.game, migrated.game);
    out.streak = Object.assign({}, base.streak, migrated.streak || {});
    out.decks = Array.isArray(migrated.decks) ? migrated.decks : base.decks;
    out.sessions = Array.isArray(migrated.sessions) ? migrated.sessions : [];
    out.goals = Array.isArray(migrated.goals) ? migrated.goals : [];
    out.daily = migrated.daily && typeof migrated.daily === 'object' ? migrated.daily : {};
    out.notes = migrated.notes && typeof migrated.notes === 'object' ? migrated.notes : {};
    out.moods = migrated.moods && typeof migrated.moods === 'object' ? migrated.moods : {};
    return out;
  }

  /**
   * Load the save.
   *
   * 桌面端只返回可加载的文档；旧桥接和浏览器路径也必须先检查版本，
   * 不能用当前结构校验未来版本，更不能把它交给页面。
   */
  async function load() {
    let status = 'missing';
    let payload = null;
    let meta = {};
    try {
      if (window.luma && window.luma.store) {
        const res = await window.luma.store.load();
        if (res && typeof res === 'object' && typeof res.status === 'string') {
          status = res.status;
          payload = res.data || null;
          meta = res;
        } else if (res && typeof res === 'object') {
          status = 'ok'; // an older main process without the envelope
          payload = res;
        }
        dataPath = await window.luma.store.path();
      } else {
        const raw = localStorage.getItem(KEY);
        payload = raw ? JSON.parse(raw) : null;
        status = payload ? 'ok' : 'missing';
      }
    } catch (err) {
      status = 'error';
      payload = null;
      meta = { error: String(err && err.message) };
    }

    recoveredFrom = String((meta && meta.recoveredFrom) || '');
    corruptPath = String((meta && meta.corruptPath) || '');
    loadError = String((meta && meta.error) || '');
    loadCode = String((meta && meta.code) || '');
    writeBlocked = false;

    if (status === 'future' || (payload && isFutureVersion(payload.version))) {
      return enterProtectedState('future', loadError);
    }
    if (status === 'corrupt' || status === 'error') return enterProtectedState(status, loadError);

    if (status !== 'missing' && payload) {
      const shape = validateDocument(payload);
      if (!shape.ok) return enterProtectedState('corrupt', shape.error);
    }

    try {
      data = mergeDefaults(payload);
    } catch (err) {
      return enterProtectedState('error', String(err && err.message));
    }

    loadState = status === 'missing' ? 'missing' : recoveredFrom ? 'recovered' : 'ok';
    storeVersion = Number(data.version) || SCHEMA_VERSION;
    emit('store:loaded', { loadState, writeBlocked, recoveredFrom, corruptPath });
    if (recoveredFrom) notify(text('recovered', { file: fileName(recoveredFrom) }), 'warn');
    if (data.settings.lang !== 'zh') data.settings.lang = 'en';
    return data;
  }

  /**
   * A state in which nothing may be written: the file on disk is damaged,
   * has the wrong shape, comes from a newer build, or could not be read.
   * The UI gets a shape to draw; the file stays exactly as it is.
   */
  function enterProtectedState(state, error) {
    loadState = state;
    loadError = String(error || '');
    writeBlocked = true;
    data = seedData();
    storeVersion = SCHEMA_VERSION;
    // 引导完成会触发保存；只读视图不展示引导，也不接管原档。
    data.profile.onboarded = true;
    if (loadCode === 'ARCHIVE_FAILED') {
      notify(text('archiveFailed'), 'warn');
    } else if (state === 'corrupt' && corruptPath) {
      notify(text('corrupt', { file: fileName(corruptPath) }), 'warn');
    } else if (state === 'future') {
      notify(text('future'), 'warn');
    } else if (state === 'error') {
      notify(text('readFailed', { error: loadError }), 'warn');
    } else {
      notify(text('shapeInvalid', { error: loadError }), 'warn');
    }
    emit('store:loaded', { loadState, writeBlocked, recoveredFrom, corruptPath });
    return data;
  }

  /**
   * Write the save and check the answer.
   *
   * The store object goes to the main process as it is: the IPC layer
   * clones it when the message is sent, so a later mutation cannot change
   * what is written. The old `JSON.parse(JSON.stringify(data))` copy only
   * added a full serialise + parse of the whole save to every write.
   */
  async function persist() {
    if (writeBlocked) {
      // Not one byte is written while the save is protected.
      const reason = loadState === 'future' ? text('future') : text('writeBlocked');
      setSaveState('error', reason);
      notifyOnce(reason);
      return false;
    }
    if (window.luma && window.luma.store) {
      let res = null;
      try {
        res = await window.luma.store.save(data);
      } catch (err) {
        console.error(
          '[store] save failed: ' + String(err && err.message) + ' bad=' + findUncloneable(data),
        );
        res = { ok: false, error: String(err && err.message), code: 'IPC_FAILED' };
      }
      if (!res || res.ok !== true) {
        const detail = (res && res.error) || 'unknown error';
        setSaveState('error', detail);
        notifyOnce(text('saveFailed', { error: detail }));
        return false;
      }
      setSaveState('ok', '');
      return true;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      setSaveState('ok', '');
      return true;
    } catch (err) {
      const detail = String(err && err.message);
      setSaveState('error', detail);
      notifyOnce(text('saveFailed', { error: detail }));
      return false;
    }
  }

  /**
   * Save, debounced. The returned promise settles when the write is done,
   * so a caller can wait for the result instead of guessing.
   */
  let pendingPromise = null;
  let pendingResolve = null;

  function save(immediate) {
    if (immediate) {
      clearTimeout(saveTimer);
      saveTimer = null;
      const result = persist();
      if (pendingResolve) {
        const resolve = pendingResolve;
        pendingResolve = null;
        pendingPromise = null;
        Promise.resolve(result).then(resolve);
      }
      return result;
    }
    if (!pendingPromise) {
      pendingPromise = new Promise((resolve) => {
        pendingResolve = resolve;
      });
    }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      const resolve = pendingResolve;
      pendingResolve = null;
      pendingPromise = null;
      Promise.resolve(persist()).then(resolve);
    }, 240);
    return pendingPromise;
  }

  /* ------------------------------ helpers --------------------------- */

  const api = {
    get data() {
      return data;
    },
    get path() {
      return dataPath;
    },
    /** The schema version this build writes. */
    SCHEMA_VERSION,
    /** The version of the save that is loaded (the top level `version`). */
    get version() {
      return storeVersion;
    },

    /* ---- load state: ok | missing | recovered | corrupt | future | error ---- */
    get loadState() {
      return loadState;
    },
    /** Alias of loadState — the shell reads this one. */
    get status() {
      return loadState;
    },
    /** Everything the shell needs to explain a damaged save. */
    get recovery() {
      return {
        status: loadState,
        error: loadError,
        code: loadCode,
        recoveredFrom,
        corruptPath,
        writeBlocked,
      };
    },
    get loadError() {
      return loadError;
    },
    get recoveredFrom() {
      return recoveredFrom;
    },
    get corruptPath() {
      return corruptPath;
    },
    /** True while nothing may be written (damaged / newer build / error). */
    get writeBlocked() {
      return writeBlocked;
    },
    /** 'idle' | 'saving' | 'ok' | 'error' */
    get saveState() {
      return saveState;
    },
    get lastSaveError() {
      return lastSaveError;
    },
    /** Subscribe to save results: (state, error) => void. */
    onSaveState(cb) {
      if (typeof cb !== 'function') return () => {};
      saveListeners.add(cb);
      return () => saveListeners.delete(cb);
    },

    /**
     * Write the save right now and wait for it, for the window-close path.
     *
     * `save()` answers with a promise, so a window that closes while the write
     * is still in flight can lose the last keystrokes. The preload bridge
     * exposes a blocking channel for exactly that moment. A protected save
     * still refuses to write a single byte, and without the blocking channel
     * (the browser fallback) the ordinary write is fired instead — the result
     * then says "not confirmed" rather than claiming success.
     *
     * @returns {boolean} true only when the bytes are known to be on disk.
     */
    flushSync() {
      if (writeBlocked) return false;
      clearTimeout(saveTimer);
      saveTimer = null;
      let ok = false;
      const bridge = window.luma && window.luma.store;
      if (bridge && typeof bridge.flush === 'function') {
        let res = null;
        try {
          res = bridge.flush(data);
        } catch (err) {
          const detail = String(err && err.message);
          console.error('[store] flush failed: ' + detail + ' bad=' + findUncloneable(data));
          setSaveState('error', detail);
        }
        if (res && res.ok === true) {
          setSaveState('ok', '');
          ok = true;
        } else if (res) {
          setSaveState('error', res.error || 'unknown error');
        }
      } else {
        persist();
      }
      // Whoever is waiting on the debounced save must not be left hanging:
      // this write is the answer to that promise now.
      if (pendingResolve) {
        const resolve = pendingResolve;
        pendingResolve = null;
        pendingPromise = null;
        resolve(ok);
      }
      return ok;
    },

    /** The files a user could restore from (needs the preload bridge). */
    backups() {
      const bridge = window.luma && window.luma.store;
      if (bridge && typeof bridge.backups === 'function') return bridge.backups();
      return Promise.resolve([]);
    },
    /** Put one of those candidates back. */
    async restoreBackup(p) {
      if (loadState === 'future') {
        return { ok: false, code: 'FUTURE_SCHEMA', error: text('future') };
      }
      const bridge = window.luma && window.luma.store;
      if (!bridge || typeof bridge.restore !== 'function') {
        return { ok: false, error: 'restore is not available' };
      }
      const result = await bridge.restore(p);
      if (result && !result.ok && result.code === 'ARCHIVE_FAILED') {
        loadCode = result.code;
        recoveredFrom = '';
        corruptPath = '';
        enterProtectedState(result.status === 'corrupt' ? 'corrupt' : 'error', result.error);
      }
      return result;
    },

    /** Migrate a save object (a copy — the input is left alone). */
    migrate: migrateCopy,
    /** The migration chain, exposed so it can be checked on its own. */
    migrations: {
      CURRENT_VERSION: SCHEMA_VERSION,
      MIGRATIONS,
      runMigrations: migrateSchema,
      validateDocument,
    },
    load,
    save,
    dayKey,
    uid,

    today() {
      return (
        data.daily[dayKey()] || { focusMin: 0, reviewed: 0, sessions: 0, correct: 0, wrong: 0 }
      );
    },

    touch() {
      // streak bookkeeping — one active day extends the streak
      const today = dayKey();
      if (data.streak.lastDay === today) return;
      // A save written before `total` existed carries no history there; count
      // the days it already has on disk before adding today.
      if (!data.streak.total) data.streak.total = countedBefore(today);
      const yesterday = dayKey(now() - DAY);
      data.streak.count = data.streak.lastDay === yesterday ? (data.streak.count || 0) + 1 : 1;
      data.streak.total = (data.streak.total || 0) + 1;
      data.streak.lastDay = today;
      // Crossing a milestone should date itself now, not the next time the
      // wall is opened. The caller saves right after touch(), so the stamp
      // lands on disk with the day it belongs to.
      if (window.Medals && typeof window.Medals.mark === 'function') window.Medals.mark();
    },

    /**
     * Days that ever counted, not the run that is still alive. Used by the
     * check-in milestones (7 / 30 / 100 / 365), which are about accumulated
     * work: breaking a streak must not take a medal back.
     */
    streakTotal() {
      const stored = data.streak.total;
      if (stored > 0) return stored;
      // Pre-`total` saves: derive from the daily buckets, which are history.
      return Object.keys(data.daily).filter((k) => hasActivity(data.daily[k])).length;
    },

    bucket(dateKey) {
      const k = dateKey || dayKey();
      if (!data.daily[k])
        data.daily[k] = { focusMin: 0, reviewed: 0, sessions: 0, correct: 0, wrong: 0 };
      return data.daily[k];
    },

    deck(id) {
      return data.decks.find((d) => d.id === id) || null;
    },

    deckTitle(deck) {
      if (!deck) return '';
      return deck.builtinKey ? window.t(deck.builtinKey) : deck.title || 'Untitled';
    },

    dueCards(deck, at) {
      return window.SRS.due(deck.cards, at);
    },

    dueTotal() {
      return data.decks.reduce((sum, d) => sum + api.dueCards(d).length, 0);
    },

    schedule(card, grade) {
      // scheduling math lives in domain/srs.js so every surface shares it
      return window.SRS.grade(card, grade);
    },

    recordReview(count) {
      const b = api.bucket();
      b.reviewed += count;
      api.touch();
      save();
    },

    logFocus(minutes, note, completed) {
      const session = {
        id: uid(),
        minutes,
        note: note || '',
        completed: Boolean(completed),
        startedAt: now() - minutes * 60000,
        endedAt: now(),
      };
      data.sessions.unshift(session);
      if (data.sessions.length > 300) data.sessions.length = 300;
      const b = api.bucket();
      b.focusMin += minutes;
      b.sessions += 1;
      api.touch();
      save(true);
      return session;
    },

    recordGame(correct, wrong, score) {
      const g = data.game;
      g.rounds += 1;
      g.lastScore = score;
      g.correct += correct;
      g.wrong += wrong;
      if (score > g.best) g.best = score;
      const b = api.bucket();
      b.correct += correct;
      b.wrong += wrong;
      api.touch();
      save();
    },

    /* ---- Word Garden v2 writes (levels / endless / daily / counters) ---- */

    /** Store one campaign attempt. `stars`/`score` only ever move upwards. */
    saveLevelResult(levelId, result) {
      const g = data.game;
      const prev = g.progress[levelId] || { stars: 0, best: 0, clearedAt: 0 };
      const next = {
        stars: Math.max(prev.stars || 0, result.stars || 0),
        best: Math.max(prev.best || 0, result.score || 0),
        clearedAt: result.cleared ? now() : prev.clearedAt || 0,
      };
      g.progress[levelId] = next;
      g.unlock.failStreak = result.cleared ? 0 : (g.unlock.failStreak || 0) + 1;
      save();
      return next;
    },

    /** Move the "furthest unlocked stage" pointer (also used by rescue unlock). */
    unlockLevel(levelId) {
      if (!levelId) return;
      data.game.unlock.level = levelId;
      data.game.unlock.failStreak = 0;
      save();
    },

    saveEndlessRun(score, bestCombo) {
      const e = data.game.endless;
      e.runs = (e.runs || 0) + 1;
      e.best = Math.max(e.best || 0, score || 0);
      e.bestCombo = Math.max(e.bestCombo || 0, bestCombo || 0);
      save();
    },

    /** Daily keeps only today's best; a new day clears yesterday's number. */
    saveDailyResult(day, score, stars) {
      const d = data.game.daily;
      const fresh = d.day !== day;
      d.day = day;
      d.score = fresh ? score || 0 : Math.max(d.score || 0, score || 0);
      d.stars = fresh ? stars || 0 : Math.max(d.stars || 0, stars || 0);
      save();
    },

    /** Today's daily row, without mutating the save. */
    gameDaily() {
      const d = data.game.daily;
      const key = dayKey();
      if (d.day !== key) return { day: key, score: 0, stars: 0, played: false };
      return { day: key, score: d.score || 0, stars: d.stars || 0, played: (d.score || 0) > 0 };
    },

    /** Lifetime gameplay counters (fever entries / gold bubbles / bosses / blooms). */
    addGameStats(delta) {
      const s = data.game.stats;
      Object.keys(delta || {}).forEach((k) => {
        if (typeof delta[k] === 'number') s[k] = (s[k] || 0) + delta[k];
      });
      save();
    },

    weekStats() {
      const out = [];
      for (let i = 6; i >= 0; i--) {
        const ts = now() - i * DAY;
        const k = dayKey(ts);
        const b = data.daily[k] || { focusMin: 0, reviewed: 0, sessions: 0 };
        out.push({
          key: k,
          date: new Date(ts),
          focusMin: b.focusMin || 0,
          reviewed: b.reviewed || 0,
          sessions: b.sessions || 0,
        });
      }
      return out;
    },

    /**
     * 终身专注时长。
     *
     * 明细（data.sessions）只保留最近 300 条，用它求和会让累计随使用
     * 越算越少：第 301 次专注之后，最早那次就从总数里消失了。每日桶
     * （data.daily[k].focusMin）在每次记录时同步累加，而且从不被清理，
     * 所以终身累计从每日桶汇总。明细求和只作为旧存档的兜底——那些
     * 存档可能没有每日专注字段——取两者较大值，迁移后数字不会变小。
     */
    focusMinutesTotal() {
      const dailySum = Object.keys(data.daily).reduce(
        (sum, key) => sum + ((data.daily[key] && data.daily[key].focusMin) || 0),
        0,
      );
      const listedSum = data.sessions.reduce((s, x) => s + (x.minutes || 0), 0);
      return Math.max(dailySum, listedSum);
    },

    mastery(deck) {
      return window.SRS.mastery(deck.cards);
    },

    /**
     * Start over.
     *
     * The disk comes first: the in-memory state must never claim more than
     * the disk holds. If the write is refused, the app keeps showing what
     * it had — a user who sees an empty app while their data is still on
     * disk gives up on recovering it. The failure reason travels back too:
     * "disk full" and "the file is in use" need different words.
     */
    reset() {
      if (loadState === 'future') {
        const reason = text('future');
        setSaveState('error', reason);
        notifyOnce(reason);
        return Promise.resolve(false);
      }
      const lang = data.settings.lang;
      const seed = seedData();
      seed.settings.lang = lang;
      seed.profile.onboarded = true;
      const bridge = window.luma && window.luma.store;
      const result =
        bridge && typeof bridge.reset === 'function'
          ? bridge.reset(seed)
          : bridge && typeof bridge.save === 'function'
            ? bridge.save(seed)
            : Promise.resolve({ ok: false, error: 'the store bridge is not available' });
      return result.then((res) => {
        if (!res || res.ok !== true) {
          const detail = (res && res.error) || 'unknown error';
          setSaveState('error', detail);
          notifyOnce(text('saveFailed', { error: detail }));
          emit('store:save-error', { error: detail, action: 'reset' });
          return false; // the memory keeps the state it had
        }
        // the write is on the disk — now the app may start over
        data = seed;
        writeBlocked = false;
        loadState = 'ok';
        loadError = '';
        loadCode = '';
        recoveredFrom = '';
        corruptPath = '';
        storeVersion = SCHEMA_VERSION;
        setSaveState('ok', '');
        return true;
      });
    },

    exportJSON() {
      return JSON.stringify(data, null, 2);
    },
  };

  window.Store = api;
})();
