/* global window, document */
export function receipt(host, tr, labels, result, signal, tiers) {
  const { xp, flowers, changes } = result;
  const units = tr(
    {
      library: '课时',
      garden: '次复习',
      court: '分钟专注',
      home: '枚勋章',
      arena: '局记录',
      lab: '关',
    },
    {
      library: 'lessons',
      garden: 'reviews',
      court: 'focus min',
      home: 'medals',
      arena: 'games',
      lab: 'levels',
    },
  );
  const card = document.createElement('section');
  card.className = 'sky-receipt';
  card.setAttribute('role', 'status');
  const title = xp ? tr(`成长值 +${xp}`, `Growth +${xp}`) : tr('新记录', 'New records');
  card.innerHTML =
    `<header><span>${tr('本次学习', 'Learning summary')}</span><b>${title}</b></header>` +
    changes
      .map(
        ({ id, delta, from, to }) =>
          `<div><span>${labels[id]}</span><b>+${delta} ${units[id]}</b></div>${to > from ? `<p>Lv.${from} → Lv.${to} · ${tiers[to]}</p>` : ''}`,
      )
      .join('') +
    (flowers
      ? `<footer>${tr(`新开 ${flowers} 朵花 · 学园币 +${flowers * 10}`, `${flowers} new blooms · +${flowers * 10} coins`)}</footer>`
      : '');
  host.append(card);
  host.dataset.earned = xp;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer, frame;
  const animations = [];
  const clear = () => {
    window.clearTimeout(timer);
    window.cancelAnimationFrame(frame);
    for (const a of animations) a.cancel();
    card.remove();
  };
  signal.addEventListener('abort', clear, { once: true });
  frame = window.requestAnimationFrame(() => {
    if (signal.aborted) return;
    timer = window.setTimeout(clear, 7500);
    if (reduced.matches || !card.animate) return;
    animations.push(
      card.animate(
        [
          { opacity: 0, translate: '0 14px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 380, easing: 'ease-out' },
      ),
    );
    if (!xp) return;
    const from = card.getBoundingClientRect(),
      to = host.querySelector('.sky-track').getBoundingClientRect();
    const dx = to.left + to.width * 0.5 - from.left - from.width * 0.5,
      dy = to.top - from.top;
    for (let i = 0; i < 9; i++) {
      const dot = document.createElement('i');
      card.append(dot);
      animations.push(
        dot.animate(
          [
            { transform: 'scale(0)', opacity: 0 },
            {
              transform: `translate(${(i - 4) * 12}px,-28px) rotate(45deg)`,
              opacity: 1,
              offset: 0.21,
            },
            {
              transform: `translate(${dx * 0.56}px,${dy * 0.25 - 60 - i * 4}px) rotate(135deg)`,
              opacity: 1,
              offset: 0.6,
            },
            { transform: `translate(${dx}px,${dy}px) scale(.35)`, opacity: 0 },
          ],
          { delay: 400 + i * 75, duration: 950, easing: 'ease-in-out' },
        ),
      );
    }
    animations.push(
      host
        .querySelector('.sky-track')
        .animate(
          [
            { boxShadow: '0 0 0 transparent' },
            { boxShadow: '0 0 15px #ffdc80' },
            { boxShadow: '0 0 0 transparent' },
          ],
          { delay: 1200, duration: 1000 },
        ),
    );
  });
}
