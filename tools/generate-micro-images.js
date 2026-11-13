'use strict';

/**
 * Regenerates the Micro Learning artwork: one entry icon plus one backdrop
 * per session length (3 / 5 / 10 minutes).
 *
 * The images are committed as local assets — the app never calls the model
 * at runtime. Run this only when the artwork should change; every run bills
 * the image API.
 *
 *   FOROPENCODE_API_KEY=... node tools/generate-micro-images.js
 *
 * `FOROPENCODE_BASE_URL` is optional (defaults to the OpenAI-compatible root).
 */

const fs = require('node:fs/promises');
const path = require('node:path');

const API_URL = process.env.FOROPENCODE_BASE_URL || 'https://foropencode.com/v1';
const API_KEY = process.env.FOROPENCODE_API_KEY;
const MODEL = 'gpt-image-2.6-sunburst';
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'micro');

const STYLE =
  'quiet cinematic editorial photograph for a calm language-learning app, realistic photography, uncluttered quiet atmosphere, no people, no text, no logos, no handwriting, soft natural midtones with no blown highlights';

const scenes = [
  {
    id: 'entry',
    size: '1024x1024',
    prompt: `Square close-up photograph, a small open pocket notebook with a single pen resting on a pale oak desk beside a ceramic cup of tea, a folded sage-green cloth and a sprig of eucalyptus at the edge, soft late-morning window light, shallow depth of field, warm and calm, ${STYLE}, square 1:1 composition.`,
  },
  {
    id: 'focus-3',
    size: '1536x1024',
    prompt: `Wide photograph of a bright windowsill desk for a three-minute break, a slim open notebook, a cup of green tea, one small potted plant, white oak surface and sheer daylight, airy and crisp, ${STYLE}, landscape 3:2 with clean space in the middle.`,
  },
  {
    id: 'focus-5',
    size: '1536x1024',
    prompt: `Wide photograph of a warm afternoon study desk for a five-minute session, an open book with blank pages, reading glasses and a cup of coffee on a walnut desk, soft sunlight and a linen curtain, calm and focused, ${STYLE}, landscape 3:2 with clean space in the middle.`,
  },
  {
    id: 'focus-10',
    size: '1536x1024',
    prompt: `Wide photograph of a desk at dusk for a ten-minute deep session, a single desk lamp casting a soft pool of warm light over an open notebook and pen, a dark window with distant city bokeh, deep green shadows, ${STYLE}, landscape 3:2 with clean space in the middle.`,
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
      size: scene.size,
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
  await fs.writeFile(path.join(OUTPUT_DIR, `${scene.id}.png`), bytes);
  return { id: scene.id, bytes: bytes.length };
}

async function main() {
  if (!API_KEY) throw new Error('Set FOROPENCODE_API_KEY in the process environment');
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  for (const scene of scenes) {
    const result = await generate(scene);
    process.stdout.write(`${result.id}: saved (${result.bytes} bytes)\n`);
  }
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
