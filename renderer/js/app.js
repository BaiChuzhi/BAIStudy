'use strict';

/**
 * App shell — thin layer over the module kernel.
 *
 * Responsibilities (and nothing more):
 *   1. mount/unmount modules through BAIStudy (one mounted at a time)
 *   2. render the grouped nav from the registry
 *   3. language / theme / wallpaper chrome
 *   4. onboarding
 *
 * Feature logic lives in renderer/js/modules/*; shared domain logic in
 * renderer/js/domain/*; cross-module utilities in renderer/js/core/*.
 */
(function () {
  const GROUP_CAPTIONS = ['learn', 'practice', 'reflect', 'system'];

  /** Ships with the app; used until the user picks a picture or goes solid. */
  const STOCK_WALLPAPER = '../assets/img/wallpaper-glass.jpg';

  const state = {
    route: 'home',
    params: {},
    current: null,
  };

  /** Last theme the brand mark was drawn for — the window icon only re-sends on a change. */
  let brandIconDark = null;

  /* --------------------------------- nav --------------------------------- */

  function navModules() {
    return window.Luma.list({ surface: 'nav' });
  }

  function renderNav() {
    const nav = document.getElementById('nav');
    const mods = navModules();
    let html = '';
    let lastGroup = null;
    for (const m of mods) {
      if (m.group !== lastGroup && GROUP_CAPTIONS.includes(m.group)) {
        lastGroup = m.group;
        html += `<div class="nav__caption">${window.t('nav.group.' + m.group)}</div>`;
      }
      const badge =
        typeof m.badge === 'function'
          ? `<span class="nav__badge" data-badge="${m.id}" hidden>0</span>`
          : '';
      html += `
        <button class="nav__item ${state.route === m.id ? 'is-active' : ''}" data-route="${m.id}">
          <span class="nav__ic">${window.UI.icon(m.icon, 19)}</span>
          <span class="nav__label">${window.t('nav.' + m.id)}</span>
          ${badge}
        </button>`;
    }
    nav.innerHTML = html;
    nav.querySelectorAll('[data-route]').forEach((b) => {
      b.addEventListener('click', () => App.go(b.dataset.route));
    });
    refreshBadges();
  }

  function refreshBadges() {
    for (const m of navModules()) {
      if (typeof m.badge !== 'function') continue;
      const badge = document.querySelector(`[data-badge="${m.id}"]`);
      if (!badge) continue;
      let n = 0;
      try {
        n = m.badge() || 0;
      } catch (e) {
        /* badge is best-effort */
      }
      badge.textContent = n > 99 ? '99+' : String(n);
      badge.hidden = n === 0;
    }
  }

  /* -------------------------------- chrome ------------------------------- */

  function bindChrome() {
    document.getElementById('academy-entry').onclick = () => window.Academy.open();
    document.querySelectorAll('[data-win]').forEach((b) => {
      b.addEventListener('click', () => {
        const action = b.dataset.win;
        if (!window.luma) {
          if (action === 'close') window.close();
          return;
        }
        if (action === 'minimize') window.luma.win.minimize();
        if (action === 'maximize') window.luma.win.maximize();
        if (action === 'close') window.luma.win.close();
      });
    });

    if (window.luma && window.luma.win) {
      window.luma.win.onState((max) => {
        const btn = document.querySelector('[data-win="maximize"]');
        if (!btn) return;
        btn.innerHTML = max
          ? '<svg width="10" height="10" viewBox="0 0 10 10"><rect x="2.5" y="0.5" width="7" height="7" fill="none" stroke="currentColor" stroke-width="1"/><path d="M7.5 2.5H0.5v7h7" fill="none" stroke="currentColor" stroke-width="1"/></svg>'
          : '<svg width="10" height="10" viewBox="0 0 10 10"><rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1"/></svg>';
      });
    }

    document.querySelectorAll('#lang-pill [data-lang]').forEach((b) => {
      b.addEventListener('click', () => App.setLanguage(b.dataset.lang));
    });

    document.querySelector('#nav-settings').addEventListener('click', () => App.go('settings'));

    const railButton = document.getElementById('rail-toggle');
    if (railButton) {
      setRail(false);
      railButton.addEventListener('click', () => setRail(!rail.collapsed));
    }

    // Ctrl+1..N jumps through the nav in registry order
    document.addEventListener('keydown', (e) => {
      if (document.getElementById('modal-root').classList.contains('is-open')) return;
      if (window.FocusLock && window.FocusLock.active) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const idx = Number(e.key) - 1;
      const mods = navModules();
      if (idx >= 0 && idx < mods.length) {
        e.preventDefault();
        App.go(mods[idx].id);
      }
    });
  }

  function syncLanguageChrome() {
    document.querySelectorAll('[data-i18n]').forEach((n) => {
      n.textContent = window.t(n.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((n) => {
      n.setAttribute('aria-label', window.t(n.dataset.i18nAria));
    });
    const tagline = document.getElementById('brand-tagline');
    if (tagline) tagline.textContent = window.t('app.tagline');

    document.querySelectorAll('#lang-pill [data-lang]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.lang === window.I18N.lang);
    });
    document.documentElement.setAttribute('lang', window.I18N.lang === 'zh' ? 'zh-CN' : 'en');
  }

  /* --------------------------- save health banner ---------------------- */

  /**
   * The persistent save-health strip.
   *
   * ADR-003 asks for a *visible* answer whenever the save file was damaged,
   * recovered or written by a newer build. A toast lives for 2.4 seconds: a
   * user who looked away at the wrong moment would never learn that their
   * save had been replaced by a backup — and a silent recovery is not a
   * recovery. So the shell keeps a strip above the content, built from
   * `Store.recovery` rather than from a one-off event, which means it also
   * survives a language switch and every module remount.
   *
   *   ok / missing   nothing to say
   *   recovered      warn, dismissible — the data is back, but say so
   *   corrupt        alert, not dismissible — writing is blocked
   *   future         alert, not dismissible — the save is from a newer build
   *   error          alert, not dismissible — the file could not be read
   */
  const BANNER_TONES = {
    recovered: { tone: 'warn', icon: 'refresh', role: 'status', live: 'polite', dismissible: true },
    corrupt: {
      tone: 'danger',
      icon: 'heartShield',
      role: 'alert',
      live: 'assertive',
      dismissible: false,
    },
    future: {
      tone: 'info',
      icon: 'download',
      role: 'alert',
      live: 'assertive',
      dismissible: false,
    },
    error: { tone: 'danger', icon: 'lock', role: 'alert', live: 'assertive', dismissible: false },
  };

  /** The status the user has closed — it stays closed until the state changes. */
  let bannerDismissed = '';

  const fileName = (p) =>
    String(p || '')
      .split(/[\\/]/)
      .pop();

  /* ------------------------------ file helpers ------------------------- */

  /**
   * Locating a file in the system file manager.
   *
   * The main process does the work (`shell.showItemInFolder`): it locates
   * and selects the file, it does not *open* it — a damaged save is the
   * user's own data and must not be handed to whatever program is
   * associated with it. The renderer only asks.
   *
   * The bridge is checked before the affordance is drawn: a button that
   * cannot do anything must not be shown.
   */
  const files = {
    /**
     * Where the bridge lives. The preload exposes it under `shell`; older
     * builds put `openExternal` under `app`, so both are checked.
     */
    bridge() {
      return (window.luma && window.luma.shell) || (window.luma && window.luma.app) || null;
    },

    canShowItem() {
      const bridge = files.bridge();
      return Boolean(bridge && typeof bridge.showItem === 'function');
    },

    showItem(path) {
      const bridge = files.bridge();
      if (!bridge || typeof bridge.showItem !== 'function') {
        window.UI.toast(window.t('store.health.showItemUnavailable'), 'warn');
        return;
      }
      const fail = (error) => {
        window.UI.toast(
          window.t('store.health.showItemFailed', {
            error: String(error || '') || window.t('common.unknownError'),
          }),
          'warn',
        );
      };
      try {
        Promise.resolve(bridge.showItem(path)).then(
          (res) => {
            if (!res || res.ok !== true) fail(res && res.error);
          },
          (err) => fail(err && err.message),
        );
      } catch (err) {
        fail(err && err.message);
      }
    },

    /**
     * A file path the user can act on.
     *
     * The path itself is the button — a path is what people expect to
     * click. It stays a real `<button>` so that it can be reached with the
     * keyboard, and it carries an aria-label that says what the click
     * does, because a bare path is opaque to a screen reader.
     */
    pathButton(path, text, label) {
      const target = String(path || '');
      if (!target || !files.canShowItem()) return window.Luma.esc(text || target);
      return `<button class="pathlink" type="button" data-show-item="${window.Luma.esc(target)}"
        title="${window.Luma.esc(target)}" aria-label="${window.Luma.esc(label || target)}">${window.Luma.esc(text || target)}</button>`;
    },
  };

  /** Wire the path buttons of a freshly drawn piece of markup. */
  function bindPathLinks(root) {
    if (!root) return;
    root.querySelectorAll('[data-show-item]').forEach((btn) => {
      btn.addEventListener('click', () => files.showItem(btn.dataset.showItem));
    });
  }

  /** The copy for one status: a title, a sentence, an optional file line. */
  function bannerCopy(rec) {
    const t = window.t;
    if (rec.code === 'ARCHIVE_FAILED') {
      return {
        title: t('store.health.notRestoredTitle'),
        body: t('store.archiveFailed'),
        file: '',
      };
    }
    if (rec.status === 'recovered') {
      const from = rec.recoveredFrom || '';
      return {
        title: t('store.health.recoveredTitle'),
        body: t('store.health.recoveredBody'),
        file: from
          ? t('store.health.recoveredFile', {
              file: files.pathButton(
                from,
                fileName(from),
                t('store.health.showItemLabel', { file: fileName(from) }),
              ),
            })
          : '',
      };
    }
    if (rec.status === 'corrupt') {
      const path = rec.corruptPath || '';
      return {
        title: t('store.health.corruptTitle'),
        body: t('store.health.corruptBody'),
        file: path
          ? t('store.health.corruptFile', {
              file: files.pathButton(path, path, t('store.health.showItemLabel', { file: path })),
            })
          : '',
      };
    }
    if (rec.status === 'future') {
      return {
        title: t('store.health.futureTitle'),
        body: t('store.health.futureBody'),
        file: '',
      };
    }
    return {
      title: t('store.health.errorTitle'),
      body: t('store.health.errorBody', { error: rec.error || t('common.unknownError') }),
      file: '',
    };
  }

  /**
   * Draw the strip. Called after every load, after a restore and after a
   * language switch — never only once at boot, or the text would go stale.
   */
  function renderSaveBanner() {
    const host = document.getElementById('shell-banner');
    if (!host) return;
    const rec = (window.Store && window.Store.recovery) || { status: 'ok' };
    const spec = BANNER_TONES[rec.status];
    if (!spec || bannerDismissed === rec.status) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }

    const copy = bannerCopy(rec);
    // Only the two protected states offer a way forward; a damaged save needs
    // a restore, a newer one needs the data settings.
    const action =
      rec.status === 'corrupt'
        ? { label: window.t('store.health.actionRestore'), icon: 'refresh', focus: 'backups' }
        : { label: window.t('store.health.actionData'), icon: 'sliders', focus: 'health' };

    host.className = 'shell-banner shell-banner--' + spec.tone;
    host.setAttribute('role', spec.role);
    host.setAttribute('aria-live', spec.live);
    host.innerHTML = `
      <span class="shell-banner__ic">${window.UI.icon(spec.icon, 16)}</span>
      <div class="shell-banner__body">
        <div class="shell-banner__title">${window.Luma.esc(copy.title)}</div>
        <div class="shell-banner__text">${window.Luma.esc(copy.body)}</div>
        ${copy.file ? `<div class="shell-banner__file">${copy.file}</div>` : ''}
      </div>
      <div class="shell-banner__actions">
        <button class="btn btn--soft btn--sm" id="shell-banner-action">
          ${window.UI.icon(action.icon, 14)} ${window.Luma.esc(action.label)}
        </button>
        ${spec.dismissible ? `<button class="icon-btn" id="shell-banner-close" aria-label="${window.Luma.esc(window.t('store.health.dismiss'))}">${window.UI.icon('close', 16)}</button>` : ''}
      </div>`;
    host.hidden = false;

    bindPathLinks(host);

    const act = host.querySelector('#shell-banner-action');
    if (act) act.addEventListener('click', () => App.go('settings', { focus: action.focus }));
    const close = host.querySelector('#shell-banner-close');
    if (close) {
      close.addEventListener('click', () => {
        bannerDismissed = rec.status;
        renderSaveBanner();
      });
    }
  }

  /* ------------------------------ onboarding ----------------------------- */

  function onboardTexts() {
    const t = window.t;
    document.getElementById('onboard-title').textContent = t('onboarding.title');
    document.getElementById('onboard-sub').textContent = t('onboarding.subtitle');
    document.getElementById('onboard-lang-label').textContent = t('onboarding.lang');
    document.getElementById('onboard-name-label').textContent = t('onboarding.name');
    document.getElementById('onboard-name').placeholder = t('onboarding.namePlaceholder');
    document.getElementById('onboard-begin').textContent = t('onboarding.begin');
    document.getElementById('onboard-skip').textContent = t('onboarding.skip');
    document.querySelectorAll('#onboard-lang [data-lang]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.lang === window.I18N.lang);
    });
  }

  function showOnboarding() {
    const el = document.getElementById('onboarding');
    el.hidden = false;
    onboardTexts();

    document.querySelectorAll('#onboard-lang [data-lang]').forEach((b) => {
      b.addEventListener('click', () => {
        window.Store.data.settings.lang = b.dataset.lang;
        window.I18N.setLang(b.dataset.lang);
        window.Store.save(true);
        onboardTexts();
        syncLanguageChrome();
        renderNav();
      });
    });

    const finish = (skip) => {
      const name = document.getElementById('onboard-name').value.trim();
      window.Store.data.profile.name = skip ? window.Store.data.profile.name : name;
      window.Store.data.profile.onboarded = true;
      window.Store.save(true);
      el.hidden = true;
      window.Academy.boot();
      refreshBadges();
    };

    document.getElementById('onboard-begin').addEventListener('click', () => finish(false));
    document.getElementById('onboard-skip').addEventListener('click', () => finish(true));
    document.getElementById('onboard-name').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') finish(false);
    });
    setTimeout(() => document.getElementById('onboard-name').focus(), 400);
  }

  /* --------------------------------- app --------------------------------- */

  function buildCtx(params) {
    return {
      params: params || {},
      store: window.Store,
      srs: window.SRS,
      quiz: window.Quiz,
      catalog: window.Catalog,
      programs: window.Programs,
      ui: window.UI,
      t: window.t,
      bus: window.Luma.bus,
      go: (route, p) => App.go(route, p),
    };
  }

  /* ------------------------------ sidebar rail ---------------------------- */

  /**
   * Collapsed state of the left rail.
   *
   * Modules opened from the learn hub are content, not navigation: they get
   * the width back and the rail slides away. Anything that lives in the nav
   * (hub, home, settings…) opens it again, and the arrow on the edge toggles
   * it by hand at any time — including while a module is open.
   */
  const rail = { collapsed: false };

  function setRail(collapsed) {
    rail.collapsed = Boolean(collapsed);
    const shell = document.querySelector('.shell');
    if (shell) shell.classList.toggle('is-rail', rail.collapsed);
    const button = document.getElementById('rail-toggle');
    if (button) {
      const label = window.t(rail.collapsed ? 'shell.expandSidebar' : 'shell.collapseSidebar');
      button.setAttribute('aria-expanded', String(!rail.collapsed));
      button.setAttribute('aria-label', label);
      button.title = label;
    }
  }

  const App = {
    currentRoute: () => state.route,
    /**
     * The shell's file helpers — locating a file in the file manager.
     * Shared with the settings page, which shows the same paths.
     */
    files,

    /** Collapse or expand the left rail (the arrow calls this too). */
    setRail,
    railState: () => ({ collapsed: rail.collapsed }),

    go(route, params) {
      window.Academy.close();
      const mod = window.Luma.get(route) || window.Luma.get('home');
      if (state.current && state.current !== mod) {
        try {
          state.current.unmount();
        } catch (e) {
          console.error('[BAIStudy] unmount failed', e);
        }
        state.current = null;
      }
      state.route = mod.id;
      state.params = params || {};
      // A module reached from the hub takes the whole window. Pages that live
      // in the rail itself (nav items and the footer's Settings) keep it.
      const keepsRail = mod.surface === 'nav' || mod.surface === 'footer';
      setRail(!keepsRail);
      document.querySelectorAll('#nav [data-route]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.route === mod.id);
      });
      document.getElementById('nav-settings').classList.toggle('is-active', mod.id === 'settings');
      this.render();
      const main = document.getElementById('main');
      if (main) main.scrollTop = 0;
    },

    render() {
      const el = document.getElementById('view');
      const mod = window.Luma.get(state.route) || window.Luma.get('home');
      el.innerHTML = '';
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
      try {
        mod.mount(el, buildCtx(state.params));
        state.current = mod;
      } catch (err) {
        console.error('[BAIStudy] mount failed for ' + mod.id, err);
        el.innerHTML = `<div class="empty-state"><strong>Module error</strong><p>${window.Luma.esc(err.message)}</p></div>`;
      }
      refreshBadges();
    },

    refreshChrome() {
      refreshBadges();
    },

    /**
     * Redraw the save-health strip. The settings page calls this after a
     * restore or a reset, when the store state has changed underneath.
     */
    refreshSaveBanner() {
      renderSaveBanner();
    },

    /**
     * Appearance is owned by domain/prefs.js: it writes the theme attribute
     * *and* the colour tokens derived from the chosen background/accent.
     * Keeping the theme switch here without the tokens would leave a dark
     * attribute on light surfaces.
     */
    applyTheme() {
      window.Prefs.apply();
    },

    /**
     * Backdrop for the shell, welcome screen and lock screen.
     *
     * Three states, in priority order:
     *   1. "solid background" on  → no picture at all, Prefs owns the colour
     *   2. a picture picked in Settings → that picture, softened by the slider
     *   3. otherwise → the built-in glass wallpaper that ships with the app
     *
     * The stock wallpaper has a veil tuned per theme (the picture is very light,
     * so a dark UI needs a much heavier wash). The slider still scales it, with
     * its stock position 0.58 meaning "as designed".
     */
    applyWallpaper() {
      const bg = window.Store.data.settings.background || {};
      const solid = Boolean(window.Prefs && window.Prefs.ap('solidBg'));
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      const custom = solid ? '' : bg.custom || STOCK_WALLPAPER;
      const slider = typeof bg.dim === 'number' ? bg.dim : 0.58;
      const veil = solid
        ? 0
        : bg.custom
          ? slider
          : Math.min(0.95, Math.max(0, (dark ? 0.84 : 0.3) * (slider / 0.58)));

      const layer = document.getElementById('wallpaper');
      const img = document.getElementById('wallpaper-img');
      if (layer && img) {
        layer.style.opacity = custom ? '1' : '0';
        layer.style.setProperty('--veil', String(veil));
        img.style.backgroundImage = custom ? `url("${custom}")` : 'none';
      }
      document.body.classList.toggle('has-wallpaper', Boolean(custom));
      // The stock picture is a composed scene (its own glass panel); blurring it
      // keeps the light and hue while stopping the panel edge from reading as
      // another UI surface. A user's photo keeps the light blur it had before.
      document.body.classList.toggle('wall-stock', Boolean(custom) && !bg.custom);

      const lockBg = document.getElementById('lock-bg');
      if (lockBg) lockBg.style.backgroundImage = custom ? `url("${custom}")` : '';
      const lock = document.getElementById('lock');
      if (lock) lock.classList.toggle('lock--custom', Boolean(custom));
      const onbBg = document.getElementById('onboard-bg');
      if (onbBg) onbBg.style.backgroundImage = custom ? `url("${custom}")` : '';
    },

    /**
     * Brand mark: day and night are two separate drawings, not a tint.
     *
     * The pale tile and the navy tile are different artwork, so CSS cannot
     * derive one from the other — the shell swaps the `src` on the same
     * `prefs:applied` beat the backdrop uses. Every element that carries a
     * `data-mark-day` / `data-mark-night` pair takes part, which keeps the
     * sidebar and the welcome card in step without naming them here.
     *
     * The window icon (taskbar, Alt-Tab) is a separate surface: it lives in the
     * main process, so the resolved theme is forwarded once per change.
     */
    applyBrandIcon(dark) {
      const key = dark ? 'night' : 'day';
      document.querySelectorAll(`[data-mark-${key}]`).forEach((el) => {
        const src = el.getAttribute(`data-mark-${key}`);
        if (src && el.getAttribute('src') !== src) el.setAttribute('src', src);
      });
      if (brandIconDark === dark) return;
      brandIconDark = dark;
      if (window.luma && window.luma.win && window.luma.win.setIcon) {
        window.luma.win.setIcon(dark);
      }
    },

    /**
     * Refresh the mounted module's text without remounting it.
     *
     * A language switch used to call render(), and render() mounts: the
     * dictation question the learner had half typed and the word the player
     * was on both went away, and a session in progress was saved again. A
     * module that can redraw its own text in place says so with relabel();
     * every other module still gets the full remount, so no page is ever left
     * half translated.
     */
    relabel() {
      const el = document.getElementById('view');
      const mod = window.Luma.get(state.route) || window.Luma.get('home');
      if (mod && typeof mod.relabel === 'function') {
        try {
          mod.relabel(el, buildCtx(state.params));
          refreshBadges();
          return;
        } catch (e) {
          console.error('[BAIStudy] relabel failed for ' + mod.id, e);
        }
      }
      this.render();
    },

    setLanguage(lang) {
      if (!lang || lang === window.I18N.lang) return;
      window.I18N.setLang(lang);
      window.Store.data.settings.lang = lang;
      window.Store.save(true);
      syncLanguageChrome();
      renderNav();
      renderSaveBanner();
      this.relabel();
      window.UI.toast(window.t('toast.lang'));
    },
  };

  window.App = App;

  /* --------------------------------- chime ------------------------------- */

  let audioCtx = null;
  window.chime = function chime() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      [660, 880].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now + i * 0.16);
        gain.gain.linearRampToValueAtTime(0.12, now + i * 0.16 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.9);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now + i * 0.16);
        osc.stop(now + i * 0.16 + 1);
      });
    } catch (e) {
      /* audio unavailable */
    }
  };

  /* --------------------------------- boot -------------------------------- */

  async function boot() {
    await window.Store.load();
    window.Programs.ensure(); // phase-2 state shape, one place
    window.Prefs.ensure(); // appearance + per-mode defaults
    window.Curriculum.ensure(); // imported material, lessons, session logs
    window.I18N.setLang(window.Store.data.settings.lang || 'en');
    App.applyTheme();
    App.applyWallpaper();
    App.applyBrandIcon(document.documentElement.getAttribute('data-theme') === 'dark');

    bindChrome();
    renderNav();
    syncLanguageChrome();
    renderSaveBanner();
    window.FocusLock.init();

    // Theme and "solid background" both change how the backdrop reads, and both
    // land as `prefs:applied` — re-derive the veil instead of duplicating rules.
    window.Luma.bus.on('prefs:applied', ({ dark }) => {
      App.applyWallpaper();
      App.applyBrandIcon(dark);
    });

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      if (window.Store.data.settings.theme === 'system') App.applyTheme();
    });

    if (!window.Store.data.profile.onboarded) {
      if (window.luma?.boot?.classicStart) App.go('home');
      showOnboarding();
    } else window.Academy.boot();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
