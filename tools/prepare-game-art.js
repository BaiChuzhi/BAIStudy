'use strict';

/**
 * tools/prepare-game-art.js — turn the raw AI-generated art for Word Garden
 * into web-sized assets.
 *
 * The source sheets in `素材/游戏1素材/` are 2278×1280 (levels) and 1706×1280
 * (the two level-select maps), each carrying a "豆包 AI 生成" watermark in the
 * bottom-right corner. Two jobs, in this order:
 *
 *   1. `delogo` paints the watermark out. It only works well when the box is
 *      strictly inside the frame (one pixel of margin on the right and bottom),
 *      which is why the boxes below look slightly smaller than the stamp.
 *   2. `scale` down to a size the renderer actually paints. A 2278px backdrop
 *      for a 960px stage is wasted bytes on every start.
 *
 * Output goes to `assets/games/word-garden/`. Re-running is cheap because
 * existing files are skipped unless `--force` is passed.
 *
 *   node tools/prepare-game-art.js [--force]
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, '素材', '游戏1素材');
const OUT = path.join(ROOT, 'assets', 'games', 'word-garden');
const FFMPEG = path.join(ROOT, 'tools', 'ffmpeg', 'ffmpeg.exe');

const force = process.argv.includes('--force');

/* The two painted level-select sheets are no longer shipped: the map is built
   from `tools/gen-scene.js` (a clean backdrop plus one terrain patch per
   level), so anything clickable is its own element. Their processed copies
   were removed with them. */

/** The generated cover; the watermarked original lives in the backup folder. */
const COVER = {
  file: 'Cover_key_art_for_a_cosy_word__2026-11-20T14-20-26.png',
  out: 'cover.jpg',
};

const WORLDS = [
  { file: '关卡1草地.jpg', out: 'world-1-meadow.jpg' },
  { file: '关卡2雪地.jpg', out: 'world-2-snow.jpg' },
  { file: '关卡3稻田.jpg', out: 'world-3-rice.jpg' },
  { file: '关卡4火山.jpg', out: 'world-4-volcano.jpg' },
  { file: '关卡5幽冥.jpg', out: 'world-5-nether.jpg' },
];

/**
 * Where the stamp sits, per source size. The box keeps a 2px margin from the
 * right and bottom edges; `delogo` fails outright if it touches them.
 */
const STAMP = {
  // Measured from the corner crop: the stamp runs x 2033–2258, y 1205–1255.
  // The box starts a little to the left of that and stops one pixel before the
  // frame edge, or `delogo` refuses to run.
  1536: { x: 1400, y: 948, w: 134, h: 74 },
  2278: { x: 2016, y: 1190, w: 260, h: 86 },
  1706: { x: 1444, y: 1190, w: 260, h: 86 },
};

function run(src, out, width) {
  const probe = execFileSync(
    path.join(ROOT, 'tools', 'ffmpeg', 'ffprobe.exe'),
    [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width',
      '-of',
      'csv=p=0',
      src,
    ],
    { encoding: 'utf8' },
  ).trim();
  const box = STAMP[Number(probe)];
  if (!box) throw new Error(`no watermark box for width ${probe} (${src})`);

  const filter = [
    `delogo=x=${box.x}:y=${box.y}:w=${box.w}:h=${box.h}`,
    `scale=${width}:-2:flags=lanczos`,
  ].join(',');

  const codec = out.endsWith('.png') ? ['-pix_fmt', 'rgb24'] : ['-q:v', '3'];
  execFileSync(
    FFMPEG,
    ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-vf', filter, ...codec, out],
    { stdio: 'inherit' },
  );
}

fs.mkdirSync(OUT, { recursive: true });

// The cover is generated straight into the output folder, so its source lives
// there too; the painted sheets come from the material directory.
const BACKUP = path.join(ROOT, '.workbuddy', 'backup-assets');

const jobs = [
  { ...COVER, dir: BACKUP, width: 1200 },
  ...WORLDS.map((w) => ({ ...w, dir: path.join(SRC, '各关卡背景页'), width: 1600 })),
];

let written = 0;
let skipped = 0;
for (const job of jobs) {
  const src = path.join(job.dir, job.file);
  const out = path.join(OUT, job.out);
  if (!fs.existsSync(src)) {
    console.log(`missing  ${path.relative(ROOT, src)}`);
    continue;
  }
  if (fs.existsSync(out) && !force) {
    skipped += 1;
    continue;
  }
  run(src, out, job.width);
  written += 1;
  const kb = Math.round(fs.statSync(out).size / 1024);
  console.log(`ok       ${job.out} — ${kb} KB`);
}

console.log(`\n${written} written, ${skipped} skipped → ${path.relative(ROOT, OUT)}`);
