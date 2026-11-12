'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const API_URL = process.env.FOROPENCODE_BASE_URL || 'https://foropencode.com/v1';
const API_KEY = process.env.FOROPENCODE_API_KEY;
const MODEL = 'gpt-image-2.6-sunburst';
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'scenarios');

const scenes = [
  {
    id: 'cafe',
    prompt:
      'Wide cinematic editorial photograph for a calm language-learning app, an intimate modern neighborhood cafe in the morning, pale oak counter, ceramic coffee cup, large rain-speckled window with a softly visible city street, natural warm daylight, subtle sage-green accents, realistic photography, quiet human-scale atmosphere, no people, no text, no logos, composition with clean midtone areas and no strong highlights, landscape 3:2.',
  },
  {
    id: 'airport',
    prompt:
      'Wide cinematic editorial photograph for a calm language-learning app, a contemporary international airport gate at early morning, large windows, a few softly defocused aircraft silhouettes on the apron, restrained architectural details, cool daylight balanced with warm wood seating, realistic photography, quiet spacious atmosphere, no people, no text, no logos, composition with clean midtone areas and no strong highlights, landscape 3:2.',
  },
  {
    id: 'interview',
    prompt:
      'Wide cinematic editorial photograph for a calm language-learning app, a thoughtful small interview meeting room with a round oak table, two empty chairs, notebook and water glasses, soft daylight through a window, muted green plants and warm neutral materials, realistic photography, calm professional atmosphere, no people, no text, no logos, composition with clean midtone areas and no strong highlights, landscape 3:2.',
  },
  {
    id: 'clinic',
    prompt:
      'Wide cinematic editorial photograph for a calm language-learning app, a welcoming modern clinic consultation room, clean desk, stethoscope and a potted plant, frosted daylight window, pale blue-green details with warm natural wood, realistic photography, reassuring and uncluttered atmosphere, no people, no text, no logos, composition with clean midtone areas and no strong highlights, landscape 3:2.',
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
      size: '1536x1024',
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
