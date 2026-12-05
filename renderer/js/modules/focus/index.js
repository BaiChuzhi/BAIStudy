'use strict';

/** Focus — 30-minute lock session plus a lightweight pre-session setup. */
(function () {
  const t = window.t;
  const icon = window.UI.icon;

  const DURATIONS = [15, 25, 30, 45, 60];
  const MAX_MINUTES = 240;
  const C = 2 * Math.PI * 132;

  const APPS = [
    { id: 'chrome.exe', label: 'Chrome' },
    { id: 'msedge.exe', label: 'Edge' },
    { id: 'steam.exe', label: 'Steam' },
    { id: 'Discord.exe', label: 'Discord' },
    { id: 'Spotify.exe', label: 'Spotify' },
    { id: '抖音.exe', label: 'Douyin' },
    { id: 'WeChat.exe', label: 'WeChat' },
    { id: 'QQ.exe', label: 'QQ' },
  ];

  /* --------------------------- lock controller --------------------------- */

  const Lock = {
    active: false,
    releasing: false,
    total: 0,
    remaining: 0,
    minutes: 30,
    task: '',
    fallbackTimer: null,

    init() {
      const el = document.getElementById('lock');
      if (!el) return;

      const prog = document.getElementById('lock-progress');
      prog.style.strokeDasharray = `${C}`;
      prog.style.strokeDashoffset = `${C}`;

      if (window.luma && window.luma.focus) {
        window.luma.focus.onTick(({ remaining, total }) => {
          this.total = total;
          this.remaining = remaining;
          this.paint();
        });
        window.luma.focus.onComplete(({ total }) => this.finish(total / 60000));
        window.luma.focus.onAborted(() => this.hide());
        window.luma.focus.onBlockedClose(() => window.UI.toast(t('focus.closeBlocked'), 'warn'));
        if (window.luma.focus.onMedia) {
          window.luma.focus.onMedia(({ status }) => this.onMedia(status));
        }
      }

      const btn = document.getElementById('lock-giveup');
      const fill = document.getElementById('giveup-fill');
      const dialog = document.getElementById('lock-confirm');
      const cancel = document.getElementById('lock-continue');
      const confirm = document.getElementById('lock-confirm-exit');
      let holdStart = 0;
      let raf = null;

      this.cancelHold = () => {
        cancelAnimationFrame(raf);
        holdStart = 0;
        fill.style.width = '0%';
      };

      btn.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.preventDefault();
        this.cancelHold();
        holdStart = performance.now();
        const step = () => {
          if (!holdStart) return;
          const pct = Math.min(100, ((performance.now() - holdStart) / 3000) * 100);
          fill.style.width = pct + '%';
          if (pct >= 100) {
            this.cancelHold();
            this.giveUp();
            return;
          }
          raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      });
      for (const event of ['pointerup', 'pointerleave', 'pointercancel']) {
        btn.addEventListener(event, this.cancelHold);
      }

      btn.addEventListener('click', (e) => {
        // 键盘和辅助技术激活按钮时 detail 为 0；指针短按不能绕过长按保护。
        if (e.detail !== 0 || !this.active || this.releasing || dialog.open) return;
        this.cancelHold();
        btn.focus();
        dialog.showModal();
      });
      cancel.addEventListener('click', () => dialog.close());
      confirm.addEventListener('click', () => this.giveUp());
      el.addEventListener('keydown', (e) => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
        if (e.key !== 'Tab') return;
        const first = dialog.open ? cancel : btn;
        const last = dialog.open ? confirm : btn;
        if (e.target === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      });
    },

    setActive(active) {
      this.active = active;
      document.getElementById('lock').hidden = !active;
      document.body.classList.toggle('is-locked', active);
      for (const el of document.querySelectorAll('.shell, #titlebar, #shell-banner')) {
        el.inert = active;
      }
    },

    async start(minutes, task) {
      this.minutes = minutes;
      this.task = task || '';
      this.total = minutes * 60000;
      this.remaining = this.total;
      this.mediaReported = false;

      if (window.luma && window.luma.focus) {
        const res = await window.luma.focus.start({
          minutes,
          blockedApps: (window.Store.data.settings.blockApps || []).slice(),
          options: { pauseMedia: window.Store.data.settings.pauseMedia !== false },
        });
        if (!res || !res.ok) {
          window.UI.toast(t('focus.closeBlocked'), 'warn');
          return false;
        }
        this.total = res.totalMs;
      } else {
        // browser fallback: local countdown
        this.fallbackTimer = setInterval(() => {
          this.remaining = Math.max(0, this.remaining - 500);
          if (this.remaining <= 0) {
            clearInterval(this.fallbackTimer);
            this.finish(this.minutes);
          } else {
            this.paint();
          }
        }, 500);
        try {
          document.documentElement.requestFullscreen();
        } catch (e) {
          /* ignore */
        }
      }

      this.setActive(true);
      document.getElementById('lock-giveup').focus();
      document.getElementById('lock-task').textContent = this.task;
      const meta = document.getElementById('lock-meta');
      if (meta) {
        meta.textContent =
          window.Store.data.settings.pauseMedia === false ? t('focus.mediaOff') : '';
      }
      this.paint();
      return true;
    },

    /** Media status reported by the main process while locked. */
    onMedia(status) {
      const meta = document.getElementById('lock-meta');
      const map = {
        PAUSED: 'focus.mediaPaused',
        IDLE: 'focus.mediaIdle',
        NOSESSION: 'focus.mediaNone',
        UNAVAILABLE: 'focus.mediaUnavailable',
      };
      if (meta) meta.textContent = map[status] ? t(map[status]) : '';
      if (!this.mediaReported && status === 'PAUSED') {
        window.UI.toast(t('focus.mediaPaused'));
      }
      this.mediaReported = true;
    },

    paint() {
      const timeEl = document.getElementById('lock-time');
      const prog = document.getElementById('lock-progress');
      if (!timeEl) return;
      timeEl.textContent = window.UI.fmtClock(this.remaining / 1000);
      const ratio = this.total ? Math.max(0, Math.min(1, this.remaining / this.total)) : 0;
      prog.style.strokeDashoffset = `${C * (1 - ratio)}`;
      document.title = `${window.UI.fmtClock(this.remaining / 1000)} · BAIStudy`;
    },

    hide() {
      if (!this.active) return;
      this.cancelHold();
      document.getElementById('lock-confirm').close();
      this.setActive(false);
      this.remaining = 0;
      clearInterval(this.fallbackTimer);
      if (!document.getElementById('start-focus')) window.App.go('focus');
      document.getElementById('start-focus').focus();
      document.title = 'BAIStudy';
      if (!window.luma) {
        try {
          if (document.fullscreenElement) document.exitFullscreen();
        } catch (e) {
          /* ignore */
        }
      }
    },

    finish(minutes) {
      const mins = Math.max(1, Math.round(minutes || this.minutes));
      const task = this.task;
      this.hide();
      window.Store.logFocus(mins, task, true);
      if (window.Store.data.settings.sound) window.chime && window.chime();
      window.UI.modal({
        title: t('focus.done'),
        body: `<div class="empty-state" style="padding:14px 6px 4px">
            <span class="module__ic module__ic--sand" style="width:44px;height:44px;border-radius:14px">${icon('sparkle', 22)}</span>
            <strong style="font-size:15px">${t('focus.doneBody', { min: mins })}</strong>
            ${task ? `<p style="color:var(--ink-2)">${window.Luma.esc(task)}</p>` : ''}
          </div>`,
        actions: [
          {
            id: 'home',
            label: t('nav.home'),
            variant: 'soft',
            onClick: () => window.App.go('home'),
          },
          {
            id: 'ok',
            label: t('common.done'),
            variant: 'primary',
            onClick: () => window.App.go('focus'),
          },
        ],
      });
      window.App.refreshChrome();
    },

    async giveUp() {
      if (!this.active || this.releasing) return;
      this.releasing = true;
      try {
        // 主进程的 aborted 通知会清空剩余时间，先记下已用时长。
        const spent = Math.round(Math.max(0, this.total - this.remaining) / 60000);
        if (window.luma && window.luma.focus) await window.luma.focus.giveUp();
        this.hide();
        if (spent >= 1) window.Store.logFocus(spent, this.task, false);
        window.UI.toast(t('toast.giveUp'));
        window.App.refreshChrome();
      } finally {
        this.releasing = false;
      }
    },
  };

  window.FocusLock = Lock;
  window.APP_PRESETS = APPS;

  /* -------------------------------- view -------------------------------- */

  const view = {
    render(el, params) {
      const S = window.Store;
      const requested = Number(params?.minutes);
      const sessionLength = Number.isFinite(requested) && requested > 0;
      const wanted = sessionLength ? requested : S.data.settings.focusMinutes || 30;
      const mins = Math.max(1, Math.min(MAX_MINUTES, Math.round(wanted)));
      const blocked = S.data.settings.blockApps || [];
      const sessions = S.data.sessions.slice(0, 4);

      el.innerHTML = `
        <div class="page-head">
          <div>
            <h1>${t('focus.title')}</h1>
            <div class="sub">${t('focus.subtitle')}</div>
          </div>
        </div>

        <div class="focus-wrap">
          <div class="card ring-card">
            <div class="ring">
              <svg viewBox="0 0 260 260">
                <circle class="ring__track" cx="130" cy="130" r="112"></circle>
                <circle class="ring__value" cx="130" cy="130" r="112"
                  style="stroke-dasharray:${2 * Math.PI * 112};stroke-dashoffset:0"></circle>
              </svg>
              <div class="ring__center">
                <div>
                  <div class="ring__time" id="setup-time">${window.UI.fmtClock(mins * 60)}</div>
                  <div class="ring__label">${t('ring.focus')}</div>
                </div>
              </div>
            </div>

            <div class="stepper" id="focus-stepper">
              <button class="stepper__btn" data-step="-5" aria-label="minus">${icon('minus', 15)}</button>
              <div class="stepper__field">
                <input class="stepper__input" id="focus-minutes" type="number" min="1" max="${MAX_MINUTES}" value="${mins}" />
                <span class="stepper__unit">${t('common.min')}</span>
              </div>
              <button class="stepper__btn" data-step="5" aria-label="plus">${icon('plus', 15)}</button>
            </div>

            <div class="duration-row" id="durations">
              ${DURATIONS.map(
                (d) => `
                <button class="chip ${d === mins ? 'is-active' : ''}" data-min="${d}">
                  ${d}${d === 30 ? ` · ${t('focus.recommended')}` : ''}
                </button>`,
              ).join('')}
            </div>
            <p class="card__hint" style="margin-top:-8px">${t('focus.customLength')}</p>

            <div class="field" style="width:100%;max-width:380px;margin:0">
              <input class="input" id="focus-task" maxlength="80"
                placeholder="${t('focus.whatNowPlaceholder')}" />
            </div>

            <button class="btn btn--primary btn--block" id="start-focus" style="max-width:380px;height:44px;border-radius:13px">
              ${icon('lock', 16)} ${t('focus.start')}
            </button>
            <p class="card__hint" style="text-align:center">${t('focus.lockedNote')}</p>
          </div>

          <div class="stack">
            <div class="card">
              <div class="card__head"><span class="card__title">${t('focus.lockTitle')}</span></div>
              <div class="lock-list">
                <div class="lock-list__item">${icon('check', 15)} ${t('focus.lock1')}</div>
                <div class="lock-list__item">${icon('check', 15)} ${t('focus.lock2')}</div>
                <div class="lock-list__item">${icon('check', 15)} ${t('focus.lock3')}</div>
                ${S.data.settings.pauseMedia !== false ? `<div class="lock-list__item">${icon('check', 15)} ${t('settings.pauseMedia')}</div>` : ''}
              </div>
              <div style="height:16px"></div>
              <div class="card__head" style="margin-bottom:2px">
                <span class="card__title">${t('focus.blockApps')}</span>
                <span class="card__hint">${t('common.optional')}</span>
              </div>
              <div class="app-chips" id="app-chips">
                ${APPS.map(
                  (a) => `
                  <button class="app-chip ${blocked.includes(a.id) ? 'is-on' : ''}" data-app="${a.id}">
                    ${icon('check', 12, 'app-chip__tick')} ${a.label}
                  </button>`,
                ).join('')}
              </div>
              <p class="card__hint" style="margin-top:10px">${t('focus.blockHint')}</p>
            </div>

            <div class="card">
              <div class="card__head">
                <span class="card__title">${t('focus.recent')}</span>
                <span class="card__hint">${window.UI.fmtMinutes(S.focusMinutesTotal())} ${t('common.min')}</span>
              </div>
              ${
                sessions.length
                  ? sessions
                      .map(
                        (s) => `
                <div class="session-row">
                  <span class="session-row__time">${window.UI.fmtTime(s.endedAt)}</span>
                  <div class="session-row__body">
                    <div class="session-row__note">${window.Luma.esc(s.note || t('focus.title'))}</div>
                    <div class="session-row__min">${s.minutes} ${t('common.min')}${s.completed ? '' : ' · ' + t('focus.abortedTitle')}</div>
                  </div>
                </div>`,
                      )
                      .join('')
                  : `
                <div class="empty-state" style="padding:22px 8px"><p>${t('focus.noSessions')}</p></div>`
              }
            </div>
          </div>
        </div>
      `;

      const taskInput = el.querySelector('#focus-task');
      if (params?.deckId && params.deckId !== 'all') {
        taskInput.value = S.deckTitle(S.deck(params.deckId));
      }
      const minuteInput = el.querySelector('#focus-minutes');
      const paintMinutes = (value) => {
        const v = Math.max(1, Math.min(MAX_MINUTES, Math.round(Number(value)) || 30));
        minuteInput.value = String(v);
        el.querySelector('#setup-time').textContent = window.UI.fmtClock(v * 60);
        el.querySelectorAll('[data-min]').forEach((x) =>
          x.classList.toggle('is-active', Number(x.dataset.min) === v),
        );
        if (!sessionLength) {
          S.data.settings.focusMinutes = v;
          S.save();
        }
        return v;
      };
      minuteInput.addEventListener('change', () => paintMinutes(minuteInput.value));
      minuteInput.addEventListener('blur', () => paintMinutes(minuteInput.value));
      minuteInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          paintMinutes(minuteInput.value);
          minuteInput.blur();
        }
      });
      el.querySelectorAll('[data-step]').forEach((b) => {
        b.addEventListener('click', () =>
          paintMinutes((Number(minuteInput.value) || 30) + Number(b.dataset.step)),
        );
      });
      el.querySelectorAll('[data-min]').forEach((b) => {
        b.addEventListener('click', () => paintMinutes(Number(b.dataset.min)));
      });

      el.querySelectorAll('[data-app]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.dataset.app;
          const list = S.data.settings.blockApps || (S.data.settings.blockApps = []);
          const i = list.indexOf(id);
          if (i >= 0) list.splice(i, 1);
          else list.push(id);
          b.classList.toggle('is-on');
          S.save();
        });
      });

      const btn = el.querySelector('#start-focus');
      const start = async () => {
        if (!btn.isConnected || btn.disabled || Lock.active) return;
        const minutes = Math.max(
          1,
          Math.min(MAX_MINUTES, Math.round(Number(minuteInput.value)) || mins),
        );
        const task = taskInput.value.trim();
        btn.disabled = true;
        const ok = await Lock.start(minutes, task);
        btn.disabled = false;
        if (ok) document.getElementById('lock-hint').textContent = t('focus.lockedNote');
      };
      btn.addEventListener('click', start);
      taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') start();
      });

      if (params && params.start) {
        setTimeout(start, 180);
      }
    },
  };

  /* ------------------------------ manifest ------------------------------- */
  window.Luma.define({
    id: 'focus',
    group: 'practice',
    surface: 'nav',
    icon: 'timer',
    order: 10,
    status: 'live',
    phase: 1,
    homeCard: true,
    mount(el, ctx) {
      view.render(el, ctx.params);
    },
  });
})();
