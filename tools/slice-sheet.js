'use strict';

/**
 * tools/slice-sheet.js — cut a three-pose character sheet into three sprites.
 *
 * `gen-battle-art.js` asks for one sheet per character (idle / attack / hit in a
 * row). Three separate calls would drift — costume, proportions, weapon — so the
 * sheet is generated once and cut here instead.
 *
 * For each third the script finds the content box by scanning the alpha channel
 * (ffmpeg gives raw RGBA), then crops with a little padding and scales to a
 * target height. Poses therefore come out aligned by their own silhouette
 * rather than by where the model happened to put them.
 *
 *   node tools/slice-sheet.js <sheet.png> <outDir> <name> [height]
 *   node tools/slice-sheet.js 素材/游戏1素材/battle-raw/hero-male.png \
 *     assets/games/code-clash/hero hero-male 460
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const FFMPEG = path.join(__dirname, 'ffmpeg', 'ffmpeg.exe');
const FFPROBE = path.join(__dirname, 'ffmpeg', 'ffprobe.exe');

const [sheet, outDir, name, heightArg] = process.argv.slice(2);
if (!sheet || !outDir || !name) {
  console.error('usage: node tools/slice-sheet.js <sheet.png> <outDir> <name> [height]');
  process.exit(1);
}
const targetH = Number(heightArg || 460);
const POSES = ['idle', 'attack', 'hit'];

const [w, h] = execFileSync(
  FFPROBE,
  [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=width,height',
    '-of',
    'csv=p=0',
    sheet,
  ],
  { encoding: 'utf8' },
)
  .trim()
  .split(',')
  .map(Number);

const raw = execFileSync(
  FFMPEG,
  ['-v', 'error', '-i', sheet, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
  {
    maxBuffer: 1024 * 1024 * 1024,
  },
);

fs.mkdirSync(outDir, { recursive: true });

const stride = w * 4;
const third = Math.floor(w / 3);

POSES.forEach((pose, index) => {
  const x0 = index * third;
  const x1 = index === 2 ? w : (index + 1) * third;
  const bw = x1 - x0;

  // A pose that reaches over the third boundary leaves a detached fragment
  // behind (a boot, a weapon tip). Keep only the largest connected blob so the
  // sprite is the character, not the character plus debris.
  const mask = new Uint8Array(bw * h);
  for (let y = 0; y < h; y += 1) {
    const row = y * stride;
    for (let x = 0; x < bw; x += 1) {
      if (raw[row + (x0 + x) * 4 + 3] > 12) mask[y * bw + x] = 1;
    }
  }

  const seen = new Uint8Array(bw * h);
  let best = null;
  const stack = [];
  for (let i = 0; i < mask.length; i += 1) {
    if (!mask[i] || seen[i]) continue;
    stack.length = 0;
    stack.push(i);
    seen[i] = 1;
    let count = 0;
    let bMinX = bw;
    let bMaxX = -1;
    let bMinY = h;
    let bMaxY = -1;
    while (stack.length) {
      const p = stack.pop();
      const y = Math.floor(p / bw);
      const x = p - y * bw;
      count += 1;
      if (x < bMinX) bMinX = x;
      if (x > bMaxX) bMaxX = x;
      if (y < bMinY) bMinY = y;
      if (y > bMaxY) bMaxY = y;
      if (x > 0 && mask[p - 1] && !seen[p - 1]) {
        seen[p - 1] = 1;
        stack.push(p - 1);
      }
      if (x < bw - 1 && mask[p + 1] && !seen[p + 1]) {
        seen[p + 1] = 1;
        stack.push(p + 1);
      }
      if (y > 0 && mask[p - bw] && !seen[p - bw]) {
        seen[p - bw] = 1;
        stack.push(p - bw);
      }
      if (y < h - 1 && mask[p + bw] && !seen[p + bw]) {
        seen[p + bw] = 1;
        stack.push(p + bw);
      }
    }
    if (!best || count > best.count) best = { count, bMinX, bMaxX, bMinY, bMaxY };
  }

  if (!best) {
    console.error(`empty third: ${name}-${pose}`);
    return;
  }

  const pad = 8;
  const minX = x0 + best.bMinX;
  const minY = best.bMinY;
  const maxX = x0 + best.bMaxX;
  const maxY = best.bMaxY;

  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

  const out = path.join(outDir, `${name}-${pose}.png`);
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      sheet,
      '-vf',
      `crop=${cw}:${ch}:${cx}:${cy},scale=-2:${targetH}:flags=lanczos`,
      '-pix_fmt',
      'rgba',
      out,
    ],
    { stdio: 'inherit' },
  );
  const kb = Math.round(fs.statSync(out).size / 1024);
  console.log(`${name}-${pose}.png  ${cw}x${ch} → h${targetH}  ${kb} KB`);
});
