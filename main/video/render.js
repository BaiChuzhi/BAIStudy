'use strict';

/**
 * render.js — the job that turns scenes into an mp4.
 *
 * Shape of a render:
 *   1. prepare   copy the backdrop + fonts into the job dir, write one text
 *                file per line (drawtext cannot take Chinese inline safely)
 *   2. voice     one PowerShell pass, one wav per scene (optional)
 *   3. scenes    one ffmpeg process per scene: Ken Burns + veil + text + fades
 *   4. concat    the scene files share codec parameters, so they join with
 *                `-c copy` — no second generation of lossy video
 *   5. poster    one frame becomes the thumbnail in the history list
 *
 * Only one job runs at a time, by design: two renders would fight for the
 * encoder and the progress bar would be a lie. A second request is answered
 * with `BUSY`, and the UI disables the button anyway while one is running.
 *
 * Everything runs from a throw-away directory in the temp folder; the finished
 * file is copied into userData/videos, so a cancelled or failed render never
 * leaves a half video in the library.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { app } = require('electron');

const ffmpeg = require('./ffmpeg');
const tts = require('./tts');
const library = require('./library');
const { normalize, wrap, VideoError, LIMITS } = require('./scenes');

const BACKGROUNDS = {
  lecture: 'lecture-hall.png',
  studio: 'studio-desk.png',
  notes: 'notes-wall.png',
  dark: 'night-class.png',
};

const state = { job: null };

function id() {
  return (
    Date.now().toString(36) +
    '-' +
    Math.random().toString(36).slice(2, 6) +
    Math.random().toString(36).slice(2, 4)
  );
}

function exists(file) {
  try {
    return fs.statSync(file).size > 0;
  } catch {
    return false;
  }
}

function backgroundFile(key) {
  const name = BACKGROUNDS[key] || BACKGROUNDS.lecture;
  const roots = [
    path.join(app.getAppPath(), 'assets', 'lessons'),
    path.join(__dirname, '..', '..', 'assets', 'lessons'),
  ];
  for (const root of roots) {
    const file = path.join(root, name);
    if (exists(file)) return file;
  }
  return '';
}

/** Run ffmpeg, reporting `out_time_us` as a 0–1 fraction of `seconds`. */
function runFfmpeg(bin, args, opts) {
  const o = opts || {};
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd: o.cwd, windowsHide: true });
    if (o.onChild) o.onChild(child);
    let stderr = '';
    let last = 0;
    const onData = (buf) => {
      const text = String(buf);
      if (o.onProgress) {
        const match = /out_time_us=(\d+)/.exec(text);
        if (match && o.seconds) {
          const done = Math.min(o.seconds, Number(match[1]) / 1e6);
          const now = Date.now();
          if (now - last > 110) {
            last = now;
            o.onProgress(done / o.seconds);
          }
        }
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', (buf) => {
      stderr = (stderr + String(buf)).slice(-4000);
    });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      if (o.cancelled && o.cancelled()) return reject(new VideoError('CANCELLED', 'cancelled'));
      if (code === 0) return resolve({ stderr });
      reject(
        new VideoError(
          'FFMPEG_FAILED',
          (stderr.split('\n').filter(Boolean).slice(-3).join(' ') || 'exit ' + code).slice(0, 400),
        ),
      );
    });
  });
}

function write(file, body) {
  fs.writeFileSync(file, body, 'utf8');
}

/**
 * The filter graph for one scene. Kept as a separate file (not a CLI argument)
 * because it is long, contains commas and quotes, and Windows command-line
 * quoting would mangle it.
 */
function sceneFilter(scene, spec, fonts, dur, index) {
  const W = spec.width;
  const H = spec.height;
  const fps = spec.fps;
  const zoomStep = (0.06 / Math.max(1, dur * fps)).toFixed(6);
  const titleSize = spec.kind === 'words' ? 62 : 46;
  const titleLines = wrap(scene.title, spec.kind === 'words' ? 20 : 18, 2);
  const bodyLines = wrap(scene.body, 30, 4);
  const parts = [];

  parts.push(
    `[0:v]scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase,crop=${W * 2}:${H * 2},` +
      `zoompan=z='min(zoom+${zoomStep},1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${fps}`,
  );
  // A flat veil, not a gradient: it has to hold up under ffmpeg's own fade
  // and the 60 px type, and a vignette would darken the corners unevenly.
  parts.push('drawbox=x=0:y=0:w=iw:h=ih:color=0x08120F@0.56:t=fill');

  const font = fonts.cjk || fonts.latin;
  const latin = fonts.latin || fonts.cjk;
  // A line is drawn with the face that actually has its glyphs: Segoe UI has
  // no CJK ideographs (a Chinese kicker would come out as tofu boxes), and
  // YaHei has no proper IPA. Pick per line, not per film.
  const hasCjk = (text) => /[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/.test(text);
  const fontFor = (text) => (hasCjk(text) ? font : latin);

  function drawLine(lineFile, fontFile, size, color, x, y, bold) {
    return (
      `drawtext=fontfile=${fontFile}:textfile=${lineFile}:fontcolor=${color}:fontsize=${size}` +
      `:x=${x}:y=${y}:shadowcolor=0x000000@0.5:shadowx=0:shadowy=${bold ? 3 : 2}`
    );
  }

  const esc = (line) => line.replace(/\n/g, ' ');
  const files = [];
  const addLine = (name, line, fontFile, size, color, x, y, bold) => {
    const file = `${name}-${index}.txt`;
    write(path.join(spec.dir, file), esc(line));
    files.push(file);
    parts.push(drawLine(file, fontFile, size, color, x, y, bold));
  };

  if (scene.kicker)
    addLine('kicker', scene.kicker, fontFor(scene.kicker), 20, '0xCBDFD2@0.82', 72, 64, false);

  let y = Math.round(H * 0.3);
  titleLines.forEach((line, i) => {
    addLine(
      'title' + i,
      line,
      fontFor(line),
      titleSize,
      '0xF4F8F2',
      '(w-tw)/2',
      y + i * Math.round(titleSize * 1.22),
      true,
    );
  });
  y = y + titleLines.length * Math.round(titleSize * 1.22) + Math.round(H * 0.04);

  bodyLines.forEach((line, i) => {
    addLine('body' + i, line, fontFor(line), 27, '0xE4EDE4@0.9', '(w-tw)/2', y + i * 40, false);
  });

  if (scene.foot)
    addLine('foot', scene.foot, fontFor(scene.foot), 18, '0xCBDFD2@0.62', 72, H - 62, false);

  parts.push(`fade=t=in:st=0:d=0.4,fade=t=out:st=${Math.max(0.5, dur - 0.45).toFixed(2)}:d=0.45`);
  parts.push('format=yuv420p');
  const chain = parts.join(',') + '[v]';
  const audio = `[1:a]apad,atrim=0:${dur},asetpts=N/SR/TB[a]`;
  return { graph: chain + ';' + audio, files };
}

async function renderScene(job, scene, index, onProgress, cancel) {
  const dir = job.dir;
  const dur = scene.seconds;
  const bg = job.background;
  const fonts = job.fonts;
  const spec = {
    kind: job.spec.kind,
    width: job.spec.width,
    height: job.spec.height,
    fps: job.spec.fps,
    dir,
  };

  const { graph } = sceneFilter(scene, spec, fonts, dur, index + 1);
  write(path.join(dir, 'filter-' + index + '.txt'), graph);

  const voice = path.join(dir, 'voice-' + index + '.wav');
  const useVoice = job.voiceMade.has(index) && exists(voice);
  const args = ['-y', '-hide_banner', '-nostats', '-loglevel', 'error', '-progress', 'pipe:1'];
  if (bg) {
    args.push('-loop', '1', '-t', String(dur), '-framerate', String(spec.fps), '-i', bg);
  } else {
    // No backdrop on disk: a flat card colour is still a valid film, and it
    // keeps the feature usable before `assets/lessons` has been generated.
    args.push(
      '-f',
      'lavfi',
      '-i',
      `color=c=0x101A16:s=${spec.width}x${spec.height}:r=${spec.fps}:d=${dur}`,
    );
  }
  if (useVoice) args.push('-i', 'voice-' + index + '.wav');
  else args.push('-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=44100:cl=stereo');
  args.push(
    job.filterFlag,
    'filter-' + index + '.txt',
    '-map',
    '[v]',
    '-map',
    '[a]',
    '-t',
    String(dur),
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '21',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-ar',
    '44100',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    'scene-' + index + '.mp4',
  );

  await runFfmpeg(job.bin, args, {
    cwd: dir,
    seconds: dur,
    onProgress,
    cancel,
    onChild: (child) => {
      job.child = child;
    },
  });
  job.child = null;
  return 'scene-' + index + '.mp4';
}

/**
 * Kick off a render and answer *immediately* with the job id.
 *
 * The IPC call must not stay open for the length of the encode: the renderer
 * needs the id to match the progress events that start arriving right away,
 * and a slow render must never look like a hung request.
 *
 * @returns {Promise<{ok:true, jobId:string, seconds:number, total:number}>}
 */
async function start(payload, emit) {
  if (state.job) throw new VideoError('BUSY', 'a video is already rendering');
  const spec = normalize(payload);
  const bin = await ffmpeg.resolve();
  if (!bin.ok) throw new VideoError('NO_FFMPEG', bin.error);

  const jobId = id();
  const dir = path.join(os.tmpdir(), 'bai-video-' + jobId);
  fs.mkdirSync(dir, { recursive: true });

  const bgSource = backgroundFile(payload && payload.background);
  let background = '';
  if (bgSource) {
    background = 'bg' + (path.extname(bgSource) || '.jpg');
    try {
      fs.linkSync(bgSource, path.join(dir, background));
    } catch {
      fs.copyFileSync(bgSource, path.join(dir, background));
    }
  }

  const job = {
    id: jobId,
    dir,
    bin: bin.path,
    // ffmpeg 7+ takes a filter graph from a file as `-/filter_complex <file>`;
    // older builds only know `-filter_complex_script`.
    filterFlag: bin.major >= 7 ? '-/filter_complex' : '-filter_complex_script',
    spec,
    background,
    backgroundKey: payload && payload.background ? String(payload.background) : 'lecture',
    fonts: ffmpeg.linkFonts(dir),
    voiceMade: new Set(),
    canceled: false,
    child: null,
    startedAt: Date.now(),
    emit: typeof emit === 'function' ? emit : () => {},
  };
  state.job = job;

  // Deliberately not awaited: the encode runs in the background and reports
  // through `job.emit`. Errors are already sent as a final `error` event, so
  // the floating promise only needs to swallow the rejection.
  runJob(job).catch(() => {});

  return { ok: true, jobId, seconds: spec.seconds, total: spec.scenes.length };
}

async function runJob(job) {
  const spec = job.spec;
  const scenes = spec.scenes;
  const send = (patch) => job.emit(Object.assign({ jobId: job.id, at: Date.now() }, patch));
  const cancel = () => job.canceled;
  const total = spec.scenes.length;
  let pct = 0;
  const setPct = (value, extra) => {
    pct = Math.max(pct, Math.min(99, Math.round(value * 10) / 10));
    send(Object.assign({ pct }, extra || {}));
  };
  const dir = job.dir;

  try {
    setPct(2, { stage: 'prepare', index: 0, total, message: spec.title });

    // 1. narration
    if (spec.voice) {
      const items = scenes
        .map((scene, index) => ({
          id: 'v' + index,
          text: scene.speak || scene.title,
          lang: /[\u4e00-\u9fff]/.test(scene.speak || scene.title) ? 'zh' : 'en',
          out: path.join(dir, 'voice-' + index + '.wav'),
          rate: spec.kind === 'words' ? -1 : 0,
        }))
        .filter((item) => item.text);
      setPct(4, { stage: 'voice', index: 0, total, message: items.length + ' lines' });
      const voice = await tts.synthesize(items);
      items.forEach((item, index) => {
        if (voice.made.includes(item.id) && exists(item.out)) job.voiceMade.add(index);
      });
      if (cancel()) throw new VideoError('CANCELLED', 'cancelled');
    }

    // 2. scenes
    const files = [];
    for (let i = 0; i < scenes.length; i++) {
      if (cancel()) throw new VideoError('CANCELLED', 'cancelled');
      const base = 10 + (i / total) * 80;
      const span = 80 / total;
      setPct(base, { stage: 'scene', index: i + 1, total });
      const file = await renderScene(
        job,
        scenes[i],
        i + 1,
        (fraction) => {
          setPct(base + span * fraction, { stage: 'scene', index: i + 1, total });
        },
        cancel,
      );
      files.push(file);
      setPct(base + span, { stage: 'scene', index: i + 1, total });
    }

    // 3. concat
    setPct(92, { stage: 'concat', index: total, total });
    write(path.join(dir, 'list.txt'), files.map((file) => `file '${file}'`).join('\n'));
    await runFfmpeg(
      job.bin,
      [
        '-y',
        '-hide_banner',
        '-nostats',
        '-loglevel',
        'error',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        'list.txt',
        '-c',
        'copy',
        '-movflags',
        '+faststart',
        'out.mp4',
      ],
      {
        cwd: dir,
        cancel,
        onChild: (child) => {
          job.child = child;
        },
      },
    );
    job.child = null;
    if (cancel()) throw new VideoError('CANCELLED', 'cancelled');

    // 4. poster + copy into the library
    setPct(96, { stage: 'poster', index: total, total });
    await runFfmpeg(
      job.bin,
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-ss',
        '0.8',
        '-i',
        'out.mp4',
        '-frames:v',
        '1',
        '-vf',
        'scale=640:-2',
        '-q:v',
        '4',
        'poster.jpg',
      ],
      { cwd: dir, cancel },
    ).catch(() => {});

    const paths = library.paths(job.id);
    fs.copyFileSync(path.join(dir, 'out.mp4'), paths.mp4);
    if (exists(path.join(dir, 'poster.jpg')))
      fs.copyFileSync(path.join(dir, 'poster.jpg'), paths.poster);

    const item = {
      id: job.id,
      title: spec.title,
      kind: spec.kind,
      subtitle: spec.subtitle,
      scenes: total,
      seconds: spec.seconds,
      width: spec.width,
      height: spec.height,
      voice: job.voiceMade.size > 0,
      size: fs.statSync(paths.mp4).size,
      background: job.backgroundKey || 'lecture',
      createdAt: Date.now(),
      tookMs: Date.now() - job.startedAt,
    };
    library.add(item);

    setPct(100, { stage: 'done', index: total, total, item });
    return item;
  } catch (err) {
    const code = (err && err.code) || 'RENDER_FAILED';
    send({
      stage: code === 'CANCELLED' ? 'cancelled' : 'error',
      pct,
      error: code === 'CANCELLED' ? '' : String((err && err.message) || '').slice(0, 300),
    });
    throw err instanceof VideoError ? err : new VideoError(code, String(err && err.message));
  } finally {
    state.job = null;
    fs.rm(dir, { recursive: true, force: true }, () => {});
  }
}

function cancel() {
  if (!state.job) return false;
  state.job.canceled = true;
  if (state.job.child) {
    try {
      state.job.child.kill();
    } catch {
      /* already gone */
    }
  }
  return true;
}

function busy() {
  return state.job
    ? {
        running: true,
        jobId: state.job.id,
        title: state.job.spec.title,
        scenes: state.job.spec.scenes.length,
      }
    : { running: false };
}

module.exports = { start, cancel, busy, backgroundFile, BACKGROUNDS, LIMITS };
