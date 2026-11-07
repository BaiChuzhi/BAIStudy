'use strict';

/**
 * prepare-assets.js — post-process the illustration artwork (hero, welcome
 * background, the three garden worlds):
 *   1. crop the generator's corner watermark off
 *
 * Run with: node tools/prepare-assets.js
 *
 * The PNG codec lives in tools/lib/png.js and is shared with build-brand.js —
 * one implementation of the format, not two.
 */

const fs = require('fs');
const path = require('path');
const { readPNG, savePNG, crop } = require('./lib/png');

const IMG = path.join(__dirname, '..', 'assets', 'img');

const plan = [
  { src: 'Ins_style_minimalist_flat_illu_2026-11-06T11-26-56.png', out: 'hero.png', cropBottom: 62 },
  { src: 'Extremely_minimal_ins_style_gr_2026-11-06T11-27-07.png', out: 'bg-welcome.png', cropBottom: 86 },
  { src: 'Soft_pastel_minimal_game_level_2026-11-06T11-27-20.png', out: 'level-1.png', cropBottom: 86 },
  { src: 'Soft_pastel_minimal_game_level_2026-11-06T11-27-32.png', out: 'level-2.png', cropBottom: 86 },
  { src: 'Soft_pastel_minimal_game_level_2026-11-06T11-27-46.png', out: 'level-3.png', cropBottom: 86 },
];

for (const item of plan) {
  const srcFile = path.join(IMG, item.src);
  if (!fs.existsSync(srcFile)) {
    console.log('skip (missing):', item.src);
    continue;
  }
  let img = readPNG(srcFile);
  const before = `${img.width}x${img.height}`;
  if (item.cropBottom) img = crop(img, 0, 0, img.width, img.height - item.cropBottom);
  if (item.op) img = item.op(img);
  savePNG(path.join(IMG, item.out), img);
  console.log(`${item.out}  ${before} -> ${img.width}x${img.height}`);
}

console.log('done');
