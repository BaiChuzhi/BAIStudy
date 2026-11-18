'use strict';

/**
 * Regenerates the lobby's game covers (the three cabinets still being built).
 *
 *   FOROPENCODE_API_KEY=... node tools/generate-game-covers.js
 *   ... --only=word-duel
 *
 * Committed assets, read at runtime — the app never calls the model. The hall
 * is dark navy with gold rules, so the brief asks for a dark table, one warm
 * light source and no text on the props: the card draws its own labels on top.
 */

const fs = require('node:fs/promises');
const path = require('node:path');

const API_URL = process.env.FOROPENCODE_BASE_URL || 'https://foropencode.com/v1';
const API_KEY = process.env.FOROPENCODE_API_KEY;
const MODEL = 'gpt-image-2.6-sunburst';
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'games');

const STYLE =
  'cinematic still life photograph, dark walnut table, deep navy shadows, one warm gold light source from the upper left, realistic materials, no people, no hands, no text, no letters, no logos, quiet and moody, 3:2 landscape';

const scenes = [
  {
    id: 'word-duel',
    prompt: `Two small stacks of blank wooden word tiles facing each other across a dark table, a thin line of gold light between them like a duel line, one tile standing upright in the middle, ${STYLE}.`,
  },
  {
    id: 'memory-flip',
    prompt: `A neat grid of blank playing cards face down on dark velvet, one card flipped face up showing an empty warm-ivory surface, soft gold rim light on the cards, ${STYLE}.`,
  },
  {
    id: 'word-chain',
    prompt: `Blank wooden letter blocks linked end to end in a winding chain across a dark table, the nearest block catching a warm highlight, the rest fading into shadow, ${STYLE}.`,
  },
];

function decodeImage(data) {
  if (typeof data?.b64_json === 'string' && data.b64_json) {
    return Buffer.from(data.b64_json, 'base64');
  }
  if (typeof data?.url === 'string' && data.url.startsWith('https://')) return data.url;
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
      size: '1536x1024',
      quality: 'medium',
      output_format: 'png',
      background: 'opaque',
    }),
    signal: AbortSignal.timeout(300_000),
  });
  if (!response.ok) throw new Error(`${scene.id}: image API returned HTTP ${response.status}`);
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
  const only = (process.argv.find((a) => a.startsWith('--only=')) || '').split('=')[1];
  const picked = only ? scenes.filter((s) => only.split(',').includes(s.id)) : scenes;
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
