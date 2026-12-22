/* global document,window */
export function compass(host, tr, signal, keys) {
  const nav = host.querySelector('nav'),
    toggle = host.querySelector('[data-ui-toggle]'),
    stops = [...nav.querySelectorAll('[data-stop]')];
  const bar = document.createElement('div');
  bar.className = 'astrolabe-bar';
  host.append(bar);
  const shade = document.createElement('div');
  shade.className = 'astrolabe-shade';
  host.append(shade);
  const tabs = tr(['今日委托', '学园星盘', '行旅设置'], ['Quests', 'Atlas', 'Settings']);
  bar.innerHTML = tabs.map((t, i) => `<button data-leaf="${i}">${t}</button>`).join('');
  const dial = document.createElement('div');
  dial.className = 'astrolabe-face';
  const ticks = Array.from(
    { length: 96 },
    (_, i) => `<path transform="rotate(${i * 3.75})" d="M0 -234v${i % 4 ? 4 : 11}"/>`,
  ).join('');
  const rays = Array.from(
    { length: 8 },
    (_, i) =>
      `<g transform="rotate(${i * 45 + 22.5})"><path d="M0 -98V-210" opacity=".4"/><path d="M0 -219l4 8 -4 8 -4 -8Z" fill="currentColor"/></g>`,
  ).join('');
  dial.innerHTML = `<svg viewBox="-240 -240 480 480" aria-hidden="true" fill="none" stroke="currentColor"><circle r="238"/><circle r="222" opacity=".56"/><circle r="100"/><circle r="94" opacity=".55"/>${ticks}${rays}<g class="bearing"><path d="M0 -235L-10 -219H10Z" fill="currentColor"/><path d="M0 -107L-6 -94H6Z" fill="currentColor"/></g></svg><div class="astrolabe-core"><svg viewBox="0 0 44 44" width="42" height="42" fill="none" stroke="currentColor" aria-hidden="true"><path d="M22 1L26 17L43 22L26 26L22 43L18 26L1 22L18 17Z M22 10V34 M10 22H34"/><circle cx="22" cy="22" r="14"/></svg><b></b><span></span><em></em></div>`;
  nav.prepend(dial);
  dial
    .querySelector('.bearing')
    .insertAdjacentHTML(
      'afterbegin',
      '<path d="M-84.2 -203.25 A220 220 0 0 1 84.2 -203.25 L39 -94.24 A102 102 0 0 0 -39 -94.24Z" fill="#ffcd6b" fill-opacity=".14" stroke="#ffda8c" stroke-width="1.6"/>',
    );
  function sector(e) {
    const r = nav.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5,
      d = Math.hypot(x, y);
    return d < 0.207 || d > 0.49 ? -1 : (Math.round((Math.atan2(x, -y) * 4) / Math.PI) + 8) % 8;
  }
  nav.onpointermove = (e) => {
    if (e.target !== nav) return;
    const i = sector(e);
    if (i >= 0 && !stops[i].hasAttribute('data-aim')) focus(i);
  };
  const focus = (i) => {
    const b = stops[i];
    nav.style.setProperty('--az', `${45 * i}deg`);
    for (const stop of stops) stop.toggleAttribute('data-aim', stop === b);
    dial.querySelector('b').textContent = b.querySelector('span').textContent.split(' · ')[0];
    dial.querySelector('span').textContent = tr('航拍视角', 'Aerial view') + '  /  0' + (i + 1);
    dial.querySelector('em').textContent = b.title || tr('回车进入', 'Enter to view');
  };
  stops.forEach((b, i) => {
    const t = (i * Math.PI) / 4;
    b.style.left = 50 + Math.sin(t) * 33.4 + '%';
    b.style.top = 50 - Math.cos(t) * 33.4 + '%';
    b.addEventListener('pointerenter', () => focus(i));
    b.addEventListener('focus', () => focus(i));
  });
  const tip = document.createElement('div');
  tip.className = 'astrolabe-tip';
  tip.textContent = tr(
    '← → 选择方位　/　Enter 航拍　/　Esc 收起',
    'Arrows · Select    Enter · Fly    Esc · Close',
  );
  host.append(tip);
  const page = (i) => {
    host.dataset.leaf = i;
    for (const b of bar.children) b.setAttribute('aria-pressed', String(+b.dataset.leaf === i));
    if (i === 1) {
      const j = Math.max(
        0,
        stops.findIndex((b) => b.getAttribute('aria-pressed') === 'true'),
      );
      focus(j);
      stops[j].focus({ preventScroll: true });
    } else bar.children[i].focus();
  };
  const show = (open, i = 1) => {
    host.toggleAttribute('data-menu', open);
    host.querySelector('.sky-controls').hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? tr('收起  ×', 'Close ×') : tr('学园星盘 · M', 'Atlas · M');
    if (open) {
      keys.clear();
      page(i);
    } else {
      delete host.dataset.leaf;
      toggle.blur();
    }
  };
  toggle.onclick = () => show(!host.hasAttribute('data-menu'));
  shade.onclick = () => show(false);
  bar.onclick = (e) => {
    if (e.target.dataset.leaf !== undefined) page(+e.target.dataset.leaf);
  };
  nav.onclick = (e) => {
    if (e.target.closest('[data-stop]')) show(false);
    else if (e.target === nav) {
      const i = sector(e);
      if (i >= 0) stops[i].click();
    }
  };
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        host.dataset.book ||
        host.dataset.posture ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.isComposing ||
        e.target.matches?.('input,textarea,select')
      )
        return;
      if (e.code === 'KeyM' && !e.repeat) {
        e.preventDefault();
        e.stopImmediatePropagation();
        toggle.click();
        return;
      }
      if (!host.hasAttribute('data-menu')) return;
      if (e.key === 'Escape' || e.code === 'Escape') {
        show(false);
      } else if (['KeyQ', 'KeyE'].includes(e.code)) {
        page((+host.dataset.leaf + (e.code === 'KeyE' ? 1 : 2)) % 3);
      } else if (host.dataset.leaf === '1' && e.code.startsWith('Arrow')) {
        const i = stops.findIndex((b) => b.hasAttribute('data-aim'));
        stops[(i + (['ArrowLeft', 'ArrowUp'].includes(e.code) ? 7 : 1)) % 8].focus();
      } else if (
        host.dataset.leaf === '1' &&
        e.code === 'Enter' &&
        !bar.contains(e.target) &&
        e.target !== toggle
      ) {
        nav.querySelector('[data-aim]').click();
      } else if (
        !['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'KeyR'].includes(e.code) ||
        (e.target.tagName === 'BUTTON' && e.code === 'Space')
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    { capture: true, signal },
  );
  show(false);
  return show;
}
