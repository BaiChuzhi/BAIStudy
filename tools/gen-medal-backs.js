'use strict';

/**
 * tools/gen-medal-backs.js — one back per medal.
 *
 * The first version shipped a single generic back for all six cards, which made
 * every medal feel like a printout with someone else's paper behind it. A card
 * that turns 360° needs a back that belongs to it: the same palette, the same
 * emblem language, and a restrained centre seal instead of a headline.
 *
 *   node tools/gen-medal-backs.js [--force] [--only streak-7-back]
 *
 * Raw:     素材/勋章/raw/<id>.png
 * Shipped: assets/img/medals/<id>.jpg   (720×960)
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

const CARD = 'The back of a vertical 3:4 collector card, seen straight on, filling the frame';
const QUIET =
  'quiet, symmetrical, nothing to read, no text, no letters, no numbers, no watermark, no border strip';

const SPECS = [
  {
    id: 'code-clash-back',
    prompt:
      `${CARD}. Deep ink-navy grained leather, a thin brass rule inset from the edge, and one small ` +
      'circular brass seal in the centre embossed with a straight sword laid across a curly bracket; ' +
      `five tiny brass dots in a row near the bottom edge. Aged brass, soft chiaroscuro light. ${QUIET}.`,
  },
  {
    id: 'signal-maze-back',
    prompt:
      `${CARD}. Deep ink-navy grained leather, a thin brass rule inset from the edge, and one small ` +
      'circular brass seal in the centre embossed with a circuit trace turning into a square waveform; ' +
      `three tiny brass dots near the bottom edge. Aged brass, soft chiaroscuro light. ${QUIET}.`,
  },
  {
    id: 'streak-7-back',
    prompt:
      `${CARD}. Mint-green risograph paper with visible ink grain, a thin dark-green rule inset from ` +
      'the edge, and one cream circular label in the centre carrying a small two-leaf sprout; a few ' +
      `pale lemon dots scattered. Cheerful and young. ${QUIET}.`,
  },
  {
    id: 'streak-30-back',
    prompt:
      `${CARD}. Tangerine-and-coral printed paper with halftone grain, a thin cobalt rule inset from ` +
      'the edge, and one cream circle in the centre carrying a tiny setting sun over two hills; a ' +
      `warm gradient from coral to cobalt near the top. ${QUIET}.`,
  },
  {
    id: 'streak-100-back',
    prompt:
      `${CARD}. Hot coral-red printed paper with black half-tone dots and one diagonal black block, ` +
      'a black circle in the centre carrying a ring of cream tally strokes, and a thin electric-blue ' +
      `rule inset from the edge. Bold, high contrast. ${QUIET}.`,
  },
  {
    id: 'streak-365-back',
    prompt:
      `${CARD}. Deep indigo night paper with fine gold constellation lines and small stars, a thin ` +
      'gold rule inset from the edge, and one pearl-white circle in the centre carrying a small ' +
      `phoenix silhouette in gold line. Luminous, ceremonial. ${QUIET}.`,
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

/** Same box as the fronts so one component holds every face. */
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
