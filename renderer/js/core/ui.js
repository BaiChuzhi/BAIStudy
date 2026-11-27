'use strict';

/** Small UI toolkit: icons, toast, modal, formatters. */
(function () {
  const icons = {
    home: '<path d="M3.5 10.2 12 3.5l8.5 6.7"/><path d="M5.6 9.4V19a1.4 1.4 0 0 0 1.4 1.4h3.2v-4.6h3.6v4.6H17a1.4 1.4 0 0 0 1.4-1.4V9.4"/>',
    book: '<path d="M4 5.2A2 2 0 0 1 6 3.2h4.2A2.8 2.8 0 0 1 13 6v14a3.4 3.4 0 0 0-3-1.7H4z"/><path d="M20 5.2a2 2 0 0 0-2-2h-2.2A2.8 2.8 0 0 0 13 6v14a3.4 3.4 0 0 1 3-1.7h4z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9.5V13l2.4 1.8"/><path d="M9 2.6h6"/>',
    leaf: '<path d="M4.2 19.8c0-8 5-14 15.6-14 .6 8.4-4.4 14-11 14-2 0-3.4-.5-4.6 0z"/><path d="M9.5 15.2c1.8-3 4.4-5.4 7.5-7"/>',
    chart:
      '<path d="M4 19.4h16"/><rect x="6" y="11" width="3.2" height="6" rx="1.2"/><rect x="11.2" y="7.4" width="3.2" height="9.6" rx="1.2"/><rect x="16.4" y="13" width="3.2" height="4" rx="1.2"/>',
    gear: '<circle cx="12" cy="12" r="3.1"/><path d="M12 2.8v2.1M12 19.1v2.1M4.5 12H2.4M21.6 12h-2.1M6.7 6.7 5.2 5.2M18.8 18.8l-1.5-1.5M17.3 6.7l1.5-1.5M5.2 18.8l1.5-1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    minimize: '<path d="M4.8 12h14.4"/>',
    maximize: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    restore:
      '<rect x="7.5" y="4.5" width="12" height="12" rx="2"/><path d="M16.5 19.5h-9a3 3 0 0 1-3-3v-9"/>',
    check: '<path d="M5 12.8l4.4 4.4L19 6.6"/>',
    arrowRight: '<path d="M4.5 12h14.5M13.5 6.5 19 12l-5.5 5.5"/>',
    arrowLeft: '<path d="M19.5 12H5M10.5 6.5 5 12l5.5 5.5"/>',
    play: '<path d="M8.4 5.6 18 12l-9.6 6.4z"/>',
    pause: '<path d="M9 5.5v13M15 5.5v13"/>',
    flame:
      '<path d="M12 3.2c.4 3.4 4.6 5.2 4.6 9.4A4.7 4.7 0 0 1 12 17.4 4.7 4.7 0 0 1 7.4 12.6c0-2 1.2-3.2 1.8-4.2.6 1.2 1.4 1.6 2 .8.6-.9-.4-3 .8-6z"/>',
    trash:
      '<path d="M4.8 7h14.4M9.6 7V5.2A1.2 1.2 0 0 1 10.8 4h2.4a1.2 1.2 0 0 1 1.2 1.2V7"/><path d="M6.6 7l.8 11a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5l.8-11"/>',
    heart:
      '<path d="M12 19.6S4.4 15 4.4 9.9a4 4 0 0 1 7.6-1.7A4 4 0 0 1 19.6 9.9c0 5.1-7.6 9.7-7.6 9.7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.2M12 19v2.2M4.6 12H2.4M21.6 12h-2.2M6.8 6.8 5.2 5.2M18.8 18.8l-1.6-1.6M17.2 6.8l1.6-1.6M5.2 18.8l1.6-1.6"/>',
    moon: '<path d="M19.4 15.2A7.8 7.8 0 0 1 9.2 5a8 8 0 1 0 10.2 10.2z"/>',
    bell: '<path d="M8 10.4a4 4 0 0 1 8 0c0 4 1.4 5.4 1.4 5.4H6.6S8 14.4 8 10.4z"/><path d="M10.4 19a1.9 1.9 0 0 0 3.2 0"/>',
    download:
      '<path d="M12 4.6v9.6M8.2 10.8 12 14.6l3.8-3.8"/><path d="M5 17.6v.8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-.8"/>',
    sparkle:
      '<path d="M12 3.6l1.8 4.4 4.4 1.8-4.4 1.8L12 16l-1.8-4.4L5.8 9.8l4.4-1.8z"/><path d="M18.4 15.4l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z"/>',
    edit: '<path d="M4.8 19.2h3.4L19 8.4a2 2 0 0 0 0-2.8l-.6-.6a2 2 0 0 0-2.8 0L4.8 15.8z"/>',
    lock: '<rect x="5" y="10.6" width="14" height="9.4" rx="2.4"/><path d="M8.4 10.6V8a3.6 3.6 0 0 1 7.2 0v2.6"/>',
    globe:
      '<circle cx="12" cy="12" r="8.4"/><path d="M3.8 12h16.4M12 3.6c2.2 2.4 3.3 5.3 3.3 8.4S14.2 18 12 20.4c-2.2-2.4-3.3-5.3-3.3-8.4S9.8 6 12 3.6z"/>',
    chevronRight: '<path d="M9.6 6 15 12l-5.4 6"/>',
    chevronLeft: '<path d="M14.4 6 9 12l5.4 6"/>',
    refresh: '<path d="M19.2 12a7.2 7.2 0 1 1-2.1-5.1"/><path d="M19.6 4.4v4.2h-4.2"/>',
    image:
      '<rect x="3.5" y="4.8" width="17" height="14.4" rx="3.2"/><circle cx="9" cy="10" r="1.6"/><path d="M4.6 17.6l4.5-4.3a1.7 1.7 0 0 1 2.3 0l2.9 2.8M14.2 15.4l1.8-1.7a1.7 1.7 0 0 1 2.3 0l1.4 1.3"/>',
    music:
      '<path d="M9 17.6V6.3l9.2-2.1v10.4"/><circle cx="6.9" cy="18.1" r="2.1"/><circle cx="16.1" cy="15.5" r="2.1"/>',
    minus: '<path d="M5.5 12h13"/>',
    x: '<path d="M6.6 6.6 17.4 17.4M17.4 6.6 6.6 17.4"/>',
    circuit:
      '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M4 10h3M4 14h3M17 10h3M17 14h3M10 4v3M14 4v3M10 17v3M14 17v3"/>',
    sword:
      '<path d="M14.2 3.2 20.8 3l-.2 6.6-8.2 8.2-4.9-4.9z"/><path d="M6.5 13.2 3.2 16.5M8.9 15.6 5.6 18.9M15.6 8.9l-1.4-1.4"/>',
    star: '<path d="M12 3.6l2.6 5.5 6 .9-4.3 4.2 1 5.9-5.3-2.8-5.3 2.8 1-5.9L3.4 10l6-.9z"/>',
    snowflake:
      '<path d="M12 3.2v17.6M4.4 7.6l15.2 8.8M19.6 7.6 4.4 16.4"/><path d="M9.5 5.1 12 7.6l2.5-2.5M9.5 18.9 12 16.4l2.5 2.5"/>',
    droplet:
      '<path d="M12 3.5c3.2 4 5.5 6.8 5.5 9.6A5.5 5.5 0 0 1 6.5 13c0-2.8 2.3-5.6 5.5-9.5z"/><path d="M9.4 13.6a2.7 2.7 0 0 0 2.7 2.6"/>',
    bulb: '<path d="M8.8 16.6a5.7 5.7 0 1 1 6.4 0c-.7.5-1 1.3-1 2.1H9.8c0-.8-.3-1.6-1-2.1z"/><path d="M10 21.4h4"/>',
    heartShield:
      '<path d="M12 3.2 5 6v6c0 4 3 6.9 7 8.8 4-1.9 7-4.8 7-8.8V6z"/><path d="M12 15.4s-2.5-1.5-2.5-3.1a1.4 1.4 0 0 1 2.5-.8 1.4 1.4 0 0 1 2.5.8c0 1.6-2.5 3.1-2.5 3.1z"/>',
    crown:
      '<path d="M4.4 8.6 8.2 11.4 12 6.2l3.8 5.2 3.8-2.8-1.5 9.4H5.9z"/><path d="M6.4 19.4h11.2"/>',
    map: '<path d="M3.6 6.6 9 4.4l6 2.2 5.4-2.2v13L15 19.6l-6-2.2-5.4 2.2z"/><path d="M9 4.4v13M15 6.6v13"/>',
    mic: '<rect x="9" y="3.2" width="6" height="10.2" rx="3"/><path d="M5.8 11.2a6.2 6.2 0 0 0 12.4 0M12 17.4v3.2M9.2 20.6h5.6"/>',
    vr: '<rect x="2.8" y="7.2" width="18.4" height="9.6" rx="4.4"/><circle cx="8.7" cy="12" r="1.5"/><circle cx="15.3" cy="12" r="1.5"/><path d="M10.6 16.6c.5-.9 2.3-.9 2.8 0"/>',
    medal:
      '<circle cx="12" cy="14.8" r="4.6"/><path d="M8.6 11 6.4 4.2h3.4L12 9.2l2.2-5h3.4L15.4 11"/>',
    users:
      '<circle cx="9" cy="8.4" r="3.1"/><path d="M3.6 19.6c.6-3 2.8-4.7 5.4-4.7s4.8 1.7 5.4 4.7"/><circle cx="17" cy="9.2" r="2.4"/><path d="M16.6 14.7c2.2.2 3.7 1.7 4.2 4.1"/>',
    user: '<circle cx="12" cy="8.3" r="3.5"/><path d="M4.9 20c.7-3.6 3.5-5.6 7.1-5.6s6.4 2 7.1 5.6"/>',
    compass: '<circle cx="12" cy="12" r="8.6"/><path d="M15.4 8.6 13.4 13.4 8.6 15.4 10.6 10.6z"/>',
    layers:
      '<path d="M12 3.6 20.4 8 12 12.4 3.6 8z"/><path d="M20.4 12.4 12 16.8 3.6 12.4"/><path d="M20.4 16.4 12 20.8 3.6 16.4"/>',
    flag: '<path d="M5.4 20.6V4.2"/><path d="M5.4 5.2h12.4l-2.7 3.5 2.7 3.5H5.4"/>',
    target:
      '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.1"/>',
    graduation:
      '<path d="M2.8 9.4 12 5l9.2 4.4L12 13.8z"/><path d="M6.4 11.6v4.2c0 1.5 2.5 2.8 5.6 2.8s5.6-1.3 5.6-2.8v-4.2"/><path d="M20.8 9.8v4.8"/>',
    palette:
      '<path d="M12 3.4a8.6 8.6 0 1 0 0 17.2c1.2 0 1.9-.8 1.9-1.8 0-.6-.3-1-.3-1.6 0-1 .8-1.7 1.9-1.7h1.5a3.6 3.6 0 0 0 3.6-3.6 8.4 8.4 0 0 0-8.6-8.5z"/><circle cx="7.8" cy="10.2" r=".9"/><circle cx="11.4" cy="7.6" r=".9"/><circle cx="15.2" cy="9.4" r=".9"/>',
    sliders:
      '<path d="M4 8h9M17 8h3M4 16h4M12 16h8"/><circle cx="15" cy="8" r="2"/><circle cx="10" cy="16" r="2"/>',
  };

  function icon(name, size, extraClass) {
    const path = icons[name] || icons.sparkle;
    const s = size || 20;
    return `<svg class="ic ${extraClass || ''}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  function toast(message, kind) {
    const host = document.getElementById('toasts');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.textContent = message;
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    setTimeout(() => {
      el.classList.remove('is-in');
      setTimeout(() => el.remove(), 320);
    }, 2400);
  }

  let modalCloser = null;

  function modal(opts) {
    const host = document.getElementById('modal-root');
    const { title, body, actions = [], wide, onClose } = opts;
    host.innerHTML = `
      <div class="scrim" data-close="1"></div>
      <div class="modal ${wide ? 'modal--wide' : ''}" role="dialog" aria-modal="true">
        <header class="modal__head">
          <h3>${title || ''}</h3>
          <button class="icon-btn" data-close="1" aria-label="${window.t('common.close')}">${icon('close', 18)}</button>
        </header>
        <div class="modal__body">${body || ''}</div>
        ${
          actions.length
            ? `<footer class="modal__foot">${actions
                .map(
                  (a) =>
                    `<button class="btn ${a.variant === 'primary' ? 'btn--primary' : a.variant === 'ghost' ? 'btn--ghost' : 'btn--soft'}" data-act="${a.id}">${a.label}</button>`,
                )
                .join('')}</footer>`
            : ''
        }
      </div>`;
    host.classList.add('is-open');

    const close = () => {
      host.classList.remove('is-open');
      host.innerHTML = '';
      modalCloser = null;
      // A caller that changed something inside the dialog (an engraved line,
      // for instance) uses this to refresh the page behind it.
      if (typeof onClose === 'function') {
        try {
          onClose();
        } catch (err) {
          console.error('[BAIStudy] modal onClose failed', err);
        }
      }
    };
    modalCloser = close;

    host.onclick = (e) => {
      if (e.target.closest('[data-close]')) {
        close();
        return;
      }
      const act = e.target.closest('[data-act]');
      if (act) {
        const def = actions.find((a) => a.id === act.dataset.act);
        if (def && typeof def.onClick === 'function') {
          const keep = def.onClick(close, host);
          if (keep === true) return;
        }
        close();
      }
    };
    return close;
  }

  function confirm(title, body, okLabel) {
    return new Promise((resolve) => {
      modal({
        title,
        body: `<p class="modal__text">${body}</p>`,
        actions: [
          {
            id: 'cancel',
            label: window.t('common.cancel'),
            variant: 'ghost',
            onClick: () => resolve(false),
          },
          {
            id: 'ok',
            label: okLabel || window.t('common.confirm'),
            variant: 'primary',
            onClick: () => resolve(true),
          },
        ],
      });
      const host = document.getElementById('modal-root');
      host.addEventListener('click', function once(e) {
        if (e.target.closest('[data-close]')) {
          resolve(false);
          host.removeEventListener('click', once);
        }
      });
    });
  }

  function closeModal() {
    if (modalCloser) modalCloser();
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function fmtClock(seconds) {
    const s = Math.max(0, Math.round(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function fmtMinutes(min) {
    const m = Math.round(min || 0);
    if (m < 60) return `${m}`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h}h ${r}m` : `${h}h`;
  }

  function fmtDate(date, opts) {
    const d = date instanceof Date ? date : new Date(date);
    return new Intl.DateTimeFormat(
      window.I18N.locales(),
      opts || { weekday: 'short', month: 'short', day: 'numeric' },
    ).format(d);
  }

  /** Header date line — zh reads better with an explicit separator. */
  function fmtHeaderDate(date) {
    const d = date instanceof Date ? date : new Date(date);
    if (window.I18N.lang === 'zh') {
      const wd = new Intl.DateTimeFormat('zh-CN', { weekday: 'long' }).format(d);
      return `${d.getMonth() + 1}月${d.getDate()}日 · ${wd}`;
    }
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }).format(d);
  }

  function fmtTime(ts) {
    return new Intl.DateTimeFormat(window.I18N.locales(), {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  }

  function weekdayShort(date) {
    return new Intl.DateTimeFormat(window.I18N.locales(), { weekday: 'narrow' }).format(date);
  }

  window.UI = {
    icon,
    toast,
    modal,
    confirm,
    closeModal,
    clamp,
    fmtClock,
    fmtMinutes,
    fmtDate,
    fmtHeaderDate,
    fmtTime,
    weekdayShort,
  };
})();
