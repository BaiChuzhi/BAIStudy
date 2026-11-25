'use strict';

/**
 * modules/battle/index.js — One Line Apart: fill in the missing line, win the fight.
 *
 * The loop: a stage is a queue of questions (four on a normal stage, six on the
 * boss). Each round you get one snippet with one blank and five minutes. A
 * right answer lands a hit and the enemy loses a heart; a wrong one (or the
 * clock) costs you a heart, and the correct line is shown together with the
 * explanation before the next round starts — losing should still teach.
 *
 * The last stage of every island is a boss with its own sheet (three poses) and
 * its own palette, so the fight does not look like a recoloured mob.
 *
 * Feel: pose swaps (idle → attack → hit), a lunge, a screen shake, a floating
 * damage number, and synthesised cues from `core/sfx.js`. Hearts are drawn one
 * by one, Minecraft style, because a bar hides how many mistakes you can still
 * afford.
 *
 * Screens: select (male / female) → map (five islands) → battle → result.
 * Progress lives in `Store.data.battle`.
 */
(function () {
  const icon = window.UI.icon;
  const t = window.t;
  const esc = (value) => window.Luma.esc(String(value == null ? '' : value));
  const sfx = window.Sfx;

  const ROOT = '../assets/games/code-clash/';

  const HEROES = {
    male: {
      name: 'hero.male',
      art: {
        idle: `${ROOT}hero/hero-male-idle.png`,
        attack: `${ROOT}hero/hero-male-attack.png`,
        hit: `${ROOT}hero/hero-male-hit.png`,
      },
    },
    female: {
      name: 'hero.female',
      art: {
        idle: `${ROOT}hero/hero-female-idle.png`,
        attack: `${ROOT}hero/hero-female-attack.png`,
        hit: `${ROOT}hero/hero-female-hit.png`,
      },
    },
  };

  /**
   * One mob and one boss per island. `tint` is the island's colour: it tints the
   * boss health frame and the boss badge so the last stage reads as that
   * island's fight, not a generic one.
   */
  const FOES = {
    1: { mob: 'enemy.mossling', boss: 'enemy.boss1', mobHp: 3, bossHp: 5, tint: '#7f9f52' },
    2: { mob: 'enemy.frostling', boss: 'enemy.boss2', mobHp: 3, bossHp: 5, tint: '#6ea6c8' },
    3: { mob: 'enemy.warden', boss: 'enemy.boss3', mobHp: 3, bossHp: 5, tint: '#c08a3c' },
    4: { mob: 'enemy.imp', boss: 'enemy.boss4', mobHp: 3, bossHp: 5, tint: '#c25636' },
    5: { mob: 'enemy.wraith', boss: 'enemy.boss5', mobHp: 3, bossHp: 5, tint: '#8a6cc0' },
  };

  const enemyArt = (world, pose) => `${ROOT}enemy/enemy-${world}-${pose}.png`;
  const bossArt = (world, pose) => `${ROOT}boss/boss-${world}-${pose}.png`;
  const foeArt = (world, boss, pose) => (boss ? bossArt(world, pose) : enemyArt(world, pose));

  const WORLDS = [
    { n: 1, gate: 0 },
    { n: 2, gate: 8 },
    { n: 3, gate: 8 },
    { n: 4, gate: 8 },
    { n: 5, gate: 8 },
  ];

  /** Where each island sits on the painted map, in percent. */
  const SPOTS = [
    { n: 1, x: 16.6, y: 79.0, w: 30 },
    { n: 2, x: 32.4, y: 53.6, w: 28 },
    { n: 3, x: 51.2, y: 36.6, w: 28 },
    { n: 4, x: 70.0, y: 22.6, w: 27 },
    { n: 5, x: 87.4, y: 13.0, w: 24 },
  ];

  const QUESTION_SECONDS = 300;
  const HERO_HP = 5;
  const STAGES_PER_WORLD = 4;
  const BOSS_STAGE = 4;

  const $ = (sel, root) => (root || document).querySelector(sel);

  const battle = () => {
    const store = window.Store;
    if (!store.data.battle) {
      store.data.battle = { hero: '', stars: {}, unlock: 'w1-1', introSeen: false };
    }
    if (typeof store.data.battle.introSeen !== 'boolean') {
      store.data.battle.introSeen = false;
    }
    return store.data.battle;
  };

  const stageKey = (world, stage) => `w${world}-${stage}`;
  const stageId = (world, stage) => ({ world, stage });
  const isBossStage = (stage) => stage === BOSS_STAGE;

  function stagesOf(world) {
    return Array.from({ length: STAGES_PER_WORLD }, (_, i) => i + 1);
  }

  function starsOf(world, stage) {
    return battle().stars[stageKey(world, stage)] || 0;
  }

  function worldStars(world) {
    return stagesOf(world).reduce((n, stage) => n + starsOf(world, stage), 0);
  }

  function totalStars() {
    return WORLDS.reduce((n, w) => n + worldStars(w.n), 0);
  }

  function gated(world) {
    const gate = (WORLDS.find((w) => w.n === world) || {}).gate || 0;
    if (!gate) return false;
    return worldStars(world - 1) < gate;
  }

  function unlocked(world, stage) {
    if (gated(world)) return false;
    const key = stageKey(world, stage);
    const current = battle().unlock || 'w1-1';
    return key <= current || starsOf(world, stage) > 0;
  }

  /** The stage that follows this one, across island boundaries. */
  function nextStage(world, stage) {
    if (stage < STAGES_PER_WORLD) return stageId(world, stage + 1);
    if (world < WORLDS.length) return stageId(world + 1, 1);
    return null;
  }

  /* ------------------------------- module ------------------------------- */

  const view = { root: null, ctx: null };

  const st = {
    screen: 'select',
    heroKey: 'male',
    world: 1,
    stage: 1,
    boss: false,
    questions: [],
    total: 0,
    round: 0,
    correct: 0,
    misses: 0,
    question: null,
    enemyHp: 0,
    enemyMax: 0,
    heroHp: 0,
    left: QUESTION_SECONDS,
    timer: null,
    locked: false,
    result: null,
    intro: false,
    lossReason: '',
  };

  function clearTimer() {
    if (st.timer) {
      clearInterval(st.timer);
      st.timer = null;
    }
  }

  function hearts(n, total, kind) {
    let html = '';
    for (let i = 0; i < total; i += 1) {
      html += `<span class="cb-heart ${kind} ${i < n ? 'is-full' : 'is-empty'}"></span>`;
    }
    return html;
  }

  /** Stars as the project icon, never as a bare glyph — the visual guard forbids those. */
  function starsText(n) {
    const on = `<span class="cb-star">${icon('star', 11)}</span>`.repeat(n);
    const off = `<span class="cb-star is-off">${icon('star', 11)}</span>`.repeat(
      Math.max(0, 3 - n),
    );
    return on + off;
  }

  /* -------------------------------- intro -------------------------------- */

  /**
   * First visit: the film runs before anything else. It is an ordinary
   * `<video>` with native controls, so it can be paused, scrubbed or replayed;
   * skipping it is one click and is remembered.
   */
  function paintIntro(el, onDone) {
    st.screen = 'intro';
    clearTimer();
    el.innerHTML = `
      <section class="cb cb--intro">
        <div class="cb-film">
          <video class="cb-film__video" id="cb-film" controls autoplay playsinline preload="auto"
                 poster="${ROOT}intro/poster.jpg">
            <source src="${ROOT}intro/one-line-apart-intro.mp4" type="video/mp4" />
          </video>
          <div class="cb-film__bar">
            <span class="cb-film__tag">${t('battle.intro.tag')}</span>
            <button class="cb-film__skip" data-skip>${t('battle.intro.skip')}</button>
            <button class="btn btn--primary" data-start>${t('battle.intro.start')}</button>
          </div>
        </div>
      </section>`;

    const video = $('#cb-film', el);
    view.video = video;
    const close = () => {
      if (view.video) {
        view.video.pause();
        view.video = null;
      }
      battle().introSeen = true;
      window.Store.save();
      onDone();
    };

    el.querySelector('[data-skip]').addEventListener('click', close);
    el.querySelector('[data-start]').addEventListener('click', close);
    if (video) {
      // Autoplay can be refused; the poster and controls still make sense.
      const started = video.play();
      if (started && typeof started.catch === 'function') started.catch(() => {});
      video.addEventListener('ended', () => {
        const start = el.querySelector('[data-start]');
        if (start) start.classList.add('is-ready');
      });
    }
  }

  /* ------------------------------- select ------------------------------- */

  function paintSelect(el) {
    const saved = battle().hero;
    st.screen = 'select';
    el.innerHTML = `
      <section class="cb cb--select">
        <div class="cb-select__head">
          <h1>${t('battle.select.title')}</h1>
          <p>${t('battle.select.sub')}</p>
        </div>
        <div class="cb-select__row">
          ${Object.entries(HEROES)
            .map(
              ([key, hero]) => `
            <button class="cb-hero ${saved === key ? 'is-picked' : ''}" data-hero="${key}">
              <span class="cb-hero__art">
                <img src="${hero.art.idle}" alt="" decoding="async" />
              </span>
              <span class="cb-hero__name">${t(hero.name)}</span>
              <span class="cb-hero__hint">${t(`battle.select.${key}Hint`)}</span>
            </button>`,
            )
            .join('')}
        </div>
      </section>`;

    el.querySelectorAll('[data-hero]').forEach((btn) => {
      btn.addEventListener('click', () => {
        battle().hero = btn.dataset.hero;
        window.Store.save();
        if (sfx) sfx.play('tick');
        paintMap(el);
      });
    });
  }

  /* -------------------------------- map --------------------------------- */

  function paintMap(el) {
    st.screen = 'map';
    clearTimer();
    const data = battle();
    const here = data.unlock || 'w1-1';
    const hereWorld = Number(here.slice(1, here.indexOf('-'))) || 1;

    const spots = SPOTS.map((spot) => {
      const locked = gated(spot.n);
      const cleared = stagesOf(spot.n).every((s) => starsOf(spot.n, s) > 0);
      return `
        <button class="cb-spot ${locked ? 'is-locked' : ''} ${cleared ? 'is-cleared' : ''}"
                style="--x:${spot.x}%; --y:${spot.y}%; --w:${spot.w}%"
                data-world="${spot.n}" ${locked ? 'disabled' : ''}>
          <img class="cb-spot__art" src="${ROOT}map/patch-${spot.n}.png" alt="" decoding="async" />
          <span class="cb-spot__tag">
            <span class="cb-spot__num">${spot.n}</span>
            <span class="cb-spot__name">${t(`play.world.${spot.n}`)}</span>
            <span class="cb-spot__stars">${worldStars(spot.n)} / ${STAGES_PER_WORLD * 3}</span>
          </span>
          ${locked ? `<span class="cb-spot__lock" aria-hidden="true">${icon('lock', 12)}</span>` : ''}
        </button>`;
    }).join('');

    el.innerHTML = `
      <section class="cb cb--map">
        <div class="cb-map__head">
          <span class="cb-map__title">${t('battle.name')}</span>
          <button class="cb-map__film" data-film>${icon('play', 12)} ${t('battle.intro.replay')}</button>
          <button class="cb-map__medal ${
            window.Medals && window.Medals.earned('code-clash') ? 'is-earned' : ''
          }" data-medal-open>${icon('medal', 12)} ${t('battle.medal')}</button>
          <span class="cb-map__hero">${t(HEROES[data.hero || 'male'].name)}</span>
          <span class="cb-map__stars">${t('battle.stars', { n: totalStars(), total: WORLDS.length * STAGES_PER_WORLD * 3 })}</span>
        </div>
        <div class="cb-scene" style="background-image:url('${ROOT}map/map.jpg')">
          ${spots}
          <div class="cb-dock" id="cb-dock" hidden></div>
        </div>
      </section>`;

    const dock = $('#cb-dock', el);
    const openDock = (world) => {
      const foe = FOES[world] || FOES[1];
      dock.hidden = false;
      dock.innerHTML = `
        <div class="cb-dock__head">
          <span class="cb-dock__title">${t(`play.world.${world}`)}</span>
          <span class="cb-dock__foe" style="--foe:${foe.tint}">${t(foe.boss)}</span>
          <button class="cb-dock__close" data-close aria-label="${t('common.close')}">×</button>
        </div>
        <div class="cb-dock__row">
          ${stagesOf(world)
            .map((stage) => {
              const open = unlocked(world, stage);
              const stars = starsOf(world, stage);
              const boss = isBossStage(stage);
              return `
                <button class="cb-stage ${open ? '' : 'is-locked'} ${stars ? 'is-done' : ''} ${boss ? 'is-boss' : ''}"
                        data-world="${world}" data-stage="${stage}" ${open ? '' : 'disabled'}
                        ${boss ? `style="--foe:${foe.tint}"` : ''}>
                  <span class="cb-stage__num">${boss ? t('battle.boss') : stage}</span>
                  <span class="cb-stage__stars">${open ? (stars ? starsText(stars) : '· · ·') : icon('lock', 11)}</span>
                </button>`;
            })
            .join('')}
        </div>`;
      dock.querySelectorAll('[data-stage]').forEach((b) => {
        b.addEventListener('click', () =>
          startBattle(el, Number(b.dataset.world), Number(b.dataset.stage)),
        );
      });
      dock.querySelector('[data-close]').addEventListener('click', () => {
        dock.hidden = true;
      });
      el.querySelectorAll('.cb-spot').forEach((b) => {
        b.classList.toggle('is-open', Number(b.dataset.world) === world);
      });
    };

    el.querySelectorAll('[data-world]').forEach((b) => {
      b.addEventListener('click', () => openDock(Number(b.dataset.world)));
    });
    const film = el.querySelector('[data-film]');
    if (film) {
      film.addEventListener('click', () => paintIntro(el, () => paintMap(el)));
    }
    // The medal is previewable from here on purpose: a player picking a stage
    // should be able to see what clearing all of them is worth.
    const medal = el.querySelector('[data-medal-open]');
    if (medal && window.Medal3D) medal.addEventListener('click', () => window.Medal3D.preview('code-clash'));
    openDock(hereWorld);
  }

  /* ------------------------------- battle ------------------------------- */

  function heroPoses() {
    return (HEROES[st.heroKey] || HEROES.male).art;
  }

  function foePoses() {
    return {
      idle: foeArt(st.world, st.boss, 'idle'),
      attack: foeArt(st.world, st.boss, 'attack'),
      hit: foeArt(st.world, st.boss, 'hit'),
    };
  }

  /** Warm the cache before the first blow, so pose swaps never flash empty. */
  function preloadFight() {
    [...Object.values(heroPoses()), ...Object.values(foePoses())].forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }

  function startBattle(el, world, stage) {
    const quiz = window.CodeQuiz;
    const data = quiz && quiz.stage(world, stage);
    if (!data || !data.questions.length) return;

    st.heroKey = battle().hero || 'male';
    st.world = world;
    st.stage = stage;
    st.boss = data.boss;
    st.questions = data.questions.slice();
    st.total = st.questions.length;
    st.round = 0;
    st.correct = 0;
    st.misses = 0;
    st.question = st.questions[0];
    st.enemyMax = st.boss ? FOES[world].bossHp : FOES[world].mobHp;
    st.enemyHp = st.enemyMax;
    st.heroHp = HERO_HP;
    st.left = QUESTION_SECONDS;
    st.locked = false;
    st.result = null;
    st.intro = st.boss;
    st.lossReason = '';
    st.screen = 'battle';

    preloadFight();
    paintBattle(el);
    clearTimer();
    st.timer = setInterval(tick, 1000);
    if (st.boss && sfx) sfx.play('boss-roar', 280);
  }

  function clock(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function tick() {
    if (st.screen !== 'battle' || st.locked) return;
    st.left -= 1;
    if (st.left <= 0) {
      st.left = 0;
      paintClock();
      answer(view.root, true);
      return;
    }
    paintClock();
    if (st.left <= 10 && sfx) sfx.play('tick');
  }

  function paintClock() {
    const node = view.root && $('#cb-clock', view.root);
    if (!node) return;
    node.textContent = clock(st.left);
    node.classList.toggle('is-urgent', st.left <= 30);
  }

  function quizPanel(q) {
    return `
      <div class="cb-quiz__head">
        <span class="cb-quiz__lang">${q.lang}</span>
        <span class="cb-quiz__title">${esc(q.title)}</span>
        <span class="cb-quiz__round">${t('battle.round', { n: st.round + 1, total: st.total })}</span>
      </div>
      <p class="cb-quiz__brief">${esc(q.brief)}</p>
      <pre class="cb-code"><code>${renderCode(q.code)}</code></pre>
      <form class="cb-answer" id="cb-form" autocomplete="off">
        <input class="cb-answer__input" id="cb-input" spellcheck="false"
               placeholder="${t('battle.placeholder')}" />
        <button class="cb-answer__submit" type="submit">${t('battle.submit')}</button>
      </form>
      <div class="cb-quiz__foot">
        <button class="cb-hint" data-hint>${t('battle.hint')}</button>
        <span class="cb-verdict" id="cb-verdict"></span>
      </div>`;
  }

  function paintBattle(el) {
    const q = st.question;
    const foe = FOES[st.world] || FOES[1];
    const hero = heroPoses();
    const enemy = foePoses();

    el.innerHTML = `
      <section class="cb cb--battle ${st.boss ? 'is-boss' : ''}" style="--cb-foe:${foe.tint}">
        <div class="cb-hud">
          <span class="cb-hud__world">${t(`play.world.${st.world}`)} · ${
            st.boss ? t('battle.boss') : st.stage
          }</span>
          <span class="cb-hud__foe">${esc(t(st.boss ? foe.boss : foe.mob))}</span>
          <span class="cb-hud__timer" id="cb-clock">${clock(st.left)}</span>
          <button class="cb-hud__quit" data-quit>${t('battle.quit')}</button>
        </div>

        <div class="cb-quiz" id="cb-quiz">${quizPanel(q)}</div>

        <div class="cb-field" id="cb-field">
          <div class="cb-side cb-side--hero" id="cb-hero-side">
            <div class="cb-hearts" id="cb-hero-hp">${hearts(st.heroHp, HERO_HP, 'is-hero')}</div>
            <img class="cb-sprite cb-sprite--hero" id="cb-hero" alt=""
                 src="${hero.idle}" data-idle="${hero.idle}"
                 data-attack="${hero.attack}" data-hit="${hero.hit}" />
          </div>
          <div class="cb-side cb-side--enemy ${st.boss ? 'is-boss' : ''}" id="cb-enemy-side">
            <div class="cb-hearts cb-hearts--foe" id="cb-enemy-hp">${hearts(
              st.enemyHp,
              st.enemyMax,
              'is-enemy',
            )}</div>
            <img class="cb-sprite cb-sprite--enemy ${st.boss ? 'cb-sprite--boss' : ''}" id="cb-enemy" alt=""
                 src="${enemy.idle}" data-idle="${enemy.idle}"
                 data-attack="${enemy.attack}" data-hit="${enemy.hit}" />
          </div>

          ${
            st.intro
              ? `<div class="cb-intro" aria-hidden="true">
                   <span class="cb-intro__tag">${t('battle.boss')}</span>
                   <strong class="cb-intro__name">${esc(t(foe.boss))}</strong>
                 </div>`
              : ''
          }
        </div>
      </section>`;

    st.intro = false;
    const intro = $('.cb-intro', el);
    if (intro) setTimeout(() => intro.remove(), 1700);

    const form = $('#cb-form', el);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      answer(el, false);
    });
    const input = $('#cb-input', el);
    if (input) input.focus();
    el.querySelector('[data-hint]').addEventListener('click', () => {
      const verdict = $('#cb-verdict', el);
      verdict.textContent = st.question.hint;
      verdict.className = 'cb-verdict is-hint';
    });
    el.querySelector('[data-quit]').addEventListener('click', () => {
      clearTimer();
      paintMap(el);
    });
  }

  /** `___` becomes a marked slot so the blank is obvious at a glance. */
  function renderCode(code) {
    return esc(code).replace(/___/g, '<span class="cb-blank">?</span>');
  }

  function animate(node, className, ms) {
    if (!node) return;
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
    setTimeout(() => node.classList.remove(className), ms);
  }

  /**
   * Swap a sprite to one of its three poses, then back to idle. A token guards
   * the revert: a second hit inside the first one's window must not be undone
   * by the older timer.
   */
  function pose(img, name, hold) {
    if (!img || !img.dataset[name]) return;
    img.src = img.dataset[name];
    if (!hold) return;
    const token = String(Number(img.dataset.poseToken || 0) + 1);
    img.dataset.poseToken = token;
    setTimeout(() => {
      if (img.dataset.poseToken === token && img.dataset.idle) img.src = img.dataset.idle;
    }, hold);
  }

  const spriteOf = (el, who) => $(who === 'hero' ? '#cb-hero' : '#cb-enemy', el);
  const sideOf = (el, who) => $(who === 'hero' ? '#cb-hero-side' : '#cb-enemy-side', el);

  function shake(el, strong) {
    const field = $('#cb-field', el);
    if (!field) return;
    field.classList.remove('is-shaking', 'is-shaking-strong');
    void field.offsetWidth;
    field.classList.add(strong ? 'is-shaking-strong' : 'is-shaking');
    setTimeout(() => field.classList.remove('is-shaking', 'is-shaking-strong'), 420);
  }

  function damageNumber(el, who, text) {
    const side = sideOf(el, who);
    if (!side) return;
    const node = document.createElement('span');
    node.className = `cb-dmg ${who === 'hero' ? 'is-hero' : 'is-enemy'}`;
    node.textContent = text;
    side.appendChild(node);
    setTimeout(() => node.remove(), 950);
  }

  function paintHearts(el) {
    const heroRow = $('#cb-hero-hp', el);
    const foeRow = $('#cb-enemy-hp', el);
    if (heroRow) heroRow.innerHTML = hearts(st.heroHp, HERO_HP, 'is-hero');
    if (foeRow) foeRow.innerHTML = hearts(st.enemyHp, st.enemyMax, 'is-enemy');
  }

  /**
   * One blow: the attacker swings (pose + lunge + whoosh), then the defender
   * takes it (hit pose, flash, shake, damage number, impact sound). Splitting
   * the two by ~250 ms is what makes it read as cause and effect.
   */
  function strike(el, attacker) {
    const defender = attacker === 'hero' ? 'enemy' : 'hero';
    const atk = spriteOf(el, attacker);
    const def = spriteOf(el, defender);

    pose(atk, 'attack', 640);
    animate(atk, 'is-attacking', 520);
    if (sfx) sfx.play(attacker === 'hero' ? 'swing' : 'enemy-attack');

    const attackerIsHero = attacker === 'hero';
    setTimeout(
      () => {
        pose(def, 'hit', 560);
        animate(def, 'is-hit', 460);
        damageNumber(el, defender, '-1');
        paintHearts(el);
        shake(el, st.boss);
        const side = sideOf(el, defender);
        if (side) animate(side, 'is-hurt', 460);
        if (sfx) sfx.play(defender === 'enemy' ? 'hit' : 'hero-hurt');
      },
      attackerIsHero ? 230 : 270,
    );
  }

  function answer(el, timedOut) {
    if (st.locked || !el) return;
    st.locked = true;
    clearTimer();
    const input = $('#cb-input', el);
    const given = input ? input.value : '';
    const right = !timedOut && window.CodeQuiz.check(st.question, given);
    const verdict = $('#cb-verdict', el);

    if (right) {
      st.correct += 1;
      st.enemyHp = Math.max(0, st.enemyHp - 1);
      // A right answer teaches too: the reason sits under the verdict while the
      // hit lands, instead of only being shown when something went wrong.
      verdict.innerHTML = `<b>${esc(t('battle.right'))}</b><span class="cb-verdict__why">${esc(
        st.question.explain,
      )}</span>`;
      verdict.className = 'cb-verdict is-right';
      strike(el, 'hero');
      setTimeout(() => {
        if (st.enemyHp <= 0) finish(el, true);
        else if (st.round + 1 >= st.total) {
          st.lossReason = 'out';
          finish(el, false);
        } else nextRound(el);
      }, 1900);
      return;
    }

    st.misses += 1;
    st.heroHp = Math.max(0, st.heroHp - 1);
    verdict.textContent = timedOut ? t('battle.timeout') : t('battle.wrong');
    verdict.className = 'cb-verdict is-wrong';
    strike(el, 'enemy');
    setTimeout(() => {
      if (st.heroHp <= 0) {
        st.lossReason = 'down';
        finish(el, false);
      } else if (st.round + 1 >= st.total) {
        st.lossReason = 'out';
        finish(el, false);
      } else {
        review(el);
      }
    }, 1150);
  }

  /** After a miss the round pauses here: the line you wanted, and why. */
  function review(el) {
    const q = st.question;
    const panel = $('#cb-quiz', el);
    if (!panel) return;
    // The clock is paused here, so stop pretending it is still counting.
    const clockNode = $('#cb-clock', el);
    if (clockNode) {
      clockNode.textContent = '—';
      clockNode.classList.remove('is-urgent');
    }
    panel.innerHTML = `
      <div class="cb-review">
        <div class="cb-review__head">
          <span class="cb-quiz__lang">${q.lang}</span>
          <span class="cb-review__label">${t('battle.review')}</span>
        </div>
        <pre class="cb-code cb-code--answer"><code>${esc(q.answer[0])}</code></pre>
        <p class="cb-review__why">${esc(q.explain)}</p>
        <button class="btn btn--primary cb-review__go" data-continue>${t('battle.continue')}</button>
      </div>`;
    const go = $('[data-continue]', panel);
    if (go) go.addEventListener('click', () => nextRound(el));
    if (go) go.focus();
  }

  function nextRound(el) {
    st.round += 1;
    if (st.round >= st.total) {
      st.lossReason = 'out';
      finish(el, false);
      return;
    }
    st.question = st.questions[st.round];
    st.left = QUESTION_SECONDS;
    st.locked = false;
    paintBattle(el);
    clearTimer();
    st.timer = setInterval(tick, 1000);
  }

  /* ------------------------------- result ------------------------------- */

  function finish(el, won) {
    clearTimer();
    st.screen = 'result';
    const world = st.world;
    const stage = st.stage;
    let stars = 0;
    if (won) {
      stars = st.misses === 0 ? 3 : st.misses === 1 ? 2 : 1;
      const key = stageKey(world, stage);
      if ((battle().stars[key] || 0) < stars) battle().stars[key] = stars;
      const next = nextStage(world, stage);
      if (next) {
        const nextKey = stageKey(next.world, next.stage);
        const current = battle().unlock || 'w1-1';
        if (nextKey > current) battle().unlock = nextKey;
      }
      window.Store.save();
      // Clearing the last stage is what earns the medal; stamp it now so the
      // wall can say when, not "whenever the wall was opened".
      if (window.Medals && window.Medals.mark()) window.Store.save();
      if (window.LumaGames && window.LumaGames.record) {
        window.LumaGames.record({
          slug: 'code-clash',
          score: stars * 100 + st.left,
          correct: st.correct,
          wrong: st.misses,
          durationMs: (QUESTION_SECONDS - st.left) * 1000,
          meta: { level: stageKey(world, stage), boss: st.boss },
        });
      }
    }
    if (sfx) sfx.play(won ? 'victory' : 'defeat');

    st.result = { won, stars, world, stage };
    const why = !won && st.lossReason === 'out' ? t('battle.outOfQuestions') : st.question.explain;
    el.innerHTML = `
      <section class="cb cb--result">
        <div class="cb-result ${won ? 'is-win' : 'is-lose'}">
          <h2>${won ? t('battle.win') : t('battle.lose')}</h2>
          <p class="cb-result__stars">${won ? starsText(stars) : t('battle.tryAgain')}</p>
          <p class="cb-result__score">${t('battle.score', {
            right: st.correct,
            misses: st.misses,
          })}</p>
          <p class="cb-result__why">${esc(why)}</p>
          <div class="cb-result__row">
            <button class="btn" data-again>${t('battle.again')}</button>
            <button class="btn btn--primary" data-back>${t('battle.backToMap')}</button>
          </div>
        </div>
      </section>`;

    el.querySelector('[data-again]').addEventListener('click', () => startBattle(el, world, stage));
    el.querySelector('[data-back]').addEventListener('click', () => paintMap(el));
  }

  /* ------------------------------ lifecycle ----------------------------- */

  window.Luma.define({
    id: 'battle',
    group: 'games',
    surface: 'hidden',
    icon: 'sword',
    order: 6,
    status: 'live',
    phase: 3,
    capabilities: [],
    mount(el, ctx) {
      view.root = el;
      view.ctx = ctx;
      st.heroKey = battle().hero || 'male';
      if (sfx) sfx.preload();
      const data = battle();
      if (!data.introSeen) {
        paintIntro(el, () => (data.hero ? paintMap(el) : paintSelect(el)));
        return;
      }
      if (data.hero) paintMap(el);
      else paintSelect(el);
    },
    unmount() {
      clearTimer();
      if (view.video) {
        view.video.pause();
        view.video = null;
      }
      view.root = null;
    },
  });
})();
