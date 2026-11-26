'use strict';

/**
 * tools/build-streak-svg.js — the four check-in medals, as printed posters.
 *
 * The two completion medals are photographed brass cards. The check-in medals
 * are deliberately a different medium and a different mood: four flat printed
 * posters, one palette each, because a seven-day badge should look like a
 * sticker and a year should look like the night it ends.
 *
 * They are vector on purpose:
 *   - they stay sharp at any size, on any DPI;
 *   - the label band is drawn exactly where the DOM types the day count, so
 *     there is no pixel-guessing between art and text;
 *   - regenerating one is `node tools/build-streak-svg.js`, not a paid call.
 *
 * `tools/gen-streak-art.js` can replace any of these with a generated bitmap
 * later; `Medals.LIST` only needs `ext: 'jpg'` on that entry.
 *
 * Output: assets/img/medals/{streak-7,streak-30,streak-100,streak-365}-front.svg
 *         assets/img/medals/back-paper.svg
 *         (720×960, the same box as the photographed cards)
 */

const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'assets', 'img', 'medals');

const W = 720;
const H = 960;

/**
 * The label band: art draws a plate a little larger than the text box, so the
 * day count always lands on brass/paper rather than on the edge of it.
 * (The DOM plate is 21%/64%/63.9%/12.2%; this is 18%/64%/62%/15%.)
 */
const BAND = { x: 130, y: 596, w: 460, h: 144 };

/** A deterministic PRNG so every build produces byte-identical files. */
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Paper grain: one filter, reused by every card. */
const GRAIN = `
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" />
      <feColorMatrix type="saturate" values="0" />
      <feComponentTransfer><feFuncA type="linear" slope="0.09" /></feComponentTransfer>
    </filter>`;

function card(inner, extraDefs, bg) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>${extraDefs}${GRAIN}
  </defs>
  ${bg}
  ${inner}
  <rect width="${W}" height="${H}" fill="#ffffff" filter="url(#grain)" opacity="0.5" style="mix-blend-mode:multiply" />
</svg>
`;
}

/* ------------------------------ 7 days ---------------------------------- */

function streak7() {
  const defs = `
    <linearGradient id="s7sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E4F6E4" />
      <stop offset="0.62" stop-color="#F4F8D8" />
      <stop offset="1" stop-color="#FBEFC9" />
    </linearGradient>
    <pattern id="s7dots" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="4" cy="4" r="2.4" fill="#8FD3A5" opacity="0.5" />
    </pattern>`;
  const sun = `
    <g>
      <circle cx="486" cy="250" r="122" fill="#FFD54A" />
      <circle cx="486" cy="250" r="122" fill="#FFC53D" opacity="0.35" transform="translate(7 9)" />
      <g stroke="#FFB92E" stroke-width="17" stroke-linecap="round" opacity="0.85">
        <line x1="486" y1="92" x2="486" y2="124" />
        <line x1="612" y1="250" x2="644" y2="250" />
        <line x1="576" y1="160" x2="599" y2="137" />
        <line x1="396" y1="160" x2="373" y2="137" />
      </g>
    </g>`;
  // The horizon sits just above the label plate, so the sprout is never
  // hidden behind the plaque the renderer types on.
  const ground = `
    <path d="M0 566 C 150 540 260 580 360 566 C 470 550 600 584 720 562 L720 960 L0 960 Z" fill="#EFDCBC" />
    <path d="M0 566 C 150 540 260 580 360 566 C 470 550 600 584 720 562" fill="none" stroke="#D9BF95" stroke-width="6" opacity="0.75" />
    <path d="M120 664 l 26 24 l -16 22 l 30 18 l -14 22" fill="none" stroke="#2C4A3C" stroke-width="9"
          stroke-linecap="round" stroke-linejoin="round" opacity="0.55" />`;
  const sprout = `
    <path d="M262 566 C 262 522 258 486 254 452" fill="none" stroke="#2F6B4F" stroke-width="12" stroke-linecap="round" />
    <path d="M256 500 C 210 492 178 458 176 418 C 222 418 254 448 258 490 Z" fill="#5FBE7E" />
    <path d="M258 470 C 302 462 332 430 334 394 C 290 394 260 422 256 462 Z" fill="#3E9B63" />
    <circle cx="256" cy="446" r="10" fill="#FFD54A" />`;
  const band = `
    <g>
      <rect x="${BAND.x}" y="${BAND.y}" width="${BAND.w}" height="${BAND.h}" rx="10" fill="#FFFDF3" stroke="#2C4A3C" stroke-width="3" />
      <line x1="${BAND.x + 14}" y1="${BAND.y + 14}" x2="${BAND.x + BAND.w - 14}" y2="${BAND.y + 14}" stroke="#2C4A3C" stroke-width="1.6" opacity="0.55" />
      <line x1="${BAND.x + 14}" y1="${BAND.y + BAND.h - 14}" x2="${BAND.x + BAND.w - 14}" y2="${BAND.y + BAND.h - 14}" stroke="#2C4A3C" stroke-width="1.6" opacity="0.55" />
    </g>`;
  const inner = `
    <rect width="${W}" height="${H}" fill="url(#s7dots)" opacity="0.5" />
    ${sun}${ground}${sprout}${band}`;
  return card(inner, defs, `<rect width="${W}" height="${H}" fill="url(#s7sky)" />`);
}

/* ------------------------------ 30 days --------------------------------- */

function streak30() {
  const defs = `
    <linearGradient id="s30sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1F4E93" />
      <stop offset="0.34" stop-color="#6C64A6" />
      <stop offset="0.6" stop-color="#EF8258" />
      <stop offset="0.78" stop-color="#FFC17A" />
      <stop offset="1" stop-color="#FFE0A8" />
    </linearGradient>
    <pattern id="s30dots" width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r="2" fill="#10224A" opacity="0.22" />
    </pattern>`;
  const sun = `<ellipse cx="360" cy="424" rx="260" ry="200" fill="#FFC977" opacity="0.12" />
    <circle cx="360" cy="424" r="146" fill="#FFE9B0" />
    <circle cx="360" cy="424" r="146" fill="#FFC977" opacity="0.55" transform="translate(0 10)" />`;
  const hills = `
    <path d="M0 560 C 120 500 210 540 300 520 C 400 496 470 540 560 520 C 640 504 690 528 720 516 L720 960 L0 960 Z" fill="#2B5F92" opacity="0.92" />
    <path d="M0 640 C 110 586 205 626 300 606 C 392 588 470 626 556 610 C 640 596 690 618 720 606 L720 960 L0 960 Z" fill="#B85539" />
    <path d="M0 742 C 120 700 232 738 348 724 C 470 708 586 744 720 722 L720 960 L0 960 Z" fill="#EBCB9A" />`;
  const path0 = `
    <path d="M64 588 C 150 566 210 536 276 512 C 330 492 366 470 392 440"
          fill="none" stroke="#FFF6E4" stroke-width="24" stroke-linecap="round" opacity="0.95" />
    <path d="M64 588 C 150 566 210 536 276 512 C 330 492 366 470 392 440"
          fill="none" stroke="#C8A470" stroke-width="28" stroke-linecap="round" opacity="0.18" />`;
  const birds = `
    <g stroke="#14264D" stroke-width="4" fill="none" opacity="0.75" stroke-linecap="round">
      <path d="M150 250 q 12 -10 24 0 q 12 -10 24 0" />
      <path d="M470 200 q 10 -8 20 0 q 10 -8 20 0" />
      <path d="M560 300 q 8 -7 16 0 q 8 -7 16 0" />
    </g>`;
  const band = `
    <g>
      <path d="M${BAND.x - 22} ${BAND.y} h ${BAND.w + 44} l -22 ${BAND.h / 2} l 22 ${BAND.h / 2} h -${BAND.w + 44} l 22 -${BAND.h / 2} Z"
            fill="#FFF6E6" stroke="#2A3D66" stroke-width="3" />
      <rect x="${BAND.x}" y="${BAND.y + 12}" width="${BAND.w}" height="${BAND.h - 24}" fill="none" stroke="#2A3D66" stroke-width="1.4" opacity="0.5" />
    </g>`;
  const inner = `
    <rect width="${W}" height="${H}" fill="url(#s30dots)" opacity="0.7" />
    ${sun}${hills}${path0}${birds}${band}`;
  return card(inner, defs, `<rect width="${W}" height="${H}" fill="url(#s30sky)" />`);
}

/* ------------------------------ 100 days -------------------------------- */

function streak100() {
  const R = 186;
  const cx = 360;
  const cy = 396;
  let ticks = '';
  for (let i = 0; i < 100; i += 1) {
    const a = (i / 100) * Math.PI * 2;
    const major = i % 10 === 0;
    const r1 = R - (major ? 34 : 16);
    const r2 = R;
    const w = major ? 7 : 3.4;
    ticks += `<line x1="${(cx + Math.cos(a) * r1).toFixed(2)}" y1="${(cy + Math.sin(a) * r1).toFixed(2)}"
      x2="${(cx + Math.cos(a) * r2).toFixed(2)}" y2="${(cy + Math.sin(a) * r2).toFixed(2)}"
      stroke="#FFF3DC" stroke-width="${w}" stroke-linecap="round" opacity="${major ? 0.95 : 0.6}" />`;
  }
  const defs = `
    <pattern id="s100dots" width="14" height="14" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r="2.2" fill="#8C1F16" opacity="0.5" />
    </pattern>`;
  const inner = `
    <rect width="${W}" height="${H}" fill="url(#s100dots)" />
    <path d="M0 0 L250 0 L120 960 L0 960 Z" fill="#141414" opacity="0.94" />
    <path d="M470 0 L720 0 L720 330 Z" fill="#141414" opacity="0.94" />
    <circle cx="${cx}" cy="${cy}" r="${R + 26}" fill="#2C6BFF" />
    <circle cx="${cx}" cy="${cy}" r="${R + 26}" fill="none" stroke="#141414" stroke-width="8" />
    ${ticks}
    <circle cx="${cx}" cy="${cy}" r="96" fill="#FFD84D" />
    <circle cx="${cx}" cy="${cy}" r="96" fill="#141414" opacity="0.12" transform="translate(0 6)" />
    <path d="M${cx - 34} ${cy + 6} l 26 -40 l 22 30 l 20 -34" fill="none" stroke="#141414" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity="0.8" />
    <g>
      <rect x="${BAND.x}" y="${BAND.y}" width="${BAND.w}" height="${BAND.h}" rx="8" fill="#0E0E0E" stroke="#FF7A5C" stroke-width="3" />
      <line x1="${BAND.x + 18}" y1="${BAND.y + 16}" x2="${BAND.x + BAND.w - 18}" y2="${BAND.y + 16}" stroke="#FF7A5C" stroke-width="1.4" opacity="0.6" />
      <line x1="${BAND.x + 18}" y1="${BAND.y + BAND.h - 16}" x2="${BAND.x + BAND.w - 18}" y2="${BAND.y + BAND.h - 16}" stroke="#FF7A5C" stroke-width="1.4" opacity="0.6" />
    </g>`;
  return card(inner, defs, `<rect width="${W}" height="${H}" fill="#FF5A4E" />`);
}

/* ----------------------------- 365 days --------------------------------- */

function streak365() {
  const rand = rng(365);
  let stars = '';
  for (let i = 0; i < 80; i += 1) {
    const x = (rand() * W).toFixed(1);
    const y = (rand() * H * 0.74).toFixed(1);
    const r = (0.8 + rand() * 1.9).toFixed(2);
    stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="#FBF3DF" opacity="${(0.3 + rand() * 0.65).toFixed(2)}" />`;
  }

  // Art-nouveau rays: thin gold lines fanning out behind the bird.
  let rays = '';
  for (let i = -9; i <= 9; i += 1) {
    const a = Math.PI / 2 + (i * Math.PI) / 26;
    const x1 = 360 + Math.cos(a) * 96;
    const y1 = 372 - Math.sin(a) * 96;
    const x2 = 360 + Math.cos(a) * 300;
    const y2 = 372 - Math.sin(a) * 300;
    rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#C9A961" stroke-width="1.1" opacity="${i % 3 === 0 ? 0.5 : 0.22}" />`;
  }

  const defs = `
    <radialGradient id="s365sky" cx="0.5" cy="0.36" r="0.9">
      <stop offset="0" stop-color="#2E4472" />
      <stop offset="0.45" stop-color="#1B2A50" />
      <stop offset="1" stop-color="#0C1428" />
    </radialGradient>
    <linearGradient id="s365wingL" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0" stop-color="#FFF0C9" />
      <stop offset="0.38" stop-color="#F3D79A" />
      <stop offset="0.72" stop-color="#9FE3CE" />
      <stop offset="1" stop-color="#7C6FCB" />
    </linearGradient>
    <linearGradient id="s365wingR" x1="0.9" y1="0" x2="0.1" y2="1">
      <stop offset="0" stop-color="#FFF0C9" />
      <stop offset="0.38" stop-color="#F3D79A" />
      <stop offset="0.72" stop-color="#9FE3CE" />
      <stop offset="1" stop-color="#7C6FCB" />
    </linearGradient>
    <linearGradient id="s365body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFF6DC" />
      <stop offset="1" stop-color="#E3C88C" />
    </linearGradient>`;

  const halo = `
    <g fill="none" stroke="#C9A961">
      <circle cx="360" cy="372" r="236" stroke-width="1" opacity="0.45" />
      <circle cx="360" cy="372" r="272" stroke-width="0.8" stroke-dasharray="2 8" opacity="0.4" />
    </g>
    ${rays}`;

  // Wings sweep from the shoulders outward; the tail falls behind the plaque.
  const bird = `
    <g>
      <path d="M352 402 C 300 372 236 322 178 250 C 232 236 292 262 340 320 C 350 340 354 372 352 402 Z"
            fill="url(#s365wingL)" stroke="#FFE7B8" stroke-width="2.2" opacity="0.98" />
      <path d="M368 402 C 420 372 484 322 542 250 C 488 236 428 262 380 320 C 370 340 366 372 368 402 Z"
            fill="url(#s365wingR)" stroke="#FFE7B8" stroke-width="2.2" opacity="0.98" />
      <path d="M352 418 C 312 404 282 380 258 350 C 288 342 318 352 344 378 Z" fill="#F7E2B4" opacity="0.9" />
      <path d="M368 418 C 408 404 438 380 462 350 C 432 342 402 352 376 378 Z" fill="#F7E2B4" opacity="0.9" />
      <path d="M360 330 C 350 380 350 430 358 470 C 366 430 368 380 360 330 Z" fill="url(#s365body)" />
      <circle cx="360" cy="330" r="12" fill="#FFF6DC" />
      <path d="M358 322 q -16 -22 -36 -30 M 362 322 q 16 -22 36 -30" stroke="#F7E2B4" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.85" />
      <path d="M356 470 C 344 512 336 556 330 604 M 364 470 C 376 512 384 556 390 604" stroke="#F3D79A" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.9" />
    </g>`;

  const band = `
    <g>
      <rect x="${BAND.x - 6}" y="${BAND.y - 6}" width="${BAND.w + 12}" height="${BAND.h + 12}" rx="8" fill="#0C1428" opacity="0.5" />
      <rect x="${BAND.x}" y="${BAND.y}" width="${BAND.w}" height="${BAND.h}" rx="6" fill="#F7F1E2" stroke="#C9A961" stroke-width="2.4" />
      <rect x="${BAND.x + 12}" y="${BAND.y + 12}" width="${BAND.w - 24}" height="${BAND.h - 24}" fill="none" stroke="#C9A961" stroke-width="1" opacity="0.55" />
      <g fill="#C9A961">
        <circle cx="${BAND.x + 26}" cy="${BAND.y + 26}" r="3" />
        <circle cx="${BAND.x + BAND.w - 26}" cy="${BAND.y + 26}" r="3" />
        <circle cx="${BAND.x + 26}" cy="${BAND.y + BAND.h - 26}" r="3" />
        <circle cx="${BAND.x + BAND.w - 26}" cy="${BAND.y + BAND.h - 26}" r="3" />
      </g>
    </g>`;

  const inner = `${stars}${halo}${bird}${band}`;
  return card(inner, defs, `<rect width="${W}" height="${H}" fill="url(#s365sky)" />`);
}

/* ------------------------------- back ----------------------------------- */

function back() {
  let rings = '';
  for (let i = 0; i < 26; i += 1) {
    const rx = 40 + i * 13;
    rings += `<ellipse cx="360" cy="486" rx="${rx}" ry="${(rx * 1.24).toFixed(1)}" fill="none" stroke="#D9C8A6" stroke-width="0.9" opacity="${(0.5 - i * 0.012).toFixed(2)}" />`;
  }
  const defs = `
    <radialGradient id="bpbg" cx="0.5" cy="0.45" r="0.8">
      <stop offset="0" stop-color="#F7F1E3" />
      <stop offset="1" stop-color="#E9DFC8" />
    </radialGradient>`;
  const inner = `
    ${rings}
    <rect x="26" y="26" width="${W - 52}" height="${H - 52}" fill="none" stroke="#C9B58D" stroke-width="1.6" opacity="0.8" />
    <circle cx="360" cy="486" r="66" fill="#EFE4CC" stroke="#B9975B" stroke-width="2.4" />
    <path d="M360 520 C 360 500 358 486 356 474" stroke="#8A6A3A" stroke-width="4" fill="none" stroke-linecap="round" />
    <path d="M357 486 C 342 482 332 470 331 458 C 346 458 356 468 358 480 Z" fill="#8A6A3A" />
    <path d="M358 476 C 372 472 381 461 382 449 C 368 450 359 459 357 470 Z" fill="#A07C46" />`;
  return card(inner, defs, `<rect width="${W}" height="${H}" fill="url(#bpbg)" />`);
}

/* ------------------------------- write ---------------------------------- */

const FILES = [
  ['streak-7-front.svg', streak7],
  ['streak-30-front.svg', streak30],
  ['streak-100-front.svg', streak100],
  ['streak-365-front.svg', streak365],
  ['back-paper.svg', back],
];

fs.mkdirSync(OUT, { recursive: true });
for (const [name, build] of FILES) {
  const svg = build();
  fs.writeFileSync(path.join(OUT, name), svg, 'utf8');
  console.log(`${name}  ${Math.round(Buffer.byteLength(svg) / 1024)} KB`);
}
