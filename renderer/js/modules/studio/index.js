'use strict';

/**
 * studio — the customisation page.
 *
 * Three tabs, all rendered from the schema in `domain/prefs.js`:
 *   Look    — background, accent, radius, density, motion, theme
 *   Modes   — per learning-mode defaults (micro length, challenge timer …)
 *   Scenes  — ready-made combinations, one click
 *
 * Boundaries: this module only writes preferences; it applies nothing itself
 * because Prefs owns the CSS variables. Modules read their own prefs when they
 * mount, so a change here takes effect the next time you open that module.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const P = window.Prefs;

  const st = { tab: 'look' };

  const lang = () => window.I18N.lang;

  function prefLabel(entry) {
    return entry[lang() === 'zh' ? 'zh' : 'en'] || entry.id;
  }

  /* ------------------------------ appearance ------------------------------ */

  function swatchBg(id, active) {
    const preset = P.BACKGROUNDS.find((b) => b.id === id);
    return `
      <button class="sw ${active ? 'is-active' : ''}" data-ap="bg" data-val="${id}" title="${prefLabel(preset)}">
        <span class="sw__chip" style="background:${preset.light}"></span>
        <span class="sw__label">${prefLabel(preset)}</span>
      </button>`;
  }

  function swatchAccent(id, active) {
    const preset = P.ACCENTS.find((a) => a.id === id);
    return `
      <button class="sw sw--accent ${active ? 'is-active' : ''}" data-ap="accent" data-val="${id}" title="${prefLabel(preset)}">
        <span class="sw__dot" style="background:${preset.hex}"></span>
        <span class="sw__label">${prefLabel(preset)}</span>
      </button>`;
  }

  function segRow(key, options, value, labelFor) {
    return `
      <div class="seg seg--wide" data-seg="${key}">
        ${options
          .map(
            (o) => `
          <button class="seg__btn ${String(value) === String(o) ? 'is-active' : ''}" data-ap="${key}" data-val="${o}">
            ${labelFor ? labelFor(o) : o}
          </button>`,
          )
          .join('')}
      </div>`;
  }

  function lookTab() {
    const bg = P.ap('bg');
    const solid = Boolean(P.ap('solidBg'));
    const accent = P.ap('accent');
    const theme = P.ap('theme');

    return `
      <div class="studio-grid">
        <div class="card">
          <div class="card__head">
            <span class="card__title">${t('studio.bgTitle')}</span>
            <span class="card__hint">${t('studio.bgHint')}</span>
          </div>
          <div class="studio-row is-switch">
            <span class="studio-row__label">${t('ap.solidBg')}</span>
            <button class="switch ${solid ? 'is-on' : ''}" id="solid-bg" role="switch"
              aria-checked="${solid}" aria-label="${t('ap.solidBg')}"></button>
          </div>
          <p class="studio-note studio-note--inline">${t(solid ? 'studio.bgSolidHint' : 'studio.bgGlassHint')}</p>
          <div class="bg-gate ${solid ? '' : 'is-off'}"${solid ? '' : ' aria-hidden="true"'}>
            <div class="sw-row">
              ${P.BACKGROUNDS.map((b) => swatchBg(b.id, bg === b.id)).join('')}
              <button class="sw ${bg === 'custom' ? 'is-active' : ''}" data-ap="bg" data-val="custom" title="${t('studio.custom')}">
                <span class="sw__chip sw__chip--custom" style="background:${P.ap('bgCustom')}"></span>
                <span class="sw__label">${t('studio.custom')}</span>
              </button>
            </div>
            <div class="studio-color ${bg === 'custom' ? '' : 'is-dim'}">
              <input type="color" id="bg-color" value="${P.ap('bgCustom')}" aria-label="${t('ap.bgCustom')}" />
              <input class="input studio-hex" id="bg-hex" maxlength="7" value="${P.ap('bgCustom')}" />
              <span class="card__hint">${t('studio.hexHint')}</span>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card__head">
            <span class="card__title">${t('studio.accentTitle')}</span>
            <span class="card__hint">${t('studio.accentHint')}</span>
          </div>
          <div class="sw-row">
            ${P.ACCENTS.map((a) => swatchAccent(a.id, accent === a.id)).join('')}
            <button class="sw sw--accent ${accent === 'custom' ? 'is-active' : ''}" data-ap="accent" data-val="custom" title="${t('studio.custom')}">
              <span class="sw__dot" style="background:${P.ap('accentCustom')}"></span>
              <span class="sw__label">${t('studio.custom')}</span>
            </button>
          </div>
          <div class="studio-color ${accent === 'custom' ? '' : 'is-dim'}">
            <input type="color" id="accent-color" value="${P.ap('accentCustom')}" aria-label="${t('ap.accentCustom')}" />
            <input class="input studio-hex" id="accent-hex" maxlength="7" value="${P.ap('accentCustom')}" />
            <span class="card__hint">${t('studio.accentHexHint')}</span>
          </div>
        </div>

        <div class="card">
          <div class="card__head"><span class="card__title">${t('studio.shapeTitle')}</span></div>

          <div class="studio-row">
            <span class="studio-row__label">${t('ap.theme')}</span>
            ${segRow('theme', ['light', 'dark', 'system'], theme, (o) => t('ap.theme.' + o))}
          </div>
          <div class="studio-row">
            <span class="studio-row__label">${t('ap.radius')}</span>
            ${segRow('radius', ['soft', 'round', 'crisp'], P.ap('radius'), (o) => t('ap.radius.' + o))}
          </div>
          <div class="studio-row">
            <span class="studio-row__label">${t('ap.density')}</span>
            ${segRow('density', ['comfortable', 'compact'], P.ap('density'), (o) => t('ap.density.' + o))}
          </div>
          <div class="studio-row">
            <span class="studio-row__label">${t('ap.motion')}</span>
            ${segRow('motion', ['full', 'reduced'], P.ap('motion'), (o) => t('ap.motion.' + o))}
          </div>
          <button class="btn btn--soft btn--sm" id="studio-reset-look" style="margin-top:6px">
            ${icon('refresh', 13)} ${t('studio.resetLook')}
          </button>
        </div>

        <div class="card studio-preview-card">
          <div class="card__head">
            <span class="card__title">${t('studio.preview')}</span>
            <span class="card__hint">${t('studio.previewHint')}</span>
          </div>
          <div class="studio-preview">
            <div class="studio-preview__card">
              <div class="studio-preview__title">${t('studio.previewCard')}</div>
              <div class="studio-preview__row">
                <span class="pill is-live">${t('hub.status.live')}</span>
                <span class="pill">${t('hub.status.beta')}</span>
              </div>
              <div class="mastery-track"><div class="mastery-fill" style="width:62%"></div></div>
              <div class="studio-preview__actions">
                <button class="btn btn--primary btn--sm" tabindex="-1">${t('common.start')}</button>
                <button class="btn btn--soft btn--sm" tabindex="-1">${t('common.back')}</button>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  /* -------------------------------- modes --------------------------------- */

  function optionLabel(moduleId, item, value) {
    if (moduleId === 'blended' && item.key === 'rounds' && Number(value) === 0)
      return t('pref.blend.auto');
    if (moduleId === 'media' && item.key === 'mode') return t('media.' + value);
    if (moduleId === 'media' && item.key === 'speed') return value + '×';
    if (item.unit)
      return `${value} ${item.unit === 'min' || item.unit === 'cards' ? t('pref.unit.' + item.unit) : item.unit}`;
    return String(value);
  }

  function control(moduleId, item) {
    const value = P.mod(moduleId, item.key);
    if (item.type === 'choice') {
      return `
        <div class="chips">
          ${item.options
            .map(
              (o) => `
            <button class="chip ${String(value) === String(o) ? 'is-active' : ''}"
              data-pref="${moduleId}" data-key="${item.key}" data-val="${o}">${optionLabel(moduleId, item, o)}</button>`,
            )
            .join('')}
        </div>`;
    }
    if (item.type === 'toggle') {
      return `<button class="switch ${value ? 'is-on' : ''}" data-toggle="${moduleId}" data-key="${item.key}" aria-label="${t(item.label)}"></button>`;
    }
    return `
      <div class="stepper" data-num="${moduleId}:${item.key}">
        <button class="stepper__btn" data-step="${-item.step}">${icon('minus', 13)}</button>
        <div class="stepper__field">
          <input class="stepper__input" type="number" value="${value}" min="${item.min}" max="${item.max}" step="${item.step}" />
          <span class="stepper__unit">${item.unit === 'min' ? t('common.min') : item.unit || ''}</span>
        </div>
        <button class="stepper__btn" data-step="${item.step}">${icon('plus', 13)}</button>
      </div>`;
  }

  function modesTab() {
    const cards = Object.keys(P.MODULES)
      .map((id) => {
        const def = P.MODULES[id];
        return `
        <div class="card studio-module">
          <div class="card__head">
            <span class="card__title">${icon(def.icon, 15)} ${t(def.label)}</span>
            <button class="linkbtn" data-reset-mod="${id}">${t('studio.resetModule')}</button>
          </div>
          ${def.items
            .map((item) => {
              const isSwitch = item.type === 'toggle';
              return `
              <div class="studio-row ${isSwitch ? 'is-switch' : ''}">
                <span class="studio-row__label">${t(item.label)}</span>
                ${control(id, item)}
              </div>`;
            })
            .join('')}
        </div>`;
      })
      .join('');

    return `
      <p class="studio-note">${t('studio.learnHint')}</p>
      <div class="studio-modes">${cards}</div>`;
  }

  /* -------------------------------- scenes -------------------------------- */

  function scenesTab() {
    return `
      <p class="studio-note">${t('studio.sceneHint')}</p>
      <div class="studio-scenes">
        ${P.SCENES.map((s) => {
          const bg = P.BACKGROUNDS.find((b) => b.id === s.bg);
          const accent = P.ACCENTS.find((a) => a.id === s.accent);
          const active =
            P.ap('bg') === s.bg && P.ap('accent') === s.accent && P.ap('radius') === s.radius;
          return `
            <button class="scene ${active ? 'is-active' : ''}" data-scene-apply="${s.id}">
              <span class="scene__canvas" style="background:${bg.light}">
                <span class="scene__card" style="border-radius:${P.RADII[s.radius].md}px">
                  <span class="scene__hd">
                    <i style="background:${accent.hex}"></i>
                    <span class="scene__t"></span>
                  </span>
                  <span class="scene__r"></span>
                  <span class="scene__r scene__r--short"></span>
                  <span class="scene__track"><span style="width:62%;background:${accent.hex}"></span></span>
                  <span class="scene__b" style="background:${accent.hex}"></span>
                </span>
              </span>
              <span class="scene__name">${s[lang() === 'zh' ? 'zh' : 'en']}</span>
              <span class="scene__meta">${prefLabel(bg)} · ${prefLabel(accent)}</span>
            </button>`;
        }).join('')}
      </div>
      <div class="studio-scene-foot">
        <button class="btn btn--soft" id="studio-reset-all">${icon('refresh', 14)} ${t('studio.resetAll')}</button>
        <span class="card__hint">${t('studio.resetAllHint')}</span>
      </div>`;
  }

  /* --------------------------------- view --------------------------------- */

  const tabsHtml = () => `
    <div class="seg" id="studio-tabs">
      <button class="seg__btn ${st.tab === 'look' ? 'is-active' : ''}" data-tab="look">${t('studio.tabLook')}</button>
      <button class="seg__btn ${st.tab === 'modes' ? 'is-active' : ''}" data-tab="modes">${t('studio.tabModes')}</button>
      <button class="seg__btn ${st.tab === 'scenes' ? 'is-active' : ''}" data-tab="scenes">${t('studio.tabScenes')}</button>
    </div>`;

  /**
   * @param {HTMLElement} el
   * @param {{compact?: boolean}} [opts] compact drops the page header, which is
   *   what Settings needs when it embeds this panel in a card.
   */
  function render(el, opts) {
    const compact = Boolean(opts && opts.compact);
    const body = st.tab === 'look' ? lookTab() : st.tab === 'modes' ? modesTab() : scenesTab();
    el.innerHTML = compact
      ? `<section class="studio studio--embed">${tabsHtml()}${body}</section>`
      : `<section class="studio">
          <div class="page-head">
            <div>
              <div class="eyebrow">${t('studio.eyebrow')}</div>
              <h1>${t('studio.title')}</h1>
              <div class="sub">${t('studio.subtitle')}</div>
            </div>
            ${tabsHtml()}
          </div>
          ${body}
        </section>`;
    bind(el, opts);
  }

  function bind(el, opts) {
    el.querySelector('#studio-tabs').onclick = (e) => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      st.tab = b.dataset.tab;
      render(el, opts);
    };

    // solid background gates the colour swatches below it
    const solidBtn = el.querySelector('#solid-bg');
    if (solidBtn) {
      solidBtn.onclick = () => {
        P.setAp('solidBg', !P.ap('solidBg'));
        render(el);
        window.UI.toast(t('studio.applied'));
      };
    }

    // appearance chips
    el.querySelectorAll('[data-ap]').forEach((b) => {
      b.onclick = () => {
        const key = b.dataset.ap;
        const raw = b.dataset.val;
        let value = raw;
        if (key === 'theme' && raw !== 'light' && raw !== 'dark' && raw !== 'system') value = raw;
        P.setAp(key, value);
        render(el);
        window.UI.toast(t('studio.applied'));
      };
    });

    // custom colours: live preview while dragging, persist on change
    const bindColor = (inputId, hexId, key, swatchSelector) => {
      const input = el.querySelector(inputId);
      const hexInput = el.querySelector(hexId);
      if (!input) return;
      const commit = (value) => {
        if (!/^#[0-9a-f]{6}$/i.test(value)) return;
        P.setAp(key, value);
        P.setAp(key === 'bgCustom' ? 'bg' : 'accent', 'custom');
      };
      input.oninput = () => {
        P.previewAp(key, input.value); // live: rewrites the CSS variables
        if (hexInput) hexInput.value = input.value;
        document.querySelectorAll(swatchSelector).forEach((n) => {
          n.style.background = input.value;
        });
      };
      input.onchange = () => {
        commit(input.value);
        render(el);
      };
      if (hexInput) {
        hexInput.onchange = () => {
          const v = hexInput.value.trim();
          if (!/^#[0-9a-f]{6}$/i.test(v)) {
            hexInput.value = P.ap(key);
            return;
          }
          commit(v);
          render(el);
        };
      }
    };
    bindColor('#bg-color', '#bg-hex', 'bgCustom', '.sw__chip--custom');
    bindColor(
      '#accent-color',
      '#accent-hex',
      'accentCustom',
      '.sw--accent[data-val="custom"] .sw__dot',
    );

    const resetLook = el.querySelector('#studio-reset-look');
    if (resetLook) {
      resetLook.onclick = () => {
        P.resetAppearance();
        render(el);
        window.UI.toast(t('studio.resetDone'));
      };
    }

    // per-mode controls
    el.querySelectorAll('[data-pref]').forEach((b) => {
      b.onclick = () => {
        const mod = b.dataset.pref;
        const key = b.dataset.key;
        const raw = b.dataset.val;
        const num = Number(raw);
        P.setMod(mod, key, raw !== '' && !Number.isNaN(num) && String(num) === raw ? num : raw);
        render(el);
      };
    });

    el.querySelectorAll('[data-toggle]').forEach((b) => {
      b.onclick = () => {
        const mod = b.dataset.toggle;
        const key = b.dataset.key;
        P.setMod(mod, key, !P.mod(mod, key));
        render(el);
      };
    });

    el.querySelectorAll('[data-num]').forEach((wrap) => {
      const [mod, key] = wrap.dataset.num.split(':');
      const item = P.MODULES[mod].items.find((x) => x.key === key);
      const input = wrap.querySelector('.stepper__input');
      const set = (v) => {
        const clamped = Math.min(
          item.max,
          Math.max(item.min, Math.round(Number(v) / item.step) * item.step),
        );
        P.setMod(mod, key, clamped);
        input.value = clamped;
      };
      wrap.querySelectorAll('[data-step]').forEach((b) => {
        b.onclick = () => set(P.mod(mod, key) + Number(b.dataset.step));
      });
      input.onchange = () => set(input.value);
    });

    el.querySelectorAll('[data-reset-mod]').forEach((b) => {
      b.onclick = () => {
        P.resetModules(b.dataset.resetMod);
        render(el);
        window.UI.toast(t('studio.resetDone'));
      };
    });

    el.querySelectorAll('[data-scene-apply]').forEach((b) => {
      b.onclick = () => {
        P.applyScene(b.dataset.sceneApply);
        render(el, opts);
        window.UI.toast(t('studio.applied'));
      };
    });

    const resetAll = el.querySelector('#studio-reset-all');
    if (resetAll) {
      resetAll.onclick = () => {
        window.UI.confirm(t('studio.resetAll'), t('studio.resetAllHint'), t('common.confirm')).then(
          (ok) => {
            if (!ok) return;
            P.resetAppearance();
            P.resetModules();
            render(el, opts);
            window.UI.toast(t('studio.resetDone'));
          },
        );
      };
    }
  }

  /* ------------------------------ manifest ------------------------------- */

  /**
   * Settings embeds this panel; the old route stays registered (hidden) so a
   * deep link or a bookmark still lands somewhere real instead of 404-ing
   * into Home.
   */
  window.StudioView = { render };

  window.Luma.define({
    id: 'studio',
    group: 'system',
    surface: 'hidden',
    icon: 'palette',
    order: 5,
    status: 'live',
    phase: 2,
    capabilities: [],
    mount(el) {
      render(el, {});
    },
    unmount() {},
  });
})();
