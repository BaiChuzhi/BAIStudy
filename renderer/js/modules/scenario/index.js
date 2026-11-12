'use strict';

/** 四个内置场景：在连贯对话的完整英文回答里填写一个单词。 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;

  const SCENES = [
    {
      id: 'cafe',
      zh: { name: '咖啡店', setting: '窗边的咖啡香，从点单到结账。', role: '咖啡师' },
      en: {
        name: 'Café',
        setting: 'Coffee by the window, from ordering to paying.',
        role: 'Barista',
      },
      practice: [
        {
          npc: { en: 'Good morning! What would you like to drink?', zh: '早上好！想喝点什么？' },
          sentence: "I'd like a {{blank}}, please.",
          answer: 'latte',
          aliases: [],
          zh: '我想要一杯拿铁，谢谢。',
          hint: 'An espresso drink made with steamed milk.',
        },
        {
          npc: { en: 'Of course. Would you like it hot or iced?', zh: '好的。您要热的还是冰的？' },
          sentence: "I'd like it {{blank}}, please.",
          answer: 'iced',
          aliases: [],
          zh: '我想要冰的，谢谢。',
          hint: 'Served cold, with ice cubes.',
        },
        {
          npc: {
            en: 'One iced latte. Anything to eat with that?',
            zh: '一杯冰拿铁。还需要吃点什么吗？',
          },
          sentence: "I'll have a {{blank}} as well, please.",
          answer: 'croissant',
          aliases: [],
          zh: '我还想要一个可颂，谢谢。',
          hint: 'A buttery, crescent-shaped French pastry.',
        },
        {
          npc: {
            en: 'An iced latte and a croissant. That will be eight dollars. How would you like to pay?',
            zh: '一杯冰拿铁和一个可颂，一共八美元。您想怎么付款？',
          },
          sentence: "I'll pay by {{blank}}, please.",
          answer: 'card',
          aliases: [],
          zh: '我想刷卡付款，谢谢。',
          hint: 'A bank-issued plastic payment method.',
        },
      ],
    },
    {
      id: 'airport',
      zh: { name: '机场', setting: '从值机柜台出发，准备登机。', role: '地勤人员' },
      en: {
        name: 'Airport',
        setting: 'From the check-in desk to boarding your flight.',
        role: 'Airline agent',
      },
      practice: [
        {
          npc: {
            en: 'Welcome to check-in. May I see your passport, please?',
            zh: '欢迎办理值机。请出示您的护照。',
          },
          sentence: 'Here is my {{blank}}.',
          answer: 'passport',
          aliases: [],
          zh: '这是我的护照。',
          hint: 'The official document you use for international travel.',
        },
        {
          npc: {
            en: 'Thank you. Do you have any bags to check in?',
            zh: '谢谢。您有行李需要托运吗？',
          },
          sentence: 'Yes, I have one {{blank}} to check in.',
          answer: 'suitcase',
          aliases: [],
          zh: '有，我有一个行李箱需要托运。',
          hint: 'A large travel case for clothes, often with wheels.',
        },
        {
          npc: {
            en: 'Your bag is checked in. Would you prefer a window seat or an aisle seat?',
            zh: '行李已托运。您想坐靠窗还是靠过道的位置？',
          },
          sentence: "I'd prefer an {{blank}} seat, please.",
          answer: 'aisle',
          aliases: [],
          zh: '我想要一个靠过道的座位，谢谢。',
          hint: 'The walkway between the rows of seats.',
        },
        {
          npc: {
            en: 'Here is your boarding pass for an aisle seat. Your flight boards at gate B12 at six.',
            zh: '这是您的登机牌，座位靠过道。您的航班六点在 B12 登机口登机。',
          },
          sentence: "Thank you. I'll be at the {{blank}} before six.",
          answer: 'gate',
          aliases: [],
          zh: '谢谢。我会在六点前到登机口。',
          hint: 'The numbered airport departure point where you board.',
        },
      ],
    },
    {
      id: 'interview',
      zh: { name: '面试', setting: '安静的会议室，一次从容的交流。', role: '面试官' },
      en: {
        name: 'Interview',
        setting: 'A quiet meeting room and a thoughtful conversation.',
        role: 'Interviewer',
      },
      practice: [
        {
          npc: {
            en: 'Thanks for coming. Could you tell me about your last project?',
            zh: '感谢你来面试。能介绍一下你上一个项目吗？',
          },
          sentence: 'I led a {{blank}} of five people to build a booking app.',
          answer: 'team',
          aliases: [],
          zh: '我带领一个五人团队开发了一款预约应用。',
          hint: 'A group of people working together toward a shared goal.',
        },
        {
          npc: {
            en: 'That sounds interesting. What was the biggest challenge for your team?',
            zh: '听起来很有意思。团队遇到的最大挑战是什么？',
          },
          sentence: 'The biggest challenge was meeting the tight {{blank}}.',
          answer: 'deadline',
          aliases: [],
          zh: '最大的挑战是在紧迫的截止日期前完成工作。',
          hint: 'The latest date by which work must be finished.',
        },
        {
          npc: {
            en: 'How did you keep the project on track with so little time?',
            zh: '时间这么紧，你是怎么保证项目按计划推进的？',
          },
          sentence: 'I asked for {{blank}} early so we could improve the app quickly.',
          answer: 'feedback',
          aliases: [],
          zh: '我尽早征求反馈，这样我们就能快速改进应用。',
          hint: 'Comments about your work that help you improve it.',
        },
        {
          npc: {
            en: 'That is a useful approach. Do you have any questions for us?',
            zh: '这是个不错的方法。你有什么问题想问我们吗？',
          },
          sentence: 'What {{blank}} do you offer to help new employees develop their skills?',
          answer: 'training',
          aliases: [],
          zh: '你们提供哪些培训来帮助新员工提升技能？',
          hint: 'Organized instruction and practice to develop job skills.',
        },
      ],
    },
    {
      id: 'clinic',
      zh: { name: '诊所', setting: '一次普通问诊，把症状说清楚。', role: '医生' },
      en: {
        name: 'Clinic',
        setting: 'A routine appointment: explain how you feel.',
        role: 'Doctor',
      },
      practice: [
        {
          npc: { en: 'Hello. What brings you in today?', zh: '你好。今天哪里不舒服？' },
          sentence: 'I have a {{blank}} and a runny nose.',
          answer: 'cough',
          aliases: [],
          zh: '我咳嗽，还流鼻涕。',
          hint: 'A sudden, noisy release of air from your throat.',
        },
        {
          npc: {
            en: 'I see. When did these symptoms start?',
            zh: '明白了。这些症状是什么时候开始的？',
          },
          sentence: 'They started {{blank}} morning.',
          answer: 'yesterday',
          aliases: [],
          zh: '这些症状是昨天早上开始的。',
          hint: 'The day before today.',
        },
        {
          npc: {
            en: 'Before I recommend anything, are you allergic to any medicines?',
            zh: '在给出建议之前，我想确认一下，你对药物过敏吗？',
          },
          sentence: 'Yes, I am {{blank}} to penicillin.',
          answer: 'allergic',
          aliases: [],
          zh: '是的，我对青霉素过敏。',
          hint: 'Having an immune reaction to a particular substance.',
        },
        {
          npc: {
            en: 'Thanks for telling me. It looks like a cold. Rest and drink plenty of fluids.',
            zh: '谢谢你告诉我。看起来是感冒。请多休息，多补充水分。',
          },
          sentence: "I'll get some {{blank}} and drink plenty of water.",
          answer: 'rest',
          aliases: [],
          zh: '我会多休息，多喝水。',
          hint: 'Time spent relaxing or sleeping to recover your energy.',
        },
      ],
    },
  ];

  const st = {
    phase: 'pick',
    sceneId: '',
    index: 0,
    correct: 0,
    step: 'ask',
    results: [],
    composing: false,
    draft: '',
  };
  let listeners = null;
  const pick = (obj) => (window.I18N.lang === 'zh' ? obj.zh : obj.en);
  const currentScene = () => SCENES.find((s) => s.id === st.sceneId);
  const imageFor = (scene) => `../assets/scenarios/${scene.id}.png`;

  function norm(value) {
    return String(value || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/[.,!?;:'"`’“”。，！？；：]/g, '')
      .replace(/\s+/g, ' ');
  }

  /** 非严格模式保留原有的单字母容错，短词仍须精确匹配。 */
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

  function hintFor(word) {
    return word[0] + ' ' + '·'.repeat(Math.min(12, word.length - 1));
  }

  function fullSentence(turn, answer = turn.answer) {
    return turn.sentence.replace('{{blank}}', () => answer);
  }

  function start(el, sceneId) {
    Object.assign(st, {
      phase: 'run',
      sceneId,
      index: 0,
      correct: 0,
      step: 'ask',
      results: [],
      composing: false,
      draft: '',
    });
    el.innerHTML = '';
    render(el);
  }

  function pickView(el) {
    const P = window.Programs.scenario;
    const runs = P.runs().slice(0, 5);
    el.innerHTML = `
      <section class="scen">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('scen.eyebrow')}</div>
            <h1>${t('scen.title')}</h1>
            <div class="sub">${t('scen.subtitle')}</div>
          </div>
          <div class="chip">${t('scen.played', { n: P.runs().length })}</div>
        </div>
        <p class="scen-vocabulary card__hint">${t('scen.builtIn')}</p>
        <div class="scen-grid">
          ${SCENES.map((scene) => {
            const best = P.best(scene.id);
            const meta = pick(scene);
            return `<button type="button" class="scen-card" data-scene="${scene.id}" data-scene-bg="${scene.id}">
              <span class="scen-card__ic"><img src="${imageFor(scene)}" alt="" loading="lazy" /></span>
              <span class="scen-card__body">
                <span class="scen-card__name">${esc(meta.name)}</span>
                <span class="scen-card__setting">${esc(meta.setting)}</span>
                <span class="scen-card__meta">${scene.practice.length} ${t('scen.turns')}${best ? ` · ${t('scen.best', { n: best })}` : ''}</span>
              </span>
              <span class="scen-card__go">${icon('arrowRight', 15)}</span>
            </button>`;
          }).join('')}
        </div>
        <div class="grid-2" style="margin-top:16px">
          <div class="card">
            <div class="card__head"><span class="card__title">${t('scen.howTitle')}</span></div>
            <ol class="boot-how__list">
              <li>${t('scen.how1')}</li><li>${t('scen.how2')}</li><li>${t('scen.how3')}</li>
            </ol>
          </div>
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('scen.recent')}</span>
              <span class="card__hint">${runs.length ? '' : t('scen.noRuns')}</span>
            </div>
            ${
              runs.length
                ? runs
                    .map((run) => {
                      const scene = SCENES.find((s) => s.id === run.sceneId);
                      return `<div class="scen-run">
                <span>${esc(scene ? pick(scene).name : run.sceneId)}</span>
                <span class="card__hint">${run.correct}/${run.total}</span>
                <span class="pill ${run.accuracy >= 80 ? 'is-live' : ''}">${run.accuracy}%</span>
                <span class="card__hint">${window.UI.fmtDate(new Date(run.at), { month: 'short', day: 'numeric' })}</span>
              </div>`;
                    })
                    .join('')
                : `<p class="card__hint">${t('scen.noRunsHint')}</p>`
            }
          </div>
        </div>
      </section>`;
  }

  function npcMessage(scene, turn) {
    return `<div class="scen-message scen-message--npc">
      <div class="scen-bubble scen-bubble--npc">
        <span class="scen-bubble__who">${esc(pick(scene).role)}</span>
        <p class="scen-bubble__text" lang="en">${esc(turn.npc.en)}</p>
        ${window.I18N.lang === 'zh' ? `<p class="scen-translation" lang="zh">${esc(turn.npc.zh)}</p>` : ''}
      </div>
    </div>`;
  }

  function resultLabel(result) {
    return t(result.skipped ? 'scen.skipped' : result.right ? 'scen.right' : 'scen.wrong');
  }

  function answeredMessage(turn, result) {
    return `<div class="scen-message scen-message--you">
      <div class="scen-bubble scen-bubble--you ${result.right ? 'is-right' : 'is-wrong'}">
        <span class="scen-bubble__who">${t('scen.you')}</span>
        <p class="scen-answer-line"><span class="scen-answer-line__label">${t('scen.yourAttempt')}</span>
          <span lang="en">${result.skipped ? esc(t('scen.skipped')) : esc(fullSentence(turn, result.attempt))}</span>
        </p>
        <p class="scen-answer-line scen-answer-line--correct"><span class="scen-answer-line__label">${t('scen.correctSentence')}</span>
          <span class="scen-bubble__text" lang="en">${esc(fullSentence(turn))}</span>
        </p>
        ${window.I18N.lang === 'zh' ? `<p class="scen-translation" lang="zh">${esc(turn.zh)}</p>` : ''}
        <span class="scen-result">${esc(resultLabel(result))}</span>
      </div>
    </div>`;
  }

  function clozeMessage(turn) {
    const [before, after] = turn.sentence.split('{{blank}}');
    const firstLetter = window.Prefs.mod('scenario', 'hint') !== false;
    return `<div class="scen-message scen-message--you scen-message--current">
      <div class="scen-bubble scen-bubble--you">
        <span class="scen-bubble__who">${t('scen.you')}</span>
        <form class="scen-cloze-form" id="scen-form" lang="en">
          ${esc(before)}<input class="input scen-cloze-input" id="scen-answer" name="answer" type="text"
            autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="send"
            aria-label="${esc(t('scen.answerLabel'))}" aria-describedby="scen-meaning${firstLetter ? ' scen-hint' : ''}"
            placeholder="…" size="${Math.max(7, turn.answer.length + 1)}" />${esc(after)}
        </form>
        <p class="scen-task__meaning${window.I18N.lang === 'zh' ? ' scen-translation' : ''}" id="scen-meaning">${esc(window.I18N.lang === 'zh' ? turn.zh : turn.hint)}</p>
        ${firstLetter ? `<p class="scen-task__hint" id="scen-hint">${esc(t('scen.firstLetter', { hint: hintFor(turn.answer) }))}</p>` : ''}
      </div>
    </div>`;
  }

  function runView(el) {
    const scene = currentScene();
    const meta = pick(scene);
    const total = scene.practice.length;
    if (!el.querySelector('.scen-room')) {
      el.innerHTML = `
        <section class="scen scen--run">
          <div class="page-head">
            <div>
              <button type="button" class="linkbtn" id="scen-quit">${icon('arrowLeft', 13)} ${t('scen.backScenes')}</button>
              <h1>${esc(meta.name)}</h1>
              <div class="sub">${esc(meta.setting)}</div>
            </div>
            <div class="chip scen-turn-count"></div>
          </div>
          <div class="scen-room" data-scene-bg="${scene.id}">
            <div class="scen-room__head">
              <img class="scen-room__image" src="${imageFor(scene)}" alt="" />
              <div><span class="scen-room__role">${esc(meta.role)}</span><span class="scen-room__setting">${esc(meta.name)}</span></div>
            </div>
            <div class="scen-stage" role="log" aria-label="${esc(t('scen.conversation'))}" aria-live="off" tabindex="0"></div>
            <div class="scen-feedback" id="scen-status" role="status" aria-live="polite" aria-atomic="true"></div>
            <div class="scen-composer"></div>
          </div>
          <div class="scen-progress" aria-label="${esc(t('scen.progress'))}"></div>
          <p class="scen-keyboard-hint card__hint">${t('scen.frameNote')}</p>
        </section>`;
    }
    el.querySelector('.scen-turn-count').textContent = t('scen.turnOf', { n: st.index + 1, total });
    const room = el.querySelector('.scen-room');
    room.dataset.turn = String(st.index + 1);
    room.dataset.step = st.step;
    const stage = el.querySelector('.scen-stage');
    stage.innerHTML = scene.practice
      .slice(0, st.index + 1)
      .map(
        (turn, index) =>
          npcMessage(scene, turn) +
          (st.results[index] ? answeredMessage(turn, st.results[index]) : clozeMessage(turn)),
      )
      .join('');
    const feedback = st.step === 'feedback';
    el.querySelector('.scen-composer').innerHTML = feedback
      ? `<button type="button" class="btn btn--primary" id="scen-next">${t(st.index === total - 1 ? 'scen.seeResults' : 'scen.next')} ${icon('arrowRight', 14)}</button>`
      : `<button type="button" class="linkbtn" id="scen-skip">${t('scen.skip')}</button>
         <button type="submit" form="scen-form" class="btn btn--primary" id="scen-submit">${t('scen.say')} ${icon('arrowRight', 14)}</button>`;
    el.querySelector('.scen-progress').innerHTML = scene.practice
      .map((_, index) => {
        const result = st.results[index];
        return `<span class="scen-dot ${result ? `is-done ${result.right ? 'is-right' : 'is-wrong'}` : ''} ${index === st.index ? 'is-now' : ''}"
        ${index === st.index ? 'aria-current="step"' : ''} aria-label="${esc(t('scen.turnOf', { n: index + 1, total }))}"></span>`;
      })
      .join('');
    const status = el.querySelector('#scen-status');
    status.className = `scen-feedback${feedback ? (st.results[st.index].right ? ' is-right' : ' is-wrong') : ''}`;
    status.textContent = feedback ? resultLabel(st.results[st.index]) : '';
    const focus = el.querySelector(feedback ? '#scen-next' : '#scen-answer');
    if (!feedback) focus.value = st.draft;
    focus.focus({ preventScroll: true });
    stage.scrollTop = stage.scrollHeight;
  }

  function submit(el) {
    if (st.phase !== 'run' || st.step !== 'ask' || st.composing) return;
    const input = el.querySelector('#scen-answer');
    const attempt = input.value;
    const value = norm(attempt);
    if (!value) {
      el.querySelector('#scen-status').textContent = t('scen.empty');
      input.focus();
      return;
    }
    const turn = currentScene().practice[st.index];
    const strict = window.Prefs.mod('scenario', 'strict') === true;
    const right = [turn.answer, ...turn.aliases].some((answer) => {
      const expected = norm(answer);
      return value === expected || (!strict && expected.length > 4 && dist(value, expected) <= 1);
    });
    grade(el, right, attempt, false);
  }

  function grade(el, right, attempt, skipped) {
    if (st.phase !== 'run' || st.step !== 'ask') return;
    const turn = currentScene().practice[st.index];
    st.step = 'feedback';
    st.composing = false;
    st.draft = '';
    st.results.push({ right, attempt, skipped });
    if (right) st.correct += 1;
    // 只使用 Store 内的原始卡片；容错拼写与别名不参与卡片匹配。
    const card = window.Store.data.decks
      .flatMap((deck) => deck.cards || [])
      .find((item) => norm(item.front) === norm(turn.answer));
    if (card) {
      window.SRS.grade(card, right ? 'good' : 'again');
      window.Store.recordReview(1);
    } else {
      window.Store.touch();
      window.Store.save();
    }
    render(el);
  }

  function advance(el) {
    if (st.phase !== 'run' || st.step !== 'feedback') return;
    st.index += 1;
    if (st.index === currentScene().practice.length) {
      finish(el);
      return;
    }
    st.step = 'ask';
    render(el);
  }

  function finish(el) {
    if (st.phase !== 'done') {
      st.phase = 'done';
      window.Programs.scenario.record({
        sceneId: st.sceneId,
        deckId: 'builtin',
        correct: st.correct,
        total: currentScene().practice.length,
      });
      window.chime && window.chime();
    }
    doneView(el);
  }

  function doneView(el) {
    const scene = currentScene();
    const total = scene.practice.length;
    const accuracy = Math.round((st.correct / total) * 100);
    el.innerHTML = `
      <section class="scen">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('scen.eyebrow')}</div>
            <h1 tabindex="-1" id="scen-done-title">${esc(t('scen.doneTitle', { name: pick(scene).name }))}</h1>
            <div class="sub">${t('scen.doneSub', { c: st.correct, total })}</div>
          </div>
        </div>
        <div class="card scen-done" data-scene="${scene.id}">
          <div class="scen-done__score">${accuracy}<small>%</small></div>
          <div class="mastery-track" style="height:8px"><div class="mastery-fill" style="width:${accuracy}%"></div></div>
          <div class="scen-transcript">
            ${scene.practice
              .map((turn, index) => {
                const result = st.results[index];
                return `<div class="scen-transcript__row ${result.right ? 'is-right' : 'is-wrong'}" data-turn="${index + 1}">
                <span class="scen-transcript__i">${result.right ? icon('check', 12) : icon('close', 12)}</span>
                <div class="scen-transcript__body">
                  <p class="scen-transcript__front" lang="en">${esc(fullSentence(turn))}</p>
                  ${window.I18N.lang === 'zh' ? `<p class="scen-translation" lang="zh">${esc(turn.zh)}</p>` : ''}
                  <p class="scen-transcript__attempt"><span>${t('scen.yourAttempt')}</span> <span>${result.skipped ? esc(t('scen.skipped')) : esc(result.attempt)}</span></p>
                  <span class="scen-result">${esc(resultLabel(result))}</span>
                </div>
              </div>`;
              })
              .join('')}
          </div>
          <p class="card__hint">${t('scen.doneHint')}</p>
          <div class="boot-report__actions">
            <button type="button" class="btn btn--primary" id="scen-again">${icon('refresh', 15)} ${t('scen.again')}</button>
            <button type="button" class="btn btn--soft" id="scen-list">${t('scen.backScenes')}</button>
          </div>
        </div>
      </section>`;
    el.querySelector('#scen-done-title').focus();
  }

  function render(el) {
    if (st.phase === 'run') runView(el);
    else if (st.phase === 'done') doneView(el);
    else pickView(el);
  }

  function bind(el) {
    listeners = new AbortController();
    const options = { signal: listeners.signal };
    el.addEventListener(
      'click',
      (event) => {
        const button = event.target.closest('button');
        if (!button || !el.contains(button)) return;
        if (st.phase === 'pick' && button.dataset.scene) start(el, button.dataset.scene);
        else if (button.id === 'scen-quit' || button.id === 'scen-list') {
          st.phase = 'pick';
          st.composing = false;
          render(el);
        } else if (button.id === 'scen-again') start(el, st.sceneId);
        else if (button.id === 'scen-skip') grade(el, false, '', true);
        else if (button.id === 'scen-next') advance(el);
      },
      options,
    );
    el.addEventListener(
      'submit',
      (event) => {
        if (event.target.id !== 'scen-form') return;
        event.preventDefault();
        submit(el);
      },
      options,
    );
    el.addEventListener(
      'input',
      (event) => {
        if (event.target.id === 'scen-answer') st.draft = event.target.value;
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
        if (event.key !== 'Enter' || st.phase !== 'run') return;
        if (event.isComposing || st.composing || event.keyCode === 229 || event.repeat) {
          event.preventDefault();
          return;
        }
        if (st.step === 'feedback' && !event.target.closest('button, a')) {
          event.preventDefault();
          advance(el);
        }
      },
      options,
    );
  }

  window.Luma.define({
    id: 'scenario',
    group: 'practice',
    surface: 'hidden',
    icon: 'users',
    order: 60,
    status: 'live',
    phase: 2,
    capabilities: ['scenario'],
    mount(el) {
      // The shell remounts the active module when language changes.
      // Keep the conversation and draft until an actual route unmount.
      if (listeners) listeners.abort();
      else st.phase = 'pick';
      st.composing = false;
      bind(el);
      render(el);
    },
    unmount() {
      if (listeners) listeners.abort();
      listeners = null;
      st.phase = 'pick';
      st.composing = false;
      st.draft = '';
    },
  });
})();
