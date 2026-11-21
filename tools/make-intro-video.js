'use strict';

/**
 * tools/make-intro-video.js — build the in-game intro film for One Line Apart.
 *
 * The film is assembled from the game's own art (cover, map, sprites, bosses,
 * two real UI captures), so it cannot drift from what the game looks like.
 * Everything is ffmpeg:
 *
 *   1. hi-res slices of the sprite sheets (the shipped 360 px ones are sized for
 *      the panel, not for 720p motion),
 *   2. stills composited for the explainer / battle / boss cards,
 *   3. one Ken Burns clip per shot (zoompan), boss montage with xfade,
 *   4. the shots joined with xfade,
 *   5. ASS subtitles burned in (Microsoft YaHei, bilingual),
 *   6. a synthesised music bed plus the game's own hit cues, mixed under it.
 *
 * Output:
 *   assets/games/code-clash/intro/one-line-apart-intro.mp4  (in-app)
 *   assets/games/code-clash/intro/poster.jpg
 *   素材/游戏1素材/intro/…                                  (review copy)
 *
 *   node tools/make-intro-video.js [--keep]
 *
 * `--keep` leaves the intermediate clips in .workbuddy/tmp/intro for inspection.
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FFMPEG = path.join(__dirname, 'ffmpeg', 'ffmpeg.exe');
const TMP = path.join(ROOT, '.workbuddy', 'tmp', 'intro');
const ART = path.join(ROOT, 'assets', 'games', 'code-clash');
const MAT = path.join(ROOT, '素材', '游戏1素材');
const OUT = path.join(ART, 'intro');
const REVIEW_OUT = path.join(MAT, 'intro');
const SHOTS = path.join(MAT, 'intro', 'shots');

const FPS = 30;
const XFADE = 0.6;

const keep = process.argv.includes('--keep');

/* --------------------------------- utils -------------------------------- */

function run(args, label) {
  const started = Date.now();
  try {
    execFileSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...args], {
      cwd: ROOT,
      stdio: ['ignore', 'ignore', 'pipe'],
      maxBuffer: 32 * 1024 * 1024,
    });
  } catch (err) {
    const detail = (err.stderr || '').toString().trim().slice(-1200);
    throw new Error(`${label} failed\n${detail}`);
  }
  const ms = Date.now() - started;
  console.log(`  ${label} (${(ms / 1000).toFixed(1)}s)`);
}

function mustExist(file, hint) {
  if (!fs.existsSync(file))
    throw new Error(`missing ${path.relative(ROOT, file)}${hint ? ' — ' + hint : ''}`);
}

/* ------------------------------ hi-res art ------------------------------ */

function slice(name, outName, height) {
  const out = path.join(TMP, 'hi');
  fs.mkdirSync(out, { recursive: true });
  execFileSync(
    process.execPath,
    [
      path.join(__dirname, 'slice-sheet.js'),
      path.join(MAT, 'battle-raw', `${name}.png`),
      out,
      outName,
      String(height),
    ],
    { cwd: ROOT, stdio: 'ignore' },
  );
}

/** Soft scrims: a hard-edged band under a caption reads as a bug. */
function makeGradients() {
  run(
    [
      '-f',
      'lavfi',
      '-i',
      'color=c=black:s=1280x720,format=rgba',
      '-vf',
      "geq=r=0:g=0:b=0:a='255*0.84*clip((Y-300)/420,0,1)'",
      '-frames:v',
      '1',
      path.join(TMP, 'grad-bottom.png'),
    ],
    'gradient bottom',
  );
  run(
    [
      '-f',
      'lavfi',
      '-i',
      'color=c=black:s=1280x720,format=rgba',
      '-vf',
      "geq=r=0:g=0:b=0:a='255*0.9*clip((560-X)/560,0,1)'",
      '-frames:v',
      '1',
      path.join(TMP, 'grad-left.png'),
    ],
    'gradient left',
  );
}

function prepareSprites() {
  console.log('hi-res sprites');
  slice('hero-female', 'hero-female', 620);
  slice('enemy-1', 'enemy-1', 460);
  for (let i = 1; i <= 5; i += 1) slice(`boss-${i}`, `boss-${i}`, 620);
}

/* ------------------------------- stills --------------------------------- */

/** A UI capture on a blurred copy of itself, with a soft left scrim. */
function explainerStill(shot, out) {
  // The captures include the OS title bar and the collapsed rail; neither
  // belongs in a trailer, so the window chrome is cropped before scaling.
  const CROP = 'crop=1740:1108:60:62';
  run(
    [
      '-i',
      shot,
      '-i',
      path.join(TMP, 'grad-left.png'),
      '-filter_complex',
      [
        `[0:v]${CROP},scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,` +
          'gblur=sigma=28,eq=brightness=-0.4:saturation=0.7[bg]',
        '[bg][1:v]overlay=0:0[base]',
        `[0:v]${CROP},scale=760:-2,pad=772:512:6:6:color=white[fg]`,
        '[base][fg]overlay=460:104,format=rgb24[out]',
      ].join(';'),
      '-map',
      '[out]',
      '-frames:v',
      '1',
      out,
    ],
    `still ${path.basename(out)}`,
  );
}

/** Hero lunging at a struck mob, over that island's painting. */
function battleStill(out) {
  const bg = path.join(MAT, '各关卡背景页', '关卡1草地.jpg');
  const hero = path.join(TMP, 'hi', 'hero-female-attack.png');
  const foe = path.join(TMP, 'hi', 'enemy-1-hit.png');
  run(
    [
      '-i',
      bg,
      '-i',
      hero,
      '-i',
      foe,
      '-i',
      path.join(TMP, 'grad-bottom.png'),
      '-filter_complex',
      [
        '[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,' +
          'gblur=sigma=5,eq=brightness=-0.16:saturation=1.02,vignette=PI/5[bg]',
        '[1:v]scale=-2:520[h]',
        '[bg][h]overlay=x=90:y=200[t]',
        '[2:v]scale=-2:380[f]',
        '[t][f]overlay=x=830:y=340[t2]',
        '[t2][3:v]overlay=0:0,format=rgb24[out]',
      ].join(';'),
      '-map',
      '[out]',
      '-frames:v',
      '1',
      out,
    ],
    'still battle',
  );
}

/** Boss card: the boss as its own colour wash, name side kept dark. */
function bossStill(boss, out) {
  run(
    [
      '-i',
      boss,
      '-filter_complex',
      [
        '[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,' +
          'gblur=sigma=46,eq=brightness=-0.5:saturation=1.25[bg]',
        '[bg]drawbox=x=0:y=0:w=560:h=720:color=black@0.55:t=fill[base]',
        '[0:v]scale=620:620:force_original_aspect_ratio=decrease[fg]',
        '[base][fg]overlay=x=1240-overlay_w:y=50+(620-overlay_h)/2,' +
          'vignette=PI/5,format=rgb24[out]',
      ].join(';'),
      '-map',
      '[out]',
      '-frames:v',
      '1',
      out,
    ],
    `still ${path.basename(out)}`,
  );
}

/* -------------------------------- shots --------------------------------- */

const ZOOM_IN =
  "zoompan=z='min(1+0.00035*on,1.14)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1280x720:fps=30";
const ZOOM_OUT =
  "zoompan=z='max(1.14-0.00042*on,1)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1280x720:fps=30";
const PAN = "zoompan=z='1.12':x='(iw-iw/zoom)*on/179':y='(ih-ih/zoom)*0.55':d=1:s=1280x720:fps=30";
const PUSH =
  "zoompan=z='min(1+0.00028*on,1.09)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1280x720:fps=30";

function clip(still, dur, motion, post, out) {
  const filters = [
    'scale=2560:1440:force_original_aspect_ratio=increase',
    'crop=2560:1440',
    motion,
    post,
    'format=yuv420p',
  ]
    .filter(Boolean)
    .join(',');
  run(
    [
      '-loop',
      '1',
      '-t',
      String(dur),
      '-framerate',
      String(FPS),
      '-i',
      still,
      '-vf',
      filters,
      '-r',
      String(FPS),
      '-c:v',
      'libx264',
      '-crf',
      '18',
      '-preset',
      'medium',
      '-an',
      out,
    ],
    `clip ${path.basename(out)}`,
  );
}

/* ------------------------------ subtitle -------------------------------- */

const BOSSES = [
  { zh: '苔原巨像', en: 'Sprout Colossus', colour: '&H008CD9B7&' },
  { zh: '冰川守望者', en: 'Glacier Sentinel', colour: '&H00F0D8A8&' },
  { zh: '丰收收割者', en: 'Harvest Reaper', colour: '&H0070C0F0&' },
  { zh: '余烬龙', en: 'Ember Drake', colour: '&H00769BFF&' },
  { zh: '虚空之主', en: 'Void Sovereign', colour: '&H00F0A8C9&' },
];

function assTime(seconds) {
  const cs = Math.round(seconds * 100);
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
}

const STYLE_HEADER = `[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Microsoft YaHei,96,&H00FFFFFF,&H00FFFFFF,&H00201812,&H96000000,-1,0,0,0,100,100,3,0,1,4,3,7,40,40,40,1
Style: EnTitle,Microsoft YaHei,28,&H00D6E3E9,&H00FFFFFF,&H00201812,&H96000000,0,0,0,0,100,100,9,0,1,2,2,7,40,40,40,1
Style: Head,Microsoft YaHei,46,&H00FFFFFF,&H00FFFFFF,&H00201812,&H96000000,-1,0,0,0,100,100,1,0,1,3,2,7,40,40,40,1
Style: Desc,Microsoft YaHei,23,&H00D6E3E9,&H00FFFFFF,&H00201812,&H96000000,0,0,0,0,100,100,1,0,1,2,1,7,40,40,40,1
Style: Boss,Microsoft YaHei,54,&H00FFFFFF,&H00FFFFFF,&H001A120C,&H96000000,-1,0,0,0,100,100,2,0,1,4,3,7,40,40,40,1
Style: BossEn,Microsoft YaHei,22,&H00D6E3E9,&H00FFFFFF,&H001A120C,&H96000000,0,0,0,0,100,100,5,0,1,2,1,7,40,40,40,1
Style: Index,Microsoft YaHei,17,&H007AD3FF,&H00FFFFFF,&H001A120C,&H96000000,-1,0,0,0,100,100,6,0,1,2,1,7,40,40,40,1
Style: Center,Microsoft YaHei,52,&H00FFFFFF,&H00FFFFFF,&H00201812,&H96000000,-1,0,0,0,100,100,2,0,1,4,3,5,40,40,40,1
Style: CenterEn,Microsoft YaHei,24,&H00D6E3E9,&H00FFFFFF,&H00201812,&H96000000,0,0,0,0,100,100,6,0,1,2,1,5,40,40,40,1
Style: Small,Microsoft YaHei,18,&H00E9E3D6,&H00FFFFFF,&H00201812,&H96000000,0,0,0,0,100,100,4,0,1,2,1,7,40,40,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

function buildAss(shots) {
  const lines = [];

  function say(shot, localStart, localEnd, style, text, x, y, an = 7, extra = '') {
    const start = shot.start + localStart;
    const end = shot.start + localEnd;
    lines.push(
      `Dialogue: 0,${assTime(start)},${assTime(end)},${style},,0,0,0,,` +
        `{\\an${an}\\pos(${x},${y})\\fad(380,380)${extra}}${text}`,
    );
  }

  const byId = Object.fromEntries(shots.map((s) => [s.id, s]));

  // 1 · title
  const s1 = byId.s1;
  say(s1, 0.7, 4.7, 'Title', '一行之差', 78, 96);
  say(s1, 1.1, 4.8, 'EnTitle', 'ONE LINE APART', 82, 218);
  say(s1, 2.4, 5.0, 'Desc', '差一行，胜负就反过来。', 84, 266);

  // 2 · the climb
  const s2 = byId.s2;
  say(s2, 0.7, 5.5, 'Head', '五座岛，从草地打到幽冥', 72, 470);
  say(s2, 1.0, 5.6, 'Desc', 'Five islands. One climb.', 74, 534);

  // 3 · the mechanic
  const s3 = byId.s3;
  say(s3, 0.6, 5.9, 'Head', '补上缺少的\\N那一行', 64, 226);
  say(s3, 0.9, 6.0, 'Desc', 'One missing line.\\NFive minutes on the clock.', 66, 372);

  // 4 · the exchange
  const s4 = byId.s4;
  say(s4, 0.6, 5.5, 'Head', '答对出手\\N答错挨打', 62, 468);
  say(s4, 0.9, 5.6, 'Desc', 'Right answers strike.\\NWrong ones cost a heart.', 64, 602);

  // 5 · the lesson
  const s5 = byId.s5;
  say(s5, 0.6, 6.0, 'Head', '答错也不亏', 64, 210);
  say(s5, 0.9, 6.1, 'Desc', 'The right line, and why it works.\\NThen keep going.', 66, 292);

  // 6 · bosses (montage built at 1.9 s per boss, 0.3 s crossfades)
  const s6 = byId.s6;
  BOSSES.forEach((boss, i) => {
    const at = i * 1.6;
    say(s6, at + 0.12, at + 1.86, 'Index', `${String(i + 1).padStart(2, '0')} / 05`, 62, 214);
    say(s6, at + 0.15, at + 1.86, 'Boss', boss.zh, 60, 252, 7, `\\c${boss.colour}`);
    say(s6, at + 0.26, at + 1.86, 'BossEn', boss.en, 63, 322);
  });

  // 7 · numbers
  const s7 = byId.s7;
  say(s7, 0.5, 4.6, 'Center', '90 道题 · 5 座岛 · 1 行代码', 640, 320, 5);
  say(s7, 0.8, 4.7, 'CenterEn', '90 questions. 5 islands. 1 line.', 640, 392, 5);

  // 8 · end card
  const s8 = byId.s8;
  say(s8, 0.5, 5.6, 'Title', '一行之差', 640, 268, 5);
  say(s8, 1.0, 5.7, 'CenterEn', 'ONE LINE APART', 640, 382, 5);
  say(s8, 1.9, 5.7, 'Center', '现在开始', 640, 460, 5);
  say(s8, 2.3, 5.7, 'Small', '游戏大厅 · 第一张卡', 640, 520, 5);

  return STYLE_HEADER + lines.join('\n') + '\n';
}

/* -------------------------------- music --------------------------------- */

function writeWav(file, left, right, rate) {
  const n = left.length;
  const data = Buffer.alloc(44 + n * 4);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + n * 4, 4);
  data.write('WAVE', 8);
  data.write('fmt ', 12);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(2, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 4, 28);
  data.writeUInt16LE(4, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i += 1) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), 44 + i * 4);
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, data);
}

/**
 * A quiet bed: four-chord pad, sparse arpeggio, soft pulse. Deliberately plain
 * — it has to sit under narration-free captions for 46 seconds without becoming
 * the thing you notice.
 */
function makeBed(seconds, file) {
  const rate = 44100;
  const n = Math.ceil(seconds * rate);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const chords = [
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [261.63, 329.63, 392.0],
    [196.0, 246.94, 293.66],
  ];
  const chordLen = 4.0;
  const fade = 1.1;

  for (let c = 0; c * chordLen < seconds; c += 1) {
    const notes = chords[c % chords.length];
    const start = c * chordLen;
    const len = Math.min(chordLen + fade, seconds - start);
    if (len <= 0) break;
    for (let i = 0; i < len * rate; i += 1) {
      const t = i / rate;
      const idx = Math.round(start * rate) + i;
      if (idx >= n) break;
      const env =
        Math.min(1, t / fade) *
        Math.min(1, (len - t) / fade) *
        Math.min(1, (seconds - start - t) / 1.6);
      let l = 0;
      let r = 0;
      notes.forEach((freq, k) => {
        const detune = 1 + k * 0.0015;
        l += Math.sin(2 * Math.PI * freq * detune * t) * 0.07;
        r += Math.sin(2 * Math.PI * freq * (detune + 0.001) * t) * 0.07;
        l += Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.03;
        r += Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.03;
      });
      L[idx] += l * env;
      R[idx] += r * env;
    }
  }

  // arpeggio: one chord tone every 0.4 s, quiet and short
  const step = 0.4;
  for (let i = 0; i * step < seconds; i += 1) {
    const at = i * step;
    const notes = chords[Math.floor(at / chordLen) % chords.length];
    const freq = notes[i % notes.length] * 2;
    const len = 0.55;
    for (let j = 0; j < len * rate; j += 1) {
      const idx = Math.round(at * rate) + j;
      if (idx >= n) break;
      const t = j / rate;
      const env = Math.exp(-t / 0.16) * Math.min(1, t / 0.004) * 0.05;
      const tone = Math.asin(Math.sin(2 * Math.PI * freq * t)) * (2 / Math.PI);
      L[idx] += tone * env;
      R[idx] += tone * env * 0.92;
    }
  }

  // soft pulse on the bar
  for (let i = 0; i < seconds; i += 2.0) {
    for (let j = 0; j < 0.4 * rate; j += 1) {
      const idx = Math.round(i * rate) + j;
      if (idx >= n) break;
      const t = j / rate;
      const env = Math.exp(-t / 0.09) * Math.min(1, t / 0.003) * 0.16;
      const tone = Math.sin(2 * Math.PI * 55 * t);
      L[idx] += tone * env;
      R[idx] += tone * env;
    }
  }

  // fade in/out and a gentle limiter
  const fin = 1.2;
  const fout = 2.0;
  let peak = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / rate;
    const g = Math.min(1, t / fin) * Math.min(1, (seconds - t) / fout);
    L[i] = Math.tanh(L[i] * g * 1.1);
    R[i] = Math.tanh(R[i] * g * 1.1);
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const k = peak ? 0.42 / peak : 1;
  for (let i = 0; i < n; i += 1) {
    L[i] *= k;
    R[i] *= k;
  }
  writeWav(file, L, R, rate);
}

/* --------------------------------- main --------------------------------- */

function main() {
  mustExist(path.join(ART, 'cover.jpg'));
  mustExist(path.join(ART, 'map', 'map.jpg'));
  mustExist(path.join(SHOTS, 'battle.png'), 'run the UI capture step first');
  mustExist(path.join(SHOTS, 'review.png'), 'run the UI capture step first');
  fs.mkdirSync(TMP, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(REVIEW_OUT, { recursive: true });

  prepareSprites();
  makeGradients();

  console.log('stills');
  const battle = path.join(TMP, 'still-battle.png');
  const uiBattle = path.join(TMP, 'still-ui-battle.png');
  const uiReview = path.join(TMP, 'still-ui-review.png');
  explainerStill(path.join(SHOTS, 'battle.png'), uiBattle);
  explainerStill(path.join(SHOTS, 'review.png'), uiReview);
  battleStill(battle);

  const bossStills = [];
  for (let i = 1; i <= 5; i += 1) {
    const still = path.join(TMP, `still-boss-${i}.png`);
    bossStill(path.join(TMP, 'hi', `boss-${i}-idle.png`), still);
    bossStills.push(still);
  }

  // durations: title, map, mechanic, battle, review, bosses, numbers, end
  const shots = [
    { id: 's1', dur: 6.0 },
    { id: 's2', dur: 6.0 },
    { id: 's3', dur: 6.5 },
    { id: 's4', dur: 6.0 },
    { id: 's5', dur: 6.5 },
    { id: 's6', dur: 8.3 },
    { id: 's7', dur: 5.0 },
    { id: 's8', dur: 6.0 },
  ];
  let cursor = 0;
  shots.forEach((s) => {
    s.start = cursor;
    cursor += s.dur - XFADE;
  });
  const total = cursor + XFADE;
  console.log(`film ${total.toFixed(2)}s`);

  console.log('clips');
  clip(path.join(ART, 'cover.jpg'), 6.0, ZOOM_IN, 'eq=brightness=-0.04', path.join(TMP, 's1.mp4'));
  const mapGrad = path.join(TMP, 'map-grad.png');
  run(
    [
      '-i',
      path.join(ART, 'map', 'map.jpg'),
      '-i',
      path.join(TMP, 'grad-bottom.png'),
      '-filter_complex',
      '[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720[bg];' +
        '[bg][1:v]overlay=0:0,format=rgb24[out]',
      '-map',
      '[out]',
      '-frames:v',
      '1',
      mapGrad,
    ],
    'still map',
  );
  clip(mapGrad, 6.0, PAN, '', path.join(TMP, 's2.mp4'));
  clip(uiBattle, 6.5, PUSH, '', path.join(TMP, 's3.mp4'));
  clip(battle, 6.0, ZOOM_IN, '', path.join(TMP, 's4.mp4'));
  clip(uiReview, 6.5, PUSH, '', path.join(TMP, 's5.mp4'));

  // boss montage: five cards, quick crossfades
  const bossClips = [];
  bossStills.forEach((still, i) => {
    const out = path.join(TMP, `boss-${i + 1}.mp4`);
    clip(still, 1.9, PUSH, '', out);
    bossClips.push(out);
  });
  const montage = path.join(TMP, 's6.mp4');
  run(
    [
      ...bossClips.flatMap((f) => ['-i', f]),
      '-filter_complex',
      bossClips
        .map((_, i) => `[${i}:v]settb=AVTB,setpts=PTS-STARTPTS[v${i}]`)
        .concat([
          '[v0][v1]xfade=transition=fade:duration=0.3:offset=1.6[x1]',
          '[x1][v2]xfade=transition=fade:duration=0.3:offset=3.2[x2]',
          '[x2][v3]xfade=transition=fade:duration=0.3:offset=4.8[x3]',
          '[x3][v4]xfade=transition=fade:duration=0.3:offset=6.4[vout]',
        ])
        .join(';'),
      '-map',
      '[vout]',
      '-r',
      String(FPS),
      '-c:v',
      'libx264',
      '-crf',
      '18',
      '-preset',
      'medium',
      '-an',
      montage,
    ],
    'clip s6.mp4',
  );

  clip(
    path.join(ART, 'map', 'map.jpg'),
    5.0,
    ZOOM_OUT,
    'eq=brightness=-0.34:saturation=0.92',
    path.join(TMP, 's7.mp4'),
  );
  clip(
    path.join(ART, 'cover.jpg'),
    6.0,
    ZOOM_OUT,
    'drawbox=x=0:y=0:w=1280:h=720:color=black@0.46:t=fill',
    path.join(TMP, 's8.mp4'),
  );

  console.log('join');
  const files = shots.map((s) => path.join(TMP, `${s.id}.mp4`));
  const offsets = shots.slice(0, -1).map((s) => s.start + s.dur - XFADE);
  const chain = files.map((_, i) => `[${i}:v]settb=AVTB,setpts=PTS-STARTPTS[c${i}]`).join(';');
  let last = 'c0';
  const xfades = offsets
    .map((off, i) => {
      const out = `x${i}`;
      const line = `[${last}][c${i + 1}]xfade=transition=fade:duration=${XFADE}:offset=${off.toFixed(2)}[${out}]`;
      last = out;
      return line;
    })
    .join(';');
  const silent = path.join(TMP, 'film-silent.mp4');
  run(
    [
      ...files.flatMap((f) => ['-i', f]),
      '-filter_complex',
      `${chain};${xfades}`,
      '-map',
      `[${last}]`,
      '-r',
      String(FPS),
      '-c:v',
      'libx264',
      '-crf',
      '18',
      '-preset',
      'medium',
      '-an',
      silent,
    ],
    'join',
  );

  console.log('subtitles + sound');
  const assFile = path.join(TMP, 'intro.ass');
  fs.writeFileSync(assFile, buildAss(shots), 'utf8');
  const bed = path.join(TMP, 'bed.wav');
  makeBed(total, bed);

  const sfx = (name) => path.join(ART, 'sfx', `${name}.wav`);
  const cues = [
    { file: sfx('swing'), at: 0.95, gain: 0.32 },
    { file: sfx('hit'), at: 11.2, gain: 0.38 },
    { file: sfx('swing'), at: 16.85, gain: 0.42 },
    { file: sfx('hit'), at: 17.1, gain: 0.45 },
    { file: sfx('boss-roar'), at: 28.15, gain: 0.5 },
    { file: sfx('victory'), at: 40.35, gain: 0.4 },
  ];

  const final = path.join(OUT, 'one-line-apart-intro.mp4');
  const filter = [
    `[0:v]subtitles=${path.relative(ROOT, assFile).replace(/\\/g, '/')}:fontsdir='C\\:/Windows/Fonts',` +
      `fade=t=in:st=0:d=0.6,fade=t=out:st=${(total - 0.8).toFixed(2)}:d=0.8[v]`,
    `[1:a]volume=0.9,afade=t=out:st=${(total - 2.2).toFixed(2)}:d=2.2[bed]`,
    ...cues.map(
      (c, i) =>
        `[${i + 2}:a]aformat=channel_layouts=stereo,adelay=${Math.round(c.at * 1000)}|${Math.round(
          c.at * 1000,
        )},volume=${c.gain}[a${i}]`,
    ),
    `[bed]${cues.map((_, i) => `[a${i}]`).join('')}amix=inputs=${cues.length + 1}:duration=first:normalize=0,alimiter=limit=0.92[a]`,
  ].join(';');

  run(
    [
      '-i',
      silent,
      '-i',
      bed,
      ...cues.flatMap((c) => ['-i', c.file]),
      '-filter_complex',
      filter,
      '-map',
      '[v]',
      '-map',
      '[a]',
      '-c:v',
      'libx264',
      '-crf',
      '20',
      '-preset',
      'slow',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-ar',
      '44100',
      '-movflags',
      '+faststart',
      '-t',
      total.toFixed(2),
      final,
    ],
    'encode',
  );

  const poster = path.join(OUT, 'poster.jpg');
  run(['-ss', '1.6', '-i', final, '-frames:v', '1', '-q:v', '3', poster], 'poster');

  // review copies
  fs.copyFileSync(final, path.join(REVIEW_OUT, 'one-line-apart-intro.mp4'));
  fs.copyFileSync(poster, path.join(REVIEW_OUT, 'poster.jpg'));
  fs.copyFileSync(assFile, path.join(REVIEW_OUT, 'intro.ass'));

  const mb = (fs.statSync(final).size / 1024 / 1024).toFixed(1);
  console.log(`\n${path.relative(ROOT, final)} — ${mb} MB, ${total.toFixed(1)}s`);
  if (!keep) {
    for (const f of fs.readdirSync(TMP)) {
      if (f === 'intro.ass' || f === 'bed.wav') continue;
      const p = path.join(TMP, f);
      const stat = fs.statSync(p);
      if (stat.isDirectory()) fs.rmSync(p, { recursive: true, force: true });
      else fs.unlinkSync(p);
    }
  }
}

main();
