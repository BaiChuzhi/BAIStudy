'use strict';

/**
 * Regenerates the Dictation backdrops: three photographs, one per phase.
 *
 *   FOROPENCODE_API_KEY=... node tools/generate-dictation-images.js
 *   ... --only=listen          # one at a time
 *
 * Committed assets — the app never calls the model at runtime. Composition
 * brief: the listening and result photos sit behind a dark veil with white
 * type on top, so the centre must stay calm and the frame must forgive a
 * 16:9 crop from the middle.
 */

const fs = require('node:fs/promises');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const API_URL = process.env.FOROPENCODE_BASE_URL || 'https://foropencode.com/v1';
const API_KEY = process.env.FOROPENCODE_API_KEY;
const MODEL = 'gpt-image-2.6-sunburst';
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'dictation');

const STYLE =
  'cinematic editorial photograph for a calm study app, realistic photography, no people, no text, no letters, no logos, uncluttered centre of frame, soft directional light, muted natural palette, 3:2 landscape';

const scenes = [
  {
    // Square: the hub card's outside icon, not a card backdrop. The model
    // returns 1024², the repo keeps 512² (see `shrink`).
    id: 'entry',
    size: '1024x1024',
    shrink: 512,
    prompt: `Square photograph of a small studio microphone on a desk stand in front of a closed notebook, over-ear headphones resting beside it and a cup of tea at the edge, warm late-afternoon light from the left, deep green and amber palette, centred composition with quiet space around the microphone, ${STYLE}, square 1:1.`,
  },
  {
    id: 'headphones',
    prompt: `Over-ear headphones resting on a closed linen-bound notebook on a pale oak desk, a cup of tea beside them and a folded cloth at the edge, soft late-morning window light, shallow depth of field, warm and quiet, ${STYLE}.`,
  },
  {
    id: 'listen',
    prompt: `A small fabric-covered speaker with a soft glowing ring on a dark walnut desk at dusk, a cup of tea and a pencil beside it, one warm lamp casting a pool of amber light, deep green shadows, nights-of-listening mood, ${STYLE}.`,
  },
  {
    id: 'result',
    prompt: `An open notebook with blank ruled pages on a bright desk, a pencil resting across the page, a cup of coffee and a sprig of eucalyptus, fresh morning light from the left, calm feeling of finishing something, ${STYLE}.`,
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
 * The icon is displayed at 40 px; a 1024² master would mean shipping 2 MB for
 * a thumbnail. ffmpeg is already on the machine for the video lessons.
 */
function shrink(file, size) {
  const bin = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const candidates = [process.env.BAI_FFMPEG, path.join(__dirname, 'ffmpeg', bin), bin].filter(
    Boolean,
  );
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
