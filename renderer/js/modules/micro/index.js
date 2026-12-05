'use strict';

/**
 * micro — 微学习。
 *
 * 普通会话按时长抽词（3/5/10 分钟对应 5/8/15 个）；首页传入的卡片 ID 则原序开练。
 *
 * 流程对应“记住 → 认出 → 写出”：
 *   learn  逐词看单词、音标与释义，先记一遍
 *   choose 给中文释义，从可区分的词形里选；没有干扰项的卡只练拼写
 *   spell  给中文释义，把单词拼出来
 *   done   本轮学到的词、两步对错与用时
 *
 * 抽中的词在完成一轮后写入 Programs.micro.seen，下一次不会再被抽到；
 * 只有当所选卡组里剩下的新词不够时才从最久没出现的词开始循环。
 *
 * 卡片进度仍走共享的 SRS：拼写正确记 good，否则记 again —— 本模块自己
 * 不做任何调度数学。
 */
(function () {
  const t = (key, vars) => window.t(key, vars);
  const icon = (name, size) => window.UI.icon(name, size);
  const esc = window.Luma.esc;

  /** 时长决定词量。固定标签页比倒计时更适合“学完一组词”的节奏。 */
  const LENGTHS = [3, 5, 10];

  const st = {
    phase: 'setup', // setup | seen | learn | choose | spell | done
    minutes: 5,
    deckId: 'all',
    words: [],
    options: [],
    choiceIndices: [],
    index: 0,
    picks: [],
    spells: [],
    draft: '',
    composing: false,
    startedAt: 0,
    recycled: 0,
    timer: null,
    seenQuery: '',
    seenDeck: 'all',
  };

  let root = null;
  let listeners = null;
  /** Learned rows resolved once per visit — the search filters this copy. */
  let learnedCache = null;

  let routeParams = null;
  let planMinutes = null;
  let manualDeck = 'all';

  // 与原有 3/5/10 分钟的 5/8/15 词保持一致，也支持计划生成的中间时长。
  const sizeFor = (min) => Math.ceil(min * 1.5);
  const previewMinutes = () => (LENGTHS.includes(st.minutes) ? st.minutes : 5);
  const wordIndex = (index = st.index) => (st.phase === 'choose' ? st.choiceIndices[index] : index);
  const currentWord = () => st.words[wordIndex()];
  const stageTotal = () => (st.phase === 'choose' ? st.choiceIndices.length : st.words.length);

  /* -------------------------------- helpers ------------------------------- */

  function norm(value) {
    return String(value || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/[.,!?;:'"`’“”。，！？；：]/g, '')
      .replace(/\s+/g, ' ');
  }

  /** 长单词允许一个字母的笔误，短单词必须拼准。 */
  function dist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        );
      }
    }
    return dp[a.length][b.length];
  }

  function letterHint(word) {
    return t('micro.spellHint', {
      letter: word.slice(0, 1).toUpperCase(),
      n: word.length,
    });
  }

  function clock(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return m + ':' + s;
  }

  function poolFor() {
    const pool = [];
    for (const entry of cardIndex().values()) {
      if (entry && (st.deckId === 'all' || entry.deck.id === st.deckId)) pool.push(entry.card);
    }
    return pool;
  }

  /**
   * 抽词：先从未学过的词里随机取，再优先未掌握（interval < 6）的词。
   * 新词不够时按 seen 时间从最旧开始循环，并把循环数量记下来提示用户。
   */
  function pickWords(count, pool) {
    if (!pool.length) return [];
    const seen = window.Programs.micro.seen();
    const take = (list, n) => {
      const shuffled = window.Quiz.shuffle(list);
      const weak = shuffled.filter((c) => window.SRS.isWeak(c));
      const rest = shuffled.filter((c) => !window.SRS.isWeak(c));
      return weak.concat(rest).slice(0, n);
    };

    const chosen = take(
      pool.filter((c) => !seen[c.id]),
      count,
    );
    if (chosen.length < count) {
      const picked = new Set(chosen.map((c) => c.id));
      const rest = pool
        .filter((c) => !picked.has(c.id))
        .sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0));
      const recycled = rest.filter((c) => seen[c.id]);
      st.recycled = recycled.slice(0, count - chosen.length).length;
      chosen.push(...rest.slice(0, count - chosen.length));
    } else {
      st.recycled = 0;
    }
    return chosen;
  }

  const { formKey } = window.Quiz;

  function optionsFor(word, pool, answerForms) {
    const choices = [word];
    const forms = new Set(answerForms);
    const addFrom = (cards) => {
      for (const card of window.Quiz.shuffle(cards)) {
        const form = formKey(card.front);
        if (forms.has(form)) continue;
        forms.add(form);
        choices.push(card);
        if (choices.length === 4) break;
      }
    };
    addFrom(st.words);
    if (choices.length < 4) addFrom(pool);
    return choices.length > 1 ? window.Quiz.shuffle(choices) : [];
  }

  const learnedIds = () => window.Programs.micro.seen();

  /* ----------------------------- learned words ---------------------------- */

  /** 跨库只认原始 ID。重号无法定位到具体卡片，不让后一个覆盖前一个。 */
  function cardIndex() {
    const map = new Map();
    for (const deck of window.Store.data.decks || []) {
      for (const card of deck.cards || []) {
        if (typeof card?.id !== 'string' || !card.id.trim()) continue;
        const playable =
          typeof card.front === 'string' &&
          card.front.trim() &&
          typeof card.back === 'string' &&
          card.back.trim();
        map.set(card.id, !map.has(card.id) && playable ? { card, deck } : null);
      }
    }
    return map;
  }

  /**
   * The words a finished burst has already drawn, newest first. A card whose
   * deck was deleted is left out of the list but counted, so the list never
   * claims rows it cannot show.
   */
  function learnedEntries() {
    const seen = learnedIds();
    const index = cardIndex();
    const rows = [];
    let gone = 0;
    for (const id of Object.keys(seen)) {
      const hit = index.get(id);
      if (!hit) {
        gone += 1;
        continue;
      }
      rows.push({ card: hit.card, deck: hit.deck, at: Number(seen[id]) || 0 });
    }
    rows.sort((a, b) => b.at - a.at || a.card.front.localeCompare(b.card.front));
    return { rows, gone };
  }

  /** Decks that own at least one learned word, in library order. */
  function learnedDecks(rows) {
    const counts = new Map();
    rows.forEach((row) => counts.set(row.deck.id, (counts.get(row.deck.id) || 0) + 1));
    return (window.Store.data.decks || [])
      .filter((deck) => counts.get(deck.id))
      .map((deck) => ({ deck, n: counts.get(deck.id) }));
  }

  /** Search matches the word, the meaning and the phonetic alike. */
  function filterLearned(rows) {
    const q = norm(st.seenQuery);
    return rows.filter((row) => {
      if (st.seenDeck !== 'all' && row.deck.id !== st.seenDeck) return false;
      if (!q) return true;
      const card = row.card;
      return (
        norm(card.front).includes(q) ||
        norm(card.back).includes(q) ||
        norm(card.phonetic).includes(q)
      );
    });
  }

  /* -------------------------------- session ------------------------------- */

  function requestedWords(ids, pool) {
    const byId = new Map(pool.map((card) => [card.id, card]));
    const seen = learnedIds();
    return [...new Set(Array.isArray(ids) ? ids : [])]
      .map((id) => byId.get(id))
      .filter((card) => card && !Object.hasOwn(seen, card.id));
  }

  function startSession(newCardIds) {
    const pool = poolFor();
    const words =
      newCardIds === undefined
        ? pickWords(sizeFor(st.minutes), pool)
        : requestedWords(newCardIds, pool);
    if (!words.length) {
      window.UI.toast(t(newCardIds === undefined ? 'micro.empty' : 'micro.noTargets'));
      render();
      return;
    }
    st.words = words;
    // 同一释义可能有多个正确词形，不能借另一张同形卡把它们当作干扰项。
    const formsByPrompt = new Map(words.map((word) => [norm(word.back), new Set()]));
    for (const card of pool) formsByPrompt.get(norm(card.back))?.add(formKey(card.front));
    st.options = words.map((word) => optionsFor(word, pool, formsByPrompt.get(norm(word.back))));
    st.choiceIndices = st.options.flatMap((opts, index) => (opts.length ? [index] : []));
    st.picks = words.map(() => null);
    st.spells = words.map(() => null);
    st.index = 0;
    st.phase = 'learn';
    st.draft = '';
    st.composing = false;
    st.startedAt = Date.now();
    startTimer();
    render();
  }

  function startTimer() {
    stopTimer();
    const paintClock = () => {
      const el = document.getElementById('micro-time');
      if (!el || !st.startedAt) return;
      el.textContent = clock(Date.now() - st.startedAt) + ' / ' + clock(st.minutes * 60000);
    };
    paintClock();
    st.timer = setInterval(paintClock, 500);
  }

  function stopTimer() {
    if (st.timer) clearInterval(st.timer);
    st.timer = null;
  }

  function finish() {
    stopTimer();
    st.phase = 'done';
    const ids = st.words.map((word) => word.id);
    let pickRight = 0;
    let spellRight = 0;
    st.words.forEach((word, index) => {
      const pick = st.picks[index];
      const spell = st.spells[index];
      if (pick && pick.right) pickRight += 1;
      if (spell && spell.right) spellRight += 1;
      window.SRS.grade(word, spell && spell.right ? 'good' : 'again');
      window.Store.recordReview(1);
    });
    window.Programs.micro.record({
      deckId: st.deckId,
      minutes: st.minutes,
      words: ids.length,
      picks: pickRight,
      spells: spellRight,
    });
    // 完成一轮才写入已学记录：中途退出不消耗词池。
    window.Programs.micro.markSeen(ids);
    window.chime && window.chime();
    render();
  }

  /* -------------------------------- views --------------------------------- */

  function setupView() {
    const decks = window.Store.data.decks || [];
    const pool = poolFor();
    const seen = learnedIds();
    const size = sizeFor(st.minutes);
    const lengths =
      planMinutes && !LENGTHS.includes(planMinutes)
        ? [...LENGTHS, planMinutes].sort((a, b) => a - b)
        : LENGTHS;

    root.innerHTML = `
      <section class="mcb">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('micro.eyebrow')}</div>
            <h1>${t('micro.title')}</h1>
            <div class="sub">${t('micro.subtitle')}</div>
          </div>
          <button type="button" class="chip mcb-chip mcb-seenlink" id="micro-seen">
            ${icon('book', 13)} ${t('micro.learnedTotal', { n: Object.keys(seen).length })}
            ${icon('chevronRight', 12)}
          </button>
        </div>

        <div class="mcb-setup">
          <div class="card mcb-panel">
            <div class="mcb-row">
              <span class="mcb-label">${t('micro.length')}</span>
              <div class="chips" id="micro-len">
                ${lengths
                  .map(
                    (min) => `
                  <button type="button" class="chip mcb-chip ${st.minutes === min ? 'is-active' : ''}"
                    data-min="${min}">
                    ${min} ${t('common.min')}
                    <small>${t('micro.words', { n: sizeFor(min) })}</small>
                  </button>`,
                  )
                  .join('')}
              </div>
            </div>
            <div class="mcb-row">
              <span class="mcb-label">${t('micro.deck')}</span>
              <div class="chips" id="micro-deck">
                <button type="button" class="chip ${st.deckId === 'all' ? 'is-active' : ''}" data-deck="all">
                  ${t('micro.allDecks')}
                </button>
                ${decks
                  .map(
                    (deck) => `
                  <button type="button" class="chip ${st.deckId === deck.id ? 'is-active' : ''}"
                    data-deck="${esc(deck.id)}">
                    ${esc(window.Store.deckTitle(deck))}
                  </button>`,
                  )
                  .join('')}
              </div>
            </div>
            <p class="mcb-note" id="micro-pool"></p>
            <button type="button" class="btn btn--primary btn--block" id="micro-go" ${
              pool.length ? '' : 'disabled'
            }>
              ${t('micro.start', { min: st.minutes, n: size })} ${icon('arrowRight', 16)}
            </button>
          </div>

          <aside class="mcb-preview" data-mcb-min="${st.minutes}" aria-hidden="true">
            <img src="../assets/micro/focus-${previewMinutes()}.png" alt="" />
            <div class="mcb-preview__body">
              <span class="mcb-preview__min">${st.minutes} ${t('common.min')}</span>
              <span class="mcb-preview__words">${t('micro.words', { n: size })}</span>
            </div>
          </aside>
        </div>
      </section>`;

    syncSetup();
  }

  /** 只更新与选择相关的文字/图片，避免整页重绘把焦点弄丢。 */
  function syncSetup() {
    if (!root) return;
    const size = sizeFor(st.minutes);
    const pool = poolFor();
    const seen = learnedIds();
    const learned = pool.filter((card) => seen[card.id]).length;
    const remaining = pool.filter((card) => !seen[card.id]).length;
    const hint = root.querySelector('#micro-pool');
    if (hint) {
      hint.textContent = remaining
        ? t('micro.poolHint', { n: pool.length, seen: learned })
        : t('micro.poolDone', { n: learned });
    }
    const go = root.querySelector('#micro-go');
    if (go) {
      go.disabled = !pool.length;
      go.innerHTML = `${t('micro.start', { min: st.minutes, n: size })} ${icon('arrowRight', 16)}`;
    }
    const preview = root.querySelector('.mcb-preview');
    if (preview) {
      preview.dataset.mcbMin = String(st.minutes);
      const img = preview.querySelector('img');
      if (img) img.src = '../assets/micro/focus-' + previewMinutes() + '.png';
      const min = preview.querySelector('.mcb-preview__min');
      const words = preview.querySelector('.mcb-preview__words');
      if (min) min.textContent = st.minutes + ' ' + t('common.min');
      if (words) words.textContent = t('micro.words', { n: size });
    }
  }

  /* ------------------------------ learned view ---------------------------- */

  function learnedRow(row) {
    const card = row.card;
    const when = row.at
      ? window.UI.fmtDate(new Date(row.at), { month: 'short', day: 'numeric' })
      : '';
    const meta = [window.Store.deckTitle(row.deck), when].filter(Boolean).join(' · ');
    return `<li class="mcb-seenrow">
      <span class="mcb-seenrow__w" lang="en">${esc(card.front)}</span>
      <span class="mcb-seenrow__p">${card.phonetic ? '/' + esc(card.phonetic) + '/' : ''}</span>
      <span class="mcb-seenrow__m" lang="zh">${esc(card.back)}</span>
      <span class="mcb-seenrow__meta">${esc(meta)}</span>
    </li>`;
  }

  function seenView() {
    learnedCache = learnedEntries();
    const { rows, gone } = learnedCache;

    // Nothing learned yet: a toolbar of filters would filter nothing.
    if (!rows.length) {
      root.innerHTML = `
        <section class="mcb mcb--seen">
          <div class="page-head">
            <div>
              <div class="eyebrow">${t('micro.eyebrow')}</div>
              <h1 tabindex="-1" id="mcb-seen-title">${t('micro.seenTitle')}</h1>
              <div class="sub">${t('micro.seenSubZero')}</div>
            </div>
            <button type="button" class="btn btn--sm btn--soft" id="mcb-seen-back">
              ${icon('arrowLeft', 15)} ${t('micro.seenBack')}
            </button>
          </div>
          <div class="card mcb-seen mcb-seen--empty">
            <span class="mcb-seen__emptyicon">${icon('book', 28)}</span>
            <p class="mcb-seen__empty">${t('micro.seenEmpty')}</p>
          </div>
        </section>`;
      const emptyTitle = root.querySelector('#mcb-seen-title');
      if (emptyTitle) emptyTitle.focus();
      return;
    }

    const buckets = learnedDecks(rows);
    root.innerHTML = `
      <section class="mcb mcb--seen">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('micro.eyebrow')}</div>
            <h1 tabindex="-1" id="mcb-seen-title">${t('micro.seenTitle')}</h1>
            <div class="sub">${t('micro.seenSub', { n: rows.length })}</div>
          </div>
          <button type="button" class="btn btn--sm btn--soft" id="mcb-seen-back">
            ${icon('arrowLeft', 15)} ${t('micro.seenBack')}
          </button>
        </div>

        <div class="card mcb-seen">
          <div class="mcb-seen__bar">
            <input class="input mcb-seen__q" id="mcb-seen-q" type="search" autocomplete="off"
              value="${esc(st.seenQuery)}" placeholder="${esc(t('micro.seenSearch'))}"
              aria-label="${esc(t('micro.seenSearch'))}" />
            <div class="chips" id="mcb-seen-decks">
              <button type="button" class="chip mcb-chip ${st.seenDeck === 'all' ? 'is-active' : ''}"
                data-seen-deck="all">${t('micro.seenAll')}<small>${rows.length}</small></button>
              ${buckets
                .map(
                  ({ deck, n }) => `
                <button type="button" class="chip mcb-chip ${st.seenDeck === deck.id ? 'is-active' : ''}"
                  data-seen-deck="${esc(deck.id)}">
                  ${esc(window.Store.deckTitle(deck))}<small>${n}</small>
                </button>`,
                )
                .join('')}
            </div>
          </div>
          <p class="mcb-seen__count" id="mcb-seen-count"></p>
          <ul class="mcb-seen__list" id="mcb-seen-list"></ul>
          ${gone ? `<p class="card__hint">${t('micro.seenGone', { n: gone })}</p>` : ''}
        </div>
      </section>`;

    paintLearned();
    const title = root.querySelector('#mcb-seen-title');
    if (title) title.focus();
  }

  /** Redraw only the rows: the search field keeps its focus and caret. */
  function paintLearned() {
    if (!root || !learnedCache) return;
    const { rows } = learnedCache;
    const shown = filterLearned(rows);
    const count = root.querySelector('#mcb-seen-count');
    if (count) {
      count.textContent =
        shown.length === rows.length
          ? t('micro.seenCount', { n: shown.length })
          : t('micro.seenCountOf', { n: shown.length, t: rows.length });
    }
    const list = root.querySelector('#mcb-seen-list');
    if (!list) return;
    if (!shown.length) {
      const hint = t(rows.length ? 'micro.seenNone' : 'micro.seenEmpty');
      list.innerHTML = `<li class="mcb-seen__empty">${hint}</li>`;
      return;
    }
    list.innerHTML = shown.map(learnedRow).join('');
  }

  function phasesHtml() {
    const order = st.choiceIndices.length ? ['learn', 'choose', 'spell'] : ['learn', 'spell'];
    const at = order.indexOf(st.phase);
    return order
      .map((phase, index) => {
        const state = index < at ? 'is-done' : index === at ? 'is-now' : '';
        return `<span class="mcb-phase ${state}">
          <span class="mcb-phase__i">${index < at ? icon('check', 11) : index + 1}</span>
          ${t('micro.phase.' + phase)}
        </span>`;
      })
      .join('<span class="mcb-phase__line" aria-hidden="true"></span>');
  }

  function dotsHtml(active) {
    return `<div class="mcb-dots" aria-hidden="true">
      ${Array.from({ length: stageTotal() }, (_, index) => {
        const done =
          st.phase === 'spell'
            ? st.spells[index]
            : st.phase === 'choose'
              ? st.picks[wordIndex(index)]
              : index < active;
        return `<span class="mcb-dot ${done ? 'is-done' : ''} ${index === active ? 'is-now' : ''}"></span>`;
      }).join('')}
    </div>`;
  }

  function nextLabel() {
    const last = st.index === stageTotal() - 1;
    if (st.phase === 'learn') {
      if (!last) return t('micro.next');
      return t(st.choiceIndices.length ? 'micro.startChoose' : 'micro.startSpell');
    }
    if (st.phase === 'choose') return last ? t('micro.startSpell') : t('micro.next');
    return last ? t('micro.seeResult') : t('micro.next');
  }

  function learnStage() {
    const word = currentWord();
    return `
      <div class="mcb-panel-inner mcb-learn">
        <span class="mcb-kicker">${t('micro.memorize')} · ${t('micro.stepOf', {
          n: st.index + 1,
          t: st.words.length,
        })}</span>
        <div class="mcb-word" lang="en">${esc(word.front)}</div>
        ${word.phonetic ? `<div class="mcb-phonetic">/${esc(word.phonetic)}/</div>` : ''}
        <div class="mcb-meaning" lang="zh">${esc(word.back)}</div>
        ${dotsHtml(st.index)}
        <button type="button" class="btn btn--primary mcb-next" id="mcb-next">
          ${nextLabel()} ${icon('arrowRight', 15)}
        </button>
        <p class="mcb-tip">${t('micro.learnTip')}</p>
      </div>`;
  }

  function chooseStage() {
    const word = currentWord();
    const pick = st.picks[wordIndex()];
    const options = st.options[wordIndex()] || [];
    return `
      <div class="mcb-panel-inner mcb-choose">
        <span class="mcb-kicker">${t('micro.choose')} · ${t('micro.stepOf', {
          n: st.index + 1,
          t: stageTotal(),
        })}</span>
        <p class="mcb-prompt" lang="zh">${esc(word.back)}</p>
        <p class="mcb-ask">${t('micro.choicePrompt')}</p>
        <div class="mcb-options" id="mcb-options">
          ${options
            .map((option, index) => {
              let state = '';
              if (pick) {
                if (option.id === word.id) state = 'is-right';
                else if (option.id === pick.pickedId) state = 'is-wrong';
              }
              return `<button type="button" class="mcb-option ${state}" data-choice="${index}"
                ${pick ? 'disabled' : ''}>
                <span class="mcb-option__k">${index + 1}</span>
                <span class="mcb-option__w" lang="en">${esc(option.front)}</span>
                ${state === 'is-right' ? icon('check', 15) : state ? icon('close', 15) : ''}
              </button>`;
            })
            .join('')}
        </div>
        ${feedbackHtml(pick ? Boolean(pick.right) : null, word)}
        ${actionsHtml()}
        ${dotsHtml(st.index)}
      </div>`;
  }

  function spellStage() {
    const word = currentWord();
    const spell = st.spells[st.index];
    return `
      <div class="mcb-panel-inner mcb-spell">
        <span class="mcb-kicker">${t('micro.spell')} · ${t('micro.stepOf', {
          n: st.index + 1,
          t: st.words.length,
        })}</span>
        <p class="mcb-prompt" lang="zh">${esc(word.back)}</p>
        <p class="mcb-ask">${t('micro.spellPrompt')}</p>
        <form class="mcb-form" id="mcb-form" autocomplete="off">
          <input class="input mcb-input ${spell ? (spell.right ? 'is-right' : 'is-wrong') : ''}"
            id="mcb-answer" name="answer" type="text" lang="en"
            autocomplete="off" autocapitalize="none" spellcheck="false"
            enterkeyhint="done" aria-label="${esc(t('micro.spellPrompt'))}"
            value="${esc(spell ? spell.attempt : st.draft)}" ${spell ? 'disabled' : ''} />
        </form>
        <p class="mcb-hint">${letterHint(word.front)}</p>
        ${feedbackHtml(spell ? Boolean(spell.right) : null, word, spell)}
        ${actionsHtml()}
        ${dotsHtml(st.index)}
      </div>`;
  }

  function feedbackHtml(right, word, spell) {
    if (right === null) return '<div class="mcb-feedback" id="mcb-feedback" role="status"></div>';
    const detail = spell && !right ? t('micro.spellAnswer', { word: word.front }) : '';
    return `<div class="mcb-feedback is-on ${right ? 'is-right' : 'is-wrong'}" id="mcb-feedback" role="status">
      <span class="mcb-feedback__icon">${right ? icon('check', 15) : icon('close', 15)}</span>
      <span class="mcb-feedback__text">${t(right ? 'micro.right' : 'micro.wrong')}${
        detail ? ` · ${esc(detail)}` : ''
      }</span>
    </div>`;
  }

  /** 选词/拼写阶段的操作区：答题前只有拼写需要“确认”。 */
  function actionsHtml() {
    if (st.phase === 'learn') return '';
    if (st.phase === 'choose') {
      if (!st.picks[wordIndex()]) return '';
      return `<div class="mcb-actions">
        <button type="button" class="btn btn--primary" id="mcb-next">
          ${nextLabel()} ${icon('arrowRight', 15)}
        </button>
      </div>`;
    }
    if (st.spells[st.index]) {
      return `<div class="mcb-actions">
        <button type="button" class="btn btn--primary" id="mcb-next">
          ${nextLabel()} ${icon('arrowRight', 15)}
        </button>
      </div>`;
    }
    return `<div class="mcb-actions">
      <button type="submit" form="mcb-form" class="btn btn--primary" id="mcb-check">
        ${t('micro.check')} ${icon('arrowRight', 15)}
      </button>
    </div>`;
  }

  function runView() {
    const stage =
      st.phase === 'learn' ? learnStage() : st.phase === 'choose' ? chooseStage() : spellStage();
    const solved = st.picks.filter(Boolean).length + st.spells.filter(Boolean).length;
    root.innerHTML = `
      <section class="mcb mcb--run" data-mcb-min="${st.minutes}" data-step="${st.phase}">
        <header class="mcb-hud">
          <button type="button" class="btn btn--sm btn--ghost mcb-back" id="mcb-quit">
            ${icon('arrowLeft', 15)} ${t('common.back')}
          </button>
          <div class="mcb-phases">${phasesHtml()}</div>
          <div class="mcb-clock" id="micro-time">--:--</div>
        </header>
        <div class="mcb-room">
          <div class="mcb-stage" id="mcb-stage">${stage}</div>
        </div>
        <div class="mcb-foot">
          <span>${t('micro.stepOf', { n: st.index + 1, t: stageTotal() })}</span>
          <span>${t('micro.solved', { n: solved })}</span>
        </div>
      </section>`;
    startTimerClockOnly();
    focusStage();
  }

  /** runView 里重复绘制时钟首值；计时器本身在 startSession 时启动。 */
  function startTimerClockOnly() {
    const el = document.getElementById('micro-time');
    if (el && st.startedAt) {
      el.textContent = clock(Date.now() - st.startedAt) + ' / ' + clock(st.minutes * 60000);
    }
  }

  function focusStage() {
    const target = root.querySelector(
      st.phase === 'learn' ? '#mcb-next' : st.phase === 'spell' ? '#mcb-answer' : null,
    );
    if (!target) return;
    if (st.phase === 'spell' && st.spells[st.index]) {
      const next = root.querySelector('#mcb-next, #mcb-check');
      if (next) next.focus({ preventScroll: true });
      return;
    }
    if (target.id === 'mcb-answer') target.value = st.draft;
    target.focus({ preventScroll: true });
  }

  function doneView() {
    const total = st.words.length;
    const pickTotal = st.choiceIndices.length;
    const pickRight = st.picks.filter((p) => p && p.right).length;
    const spellRight = st.spells.filter((s) => s && s.right).length;
    const cardIds = st.words.filter((_, i) => st.spells[i]?.right === false).map((word) => word.id);
    const pairs = [];
    for (const [i, pick] of st.picks.entries()) {
      if (!pick || pick.right) continue;
      const a = st.words[i].id;
      const b = pick.pickedId;
      if (!pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) pairs.push([a, b]);
    }
    const checks = pickTotal + total;
    const right = pickRight + spellRight;
    const pct = checks ? Math.round((right / checks) * 100) : 0;
    const spent = st.startedAt ? Math.max(1, Math.round((Date.now() - st.startedAt) / 60000)) : 1;

    root.innerHTML = `
      <section class="mcb mcb--done">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('micro.eyebrow')}</div>
            <h1 tabindex="-1" id="mcb-done-title">${t('micro.doneTitle', { n: total })}</h1>
            <div class="sub">${t('micro.doneSub', { min: spent, right, checks })}</div>
          </div>
          <div class="chip">${pct}%</div>
        </div>

        <div class="card mcb-summary">
          <div class="mcb-summary__top">
            ${
              pickTotal
                ? `<div class="mcb-summary__score">
              <span class="mcb-summary__n">${pickRight}<small>/${pickTotal}</small></span>
              <span class="mcb-summary__label">${t('micro.tagChoose')}</span>
            </div>`
                : ''
            }
            <div class="mcb-summary__score">
              <span class="mcb-summary__n">${spellRight}<small>/${total}</small></span>
              <span class="mcb-summary__label">${t('micro.tagSpell')}</span>
            </div>
            <div class="mcb-summary__bar">
              <div class="mastery-track" style="height:8px">
                <div class="mastery-fill" style="width:${pct}%"></div>
              </div>
            </div>
          </div>

          <div class="card__head"><span class="card__title">${t('micro.learnedWords')}</span></div>
          <ul class="mcb-words">
            ${st.words
              .map((word, index) => {
                const pick = st.picks[index];
                const spell = st.spells[index];
                return `<li class="mcb-wordrow">
                  <span class="mcb-wordrow__w" lang="en">${esc(word.front)}</span>
                  <span class="mcb-wordrow__p">${word.phonetic ? '/' + esc(word.phonetic) + '/' : ''}</span>
                  <span class="mcb-wordrow__m" lang="zh">${esc(word.back)}</span>
                  <span class="mcb-wordrow__tags">
                    ${
                      pick
                        ? `<span class="pill ${pick.right ? 'is-live' : ''}">
                      ${t('micro.tagChoose')} ${icon(pick.right ? 'check' : 'close', 11)}
                    </span>`
                        : ''
                    }
                    <span class="pill ${spell && spell.right ? 'is-live' : ''}">
                      ${t('micro.tagSpell')} ${spell && spell.right ? icon('check', 11) : icon('close', 11)}
                    </span>
                  </span>
                </li>`;
              })
              .join('')}
          </ul>

          <p class="card__hint">${t('micro.doneNote', { n: total })}${
            st.recycled ? ' ' + t('micro.recycled', { n: st.recycled }) : ''
          }</p>
          <div class="mcb-actions">
            ${
              cardIds.length
                ? `<button type="button" class="btn btn--soft" id="micro-dictation">
              ${t('micro.dictateMissed', { n: cardIds.length })}</button>`
                : ''
            }
            ${
              pairs.length
                ? `<button type="button" class="btn btn--soft" id="micro-contrast">
              ${t('micro.contrastMissed', { n: pairs.length })}</button>`
                : ''
            }
            <button type="button" class="btn btn--primary" id="micro-again">
              ${icon('refresh', 15)} ${t('micro.again')}
            </button>
            <button type="button" class="btn btn--soft" id="micro-hub">${t('micro.backHub')}</button>
          </div>
        </div>
      </section>`;
    if (cardIds.length)
      root.querySelector('#micro-dictation').onclick = () =>
        window.App.go('dictation', { cardIds });
    if (pairs.length)
      root.querySelector('#micro-contrast').onclick = () => window.App.go('contrast', { pairs });
    const title = root.querySelector('#mcb-done-title');
    if (title) title.focus();
  }

  function render() {
    if (!root) return;
    if (st.phase === 'setup') setupView();
    else if (st.phase === 'seen') seenView();
    else if (st.phase === 'done') doneView();
    else runView();
  }

  /* ------------------------------- behaviour ------------------------------ */

  function pickOption(index) {
    if (st.phase !== 'choose' || st.picks[wordIndex()]) return;
    const option = (st.options[wordIndex()] || [])[index];
    if (!option) return;
    const word = currentWord();
    st.picks[wordIndex()] = { pickedId: option.id, right: option.id === word.id };
    render();
  }

  function submitSpell() {
    if (st.phase !== 'spell' || st.spells[st.index] || st.composing) return;
    const input = root.querySelector('#mcb-answer');
    if (!input) return;
    const attempt = input.value;
    const value = norm(attempt);
    if (!value) {
      input.focus();
      return;
    }
    const expected = norm(currentWord().front);
    const right = value === expected || (expected.length >= 5 && dist(value, expected) <= 1);
    st.spells[st.index] = { attempt, right };
    st.draft = '';
    render();
  }

  function advance() {
    if (st.phase === 'choose' && !st.picks[wordIndex()]) return;
    if (st.phase === 'spell' && !st.spells[st.index]) return;
    if (st.index + 1 < stageTotal()) {
      st.index += 1;
    } else if (st.phase === 'spell') {
      finish();
      return;
    } else {
      st.phase = st.phase === 'learn' && st.choiceIndices.length ? 'choose' : 'spell';
      st.index = 0;
    }
    st.draft = '';
    render();
  }

  function resetToSetup() {
    stopTimer();
    st.phase = 'setup';
    st.words = [];
    st.options = [];
    st.choiceIndices = [];
    st.picks = [];
    st.spells = [];
    st.index = 0;
    st.draft = '';
    st.composing = false;
    st.startedAt = 0;
    st.recycled = 0;
    st.seenQuery = '';
    st.seenDeck = 'all';
    learnedCache = null;
  }

  /** Leaving the learned list goes back to the setup page, not to a burst. */
  function closeLearned() {
    st.phase = 'setup';
    learnedCache = null;
    render();
  }

  function bind(el) {
    listeners = new AbortController();
    const options = { signal: listeners.signal };

    el.addEventListener(
      'click',
      (event) => {
        const button = event.target.closest('button');
        if (!button || !el.contains(button)) return;

        if (button.dataset.min) {
          st.minutes = Number(button.dataset.min);
          el.querySelectorAll('#micro-len .chip').forEach((chip) =>
            chip.classList.toggle('is-active', chip === button),
          );
          syncSetup();
          return;
        }
        if (button.dataset.deck) {
          st.deckId = button.dataset.deck;
          if (!routeParams.deckId) manualDeck = st.deckId;
          el.querySelectorAll('#micro-deck .chip').forEach((chip) =>
            chip.classList.toggle('is-active', chip === button),
          );
          syncSetup();
          return;
        }
        if (button.id === 'micro-go') {
          startSession();
          return;
        }
        if (button.id === 'micro-seen') {
          st.phase = 'seen';
          st.seenQuery = '';
          st.seenDeck = 'all';
          render();
          return;
        }
        if (button.id === 'mcb-seen-back') {
          closeLearned();
          return;
        }
        if (button.dataset.seenDeck) {
          st.seenDeck = button.dataset.seenDeck;
          el.querySelectorAll('#mcb-seen-decks .chip').forEach((chip) =>
            chip.classList.toggle('is-active', chip === button),
          );
          paintLearned();
          return;
        }
        if (button.id === 'mcb-quit') {
          resetToSetup();
          render();
          return;
        }
        if (button.dataset.choice !== undefined) {
          pickOption(Number(button.dataset.choice));
          return;
        }
        if (button.id === 'mcb-next') advance();
        else if (button.id === 'micro-again') startSession();
        else if (button.id === 'micro-hub') window.App.go('hub');
      },
      options,
    );

    el.addEventListener(
      'submit',
      (event) => {
        if (event.target.id !== 'mcb-form') return;
        event.preventDefault();
        submitSpell();
      },
      options,
    );

    el.addEventListener(
      'input',
      (event) => {
        if (event.target.id === 'mcb-answer') st.draft = event.target.value;
        if (event.target.id === 'mcb-seen-q') {
          st.seenQuery = event.target.value;
          paintLearned();
        }
      },
      options,
    );

    el.addEventListener(
      'compositionstart',
      () => {
        st.composing = true;
      },
      options,
    );

    el.addEventListener(
      'compositionend',
      () => {
        st.composing = false;
      },
      options,
    );

    el.addEventListener(
      'keydown',
      (event) => {
        if (event.isComposing || st.composing || event.keyCode === 229 || event.repeat) return;
        // Enter on a button belongs to that button (Back / Next) — never
        // intercept it twice from here.
        if (event.key === 'Enter' && event.target.closest('button, a')) return;
        if (st.phase === 'seen') {
          if (event.key === 'Escape' && !st.seenQuery) {
            event.preventDefault();
            closeLearned();
          }
          return;
        }
        if (st.phase === 'learn' && event.key === 'Enter') {
          event.preventDefault();
          advance();
          return;
        }
        if (st.phase === 'choose') {
          if (/^[1-4]$/.test(event.key) && !st.picks[wordIndex()]) {
            event.preventDefault();
            pickOption(Number(event.key) - 1);
          } else if (event.key === 'Enter' && st.picks[wordIndex()]) {
            event.preventDefault();
            advance();
          }
          return;
        }
        if (st.phase === 'spell' && st.spells[st.index] && event.key === 'Enter') {
          if (event.target.closest('input, button')) return;
          event.preventDefault();
          advance();
        }
      },
      options,
    );
  }

  window.Luma.define({
    id: 'micro',
    group: 'learn',
    surface: 'nav',
    icon: 'timer',
    order: 20,
    status: 'live',
    phase: 1,
    homeCard: true,
    capabilities: ['micro', 'fragmented'],
    mount(el, { params }) {
      if (listeners) listeners.abort();
      root = el;
      st.composing = false;
      bind(el);
      // 同一路由重绘保留答题进度；仅新的定向入口自动开练。
      if (params !== routeParams) {
        resetToSetup();
        routeParams = params;
        const requested = Number(params.minutes);
        planMinutes = Number.isSafeInteger(requested) && requested > 0 ? requested : null;
        const preferred = Number(window.Prefs.mod('micro', 'length'));
        st.minutes = planMinutes || (LENGTHS.includes(preferred) ? preferred : 5);
        const deckId = params.deckId || manualDeck;
        st.deckId = window.Store.deck(deckId) ? deckId : 'all';
        if (params.deckId && params.deckId !== 'all' && st.deckId === 'all') {
          window.UI.toast(t('blend.deckRemoved'), 'warn');
        }
        if (Object.hasOwn(params, 'newCardIds')) {
          startSession(params.newCardIds ?? []);
          return;
        }
      }
      render();
    },
    unmount() {
      if (listeners) listeners.abort();
      listeners = null;
      routeParams = null;
      root = null;
      resetToSetup();
    },
  });
})();
