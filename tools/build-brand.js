'use strict';

/**
 * build-brand.js — turn the generated brand artwork into every raster asset
 * the app ships. Pure Node, no Electron, no native deps.
 *
 *   node tools/build-brand.js
 *
 * Inputs (the generated masters, kept for re-runs):
 *   assets/img/_brand/icon-source.png      squircle tile + gold seedling, on white
 *   assets/img/_brand/wordmark-source.png  "BAIStudy" wordmark, on white
 *
 * Outputs:
 *   assets/brand/png/icon-{16,24,32,48,64,128,256,512,1024}.png
 *   assets/brand/png/lockup.png · lockup-stacked.png · mark.png
 *   assets/img/icon.ico (16–256, PNG payloads) · icon.png · icon-256.png
 *   assets/img/icon-64.png · brand-mark.png · brand-lockup.png
 *
 * Two things the generator forces us to clean up:
 *   1. it paints on a paper-white background rather than transparency — keyed
 *      out per-pixel (the artwork itself is navy/gold, far from white);
 *   2. it stamps a small "AI generated" mark in the bottom-right corner — on
 *      the wordmark that corner is empty paper, so it is erased outright.
 *
 * The 2026-11 rebrand (Luma → BAIStudy) also dropped the second "STUDY" line
 * from the wordmark, so the stacked lockup no longer has to strip it.
 */

const path = require('path');
const fs = require('fs');
const {
  readPNG,
  savePNG,
  blank,
  trim,
  keyWhite,
  resize,
  erase,
  dropSpecks,
  square,
  encodeICO,
  encodePNG,
} = require('./lib/png');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'assets', 'img', '_brand');
const BRAND_PNG = path.join(ROOT, 'assets', 'brand', 'png');
const IMG = path.join(ROOT, 'assets', 'img');

const ICON_SRC = path.join(SRC, 'icon-source.png');
const WORD_SRC = path.join(SRC, 'wordmark-source.png');

/* ----------------------------- wordmark matte ---------------------------- */

/**
 * Background = light + neutral. The paper the generator painted on sits at
 * ~250/250/250, while the navy lettering is dark and the gold accent is
 * saturated — both survive.
 */
function keyLightNeutral(img, opts) {
  const o = Object.assign({ floor: 196, ramp: 34, maxSat: 26 }, opts);
  const out = Buffer.from(img.data);
  for (let i = 0; i < out.length; i += 4) {
    const r = out[i],
      g = out[i + 1],
      b = out[i + 2];
    const min = Math.min(r, g, b);
    const sat = Math.max(r, g, b) - min;
    if (sat > o.maxSat) continue; // coloured ink → keep opaque
    if (min >= o.floor) {
      out[i + 3] = 0;
      continue;
    }
    if (min >= o.floor - o.ramp) {
      // soft edge between ink and paper
      const t = (o.floor - min) / o.ramp;
      out[i + 3] = Math.round(out[i + 3] * t);
    }
  }
  return { width: img.width, height: img.height, data: out };
}

/* -------------------------------- compose -------------------------------- */

function paste(dst, src, ox, oy) {
  for (let y = 0; y < src.height; y++) {
    const dy = oy + y;
    if (dy < 0 || dy >= dst.height) continue;
    const sx = 0,
      sw = src.width;
    const dx = ox;
    if (dx < 0 || dx + sw > dst.width) continue;
    src.data.copy(dst.data, (dy * dst.width + dx) * 4, (y * sw + sx) * 4, (y * sw + sw) * 4);
  }
  return dst;
}

/** Icon above wordmark, centred — the "stacked" lockup used by the Hub. */
function stackLockup(mark, word, width) {
  const gap = Math.round(width * 0.085);
  const markSize = Math.round(width * 0.36);
  const wordW = Math.round(width * 0.92);
  const wordScaled = resize(word, wordW, Math.round(word.height * (wordW / word.width)));
  const markScaled = resize(mark, markSize, markSize);
  const height = markSize + gap + wordScaled.height;
  const canvas = blank(width, height);
  paste(canvas, markScaled, Math.round((width - markSize) / 2), 0);
  paste(canvas, wordScaled, Math.round((width - wordW) / 2), markSize + gap);
  return { canvas, height };
}

/* ---------------------------------- main --------------------------------- */

function build() {
  fs.mkdirSync(BRAND_PNG, { recursive: true });

  /* ------------------------------ icon ------------------------------ */

  let icon = readPNG(ICON_SRC);
  icon = keyWhite(icon, 240);
  icon = dropSpecks(icon, 400);

  // normalise: trim the transparent margin, then re-pad so every size has the
  // same optical weight (2.5% breathing room, as Windows 11 tiles expect)
  const tight = trim(icon, 0);
  const master = square(tight, 1024, 26);
  savePNG(path.join(SRC, 'icon-master.png'), master);

  const SIZES = [16, 24, 32, 48, 64, 128, 256, 512, 1024];
  const pngs = {};
  for (const size of SIZES) {
    // 16/24 are rendered from a slightly tighter crop: at that size the tile
    // edge eats pixels, and the seedling must stay legible
    const src = size <= 24 ? square(tight, 1024, 0) : master;
    const img = resize(src, size, size);
    pngs[size] = encodePNG(img);
    savePNG(path.join(BRAND_PNG, `icon-${size}.png`), img);
    console.log(`icon-${size}.png  ${pngs[size].length} bytes`);
  }

  /* ----------------------------- wordmark ---------------------------- */

  let word = readPNG(WORD_SRC);
  word = keyLightNeutral(word, { floor: 206, ramp: 30 });
  // the generator's stamp sits in empty paper — clear the corner outright
  word = erase(word, {
    x: Math.round(word.width * 0.86),
    y: Math.round(word.height * 0.9),
    w: Math.round(word.width * 0.14),
    h: Math.round(word.height * 0.1),
  });
  word = dropSpecks(word, 150);
  word = trim(word, 18);
  savePNG(path.join(SRC, 'wordmark-master.png'), word);
  savePNG(path.join(BRAND_PNG, 'lockup.png'), word);
  console.log(`lockup.png  ${word.width}x${word.height}`);

  const stacked = stackLockup(master, word, 720);
  savePNG(path.join(BRAND_PNG, 'lockup-stacked.png'), stacked.canvas);
  console.log(`lockup-stacked.png  ${stacked.canvas.width}x${stacked.canvas.height}`);

  /* -------------------------------- ico ------------------------------ */

  const icoSizes = [16, 24, 32, 48, 64, 128, 256];
  const ico = encodeICO(
    icoSizes,
    icoSizes.map((s) => pngs[s]),
  );
  fs.writeFileSync(path.join(IMG, 'icon.ico'), ico);
  console.log(`icon.ico  ${ico.length} bytes`);

  // runtime copies the app reads directly
  fs.writeFileSync(path.join(IMG, 'icon.png'), pngs[512]);
  fs.writeFileSync(path.join(IMG, 'icon-256.png'), pngs[256]);
  fs.writeFileSync(path.join(IMG, 'icon-64.png'), pngs[64]);
  fs.writeFileSync(path.join(IMG, 'brand-mark.png'), pngs[128]);
  fs.writeFileSync(path.join(IMG, 'brand-lockup.png'), encodePNG(word));
  savePNG(path.join(BRAND_PNG, 'mark.png'), resize(master, 256, 256));
  console.log('runtime copies written');
}

build();
