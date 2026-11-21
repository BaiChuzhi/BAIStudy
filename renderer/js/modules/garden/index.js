'use strict';

/**
 * Play — Word Garden 2.0
 *
 * A falling-word game fed by the learner's own cards. Three modes share one
 * engine and one table of tuning constants (WORLDS / LEVELS / ENDLESS_STEPS),
 * so balance work never touches logic. Every number comes from
 * design/gdd/word-garden-2.md — change the table, not the code.
 *
 * Screens: menu → map → playing → paused → result. One render() builds the
 * DOM, screens only toggle `hidden` and refill their own contents.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;

  /* =============================== tables =============================== */

  const STAGE_H = 460; // battle stage height, locked (GDD §12)
  const SPAWN_Y = 128; // bubble TOP edge at spawn
  const FLOOR_BOTTOM = 444; // landing line = bubble BOTTOM edge (460 - 16)
  const SPEED_SCALE = 0.905; // table speeds assume 306px of travel; real travel is 277px
  const EDGE = 14; // horizontal breathing room for bubbles
  const GAP_MIN = 12; // min horizontal gap between bubbles (GDD §4.3)
  const PETAL_CAP = 40; // concurrent particles (GDD §12 motion budget)
  const GARDEN_SLOTS = 12;
  const HEART_CAP = 4;
  const IDLE_PAUSE = 60; // s of no input → auto pause (GDD §9 #6)
  const RUN_CAP = 600; // s → forced settlement (GDD §9 #6)
  const BOSS_RAGE_EVERY = 3;
  const BOSS_RAGE_TIME = 6;

  const FEVER_AT = 8;
  const FEVER_BASE = 10;
  const FEVER_EXTEND = 1.5;
  const FEVER_MAX = 16;
  const FEVER_MULT = 2;
  const FEVER_SLOW = 0.9;
  const FEVER_GOLD = 0.35;
  const COMBO_GIFTS = [5, 10, 15, 20];

  const ITEM_KEYS = ['freeze', 'purify', 'hint', 'shield'];
  const ITEM_CAP = { freeze: 3, purify: 3, hint: 3, shield: 2 };
  const ITEM_ICON = { freeze: 'snowflake', purify: 'droplet', hint: 'bulb', shield: 'heartShield' };
  const ITEM_KEY = { freeze: 'F', purify: 'P', hint: 'H', shield: 'S' };

  /**
   * Word Garden's painted art, produced by `tools/prepare-game-art.js` from
   * `素材/游戏1素材/`: five island backdrops plus two level-select maps. The maps
   * carry baked labels, so the language picks the sheet rather than us painting
   * text over them.
   */
  const ART = {
    dir: '../assets/games/word-garden/',
  };

  const art = (name) => ART.dir + name;

  /** The painted map, used as the backdrop of the menu and the select screen. */
  const mapArt = () => art('scene/map.jpg');

  const IMG = {
    mascot: '../assets/img/mascot-sprout-96.png',
  };

  /**
   * Five islands, one painted backdrop each. `gate` = stars needed in the
   * *previous* world before this one opens; four stages per world means a
   * maximum of twelve, so eight is "most of them, not all".
   */
  const WORLDS = [
    { n: 1, bg: 'world-1-meadow.jpg', gate: 0 },
    { n: 2, bg: 'world-2-snow.jpg', gate: 8 },
    { n: 3, bg: 'world-3-rice.jpg', gate: 8 },
    { n: 4, bg: 'world-4-volcano.jpg', gate: 8 },
    { n: 5, bg: 'world-5-nether.jpg', gate: 8 },
  ];

  /**
   * One medallion per island (`assets/games/word-garden/levels/`), generated so
   * each level button is a real object with its own hover and press state
   * instead of a hit area painted onto the map.
   */
  /**
   * The painted scene: one clean backdrop with empty clearings, plus a terrain
   * patch per level that sits on its clearing. Nothing is baked into the
   * background, so each level is a real object that can lift and sink.
   */
  const SCENE = {
    map: 'scene/map.jpg',
    node: (n) => `scene/trim/patch-${n}.png`,
  };

  /**
   * Where each level sits on the backdrop, in percent of the painted image.
   * `w` is the patch width; the level-5 clearing is tighter and closer to the
   * corner, so it gets a slightly smaller patch.
   */
  const SPOTS = [
    { n: 1, x: 16.6, y: 79.0, w: 30 },
    { n: 2, x: 32.4, y: 53.6, w: 28 },
    { n: 3, x: 51.2, y: 36.6, w: 28 },
    { n: 4, x: 70.0, y: 22.6, w: 27 },
    { n: 5, x: 87.4, y: 13.0, w: 24 },
  ];

  /**
   * 18 stages, GDD §3. `order` 1–5 = position inside its world (drives the
   * background framing), `boss` stages sit after them.
   * gold / thornRate = per-round chance; items = which tools this stage allows.
   */
const LEVELS = [
      {
        id: 'w1-1',
        world: 1,
        order: 1,
        goal: 8,
        speed: 68,
        gap: 0.4,
        hearts: 3,
        time: 0,
        par: 137,
        gold: 0,
        thornRate: 0,
        thornMax: 0,
        feverAt: 6,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w1-2',
        world: 1,
        order: 2,
        goal: 10,
        speed: 76,
        gap: 0.36,
        hearts: 3,
        time: 0,
        par: 192,
        gold: 0.08,
        thornRate: 0,
        thornMax: 0,
        feverAt: 6,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w1-3',
        world: 1,
        order: 3,
        goal: 10,
        speed: 84,
        gap: 0.34,
        hearts: 3,
        time: 0,
        par: 211,
        gold: 0.08,
        thornRate: 0,
        thornMax: 0,
        feverAt: 6,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w1-b',
        world: 1,
        boss: true,
        bossHp: 100,
        shields: 1,
        speed: 92,
        gap: 0.32,
        hearts: 3,
        time: 100,
        par: 218,
        gold: 0.08,
        thornRate: 0,
        thornMax: 0,
        feverAt: 5,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w2-1',
        world: 2,
        order: 1,
        goal: 12,
        speed: 92,
        gap: 0.32,
        hearts: 3,
        time: 0,
        par: 245,
        gold: 0.08,
        thornRate: 0.3,
        thornMax: 1,
        feverAt: 5,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w2-2',
        world: 2,
        order: 2,
        goal: 12,
        speed: 100,
        gap: 0.3,
        hearts: 3,
        time: 0,
        par: 245,
        gold: 0.08,
        thornRate: 0.3,
        thornMax: 1,
        feverAt: 5,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w2-3',
        world: 2,
        order: 3,
        goal: 14,
        speed: 96,
        gap: 0.3,
        hearts: 3,
        time: 0,
        par: 305,
        gold: 0.08,
        thornRate: 0.3,
        thornMax: 1,
        feverAt: 6,
        items: ['freeze', 'hint'],
      },
      {
        id: 'w2-b',
        world: 2,
        boss: true,
        bossHp: 120,
        shields: 1,
        speed: 106,
        gap: 0.3,
        hearts: 3,
        time: 100,
        par: 262,
        gold: 0.08,
        thornRate: 0,
        thornMax: 0,
        feverAt: 5,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w3-1',
        world: 3,
        order: 1,
        goal: 14,
        speed: 104,
        gap: 0.3,
        hearts: 3,
        time: 0,
        par: 305,
        gold: 0.08,
        thornRate: 0.35,
        thornMax: 1,
        feverAt: 6,
        items: ['freeze', 'hint'],
      },
      {
        id: 'w3-2',
        world: 3,
        order: 2,
        goal: 16,
        speed: 112,
        gap: 0.28,
        hearts: 3,
        time: 90,
        par: 366,
        gold: 0.1,
        thornRate: 0.35,
        thornMax: 1,
        feverAt: 6,
        items: ['freeze', 'hint'],
      },
      {
        id: 'w3-3',
        world: 3,
        order: 3,
        goal: 16,
        speed: 120,
        gap: 0.28,
        hearts: 2,
        time: 0,
        par: 366,
        gold: 0.1,
        thornRate: 0.35,
        thornMax: 1,
        feverAt: 6,
        items: ['freeze', 'hint', 'purify'],
      },
      {
        id: 'w3-b',
        world: 3,
        boss: true,
        bossHp: 140,
        shields: 2,
        speed: 118,
        gap: 0.29,
        hearts: 3,
        time: 100,
        par: 306,
        gold: 0.08,
        thornRate: 0,
        thornMax: 0,
        feverAt: 5,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w4-1',
        world: 4,
        order: 1,
        goal: 18,
        speed: 126,
        gap: 0.26,
        hearts: 2,
        time: 0,
        par: 407,
        gold: 0.1,
        thornRate: 0.35,
        thornMax: 1,
        feverAt: 6,
        items: ['freeze', 'hint', 'purify'],
      },
      {
        id: 'w4-2',
        world: 4,
        order: 2,
        goal: 20,
        speed: 128,
        gap: 0.26,
        hearts: 3,
        time: 0,
        par: 468,
        gold: 0.1,
        thornRate: 0.35,
        thornMax: 2,
        feverAt: 6,
        items: ['freeze', 'hint', 'purify'],
      },
      {
        id: 'w4-3',
        world: 4,
        order: 3,
        goal: 20,
        speed: 134,
        gap: 0.24,
        hearts: 3,
        time: 90,
        par: 468,
        gold: 0.12,
        thornRate: 0.35,
        thornMax: 2,
        feverAt: 6,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w4-b',
        world: 4,
        boss: true,
        bossHp: 168,
        shields: 2,
        speed: 130,
        gap: 0.27,
        hearts: 3,
        time: 100,
        par: 350,
        gold: 0.08,
        thornRate: 0,
        thornMax: 0,
        feverAt: 5,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w5-1',
        world: 5,
        order: 1,
        goal: 22,
        speed: 140,
        gap: 0.24,
        hearts: 3,
        time: 0,
        par: 509,
        gold: 0.12,
        thornRate: 0.4,
        thornMax: 2,
        feverAt: 6,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w5-2',
        world: 5,
        order: 2,
        goal: 22,
        speed: 144,
        gap: 0.22,
        hearts: 2,
        time: 100,
        par: 509,
        gold: 0.12,
        thornRate: 0.4,
        thornMax: 2,
        feverAt: 6,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w5-3',
        world: 5,
        order: 3,
        goal: 24,
        speed: 148,
        gap: 0.22,
        hearts: 2,
        time: 0,
        par: 549,
        gold: 0.15,
        thornRate: 0.4,
        thornMax: 2,
        feverAt: 6,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
      {
        id: 'w5-b',
        world: 5,
        boss: true,
        bossHp: 200,
        shields: 3,
        speed: 142,
        gap: 0.25,
        hearts: 3,
        time: 100,
        par: 396,
        gold: 0.08,
        thornRate: 0,
        thornMax: 0,
        feverAt: 5,
        items: ['freeze', 'purify', 'hint', 'shield'],
      },
  ];

  /** Endless pacing — every 5 correct answers the garden steps up (GDD §3). */
  const ENDLESS_STEPS = [
    { at: 0, speed: 72, thorn: 0, gold: 0.08 },
    { at: 5, speed: 82, thorn: 0, gold: 0.08 },
    { at: 10, speed: 92, thorn: 0.2, gold: 0.1 },
    { at: 15, speed: 104, thorn: 0.25, gold: 0.1 },
    { at: 20, speed: 116, thorn: 0.3, gold: 0.12 },
    { at: 25, speed: 128, thorn: 0.35, gold: 0.12 },
    { at: 30, speed: 140, thorn: 0.4, gold: 0.15 },
    { at: 35, speed: 150, thorn: 0.4, gold: 0.15 },
  ];

  const DAILY = { speed: 100, hearts: 3, time: 120, rounds: 20, stars: [600, 900] };

  /* Shape badges — type is never encoded by colour alone (GDD §4.3). */
  const BADGE = {
    gold: '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.7l6.1-.9z" fill="currentColor"/></svg>',
    thorn:
      '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M2 15.5 6 7.5l4 8 4-8 4 8 4-8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shield:
      '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><circle cx="12" cy="12" r="7.6" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="36 12" stroke-linecap="round"/></svg>',
  };

  /* =============================== helpers ============================== */

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const pick = (list, rnd) => list[Math.floor((rnd || Math.random)() * list.length)];
  const esc = (s) => window.Luma.esc(String(s == null ? '' : s));

  function shuffle(list, rnd) {
    const r = rnd || Math.random;
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** Deterministic PRNG so the daily challenge is identical all day. */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function rnd() {
      a = (a + 0x6d2b79f5) >>> 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  const levelIndex = (id) => LEVELS.findIndex((l) => l.id === id);
  const levelById = (id) => LEVELS.find((l) => l.id === id) || LEVELS[0];
  const worldOf = (n) => WORLDS[n - 1] || WORLDS[0];
  const firstIdOfWorld = (n) => (LEVELS.find((l) => l.world === n) || LEVELS[0]).id;

  function starsFor(score, par, cleared) {
    if (!cleared) return 0;
    if (score >= Math.round(par * 1.15)) return 3;
    if (score >= Math.round(par * 0.8)) return 2;
    return 1;
  }

  function dailyStars(score) {
    if (score >= DAILY.stars[1]) return 3;
    if (score >= DAILY.stars[0]) return 2;
    return score > 0 ? 1 : 0;
  }

  function endlessStep(correct) {
    let step = ENDLESS_STEPS[0];
    for (let i = 0; i < ENDLESS_STEPS.length; i++) {
      if (correct >= ENDLESS_STEPS[i].at) step = ENDLESS_STEPS[i];
    }
    return step;
  }

  function worldStars(game, world) {
    return LEVELS.filter((l) => l.world === world).reduce(
      (sum, l) => sum + ((game.progress[l.id] && game.progress[l.id].stars) || 0),
      0,
    );
  }

  function totalStars(game) {
    return LEVELS.reduce(
      (sum, l) => sum + ((game.progress[l.id] && game.progress[l.id].stars) || 0),
      0,
    );
  }

  function levelStars(game, id) {
    return (game.progress[id] && game.progress[id].stars) || 0;
  }

  function isUnlocked(game, id) {
    const idx = levelIndex(id);
    if (idx < 0) return false;
    if (idx === 0) return true;
    const lv = LEVELS[idx];
    const gate = worldOf(lv.world).gate;
    if (gate > 0 && id === firstIdOfWorld(lv.world) && worldStars(game, lv.world - 1) < gate)
      return false;
    const ptr = levelIndex(game.unlock.level || 'w1-1');
    return idx <= Math.max(0, ptr);
  }

  function nextLevelId(id) {
    const idx = levelIndex(id);
    return idx >= 0 && idx < LEVELS.length - 1 ? LEVELS[idx + 1].id : null;
  }

  /** A world only opens once the previous one has earned its stars (GDD §6). */
  function gateOpen(game, id) {
    const lv = levelById(id);
    const gate = worldOf(lv.world).gate;
    if (gate <= 0) return true;
    if (id !== firstIdOfWorld(lv.world)) return true;
    return worldStars(game, lv.world - 1) >= gate;
  }

  /** Freshly-cleared stage → the next one, but only if its world is open. */
  function levelAfterClear(game, id) {
    const next = nextLevelId(id);
    if (!next) return null;
    return isUnlocked(game, next) ? next : null;
  }

  const starText = (n) => '★★★☆☆☆'.slice(3 - Math.min(3, n), 6 - Math.min(3, n));

  /* --------------------------------- view -------------------------------- */

  let ACTIVE = null;

  const view = {
    render(el) {
      // App.setLanguage() re-renders without calling destroy() — clean up the
      // previous run first or its rAF and listeners leak (GDD §9 #3).
      if (ACTIVE) {
        ACTIVE.cleanup();
        ACTIVE = null;
      }
      ACTIVE = create(el);
    },
    destroy() {
      if (ACTIVE) {
        ACTIVE.cleanup();
        ACTIVE = null;
      }
    },
  };

  /* ================================ engine =============================== */

  function create(root) {
    const S = window.Store;

    /* ---------------------------- card pool ---------------------------- */

    const pool = [];
    S.data.decks.forEach((deck) => {
      (deck.cards || []).forEach((card) => {
        pool.push({
          key: deck.id + ':' + card.id,
          id: card.id,
          front: card.front,
          back: card.back,
          interval: card.interval || 0,
          card,
        });
      });
    });
    const playable = pool.length >= 2;

    /* ------------------------------ shell ------------------------------ */

    root.innerHTML = `
      <div class="page-head">
        <div>
          <h1>${t('play.title')}</h1>
          <div class="sub">${t('play.subtitle')}</div>
        </div>
        <div class="chip" style="height:34px">${icon('leaf', 15)} ${t('play.best')} <strong id="gw-best">${S.data.game.best || 0}</strong>
          · <strong id="gw-rounds">${S.data.game.rounds || 0}</strong> <span class="gw-chip__unit">${t('play.rounds')}</span></div>
      </div>

      <div class="gw-shell">
        <div class="gw-stage" id="gw-stage">
          <div class="gw-bg" id="gw-bg"></div>
          <div class="gw-tint" id="gw-tint"></div>
          <div class="gw-scrim"></div>
          <div class="gw-fever" id="gw-fever" aria-hidden="true">
            <span class="gw-spark" style="--x:8%;--d:0s"></span>
            <span class="gw-spark" style="--x:21%;--d:1.1s"></span>
            <span class="gw-spark" style="--x:34%;--d:2.4s"></span>
            <span class="gw-spark" style="--x:47%;--d:0.6s"></span>
            <span class="gw-spark" style="--x:60%;--d:3.2s"></span>
            <span class="gw-spark" style="--x:72%;--d:1.8s"></span>
            <span class="gw-spark" style="--x:85%;--d:2.9s"></span>
            <span class="gw-spark" style="--x:94%;--d:4.1s"></span>
          </div>
          <div class="gw-garden" id="gw-garden" aria-hidden="true"></div>
          <div class="gw-field" id="gw-field"></div>
          <div class="gw-petals" id="gw-petals" aria-hidden="true"></div>

          <div class="gw-hud" id="gw-hud" hidden>
            <div class="gw-hud__block gw-hud__score">
              <span class="gw-hud__label">${t('play.score')}</span><strong id="gw-score">0</strong>
            </div>
            <div class="gw-hud__block" id="gw-comboWrap">
              <span class="gw-hud__label">${t('play.combo')}</span><strong id="gw-combo">0</strong>
            </div>
            <div class="gw-hud__block gw-hud__goal">
              <strong id="gw-goal">0 / 0</strong>
              <div class="gw-track"><div class="gw-track__fill" id="gw-goalFill"></div></div>
            </div>
            <div class="gw-hud__block gw-hud__time" id="gw-timeWrap" hidden>
              ${icon('timer', 13)}<strong id="gw-time">0</strong>
            </div>
            <div class="gw-chip" id="gw-feverChip" hidden>${icon('sparkle', 12)} ${t('play.hud.fever')}</div>
            <div class="gw-hud__right">
              <div class="gw-items" id="gw-items" hidden></div>
              <div class="gw-hud__hearts" id="gw-hearts"></div>
            </div>
          </div>

          <div class="gw-bossbar" id="gw-bossbar" hidden>
            <div class="gw-bossbar__row">
              <span>${icon('crown', 12)} ${t('play.hud.boss')}</span>
              <span class="gw-bossbar__pips" id="gw-pips"></span>
            </div>
            <div class="gw-bossbar__track"><div class="gw-bossbar__fill" id="gw-bossFill"></div></div>
          </div>

          <div class="gw-prompt" id="gw-prompt" hidden>
            <div class="gw-prompt__label">${t('play.prompt')}</div>
            <div class="gw-prompt__word" id="gw-word"></div>
          </div>

          <div class="gw-layer" id="gw-menu" hidden></div>
          <div class="gw-layer gw-layer--map" id="gw-map" hidden></div>
          <div class="gw-layer" id="gw-pause" hidden></div>
          <div class="gw-layer" id="gw-result" hidden></div>
        </div>
      </div>
    `;

    const dom = {};
    [
      'stage',
      'bg',
      'tint',
      'fever',
      'garden',
      'field',
      'petals',
      'hud',
      'score',
      'combo',
      'comboWrap',
      'goal',
      'goalFill',
      'timeWrap',
      'time',
      'feverChip',
      'hearts',
      'bossbar',
      'pips',
      'bossFill',
      'prompt',
      'word',
      'items',
      'menu',
      'map',
      'pause',
      'result',
    ].forEach((key) => {
      dom[key] = root.querySelector('#gw-' + key);
    });
    dom.best = root.querySelector('#gw-best');
    dom.rounds = root.querySelector('#gw-rounds');

    /* ------------------------------ state ------------------------------ */

    const state = {
      screen: 'menu',
      dead: false,
      running: false,
      paused: false,
      raf: 0,
      last: 0,
      stageW: 960,
      stageH: STAGE_H,
      mode: 'campaign',
      levelId: null,
      cfg: null,
      score: 0,
      combo: 0,
      maxCombo: 0,
      hearts: 3,
      heartSlots: 3,
      correct: 0,
      wrong: 0,
      answered: 0,
      fever: false,
      feverLeft: 0,
      feverCount: 0,
      blooms: 0,
      bloomFlags: [],
      feverBlooms: 0,
      goldTaken: 0,
      giftAt: {},
      items: { freeze: 0, purify: 0, hint: 0, shield: 0 },
      bubbles: [],
      round: null,
      recentAnswers: [],
      wrongCards: [],
      boss: null,
      bossHits: 0,
      rage: { count: 0, left: 0, mult: 1 },
      freezeLeft: 0,
      slowmo: 0,
      breathUsed: false,
      timeLeft: 0,
      timeShown: -1,
      elapsed: 0,
      idle: 0,
      petals: 0,
      shakeAt: 0,
      rnd: Math.random,
      finished: false,
      timers: new Set(),
    };

    /* ----------------------------- utilities --------------------------- */

    function later(fn, ms) {
      const id = setTimeout(
        () => {
          state.timers.delete(id);
          if (state.dead) return;
          fn();
        },
        Math.max(0, ms || 0),
      );
      state.timers.add(id);
      return id;
    }

    function clearTimers() {
      state.timers.forEach((id) => clearTimeout(id));
      state.timers.clear();
    }

    function toast(message, kind) {
      window.UI.toast(message, kind);
    }

    const soundOn = () => S.data.settings.sound !== false;

    const Sfx = {
      ac: null,
      off: false,
      ctx() {
        if (this.off || !soundOn()) return null;
        try {
          if (!this.ac) {
            const Ctor = window.AudioContext || window.webkitAudioContext;
            if (!Ctor) {
              this.off = true;
              return null;
            }
            this.ac = new Ctor();
          }
          if (this.ac.state === 'suspended') {
            const p = this.ac.resume();
            if (p && typeof p.catch === 'function')
              p.catch(function () {
                /* autoplay was refused — the poster frame stays */
              });
          }
          return this.ac;
        } catch (err) {
          this.off = true;
          return null;
        }
      },
      tone(freq, dur, type, vol, delay) {
        const ac = this.ctx();
        if (!ac) return;
        try {
          const at = ac.currentTime + (delay || 0);
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = type || 'sine';
          osc.frequency.setValueAtTime(freq, at);
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(vol || 0.05, at + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(at);
          osc.stop(at + dur + 0.04);
        } catch (err) {
          /* audio is decorative */
        }
      },
      ok() {
        this.tone(680, 0.14, 'sine', 0.05);
      },
      bad() {
        this.tone(196, 0.22, 'triangle', 0.045);
      },
      coin() {
        this.tone(880, 0.1, 'sine', 0.04);
        this.tone(1180, 0.1, 'sine', 0.03, 0.07);
      },
      item() {
        this.tone(760, 0.12, 'sine', 0.04);
        this.tone(1020, 0.12, 'sine', 0.03, 0.08);
      },
      bloom() {
        [523, 659, 784].forEach((f, i) => this.tone(f, 0.34, 'sine', 0.05, i * 0.09));
      },
      clear() {
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.05, i * 0.1));
      },
    };

    /* ---------------------------- background ---------------------------- */

    function setBackground(cfg) {
      if (!cfg || cfg.mode === 'menu') {
        dom.bg.style.backgroundImage = `url("${mapArt()}")`;
        dom.bg.style.backgroundPosition = 'center 55%';
        dom.tint.style.background = 'transparent';
        return;
      }
      if (cfg.mode === 'map') {
        // The panel already shows the painted map; repeating it behind would
        // read as a doubled image, so the island the player is on sits behind.
        const here = worldOf((levelById(S.data.game.unlock.level || 'w1-1') || LEVELS[0]).world);
        dom.bg.style.backgroundImage = `url("${art(here.bg)}")`;
        dom.bg.style.backgroundPosition = 'center 60%';
        dom.tint.style.background = 'transparent';
        return;
      }
      if (cfg.mode === 'endless') {
        dom.bg.style.backgroundImage = `url("${art(WORLDS[0].bg)}")`;
        dom.bg.style.backgroundPosition = 'center 66%';
        dom.tint.style.background = 'transparent';
        return;
      }
      if (cfg.mode === 'daily') {
        dom.bg.style.backgroundImage = `url("${art(WORLDS[2].bg)}")`;
        dom.bg.style.backgroundPosition = 'center 62%';
        dom.tint.style.background = 'rgba(28,29,32,0.06)';
        return;
      }
      const world = worldOf(cfg.world);
      // Boss stages borrow their island's art and darken it: the painted set
      // has one backdrop per world, not a separate arena.
      if (cfg.boss) {
        dom.bg.style.backgroundImage = `url("${art(world.bg)}")`;
        dom.bg.style.backgroundPosition = 'center 62%';
        dom.tint.style.background = 'rgba(18,12,28,0.42)';
        return;
      }
      // Campaign: one painting per island, three framings inside it, so two
      // stages of the same world do not look identical.
      dom.bg.style.backgroundImage = `url("${art(world.bg)}")`;
      dom.bg.style.backgroundPosition =
        cfg.order <= 1 ? 'center 74%' : cfg.order === 2 ? 'center 52%' : 'center 30%';
      dom.tint.style.background =
        cfg.order <= 1 ? 'transparent' : cfg.order === 2 ? 'rgba(246,245,242,0.05)' : 'rgba(28,29,32,0.10)';
    }

    function measure() {
      state.stageW = dom.stage.clientWidth || 960;
      state.stageH = dom.stage.clientHeight || STAGE_H;
    }

    /* ------------------------------ screens ---------------------------- */

    function hideLayers() {
      dom.menu.hidden = true;
      dom.map.hidden = true;
      dom.pause.hidden = true;
      dom.result.hidden = true;
    }

    function stopClock() {
      state.running = false;
      cancelAnimationFrame(state.raf);
      clearTimers();
    }

    function showMenu() {
      stopClock();
      state.screen = 'menu';
      state.cfg = null;
      state.paused = false;
      hideLayers();
      clearBubbles(true);
      dom.hud.hidden = true;
      dom.prompt.hidden = true;
      dom.bossbar.hidden = true;
      dom.items.hidden = true;
      dom.stage.classList.remove('is-fever', 'is-frozen', 'is-boss', 'is-breath');
      dom.menu.hidden = false;
      setBackground(null);
      paintMenu();
      paintSide();
    }

    function showMap() {
      stopClock();
      state.screen = 'map';
      state.cfg = { mode: 'map' };
      state.paused = false;
      hideLayers();
      clearBubbles(true);
      dom.hud.hidden = true;
      dom.prompt.hidden = true;
      dom.bossbar.hidden = true;
      dom.items.hidden = true;
      dom.stage.classList.remove('is-fever', 'is-frozen', 'is-boss', 'is-breath');
      dom.map.hidden = false;
      setBackground({ mode: 'map' });
      paintMap();
    }

    function paintSide() {
      const g = S.data.game;
      dom.best.textContent = g.best || 0;
      dom.rounds.textContent = g.rounds || 0;
    }

    function paintMenu() {
      const g = S.data.game;
      const daily = S.gameDaily();
      const maxStars = LEVELS.length * 3;
      if (!playable) {
        dom.menu.innerHTML = `
          <div class="gw-menu">
            <img class="gw-mascot" src="${IMG.mascot}" alt="" />
            <p class="gw-menu__hint">${t('play.noWords')}</p>
            <button class="btn btn--primary" id="gw-go-study">${icon('plus', 15)} ${t('study.addCard')}</button>
          </div>`;
        const go = dom.menu.querySelector('#gw-go-study');
        if (go) go.addEventListener('click', () => window.App.go('study'));
        return;
      }
      const dailyMeta = daily.played
        ? t('play.daily.done', { score: daily.score })
        : t('play.mode.dailyHint');
      dom.menu.innerHTML = `
        <div class="gw-menu">
          <img class="gw-mascot" src="${IMG.mascot}" alt="" />
          <p class="gw-menu__hint">${t('play.howto')}</p>
          <div class="gw-modes">
            <button class="gw-mode" data-mode="campaign">
              <span class="gw-mode__ic gw-mode__ic--sage">${icon('map', 18)}</span>
              <span class="gw-mode__body">
                <span class="gw-mode__title">${t('play.mode.campaign')}</span>
                <span class="gw-mode__hint">${t('play.mode.campaignHint')}</span>
              </span>
              <span class="gw-mode__meta">${t('play.map.stars', { n: totalStars(g), total: maxStars })}</span>
            </button>
            <button class="gw-mode" data-mode="endless">
              <span class="gw-mode__ic gw-mode__ic--sand">${icon('flame', 18)}</span>
              <span class="gw-mode__body">
                <span class="gw-mode__title">${t('play.mode.endless')}</span>
                <span class="gw-mode__hint">${t('play.mode.endlessHint')}</span>
              </span>
              <span class="gw-mode__meta">${t('play.best')} · ${g.endless.best || 0}</span>
            </button>
            <button class="gw-mode" data-mode="daily">
              <span class="gw-mode__ic gw-mode__ic--sky">${icon('sun', 18)}</span>
              <span class="gw-mode__body">
                <span class="gw-mode__title">${t('play.mode.daily')}</span>
                <span class="gw-mode__hint">${t('play.mode.dailyHint')}</span>
              </span>
              <span class="gw-mode__meta">${dailyMeta}</span>
            </button>
          </div>
        </div>`;
      dom.menu.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.mode;
          if (mode === 'campaign') showMap();
          else if (mode === 'endless') startEndless();
          else startDaily();
        });
      });
    }

    /** Stage buttons for one island, shown in the sheet under the map. */
    function stageList(n) {
      const g = S.data.game;
      return LEVELS.filter((lv) => lv.world === n)
        .map((lv) => {
          const open = isUnlocked(g, lv.id);
          const stars = levelStars(g, lv.id);
          const label = lv.boss ? t('play.map.boss') : String(lv.order);
          const marks = open && stars ? starText(stars) : open ? '· · ·' : icon('lock', 12);
          return `
            <button class="gw-step ${open ? '' : 'is-locked'} ${stars ? 'is-done' : ''}"
                    data-level="${lv.id}" ${open ? '' : 'disabled'}>
              <span class="gw-step__num">${esc(label)}</span>
              <span class="gw-step__stars">${marks}</span>
            </button>`;
        })
        .join('');
    }

    /**
     * The select screen is the map itself: a painted backdrop with five empty
     * clearings, and one terrain patch sitting on each clearing. A patch is a
     * button — it lifts on hover, sinks on press, greys out when gated — so a
     * level is picked by clicking the place, the way a game does it.
     */
    function paintMap() {
      const g = S.data.game;
      const here = (levelById(g.unlock.level || 'w1-1') || LEVELS[0]).world;

      const spots = SPOTS.map((spot) => {
        const world = worldOf(spot.n);
        const levels = LEVELS.filter((lv) => lv.world === spot.n);
        const ws = worldStars(g, spot.n);
        const wMax = levels.length * 3;
        const gated = world.gate > 0 && worldStars(g, spot.n - 1) < world.gate;
        const cleared = levels.every((lv) => levelStars(g, lv.id) > 0);
        return `
          <button class="gw-spot ${gated ? 'is-locked' : ''} ${cleared ? 'is-cleared' : ''} ${
            spot.n === here ? 'is-current' : ''
          }"
                  style="--x:${spot.x}%; --y:${spot.y}%; --w:${spot.w}%"
                  data-world="${spot.n}" ${gated ? 'disabled' : ''}
                  aria-label="${esc(t('play.world.' + spot.n))}">
            <img class="gw-spot__art" src="${art(SCENE.node(spot.n))}" alt="" decoding="async" />
            <span class="gw-spot__tag">
              <span class="gw-spot__num">${spot.n}</span>
              <span class="gw-spot__name">${esc(t('play.world.' + spot.n))}</span>
              <span class="gw-spot__stars">${esc(t('play.map.stars', { n: ws, total: wMax }))}</span>
            </span>
            ${gated ? `<span class="gw-spot__lock">${icon('lock', 13)}</span>` : ''}
          </button>`;
      }).join('');

      dom.map.innerHTML = `
        <div class="gw-scene">
          <div class="gw-map__head">
            <button class="gw-back" data-nav="menu">${icon('chevronLeft', 15)} ${t('common.back')}</button>
            <span class="gw-map__title">${t('play.mode.campaign')}</span>
            <span class="gw-map__meta">${t('play.map.stars', { n: totalStars(g), total: LEVELS.length * 3 })}</span>
          </div>
          <div class="gw-scene__stage" style="background-image:url('${art(SCENE.map)}')">
            ${spots}
            <div class="gw-dock" id="gw-dock" hidden></div>
          </div>
        </div>`;

      const dock = dom.map.querySelector('#gw-dock');
      const openDock = (n) => {
        const levels = LEVELS.filter((lv) => lv.world === n);
        dock.hidden = false;
        dock.innerHTML = `
          <div class="gw-dock__head">
            <span class="gw-dock__title">${esc(t('play.world.' + n))}</span>
            <span class="gw-dock__meta">${esc(
              t('play.map.stars', { n: worldStars(g, n), total: levels.length * 3 }),
            )}</span>
            <button class="gw-dock__close" data-close aria-label="${esc(t('common.close'))}">${icon('x', 13)}</button>
          </div>
          <div class="gw-dock__row">${stageList(n)}</div>`;
        dock.querySelectorAll('[data-level]').forEach((b) => {
          b.addEventListener('click', () => startLevel(b.dataset.level));
        });
        dock.querySelector('[data-close]').addEventListener('click', () => {
          dock.hidden = true;
          dom.map.querySelectorAll('.gw-spot').forEach((b) => b.classList.remove('is-open'));
        });
        dom.map.querySelectorAll('.gw-spot').forEach((b) => {
          b.classList.toggle('is-open', Number(b.dataset.world) === n);
        });
      };

      dom.map.querySelectorAll('[data-nav]').forEach((b) => {
        b.addEventListener('click', () => showMenu());
      });
      dom.map.querySelectorAll('[data-world]').forEach((b) => {
        b.addEventListener('click', () => openDock(Number(b.dataset.world)));
      });
      // Open the island the player is standing on, so the map never starts blank.
      openDock(here);
    }

    /* ------------------------------ starting --------------------------- */

    function startLevel(id) {
      const lv = levelById(id);
      if (!isUnlocked(S.data.game, id)) {
        toast(t('play.map.locked'), 'warn');
        return;
      }
      begin(Object.assign({}, lv, { mode: 'campaign', items: lv.items || [] }));
    }

    function startEndless() {
      const step = ENDLESS_STEPS[0];
      begin({
        mode: 'endless',
        id: 'endless',
        speed: step.speed,
        gap: 0.3,
        hearts: 3,
        time: 0,
        gold: step.gold,
        thornRate: step.thorn,
        thornMax: step.thorn > 0 ? 1 : 0,
        items: ITEM_KEYS.slice(),
        goal: 0,
        par: 0,
      });
    }

    function startDaily() {
      begin({
        mode: 'daily',
        id: 'daily',
        speed: DAILY.speed,
        gap: 0.3,
        hearts: DAILY.hearts,
        time: DAILY.time,
        gold: 0.12,
        thornRate: 0.25,
        thornMax: 1,
        items: ITEM_KEYS.slice(),
        goal: 0,
        par: 0,
        rounds: DAILY.rounds,
        seed: hashStr('wg-daily:' + S.dayKey()),
      });
    }

    function begin(cfg) {
      stopClock();
      hideLayers();
      state.dead = false;
      state.cfg = cfg;
      state.mode = cfg.mode;
      state.levelId = cfg.id;
      state.screen = 'playing';
      state.paused = false;
      state.finished = false;
      state.running = true;

      state.score = 0;
      state.combo = 0;
      state.maxCombo = 0;
      state.correct = 0;
      state.wrong = 0;
      state.answered = 0;
      state.hearts = cfg.hearts;
      state.heartSlots = cfg.hearts;
      state.fever = false;
      state.feverLeft = 0;
      state.feverCount = 0;
      state.blooms = 0;
      state.bloomFlags = [];
      state.feverBlooms = 0;
      state.goldTaken = 0;
      state.giftAt = {};
      state.items = { freeze: 0, purify: 0, hint: 0, shield: 0 };
      state.bubbles = [];
      state.round = null;
      state.recentAnswers = [];
      state.wrongCards = [];
      state.bossHits = 0;
      state.rage = { count: 0, left: 0, mult: 1 };
      state.freezeLeft = 0;
      state.slowmo = 0;
      state.breathUsed = false;
      state.timeLeft = cfg.time || 0;
      state.timeShown = -1;
      state.elapsed = 0;
      state.idle = 0;
      state.petals = 0;
      state.rnd = typeof cfg.seed === 'number' ? mulberry32(cfg.seed) : Math.random;
      state.boss = cfg.boss
        ? {
            hp: cfg.bossHp,
            hpMax: cfg.bossHp,
            shields: cfg.shields || 0,
            shieldsInit: cfg.shields || 0,
          }
        : null;

      dom.stage.classList.remove('is-fever', 'is-frozen', 'is-breath');
      dom.stage.classList.toggle('is-boss', Boolean(cfg.boss));
      dom.field.innerHTML = '';
      dom.petals.innerHTML = '';
      dom.hud.hidden = false;
      dom.prompt.hidden = false;
      dom.bossbar.hidden = !cfg.boss;
      dom.timeWrap.hidden = !cfg.time;
      dom.feverChip.hidden = true;

      setBackground(cfg);
      paintGarden();
      paintHud();
      paintItems();
      measure();

      state.last = performance.now();
      state.raf = requestAnimationFrame(frame);
      spawnRound();
    }

    /* ------------------------------- HUD ------------------------------- */

    function paintHud() {
      dom.score.textContent = state.score;
      dom.combo.textContent = state.combo > 1 ? '×' + state.combo : String(state.combo);
      dom.comboWrap.classList.toggle(
        'is-hot',
        state.combo >= 3 && Boolean(state.cfg && state.cfg.comboPulse),
      );
      paintHearts();
      paintGoal();
      if (state.boss) paintBoss();
      if (state.cfg && state.cfg.time) paintTime();
    }

    function paintHearts() {
      if (dom.hearts.children.length !== state.heartSlots) {
        dom.hearts.innerHTML = Array.from({ length: state.heartSlots }, () =>
          icon('heart', 16),
        ).join('');
      }
      Array.prototype.forEach.call(dom.hearts.children, (node, i) => {
        node.classList.toggle('is-lost', i >= state.hearts);
      });
    }

    function paintGoal() {
      const cfg = state.cfg;
      if (!cfg) return;
      if (cfg.mode === 'endless') {
        const step = endlessStep(state.correct);
        dom.goal.textContent = t('play.level', { n: ENDLESS_STEPS.indexOf(step) + 1 });
        dom.goalFill.style.width = '100%';
        return;
      }
      if (cfg.boss) {
        const max = state.boss.hpMax;
        const done = max - state.boss.hp;
        dom.goal.textContent = t('play.hud.goal', { done, goal: max });
        dom.goalFill.style.width = Math.round((done / max) * 100) + '%';
        return;
      }
      const goal = cfg.rounds || cfg.goal || 1;
      const done = Math.min(goal, cfg.rounds ? state.answered : state.correct);
      dom.goal.textContent = t('play.hud.goal', { done, goal });
      dom.goalFill.style.width = Math.round((done / goal) * 100) + '%';
    }

    function paintTime() {
      const shown = Math.ceil(Math.max(0, state.timeLeft));
      if (shown === state.timeShown) return;
      state.timeShown = shown;
      dom.time.textContent = t('play.hud.time', { s: shown });
    }

    function paintBoss() {
      if (!state.boss) return;
      dom.bossFill.style.width = Math.max(0, (state.boss.hp / state.boss.hpMax) * 100) + '%';
      const pips = state.boss.shieldsInit;
      if (dom.pips.children.length !== pips) {
        dom.pips.innerHTML = Array.from(
          { length: pips },
          () => '<span class="gw-pip"></span>',
        ).join('');
      }
      Array.prototype.forEach.call(dom.pips.children, (node, i) => {
        node.classList.toggle('is-on', i < state.boss.shields);
      });
      paintGoal();
    }

    function paintItems() {
      const keys = availableItems().filter((k) => state.items[k] > 0);
      if (!keys.length) {
        dom.items.hidden = true;
        dom.items.innerHTML = '';
        return;
      }
      dom.items.hidden = false;
      dom.items.title = t('play.item.keyHint');
      dom.items.innerHTML = keys
        .map(
          (k) => `
        <button class="gw-item" data-item="${k}" title="${esc(t('play.item.' + k))} · ${ITEM_KEY[k]}">
          ${icon(ITEM_ICON[k], 17)}<span class="gw-item__n">${state.items[k]}</span>
        </button>`,
        )
        .join('');
    }

    function availableItems() {
      const cfg = state.cfg;
      if (!cfg) return [];
      return Array.isArray(cfg.items) ? cfg.items : ITEM_KEYS.slice();
    }

    /** One slot per question in this stage, so the band reads as "progress". */
    function bloomTotal() {
      const cfg = state.cfg;
      if (!cfg) return 0;
      return cfg.rounds || cfg.goal || GARDEN_SLOTS;
    }

    function paintGarden() {
      const total = bloomTotal();
      dom.garden.style.setProperty('--bloom-gap', total > 16 ? '5px' : '8px');
      dom.garden.innerHTML = Array.from(
        { length: total },
        () => '<span class="gw-garden__slot"></span>',
      ).join('');
    }

    /* ------------------------------ bubbles ---------------------------- */

    function bubbleEl(b) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'gw-bubble' + (b.kind === 'normal' ? '' : ' gw-bubble--' + b.kind);
      el.dataset.key = b.card.key;
      if (b.kind === 'normal') el.dataset.correct = b.correct ? '1' : '0';
      el.setAttribute('aria-label', b.card.front);
      const badge = BADGE[b.kind] || '';
      el.innerHTML =
        `<span class="gw-bubble__text">${esc(b.card.front)}</span>` +
        (badge ? `<span class="gw-bubble__badge">${badge}</span>` : '');
      el.style.visibility = 'hidden';
      dom.field.appendChild(el);
      b.el = el;
      b.w = el.offsetWidth;
      b.h = el.offsetHeight;
      return el;
    }

    function place(b) {
      b.el.style.left = Math.round(b.x) + 'px';
      b.el.style.top = Math.round(b.y) + 'px';
      b.el.style.visibility = '';
    }

    /** Left-to-right packing with a fair gap, then clamp into the stage. */
    function layout(bubbles) {
      const W = state.stageW;
      const n = bubbles.length;
      const totalW = bubbles.reduce((sum, b) => sum + b.w, 0);
      const avail = Math.max(80, W - EDGE * 2);
      const slack = avail - totalW;
      const gap = n > 1 ? clamp(slack / (n - 1), GAP_MIN, 128) : 0;
      let x = EDGE + Math.max(0, (avail - (totalW + gap * (n - 1))) / 2);
      bubbles.forEach((b) => {
        b.x = clamp(x, EDGE, Math.max(EDGE, W - EDGE - b.w));
        b.y = SPAWN_Y;
        x += b.w + gap;
      });
      // Decorative bubbles start a touch higher so they never cover the answer.
      bubbles.forEach((b) => {
        if (b.kind !== 'normal') b.y -= 18;
      });
      bubbles.forEach(place);
    }

    function numberBubbles() {
      const choices = state.bubbles
        .filter((b) => b.kind === 'normal' && !b.gone)
        .sort((a, b2) => a.x - b2.x || a.y - b2.y);
      choices.forEach((b, i) => {
        if (i > 2) return;
        const num = document.createElement('span');
        num.className = 'gw-bubble__num';
        num.textContent = String(i + 1);
        b.el.appendChild(num);
        b.num = i;
      });
    }

    function clearBubbles(hard) {
      state.bubbles.forEach((b) => {
        if (!b.el) return;
        if (hard) {
          b.el.remove();
          return;
        }
        b.el.classList.add('is-out');
        const el = b.el;
        later(() => el.remove(), 220);
      });
      state.bubbles = [];
      state.round = null;
    }

    function removeBubble(b, ms) {
      b.gone = true;
      if (!b.el) return;
      b.el.classList.add('is-out');
      const el = b.el;
      later(() => el.remove(), ms || 220);
    }

    /* ---------------------------- question flow ------------------------ */

    function weightedAnswer(list) {
      const rnd = state.rnd;
      const weights = list.map((c) => ((c.interval || 0) < 6 ? 2 : 1));
      const total = weights.reduce((a, b) => a + b, 0);
      let r = rnd() * total;
      for (let i = 0; i < list.length; i++) {
        r -= weights[i];
        if (r <= 0) return list[i];
      }
      return list[list.length - 1];
    }

    function makeQuestion() {
      const rnd = state.rnd;
      let candidates = pool.filter((c) => state.recentAnswers.indexOf(c.id) === -1);
      if (!candidates.length) candidates = pool.slice();
      const answer = weightedAnswer(candidates);

      const want = pool.length >= 3 ? 2 : 1;
      const others = [];
      const seenBack = {};
      seenBack[answer.back] = true;
      shuffle(pool, rnd).forEach((c) => {
        if (others.length >= want) return;
        if (c.key === answer.key || seenBack[c.back]) return;
        seenBack[c.back] = true;
        others.push(c);
      });
      const cards = [answer].concat(others);
      if (cards.length < 2) return null;

      state.recentAnswers.push(answer.id);
      while (state.recentAnswers.length > 4) state.recentAnswers.shift();
      return { answer, cards: shuffle(cards, rnd) };
    }

    /** A word that is not currently on screen — for thorns and gold bubbles. */
    function spareWord() {
      const used = {};
      state.bubbles.forEach((b) => {
        used[b.card.key] = true;
      });
      if (state.round)
        state.round.cards.forEach((c) => {
          used[c.key] = true;
        });
      const free = pool.filter((c) => !used[c.key]);
      return free.length ? pick(free, state.rnd) : null;
    }

    function spawnRound() {
      if (!state.running || state.dead) return;
      clearBubbles(true);
      const q = makeQuestion();
      if (!q) {
        finish(false, 'pool');
        return;
      }
      state.round = { answerCard: q.answer, cards: q.cards, locked: false };
      dom.word.textContent = q.answer.back;

      const list = q.cards.map((card) => ({
        card,
        kind: 'normal',
        correct: card.key === q.answer.key,
        gone: false,
      }));

      const cfg = state.cfg;
      const thornMax = pool.length >= 3 ? cfg.thornMax || 0 : 0;
      if (thornMax > 0 && state.rnd() < cfg.thornRate) {
        for (let i = 0; i < thornMax; i++) {
          const card = spareWord();
          if (card) list.push({ card, kind: 'thorn', correct: false, gone: false });
        }
      }

      const goldRate = state.fever ? FEVER_GOLD : cfg.gold;
      if (goldRate > 0 && state.rnd() < goldRate) {
        const card = spareWord();
        if (card) list.push({ card, kind: 'gold', correct: false, gone: false });
      }

      if (cfg.boss && state.boss && state.boss.hp > 0 && state.rnd() < 0.3) {
        const card = spareWord();
        if (card) list.push({ card, kind: 'shield', correct: false, gone: false });
      }

      const ordered = shuffle(list, state.rnd);
      ordered.forEach(bubbleEl);
      layout(ordered);
      state.bubbles = ordered;
      numberBubbles();
      paintGoal();
    }

    function addThorn() {
      if (!state.running || state.round === null) return;
      if (state.bubbles.filter((b) => b.kind === 'thorn').length >= 3) return;
      const card = spareWord();
      if (!card) return;
      const b = { card, kind: 'thorn', correct: false, gone: false };
      bubbleEl(b);
      b.x = clamp(state.stageW * (0.1 + state.rnd() * 0.75), EDGE, state.stageW - EDGE - b.w);
      b.y = SPAWN_Y - 24;
      place(b);
      state.bubbles.push(b);
    }

    function endRound(delay) {
      state.round = null;
      clearBubbles(false);
      later(
        () => {
          if (state.running) spawnRound();
        },
        Math.max(0.18, delay || 0) * 1000,
      );
    }

    /* ------------------------------ scoring ---------------------------- */

    function comboBonus() {
      return Math.min(20, Math.max(0, state.combo - 1) * 2);
    }

    function addScore(extra) {
      const raw = (10 + comboBonus()) * (state.fever ? FEVER_MULT : 1);
      const gain = raw + (extra || 0);
      state.score += gain;
      return gain;
    }

    function bossDamage() {
      const base = 10 + Math.min(10, Math.floor(state.combo / 2) * 2);
      return Math.round(base * (state.fever ? 1.5 : 1));
    }

    /* ------------------------------ fever ------------------------------ */

    function maybeFever() {
      const at = (state.cfg && state.cfg.feverAt) || FEVER_AT;
      if (!state.fever && state.combo >= at) enterFever();
    }

    function enterFever() {
      state.fever = true;
      state.feverLeft = FEVER_BASE;
      state.feverCount += 1;
      dom.stage.classList.add('is-fever');
      dom.feverChip.hidden = false;
      toast(t('play.fever.on'), 'good');
      Sfx.bloom();
    }

    function extendFever() {
      state.feverLeft = Math.min(FEVER_MAX, state.feverLeft + FEVER_EXTEND);
    }

    function endFever(natural) {
      if (!state.fever) return;
      state.fever = false;
      state.feverLeft = 0;
      state.combo = 0;
      dom.stage.classList.remove('is-fever');
      dom.feverChip.hidden = true;
      if (natural) toast(t('play.fever.off'), 'warn');
      paintHud();
    }

    /* ----------------------------- particles --------------------------- */

    function reducedMotion() {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function burstPetals(x, y) {
      const reduce = reducedMotion();
      const count = reduce ? 2 : 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        if (state.petals >= PETAL_CAP) break;
        const s = document.createElement('span');
        s.className = 'gw-petal';
        const angle = Math.random() * Math.PI * 2;
        const dist = 24 + Math.random() * 32;
        s.style.left = Math.round(x) + 'px';
        s.style.top = Math.round(y) + 'px';
        s.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
        s.style.setProperty('--dy', Math.round(Math.sin(angle) * dist - 26) + 'px');
        s.style.setProperty('--rot', Math.round(Math.random() * 300 - 150) + 'deg');
        dom.petals.appendChild(s);
        state.petals += 1;
        later(() => {
          s.remove();
          state.petals = Math.max(0, state.petals - 1);
        }, 1000);
      }
    }

    /** Every correct answer grows a flower; the ones grown in bloom are gold. */
    function addBloom(golden) {
      if (state.blooms >= bloomTotal()) return;
      const slot = dom.garden.children[state.blooms];
      state.blooms += 1;
      if (golden) state.feverBlooms += 1;
      if (!slot) return;
      state.bloomFlags.push(Boolean(golden));
      slot.classList.add('is-lit');
      if (golden) slot.classList.add('is-fever');
    }

    function floatText(b, text) {
      const el = document.createElement('div');
      el.className = 'gw-float';
      el.textContent = text;
      el.style.left = Math.round(b.x) + 'px';
      el.style.top = Math.round(b.y) + 'px';
      dom.field.appendChild(el);
      later(() => el.remove(), 900);
    }

    function shake() {
      if (state.shakeAt && performance.now() - state.shakeAt < 240) return;
      state.shakeAt = performance.now();
      dom.stage.classList.add('is-shake');
      later(() => dom.stage.classList.remove('is-shake'), 110);
    }

    /* ------------------------------ items ------------------------------ */

    function grantRandomItem() {
      const avail = availableItems().filter((k) => state.items[k] < ITEM_CAP[k]);
      if (!avail.length) return null;
      const key = pick(avail);
      state.items[key] += 1;
      paintItems();
      toast(t('play.item.gain', { item: t('play.item.' + key) }), 'good');
      Sfx.item();
      return key;
    }

    function maybeGift() {
      if (COMBO_GIFTS.indexOf(state.combo) === -1) return;
      if (state.giftAt[state.combo]) return;
      state.giftAt[state.combo] = true;
      grantRandomItem();
    }

    function useItem(key) {
      if (!state.running || state.paused) return;
      if (!state.items[key]) return;
      if (availableItems().indexOf(key) === -1) return;

      if (key === 'freeze') {
        state.items.freeze -= 1;
        state.freezeLeft = 3;
        dom.stage.classList.add('is-frozen');
        later(() => dom.stage.classList.remove('is-frozen'), 3000);
      } else if (key === 'purify') {
        state.items.purify -= 1;
        let cleared = 0;
        state.bubbles.forEach((b) => {
          if (b.kind !== 'thorn' || b.gone) return;
          removeBubble(b, 260);
          cleared += 1;
        });
        if (state.boss && state.boss.shields > 0) {
          state.boss.shields -= 1;
          paintBoss();
        }
        if (!cleared && !state.boss) toast(t('play.item.purify'), 'warn');
      } else if (key === 'hint') {
        state.items.hint -= 1;
        const answer = state.bubbles.find((b) => b.kind === 'normal' && b.correct && !b.gone);
        if (answer) {
          answer.el.classList.add('is-hinted');
          answer.slow = true;
        }
      } else if (key === 'shield') {
        state.items.shield -= 1;
        state.heartSlots = Math.min(HEART_CAP, Math.max(state.heartSlots, state.hearts + 1));
        state.hearts = Math.min(state.heartSlots, state.hearts + 1);
      }
      paintItems();
      paintHud();
      Sfx.item();
    }

    /* ---------------------------- interactions ------------------------- */

    function tapBubble(b) {
      if (!b || b.gone || !state.running || state.paused) return;
      state.idle = 0;
      if (b.kind === 'thorn') tapThorn(b);
      else if (b.kind === 'gold') tapGold(b);
      else if (b.kind === 'shield') tapShield(b);
      else tapChoice(b);
    }

    function tapChoice(b) {
      const round = state.round;
      if (!round || round.locked) return;

      if (!b.correct) {
        if (state.freezeLeft > 0) {
          // Freeze = forgiveness window: no heart, no score, combo intact.
          b.el.classList.add('is-nudge');
          later(() => b.el.classList.remove('is-nudge'), 260);
          return;
        }
        round.locked = true;
        loseHeart();
        state.wrong += 1;
        state.answered += 1;
        state.combo = 0;
        if (state.fever) endFever(false);
        addWrongCard(round.answerCard);
        b.el.classList.add('is-wrong');
        Sfx.bad();
        paintHud();
        if (state.hearts <= 0) {
          clearBubbles(false);
          later(() => finish(false, 'hearts'), 420);
          return;
        }
        if (state.cfg.rounds && state.answered >= state.cfg.rounds) {
          clearBubbles(false);
          later(() => finish(true, 'rounds'), 420);
          return;
        }
        endRound(state.cfg.wrongLinger || state.cfg.gap);
        return;
      }

      round.locked = true;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.correct += 1;
      state.answered += 1;

      let extra = 0;
      let hitText = '';
      if (state.boss) {
        state.bossHits += 1;
        if (state.boss.shields > 0) {
          state.boss.shields -= 1;
          extra += 5;
          hitText = t('play.boss.shield');
        } else {
          const dmg = bossDamage();
          state.boss.hp = Math.max(0, state.boss.hp - dmg);
          extra += dmg;
          hitText = t('play.boss.hit', { n: dmg });
        }
        paintBoss();
        if (state.bossHits % BOSS_RAGE_EVERY === 0) triggerRage();
      }

      const gain = addScore(extra);
      b.el.classList.add('is-right');
      floatText(b, '+' + gain);
      if (hitText) floatText({ x: b.x, y: b.y - 24 }, hitText);
      burstPetals(b.x + b.w / 2, b.y + b.h / 2);
      Sfx.ok();

      maybeFever();
      if (state.fever) extendFever();
      addBloom(state.fever);
      maybeGift();
      paintHud();

      if (state.boss && state.boss.hp <= 0) {
        clearBubbles(false);
        later(() => finish(true, 'boss'), 420);
        return;
      }
      if (!state.cfg.boss && state.cfg.goal && state.correct >= state.cfg.goal) {
        clearBubbles(false);
        later(() => finish(true, 'goal'), 420);
        return;
      }
      if (state.cfg.rounds && state.answered >= state.cfg.rounds) {
        clearBubbles(false);
        later(() => finish(true, 'rounds'), 420);
        return;
      }
      endRound(state.cfg.gap);
    }

    function tapThorn(b) {
      removeBubble(b, 240);
      if (state.freezeLeft > 0) return;
      state.wrong += 1;
      state.combo = 0;
      if (state.fever) endFever(false);
      loseHeart();
      paintHud();
      toast(t('play.thorn'), 'warn');
      Sfx.bad();
      if (state.hearts <= 0) {
        clearBubbles(false);
        later(() => finish(false, 'hearts'), 420);
      }
    }

    function tapGold(b) {
      removeBubble(b, 260);
      state.score += 15;
      state.goldTaken += 1;
      floatText(b, t('play.gold'));
      burstPetals(b.x + b.w / 2, b.y + b.h / 2);
      Sfx.coin();
      if (state.rnd() < 0.5) grantRandomItem();
      paintHud();
    }

    function tapShield(b) {
      removeBubble(b, 260);
      state.score += 5;
      if (state.boss && state.boss.shields > 0) {
        state.boss.shields -= 1;
        state.bossHits += 1;
        paintBoss();
      }
      floatText(b, t('play.boss.shield'));
      Sfx.coin();
      paintHud();
    }

    function loseHeart() {
      state.hearts = Math.max(0, state.hearts - 1);
      if (state.hearts === 1 && !state.breathUsed) breathMoment();
    }

    /** Breathing moment: hearts hit 1 → the whole stage slows down once. */
    function breathMoment() {
      state.breathUsed = true;
      state.slowmo = 1.6;
      dom.stage.classList.add('is-breath');
      later(() => dom.stage.classList.remove('is-breath'), 1400);
    }

    function addWrongCard(card) {
      if (!card) return;
      if (state.wrongCards.some((c) => c.key === card.key)) return;
      state.wrongCards.push(card);
    }

    function triggerRage() {
      state.rage.count = Math.min(3, state.rage.count + 1);
      state.rage.mult = state.rage.count === 1 ? 1.15 : state.rage.count === 2 ? 1.2 : 1.25;
      state.rage.left = BOSS_RAGE_TIME;
      if (state.rage.count >= 2) addThorn();
      if (state.rage.count >= 3) {
        const candidates = state.bubbles.filter((b) => b.kind === 'normal' && !b.gone);
        const target = candidates.length ? pick(candidates) : null;
        if (target) {
          target.el.classList.add('is-blurred');
          later(() => target.el.classList.remove('is-blurred'), 600);
        }
      }
      toast(t('play.boss.enrage'), 'warn');
      shake();
    }

    function miss() {
      const round = state.round;
      if (!round || round.locked) return;
      round.locked = true;
      state.wrong += 1;
      state.answered += 1;
      state.combo = 0;
      if (state.fever) endFever(false);
      loseHeart();
      addWrongCard(round.answerCard);
      paintHud();
      toast(t('play.miss'), 'warn');
      if (state.hearts <= 0) {
        clearBubbles(false);
        later(() => finish(false, 'hearts'), 420);
        return;
      }
      if (state.cfg.rounds && state.answered >= state.cfg.rounds) {
        clearBubbles(false);
        later(() => finish(true, 'rounds'), 420);
        return;
      }
      endRound(state.cfg.gap);
    }

    /* ------------------------------- clock ----------------------------- */

    function speedFactor() {
      if (state.freezeLeft > 0) return 0;
      let f = 1;
      if (state.fever && !(state.cfg && state.cfg.noFeverSlow)) f *= FEVER_SLOW;
      if (state.slowmo > 0) f *= 0.35;
      if (state.rage.left > 0) f *= state.rage.mult;
      return f;
    }

    function bubbleSpeed(b) {
      const base = (state.cfg ? state.cfg.speed : 100) * SPEED_SCALE;
      return b.slow ? base * 0.5 : base;
    }

    function frame(ts) {
      if (!state.running) return;
      state.raf = requestAnimationFrame(frame);
      const delta = (ts - state.last) / 1000;
      state.last = ts;
      if (state.paused) return;
      const dt = clamp(delta || 0.016, 0, 0.05);
      state.elapsed += dt;
      state.idle += dt;
      tick(dt);
    }

    function tick(dt) {
      const cfg = state.cfg;
      if (!cfg) return;

      if (state.freezeLeft > 0) {
        state.freezeLeft -= dt;
        if (state.freezeLeft <= 0) dom.stage.classList.remove('is-frozen');
      }
      if (state.slowmo > 0) state.slowmo -= dt;
      if (state.rage.left > 0) state.rage.left -= dt;

      if (state.fever) {
        state.feverLeft -= dt;
        if (state.feverLeft <= 0) endFever(true);
      }

      if (cfg.time) {
        state.timeLeft -= dt;
        paintTime();
        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          finish(false, 'time');
          return;
        }
      }

      if (cfg.mode === 'endless') {
        const step = endlessStep(state.correct);
        if (step.speed !== cfg.speed) {
          cfg.speed = step.speed;
          cfg.thornRate = step.thorn;
          cfg.thornMax = step.thorn > 0 ? 1 : 0;
          cfg.gold = step.gold;
        }
      }

      if (state.idle > IDLE_PAUSE) {
        pause();
        return;
      }
      if (state.elapsed > RUN_CAP) {
        finish(false, 'cap');
        return;
      }

      const factor = speedFactor();
      if (factor > 0) {
        let landed = null;
        for (let i = 0; i < state.bubbles.length; i++) {
          const b = state.bubbles[i];
          if (b.gone) continue;
          b.y += bubbleSpeed(b) * factor * dt;
          b.el.style.top = Math.round(b.y) + 'px';
          if (!landed && b.y + b.h >= FLOOR_BOTTOM) landed = b;
        }
        if (landed) onLanded(landed);
      }
    }

    function onLanded(b) {
      if (b.kind === 'thorn' || b.kind === 'gold') {
        removeBubble(b, 120);
        return;
      }
      if (b.kind === 'shield') {
        removeBubble(b, 120);
        if (state.boss) {
          state.boss.shields = state.boss.shieldsInit;
          paintBoss();
        }
        return;
      }
      miss();
    }

    /* ------------------------------ pausing ---------------------------- */

    function pause() {
      if (!state.running || state.paused) return;
      state.paused = true;
      dom.pause.hidden = false;
      dom.pause.innerHTML = `
        <div class="gw-pause">
          <span class="module__ic module__ic--sage" style="width:46px;height:46px;border-radius:15px">${icon('pause', 22)}</span>
          <h3 class="gw-pause__title">${t('play.pause.title')}</h3>
          <button class="btn btn--primary" data-act="resume">${icon('play', 15)} ${t('play.pause.resume')}</button>
          <button class="btn btn--soft" data-act="quit">${t('play.result.map')}</button>
        </div>`;
      dom.pause.querySelectorAll('[data-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.act === 'resume') resume();
          else if (state.mode === 'campaign') showMap();
          else showMenu();
        });
      });
    }

    function resume() {
      if (!state.paused) return;
      state.paused = false;
      state.idle = 0;
      state.last = performance.now();
      dom.pause.hidden = true;
    }

    /* ------------------------------- result ---------------------------- */

    function finish(cleared, reason) {
      if (state.finished || state.dead) return;
      state.finished = true;
      state.screen = 'result';
      stopClock();
      state.paused = false;
      clearBubbles(true);
      dom.petals.innerHTML = '';
      dom.field.innerHTML = '';
      dom.prompt.hidden = true;
      dom.hud.hidden = true;
      dom.bossbar.hidden = true;
      dom.items.hidden = true;
      dom.pause.hidden = true;
      dom.stage.classList.remove('is-fever', 'is-frozen', 'is-breath', 'is-shake');
      dom.feverChip.hidden = true;

      const cfg = state.cfg;
      const g = S.data.game;
      const prevBest =
        cfg.mode === 'campaign'
          ? (g.progress[cfg.id] && g.progress[cfg.id].best) || 0
          : cfg.mode === 'endless'
            ? g.endless.best || 0
            : S.gameDaily().score || 0;

      let stars = 0;
      if (cfg.mode === 'campaign') stars = starsFor(state.score, cfg.par, cleared);
      else if (cfg.mode === 'daily') stars = dailyStars(state.score);

      const newBest = state.score > prevBest;
      S.recordGame(state.correct, state.wrong, state.score);
      // The lobby's ledger: one row per finished run, best-effort. A failure
      // here must never interrupt the result screen.
      if (window.LumaGames) {
        window.LumaGames.record({
          slug: 'word-garden',
          score: state.score,
          correct: state.correct,
          wrong: state.wrong,
          durationMs: state.elapsedMs || 0,
          meta: { mode: cfg.mode, level: cfg.id || '' },
        });
      }
      S.addGameStats({
        fever: state.feverCount,
        gold: state.goldTaken,
        boss: cleared && cfg.boss ? 1 : 0,
        blooms: state.blooms,
      });

      if (cfg.mode === 'campaign') {
        S.saveLevelResult(cfg.id, { score: state.score, stars, cleared });
        const streak = S.data.game.unlock.failStreak || 0;
        const nid = nextLevelId(cfg.id);
        if (nid && gateOpen(S.data.game, nid) && (cleared || streak >= 3)) S.unlockLevel(nid);
      } else if (cfg.mode === 'endless') {
        S.saveEndlessRun(state.score, state.maxCombo);
      } else {
        S.saveDailyResult(S.dayKey(), state.score, stars);
      }

      // Every wrong or missed card goes back to Study (GDD §7).
      state.wrongCards.forEach((c) => S.schedule(c.card, 'again'));
      if (state.wrongCards.length) S.save();

      if (cleared) Sfx.clear();
      else Sfx.bad();

      const nextId =
        cfg.mode === 'campaign' && cleared ? levelAfterClear(S.data.game, cfg.id) : null;
      renderResult({ cleared, stars, newBest, nextId, reason });
      paintSide();
      window.App.refreshChrome();
    }

    function renderResult(info) {
      const cfg = state.cfg;
      const g = S.data.game;
      const best =
        cfg.mode === 'campaign'
          ? (g.progress[cfg.id] && g.progress[cfg.id].best) || 0
          : cfg.mode === 'endless'
            ? g.endless.best || 0
            : S.gameDaily().score || 0;
      const title = cfg.boss
        ? info.cleared
          ? t('play.boss.defeat')
          : t('play.boss.fail')
        : info.cleared
          ? t('play.result.clear')
          : t('play.result.fail');

      const starsRow =
        cfg.mode === 'endless'
          ? ''
          : `
        <div class="gw-stars">
          ${[0, 1, 2].map((i) => `<span class="gw-star ${i < info.stars ? 'is-on' : ''}" style="animation-delay:${i * 90}ms">${icon('star', 26)}</span>`).join('')}
        </div>`;

      const total = bloomTotal();
      const garden = `<div class="gw-strip" aria-hidden="true">${Array.from(
        { length: total },
        (_, i) => {
          const lit = i < state.blooms;
          const gold = lit && state.bloomFlags[i] === true;
          return `<span class="gw-strip__slot${lit ? ' is-lit' : ''}${gold ? ' is-fever' : ''}"></span>`;
        },
      ).join('')}</div>`;

      const wrongs = state.wrongCards.slice(0, 5);
      const review = wrongs.length
        ? `
        <div class="gw-review">
          <div class="gw-review__head">${t('play.result.reviewDone', { n: state.wrongCards.length })}</div>
          ${wrongs.map((c) => `<div class="gw-review__row"><span>${esc(c.back)}</span><span>${esc(c.front)}</span></div>`).join('')}
        </div>`
        : '';

      const dailyLine =
        cfg.mode === 'daily'
          ? `<div class="gw-panel__daily">${t('play.daily.done', { score: S.gameDaily().score })} · ${t('play.daily.tomorrow')}</div>`
          : '';

      dom.result.innerHTML = `
        <div class="gw-panel">
          ${starsRow}
          <div class="gw-panel__head">
            <h3 class="gw-panel__title">${esc(title)}</h3>
            ${info.newBest ? `<span class="chip">${t('play.result.newBest')}</span>` : ''}
          </div>
          <div class="gw-panel__scorelabel">${t('play.result.score')}</div>
          <div class="gw-panel__score">${state.score}</div>
          <div class="gw-nums">
            <div class="gw-num"><span class="gw-num__label">${t('play.result.best')}</span><span class="gw-num__v">${best}</span></div>
            <div class="gw-num"><span class="gw-num__label">${t('play.result.maxCombo')}</span><span class="gw-num__v">×${state.maxCombo}</span></div>
            <div class="gw-num"><span class="gw-num__label">${t('play.hud.fever')}</span><span class="gw-num__v">${state.feverCount}</span></div>
          </div>
          <div class="gw-panel__acc">${t('play.result.accuracy', { c: state.correct, w: state.wrong })}</div>
          ${garden}
          <div class="gw-panel__blooms">${t('play.blooms', { n: state.blooms })}</div>
          <div class="gw-panel__bloomcount">${state.blooms} / ${total} · ${state.feverBlooms} ${t('play.hud.fever')}</div>
          ${dailyLine}
          ${review}
          <div class="gw-actions">
            <button class="btn btn--soft" data-act="map">${t('play.result.map')}</button>
            <button class="btn btn--soft" data-act="retry">${icon('refresh', 14)} ${t('play.result.retry')}</button>
            ${
              info.nextId
                ? `<button class="btn btn--primary" data-act="next">${t('play.result.next')}</button>`
                : wrongs.length
                  ? `<button class="btn btn--primary" data-act="review">${t('play.result.review', { n: wrongs.length })}</button>`
                  : ''
            }
          </div>
        </div>`;
      dom.result.dataset.reason = info.reason || '';
      dom.result.hidden = false;

      dom.result.querySelectorAll('[data-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.act;
          if (act === 'retry') retry();
          else if (act === 'next') startLevel(info.nextId);
          else if (act === 'review') window.App.go('study');
          else if (cfg.mode === 'campaign') showMap();
          else showMenu();
        });
      });
    }

    function retry() {
      const cfg = state.cfg;
      if (!cfg) {
        showMenu();
        return;
      }
      if (cfg.mode === 'campaign') startLevel(cfg.id);
      else if (cfg.mode === 'endless') startEndless();
      else startDaily();
    }

    /* ------------------------------ plumbing --------------------------- */

    function onFieldClick(event) {
      const btn = event.target.closest ? event.target.closest('.gw-bubble') : null;
      if (!btn) return;
      const bubble = state.bubbles.find((b) => b.el === btn);
      tapBubble(bubble);
    }

    function onItemsClick(event) {
      const btn = event.target.closest ? event.target.closest('[data-item]') : null;
      if (btn) useItem(btn.dataset.item);
    }

    function onKey(event) {
      const tag = ((event.target && event.target.tagName) || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (event.key === 'Escape') {
        event.preventDefault();
        if (state.screen === 'playing') {
          if (state.paused) resume();
          else pause();
        } else if (state.screen === 'result') {
          if (state.cfg && state.cfg.mode === 'campaign') showMap();
          else showMenu();
        } else if (state.screen === 'map') {
          showMenu();
        }
        return;
      }

      if (state.screen === 'result') {
        if (event.key === 'r' || event.key === 'R') {
          event.preventDefault();
          retry();
          return;
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          const next = dom.result.querySelector('[data-act="next"]');
          if (next) next.click();
          return;
        }
      }

      if (state.screen !== 'playing' || state.paused) return;

      if (event.key === '1' || event.key === '2' || event.key === '3') {
        const index = Number(event.key) - 1;
        const bubble = state.bubbles
          .filter((b) => b.kind === 'normal' && !b.gone)
          .find((b) => b.num === index);
        if (bubble) {
          event.preventDefault();
          tapBubble(bubble);
        }
        return;
      }
      const upper = String(event.key || '').toUpperCase();
      if (upper === 'F') {
        event.preventDefault();
        useItem('freeze');
      } else if (upper === 'P') {
        event.preventDefault();
        useItem('purify');
      } else if (upper === 'H') {
        event.preventDefault();
        useItem('hint');
      } else if (upper === 'S') {
        event.preventDefault();
        useItem('shield');
      }
    }

    function onResize() {
      measure();
      state.bubbles.forEach((b) => {
        if (!b.el || b.gone) return;
        b.x = clamp(b.x, EDGE, Math.max(EDGE, state.stageW - EDGE - b.w));
        place(b);
      });
    }

    function onBlur() {
      if (state.screen === 'playing') pause();
    }

    function onVisibility() {
      if (document.hidden && state.screen === 'playing') pause();
    }

    /* ------------------------------- debug ----------------------------- */

    const debugApi = {
      get state() {
        return state;
      },
      resume() {
        if (state.paused) resume();
        return !state.paused;
      },
      forceCombo(n) {
        state.combo = Math.max(0, n || 0);
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        maybeFever();
        paintHud();
      },
      completeGoal() {
        if (!state.running || !state.cfg) return false;
        if (state.boss) state.boss.hp = 0;
        else if (state.cfg.goal) state.correct = state.cfg.goal;
        else state.correct = 20;
        finish(true, 'debug');
        return true;
      },
    };

    /* ------------------------------ wiring ----------------------------- */

    dom.field.addEventListener('click', onFieldClick);
    dom.items.addEventListener('click', onItemsClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    window.__wordGarden = debugApi;

    measure();
    paintGarden();
    paintSide();
    showMenu();

    return {
      cleanup() {
        if (state.dead) return;
        state.dead = true;
        state.running = false;
        cancelAnimationFrame(state.raf);
        clearTimers();
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVisibility);
        if (window.__wordGarden === debugApi) delete window.__wordGarden;
      },
    };
  }

  /* ------------------------------ manifest ------------------------------- */
  // `surface: 'hidden'` on purpose: the game is reached through the Game Lobby
  // card, not from the rail. The rail slot it used to hold now belongs to
  // Courses; keeping a second, unlabelled doorway here would just be a
  // duplicate entrance to the same screen.
  window.Luma.define({
    id: 'play',
    group: 'practice',
    surface: 'hidden',
    icon: 'leaf',
    order: 20,
    status: 'live',
    phase: 1,
    homeCard: false,
    capabilities: ['game'],
    mount(el, ctx) {
      view.render(el, ctx.params);
    },
    unmount() {
      if (view.destroy) view.destroy();
    },
  });
})();
