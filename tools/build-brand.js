'use strict';

/**
 * build-brand.js — turn the generated brand artwork into every raster asset
 * the app ships. Pure Node, no Electron, no native deps.
 *
 *   node tools/build-brand.js
 *
 * Inputs (the generated masters, kept for re-runs):
 *   assets/img/_brand/icon-source.png    1024²  squircle tile + sprout
 *   assets/img/_brand/wordmark-source.png        hand-lettered "Luma / STUDY"
 *
 * Outputs:
 *   assets/brand/png/icon-{16,24,32,48,64,128,256,512,1024}.png
 *   assets/brand/png/lockup.png · lockup-stacked.png
 *   assets/img/icon.ico (16–256, PNG payloads) · icon.png · brand-mark.png
 *
 * Two problems the pipeline solves, both caused by the generator:
 *   1. a "AI generated" watermark in the bottom-right corner — painted over on
 *      the icon (the area is a smooth gradient) and erased on the wordmark
 *      (the area is empty);
 *   2. a checkerboard *baked into* the wordmark's "transparent" background —
 *      keyed out by treating light neutral pixels as background, which also
 *      removes the watermark in one pass.
 */

const path = require('path');
const fs = require('fs');
const {
  readPNG, savePNG, blank, crop, trim, keyWhite, resize, erase, inpaint, fillPlane, dropSpecks, dropSmallComponents, square, encodeICO, encodePNG,
} = require('./lib/png');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'assets', 'img', '_brand');
const BRAND_PNG = path.join(ROOT, 'assets', 'brand', 'png');
const IMG = path.join(ROOT, 'assets', 'img');

const ICON_SRC = path.join(SRC, 'icon-source.png');
const WORD_SRC = path.join(SRC, 'wordmark-source.png');

/* ----------------------------- wordmark matte ---------------------------- */

/**
 * Background = light + neutral. Both the checkerboard (≈#f9f9f7 / #dfdedb)
 * and the watermark (near-white) fall inside that rule; the gradient
 * lettering and the warm-grey "STUDY" stay because they are either saturated
 * or darker than the threshold.
 */
function keyLightNeutral(img, opts) {
  const o = Object.assign({ floor: 196, ramp: 34, maxSat: 26 }, opts);
  const out = Buffer.from(img.data);
  for (let i = 0; i < out.length; i += 4) {
    const r = out[i], g = out[i + 1], b = out[i + 2];
    const min = Math.min(r, g, b);
    const sat = Math.max(r, g, b) - min;
    if (sat > o.maxSat) continue;         // coloured ink → keep opaque
    if (min >= o.floor) { out[i + 3] = 0; continue; }
    if (min >= o.floor - o.ramp) {        // soft edge between ink and paper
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
    const sx = 0, sw = src.width;
    const dx = ox;
    if (dx < 0 || dx + sw > dst.width) continue;
    src.data.copy(dst.data, (dy * dst.width + dx) * 4, (y * sw + sx) * 4, (y * sw + sw) * 4);
  }
  return dst;
}

/** Icon above wordmark, centred — the "stacked" lockup used by the Hub. */
function stackLockup(mark, word, width) {
  const gap = Math.round(width * 0.055);
  const markSize = Math.round(width * 0.34);
  const wordW = Math.round(width * 0.9);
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
  const W = icon.width;
  icon = keyWhite(icon, 246);

  // watermark sits inside a smooth diagonal gradient: patch it, then restore
  // the silhouette so the rounded corner keeps its exact curve
  const rect = {
    x: Math.round(W * 0.872), y: Math.round(W * 0.918),
    w: Math.round(W * 0.125), h: Math.round(W * 0.079),
  };
  const patched = fillPlane(icon, rect, 26);
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      const i = (y * W + x) * 4;
      patched.data[i + 3] = icon.data[i + 3];
    }
  }
  icon = dropSpecks(patched, 400);

  // normalise: trim the transparent margin, then re-pad so every size has the
  // same optical weight (2.5% breathing room, as Windows 11 tiles expect)
  const tight = trim(icon, 0);
  const master = square(tight, 1024, 26);
  savePNG(path.join(SRC, 'icon-master.png'), master);

  const SIZES = [16, 24, 32, 48, 64, 128, 256, 512, 1024];
  const pngs = {};
  for (const size of SIZES) {
    // 16/24 are rendered from a slightly tighter crop: at that size the tile
    // edge eats pixels, and the sprout must stay legible
    const src = size <= 24 ? square(tight, 1024, 0) : master;
    const img = resize(src, size, size);
    pngs[size] = encodePNG(img);
    savePNG(path.join(BRAND_PNG, `icon-${size}.png`), img);
    console.log(`icon-${size}.png  ${pngs[size].length} bytes`);
  }

  /* ----------------------------- wordmark ---------------------------- */

  let word = readPNG(WORD_SRC);
  word = keyLightNeutral(word);
  // belt and braces: the watermark corner is empty space, clear it outright
  word = erase(word, {
    x: Math.round(word.width * 0.86), y: Math.round(word.height * 0.92),
    w: Math.round(word.width * 0.14), h: Math.round(word.height * 0.08),
  });
  word = dropSpecks(word, 200);
  word = trim(word, 18);
  savePNG(path.join(SRC, 'wordmark-master.png'), word);
  savePNG(path.join(BRAND_PNG, 'lockup.png'), word);
  console.log(`lockup.png  ${word.width}x${word.height}`);

  // the stacked lockup drops the "STUDY" line so the icon + script wordmark
  // stay optically centred; the horizontal lockup keeps it
  const lumaOnly = trim(dropSmallComponents(word, 3200, word.height * 0.72), 12);
  savePNG(path.join(SRC, 'wordmark-luma.png'), lumaOnly);
  const stacked = stackLockup(master, lumaOnly, 720);
  savePNG(path.join(BRAND_PNG, 'lockup-stacked.png'), stacked.canvas);
  console.log(`lockup-stacked.png  ${stacked.canvas.width}x${stacked.canvas.height}`);

  /* -------------------------------- ico ------------------------------ */

  const icoSizes = [16, 24, 32, 48, 64, 128, 256];
  const ico = encodeICO(icoSizes, icoSizes.map((s) => pngs[s]));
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
