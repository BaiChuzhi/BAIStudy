'use strict';

/** Settings — language, appearance, wallpaper, profile, focus defaults, data. */
(function () {
  const t = window.t;
  const icon = window.UI.icon;

  const THEMES = ['light', 'dark', 'system'];
  const MAX_MINUTES = 240;

  /** Read a user image, downscale it and return a compact JPEG data URL. */
  function readAsWallpaper(file, maxWidth, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('decode'));
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  const view = {
    render(el) {
      const S = window.Store;
      const s = S.data.settings;
      const apps = window.APP_PRESETS || [];
      const bg = s.background || { custom: '', name: '', dim: 0.58 };
      const minutes = Math.max(1, Math.min(MAX_MINUTES, Number(s.focusMinutes) || 30));

      el.innerHTML = `
        <div class="page-head">
          <div>
            <h1>${t('settings.title')}</h1>
            <div class="sub">${t('settings.subtitle')}</div>
          </div>
        </div>

        <div class="settings-grid">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('settings.language')}</span>
              <span class="card__hint">${t('settings.languageHint')}</span>
            </div>
            <div class="lang-cards">
              ${window.I18N.languages.map((l) => `
                <button class="lang-card ${s.lang === l.id ? 'is-active' : ''}" data-lang-set="${l.id}">
                  <strong>${l.native}</strong>
                  <span>${l.id === 'en' ? 'Default' : '简体中文'}</span>
                </button>`).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card__head"><span class="card__title">${t('settings.appearance')}</span></div>
            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.theme')}</div>
              </div>
              <div class="seg" id="theme-seg">
                ${THEMES.map((th) => `
                  <button class="seg__btn ${s.theme === th ? 'is-active' : ''}" data-theme-set="${th}">
                    ${t('settings.theme.' + th)}
                  </button>`).join('')}
              </div>
            </div>
            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.sound')}</div>
              </div>
              <button class="switch ${s.sound ? 'is-on' : ''}" id="sound-switch" aria-label="sound"></button>
            </div>

            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.background')}</div>
                <div class="set-row__hint">${t('settings.backgroundHint')}</div>
              </div>
              <div class="set-row__control" style="display:flex;align-items:center;gap:8px">
                <span class="bg-thumb" id="bg-thumb" style="background-image:${bg.custom ? `url("${bg.custom}")` : 'none'}"></span>
                <button class="btn btn--soft btn--sm" id="bg-pick">${icon('image', 14)} ${t('settings.backgroundPick')}</button>
                ${bg.custom ? `<button class="btn btn--ghost btn--sm" id="bg-reset">${t('settings.backgroundReset')}</button>` : ''}
              </div>
            </div>
            <input type="file" id="bg-file" accept="image/*" hidden />

            <div class="set-row" style="border:none">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.softness')}</div>
                <div class="set-row__hint">${t('settings.softnessHint')}</div>
              </div>
              <input class="range" id="bg-dim" type="range" min="20" max="92" step="1"
                value="${Math.round((typeof bg.dim === 'number' ? bg.dim : 0.58) * 100)}" />
            </div>
          </div>

          <div class="card">
            <div class="card__head"><span class="card__title">${t('settings.profile')}</span></div>
            <div class="set-row" style="border:none;padding-top:0">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.name')}</div>
              </div>
              <div class="set-row__control" style="width:240px">
                <input class="input" id="name-input" maxlength="24" value="${window.Luma.esc(S.data.profile.name || '')}"
                  placeholder="${t('settings.namePlaceholder')}" />
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><span class="card__title">${t('settings.focus')}</span></div>
            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.focusDefault')}</div>
                <div class="set-row__hint">${t('focus.customLength')}</div>
              </div>
              <div class="set-row__control">
                <div class="stepper" id="focus-stepper">
                  <button class="stepper__btn" data-focus-step="-5" aria-label="minus">${icon('minus', 15)}</button>
                  <div class="stepper__field">
                    <input class="stepper__input" id="focus-minutes" type="number" min="1" max="${MAX_MINUTES}" value="${minutes}" />
                    <span class="stepper__unit">${t('common.min')}</span>
                  </div>
                  <button class="stepper__btn" data-focus-step="5" aria-label="plus">${icon('plus', 15)}</button>
                </div>
              </div>
            </div>

            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.pauseMedia')}</div>
                <div class="set-row__hint">${t('settings.pauseMediaHint')}</div>
              </div>
              <button class="switch ${s.pauseMedia !== false ? 'is-on' : ''}" id="media-switch" aria-label="pause media"></button>
            </div>

            <div style="padding:14px 0 4px">
              <div class="set-row__title">${t('settings.focusApps')}</div>
              <div class="set-row__hint">${t('settings.focusAppsHint')}</div>
              <div class="app-chips" id="apps-chips">
                ${apps.map((a) => `
                  <button class="app-chip ${(s.blockApps || []).includes(a.id) ? 'is-on' : ''}" data-app-set="${a.id}">
                    ${icon('check', 12, 'app-chip__tick')} ${a.label}
                  </button>`).join('')}
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><span class="card__title">${t('settings.data')}</span></div>
            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.export')}</div>
                <div class="set-row__hint" id="data-path">${S.path || (window.luma ? '' : 'localStorage')}</div>
              </div>
              <button class="btn btn--soft btn--sm" id="export-btn">${icon('download', 14)} ${t('settings.export')}</button>
            </div>
            <div class="set-row" style="border:none">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.reset')}</div>
              </div>
              <button class="btn btn--ghost btn--sm" id="reset-btn" style="color:var(--clay)">${t('settings.reset')}</button>
            </div>
          </div>

          <div class="card card--flat">
            <div class="card__head">
              <span class="card__title">${t('settings.about')}</span>
              <span class="card__hint" id="version">v1.0.0</span>
            </div>
            <p class="modal__text">${t('settings.aboutBody')}</p>
            <div style="height:14px"></div>
            <div class="card__hint" style="line-height:1.9">
              <div>· ${t('settings.tip1')}</div>
              <div>· ${t('settings.tip2')}</div>
              <div>· ${t('settings.tip3')}</div>
            </div>
          </div>
        </div>
      `;

      /* ------------------------------ wiring ----------------------------- */

      el.querySelectorAll('[data-lang-set]').forEach((b) => {
        b.addEventListener('click', () => window.App.setLanguage(b.dataset.langSet));
      });

      el.querySelectorAll('[data-theme-set]').forEach((b) => {
        b.addEventListener('click', () => {
          window.Prefs.setAp('theme', b.dataset.themeSet);
          s.theme = b.dataset.themeSet;
          el.querySelectorAll('[data-theme-set]').forEach((x) => x.classList.toggle('is-active', x === b));
          window.UI.toast(t('toast.theme'));
        });
      });

      const sound = el.querySelector('#sound-switch');
      sound.addEventListener('click', () => {
        s.sound = !s.sound;
        sound.classList.toggle('is-on', s.sound);
        window.Store.save();
        if (s.sound) window.chime && window.chime();
      });

      /* --------------------------- wallpaper ---------------------------- */

      const fileInput = el.querySelector('#bg-file');
      el.querySelector('#bg-pick').addEventListener('click', () => fileInput.click());

      fileInput.addEventListener('change', async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        try {
          const dataUrl = await readAsWallpaper(file, 1920, 0.82);
          if (dataUrl.length > 3.4 * 1024 * 1024) {
            window.UI.toast(t('toast.bgTooBig'), 'warn');
            return;
          }
          s.background = {
            custom: dataUrl,
            name: file.name,
            dim: (s.background && typeof s.background.dim === 'number') ? s.background.dim : 0.58,
          };
          window.Store.save(true);
          window.App.applyWallpaper();
          window.App.render();
          window.UI.toast(t('toast.bgSet'));
        } catch (err) {
          window.UI.toast(t('toast.bgFailed'), 'warn');
        } finally {
          fileInput.value = '';
        }
      });

      const resetBtn = el.querySelector('#bg-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          s.background = { custom: '', name: '', dim: (s.background && s.background.dim) || 0.58 };
          window.Store.save(true);
          window.App.applyWallpaper();
          window.App.render();
          window.UI.toast(t('toast.bgReset'));
        });
      }

      const dim = el.querySelector('#bg-dim');
      let dimTimer = null;
      dim.addEventListener('input', () => {
        const value = Number(dim.value) / 100;
        s.background = Object.assign({ custom: '', name: '', dim: 0.58 }, s.background, { dim: value });
        document.getElementById('wallpaper').style.setProperty('--veil', String(value));
        clearTimeout(dimTimer);
        dimTimer = setTimeout(() => window.Store.save(), 300);
      });

      /* ----------------------------- profile ---------------------------- */

      const name = el.querySelector('#name-input');
      let nameTimer = null;
      name.addEventListener('input', () => {
        clearTimeout(nameTimer);
        nameTimer = setTimeout(() => {
          window.Store.data.profile.name = name.value.trim();
          window.Store.save();
          window.App.refreshChrome();
        }, 400);
      });

      /* ------------------------------ focus ----------------------------- */

      const minuteInput = el.querySelector('#focus-minutes');
      const commitMinutes = (raw) => {
        let value = Math.round(Number(raw));
        if (!Number.isFinite(value)) value = 30;
        value = Math.max(1, Math.min(MAX_MINUTES, value));
        minuteInput.value = String(value);
        s.focusMinutes = value;
        window.Store.save();
      };
      minuteInput.addEventListener('change', () => commitMinutes(minuteInput.value));
      minuteInput.addEventListener('blur', () => commitMinutes(minuteInput.value));
      minuteInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { commitMinutes(minuteInput.value); minuteInput.blur(); }
      });
      el.querySelectorAll('[data-focus-step]').forEach((b) => {
        b.addEventListener('click', () => {
          commitMinutes((Number(minuteInput.value) || 30) + Number(b.dataset.focusStep));
        });
      });

      const mediaSwitch = el.querySelector('#media-switch');
      mediaSwitch.addEventListener('click', () => {
        s.pauseMedia = s.pauseMedia === false;
        mediaSwitch.classList.toggle('is-on', s.pauseMedia !== false);
        window.Store.save();
      });

      el.querySelectorAll('[data-app-set]').forEach((b) => {
        b.addEventListener('click', () => {
          const list = s.blockApps || (s.blockApps = []);
          const i = list.indexOf(b.dataset.appSet);
          if (i >= 0) list.splice(i, 1); else list.push(b.dataset.appSet);
          b.classList.toggle('is-on');
          window.Store.save();
        });
      });

      /* ------------------------------- data ----------------------------- */

      el.querySelector('#export-btn').addEventListener('click', () => {
        const blob = new Blob([window.Store.exportJSON()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `luma-study-${stamp}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        window.UI.toast(t('toast.exported'));
      });

      el.querySelector('#reset-btn').addEventListener('click', async () => {
        const ok = await window.UI.confirm(t('settings.reset'), t('settings.resetBody'), t('common.reset'));
        if (!ok) return;
        window.Store.reset();
        window.App.applyWallpaper();
        window.UI.toast(t('toast.reset'));
        window.App.go('home');
      });

      if (window.luma && window.luma.app) {
        window.luma.app.info().then((info) => {
          const v = document.getElementById('version');
          if (v && info) v.textContent = 'v' + info.version;
        });
      }
    },
  };

  /* ------------------------------ manifest ------------------------------- */
  window.Luma.define({
    id: 'settings',
    group: 'system',
    surface: 'footer',
    icon: 'gear',
    order: 0,
    status: 'live',
    phase: 1,
    capabilities: [],
    mount(el, ctx) { view.render(el, ctx.params); },
  });
})();
