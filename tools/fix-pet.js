'use strict';

/**
 * fix-pet.js — turn the generated cat clips into web assets.
 *
 *   node tools/fix-pet.js            # only what is missing
 *   node tools/fix-pet.js --force    # rebuild everything
 *
 * The source clips (素材/宠物/*.mp4) are 960×720 HEVC on a flat green screen
 * with an "AI 生成" watermark in the bottom-right corner. Three problems, three
 * steps, in this order:
 *
 *   1. delogo over the watermark — it sits on the green, so inpainting from the
 *      surrounding flat colour leaves nothing for the key to choke on;
 *   2. chromakey + despill — 960×720 green (#229039) with a soft matte, then
 *      spill suppression so the fur does not keep a green rim;
 *   3. VP9 with yuva420p — Chromium does not decode HEVC at all, and VP8/VP9
 *      with an alpha plane is the only format Electron plays with real
 *      transparency. `-auto-alt-ref 0` is required for the alpha stream.
 *
 * Each clip also gets a poster PNG (frame at 1s, alpha kept) so the stage can
 * paint before the video decodes. Decoding the webm needs `-c:v libvpx-vp9`:
 * ffmpeg's built-in VP9 decoder drops the alpha plane and the poster would come
 * out opaque with a dark box behind the cat.
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, '素材', '宠物');
const OUT_DIR = path.join(ROOT, 'assets', 'pet');
const FFMPEG = path.join(ROOT, 'tools', 'ffmpeg', 'ffmpeg.exe');

/** Source file → asset name. The module keys its states off these names. */
const CLIPS = [
  { file: '小猫待机1坐着.mp4', out: 'idle-sit' },
  { file: '小猫待机2舔毛.mp4', out: 'idle-groom' },
  { file: '小猫待机3挠痒.mp4', out: 'idle-scratch' },
  { file: '小猫吃猫粮.mp4', out: 'eat-kibble' },
  { file: '小猫吃猫罐头.mp4', out: 'eat-can' },
  { file: '小猫打招呼或感谢.mp4', out: 'greet' },
  { file: '小猫睡觉.mp4', out: 'sleep' },
  { file: '小猫饥饿.mp4', out: 'hungry' },
];

/** Sampled from the source frames; the screen is a flat #229039. */
const KEY = '0x229039';
const HEIGHT = 560;
/** The watermark box, in source pixels (960×720). */
const LOGO = { x: 790, y: 638, w: 168, h: 70 };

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
    [
      `delogo=x=${LOGO.x}:y=${LOGO.y}:w=${LOGO.w}:h=${LOGO.h}`,
      `chromakey=${KEY}:0.14:0.05`,
      'despill=type=green',
      `scale=-2:${HEIGHT}`,
    ].join(','),
    '-an',
    '-c:v',
    'libvpx-vp9',
    '-pix_fmt',
    'yuva420p',
    '-auto-alt-ref',
    '0',
    '-b:v',
    '0',
    '-crf',
    '36',
    '-row-mt',
    '1',
    webm,
  ]);

  ffmpeg([
    '-c:v',
    'libvpx-vp9',
    '-ss',
    '1',
    '-i',
    webm,
    '-frames:v',
    '1',
    '-pix_fmt',
    'rgba',
    '-c:v',
    'png',
    poster,
  ]);

  console.log(`${clip.out}: webm ${size(webm)} · poster ${size(poster)}`);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
if (!fs.existsSync(FFMPEG)) {
  console.error('ffmpeg missing — run npm run fetch:ffmpeg first');
  process.exit(1);
}
for (const clip of CLIPS) convert(clip);
