'use strict';

/**
 * Regenerates the Video Lessons backdrops: four photographs, one per
 * "backdrop" choice in the studio.
 *
 * They are committed assets — the app never calls the model at runtime, and
 * ffmpeg composites them locally. Run this only when the artwork should
 * change; every run bills the image API.
 *
 *   FOROPENCODE_API_KEY=... node tools/generate-lesson-images.js
 *
 * `FOROPENCODE_BASE_URL` is optional (defaults to the OpenAI-compatible root).
 *
 * Composition brief: the frame is darkened and overlaid with a word at 30%
 * height and a meaning line under it, so the middle of the image must stay
 * quiet. No text, no people, no logos — and no strong vertical lines through
 * the centre, which would fight the typography.
 */

const fs = require('node:fs/promises');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const API_URL = process.env.FOROPENCODE_BASE_URL || 'https://foropencode.com/v1';
const API_KEY = process.env.FOROPENCODE_API_KEY;
const MODEL = 'gpt-image-2.6-sunburst';
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'lessons');

const STYLE =
  'cinematic editorial photograph for a calm study app, realistic photography, no people, no text, no logos, no handwriting, quiet deep-toned palette, soft directional light, uncluttered centre of frame, 3:2 landscape';

const scenes = [
  {
    // Square: this one is the Hub card's outside icon, not a film backdrop.
    // The model returns 1024², the repo keeps 512² — see `shrink` below.
    id: 'entry',
    size: '1024x1024',
    shrink: 512,
    prompt: `Square photograph of a small mirrorless camera on a wooden tripod standing in front of a large blank green chalkboard, a folded linen cloth and a notebook on the desk below, warm late-afternoon light from the left, soft dust in the air, deep green and amber palette, centred composition with quiet space around the camera, ${STYLE}, square 1:1.`,
  },
  {
    id: 'lecture-hall',
    prompt: `Empty lecture hall seen from the back rows, rows of wooden desks receding into soft shadow, a large blank chalkboard at the front, warm afternoon light through tall side windows, dust in the air, ${STYLE}.`,
  },
  {
    id: 'studio-desk',
    prompt: `A quiet recording studio desk at night, a microphone off to one side, an open notebook and a cup of tea on dark walnut, a warm desk lamp on the left, deep green and amber tones, empty space in the middle, ${STYLE}.`,
  },
  {
    id: 'notes-wall',
    prompt: `Close view of a study wall covered with pinned blank index cards and graph paper, a few pencils in a jar on the shelf below, morning light raking across the paper texture, warm paper whites and muted greens, ${STYLE}.`,
  },
  {
    id: 'night-class',
    prompt: `A classroom at dusk with the lights half on, empty chairs and a desk in the foreground, deep teal shadows and a soft pool of light from a single window, city bokeh outside, ${STYLE}.`,
  },
];

function decodeImage(data) {
  if (typeof data?.b64_json === 'string' && data.b64_json) {
    return Buffer.from(data.b64_json, 'base64');
  }
  if (typeof data?.url === 'string' && data.url.startsWith('https://')) {
    return data.url;
  }
  throw new Error('Image response did not contain PNG data or a secure URL');
}

async function getBytes(value) {
  if (Buffer.isBuffer(value)) return value;
  const response = await fetch(value, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error(`Image download failed (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

/**
 * The icon is displayed at 40 px; keeping the 1024² master would mean shipping
 * 2 MB for a thumbnail and a visible blank tile while it decodes. ffmpeg is
 * already a project dependency (the videos need it), so it does the downscale.
 * Without ffmpeg the full-size file is kept — a heavy icon beats a broken build.
 */
function shrink(file, size) {
  const bin = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const candidates = [
    process.env.BAI_FFMPEG,
    path.join(__dirname, 'ffmpeg', bin),
    path.join(__dirname, '..', 'tools', 'ffmpeg', bin),
    bin,
  ].filter(Boolean);
  const tmp = file.replace(/\.png$/, '-small.png');
  for (const candidate of candidates) {
    try {
      execFileSync(
        candidate,
        [
          '-y',
          '-hide_banner',
          '-loglevel',
          'error',
          '-i',
          file,
          '-vf',
          `scale=${size}:${size}:flags=lanczos`,
          '-compression_level',
          '9',
          tmp,
        ],
        { stdio: 'ignore' },
      );
      return fs.rename(tmp, file);
    } catch {
      /* try the next candidate */
    }
  }
  process.stdout.write(`${path.basename(file)}: ffmpeg not found, kept full size\n`);
  return Promise.resolve();
}

async function generate(scene) {
  const response = await fetch(`${API_URL.replace(/\/$/, '')}/images/generations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      prompt: scene.prompt,
      n: 1,
      size: scene.size || '1536x1024',
      quality: 'medium',
      output_format: 'png',
      background: 'opaque',
    }),
    signal: AbortSignal.timeout(300_000),
  });

  if (!response.ok) {
    throw new Error(`${scene.id}: image API returned HTTP ${response.status}`);
  }

  const payload = await response.json();
  const bytes = await getBytes(decodeImage(payload.data?.[0]));
  if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    throw new Error(`${scene.id}: response was not a PNG image`);
  }
  const out = path.join(OUTPUT_DIR, `${scene.id}.png`);
  await fs.writeFile(out, bytes);
  if (scene.shrink) await shrink(out, scene.shrink);
  const final = await fs.stat(out);
  return { id: scene.id, bytes: final.size };
}

async function main() {
  if (!API_KEY) throw new Error('Set FOROPENCODE_API_KEY in the process environment');
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  // `--only=entry,studio-desk` regenerates a subset; a plain run does all five.
  const only = (process.argv.find((a) => a.startsWith('--only=')) || '').split('=')[1];
  const picked = only ? scenes.filter((scene) => only.split(',').includes(scene.id)) : scenes;
  if (!picked.length) throw new Error('nothing matched --only=' + only);
  for (const scene of picked) {
    const result = await generate(scene);
    process.stdout.write(`${result.id}: saved (${result.bytes} bytes)\n`);
  }
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
