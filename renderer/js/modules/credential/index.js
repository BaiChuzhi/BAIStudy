'use strict';

/**
 * credential — micro-credentials / nano-certificates.
 *
 * A deck earns a certificate at 90% mastery. The certificate is drawn locally
 * on a canvas (no templates, no network) so it can be previewed and saved as
 * a PNG; the issued record lives in `Programs.credentials`.
 *
 * Boundaries: reads mastery from Store, writes through Programs, saves the
 * file through the preload bridge. No other module is touched.
 */
(function () {
  const t = window.t;
  const icon = window.UI.icon;
  const esc = window.Luma.esc;
  /** Studio can lower or raise this; 90 is the fallback. */
  function threshold() {
    return Number(window.Prefs.mod('credential', 'threshold')) || 90;
  }

  /* ----------------------------- certificate ----------------------------- */

  /** The mark, drawn as vectors so the canvas is never tainted by file:// images. */
  function drawMark(ctx, x, y, size) {
    const r = size * 0.24;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + size, y, x + size, y + size, r);
    ctx.arcTo(x + size, y + size, x, y + size, r);
    ctx.arcTo(x, y + size, x, y, r);
    ctx.arcTo(x, y, x + size, y, r);
    ctx.closePath();
    const g = ctx.createLinearGradient(x, y, x + size, y + size);
    g.addColorStop(0, '#6FE3BE');
    g.addColorStop(0.55, '#4FCDD1');
    g.addColorStop(1, '#8FD0F2');
    ctx.fillStyle = g;
    ctx.fill();

    const cx = x + size / 2;
    const leaf = size * 0.235;
    ctx.fillStyle = '#0E6B5B';
    [-1, 1].forEach((dir) => {
      ctx.save();
      ctx.translate(cx + dir * size * 0.115, y + size * 0.56);
      ctx.rotate(dir * 0.62);
      ctx.beginPath();
      ctx.ellipse(0, 0, leaf, leaf * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.strokeStyle = '#0E6B5B';
    ctx.lineWidth = size * 0.055;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, y + size * 0.6);
    ctx.lineTo(cx, y + size * 0.8);
    ctx.stroke();

    ctx.fillStyle = '#FF895B';
    ctx.beginPath();
    ctx.arc(cx, y + size * 0.3, size * 0.072, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Letter-spaced centred text (canvas letterSpacing is not universal). */
  function tracked(ctx, text, cx, y, spacing) {
    const chars = String(text).split('');
    const widths = chars.map((c) => ctx.measureText(c).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let x = cx - total / 2;
    ctx.textAlign = 'left';
    chars.forEach((c, i) => {
      ctx.fillText(c, x, y);
      x += widths[i] + spacing;
    });
    ctx.textAlign = 'center';
  }

  function fitText(ctx, text, cx, y, maxWidth, size) {
    let s = size;
    do {
      ctx.font = `600 ${s}px "Georgia", "Times New Roman", serif`;
      if (ctx.measureText(text).width <= maxWidth) break;
      s -= 2;
    } while (s > 18);
    ctx.fillText(text, cx, y);
  }

  /** Draw one certificate and resolve to a PNG data URL (2× for print). */
  function renderCertificate(cert) {
    return new Promise((resolve, reject) => {
      try {
        const W = 1200;
        const H = 760;
        const canvas = document.createElement('canvas');
        canvas.width = W * 2;
        canvas.height = H * 2;
        const ctx = canvas.getContext('2d');
        ctx.scale(2, 2);

        ctx.fillStyle = '#FCFAF4';
        ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = '#E2D8C7';
        ctx.lineWidth = 2;
        ctx.strokeRect(28, 28, W - 56, H - 56);
        ctx.strokeStyle = 'rgba(226, 216, 199, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(40, 40, W - 80, H - 80);

        drawMark(ctx, W / 2 - 44, 86, 88);

        ctx.fillStyle = '#8A7B6A';
        ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
        tracked(ctx, t('cred.certLabel').toUpperCase(), W / 2, 236, 5.2);

        ctx.fillStyle = '#14231E';
        ctx.textAlign = 'center';
        fitText(ctx, cert.deckName, W / 2, 316, W - 220, 52);

        ctx.fillStyle = '#5C6763';
        ctx.font = '400 17px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(t('cred.certLine', { n: cert.mastery }), W / 2, 362);

        ctx.strokeStyle = '#FF895B';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(W / 2 - 26, 398);
        ctx.lineTo(W / 2 + 26, 398);
        ctx.stroke();

        ctx.fillStyle = '#8A7B6A';
        ctx.font = '400 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(t('cred.issuedOn').toUpperCase(), 96, 596);
        ctx.fillText(t('cred.code').toUpperCase(), 96, 646);
        ctx.fillStyle = '#2A3632';
        ctx.font = '500 16px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(
          window.UI.fmtDate(new Date(cert.issuedAt), {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }),
          96,
          622,
        );
        ctx.fillText(cert.code, 96, 672);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#14231E';
        ctx.font = '600 22px "Georgia", "Times New Roman", serif';
        ctx.fillText('BAIStudy', W - 96, 640);
        ctx.fillStyle = '#8A7B6A';
        ctx.font = '400 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(t('cred.signedBy'), W - 96, 666);

        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        reject(err);
      }
    });
  }

  /* --------------------------------- view -------------------------------- */

  function qualifiedCount(decks) {
    return decks.filter((d) => window.Store.mastery(d) >= threshold()).length;
  }

  function previewModal(cert) {
    renderCertificate(cert)
      .then((dataUrl) => {
        window.UI.modal({
          title: t('cred.certTitle'),
          wide: true,
          body: `
          <img class="cert-preview" src="${dataUrl}" alt="" />
          <p class="card__hint" style="margin-top:10px">${esc(cert.deckName)} · ${cert.mastery}% · ${cert.code}</p>`,
          actions: [
            { id: 'close', label: t('common.close'), variant: 'ghost' },
            {
              id: 'save',
              label: t('cred.save'),
              variant: 'primary',
              onClick: () => {
                saveCertificate(cert, dataUrl);
                return true;
              },
            },
          ],
        });
      })
      .catch(() => window.UI.toast(t('cred.saveFailed'), 'error'));
  }

  async function saveCertificate(cert, dataUrl) {
    const name = `luma-certificate-${cert.code}`;
    if (window.luma && window.luma.file) {
      const res = await window.luma.file.savePng({ dataUrl, name });
      if (res && res.ok) window.UI.toast(t('cred.saved', { path: res.path }));
      else if (res && res.canceled) window.UI.toast(t('cred.canceled'));
      else window.UI.toast(t('cred.saveFailed'), 'error');
      return;
    }
    // browser fallback: plain download
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = name + '.png';
    a.click();
  }

  function deckRow(deck) {
    const S = window.Store;
    const pct = S.mastery(deck);
    const cert = window.Programs.credentials.find(deck.id);
    const ready = pct >= threshold();
    const action = cert
      ? `<button class="btn btn--sm btn--soft" data-open="${cert.id}">${icon('medal', 14)} ${t('cred.view')}</button>`
      : ready
        ? `<button class="btn btn--sm btn--primary" data-issue="${deck.id}">${icon('medal', 14)} ${t('cred.issue')}</button>`
        : `<button class="btn btn--sm btn--soft" disabled>${t('cred.need', { n: threshold() - pct })}</button>`;

    return `
      <div class="cred-row">
        <div class="cred-row__main">
          <div class="cred-row__top">
            <span class="cred-row__name">${esc(S.deckTitle(deck))}</span>
            <span class="cred-row__pct ${ready ? 'is-ready' : ''}">${pct}%</span>
          </div>
          <div class="mastery-track">
            <div class="mastery-fill" style="width:${pct}%"></div>
            <span class="cred-threshold" style="left:${threshold()}%"></span>
          </div>
        </div>
        ${action}
      </div>`;
  }

  function wallCard(cert) {
    return `
      <div class="cert-card">
        <div class="cert-card__seal">${icon('medal', 18)}</div>
        <div class="cert-card__body">
          <div class="cert-card__name">${esc(cert.deckName)}</div>
          <div class="cert-card__meta">${cert.mastery}% · ${window.UI.fmtDate(new Date(cert.issuedAt), { month: 'short', day: 'numeric', year: 'numeric' })}</div>
          <div class="cert-card__code">${cert.code}</div>
        </div>
        <div class="cert-card__actions">
          <button class="icon-btn" data-open="${cert.id}" title="${t('cred.view')}">${icon('image', 15)}</button>
          <button class="icon-btn" data-drop="${cert.id}" title="${t('cred.remove')}">${icon('trash', 15)}</button>
        </div>
      </div>`;
  }

  function render(el) {
    const S = window.Store;
    const decks = S.data.decks;
    const certs = window.Programs.credentials.list();
    const avg = decks.length
      ? Math.round(decks.reduce((n, d) => n + S.mastery(d), 0) / decks.length)
      : 0;

    el.innerHTML = `
      <section class="cred">
        <div class="page-head">
          <div>
            <div class="eyebrow">${t('cred.eyebrow')}</div>
            <h1>${t('cred.title')}</h1>
            <div class="sub">${t('cred.subtitle')}</div>
          </div>
          <div class="chip" style="height:34px">${icon('medal', 15)} ${t('cred.threshold', { n: threshold() })}</div>
        </div>

        <div class="stat-row">
          <div class="stat">
            <span class="stat__label">${t('cred.statIssued')}</span>
            <span class="stat__value">${certs.length}</span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('cred.statQualified')}</span>
            <span class="stat__value">${qualifiedCount(decks)}<small>/ ${decks.length}</small></span>
          </div>
          <div class="stat">
            <span class="stat__label">${t('cred.statAvg')}</span>
            <span class="stat__value">${avg}<small>%</small></span>
          </div>
        </div>

        <div class="grid-2" style="margin-top:16px">
          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('cred.decks')}</span>
              <span class="card__hint">${t('cred.decksHint')}</span>
            </div>
            <div class="cred-list">${decks.map(deckRow).join('')}</div>
          </div>

          <div class="card">
            <div class="card__head">
              <span class="card__title">${t('cred.wall')}</span>
              <span class="card__hint">${certs.length ? t('cred.wallCount', { n: certs.length }) : ''}</span>
            </div>
            ${
              certs.length
                ? `<div class="cert-list">${certs.map(wallCard).join('')}</div>`
                : `<div class="empty-state"><strong>${t('cred.wallEmpty')}</strong><p>${t('cred.wallHint')}</p></div>`
            }
          </div>
        </div>
      </section>`;

    // reassign rather than add: every re-render replaces the markup, and a
    // fresh addEventListener would stack duplicate handlers
    el.onclick = (e) => {
      const issue = e.target.closest('[data-issue]');
      if (issue) {
        const deck = S.deck(issue.dataset.issue);
        if (!deck) return;
        const cert = window.Programs.credentials.issue(deck.id, S.deckTitle(deck), S.mastery(deck));
        window.UI.toast(t('cred.issued'));
        render(el);
        previewModal(cert);
        return;
      }
      const open = e.target.closest('[data-open]');
      if (open) {
        const cert = window.Programs.credentials.list().find((c) => c.id === open.dataset.open);
        if (cert) previewModal(cert);
        return;
      }
      const drop = e.target.closest('[data-drop]');
      if (drop) {
        window.UI.confirm(t('cred.remove'), t('cred.removeHint'), t('cred.remove')).then((ok) => {
          if (!ok) return;
          window.Programs.credentials.remove(drop.dataset.drop);
          window.UI.toast(t('cred.removed'));
          render(el);
        });
      }
    };
  }

  /* ------------------------------ manifest ------------------------------- */

  window.Luma.define({
    id: 'credential',
    group: 'reflect',
    surface: 'hidden',
    icon: 'medal',
    order: 10,
    status: 'live',
    phase: 2,
    capabilities: ['credential'],
    mount(el) {
      render(el);
    },
    unmount() {
      window.UI.closeModal();
    },
  });
})();
