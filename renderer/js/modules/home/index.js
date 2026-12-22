'use strict';

/**
 * Home — greeting, the numbers, what to do next, and what is inside.
 *
 * The page used to be a greeting, three numbers and five module cards, which
 * undersold the product: twelve courses, two games, ninety questions and
 * twenty-seven capabilities all existed behind a "explore" link. This version
 * puts the real figures on the page — every number is read from the same
 * registries the modules use, never typed in — and turns them into the two
 * rows that matter: where to continue, and what is in here.
 */
(function () {
  /** Escaping is a cross-module concern — the kernel owns the one implementation. */
  const escapeHtml = window.Luma.esc;

  /**
   * The journal's window-close flush, kept at module scope.
   *
   * `App.render()` re-mounts a module without unmounting it first, so the
   * previous handler has to be dropped on every mount or the listeners pile
   * up. Dropping it still runs it once: a write that is still pending has to
   * reach the disk before the old page goes away.
   */
  let flushJournal = null;

  function dropFlush() {
    if (!flushJournal) return;
    window.removeEventListener('beforeunload', flushJournal);
    window.removeEventListener('pagehide', flushJournal);
    const previous = flushJournal;
    flushJournal = null;
    previous();
  }

  function greetingKey() {
    const h = new Date().getHours();
    if (h < 12) return 'home.morning';
    if (h < 18) return 'home.afternoon';
    return 'home.evening';
  }

  function goalText(g) {
    return g.builtinKey ? window.t(g.builtinKey) : g.text;
  }

  function weeklyProgress() {
    const s = window.Store.data.settings;
    const week = window.Store.weekStats();
    const done = week.reduce((sum, d) => sum + d.focusMin, 0);
    return { done, target: s.weeklyGoalMin || 150 };
  }

  function moodRow(active) {
    const moods = ['calm', 'good', 'focus', 'tired', 'heavy'];
    return moods
      .map(
        (m) =>
          `<button class="dot ${active === m ? 'is-active' : ''}" data-mood="${m}" title="${window.t('home.mood.' + m)}"><span></span></button>`,
      )
      .join('');
  }

  /* ---------------------------- the real figures --------------------------- */

  /**
   * Everything on this page is counted from the content the modules actually
   * load. If a bank is missing (a partial build), the block reports zero
   * instead of inventing a number.
   */
  function figures() {
    const courses = (window.CourseData && window.CourseData.courses) || [];
    const chapters = courses.reduce((n, c) => n + ((c.chapters && c.chapters.length) || 0), 0);

    const games = ((window.LobbyGames && window.LobbyGames.GAMES) || []).filter(
      (g) => g.status === 'live',
    );

    const quiz = (window.CodeQuiz && window.CodeQuiz.questions) || [];
    const worlds = new Set(quiz.map((q) => q.world)).size || 0;
    const stagesPerWorld = new Set(quiz.map((q) => q.stage)).size || 0;

    const levels = (window.SignalLevels && window.SignalLevels.levels) || [];
    const cases = levels.reduce((n, l) => n + ((l.cases && l.cases.length) || 0), 0);

    const decks = window.Store.data.decks || [];
    const cards = decks.reduce((n, d) => n + ((d.cards && d.cards.length) || 0), 0);

    return {
      courses: courses.length,
      chapters,
      courseList: courses,
      games: games.length,
      gameList: games,
      clashStages: worlds * stagesPerWorld,
      quiz: quiz.length,
      levels: levels.length,
      cases,
      decks: decks.length,
      cards,
      abilities: (window.Catalog && window.Catalog.entries.length) || 0,
    };
  }

  /** One Line Apart: which stage is open, how many stars. */
  function clashProgress(total) {
    const b = window.Store.data.battle || {};
    const stars = b.stars || {};
    const cleared = Object.keys(stars).filter((k) => (stars[k] || 0) > 0).length;
    const starTotal = Object.keys(stars).reduce((n, k) => n + (stars[k] || 0), 0);
    const m = /^w(\d)-(\d)$/.exec(b.unlock || 'w1-1');
    const stage = m ? (Number(m[1]) - 1) * 4 + Number(m[2]) : 1;
    return {
      cleared,
      stars: starTotal,
      stage: Math.min(Math.max(stage, 1), Math.max(total, 1)),
      total,
      started: Boolean(b.hero) || cleared > 0,
    };
  }

  /** Signal Maze: `unlocked` is a 1-based count of open levels. */
  function signalProgress(total) {
    const s = window.Store.data.signal || {};
    const stars = s.stars || {};
    const cleared = Object.keys(stars).filter((k) => (stars[k] || 0) > 0).length;
    const starTotal = Object.keys(stars).reduce((n, k) => n + (stars[k] || 0), 0);
    return {
      cleared,
      stars: starTotal,
      level: Math.min(Math.max(s.unlocked || 1, 1), Math.max(total, 1)),
      total,
      started: cleared > 0 || (s.unlocked || 1) > 1,
    };
  }

  function newWordIds(decks) {
    const seen = window.Programs.micro.seen();
    const byId = new Map();
    for (const card of window.Quiz.poolFrom(decks)) {
      // micro 的路由和已学记录只有卡片 ID，重号时不能替用户选其中一张。
      byId.set(card.id, byId.has(card.id) ? null : card);
    }
    const ids = [];
    for (const card of byId.values()) {
      if (
        !card ||
        typeof card.id !== 'string' ||
        !card.id.trim() ||
        Object.hasOwn(seen, card.id) ||
        typeof card.front !== 'string' ||
        !card.front.trim() ||
        typeof card.back !== 'string' ||
        !card.back.trim()
      )
        continue;
      ids.push(card.id);
      if (ids.length === 5) break;
    }
    return ids;
  }

  const pct = (a, b) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0);

  // One source for the Home view and the academy journal, including exact card IDs.
  function dailyPlan() {
    const S = window.Store,
      at = Date.now();
    const dueByDeck = S.data.decks
      .map((deck) => ({ deck, cardIds: S.dueCards(deck, at).map((card) => card.id) }))
      .filter((group) => group.cardIds.length);
    return {
      dueByDeck,
      due: dueByDeck.reduce((n, g) => n + g.cardIds.length, 0),
      newCardIds: newWordIds(S.data.decks),
    };
  }
  const daily = {
    plan: dailyPlan,
    weeklyProgress,
    goalText,
    review: (groups) =>
      groups.length
        ? {
            mode: 'review',
            dueSelection: groups.map(({ deck, cardIds }) => ({ deckId: deck.id, cardIds })),
          }
        : undefined,
    micro: (newCardIds) => ({ newCardIds, deckId: 'all' }),
    note(day, text) {
      window.Store.data.notes[day] = text;
      window.Store.touch();
    },
    add(text) {
      const S = window.Store;
      S.data.goals.unshift({ id: S.uid(), text: text.trim(), done: false });
    },
    check(goal, done) {
      goal.done = done;
    },
  };
  const view = {
    render(el) {
      const S = window.Store;
      const t = window.t;
      const icon = window.UI.icon;
      const data = S.data;
      const name = data.profile.name || t('home.anonymous');
      const today = S.today();
      const { dueByDeck, due, newCardIds } = dailyPlan();
      const streak = data.streak.count || 0;
      const todayKey = S.dayKey();
      const note = data.notes[todayKey] || '';
      const mood = data.moods[todayKey] || '';
      const wp = weeklyProgress();
      const goalPct = pct(wp.done, wp.target);

      const goals = data.goals.slice(0, 5);
      const dateLine = window.UI.fmtHeaderDate(new Date());

      const f = figures();
      const clash = clashProgress(f.clashStages);
      const signal = signalProgress(f.levels);
      const clearedTotal = clash.cleared + signal.cleared;
      const stagesTotal = f.clashStages + f.levels;

      const lang = (window.I18N && window.I18N.lang) === 'en' ? 'en' : 'zh';
      const catLabel = (c) => (lang === 'en' ? c.en : c.zh) || c.id;

      // The three longest courses *in the language the UI is showing* make the
      // best sample: sorting the whole shelf would list Python twice, once per
      // edition, and read like a bug.
      const courseSample = f.courseList
        .filter((c) => (c.lang || 'zh') === lang)
        .sort((a, b) => (b.chapters || []).length - (a.chapters || []).length)
        .slice(0, 3);

      const catCounts = {};
      ((window.Catalog && window.Catalog.entries) || []).forEach((e) => {
        catCounts[e.cat] = (catCounts[e.cat] || 0) + 1;
      });
      const cats = ((window.Catalog && window.Catalog.categories) || []).map((c) => ({
        label: catLabel(c),
        n: catCounts[c.id] || 0,
      }));

      el.innerHTML = `
        <section class="hero">
          <div class="hero__text">
            <div class="hero__greet">${dateLine}</div>
            <h1 class="hero__title">${t(greetingKey())},<br><em>${escapeHtml(name)}</em></h1>
            <p class="hero__sub">${t('home.subtitle')}</p>
            <p class="hero__scale">${escapeHtml(
              t('home.scale', { courses: f.courses, games: f.games, quiz: f.quiz }),
            )}</p>
            <div class="hero__actions">
              <button class="btn btn--primary" data-act="continue" ${due ? '' : 'disabled'}>
                ${due ? t('home.reviewDue', { n: due }) : t('home.noDue')}
              </button>
              <button class="btn btn--soft" data-act="new-words" ${newCardIds.length ? '' : 'disabled'}>
                ${newCardIds.length ? t('home.learnNew', { n: newCardIds.length }) : t('home.noNew')}
              </button>
              <button class="btn btn--soft" data-act="focus">${icon('timer', 16)} ${t('home.startFocus')}</button>
              <button class="btn btn--soft" data-act="lobby">${icon('sword', 15)} ${t('home.ctaLobby')}</button>
            </div>
          </div>
          <div class="hero__media">
            <img class="hero__art hero__art--day" src="../assets/img/home/hero-day.jpg"
                 alt="" decoding="async" />
            <img class="hero__art hero__art--night" src="../assets/img/home/hero-night.jpg"
                 alt="" decoding="async" />
          </div>
        </section>

        <div class="stat-row stat-row--4">
          <div class="stat">
            <span class="stat__label">${t('home.focusToday')}</span>
            <span class="stat__value">${today.focusMin}<small>${t('common.min')}</small></span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('home.cardsDue')}</span>
            <span class="stat__value">${due}<small>${t('common.cards')}</small></span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('home.streak')}</span>
            <span class="stat__value">${streak}<small>${t('home.days')}</small></span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('home.stat.stages')}</span>
            <span class="stat__value">${clearedTotal}<small>/ ${stagesTotal}</small></span>
          </div>
        </div>

        <div class="section-head">
          <h2 class="eyebrow">${t('home.next')}</h2>
          <button class="linkbtn" data-module="hub">${t('home.explore', { n: f.abilities })}</button>
        </div>
        <div class="next-row">
          <button class="next-card" ${due ? 'data-act="continue"' : 'data-module="study"'}>
            <span class="next-card__kicker">${icon('layers', 12)} ${t('home.next.review')}</span>
            <span class="next-card__title">${due ? t('home.next.reviewTitle', { n: due }) : t('home.noDue')}</span>
            <span class="next-card__meta">${t(due ? 'home.next.reviewMeta' : 'home.noDueHint')}</span>
            <span class="next-card__bar"><span class="next-card__fill" style="width:${due ? 100 : 0}%"></span></span>
          </button>

          <button class="next-card" data-act="clash">
            <span class="next-card__kicker">${icon('sword', 12)} ${t('home.next.clash')}</span>
            <span class="next-card__title">${
              clash.started
                ? t('home.next.clashTitle', { n: clash.stage })
                : t('home.next.clashNew')
            }</span>
            <span class="next-card__meta">${t('home.next.clashMeta', {
              stars: clash.stars,
              max: clash.total * 3,
              stages: clash.total,
            })}</span>
            <span class="next-card__bar"><span class="next-card__fill" style="width:${pct(
              clash.cleared,
              clash.total,
            )}%"></span></span>
          </button>

          <button class="next-card" data-act="signal">
            <span class="next-card__kicker">${icon('circuit', 12)} ${t('home.next.signal')}</span>
            <span class="next-card__title">${t('home.next.signalTitle', { n: signal.level })}</span>
            <span class="next-card__meta">${t('home.next.signalMeta', {
              stars: signal.stars,
              max: signal.total * 3,
              levels: signal.total,
            })}</span>
            <span class="next-card__bar"><span class="next-card__fill" style="width:${pct(
              signal.cleared,
              signal.total,
            )}%"></span></span>
          </button>
        </div>

        <div class="section-head">
          <h2 class="eyebrow">${t('home.shelf')}</h2>
          <span class="section-note">${t('home.shelf.note')}</span>
        </div>
        <div class="shelf">
          <button class="shelf-card" data-module="courses">
            <div class="shelf-card__head">
              <span class="shelf-card__stamp"><img src="../assets/img/home/stamp-courses.jpg" alt="" /></span>
              <span class="shelf-card__num">${f.courses}</span>
              <span class="shelf-card__unit">${t('home.shelf.courses')}</span>
            </div>
            <div class="shelf-card__list">
              ${courseSample
                .map(
                  (c) => `
                <span class="shelf-row">
                  <b>${escapeHtml(c.title)}</b>
                  <span class="shelf-row__tag">${t('home.shelf.chapters', {
                    n: (c.chapters || []).length,
                  })}</span>
                </span>`,
                )
                .join('')}
            </div>
            <span class="shelf-card__go">
              ${t('home.shelf.openCourses')} ${icon('chevronRight', 12)}
            </span>
          </button>

          <button class="shelf-card" data-module="lobby">
            <div class="shelf-card__head">
              <span class="shelf-card__stamp"><img src="../assets/img/home/stamp-games.jpg" alt="" /></span>
              <span class="shelf-card__num">${f.games}</span>
              <span class="shelf-card__unit">${t('home.shelf.games')}</span>
            </div>
            <div class="shelf-card__list">
              ${f.gameList
                .slice(0, 3)
                .map((g) => {
                  const tag =
                    g.slug === 'code-clash'
                      ? t('home.shelf.progress', { done: clash.cleared, total: clash.total })
                      : g.slug === 'signal-maze'
                        ? t('home.shelf.progress', { done: signal.cleared, total: signal.total })
                        : '';
                  return `
                <span class="shelf-row shelf-row--game">
                  <img src="../${escapeHtml(g.cover)}" alt="" />
                  <b>${escapeHtml(t('lobby.g.' + g.slug + '.name'))}</b>
                  ${tag ? `<span class="shelf-row__tag">${tag}</span>` : ''}
                </span>`;
                })
                .join('')}
              ${
                f.games > 3
                  ? `<span class="shelf-row shelf-row--more">${t('home.shelf.moreGames', {
                      n: f.games - 3,
                    })}</span>`
                  : ''
              }
            </div>
            <span class="shelf-card__go">
              ${t('home.shelf.openGames')} ${icon('chevronRight', 12)}
            </span>
          </button>

          <button class="shelf-card" data-module="battle">
            <div class="shelf-card__head">
              <span class="shelf-card__stamp"><img src="../assets/img/home/stamp-practice.jpg" alt="" /></span>
              <span class="shelf-card__num">${f.quiz}</span>
              <span class="shelf-card__unit">${t('home.shelf.quiz')}</span>
            </div>
            <div class="shelf-card__list">
              <span class="shelf-row">
                <b>${t('home.shelf.questions')}</b>
                <span class="shelf-row__tag">Python · Java · SQL</span>
              </span>
              <span class="shelf-row">
                <b>${t('home.shelf.casesLabel')}</b>
                <span class="shelf-row__tag">${t('home.shelf.cases', { n: f.cases })}</span>
              </span>
              <span class="shelf-row">
                <b>${t('home.shelf.cardsLabel')}</b>
                <span class="shelf-row__tag">${t('home.shelf.cards', { n: f.cards })}</span>
              </span>
            </div>
            <span class="shelf-card__go">
              ${t('home.shelf.openPractice')} ${icon('chevronRight', 12)}
            </span>
          </button>

          <button class="shelf-card" data-module="hub">
            <div class="shelf-card__head">
              <span class="shelf-card__stamp"><img src="../assets/img/home/stamp-abilities.jpg" alt="" /></span>
              <span class="shelf-card__num">${f.abilities}</span>
              <span class="shelf-card__unit">${t('home.shelf.abilities')}</span>
            </div>
            <div class="shelf-card__list">
              ${cats
                .slice(0, 3)
                .map(
                  (c) => `
                <span class="shelf-row">
                  <b>${escapeHtml(c.label)}</b>
                  <span class="shelf-row__tag">${c.n}</span>
                </span>`,
                )
                .join('')}
            </div>
            <span class="shelf-card__go">
              ${t('home.shelf.openAbilities')} ${icon('chevronRight', 12)}
            </span>
          </button>
        </div>

        <div class="grid-2" style="margin-top:16px">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('home.note')}</span>
              <div class="dots" id="mood-row">${moodRow(mood)}</div>
            </div>
            <textarea class="textarea" id="journal" maxlength="600"
              placeholder="${t('home.notePlaceholder')}" style="min-height:118px">${escapeHtml(note)}</textarea>
            <div class="card__hint" style="margin-top:8px;text-align:right" id="note-state"></div>
          </div>

          <div class="stack">
            <div class="card card--pad-sm">
              <div class="card__head" style="margin-bottom:10px">
                <span class="card__title">${t('home.goal')}</span>
                <span class="card__hint">${t('home.goalOf', { done: wp.done, target: wp.target })}</span>
              </div>
              <div class="goal-progress"><div class="goal-progress__fill" style="width:${goalPct}%"></div></div>
              <div style="margin-top:14px">
                ${
                  goals.length
                    ? goals
                        .map(
                          (g) => `
                  <div class="goal-row ${g.done ? 'is-done' : ''}">
                    <button class="goal-check ${g.done ? 'is-done' : ''}" data-goal="${g.id}">${icon('check', 12)}</button>
                    <span class="goal-text">${escapeHtml(goalText(g))}</span>
                    <button class="icon-btn" data-goal-del="${g.id}" style="width:24px;height:24px">${icon('close', 13)}</button>
                  </div>`,
                        )
                        .join('')
                    : `<p class="card__hint" style="padding:6px 0">${t('home.goals')} · ${t('common.empty')}</p>`
                }
                <div class="goal-row">
                  <span class="goal-check" style="border-style:dashed;color:var(--ink-3)">${icon('plus', 11)}</span>
                  <input class="input" id="goal-input" style="border:none;background:transparent;padding:4px 0;height:28px"
                    placeholder="${t('home.goalAdd')}" maxlength="60" />
                </div>
              </div>
            </div>

            <div class="card card--pad-sm">
              <div class="card__head" style="margin-bottom:6px">
                <span class="card__title">${t('home.reviewNext')}</span>
                <button class="linkbtn" data-module="study">${t('nav.study')}</button>
              </div>
              ${
                due > 0
                  ? `
                <div class="mini-list">
                  ${dueByDeck
                    .slice(0, 2)
                    .map(
                      ({ deck, cardIds }) => `
                    <div class="mini-row">
                      <span class="badge-dot"></span>
                      <span class="mini-row__title">${escapeHtml(S.deckTitle(deck))}</span>
                      <span class="mini-row__meta">${t('study.due', { n: cardIds.length })}</span>
                      <button class="btn btn--sm btn--soft" data-review="${escapeHtml(deck.id)}">${t('study.review')}</button>
                    </div>`,
                    )
                    .join('')}
                </div>`
                  : `
                <div class="empty-state" style="padding:18px 8px">
                  <strong>${t('home.noDue')}</strong>
                </div>`
              }
            </div>
          </div>
        </div>
      `;

      /* ------------------------------- wiring ------------------------------ */

      const goReview = (groups) => {
        if (!groups.length) return;
        window.App.go('study', daily.review(groups));
      };
      el.querySelectorAll('[data-act="continue"]').forEach((b) =>
        b.addEventListener('click', () => goReview(dueByDeck)),
      );
      el.querySelector('[data-act="new-words"]').addEventListener('click', () => {
        if (newCardIds.length) window.App.go('micro', daily.micro(newCardIds));
      });
      el.querySelector('[data-act="focus"]').addEventListener('click', () =>
        window.App.go('focus', { start: true }),
      );
      el.querySelector('[data-act="lobby"]').addEventListener('click', () =>
        window.App.go('lobby'),
      );
      el.querySelector('[data-act="clash"]').addEventListener('click', () =>
        window.App.go('battle'),
      );
      el.querySelector('[data-act="signal"]').addEventListener('click', () =>
        window.App.go('signal'),
      );
      el.querySelectorAll('[data-module]').forEach((b) => {
        b.addEventListener('click', () => {
          const target = b.dataset.module;
          if (target === 'note') {
            el.querySelector('#journal').focus();
            return;
          }
          window.App.go(target);
        });
      });
      el.querySelectorAll('[data-review]').forEach((b) => {
        b.addEventListener('click', () =>
          goReview(dueByDeck.filter(({ deck }) => deck.id === b.dataset.review)),
        );
      });

      // journal autosave
      const ta = el.querySelector('#journal');
      const state = el.querySelector('#note-state');
      let timer = null;
      let hintTimer = null; // the "saved" hint fades; only one fade may be pending
      let unwritten = false; // the save on disk does not hold this text yet

      const showSaved = () => {
        // A fade left over from an earlier save must not wipe this hint.
        clearTimeout(hintTimer);
        state.textContent = window.t('common.saved');
        state.classList.remove('is-failed');
        hintTimer = setTimeout(() => {
          hintTimer = null;
          if (state.textContent === window.t('common.saved')) state.textContent = '';
        }, 1600);
      };
      const showFailed = () => {
        clearTimeout(hintTimer);
        hintTimer = null;
        state.textContent = window.t('common.notSaved');
        state.classList.add('is-failed');
      };
      const commit = async () => {
        timer = null;
        // "Saved" is a claim about the disk, so it waits for the write.
        const ok = await window.Store.save();
        if (ok) {
          unwritten = false;
          showSaved();
        } else {
          showFailed();
        }
      };

      ta.addEventListener('input', () => {
        // The text enters the save at once; only the disk write waits. A
        // re-render (adding a goal, switching language) therefore keeps it.
        daily.note(todayKey, ta.value);
        unwritten = true;
        state.classList.remove('is-failed');
        state.textContent = '…';
        clearTimeout(timer);
        timer = setTimeout(commit, 500);
      });

      // A refused write must not need the text to be typed again to retry.
      state.addEventListener('click', () => {
        if (!state.classList.contains('is-failed')) return;
        clearTimeout(timer);
        commit();
      });

      // Closing the window must not eat the last sentence: the debounce is a
      // courtesy to the disk, never a reason to lose text.
      dropFlush();
      flushJournal = () => {
        if (!unwritten) return;
        clearTimeout(timer);
        timer = null;
        unwritten = false;
        window.Store.flushSync();
      };
      window.addEventListener('beforeunload', flushJournal);
      window.addEventListener('pagehide', flushJournal);

      el.querySelectorAll('[data-mood]').forEach((b) => {
        b.addEventListener('click', () => {
          const m = b.dataset.mood;
          const next = window.Store.data.moods[todayKey] === m ? '' : m;
          window.Store.data.moods[todayKey] = next;
          window.Store.touch();
          window.Store.save();
          el.querySelectorAll('[data-mood]').forEach((x) =>
            x.classList.toggle('is-active', x.dataset.mood === next),
          );
        });
      });

      el.querySelectorAll('[data-goal]').forEach((b) => {
        b.addEventListener('click', () => {
          const g = window.Store.data.goals.find((x) => x.id === b.dataset.goal);
          if (g) {
            daily.check(g, !g.done);
            window.Store.save();
            window.App.render();
          }
        });
      });
      el.querySelectorAll('[data-goal-del]').forEach((b) => {
        b.addEventListener('click', () => {
          const list = window.Store.data.goals;
          const i = list.findIndex((x) => x.id === b.dataset.goalDel);
          if (i >= 0) {
            list.splice(i, 1);
            window.Store.save();
            window.App.render();
          }
        });
      });
      const gi = el.querySelector('#goal-input');
      gi.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || !gi.value.trim()) return;
        daily.add(gi.value);
        gi.value = '';
        window.Store.save();
        window.UI.toast(window.t('toast.goalAdded'));
        window.App.render();
      });
    },
  };

  /* ------------------------------ manifest ------------------------------- */
  window.Luma.define({
    id: 'home',
    daily,
    group: 'today',
    surface: 'nav',
    icon: 'home',
    order: 0,
    status: 'live',
    phase: 1,
    capabilities: [],
    mount(el, ctx) {
      view.render(el, ctx.params);
    },
    unmount() {
      dropFlush();
    },
  });
})();
