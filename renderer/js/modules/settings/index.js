'use strict';

/** Settings — language, appearance, wallpaper, profile, focus defaults, data. */
(function () {
  const t = window.t;
  const icon = window.UI.icon;

  const THEMES = ['light', 'dark', 'system'];
  const MAX_MINUTES = 240;

  /** The last path segment of a file path. */
  const fileName = (p) =>
    String(p || '')
      .split(/[\\/]/)
      .pop();

  /** A file size in the unit the reader expects. */
  function fmtBytes(n) {
    const bytes = Number(n) || 0;
    const num = (v) =>
      new Intl.NumberFormat(window.I18N.locales(), { maximumFractionDigits: 1 }).format(v);
    if (bytes < 1024) return num(bytes) + ' B';
    if (bytes < 1024 * 1024) return num(bytes / 1024) + ' KB';
    return num(bytes / 1024 / 1024) + ' MB';
  }

  /**
   * The save-health row.
   *
   * `Store.recovery` is the one source of truth for the state of the save
   * file, and the shell banner draws from the same object — so the two can
   * never disagree about what happened to the data.
   */
  function healthInfo() {
    const rec = (window.Store && window.Store.recovery) || { status: 'ok' };
    const t = window.t;
    const KNOWN = ['ok', 'missing', 'recovered', 'corrupt', 'future', 'error'];
    const status = KNOWN.includes(rec.status) ? rec.status : 'ok';
    const pill = {
      ok: 'is-live',
      missing: '',
      recovered: 'is-warn',
      corrupt: 'is-danger',
      future: 'is-danger',
      error: 'is-danger',
    }[status];

    let body = t('store.health.hintOk');
    let file = '';
    if (status === 'missing') {
      body = t('store.health.hintMissing');
    } else if (status === 'recovered') {
      body = t('store.health.recoveredBody');
      file = rec.recoveredFrom
        ? t('store.health.recoveredFile', {
            file: window.App.files.pathButton(
              rec.recoveredFrom,
              fileName(rec.recoveredFrom),
              t('store.health.showItemLabel', { file: fileName(rec.recoveredFrom) }),
            ),
          })
        : '';
    } else if (status === 'corrupt') {
      body = t('store.health.corruptBody');
      file = rec.corruptPath
        ? t('store.health.corruptFile', {
            file: window.App.files.pathButton(
              rec.corruptPath,
              rec.corruptPath,
              t('store.health.showItemLabel', { file: rec.corruptPath }),
            ),
          })
        : '';
    } else if (status === 'future') {
      body = t('store.health.futureBody');
    } else if (status === 'error') {
      body = t('store.health.errorBody', { error: rec.error || 'unknown error' });
    }
    if (rec.code === 'ARCHIVE_FAILED') {
      return {
        status,
        pill,
        body: t('store.archiveFailed'),
        file: '',
        label: t('store.health.notRestoredTitle'),
      };
    }
    return { status, pill, body, file, label: t('store.health.status.' + status) };
  }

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
    render(el, params) {
      const S = window.Store;
      const s = S.data.settings;
      const apps = window.APP_PRESETS || [];
      const bg = s.background || { custom: '', name: '', dim: 0.58 };
      const minutes = Math.max(1, Math.min(MAX_MINUTES, Number(s.focusMinutes) || 30));
      const health = healthInfo();
      // A save from a newer build must not be overwritten by an older backup,
      // so the list says so instead of offering a button that destroys data.
      const protectedHint =
        health.status === 'future'
          ? `<div class="set-row__hint backup-row__meta is-blocked">${t('store.backups.protected')}</div>`
          : '';

      el.innerHTML = `
        <div class="page-head">
          <div>
            <h1>${t('settings.title')}</h1>
            <div class="sub">${t('settings.subtitle')}</div>
          </div>
        </div>

        <div class="settings-grid">
          <div class="card" id="academy-preferences" style="grid-column:1/-1">
            <div class="card__head"><span class="card__title">${t('world.title')}</span></div>
            ${Object.entries(window.Academy.options)
              .map(
                ([
                  key,
                  values,
                ]) => `<div class="set-row"><div class="set-row__text"><div class="set-row__title" id="world-label-${key}">${t('world.' + key)}</div></div>
            <div class="seg" role="group" aria-labelledby="world-label-${key}">${values.map((v) => `<button type="button" data-world-pref="${key}" value="${v}" class="seg__btn ${window.Academy.preferences()[key] === v ? 'is-active' : ''}" aria-pressed="${window.Academy.preferences()[key] === v}">${t('world.' + v)}</button>`).join('')}</div></div>`,
              )
              .join('')}
            <div class="set-row__hint">${t('world.hint')}</div>
          </div>
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('settings.language')}</span>
              <span class="card__hint">${t('settings.languageHint')}</span>
            </div>
            <div class="lang-cards">
              ${window.I18N.languages
                .map(
                  (l) => `
                <button class="lang-card ${s.lang === l.id ? 'is-active' : ''}" data-lang-set="${l.id}">
                  <strong>${l.native}</strong>
                  <span>${l.id === 'en' ? 'Default' : '简体中文'}</span>
                </button>`,
                )
                .join('')}
            </div>
          </div>

          <div class="card">
            <div class="card__head"><span class="card__title">${t('settings.appearance')}</span></div>
            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.theme')}</div>
              </div>
              <div class="seg" id="theme-seg">
                ${THEMES.map(
                  (th) => `
                  <button class="seg__btn ${s.theme === th ? 'is-active' : ''}" data-theme-set="${th}">
                    ${t('settings.theme.' + th)}
                  </button>`,
                ).join('')}
              </div>
            </div>
            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.sound')}</div>
              </div>
              <button class="switch ${s.sound ? 'is-on' : ''}" id="sound-switch" aria-label="${t('settings.soundAria')}"></button>
            </div>

            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.background')}</div>
                <div class="set-row__hint">${t('settings.backgroundHint')}</div>
              </div>
              <div class="set-row__control" style="display:flex;align-items:center;gap:8px">
                <span class="bg-thumb" id="bg-thumb" style="background-image:url('${bg.custom || '../assets/img/wallpaper-glass.jpg'}')"></span>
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
                  <button class="stepper__btn" data-focus-step="-5" aria-label="${t('common.minus')}">${icon('minus', 15)}</button>
                  <div class="stepper__field">
                    <input class="stepper__input" id="focus-minutes" type="number" min="1" max="${MAX_MINUTES}" value="${minutes}" />
                    <span class="stepper__unit">${t('common.min')}</span>
                  </div>
                  <button class="stepper__btn" data-focus-step="5" aria-label="${t('common.plus')}">${icon('plus', 15)}</button>
                </div>
              </div>
            </div>

            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.pauseMedia')}</div>
                <div class="set-row__hint">${t('settings.pauseMediaHint')}</div>
              </div>
              <button class="switch ${s.pauseMedia !== false ? 'is-on' : ''}" id="media-switch" aria-label="${t('settings.pauseMediaAria')}"></button>
            </div>

            <div style="padding:14px 0 4px">
              <div class="set-row__title">${t('settings.focusApps')}</div>
              <div class="set-row__hint">${t('settings.focusAppsHint')}</div>
              <div class="app-chips" id="apps-chips">
                ${apps
                  .map(
                    (a) => `
                  <button class="app-chip ${(s.blockApps || []).includes(a.id) ? 'is-on' : ''}" data-app-set="${a.id}">
                    ${icon('check', 12, 'app-chip__tick')} ${a.label}
                  </button>`,
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <!-- The panel itself grew a page of its own: it now sits under
               Profile, next to the medal wall. Settings keeps the signpost so
               nobody has to guess where their colours went. -->
          <div class="card" id="personalization">
            <div class="card__head">
              <span class="card__title">${t('settings.personalization')}</span>
              <span class="card__hint">${t('settings.personalizationMoved')}</span>
            </div>
            <button class="btn btn--soft" data-open-profile>
              ${icon('palette', 16)} ${t('settings.openProfile')}
            </button>
          </div>

          <div class="card">
            <div class="card__head"><span class="card__title">${t('settings.data')}</span></div>
            <div class="set-row" id="store-health">
              <div class="set-row__text">
                <div class="set-row__title">${t('store.health.title')}</div>
                <div class="set-row__hint">${window.Luma.esc(health.body)}</div>
                ${health.file ? `<div class="set-row__hint set-row__hint--file">${health.file}</div>` : ''}
              </div>
              <div class="set-row__control">
                <span class="pill ${health.pill}">${window.Luma.esc(health.label)}</span>
              </div>
            </div>
            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.store')}</div>
                <div class="set-row__hint set-row__hint--file" id="data-path">${window.Luma.esc(S.path || (window.luma ? '' : 'localStorage'))}</div>
              </div>
            </div>
            <div class="set-row">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.export')}</div>
              </div>
              <button class="btn btn--soft btn--sm" id="export-btn" ${health.status === 'future' ? 'disabled' : ''}>${icon('download', 14)} ${t('settings.export')}</button>
            </div>

            <div class="backups" id="store-backups">
              <div class="backups__head">
                <span class="set-row__title">${t('store.backups.title')}</span>
                <button class="btn btn--ghost btn--sm" id="backups-refresh">${icon('refresh', 14)} ${t('store.backups.refresh')}</button>
              </div>
              <div class="set-row__hint">${t('store.backups.hint')}</div>
              ${protectedHint}
              <div class="backups__list" id="backups-list">
                <div class="empty-state"><p>${t('store.backups.loading')}</p></div>
              </div>
            </div>

            <div class="set-row set-row--divided">
              <div class="set-row__text">
                <div class="set-row__title">${t('settings.reset')}</div>
              </div>
              <button class="btn btn--ghost btn--sm" id="reset-btn" style="color:var(--clay)" ${health.status === 'future' ? 'disabled' : ''}>${t('settings.reset')}</button>
            </div>
          </div>

          ${window.SettingsDb ? window.SettingsDb.cardHtml() : ''}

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

      // The MySQL panel owns its own async lifecycle: it paints a shell here
      // and fills it once the main process answers with the connection status.
      if (window.SettingsDb) window.SettingsDb.bind(el.querySelector('#db-card'));

      // The personalisation panel owns its own tabs and re-renders itself; the
      // container is the only thing Settings has to provide.
      const profileBtn = el.querySelector('[data-open-profile]');
      if (profileBtn) {
        profileBtn.addEventListener('click', () => window.App.go('profile', { tab: 'studio' }));
      }

      // The paths in the health row (the damaged file, the backup it came
      // from) are buttons: they ask the shell to locate the file in the
      // file manager.
      el.querySelectorAll('[data-show-item]').forEach((btn) => {
        btn.addEventListener('click', () => window.App.files.showItem(btn.dataset.showItem));
      });

      el.querySelectorAll('[data-world-pref]').forEach((b) => {
        b.onclick = () => {
          const key = b.dataset.worldPref;
          if (!window.Academy.options[key]?.includes(b.value)) return;
          s.academy = { ...window.Academy.preferences(), [key]: b.value };
          el.querySelectorAll(`[data-world-pref="${key}"]`).forEach((x) => {
            x.classList.toggle('is-active', x === b);
            x.setAttribute('aria-pressed', String(x === b));
          });
          window.Store.save(true);
        };
      });
      el.querySelectorAll('[data-lang-set]').forEach((b) => {
        b.addEventListener('click', () => window.App.setLanguage(b.dataset.langSet));
      });

      el.querySelectorAll('[data-theme-set]').forEach((b) => {
        b.addEventListener('click', () => {
          window.Prefs.setAp('theme', b.dataset.themeSet);
          s.theme = b.dataset.themeSet;
          el.querySelectorAll('[data-theme-set]').forEach((x) =>
            x.classList.toggle('is-active', x === b),
          );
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
            dim: s.background && typeof s.background.dim === 'number' ? s.background.dim : 0.58,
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
        s.background = Object.assign({ custom: '', name: '', dim: 0.58 }, s.background, {
          dim: value,
        });
        // Go through applyWallpaper: the veil is theme-scaled for the shipped
        // wallpaper, so writing --veil directly would fight it while dragging.
        window.App.applyWallpaper();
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
        if (e.key === 'Enter') {
          commitMinutes(minuteInput.value);
          minuteInput.blur();
        }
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
          if (i >= 0) list.splice(i, 1);
          else list.push(b.dataset.appSet);
          b.classList.toggle('is-on');
          window.Store.save();
        });
      });

      /* ----------------------------- backups ----------------------------- */

      /**
       * Put one candidate back as the current save.
       *
       * The main process writes the file and keeps the backup itself, so the
       * user can still change their mind. After a successful restore the
       * store is loaded again — that is the only way the shell and this
       * page learn about the new state.
       */
      const restoreBackup = async (item, btn) => {
        const ok = await window.UI.confirm(
          t('store.backups.restoreConfirm'),
          t('store.backups.restoreBody', { file: fileName(item.path) }),
          t('store.backups.restore'),
        );
        if (!ok) return;
        btn.disabled = true;

        let res = null;
        try {
          res = await window.Store.restoreBackup(item.path);
        } catch (err) {
          res = { ok: false, error: String(err && err.message) };
        }
        if (!res || res.ok !== true) {
          if (res && res.code === 'ARCHIVE_FAILED') {
            window.App.refreshSaveBanner();
            window.App.render();
            return;
          }
          window.UI.toast(
            t('store.backups.restoreFail', { error: (res && res.error) || 'unknown error' }),
            'warn',
          );
          btn.disabled = false;
          return;
        }

        // The file on disk changed, so every layer that cached the old
        // state has to ask again: the store, the language, the look and the
        // save-health strip in the shell.
        await window.Store.load();
        window.I18N.setLang(window.Store.data.settings.lang || 'en');
        window.App.applyTheme();
        window.App.applyWallpaper();
        window.App.refreshSaveBanner();
        window.UI.toast(t('store.backups.restoreOk', { file: fileName(item.path) }));
        window.App.render();
      };

      /**
       * The files a user could put back. The list comes from the main
       * process through the preload bridge (store:backups) — nothing here
       * touches the disk.
       */
      const backupsHost = el.querySelector('#backups-list');

      /**
       * One candidate row: what the file is, how big it is and whether it
       * can be put back.
       */
      const backupRow = (b, i) => {
        const kind =
          b.kind === 'primary'
            ? t('store.backups.kindPrimary')
            : b.kind === 'corrupt'
              ? t('store.backups.kindCorrupt')
              : t('store.backups.kindBackup', { n: b.index });
        // "Cannot be parsed" and "belongs to a newer build" are different
        // problems with different answers, so the row says which one it is.
        const incompatible = b.code === 'FUTURE_SCHEMA';
        const label = b.valid ? kind : incompatible ? t('store.backups.incompatible') : kind;
        const pill = b.kind === 'corrupt' ? 'is-danger' : b.valid ? 'is-live' : 'is-warn';
        // The live save is not a candidate — restoring it would be a no-op.
        // A save from a newer build is deliberately left alone: putting an
        // older backup over it would destroy data this build cannot read.
        const canRestore = b.kind !== 'primary' && b.valid && health.status !== 'future';
        const meta = t('store.backups.meta', {
          size: fmtBytes(b.size),
          time: window.UI.fmtTime(b.mtime),
        });
        const blockedNote = b.valid ? '' : ` · ${t('store.backups.unusable')}`;
        const restoreBtn = canRestore
          ? `<button class="btn btn--soft btn--sm" data-restore="${i}">${icon('refresh', 14)} ${t('store.backups.restore')}</button>`
          : '';
        return `
            <div class="backup-row">
              <div class="backup-row__text">
                <div class="backup-row__name">
                  <span class="backup-row__file" title="${window.Luma.esc(b.path)}">${window.Luma.esc(fileName(b.path))}</span>
                  <span class="pill ${pill}">${window.Luma.esc(label)}</span>
                </div>
                <div class="backup-row__meta">${window.Luma.esc(meta + blockedNote)}</div>
              </div>
              ${restoreBtn}
            </div>`;
      };

      const renderBackups = (list) => {
        if (!backupsHost) return;
        if (!list.length) {
          backupsHost.innerHTML = `<div class="empty-state"><p>${t('store.backups.empty')}</p></div>`;
          return;
        }
        backupsHost.innerHTML = list.map(backupRow).join('');

        backupsHost.querySelectorAll('[data-restore]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const item = list[Number(btn.dataset.restore)];
            if (item) restoreBackup(item, btn);
          });
        });
      };

      const loadBackups = async () => {
        if (!backupsHost) return;
        backupsHost.innerHTML = `<div class="empty-state"><p>${t('store.backups.loading')}</p></div>`;
        let list = [];
        try {
          list = await window.Store.backups();
        } catch (err) {
          list = [];
        }
        renderBackups(Array.isArray(list) ? list : []);
      };

      const refreshBtn = el.querySelector('#backups-refresh');
      if (refreshBtn) refreshBtn.addEventListener('click', () => loadBackups());
      loadBackups();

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
        /*
         * `store:reset` is a whole-save overwrite: the main process writes
         * the snapshot it is handed and knows nothing about the user's
         * intent. The snapshot is assembled on the renderer side (the
         * domain layer), the main process only overwrites.
         *
         * That makes this channel the right tool for "start over" and the
         * wrong tool for anything smaller. A future "update only this
         * slice" must NOT reuse `store:reset`: it is a bare full-save
         * snapshot, so every small change would rewrite the whole save.
         * A slice update belongs in its own channel (ADR-001).
         *
         * In a protected state the reset is the only way out, so the
         * dialog has to describe what it really does: overwrite a damaged
         * file with the factory seed. "Your decks will be deleted" would
         * be a lie — in this state they were never loaded.
         */
        const damaged = window.Store.loadState === 'corrupt' || window.Store.writeBlocked === true;
        const archive = window.Store.corruptPath || '';
        const body = damaged
          ? archive
            ? t('settings.resetBodyDamaged', {
                file: `<span class="path-inline">${window.Luma.esc(archive)}</span>`,
              })
            : t('settings.resetBodyDamagedNoFile')
          : t('settings.resetBody');

        const ok = await window.UI.confirm(
          damaged ? t('settings.resetDamagedTitle') : t('settings.reset'),
          body,
          t('common.reset'),
        );
        if (!ok) return;

        // The reset is a write: in the protected state it can be refused.
        // Wait for the answer instead of announcing a success that may not
        // have happened.
        //
        // `lastSaveError` is read before the reset so that a stale error
        // from an earlier failure cannot be blamed on this one.
        const errorBefore = window.Store.lastSaveError || '';
        const done = await window.Store.reset();
        if (!done) {
          // The file on disk is untouched. Read it back, so the window shows
          // the disk again rather than a half-reset state, and say plainly
          // that nothing was cleared.
          //
          // The reason is shown only when it provably belongs to this reset
          // — that is, when the store changed it while the reset ran.
          // `Store.reset()` reduces the main process answer to a boolean
          // (`bridge.reset(data).then((res) => Boolean(res && res.ok))`),
          // so the error and the code do not reach this layer today, and the
          // preload bridge is frozen, so they cannot be intercepted here
          // either. Once the store keeps `res.error` in `lastSaveError`, the
          // real reason shows up here without another change.
          const errorAfter = window.Store.lastSaveError || '';
          const reason = errorAfter && errorAfter !== errorBefore ? errorAfter : '';
          await window.Store.load();
          window.App.applyWallpaper();
          window.App.refreshSaveBanner();
          window.UI.toast(
            reason ? t('toast.resetFailed', { error: reason }) : t('toast.resetFailedNoReason'),
            'warn',
          );
          return;
        }
        window.App.applyWallpaper();
        window.App.refreshSaveBanner();
        window.UI.toast(t('toast.reset'));
        window.App.go('home');
      });

      if (window.luma && window.luma.app) {
        window.luma.app.info().then((info) => {
          const v = document.getElementById('version');
          if (v && info) v.textContent = 'v' + info.version;
        });
      }

      /* -------------------- deep link from the shell banner --------------- */

      // The shell banner sends the user here when the save needs attention:
      // "backups" for a damaged save, "health" for the rest. The highlight
      // is one-shot per visit — a language switch re-renders this view and
      // must not scroll away from whatever the user is reading.
      if (params && params.focus && params.focus !== lastFocus) {
        lastFocus = params.focus;
        const target = el.querySelector(
          params.focus === 'backups' ? '#store-backups' : '#store-health',
        );
        if (target) {
          target.scrollIntoView({ block: 'center' });
          target.classList.add('is-highlight');
          setTimeout(() => target.classList.remove('is-highlight'), 1800);
        }
      }
    },
  };

  /* ------------------------------ manifest ------------------------------- */

  /** The deep-link target the shell banner used the last time. */
  let lastFocus = '';

  window.Luma.define({
    id: 'settings',
    group: 'system',
    surface: 'footer',
    icon: 'gear',
    order: 0,
    status: 'live',
    phase: 1,
    capabilities: [],
    mount(el, ctx) {
      view.render(el, ctx.params);
    },
    unmount() {
      lastFocus = '';
    },
  });
})();
