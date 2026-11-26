'use strict';

/**
 * tools/gen-streak-art.js — the four check-in medals.
 *
 * These deliberately do **not** share the brass-on-navy look of the two
 * completion medals: a 7-day sticker should feel like a sticker, and a 365-day
 * card should feel like the night it ends. Four art directions, one job each:
 *
 *   streak-7    risograph mint + lemon      a sprout cracking the ground
 *   streak-30   retro travel poster orange  a path climbing to the sun
 *   streak-100  pop-constructivist coral    a badge of a hundred tally marks
 *   streak-365  art-nouveau indigo + pearl  a phoenix leaving the seed
 *
 * Every face reserves a clean band in the lower quarter. The renderer types the
 * day count there in DOM text, so the number is crisp at any size and never
 * depends on the model getting digits right.
 *
 * Credentials come from the environment, never the repo:
 *   IMG_API_KEY   the channel key
 *
 *   node tools/gen-streak-art.js [--force] [--only streak-7]
 *
 * Raw output: 素材/勋章/raw/*.png
 * Shipped:    assets/img/medals/*.jpg  (720×960)
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, '素材', '勋章', 'raw');
const OUT = path.join(ROOT, 'assets', 'img', 'medals');
const FFMPEG = path.join(__dirname, 'ffmpeg', 'ffmpeg.exe');

const API_URL = (process.env.IMG_API_URL || 'https://foropencode.com').replace(/\/+$/, '');
const API_KEY = process.env.IMG_API_KEY || '';
const MODEL = process.env.IMG_MODEL || 'gpt-image-2.6-sunburst';

const argv = process.argv.slice(2);
const force = argv.includes('--force');
const onlyAt = argv.indexOf('--only');
const only =
  onlyAt > -1
    ? String(argv[onlyAt + 1] || '')
        .split(',')
        .filter(Boolean)
    : null;

/** Shared only where sharing is safe: print texture and "no text". */
const PRINT = 'visible print grain, flat matte inks, no text, no letters, no numbers, no watermark';
const CARD = 'A vertical 3:4 card seen straight on, filling the frame';

const BAND = 'Across the lower quarter of the card, a clean empty';

const SPECS = [
  {
    id: 'streak-7-front',
    prompt:
      `${CARD}. A bright risograph poster: mint-green sky above warm sand, a tiny two-leaf sprout ` +
      'pushing up through a crack in the ground, a half sun rising behind it with three chunky ' +
      'rays, rounded flat shapes, a slight offset between the two ink layers. ' +
      `${BAND} cream label band with a thin dark rule above and below, nothing written on it. ` +
      `Cheerful, young, optimistic palette of mint, lemon and sand. ${PRINT}.`,
  },
  {
    id: 'streak-30-front',
    prompt:
      `${CARD}. A retro travel poster: tangerine and coral sky fading into deep cobalt at the top, ` +
      'a winding cream path climbing three layered hills toward a large setting sun, a few tiny ' +
      'birds, halftone dots in the sky. ' +
      `${BAND} cream ribbon banner with notched ends, nothing written on it. ` +
      `Warm, energetic, mid-century poster feel. ${PRINT}.`,
  },
  {
    id: 'streak-100-front',
    prompt:
      `${CARD}. A bold pop-constructivist poster: hot coral-red ground, ink-black diagonal blocks, ` +
      'one electric-blue circle, and a large round badge built out of radiating tally strokes and ' +
      'halftone dots, as if a hundred marks had been made into a sun. High contrast, confident. ' +
      `${BAND} black plaque with a thin coral outline, nothing written on it. ${PRINT}.`,
  },
  {
    id: 'streak-365-front',
    prompt:
      `${CARD}. An ethereal art-nouveau night: deep indigo sky, fine pearl-white ornamental ` +
      'linework, a phoenix-butterfly with translucent iridescent wings rising out of a cracked seed ' +
      'pod, soft gold dust and small stars. Quiet, luminous, a little ceremonial. ' +
      `${BAND} pearl plaque with a fine gold border, nothing written on it. ${PRINT}.`,
  },
  {
    id: 'back-paper',
    crop: '960:1280:32:104',
    prompt:
      'The back of a vertical 3:4 card, seen straight on: warm cream paper with a fine concentric ' +
      'guilloche pattern in pale sand, a small circular embossed seal in the centre carrying a ' +
      `sprout, and a thin rule inset from the edge. Flat lay, quiet. ${PRINT}.`,
  },
];

async function generate(spec) {
  const body = { model: MODEL, prompt: spec.prompt, n: 1, size: '1024x1536' };
  const res = await fetch(`${API_URL}/v1/images/generations`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(240000),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${spec.id}: HTTP ${res.status} ${text.slice(0, 200)}`);
  }
  const json = await res.json();
  const item = (json.data || [])[0] || {};
  if (!item.b64_json) throw new Error(`${spec.id}: no b64_json`);
  return Buffer.from(item.b64_json, 'base64');
}

/**
 * Same 720×960 target as the completion cards, so one CSS component can hold
 * all six. The default crop trims the paper margin the model leaves around the
 * card; a face whose composition sits differently can override it per spec.
 */
const DEFAULT_CROP = '960:1280:32:104';

function finish(spec) {
  const src = path.join(RAW, `${spec.id}.png`);
  const out = path.join(OUT, `${spec.id}.jpg`);
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      src,
      '-vf',
      `crop=${spec.crop || DEFAULT_CROP},scale=720:-2:flags=lanczos`,
      '-q:v',
      '4',
      out,
    ],
    { stdio: 'inherit' },
  );
  console.log(`         → ${spec.id}.jpg  ${Math.round(fs.statSync(out).size / 1024)} KB`);
}

async function runPool(specs, limit) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, specs.length) }, async () => {
    while (cursor < specs.length) {
      const spec = specs[cursor];
      cursor += 1;
      const raw = path.join(RAW, `${spec.id}.png`);
      if (fs.existsSync(raw) && !force) {
        console.log(`skip     ${spec.id}.png`);
      } else {
        const started = Date.now();
        try {
          const png = await generate(spec);
          fs.writeFileSync(raw, png);
          console.log(
            `ok       ${spec.id}.png — ${Math.round(png.length / 1024)} KB in ` +
              `${((Date.now() - started) / 1000).toFixed(0)}s`,
          );
        } catch (err) {
          console.error(`failed   ${err.message}`);
          continue;
        }
      }
      finish(spec);
    }
  });
  await Promise.all(workers);
}

(async () => {
  if (!API_KEY) {
    console.error('IMG_API_KEY is not set');
    process.exit(1);
  }
  fs.mkdirSync(RAW, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });
  await runPool(
    SPECS.filter((s) => !only || only.includes(s.id)),
    3,
  );
})();
