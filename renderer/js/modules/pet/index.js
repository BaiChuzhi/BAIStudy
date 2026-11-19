'use strict';

/**
 * pet — 宠物 / the cat that grows with your study habits.
 *
 * The loop is deliberately made of things the app can actually verify:
 *
 *   1. the page offers three **real study tasks** (review N cards, finish a
 *      dictation, sit in focus for N minutes) that refresh every ten minutes;
 *   2. finishing one hands you food — plain kibble for the short tasks, a can
 *      for the long ones;
 *   3. feeding raises affection (kibble +2, can +6, capped at 100);
 *   4. not feeding for a while costs affection: −3 for every 12 hours since the
 *      last meal, applied when the page next opens (no background timers).
 *
 * Progress comes from counters the rest of the app already keeps —
 * `Store.today().reviewed`, `Store.today().focusMin`, and the dictation runs in
 * `Store.data.games.log` — so a task cannot be "completed" by clicking it.
 *
 * The clips in `assets/pet/` are VP9 with an alpha plane (see tools/fix-pet.js):
 * green screen removed, watermark removed, poster PNG beside each webm for the
 * first paint and for the case where the video never decodes.
 */
(function () {
  const t = window.t;
  const esc = window.Luma.esc;
  const icon = window.UI.icon;

  /* ------------------------------- assets -------------------------------- */

  const ASSET = (name) => `../assets/pet/${name}`;
  const IDLE_CLIPS = ['idle-sit', 'idle-groom', 'idle-scratch'];

  /* -------------------------------- tasks -------------------------------- */

  const MAX = 100;
  const REFRESH_MS = 10 * 60 * 1000;
  const DECAY_EVERY_MS = 12 * 60 * 60 * 1000;
  const DECAY_STEP = 3;

  /**
   * The task pool. `metric` names a counter the app already tracks; `need` is
   * how much of it the task asks for; `minutes` is the honest estimate used in
   * the card copy (short tasks ≤ 5 min, cans 8–10 min).
   */
  const POOL = [
    { key: 'kibble-cards', kind: 'kibble', metric: 'cards', need: 8, minutes: 4 },
    { key: 'kibble-dictation', kind: 'kibble', metric: 'dictation', need: 1, minutes: 5 },
    { key: 'can-cards', kind: 'can', metric: 'cards', need: 24, minutes: 10 },
    { key: 'can-focus', kind: 'can', metric: 'focus', need: 10, minutes: 10 },
  ];

  const AFFECTION = { kibble: 2, can: 6 };

  /**
   * Where a task sends you. The key is the task's `metric`, so a new task for an
   * existing counter needs no extra wiring — only a new metric does.
   */
  const GOALS = {
    cards: { route: 'study', params: { mode: 'review' }, label: 'pet.go.study' },
    dictation: { route: 'dictation', label: 'pet.go.dictation' },
    focus: { route: 'focus', label: 'pet.go.focus' },
  };

  /** What the backpack can hold. Two kinds now, four slots drawn. */
  const BAG_SLOTS = 4;

  /* -------------------------------- state -------------------------------- */

  const view = {
    root: null,
    ctx: null,
    video: null,
    clip: '',
    timers: [],
    mode: 'idle',
  };

  function pet() {
    const S = window.Store;
    if (!S.data.pet) {
      S.data.pet = {
        affection: 0,
        food: { kibble: 0, can: 0 },
        tasks: [],
        refreshedAt: 0,
        lastFedAt: 0,
        decayAt: 0,
      };
    }
    if (!S.data.pet.food) S.data.pet.food = { kibble: 0, can: 0 };
    return S.data.pet;
  }

  /* ------------------------------ mechanics ------------------------------ */

  function counters() {
    const S = window.Store;
    const today = S.today();
    return {
      cards: today.reviewed || 0,
      focus: today.focusMin || 0,
      dictation: (window.LumaGames ? window.LumaGames.log('dictation-rush') : []).length,
    };
  }

  function progressOf(task) {
    const now = counters();
    const base = task.base || {};
    return Math.max(0, (now[task.metric] || 0) - (base[task.metric] || 0));
  }

  /** New tasks every ten minutes — plus the first time the page ever opens. */
  function refreshTasks(force) {
    const p = pet();
    const due = force || !p.refreshedAt || Date.now() - p.refreshedAt > REFRESH_MS;
    if (!due) return false;

    // A fixed shape: two short tasks and one long one. A board of nothing but
    // cans would ask for twenty minutes of study before the first bite; one
    // can keeps the premium food worth working toward.
    const shuffle = (list) => list.slice().sort(() => Math.random() - 0.5);
    const picked = [
      ...shuffle(POOL.filter((item) => item.kind === 'can')).slice(0, 1),
      ...shuffle(POOL.filter((item) => item.kind === 'kibble')).slice(0, 2),
    ];

    const base = counters();
    p.tasks = picked.map((item) => ({
      key: item.key,
      kind: item.kind,
      metric: item.metric,
      need: item.need,
      minutes: item.minutes,
      base,
      addedAt: Date.now(),
    }));
    p.refreshedAt = Date.now();
    window.Store.save();
    return true;
  }

  /**
   * Twelve hours without a meal costs three points, once per missed window.
   * `decayAt` is the anchor, so opening the page five times in an hour cannot
   * charge the same window twice.
   */
  function applyDecay() {
    const p = pet();
    const anchor = p.lastFedAt || p.decayAt || Date.now();
    p.decayAt = p.decayAt || anchor;
    const from = Math.max(p.decayAt, p.lastFedAt || 0) || anchor;
    const elapsed = Date.now() - from;
    if (elapsed < DECAY_EVERY_MS) return 0;
    const steps = Math.floor(elapsed / DECAY_EVERY_MS);
    const loss = Math.min(p.affection, steps * DECAY_STEP);
    if (loss > 0) {
      p.affection = Math.max(0, p.affection - loss);
      window.Store.save();
    }
    p.decayAt = from + steps * DECAY_EVERY_MS;
    return loss;
  }

  function addFood(kind) {
    const p = pet();
    p.food[kind] = (p.food[kind] || 0) + 1;
    window.Store.save();
  }

  function feed(kind) {
    const p = pet();
    if (!(p.food[kind] > 0)) {
      window.UI.toast(t('pet.noFood', { food: t('pet.food.' + kind) }));
      return false;
    }
    p.food[kind] -= 1;
    p.affection = Math.min(MAX, (p.affection || 0) + AFFECTION[kind]);
    p.lastFedAt = Date.now();
    p.decayAt = p.lastFedAt;
    window.Store.save();
    playFeed(kind);
    return true;
  }

  /* -------------------------------- clips -------------------------------- */

  function setClip(name, { loop = true } = {}) {
    if (!view.video || view.clip === name) return;
    view.clip = name;
    const video = view.video;
    video.loop = loop;
    video.poster = ASSET(name + '.png');
    video.src = ASSET(name + '.webm');
    const played = video.play();
    if (played && typeof played.catch === 'function') played.catch(() => {});
  }

  function clearTimers() {
    view.timers.forEach((id) => clearTimeout(id));
    view.timers = [];
  }

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    view.timers.push(id);
    return id;
  }

  /** Eat → thank you → back to the resting pose. */
  function playFeed(kind) {
    clearTimers();
    view.mode = 'eat';
    setClip(kind === 'can' ? 'eat-can' : 'eat-kibble');
    paint();
    later(() => {
      setClip('greet');
      view.mode = 'greet';
      later(() => {
        view.mode = 'idle';
        restPose();
      }, 2600);
    }, 4200);
  }

  function hunger() {
    const p = pet();
    const hungryByPoints = (p.affection || 0) < 15;
    const hungryByTime = p.lastFedAt && Date.now() - p.lastFedAt > DECAY_EVERY_MS;
    return hungryByPoints || hungryByTime;
  }

  function restPose() {
    workIdle();
  }

  function workIdle() {
    if (view.mode !== 'idle') return;
    const hour = new Date().getHours();
    if (hour >= 23 || hour < 7) {
      setClip('sleep');
      return;
    }
    if (hunger()) {
      setClip('hungry');
      return;
    }
    setClip(IDLE_CLIPS[Math.floor(Math.random() * IDLE_CLIPS.length)]);
    later(() => {
      if (view.mode !== 'idle') return;
      workIdle();
    }, 7000);
  }

  /* -------------------------------- markup -------------------------------- */

  function levelOf(affection) {
    if (affection >= 80) return 'bonded';
    if (affection >= 50) return 'close';
    if (affection >= 20) return 'friendly';
    return 'shy';
  }

  function taskCard(task) {
    const done = Math.min(progressOf(task), task.need);
    const ready = done >= task.need;
    const pct = Math.round((done / task.need) * 100);
    return `
      <li class="pet-task ${ready ? 'is-ready' : ''}">
        <div class="pet-task__head">
          <span class="pet-task__name">${esc(t('pet.task.' + task.key))}</span>
          <span class="pet-task__reward ${task.kind}">
            ${icon(task.kind === 'can' ? 'star' : 'leaf', 12)}
            ${esc(t('pet.food.' + task.kind))}
          </span>
        </div>
        <div class="pet-task__bar"><i style="width:${pct}%"></i></div>
        <div class="pet-task__foot">
          <span class="pet-task__meta">${esc(
            t('pet.task.progress', { done, need: task.need, min: task.minutes }),
          )}</span>
          <span class="pet-task__actions">
            ${
              ready
                ? `<button class="btn btn--primary btn--sm" data-claim="${esc(task.key)}">${esc(t('pet.claim'))}</button>`
                : `<span class="pet-task__pending">${esc(t('pet.task.pending'))}</span>`
            }
            <button class="pet-task__go" data-go="${esc(task.key)}" type="button"
              aria-label="${esc(t(GOALS[task.metric] ? GOALS[task.metric].label : 'pet.task.go'))}">
              ${esc(t(GOALS[task.metric] ? GOALS[task.metric].label : 'pet.task.go'))}
              ${icon('arrowRight', 12)}
            </button>
          </span>
        </div>
      </li>`;
  }

  function tasksHtml() {
    const p = pet();
    const tasks = p.tasks || [];
    if (!tasks.length) {
      return `<p class="pet-hint">${esc(t('pet.tasksEmpty'))}</p>`;
    }
    return `<ul class="pet-tasks">${tasks.map(taskCard).join('')}</ul>`;
  }

  function meterHtml() {
    const p = pet();
    const aff = p.affection || 0;
    return `
      <div class="pet-meter" role="img" aria-label="${esc(t('pet.affectionLabel', { n: aff }))}">
        <div class="pet-meter__fill" style="width:${(aff / MAX) * 100}%"></div>
      </div>
      <div class="pet-meter__row">
        <span class="pet-meter__num">${aff}<em>/ ${MAX}</em></span>
        <span class="pet-meter__level">${esc(t('pet.level.' + levelOf(aff)))}</span>
      </div>`;
  }

  function feedButtons() {
    const p = pet();
    const kibble = p.food.kibble || 0;
    const can = p.food.can || 0;
    return `
      <div class="pet-feed">
        <button class="pet-feed__btn" data-feed="kibble" ${kibble ? '' : 'disabled'}>
          ${icon('leaf', 15)}
          <span>${esc(t('pet.feed.kibble'))}</span>
          <em>+${AFFECTION.kibble}</em>
          <b>×${kibble}</b>
        </button>
        <button class="pet-feed__btn is-can" data-feed="can" ${can ? '' : 'disabled'}>
          ${icon('star', 15)}
          <span>${esc(t('pet.feed.can'))}</span>
          <em>+${AFFECTION.can}</em>
          <b>×${can}</b>
        </button>
      </div>`;
  }

  function paint() {
    if (!view.root) return;
    const p = pet();
    const hud = view.root.querySelector('#pet-hud');
    if (hud) hud.innerHTML = `${meterHtml()}${feedButtons()}`;
    const list = view.root.querySelector('#pet-tasks');
    if (list) list.innerHTML = tasksHtml();
    const mood = view.root.querySelector('#pet-mood');
    if (mood)
      mood.textContent = t('pet.mood.' + (view.mode === 'eat' ? 'eating' : levelOf(p.affection)));
    const bag = view.root.querySelector('#pet-bag');
    if (bag) bag.innerHTML = bagHtml();
    const bagCount = view.root.querySelector('#pet-bag-count');
    if (bagCount) {
      bagCount.textContent = t('pet.bagCount', {
        n: (p.food.kibble || 0) + (p.food.can || 0),
      });
    }
    const count = view.root.querySelector('#pet-countdown');
    if (count) {
      const left = Math.max(0, REFRESH_MS - (Date.now() - (p.refreshedAt || Date.now())));
      count.textContent = t('pet.refreshIn', { n: Math.ceil(left / 60000) });
    }
  }

  function stageHtml() {
    return `
      <div class="pet-stage">
        <video class="pet-stage__video" id="pet-video" muted playsinline autoplay loop
          poster="${ASSET('idle-sit.png')}" src="${ASSET('idle-sit.webm')}"></video>
        <img class="pet-stage__fallback" id="pet-fallback" src="${ASSET('idle-sit.png')}" alt="" hidden />
        <span class="pet-stage__mood" id="pet-mood">${esc(t('pet.mood.shy'))}</span>
      </div>`;
  }

  /**
   * Four slots, two of them real. The empty ones are drawn on purpose: the
   * backpack is meant to look like a container that can grow, not like a table
   * with two rows that happened to be filled.
   */
  function bagHtml() {
    const p = pet();
    const items = [
      { kind: 'kibble', count: p.food.kibble || 0 },
      { kind: 'can', count: p.food.can || 0 },
    ];
    const slots = items.map(
      (item) => `
        <div class="pet-slot ${item.count ? 'has-item' : 'is-empty'}" data-slot="${item.kind}">
          <span class="pet-slot__ic">${icon(item.kind === 'can' ? 'star' : 'leaf', 18)}</span>
          <span class="pet-slot__name">${esc(t('pet.food.' + item.kind))}</span>
          <span class="pet-slot__effect">${esc(t('pet.bagEffect', { n: AFFECTION[item.kind] }))}</span>
          <span class="pet-slot__count">×${item.count}</span>
        </div>`,
    );
    for (let i = items.length; i < BAG_SLOTS; i += 1) {
      slots.push(`
        <div class="pet-slot is-blank" aria-hidden="true">
          <span class="pet-slot__ic">${icon('plus', 16)}</span>
          <span class="pet-slot__name">${esc(t('pet.bagEmpty'))}</span>
        </div>`);
    }
    return slots.join('');
  }

  function render(el) {
    const p = pet();
    const aff = p.affection || 0;
    el.innerHTML = `
      <section class="pet">
        <div class="page-head">
          <div>
            <div class="eyebrow">${esc(t('pet.eyebrow'))}</div>
            <h1>${esc(t('pet.title'))}</h1>
            <div class="sub">${esc(t('pet.subtitle'))}</div>
          </div>
          <span class="chip">${icon('heart', 13)} ${esc(t('pet.affectionLabel', { n: aff }))}</span>
        </div>

        <div class="pet-grid">
          <div class="card pet-card">
            ${stageHtml()}
            <div id="pet-hud">${meterHtml()}${feedButtons()}</div>
          </div>

          <div class="pet-side">
            <div class="card">
              <div class="card__head">
                <span class="card__title">${esc(t('pet.tasksTitle'))}</span>
                <span class="card__hint" id="pet-countdown">${esc(t('pet.refreshIn', { n: 10 }))}</span>
              </div>
              <div id="pet-tasks">${tasksHtml()}</div>
              <p class="pet-hint">${esc(t('pet.tasksHint'))}</p>
            </div>

            <div class="card" id="pet-bag-card">
              <div class="card__head">
                <span class="card__title">${esc(t('pet.bagTitle'))}</span>
                <span class="card__hint" id="pet-bag-count">${esc(
                  t('pet.bagCount', { n: (p.food.kibble || 0) + (p.food.can || 0) }),
                )}</span>
              </div>
              <div class="pet-bag" id="pet-bag">${bagHtml()}</div>
              <p class="pet-hint">${esc(
                t('pet.bagHint', { n: DECAY_STEP, h: DECAY_EVERY_MS / 3600000 }),
              )}</p>
            </div>
          </div>
        </div>
      </section>`;

    view.root = el;
    bind(el);
  }

  function bind(el) {
    const video = el.querySelector('#pet-video');
    const fallback = el.querySelector('#pet-fallback');
    view.video = video;
    view.clip = 'idle-sit';
    if (video && fallback) {
      video.addEventListener('error', () => {
        video.hidden = true;
        fallback.hidden = false;
      });
      const played = video.play();
      if (played && typeof played.catch === 'function') played.catch(() => {});
    }

    el.addEventListener('click', (e) => {
      const feedBtn = e.target.closest('[data-feed]');
      if (feedBtn) {
        if (feedBtn.disabled) return;
        if (feed(feedBtn.dataset.feed)) {
          paint();
          window.UI.toast(t('pet.fed'));
        }
        return;
      }
      const go = e.target.closest('[data-go]');
      if (go) {
        const task = (pet().tasks || []).find((item) => item.key === go.dataset.go);
        const goal = task && GOALS[task.metric];
        if (goal && view.ctx) view.ctx.go(goal.route, goal.params || {});
        return;
      }
      const claim = e.target.closest('[data-claim]');
      if (claim) {
        const key = claim.dataset.claim;
        const task = (pet().tasks || []).find((item) => item.key === key);
        if (!task) return;
        if (progressOf(task) < task.need) {
          paint();
          return;
        }
        addFood(task.kind);
        pet().tasks = pet().tasks.filter((item) => item.key !== key);
        window.Store.save();
        paint();
        window.UI.toast(t('pet.claimed', { food: t('pet.food.' + task.kind) }));
      }
    });

    // The countdown is the only thing that has to tick; the tasks themselves
    // refresh on the next visit or when the page is re-rendered.
    later(() => {
      if (Date.now() - (pet().refreshedAt || 0) > REFRESH_MS) {
        refreshTasks(true);
        paint();
      }
    }, REFRESH_MS + 500);

    workIdle();
  }

  function unmount() {
    clearTimers();
    if (view.video) {
      view.video.pause();
      view.video.removeAttribute('src');
      view.video.load();
    }
    view.video = null;
    view.root = null;
    view.clip = '';
    view.mode = 'idle';
  }

  window.Luma.define({
    id: 'pet',
    group: 'system',
    surface: 'nav',
    icon: 'heart',
    order: 5,
    status: 'live',
    phase: 3,
    capabilities: [],
    mount(el, ctx) {
      view.ctx = ctx;
      applyDecay();
      refreshTasks(false);
      render(el);
    },
    unmount,
  });
})();
