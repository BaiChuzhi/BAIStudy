'use strict';

/**
 * Settings → 数据 → MySQL 镜像面板.
 *
 * Split out of `modules/settings/index.js` because it is the only part of that
 * page with an async lifecycle of its own: it asks the main process for the
 * connection status, re-renders in place, and can be in a "form open" state.
 *
 * The rules it follows:
 *   - the password never comes back from the main process. The field is empty
 *     with a "stored" hint; leaving it empty keeps the saved credential.
 *   - every failure is a code (`AUTH_FAILED`, `UNREACHABLE`, ...) that becomes
 *     a sentence here, never a driver message.
 *   - sync is manual by default; the switch only turns on the background push
 *     that fires after a save, debounced.
 */

(function () {
  const esc = (s) => window.Luma.esc(String(s == null ? '' : s));
  const onDesktop = Boolean(window.luma && window.luma.db);

  const state = { status: null, formOpen: false, busy: false, armed: false };
  let waitForSave = true;
  let sourceGeneration = 0;
  let sourceData = null;
  let timer = null;

  function sourceProtected() {
    const store = window.Store;
    return (
      !store || store.writeBlocked || !['ok', 'missing', 'recovered'].includes(store.loadState)
    );
  }

  function pushPaused() {
    return sourceProtected() || waitForSave || window.Store.saveState === 'error';
  }

  /* ------------------------------ pieces ------------------------------ */

  const ERR_LABEL = {
    NOT_CONFIGURED: 'db.err.notConfigured',
    AUTH_FAILED: 'db.err.auth',
    UNREACHABLE: 'db.err.unreachable',
    NO_DATABASE: 'db.err.noDatabase',
    SCHEMA_FAILED: 'db.err.schema',
    SYNC_FAILED: 'db.err.sync',
    SNAPSHOT_INTEGRITY: 'db.err.integrity',
    TLS_FAILED: 'db.err.tls',
    NO_CRYPTO: 'db.err.crypto',
    IPC_FAILED: 'db.err.ipc',
    WRITE_BLOCKED: 'db.pushPaused',
    FUTURE_SCHEMA: 'store.health.futureBody',
  };

  function reason(code, fallback) {
    const key = ERR_LABEL[code] || '';
    const text = key ? window.t(key) : '';
    return text && text !== key ? text : fallback || window.t('db.err.unknown');
  }

  function pill(s) {
    if (!s) return { cls: '', label: window.t('db.pill.loading') };
    if (!s.configured) return { cls: '', label: window.t('db.pill.off') };
    if (s.connected) return { cls: 'is-live', label: window.t('db.pill.ok') };
    return { cls: 'is-danger', label: window.t('db.pill.err') };
  }

  function fmtWhen(iso) {
    if (!iso) return window.t('db.never');
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return window.t('db.never');
    return new Intl.DateTimeFormat(window.I18N.locales(), {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d);
  }

  function field(id, label, value, opts) {
    const o = opts || {};
    return `
      <label class="db-field">
        <span class="db-field__label">${esc(label)}</span>
        <input class="input" id="${id}" type="${o.type || 'text'}"
          value="${esc(value)}" ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ''}
          ${o.autocomplete ? `autocomplete="${o.autocomplete}"` : ''}
          ${o.numeric ? 'inputmode="numeric"' : ''} />
      </label>`;
  }

  function formHtml(s) {
    const tlsMode = s.tls === 'disabled' ? 'disabled' : 'required';
    return `
      <div class="db-form" ${state.formOpen ? '' : 'hidden'}>
        <div class="db-form__grid">
          ${field('db-host', window.t('db.host'), s.host, { placeholder: '127.0.0.1' })}
          ${field('db-port', window.t('db.port'), s.port, { numeric: true })}
          ${field('db-user', window.t('db.user'), s.user, { autocomplete: 'username' })}
          ${field('db-password', window.t('db.password'), '', {
            type: 'password',
            autocomplete: 'current-password',
            placeholder: s.hasPassword ? window.t('db.passwordKept') : '',
          })}
          ${field('db-database', window.t('db.database'), s.database, { placeholder: 'bai_study' })}
          <label class="db-field">
            <span class="db-field__label">${esc(window.t('db.tls'))}</span>
            <select class="input" id="db-tls">
              <option value="required" ${tlsMode === 'required' ? 'selected' : ''}>${esc(window.t('db.tlsRequired'))}</option>
              <option value="disabled" ${tlsMode === 'disabled' ? 'selected' : ''}>${esc(window.t('db.tlsDisabled'))}</option>
            </select>
          </label>
        </div>
        <div class="set-row__hint" id="db-tls-warning" ${tlsMode === 'disabled' ? '' : 'hidden'}>
          ${esc(window.t('db.tlsPlaintextWarning'))}
        </div>
        <div class="db-form__actions">
          <button class="btn btn--soft btn--sm" data-db="test">${window.t('db.test')}</button>
          <button class="btn btn--primary btn--sm" data-db="save">${window.t('db.save')}</button>
          <button class="btn btn--ghost btn--sm" data-db="toggle-form">${window.t('db.cancel')}</button>
        </div>
        <div class="set-row__hint">${window.t('db.formHint')}</div>
      </div>`;
  }

  function bodyHtml(s) {
    if (!onDesktop) {
      return `<div class="set-row__hint">${window.t('db.desktopOnly')}</div>`;
    }
    const p = pill(s);
    const paused = pushPaused();
    const readOnly = sourceProtected();
    const target = s.configured
      ? `<span class="db-target">${esc(s.user)}@${esc(s.host)}:${esc(s.port)} / ${esc(s.database)}</span>`
      : `<span class="db-target is-muted">${window.t('db.notSet')}</span>`;

    const counts =
      s.counts && s.counts.ok
        ? `<span class="db-counts">${window.t('db.mirrored', {
            cards: s.counts.cards,
            decks: s.counts.decks,
          })}</span>`
        : '';

    const note = s.error
      ? `<div class="set-row__hint is-blocked">${esc(reason(s.code, s.error))}</div>`
      : '';

    return `
      <div class="set-row">
        <div class="set-row__text">
          <div class="set-row__title">${window.t('db.target')}</div>
          <div class="set-row__hint">${target}</div>
          ${note}
        </div>
        <div class="set-row__control">
          <span class="pill ${p.cls}">${esc(p.label)}</span>
        </div>
      </div>

      ${formHtml(s)}

      <div class="set-row">
        <div class="set-row__text">
          <div class="set-row__title">${window.t('db.auto')}</div>
          <div class="set-row__hint">${window.t('db.autoHint')}</div>
        </div>
        <button class="switch ${s.autoSync ? 'is-on' : ''}" data-db="auto"
          aria-label="${window.t('db.auto')}" ${s.configured && !readOnly ? '' : 'disabled'}></button>
      </div>

      <div class="set-row">
        <div class="set-row__text">
          <div class="set-row__title">${window.t('db.sync')}</div>
          <div class="set-row__hint">${window.t('db.lastSync', { when: fmtWhen(s.lastSyncAt) })} ${counts}</div>
          ${paused && s.configured ? `<div class="set-row__hint is-blocked">${window.t('db.pushPaused')}</div>` : ''}
        </div>
        <div class="set-row__control" style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn--soft btn--sm" data-db="sync" ${s.configured && !paused ? '' : 'disabled'}>
            ${window.t('db.sync')}
          </button>
          <button class="btn btn--ghost btn--sm ${state.armed ? 'is-blocked' : ''}" data-db="restore"
            ${s.configured ? '' : 'disabled'}>
            ${window.t(readOnly ? 'db.pullOnly' : state.armed ? 'db.restoreConfirm' : 'db.restore')}
          </button>
          ${
            s.configured
              ? `<button class="btn btn--ghost btn--sm" data-db="toggle-form">${window.t('db.edit')}</button>`
              : ''
          }
        </div>
      </div>

      <div class="set-row set-row--divided">
        <div class="set-row__text">
          <div class="set-row__hint">${window.t('db.fileHint')}</div>
          <div class="set-row__hint set-row__hint--file">${esc(s.file || '')}</div>
        </div>
      </div>`;
  }

  /* ------------------------------ actions ----------------------------- */

  function readForm(card) {
    const val = (id) => {
      const el = card.querySelector('#' + id);
      return el ? el.value : '';
    };
    return {
      host: val('db-host').trim(),
      port: Number(val('db-port')) || 3306,
      user: val('db-user').trim(),
      password: val('db-password'),
      database: val('db-database').trim(),
      tls: val('db-tls') === 'disabled' ? 'disabled' : 'required',
    };
  }

  function busy(card, on) {
    state.busy = on;
    if (on) {
      card.querySelectorAll('button[data-db]').forEach((b) => {
        b.disabled = true;
      });
    } else {
      paint(card); // 按实际权限恢复按钮，而不是一律启用。
    }
  }

  async function call(fn, card, okText) {
    if (state.busy) return;
    busy(card, true);
    try {
      const res = await fn();
      if (res && res.ok === false) {
        window.UI.toast(reason(res.code, res.error), 'warn');
      } else if (okText) {
        window.UI.toast(okText);
      }
      return res;
    } catch (err) {
      window.UI.toast(reason(err && err.code, err && err.message), 'warn');
      return null;
    } finally {
      busy(card, false);
      await refresh(card);
    }
  }

  /* ------------------------------- bind ------------------------------- */

  async function refresh(card) {
    const generation = sourceGeneration;
    state.status = await window.luma.db.status();
    if (generation === sourceGeneration && !waitForSave && !state.status?.pushRevision) {
      pausePush();
    }
    paint(card);
  }

  function paint(card) {
    const s = state.status || {};
    card.innerHTML =
      `<div class="card__head"><span class="card__title">${window.t('settings.db')}</span></div>` +
      bodyHtml(s);
  }

  function bind(card) {
    if (!card) return;
    if (!onDesktop) {
      paint(card);
      return;
    }

    // Choosing plaintext has to say so before anything is saved: the warning
    // is the only thing standing between a mis-click and a silent downgrade.
    card.addEventListener('change', (e) => {
      if (!e.target || e.target.id !== 'db-tls') return;
      const warn = card.querySelector('#db-tls-warning');
      if (warn) warn.hidden = e.target.value !== 'disabled';
    });

    card.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-db]');
      if (!btn || btn.disabled || state.busy) return;
      const act = btn.dataset.db;
      if (act === 'toggle-form') {
        state.formOpen = !state.formOpen;
        state.armed = false;
        paint(card);
        return;
      }

      if (act === 'auto') {
        if (sourceProtected()) return;
        const next = !(state.status && state.status.autoSync);
        await call(() => window.luma.db.save({ autoSync: next }), card, window.t('db.autoSaved'));
        return;
      }

      if (act === 'test') {
        const res = await call(() => window.luma.db.test(readForm(card)), card);
        if (res && res.ok) {
          window.UI.toast(window.t('db.testOk', { version: res.version }));
          if (!res.databaseExists) window.UI.toast(window.t('db.willCreate'), 'warn');
        }
        return;
      }

      if (act === 'save') {
        await call(() => window.luma.db.save(readForm(card)), card, window.t('db.saved'));
        state.formOpen = false;
        paint(card);
        return;
      }

      if (act === 'sync') {
        if (pushPaused()) return;
        const res = await call(() => window.luma.db.sync(), card, null);
        if (res && res.ok) {
          window.UI.toast(
            res.skipped
              ? window.t('db.unchanged')
              : window.t('db.synced', { cards: res.cards, decks: res.decks }),
          );
        }
        return;
      }

      if (act === 'restore') {
        const readOnly = sourceProtected();
        const generation = sourceGeneration;
        if (!readOnly && !state.armed) {
          state.armed = true;
          paint(card);
          setTimeout(() => {
            if (!state.armed) return;
            state.armed = false;
            paint(card);
          }, 6000);
          return;
        }
        state.armed = false;
        const res = await call(() => window.luma.db.pull(), card, null);
        if (res && res.ok && res.data) {
          // 一旦确认时或等待拉取时的来源失效，这次操作只读，不能当成 reset。
          if (readOnly || sourceProtected() || generation !== sourceGeneration) {
            const when = fmtWhen(res.meta?.createdAt);
            window.UI.toast(window.t('db.pulledOnly', { when }));
            return;
          }
          pausePush();
          const saved = await window.luma.store.save(res.data);
          if (saved?.ok === true) {
            window.UI.toast(window.t('db.restored'));
            setTimeout(() => window.location.reload(), 600);
          } else {
            window.UI.toast(window.t('db.restoreFailed'), 'warn');
          }
        }
      }
    });

    refresh(card);
  }

  /**
   * The background push. Registered once, whether or not the settings page is
   * open: the user turned the switch on, not the page.
   */
  function showPushState(wait, repaint = false) {
    if (waitForSave === wait && !repaint) return;
    waitForSave = wait;
    const card = document.getElementById('db-card');
    if (card && !state.busy) paint(card);
  }

  function cancelPending() {
    clearTimeout(timer);
    timer = null;
    return ++sourceGeneration; // 已进入 await 的回调也会失效。
  }

  function pausePush() {
    cancelPending();
    sourceData = window.Store?.data;
    state.armed = false;
    showPushState(true, true);
  }

  function queueAutoPush() {
    // reset 也发 store:saved，但会换掉整个 data；要等新对象的下一次普通保存。
    if (sourceProtected() || window.Store.saveState !== 'ok' || sourceData !== window.Store.data) {
      pausePush();
      return;
    }
    const generation = cancelPending();
    showPushState(false);
    timer = setTimeout(async () => {
      if (generation !== sourceGeneration || pushPaused()) return;
      try {
        const s = await window.luma.db.status();
        if (generation !== sourceGeneration || pushPaused() || !s.configured || !s.autoSync) return;
        if (!s.pushRevision) return pausePush();
        await window.luma.db.sync(undefined, { revision: s.pushRevision });
      } catch (err) {
        /* 后台连接失败不弹窗，设置页会显示状态。 */
      }
    }, 20000);
  }

  if (onDesktop && window.Luma && window.Luma.bus && window.Luma.bus.on) {
    window.Luma.bus.on('store:loaded', pausePush);
    window.Luma.bus.on('store:save-error', pausePush);
    window.Luma.bus.on('store:saved', queueAutoPush);
  }

  window.SettingsDb = { bind, paint, cardHtml: () => '<div class="card" id="db-card"></div>' };
})();
