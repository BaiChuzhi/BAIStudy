'use strict';

/**
 * build-brand.js — turn the generated brand artwork into every raster asset
 * the app ships. Pure Node, no Electron, no native deps.
 *
 *   node tools/build-brand.js
 *
 * Inputs (the generated masters, kept for re-runs):
 *   assets/img/_brand/icon-day-source.png    pale glass tile, "BAi" on a book
 *   assets/img/_brand/icon-night-source.png  navy version of the same tile
 *   assets/img/_brand/wordmark-source.png    "BAIStudy" wordmark, on white
 *
 * Outputs:
 *   assets/brand/png/icon-{16,24,32,48,64,128,256,512,1024}.png      day
 *   assets/brand/png/icon-night-{…}.png                              night
 *   assets/brand/png/mark.png · mark-night.png
 *   assets/brand/png/lockup.png · lockup-stacked.png
 *   assets/img/icon.ico · icon-night.ico    (16–256, PNG payloads)
 *   assets/img/icon.png · icon-256.png · icon-64.png · brand-mark.png
 *   assets/img/icon-night.png · icon-night-256.png · icon-night-64.png
 *   assets/img/brand-mark-night.png · brand-lockup.png
 *
 * Two things the generator forces us to clean up:
 *   1. it paints the tile on a paper-white sheet. The icon is masked with the
 *      tile's own rounded rectangle instead of colour-keyed — the daytime tile
 *      is nearly the colour of the sheet, so a white key would eat the tile
 *      itself. The mask keeps the artwork's rim and drops the sheet.
 *   2. it stamps a small "AI 生成" mark in the bottom-right corner. On both
 *      icons that stamp sits outside the tile, so the mask takes it with the
 *      sheet and nothing has to be painted over. On the wordmark that corner
 *      is empty paper, so it is erased outright.
 *
 * The 2026-11 rebrand (Luma → BAIStudy) dropped the second "STUDY" line from
 * the wordmark, so the stacked lockup no longer has to strip it.
 */

const path = require('path');
const fs = require('fs');
const {
  readPNG,
  savePNG,
  blank,
  trim,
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

/* -------------------------------- icon tile ------------------------------ */

/**
 * The two icons, and the tile rectangle measured on each 384×384 artwork.
 *
 * `r` is the corner radius. The rectangles are hand-measured rather than
 * detected: both tiles are lit with a soft rim, so an automatic edge finder
 * lands on the glow instead of the tile and the icon ends up a few pixels off
 * centre. Re-measure here if the artwork is regenerated.
 */
const ICONS = [
  {
    id: 'day',
    source: 'icon-day-source.png',
    master: 'icon-day-master.png',
    prefix: 'icon-',
    suffix: '',
    tile: { x0: 65.5, y0: 66.5, x1: 341.5, y1: 341.5, r: 50 },
  },
  {
    id: 'night',
    source: 'icon-night-source.png',
    master: 'icon-night-master.png',
    prefix: 'icon-night-',
    suffix: '-night',
    tile: { x0: 39.5, y0: 40.5, x1: 343.5, y1: 344.5, r: 49 },
  },
];

/**
 * Signed distance to the tile's rounded rectangle, positive inside.
 * Standard rounded-box SDF, sign flipped so "inside" reads as a depth.
 */
function tileDepth(x, y, tile) {
  const cx = (tile.x0 + tile.x1) / 2;
  const cy = (tile.y0 + tile.y1) / 2;
  const hw = (tile.x1 - tile.x0) / 2;
  const hh = (tile.y1 - tile.y0) / 2;
  const r = tile.r;
  const qx = Math.abs(x - cx) - (hw - r);
  const qy = Math.abs(y - cy) - (hh - r);
  return -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r);
}

/**
 * Cut the tile out of the white sheet, one anti-aliased rounded rectangle.
 *
 * Alpha comes from the geometry. Colour is taken a couple of pixels further
 * in along the field's normal: at the boundary the artwork is already blended
 * with the white sheet, and keeping that blend would leave a pale halo around
 * a dark tile.
 */
function cutTile(img, tile, feather = 1.4, pull = 2.2) {
  const out = Buffer.alloc(img.width * img.height * 4);
  const half = feather / 2;
  const at = (x, y, c) => img.data[(y * img.width + x) * 4 + c];

  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const d = tileDepth(x + 0.5, y + 0.5, tile);
      if (d <= -half) continue; // outside the tile: stays transparent
      const alpha = Math.min(1, Math.max(0, (d + half) / feather));

      let sx = x;
      let sy = y;
      if (d < pull) {
        const gx = tileDepth(x + 1.5, y + 0.5, tile) - tileDepth(x - 0.5, y + 0.5, tile);
        const gy = tileDepth(x + 0.5, y + 1.5, tile) - tileDepth(x + 0.5, y - 0.5, tile);
        const k = (pull - d) / (Math.hypot(gx, gy) || 1);
        sx = Math.min(img.width - 1, Math.max(0, Math.round(x + gx * k)));
        sy = Math.min(img.height - 1, Math.max(0, Math.round(y + gy * k)));
      }

      const i = (y * img.width + x) * 4;
      out[i] = at(sx, sy, 0);
      out[i + 1] = at(sx, sy, 1);
      out[i + 2] = at(sx, sy, 2);
      out[i + 3] = Math.round(alpha * 255);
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

const SIZES = [16, 24, 32, 48, 64, 128, 256, 512, 1024];
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

/**
 * One icon, every size.
 *
 * 16/24 come from the bare crop instead of the padded master: at that size the
 * padding eats pixels the book needs, and the tile edge is all the detail a
 * 16px slot can hold anyway.
 */
function buildIcon(icon) {
  const source = readPNG(path.join(SRC, icon.source));
  const cut = cutTile(source, icon.tile);
  const tight = trim(cut, 0);
  const master = square(tight, 1024, 26);
  savePNG(path.join(SRC, icon.master), master);

  const pngs = {};
  for (const size of SIZES) {
    const base = size <= 24 ? square(tight, 1024, 0) : master;
    const img = resize(base, size, size);
    pngs[size] = encodePNG(img);
    savePNG(path.join(BRAND_PNG, `${icon.prefix}${size}.png`), img);
    console.log(`${icon.prefix}${size}.png  ${pngs[size].length} bytes`);
  }

  fs.writeFileSync(
    path.join(IMG, `icon${icon.suffix}.ico`),
    encodeICO(
      ICO_SIZES,
      ICO_SIZES.map((s) => pngs[s]),
    ),
  );

  // runtime copies the app reads directly
  fs.writeFileSync(path.join(IMG, `icon${icon.suffix}.png`), pngs[512]);
  fs.writeFileSync(path.join(IMG, `icon${icon.suffix}-256.png`), pngs[256]);
  fs.writeFileSync(path.join(IMG, `icon${icon.suffix}-64.png`), pngs[64]);
  fs.writeFileSync(path.join(IMG, `brand-mark${icon.suffix}.png`), pngs[128]);
  savePNG(path.join(BRAND_PNG, `mark${icon.suffix}.png`), resize(master, 256, 256));
  console.log(`icon${icon.suffix}.ico · runtime copies written`);

  return { tight, master };
}

function build() {
  fs.mkdirSync(BRAND_PNG, { recursive: true });

  /* ------------------------------ icons ------------------------------ */

  const marks = {};
  for (const icon of ICONS) marks[icon.id] = buildIcon(icon);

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

  const stacked = stackLockup(marks.day.master, word, 720);
  savePNG(path.join(BRAND_PNG, 'lockup-stacked.png'), stacked.canvas);
  console.log(`lockup-stacked.png  ${stacked.canvas.width}x${stacked.canvas.height}`);

  fs.writeFileSync(path.join(IMG, 'brand-lockup.png'), encodePNG(word));
}

build();
