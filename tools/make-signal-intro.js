'use strict';

/**
 * tools/make-signal-intro.js — build the in-game intro film for Signal Maze.
 *
 * Same recipe as the One Line Apart film: everything comes from the game's own
 * art and real UI captures, so the trailer cannot promise something the game
 * does not do.
 *
 *   1. five real screenshots (level select, a wired half adder, a failed
 *      submission, a pass, the sandbox) framed on a blurred copy of themselves,
 *   2. a "seven parts" plate composited from the component art on the board,
 *   3. one Ken Burns clip per shot, joined with xfade,
 *   4. ASS captions burned in (Microsoft YaHei, bilingual),
 *   5. a tick-tock bed plus the game's own place / wire / fail / pass cues.
 *
 * Output:
 *   assets/games/signal-maze/intro/signal-maze-intro.mp4   (in-app)
 *   assets/games/signal-maze/intro/poster.jpg
 *   素材/游戏2素材/intro/…                                (review copy)
 *
 *   node tools/make-signal-intro.js [--keep]
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FFMPEG = path.join(__dirname, 'ffmpeg', 'ffmpeg.exe');
const TMP = path.join(ROOT, '.workbuddy', 'tmp', 'sg-intro');
const ART = path.join(ROOT, 'assets', 'games', 'signal-maze');
const MAT = path.join(ROOT, '素材', '游戏2素材');
const SHOTS = path.join(MAT, 'intro', 'shots');
const OUT = path.join(ART, 'intro');
const REVIEW = path.join(MAT, 'intro');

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
  console.log(`  ${label} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
}

function mustExist(file, hint) {
  if (!fs.existsSync(file)) {
    throw new Error(`missing ${path.relative(ROOT, file)}${hint ? ' — ' + hint : ''}`);
  }
}

/* ------------------------------- stills --------------------------------- */

function makeGradients() {
  run(
    [
      '-f',
      'lavfi',
      '-i',
      'color=c=black:s=1280x720,format=rgba',
      '-vf',
      "geq=r=0:g=0:b=0:a='255*0.86*clip((Y-280)/430,0,1)'",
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
      "geq=r=0:g=0:b=0:a='255*0.82*clip((620-X)/620,0,1)'",
      '-frames:v',
      '1',
      path.join(TMP, 'grad-left.png'),
    ],
    'gradient left',
  );
  run(
    [
      '-f',
      'lavfi',
      '-i',
      'color=c=black:s=1280x720,format=rgba',
      '-vf',
      "geq=r=0:g=0:b=0:a='255*0.66*clip(1-sqrt(((X-640)/520)^2+((Y-360)/300)^2),0,1)'",
      '-frames:v',
      '1',
      path.join(TMP, 'grad-center.png'),
    ],
    'gradient centre',
  );
}

/**
 * A real capture on a blurred copy of itself: the whole UI stays visible (the
 * point is to show the board *and* the waveforms), and the frame keeps the
 * window chrome out.
 */
function showcaseStill(shot, crop, out) {
  // Backdrop is the game's own board, not a blurred copy of the capture: a
  // blurred white UI turns the letterbox into a grey wash and fights the card.
  run(
    [
      '-i',
      path.join(SHOTS, shot.endsWith('.png') ? shot : `${shot}.png`),
      '-i',
      path.join(ART, 'board', 'board.jpg'),
      '-i',
      path.join(TMP, 'grad-bottom.png'),
      '-filter_complex',
      [
        '[1:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,' +
          'gblur=sigma=22,eq=brightness=-0.34:saturation=0.8,vignette=PI/4.5[bg]',
        `[0:v]${crop},scale=1060:-2,pad=iw+16:ih+16:8:8:color=0xF4F1E8[card]`,
        '[bg][card]overlay=x=(W-w)/2:y=(H-h)/2-52[t]',
        '[t][2:v]overlay=0:0,format=rgb24[out]',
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

/** The seven components laid out on the board, two rows. */
function partsStill(out) {
  const parts = ['and', 'or', 'not', 'xor', 'dff', 'delay', 'split'];
  const s = 176;
  const row1 = [252, 452, 652, 852];
  const row2 = [352, 552, 752];
  const pos = [
    [row1[0], 96],
    [row1[1], 96],
    [row1[2], 96],
    [row1[3], 96],
    [row2[0], 296],
    [row2[1], 296],
    [row2[2], 296],
  ];

  const inputs = [];
  parts.forEach((p) => inputs.push('-i', path.join(ART, 'parts', `${p}.png`)));

  const overlays = parts.map((p, i) => {
    const [x, y] = pos[i];
    const tag = i === 0 ? 'bg' : `t${i}`;
    return `[${tag}][p${i + 1}]overlay=x=${x}:y=${y}[t${i + 1}]`;
  });

  run(
    [
      '-i',
      path.join(ART, 'board', 'board.jpg'),
      ...inputs,
      '-i',
      path.join(TMP, 'grad-bottom.png'),
      '-filter_complex',
      [
        '[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,' +
          'gblur=sigma=1.2,eq=brightness=-0.22:saturation=0.95[bg]',
        ...parts.map((_, i) => `[${i + 1}:v]scale=${s}:${s}[p${i + 1}]`),
        ...overlays,
        `[t${parts.length}][${parts.length + 1}:v]overlay=0:0,format=rgb24[out]`,
      ].join(';'),
      '-map',
      '[out]',
      '-frames:v',
      '1',
      out,
    ],
    'still parts',
  );
}

/** The numbers beat: the board from the build capture, dimmed, with a centre scrim. */
function numbersStill(out) {
  run(
    [
      '-i',
      path.join(SHOTS, 'build.png'),
      '-i',
      path.join(TMP, 'grad-center.png'),
      '-filter_complex',
      [
        // The board occupies this window of the capture; cropping to it keeps
        // the brass wiring rather than a flat empty grid.
        '[0:v]crop=720:430:400:190,scale=1280:720:force_original_aspect_ratio=increase,' +
          'crop=1280:720,gblur=sigma=1.6,eq=brightness=-0.18:saturation=0.95[bg]',
        '[bg][1:v]overlay=0:0,format=rgb24[out]',
      ].join(';'),
      '-map',
      '[out]',
      '-frames:v',
      '1',
      out,
    ],
    'still numbers',
  );
}

/** End card: the cover, dimmed, with the centre scrim under the title block. */
function endStill(out) {
  run(
    [
      '-i',
      path.join(ART, 'cover.jpg'),
      '-i',
      path.join(TMP, 'grad-center.png'),
      '-filter_complex',
      [
        '[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,' +
          'eq=brightness=-0.16:saturation=1.02[bg]',
        '[bg][1:v]overlay=0:0,format=rgb24[out]',
      ].join(';'),
      '-map',
      '[out]',
      '-frames:v',
      '1',
      out,
    ],
    'still end',
  );
}

/* -------------------------------- shots --------------------------------- */

const ZOOM_IN =
  "zoompan=z='min(1+0.00032*on,1.13)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1280x720:fps=30";
const ZOOM_OUT =
  "zoompan=z='max(1.13-0.00038*on,1)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1280x720:fps=30";
const PUSH =
  "zoompan=z='min(1+0.00026*on,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1280x720:fps=30";
const ZOOM_RIGHT =
  "zoompan=z='min(1+0.0005*on,1.26)':x='(iw-iw/zoom)*0.86':y='(ih-ih/zoom)*0.32':d=1:s=1280x720:fps=30";
const DRIFT =
  "zoompan=z='1.1':x='(iw-iw/zoom)*(0.5+0.12*on/180)':y='(ih-ih/zoom)*0.5':d=1:s=1280x720:fps=30";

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

/* ------------------------------ subtitles ------------------------------- */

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
Style: Title,Microsoft YaHei,92,&H00FFFFFF,&H00FFFFFF,&H00140E08,&H96000000,-1,0,0,0,100,100,3,0,1,4,3,7,40,40,40,1
Style: EnTitle,Microsoft YaHei,26,&H00CFE6E2,&H00FFFFFF,&H00140E08,&H96000000,0,0,0,0,100,100,10,0,1,2,2,7,40,40,40,1
Style: Head,Microsoft YaHei,46,&H00FFFFFF,&H00FFFFFF,&H00140E08,&H96000000,-1,0,0,0,100,100,1,0,1,3,2,7,40,40,40,1
Style: Desc,Microsoft YaHei,22,&H00D8E4E0,&H00FFFFFF,&H00140E08,&H96000000,0,0,0,0,100,100,1,0,1,2,1,7,40,40,40,1
Style: Center,Microsoft YaHei,50,&H00FFFFFF,&H00FFFFFF,&H00140E08,&H96000000,-1,0,0,0,100,100,2,0,1,4,3,5,40,40,40,1
Style: CenterEn,Microsoft YaHei,23,&H00CFE6E2,&H00FFFFFF,&H00140E08,&H96000000,0,0,0,0,100,100,6,0,1,2,1,5,40,40,40,1
Style: Small,Microsoft YaHei,18,&H00E7E2D4,&H00FFFFFF,&H00140E08,&H96000000,0,0,0,0,100,100,4,0,1,2,1,7,40,40,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

function buildAss(shots) {
  const lines = [];
  const byId = Object.fromEntries(shots.map((s) => [s.id, s]));

  function say(shot, a, b, style, text, x, y, an = 7) {
    lines.push(
      `Dialogue: 0,${assTime(shot.start + a)},${assTime(shot.start + b)},${style},,0,0,0,,` +
        `{\\an${an}\\pos(${x},${y})\\fad(380,380)}${text}`,
    );
  }

  const s1 = byId.s1;
  say(s1, 0.6, 5.0, 'Title', '信号迷宫', 78, 118);
  say(s1, 1.0, 5.1, 'EnTitle', 'SIGNAL MAZE', 82, 232);
  say(s1, 2.2, 5.2, 'Desc', '用门与记忆，搭一台信号机。', 84, 286);

  const s2 = byId.s2;
  say(s2, 0.6, 5.0, 'Head', '十二关，四章', 72, 592);
  say(s2, 0.9, 5.1, 'Desc', 'From one straight wire to a working half adder.', 74, 650);

  const s3 = byId.s3;
  say(s3, 0.6, 5.8, 'Head', '把输入波形变成目标波形', 72, 592);
  say(s3, 0.9, 5.9, 'Desc', 'Read the wave. Build the machine.', 74, 650);

  const s4 = byId.s4;
  say(s4, 0.5, 4.9, 'Head', '七种元件', 640, 566, 5);
  say(s4, 0.8, 5.0, 'Desc', 'AND · OR · NOT · XOR · memory · delay · splitter', 640, 624, 5);

  const s5 = byId.s5;
  say(s5, 0.6, 5.6, 'Head', '错了，会告诉你是第几拍', 72, 592);
  say(s5, 0.9, 5.7, 'Desc', 'Tick 1: expected 0, got 1.', 74, 650);

  const s6 = byId.s6;
  say(s6, 0.6, 5.4, 'Head', '样例只是入口', 72, 592);
  say(s6, 0.9, 5.5, 'Desc', 'Six hidden cases decide the star.', 74, 650);

  const s7 = byId.s7;
  say(s7, 0.6, 5.0, 'Head', '沙盒：随便造', 72, 592);
  say(s7, 0.9, 5.1, 'Desc', 'No target, no budget — counters, locks, tiny games.', 74, 650);

  const s8 = byId.s8;
  say(s8, 0.5, 4.6, 'Center', '7 种元件 · 12 关 · 84 个用例', 640, 322, 5);
  say(s8, 0.8, 4.7, 'CenterEn', 'Seven parts. Twelve levels. Hidden tests.', 640, 392, 5);

  const s9 = byId.s9;
  say(s9, 0.5, 5.4, 'Title', '信号迷宫', 640, 218, 5);
  say(s9, 1.0, 5.5, 'CenterEn', 'SIGNAL MAZE', 640, 328, 5);
  say(s9, 1.8, 5.5, 'Center', '现在开始', 640, 424, 5);
  say(s9, 2.2, 5.5, 'Small', '游戏大厅 · 第二张卡', 640, 484, 5);

  return STYLE_HEADER + lines.join('\n') + '\n';
}

/* --------------------------------- music -------------------------------- */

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
 * A clockwork bed: slow pad, a quiet pulse every half second, and a low bass
 * on the bar. It has to survive under captions for 47 seconds without turning
 * into a song.
 */
function makeBed(seconds, file) {
  const rate = 44100;
  const n = Math.ceil(seconds * rate);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  // A minor, F, C, G — same four bars as the battle film, but lower and slower.
  const chords = [
    [110.0, 164.81, 220.0],
    [87.31, 174.61, 220.0],
    [130.81, 196.0, 261.63],
    [98.0, 146.83, 196.0],
  ];
  const chordLen = 4.2;
  const fade = 1.2;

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
        Math.min(1, (seconds - start - t) / 1.8);
      let l = 0;
      let r = 0;
      notes.forEach((freq, k) => {
        const detune = 1 + k * 0.0012;
        l += Math.sin(2 * Math.PI * freq * detune * t) * 0.055;
        r += Math.sin(2 * Math.PI * freq * (detune + 0.0012) * t) * 0.055;
      });
      L[idx] += l * env;
      R[idx] += r * env;
    }
  }

  // The clock: a dry tick every half second, panned by alternating sides.
  for (let i = 0; i * 0.5 < seconds; i += 1) {
    const at = i * 0.5;
    const accent = i % 4 === 0;
    const len = 0.06;
    for (let j = 0; j < len * rate; j += 1) {
      const idx = Math.round(at * rate) + j;
      if (idx >= n) break;
      const t = j / rate;
      const env = Math.exp(-t / 0.008) * Math.min(1, t / 0.001) * (accent ? 0.06 : 0.035);
      const tone = Math.sin(2 * Math.PI * (accent ? 1760 : 1320) * t);
      const gain = i % 2 === 0 ? 1 : 0.55;
      L[idx] += tone * env * gain;
      R[idx] += tone * env * (2 - gain) * 0.6;
    }
  }

  // Bass on the bar.
  for (let i = 0; i < seconds; i += 4.2) {
    for (let j = 0; j < 1.2 * rate; j += 1) {
      const idx = Math.round(i * rate) + j;
      if (idx >= n) break;
      const t = j / rate;
      const env = Math.exp(-t / 0.42) * Math.min(1, t / 0.02) * 0.12;
      const tone = Math.sin(2 * Math.PI * 55 * t);
      L[idx] += tone * env;
      R[idx] += tone * env;
    }
  }

  const fin = 1.4;
  const fout = 2.2;
  let peak = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / rate;
    const g = Math.min(1, t / fin) * Math.min(1, (seconds - t) / fout);
    L[i] = Math.tanh(L[i] * g * 1.15);
    R[i] = Math.tanh(R[i] * g * 1.15);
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
  mustExist(path.join(ART, 'board', 'board.jpg'));
  for (const shot of ['select', 'build', 'fail', 'pass', 'sandbox']) {
    mustExist(path.join(SHOTS, `${shot}.png`), 'run the UI capture step first');
  }
  fs.mkdirSync(TMP, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(REVIEW, { recursive: true });

  makeGradients();

  console.log('stills');
  // The captures carry the OS title bar and a band of empty panel below the
  // content; both are cropped here rather than masked later.
  const CROP_FULL = 'crop=1698:736:49:129';
  // Start above the page title, or the card opens on a sliced line of text.
  const CROP_SELECT = 'crop=1706:725:52:66';
  const ui = {};
  for (const shot of ['select', 'build', 'fail', 'pass', 'sandbox']) {
    const out = path.join(TMP, `still-${shot}.png`);
    showcaseStill(shot, shot === 'select' ? CROP_SELECT : CROP_FULL, out);
    ui[shot] = out;
  }
  const parts = path.join(TMP, 'still-parts.png');
  partsStill(parts);
  const numbers = path.join(TMP, 'still-numbers.png');
  numbersStill(numbers);
  const end = path.join(TMP, 'still-end.png');
  endStill(end);

  const shots = [
    { id: 's1', dur: 6.0 },
    { id: 's2', dur: 5.6 },
    { id: 's3', dur: 6.4 },
    { id: 's4', dur: 5.4 },
    { id: 's5', dur: 6.2 },
    { id: 's6', dur: 6.0 },
    { id: 's7', dur: 5.4 },
    { id: 's8', dur: 5.0 },
    { id: 's9', dur: 5.6 },
  ];
  let cursor = 0;
  shots.forEach((s) => {
    s.start = cursor;
    cursor += s.dur - XFADE;
  });
  const total = cursor + XFADE;
  console.log(`film ${total.toFixed(2)}s`);

  console.log('clips');
  clip(path.join(ART, 'cover.jpg'), 6.0, ZOOM_IN, 'eq=brightness=-0.03', path.join(TMP, 's1.mp4'));
  clip(ui.select, 5.6, PUSH, '', path.join(TMP, 's2.mp4'));
  clip(ui.build, 6.4, DRIFT, '', path.join(TMP, 's3.mp4'));
  clip(parts, 5.4, PUSH, '', path.join(TMP, 's4.mp4'));
  clip(ui.fail, 6.2, ZOOM_RIGHT, '', path.join(TMP, 's5.mp4'));
  clip(ui.pass, 6.0, ZOOM_IN, '', path.join(TMP, 's6.mp4'));
  clip(ui.sandbox, 5.4, PUSH, '', path.join(TMP, 's7.mp4'));
  clip(numbers, 5.0, ZOOM_OUT, '', path.join(TMP, 's8.mp4'));
  clip(end, 5.6, ZOOM_OUT, '', path.join(TMP, 's9.mp4'));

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
  const assFile = path.join(TMP, 'signal-maze-intro.ass');
  fs.writeFileSync(assFile, buildAss(shots), 'utf8');
  const bed = path.join(TMP, 'bed.wav');
  makeBed(total, bed);

  const sfx = (name) => path.join(ART, 'sfx', `${name}.wav`);
  const byId = Object.fromEntries(shots.map((s) => [s.id, s.start]));
  const cues = [
    { file: sfx('clock'), at: 1.1, gain: 0.3 },
    { file: sfx('wire'), at: byId.s2 + 1.2, gain: 0.4 },
    { file: sfx('place'), at: byId.s3 + 1.0, gain: 0.4 },
    { file: sfx('wire'), at: byId.s3 + 2.3, gain: 0.36 },
    { file: sfx('clock'), at: byId.s4 + 0.4, gain: 0.34 },
    { file: sfx('clock'), at: byId.s4 + 0.9, gain: 0.34 },
    { file: sfx('clock'), at: byId.s4 + 1.4, gain: 0.34 },
    { file: sfx('fail'), at: byId.s5 + 0.5, gain: 0.55 },
    { file: sfx('pass'), at: byId.s6 + 0.5, gain: 0.5 },
    { file: sfx('place'), at: byId.s7 + 0.8, gain: 0.4 },
    { file: sfx('wire'), at: byId.s7 + 1.6, gain: 0.38 },
    { file: sfx('pass'), at: byId.s9 + 0.9, gain: 0.42 },
  ];

  const final = path.join(OUT, 'signal-maze-intro.mp4');
  const filter = [
    `[0:v]subtitles=${path.relative(ROOT, assFile).replace(/\\/g, '/')}:fontsdir='C\\:/Windows/Fonts',` +
      `fade=t=in:st=0:d=0.6,fade=t=out:st=${(total - 0.8).toFixed(2)}:d=0.8[v]`,
    `[1:a]volume=0.92,afade=t=out:st=${(total - 2.4).toFixed(2)}:d=2.4[bed]`,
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
  run(['-ss', '1.8', '-i', final, '-frames:v', '1', '-q:v', '3', poster], 'poster');

  fs.copyFileSync(final, path.join(REVIEW, 'signal-maze-intro.mp4'));
  fs.copyFileSync(poster, path.join(REVIEW, 'poster.jpg'));
  fs.copyFileSync(assFile, path.join(REVIEW, 'signal-maze-intro.ass'));

  const mb = (fs.statSync(final).size / 1024 / 1024).toFixed(1);
  console.log(`\n${path.relative(ROOT, final)} — ${mb} MB, ${total.toFixed(1)}s`);

  if (!keep) {
    for (const f of fs.readdirSync(TMP)) {
      if (f.endsWith('.ass') || f.endsWith('.wav')) continue;
      fs.rmSync(path.join(TMP, f), { recursive: true, force: true });
    }
  }
}

main();
