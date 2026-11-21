'use strict';

/**
 * tools/trim-sprite.js — crop the transparent margin off a PNG sprite.
 *
 * Generated sprites come back at a fixed 1536×1024 with a wide transparent
 * border, which makes every placement a guess. This scans the alpha channel
 * (ffmpeg hands over raw RGBA) and reports the content box, optionally
 * re-encoding the crop at a target width:
 *
 *   node tools/trim-sprite.js <file>                       # just the numbers
 *   node tools/trim-sprite.js <file> --apply <out> 520     # crop + resize
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const FFMPEG = path.join(__dirname, 'ffmpeg', 'ffmpeg.exe');
const FFPROBE = path.join(__dirname, 'ffmpeg', 'ffprobe.exe');

const file = process.argv[2];
const applyAt = process.argv.indexOf('--apply');
const out = applyAt > -1 ? process.argv[applyAt + 1] : '';
const width = applyAt > -1 ? Number(process.argv[applyAt + 2] || 512) : 0;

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
    file,
  ],
  { encoding: 'utf8' },
)
  .trim()
  .split(',')
  .map(Number);

const raw = execFileSync(
  FFMPEG,
  ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'],
  { maxBuffer: 512 * 1024 * 1024 },
);

let minX = w;
let minY = h;
let maxX = -1;
let maxY = -1;
const stride = w * 4;
for (let y = 0; y < h; y += 1) {
  const row = y * stride;
  for (let x = 0; x < w; x += 1) {
    if (raw[row + x * 4 + 3] > 8) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
}

const pad = 4;
const cx = Math.max(0, minX - pad);
const cy = Math.max(0, minY - pad);
const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

console.log(
  JSON.stringify({
    file: path.basename(file),
    box: { x: cx, y: cy, w: cw, h: ch },
    aspect: Number((cw / ch).toFixed(3)),
  }),
);

if (out) {
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      file,
      '-vf',
      `crop=${cw}:${ch}:${cx}:${cy},scale=${width}:-2:flags=lanczos`,
      '-pix_fmt',
      'rgba',
      out,
    ],
    { stdio: 'inherit' },
  );
  console.log(
    'wrote',
    path.relative(process.cwd(), out),
    Math.round(fs.statSync(out).size / 1024) + ' KB',
  );
}
