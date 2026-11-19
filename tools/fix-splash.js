'use strict';

/**
 * fix-splash.js — turn the two generated opening clips into web assets.
 *
 *   node tools/fix-splash.js            # only what is missing
 *   node tools/fix-splash.js --force    # rebuild both
 *
 * Sources (`素材/开屏动画/*.mp4`) are 960×720, eight seconds, with the
 * generator's watermark in the bottom-right corner. The white clip is HEVC —
 * Chromium cannot decode that at all — and the black one is H.264, which plays
 * but is 2× the size of the VP9 we ship. Both go through the same three steps:
 *
 *   1. `delogo` over the watermark (it sits on a soft gradient, so the
 *      inpainting is invisible at this resolution);
 *   2. no audio: the clip is silent by design, the app plays its own chime;
 *   3. VP9 at the native 960×720 with a poster PNG, so the overlay can paint
 *      the first frame before the video decodes.
 *
 * Posters must be decoded with `-c:v libvpx-vp9`: ffmpeg's built-in VP9
 * decoder is fine for opaque video, but this keeps the poster routine identical
 * to the pet one, where alpha would otherwise be dropped.
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, '素材', '开屏动画');
const OUT_DIR = path.join(ROOT, 'assets', 'splash');
const FFMPEG = path.join(ROOT, 'tools', 'ffmpeg', 'ffmpeg.exe');

const CLIPS = [
  { file: '白色系开屏动画.mp4', out: 'light' },
  { file: '黑色系开屏动画.mp4', out: 'dark' },
];

/** The watermark box in source pixels (960×720).
 *  `delogo` rejects a box that touches the frame edge — right and bottom must
 *  stay one pixel inside, hence 788+168 and 636+72, not 790+170. */
const LOGO = { x: 788, y: 636, w: 168, h: 72 };
const FORCE = process.argv.includes('--force');

function ffmpeg(args) {
  execFileSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...args], {
    stdio: 'inherit',
  });
}

function size(file) {
  try {
    return (fs.statSync(file).size / 1024).toFixed(0) + ' KB';
  } catch {
    return 'missing';
  }
}

function convert(clip) {
  const src = path.join(SRC_DIR, clip.file);
  if (!fs.existsSync(src)) {
    console.log(`${clip.out}: source missing (${clip.file})`);
    return;
  }
  const webm = path.join(OUT_DIR, `${clip.out}.webm`);
  const poster = path.join(OUT_DIR, `${clip.out}.png`);
  if (!FORCE && fs.existsSync(webm) && fs.existsSync(poster)) {
    console.log(`${clip.out}: up to date`);
    return;
  }

  ffmpeg([
    '-i',
    src,
    '-vf',
    `delogo=x=${LOGO.x}:y=${LOGO.y}:w=${LOGO.w}:h=${LOGO.h}`,
    '-an',
    '-c:v',
    'libvpx-vp9',
    '-crf',
    '32',
    '-b:v',
    '0',
    '-row-mt',
    '1',
    webm,
  ]);

  ffmpeg(['-c:v', 'libvpx-vp9', '-ss', '1', '-i', webm, '-frames:v', '1', '-c:v', 'png', poster]);

  console.log(`${clip.out}: webm ${size(webm)} · poster ${size(poster)}`);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
if (!fs.existsSync(FFMPEG)) {
  console.error('ffmpeg missing — run npm run fetch:ffmpeg first');
  process.exit(1);
}
for (const clip of CLIPS) convert(clip);
