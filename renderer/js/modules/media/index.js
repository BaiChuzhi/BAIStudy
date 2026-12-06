'use strict';

(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;
  const M = window.Programs.media;
  const GROUP = M.groupSize;
  const SPEEDS = [0.8, 1, 1.2];
  const GAPS = [0, 1000, 2000, 3000];
  const st = {
    phase: 'setup',
    deckId: '',
    group: 0,
    cards: [],
    ids: [],
    heard: new Set(),
    index: 0,
    replay: false,
    completed: false,
    mode: 'podcast',
    speed: 1,
    gap: 0,
    voiceFailed: false,
    playing: false,
    face: 'front',
    cycle: 0,
    timer: null,
    deadline: null,
    remaining: null,
    utterance: null,
    activeSince: null,
    listenedMs: 0,
    lastMinutes: 0,
  };

  const decks = () => window.Store.data.decks || [];
  const deckById = (id) => decks().find((d) => d.id === id);
  const groupCount = (deck) => Math.ceil((deck.cards || []).length / GROUP);
  const hasSpeech = () =>
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance === 'function';
  const silent = () => st.mode === 'slides' || !hasSpeech() || st.voiceFailed;
  const heardLabel = (n, total) => t('media.heard', { n, total });

  function resumeIndex(g) {
    const cursor = g.cards.findIndex((c) => c.id === g.cursor);
    if (cursor >= 0 && (g.done || !g.heard.has(g.cursor))) return cursor;
    return Math.max(
      0,
      g.cards.findIndex((c) => !g.heard.has(c.id)),
    );
  }

  function historyLabel(g) {
    if (g.firstAt === null) return '';
    const date = new Date(g.firstAt).toLocaleDateString(window.I18N.locales());
    return t(g.heard.size ? 'media.firstFinish' : 'media.historyOnly', { date });
  }

  const statusKey = (done, n) =>
    done ? 'media.statusDone' : n ? 'media.statusPartial' : 'media.statusNew';

  function deckRow(deck, active) {
    return `<button class="media-deck ${active ? 'is-active' : ''}" data-deck="${esc(deck.id)}" aria-pressed="${active}">
      <span class="media-deck__name">${esc(window.Store.deckTitle(deck))}</span>
      <span class="media-deck__meta">${t('media.cardsInDeck', { n: (deck.cards || []).length })}</span>
    </button>`;
  }

  function groupChip(g, p, firstStart) {
    const n = g.heard.size;
    const count = g.cards.length;
    const status = t(statusKey(g.done, n));
    const history = historyLabel(g);
    const label = [
      t('media.groupOf', { n: g.index + 1, total: p.total }),
      status,
      heardLabel(n, count),
      history,
    ]
      .filter(Boolean)
      .join(' · ');
    return `<button class="media-group ${g.done ? 'is-done' : n ? 'is-partial' : 'is-new'} ${g.index === p.next ? 'is-next' : ''}"
        data-group="${g.index}" ${firstStart ? 'id="media-start"' : ''} ${count ? '' : 'disabled'} title="${esc(label)}" aria-label="${esc(label)}">
      <span class="media-group__n">${g.index + 1}</span>
      <span class="media-group__status">${status}${n || history ? ` · ${n}/${count}` : ''}</span>
      ${history ? `<small class="media-group__status">${esc(history)}</small>` : ''}
    </button>`;
  }

  function showChoices(el, hasLast) {
    const deck = deckById(st.deckId);
    const p = deck && M.deckTotals(deck.id);
    const first = p && (p.next >= 0 ? p.next : p.groups.find((g) => g.cards.length)?.index);
    const choices = el.querySelector('#media-choices');
    choices.innerHTML = `<aside class="media-decks">
        <h2 class="media-side__title">${t('media.pickDeck')}</h2>
        ${decks()
          .map((d) => deckRow(d, d.id === st.deckId))
          .join('')}
      </aside>
      <div class="media-choices__groups">
        ${
          deck
            ? `<div class="media-focus__title"><h2>${esc(window.Store.deckTitle(deck))}</h2>
          <p>${t('media.deckCards', { done: p.cards, all: p.totalCards })} · ${t('media.deckSummary', p)}</p></div>`
            : ''
        }
        ${
          p?.totalCards
            ? `<div class="media-progress"><span style="width:${p.pct}%"></span></div>
          <div class="media-map__head"><span class="media-map__title">${t('media.groupMap')}</span>
            <span class="media-map__meta">${t('media.groupSize', { n: GROUP })}</span></div>
          <div class="media-groups">${p.groups.map((g) => groupChip(g, p, !hasLast && g.index === first)).join('')}</div>
          <p class="media-hint">${t('media.groupNote')}</p>`
            : `<div class="media-focus__empty"><p>${t(deck ? 'media.empty' : 'media.emptyDeck')}</p>
            <button class="btn btn--soft" id="media-import">${t('media.addCards')}</button></div>`
        }
      </div>`;
    choices.querySelectorAll('[data-deck]').forEach((b) => {
      b.onclick = () => {
        st.deckId = b.dataset.deck;
        showChoices(el, hasLast);
      };
    });
    choices.querySelectorAll('[data-group]').forEach((b) => {
      b.onclick = () => startGroup(el, deck, Number(b.dataset.group));
    });
    const imp = choices.querySelector('#media-import');
    if (imp) imp.onclick = () => window.App.go('import');
  }

  function optionsView() {
    return `<div class="media-options">
      <div class="media-option"><span id="media-mode-label">${t('media.mode')}</span>
        <div class="seg" id="media-mode" role="group" aria-labelledby="media-mode-label">
          <button class="seg__btn" data-mode="podcast">${icon('mic', 13)} ${t('media.podcast')}</button>
          <button class="seg__btn" data-mode="slides">${icon('image', 13)} ${t('media.slides')}</button>
        </div></div>
      <div class="media-option"><span id="media-gap-label">${t('media.recallGap')}</span>
        <div class="chips chips--tight" id="media-gap" role="group" aria-labelledby="media-gap-label">
          ${GAPS.map((ms) => `<button class="chip" data-gap="${ms}">${ms ? t('media.seconds', { n: ms / 1000 }) : t('media.noGap')}</button>`).join('')}
        </div></div>
      <div class="media-option"><span id="media-speed-label">${t('media.speed')}</span>
        <div class="chips chips--tight" id="media-speed" role="group" aria-labelledby="media-speed-label">
          ${SPEEDS.map((s) => `<button class="chip" data-speed="${s}">${s}×</button>`).join('')}
        </div></div>
      <p class="media-hint" id="media-output-hint" role="status"></p>
    </div>`;
  }

  function paintOptions(el) {
    const mute = silent();
    el.querySelectorAll('[data-mode], [data-speed], [data-gap]').forEach((b) => {
      const { mode, speed, gap } = b.dataset;
      const active = mode
        ? mode === (mute ? 'slides' : 'podcast')
        : speed
          ? Number(speed) === st.speed
          : Number(gap) === st.gap;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
      b.disabled = mode === 'podcast' ? !hasSpeech() : Boolean(speed && mute);
    });
    el.querySelector('#media-output-hint').textContent = t(
      st.mode === 'podcast' && mute
        ? 'media.unsupported'
        : mute
          ? 'media.hintSlides'
          : 'media.hintPodcast',
    );
  }

  function bindOptions(el) {
    paintOptions(el);
    el.querySelectorAll('[data-mode], [data-speed], [data-gap]').forEach((b) => {
      b.onclick = () => {
        const { mode, speed, gap } = b.dataset;
        if (mode) {
          st.mode = mode;
          st.voiceFailed = false;
          window.Prefs.setMod('media', 'mode', mode);
        } else if (speed) {
          st.speed = Number(speed);
          window.Prefs.setMod('media', 'speed', st.speed);
        } else {
          st.gap = Number(gap);
          window.Prefs.setMod('media', 'recallMs', st.gap);
        }
        paintOptions(el);
        if (st.phase === 'play') step(el);
      };
    });
  }

  function setupView(el, openPicker = false) {
    const { lastDeck, lastGroup } = M.state;
    const deck = deckById(lastDeck);
    const g =
      deck && Number.isInteger(lastGroup) && lastGroup >= 0 && lastGroup < groupCount(deck)
        ? M.group(deck.id, lastGroup)
        : null;
    const hasLast = Boolean(g?.cards.length);
    const pos = hasLast ? resumeIndex(g) : 0;
    const firstMiss = hasLast && !g.done ? g.cards.findIndex((c) => !g.heard.has(c.id)) : -1;
    const open = openPicker || !hasLast;
    el.innerHTML = `<section class="media">
      <header class="media-hero"><div class="media-hero__text">
        <div class="eyebrow">${t('media.eyebrow')}</div><h1>${t('media.title')}</h1>
        <p class="media-hero__sub">${t('media.subtitle')}</p></div>
        <div class="media-hero__stat"><b>${M.today()}</b><span>${t('media.minutesToday')}</span></div>
      </header>
      <div class="media-focus">
        ${
          hasLast
            ? `<div class="media-resume"><div class="media-focus__title">
            <div class="eyebrow">${t('media.lastSession')}</div>
            <h2>${esc(window.Store.deckTitle(deck))} · ${t('media.groupOf', { n: lastGroup + 1, total: groupCount(deck) })}</h2>
            <p>${t(statusKey(g.done, g.heard.size))} · ${heardLabel(g.heard.size, g.cards.length)}</p>
            ${g.firstAt === null ? '' : `<p>${esc(historyLabel(g))}</p>`}
            <p id="media-resume-word">${t('media.position', { n: pos + 1 })} · ${esc(g.cards[pos].front)}</p></div>
            <button class="btn btn--primary media-cta__go" id="media-start">${icon('play', 16)} ${t(g.done ? 'media.replayGroup' : 'media.resumeLast', { n: lastGroup + 1 })}</button>
            ${firstMiss >= 0 && firstMiss !== pos ? `<button class="btn btn--ghost" id="media-first-unheard">${t('media.firstUnheard', { n: firstMiss + 1 })}</button>` : ''}
          </div>`
            : ''
        }
        <details class="media-map" id="media-picker" ${open ? 'open' : ''}>
          <summary id="media-change-group">${icon('chevronRight', 15)} ${t(hasLast ? 'media.changeGroup' : 'media.pickGroup')}</summary>
          <div class="media-body" id="media-choices"></div>
        </details>
        ${optionsView()}
      </div></section>`;
    if (hasLast) {
      el.querySelector('#media-start').onclick = () => startGroup(el, deck, lastGroup);
      const miss = el.querySelector('#media-first-unheard');
      if (miss) miss.onclick = () => startGroup(el, deck, lastGroup, g.cards[firstMiss].id);
    }
    const picker = el.querySelector('#media-picker');
    const fill = () => {
      if (!el.querySelector('#media-choices')?.hasChildNodes()) showChoices(el, hasLast);
    };
    if (open) fill();
    picker.ontoggle = () => {
      if (picker.open && el.querySelector('#media-picker') === picker) fill();
    };
    bindOptions(el);
  }

  function checkpoint(heardId) {
    const args = [st.deckId, st.group, st.ids, st.ids[st.index]];
    if (heardId !== undefined) args.push(heardId);
    M.checkpoint(...args);
  }

  function startGroup(el, deck, index, fromId) {
    const g = M.group(deck.id, index);
    if (!g.cards.length) return;
    Object.assign(st, {
      phase: 'play',
      deckId: deck.id,
      group: index,
      cards: g.cards,
      ids: g.cards.map((c) => c.id),
      index: fromId
        ? Math.max(
            0,
            g.cards.findIndex((c) => c.id === fromId),
          )
        : resumeIndex(g),
      heard: g.done ? new Set() : g.heard,
      replay: g.done,
      completed: false,
      playing: true,
      activeSince: Date.now(),
      listenedMs: 0,
      lastMinutes: 0,
    });
    checkpoint();
    playView(el, deck);
    step(el);
  }

  function playView(el, deck) {
    el.innerHTML = `<section class="media media--play">
      <header class="media-hero media-hero--play"><div class="media-hero__text">
        <div class="eyebrow">${t('media.eyebrow')}</div>
        <h1>${t('media.groupOf', { n: st.group + 1, total: groupCount(deck) })}</h1>
        <p class="media-hero__sub">${esc(window.Store.deckTitle(deck))} · <span id="media-count"></span></p></div>
        <button class="btn btn--soft" id="media-finish">${t('media.finish')}</button></header>
      <div class="media-stage"><div class="media-card">
          <div class="media-card__tag" id="media-face"></div>
          <div class="media-card__front" id="media-front"></div><div class="media-card__back is-hidden" id="media-back"></div>
        </div><div class="card media-transcript"><div class="card__head">
          <span class="card__title">${t('media.transcript')}</span><span class="card__hint" id="media-heard"></span></div>
          <div class="media-lines">${st.cards
            .map(
              (c, i) => `<button class="media-line" data-i="${i}" data-card-id="${esc(c.id)}">
            <span class="media-line__n">${i + 1}${icon('check', 10)}</span>
            <span class="media-line__front">${esc(c.front)}</span><span class="media-line__back">${esc(c.back)}</span></button>`,
            )
            .join('')}</div>
        </div></div>
      <div class="media-bar"><div class="media-bar__fill" id="media-bar"></div></div>
      <div class="media-controls">
        <button class="icon-btn" id="media-prev" title="${t('media.prev')}" aria-label="${t('media.prev')}">${icon('chevronLeft', 18)}</button>
        <button class="btn btn--soft" id="media-repeat">${icon('refresh', 15)} ${t('media.repeat')}</button>
        <button class="btn btn--primary media-toggle" id="media-toggle"></button>
        <button class="btn btn--soft" id="media-next">${t('media.next')} ${icon('chevronRight', 15)}</button>
      </div>
      <p class="media-keys">${t('media.keysPodcast')}</p>${optionsView()}</section>`;
    el.querySelector('#media-finish').onclick = () => finish(el);
    el.querySelector('#media-prev').onclick = () => move(el, Math.max(0, st.index - 1));
    el.querySelector('#media-next').onclick = () => {
      if (st.index + 1 < st.cards.length) move(el, st.index + 1);
      else finish(el, false, firstUnheard());
    };
    el.querySelector('#media-repeat').onclick = () => {
      if (!st.playing) startClock();
      step(el);
    };
    el.querySelector('#media-toggle').onclick = () => {
      if (st.playing) {
        stopClock();
        st.remaining = st.deadline === null ? null : Math.max(0, st.deadline - Date.now());
        cancelCycle();
        paintPlay(el);
      } else {
        startClock();
        step(el, st.face, st.remaining);
      }
    };
    el.querySelectorAll('.media-line').forEach((b) => {
      b.onclick = () => move(el, Number(b.dataset.i));
    });
    bindOptions(el);
  }

  function paintPlay(el) {
    const card = st.cards[st.index];
    const back = st.face === 'back';
    el.querySelector('.media-card').classList.toggle('is-slides', silent());
    el.querySelector('#media-face').textContent =
      `${t(silent() ? 'media.slides' : 'media.podcast')} · ${t(!st.playing ? 'media.paused' : st.face === 'recall' ? 'media.recall' : back ? 'media.meaning' : 'media.word')}`;
    el.querySelector('#media-front').textContent = card.front;
    const answer = el.querySelector('#media-back');
    answer.textContent = card.back;
    answer.classList.toggle('is-hidden', !back);
    el.querySelector('#media-count').textContent = `${st.index + 1} / ${st.cards.length}`;
    el.querySelector('#media-heard').textContent = t(
      st.replay ? 'media.heardReplay' : 'media.heard',
      { n: st.heard.size, total: st.cards.length },
    );
    el.querySelector('#media-bar').style.width = `${(100 * st.heard.size) / st.cards.length}%`;
    el.querySelectorAll('.media-line').forEach((b, i) => {
      const now = i === st.index;
      const heard = st.heard.has(st.ids[i]);
      b.classList.toggle('is-now', now);
      b.classList.toggle('is-done', heard);
      b.classList.toggle('is-revealed', now && back);
      b.querySelector('.media-line__n').classList.toggle('is-done', heard);
      b.setAttribute('aria-current', String(now));
    });
    el.querySelector('#media-toggle').innerHTML = st.playing
      ? `${icon('pause', 15)} ${t('media.pause')}`
      : `${icon('play', 15)} ${t('media.resume')}`;
  }

  function clearTimer() {
    if (st.timer !== null) clearTimeout(st.timer);
    st.timer = null;
    st.deadline = null;
  }

  function cancelCycle() {
    // cancel() 可能同步触发旧语音的 end/error，必须先让该轮失效。
    st.cycle++;
    clearTimer();
    if (st.utterance) {
      st.utterance = null;
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* 引擎已退出。 */
      }
    }
  }

  const live = (cycle) => st.cycle === cycle && st.phase === 'play' && st.playing;

  function later(cycle, ms, action) {
    clearTimer();
    const timer = setTimeout(() => {
      if (!live(cycle) || st.timer !== timer) return;
      st.timer = null;
      st.deadline = null;
      action();
    }, ms);
    st.timer = timer;
  }

  function speak(el, cycle, text, ended) {
    const fallback = () => {
      if (!live(cycle)) return;
      st.voiceFailed = true;
      paintOptions(el);
      step(el); // 从本词正面开始完整的字幕周期，不把语音错误算作播完。
    };
    try {
      const u = new window.SpeechSynthesisUtterance(text);
      st.utterance = u;
      u.lang = /[\u3400-\u9fff]/.test(text) ? 'zh-CN' : 'en-US';
      u.rate = st.speed;
      const current = () => live(cycle) && st.utterance === u;
      u.onstart = () => {
        if (current())
          later(cycle, Math.max(12000, (String(text).length * 500) / st.speed + 4000), fallback);
      };
      u.onend = () => {
        if (!current()) return;
        st.utterance = null;
        clearTimer();
        ended();
      };
      u.onerror = () => {
        if (current()) fallback();
      };
      // 有的系统暴露了 API 却没有语音，连 error 都不会送达。
      later(cycle, 5000, fallback);
      window.speechSynthesis.speak(u);
    } catch {
      fallback();
    }
  }

  function step(el, face = 'front', remaining = null) {
    cancelCycle();
    const cycle = st.cycle;
    const card = st.cards[st.index];
    const mute = silent();
    const slideMs = Number(window.Prefs.mod('media', 'slideMs')) || 2400;
    st.remaining = null;

    function playFace(side, rest = null) {
      st.face = side;
      paintPlay(el);
      if (!st.playing) return;
      const ended = () => {
        if (side === 'back') completeWord(el, card.id);
        else playFace(side === 'front' && st.gap ? 'recall' : 'back');
      };
      if (!mute && side !== 'recall') {
        speak(el, cycle, card[side], ended);
      } else {
        const ms = rest ?? (side === 'recall' ? st.gap : slideMs * (side === 'front' ? 0.6 : 0.9));
        later(cycle, ms, ended);
        st.deadline = Date.now() + ms;
      }
    }
    playFace(face, remaining);
  }

  const firstUnheard = () =>
    Math.max(
      0,
      st.ids.findIndex((id) => !st.heard.has(id)),
    );

  function move(el, index, heardId) {
    st.index = index;
    checkpoint(heardId);
    step(el);
  }

  // 只有反面朗读结束或反面字幕停留结束能进入这里；手动跳转只写游标。
  function completeWord(el, id) {
    const newId = st.heard.has(id) ? undefined : id;
    st.heard.add(id);
    const next = st.ids.findIndex((x, i) => i > st.index && !st.heard.has(x));
    if (next >= 0) move(el, next, newId);
    else finish(el, st.heard.size === st.ids.length, firstUnheard(), newId);
  }

  function startClock() {
    st.playing = true;
    st.activeSince = Date.now();
  }

  function stopClock() {
    if (st.activeSince !== null) st.listenedMs += Math.max(0, Date.now() - st.activeSince);
    st.activeSince = null;
    st.playing = false;
  }

  function saveSession(cursor = st.index, heardId) {
    stopClock();
    cancelCycle();
    st.index = cursor;
    checkpoint(heardId);
    st.lastMinutes = st.listenedMs >= 20000 ? Math.max(1, Math.round(st.listenedMs / 60000)) : 0;
    if (st.lastMinutes) M.addListened(st.lastMinutes);
    st.listenedMs = 0;
  }

  function finish(el, completed = false, cursor = st.index, heardId) {
    saveSession(cursor, heardId);
    st.phase = 'done';
    st.completed = completed;
    doneView(el);
  }

  function doneView(el) {
    const deck = deckById(st.deckId);
    const p = M.deckTotals(deck.id);
    el.innerHTML = `<section class="media media--done"><div class="media-done__card">
      <div class="media-done__seal">${icon(st.completed ? 'check' : 'pause', 26)}</div>
      <h1>${t(st.completed ? 'media.groupDone' : 'media.groupSaved', { n: st.group + 1 })}</h1>
      <p class="media-done__sub">${t(st.replay ? 'media.heardReplay' : 'media.heard', { n: st.heard.size, total: st.ids.length })}
        ${st.lastMinutes ? ` · ${t('media.sessionMinutes', { m: st.lastMinutes })}` : ''}</p>
      <div class="media-done__deck"><div class="media-done__deck-head"><span>${esc(window.Store.deckTitle(deck))}</span>
        <b>${t('media.deckSummary', p)}</b></div><div class="media-progress"><span style="width:${p.pct}%"></span></div></div>
      <div class="media-done__actions">
        ${
          !st.completed
            ? `<button class="btn btn--primary" id="media-continue">${icon('play', 15)} ${t('media.continueGroup', { n: st.group + 1 })}</button>`
            : p.next >= 0
              ? `<button class="btn btn--primary" id="media-next-group">${icon('play', 15)} ${t('media.nextGroup')} · ${p.next + 1}</button>`
              : `<span class="media-done__all">${t('media.allGroupsDone')}</span>`
        }
        <button class="btn btn--soft" id="media-map">${t('media.backToMap')}</button>
        <button class="btn btn--ghost" id="media-study">${t('media.goStudy')}</button></div>
      <p class="media-done__hint">${t('media.doneHint')}</p></div></section>`;
    const resume = el.querySelector('#media-continue');
    if (resume) resume.onclick = () => startGroup(el, deck, st.group);
    const next = el.querySelector('#media-next-group');
    if (next) next.onclick = () => startGroup(el, deck, p.next);
    el.querySelector('#media-map').onclick = () => {
      st.phase = 'setup';
      setupView(el, true);
    };
    el.querySelector('#media-study').onclick = () => window.App.go('study');
  }

  function keyHandler(e) {
    if (
      st.phase !== 'play' ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest?.('input, textarea, select, [contenteditable="true"]')
    )
      return;
    const id =
      e.code === 'Space'
        ? 'media-toggle'
        : e.key === 'ArrowRight'
          ? 'media-next'
          : e.key === 'ArrowLeft'
            ? 'media-prev'
            : null;
    if (!id || (e.code === 'Space' && e.target.closest?.('button'))) return;
    e.preventDefault();
    if (!e.repeat) document.getElementById(id)?.click();
  }

  window.Luma.define({
    id: 'media',
    group: 'learn',
    surface: 'hidden',
    icon: 'music',
    order: 90,
    status: 'live',
    phase: 2,
    capabilities: ['media'],
    mount(el) {
      // 同路由重绘可能不经过 unmount，也要保存并作废旧的播放回调。
      if (st.phase === 'play') saveSession();
      st.phase = 'setup';
      const last = M.state.lastDeck;
      st.deckId = deckById(last) ? last : decks()[0]?.id || '';
      st.mode = window.Prefs.mod('media', 'mode') === 'slides' ? 'slides' : 'podcast';
      st.voiceFailed = false;
      const speed = Number(window.Prefs.mod('media', 'speed'));
      const gap = Number(window.Prefs.mod('media', 'recallMs'));
      st.speed = SPEEDS.includes(speed) ? speed : 1;
      st.gap = GAPS.includes(gap) ? gap : 0;
      setupView(el);
      document.addEventListener('keydown', keyHandler);
    },
    unmount() {
      if (st.phase === 'play') saveSession();
      st.phase = 'setup';
      document.removeEventListener('keydown', keyHandler);
    },

    /**
     * Redraw the page in the new language without touching the session.
     *
     * Re-mounting used to throw the learner back to the deck map and save the
     * session a second time. Here the phase, the current word, the heard set
     * and the paused state stay as they are: only the text is rebuilt, and a
     * running utterance keeps running because the cycle it belongs to is left
     * alone. No checkpoint is written, so nothing is counted twice.
     */
    relabel(el) {
      if (st.phase === 'play') {
        const deck = deckById(st.deckId);
        if (!deck) return;
        playView(el, deck);
        paintPlay(el);
        return;
      }
      if (st.phase === 'done') {
        doneView(el);
        return;
      }
      const picker = el.querySelector('#media-picker');
      setupView(el, Boolean(picker && picker.open));
    },
  });
})();
