'use strict';

/**
 * medal3d — the holo-card treatment for a completion medal.
 *
 * The card is built from two photographed faces and CSS 3D, not from a 3D
 * renderer: the app ships offline, with no WebGL pipeline and no asset that has
 * to be built at install time. What the holo-card idea actually needs is here —
 * two faces with real thickness between them, a specular sweep that follows the
 * angle, and a 360° drag that keeps going past the back.
 *
 * The one thing this module does not own is the data: `Medals` decides whether
 * a card is earned, and what is engraved on its plate.
 *
 *   Medal3D.markup({ id, text, size })   → the card as HTML
 *   Medal3D.attach(root)                 → drag / keyboard rotation
 *   Medal3D.preview(id)                  → the dialog both games open
 */
(function () {
  const t = window.t;
  const esc = window.Luma.esc;
  const ART = '../assets/img/medals/';

  const MIN_RX = -26;
  const MAX_RX = 26;

  function markup(opts) {
    const id = opts && opts.id;
    const medal = window.Medals && window.Medals.get(id);
    if (!medal) return '';
    const text = (opts.text || '').trim();
    const size = Number(opts.size) || 240;
    const state = window.Medals.state(id);
    const checkin = state.kind === 'checkin';
    const plateClass = checkin ? 'is-days' : text ? 'has-text' : '';
    const plateHTML = checkin
      ? `<b class="medal3d__days">${state.days}</b><i class="medal3d__unit">${esc(t('medal.days'))}</i>`
      : text
        ? esc(text)
        : state.earned
          ? esc(t('medal.plate.empty'))
          : '';
    return `
      <div class="medal3d ${state.earned ? 'is-earned' : 'is-locked'}${
        opts && opts.static ? ' is-static' : ''
      }" data-medal="${id}"
           data-edge="${medal.edge || 'paper'}" style="--medal-w:${size}px">
        <div class="medal3d__scene">
          <span class="medal3d__shadow" aria-hidden="true"></span>
          <div class="medal3d__card" ${opts && opts.static ? 'data-static="1"' : 'tabindex="0"'} role="img"
               data-rest="${size < 160 ? '-14,-5' : '-26,-9'}"
               aria-label="${esc(t('medal.' + id + '.name'))}">
            <div class="medal3d__face medal3d__face--front">
              <img class="medal3d__art" src="${ART}${medal.art}.${medal.ext || 'jpg'}" alt="" draggable="false" />
              <span class="medal3d__shine" aria-hidden="true"></span>
              <span class="medal3d__plate ${plateClass}" data-plate="${id}">${plateHTML}</span>
            </div>
            <div class="medal3d__face medal3d__face--back">
              <img class="medal3d__art" src="${ART}${medal.back || 'back'}.jpg" alt="" draggable="false" />
            </div>
            <span class="medal3d__edge medal3d__edge--left" aria-hidden="true"></span>
            <span class="medal3d__edge medal3d__edge--right" aria-hidden="true"></span>
            <span class="medal3d__edge medal3d__edge--top" aria-hidden="true"></span>
            <span class="medal3d__edge medal3d__edge--bottom" aria-hidden="true"></span>
          </div>
        </div>
        <p class="medal3d__hint">${esc(t('medal.rotate'))}</p>
      </div>`;
  }

  /**
   * Drag to rotate. `ry` is deliberately unbounded so a full turn is possible;
   * `rx` is clamped, because tilting a card past the pole shows its edge and
   * reads as a glitch rather than a gesture.
   */
  function attach(root) {
    const card = root && root.querySelector('.medal3d__card');
    if (!card || card.dataset.bound === '1') return;
    // A thumbnail on the wall is a button, not a toy: the card turns in the
    // dialog it opens, so the wall does not fight the scroll.
    if (card.dataset.static === '1') return;
    card.dataset.bound = '1';

    // Small thumbnails get a gentler rest angle: the same 26° that reads as
    // "a card lying at an angle" on the wall turns into a scribble at 104px.
    // data-rest is "ry,rx" — the turn first, the tilt second.
    const rest = String(card.dataset.rest || '-26,-9').split(',');
    let ry = Number(rest[0]) || -26;
    let rx = Number(rest[1]) || -9;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const apply = () => {
      card.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      // The sweep lives on the card, so it has to travel with the angle.
      card.style.setProperty('--sheen', `${(((ry % 360) + 360) % 360).toFixed(1)}deg`);
    };

    const down = (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      card.classList.add('is-grabbed');
      card.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      ry += dx * 0.7;
      rx = Math.max(MIN_RX, Math.min(MAX_RX, rx - dy * 0.4));
      apply();
    };
    const up = (e) => {
      dragging = false;
      card.classList.remove('is-grabbed');
      if (card.hasPointerCapture && card.hasPointerCapture(e.pointerId)) {
        card.releasePointerCapture(e.pointerId);
      }
    };
    const key = (e) => {
      const step = e.shiftKey ? 45 : 15;
      if (e.key === 'ArrowLeft') ry -= step;
      else if (e.key === 'ArrowRight') ry += step;
      else if (e.key === 'ArrowUp') rx = Math.min(MAX_RX, rx + 6);
      else if (e.key === 'ArrowDown') rx = Math.max(MIN_RX, rx - 6);
      else return;
      e.preventDefault();
      apply();
    };

    card.addEventListener('pointerdown', down);
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerup', up);
    card.addEventListener('pointercancel', up);
    card.addEventListener('keydown', key);
    apply();
  }

  /**
   * The detail dialog: the card, turned by hand, plus everything the wall does
   * not have room for — the full condition, the progress or the date, and (on
   * the wall only) the engraving box for a completion medal.
   *
   *   Medal3D.open(id)                    games: read-only preview
   *   Medal3D.open(id, { editable: true, onClose })
   */
  function open(id, opts) {
    const medal = window.Medals && window.Medals.get(id);
    if (!medal || !window.UI) return;
    const o = opts || {};
    const state = window.Medals.state(id);
    const p = state.progress;
    const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
    const checkin = state.kind === 'checkin';
    const canEdit = Boolean(o.editable && state.editable && state.earned);

    const status = state.earned
      ? `<span class="medal-state is-on">${esc(t('medal.earned'))}</span>
         <span class="medal-state__date">${esc(
           t('medal.earnedOn', { date: new Date(state.at).toLocaleDateString() }),
         )}</span>`
      : `<span class="medal-state">${esc(t('medal.locked'))}</span>
         <span class="medal-state__date">${esc(
           t('medal.' + (checkin ? 'checkinProgress' : 'progress'), {
             done: p.done,
             total: p.total,
           }),
         )}</span>`;

    const editor = canEdit
      ? `<label class="medal-edit medal-edit--detail">
           <span class="medal-edit__label">${t('medal.plate.label')}</span>
           <input class="input medal-edit__input" type="text" maxlength="${window.Medals.MAX_TEXT}"
                  value="${esc(state.text)}" placeholder="${esc(t('medal.plate.empty'))}"
                  data-plate-input="${id}" />
           <span class="medal-edit__hint">${t('medal.plate.hint', { n: window.Medals.MAX_TEXT })}</span>
         </label>`
      : '';

    window.UI.modal({
      // 244px of card plus a readable column: the default 520px squeezed the
      // condition into three lines.
      wide: true,
      title: esc(t('medal.' + id + '.name')),
      body: `
        <div class="medal-detail">
          <div class="medal-detail__stage">
            ${markup({ id, text: state.text, size: 244 })}
          </div>
          <div class="medal-detail__meta">
            ${status}
            <p class="medal-detail__cond">${esc(t('medal.' + id + '.condition'))}</p>
            ${
              state.earned
                ? checkin
                  ? `<p class="medal-detail__note">${esc(
                      t('medal.checkinProgress', {
                        done: Math.min(state.count, state.days),
                        total: state.days,
                      }),
                    )}</p>`
                  : ''
                : `<div class="pf-bar pf-bar--tight medal-detail__bar">
                     <span class="pf-bar__track"><span class="pf-bar__fill" style="width:${pct}%"></span></span>
                     <span class="pf-bar__num">${p.done}/${p.total}</span>
                   </div>
                   <p class="medal-detail__note">${esc(t('medal.' + id + '.how'))}</p>`
            }
            ${editor}
          </div>
        </div>`,
      actions: [{ id: 'close', label: t('common.close') }],
      onClose: o.onClose,
    });

    const root = document.getElementById('modal-root');
    attach(root);

    const input = root.querySelector('[data-plate-input]');
    if (input) {
      let timer = null;
      const plate = root.querySelector('.medal3d__plate');
      input.addEventListener('input', () => {
        const value = input.value.trim();
        if (plate) {
          plate.textContent = value || t('medal.plate.empty');
          plate.classList.toggle('has-text', Boolean(value));
        }
        clearTimeout(timer);
        timer = setTimeout(() => window.Medals.setText(id, input.value), 320);
      });
      input.addEventListener('blur', () => {
        clearTimeout(timer);
        window.Medals.setText(id, input.value);
      });
      setTimeout(() => input.focus(), 60);
    }
  }

  /** The level selects in both games open the same dialog, read-only. */
  function preview(id) {
    return open(id);
  }

  window.Medal3D = { markup, attach, open, preview };
})();
