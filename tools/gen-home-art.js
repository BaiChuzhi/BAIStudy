'use strict';

/**
 * tools/gen-home-art.js — the plates the home page was missing.
 *
 * The home hero used one still-life and the rest of the page was type and
 * icons, so a project with twelve courses, two games and twenty-seven
 * capabilities looked like a to-do app. These five plates carry the shelves.
 *
 * One style clause for all five: the shipped hero.png is a soft gouache
 * still-life on warm cream paper with sage, terracotta and sand — anything
 * glossier or darker would read as a different product.
 *
 * Credentials come from the environment, never the repo:
 *   IMG_API_URL   default https://foropencode.com
 *   IMG_API_KEY   the channel key
 *   IMG_MODEL     default gpt-image-2.6-sunburst
 *
 *   node tools/gen-home-art.js [--force] [--only hero,games]
 *
 * Raw output: 素材/首页配图/raw/*.png
 * Shipped:    assets/home/*.jpg
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, '素材', '首页配图', 'raw');
const OUT = path.join(ROOT, 'assets', 'home');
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

/** Matches `assets/img/hero.png`: gouache, cream paper, muted sage. */
const STYLE =
  'Soft gouache still-life illustration on a warm cream paper background (#F2EEE3), muted palette of ' +
  'sage green, pale terracotta, sand and warm grey, gentle diffuse daylight from the upper left, ' +
  'subtle paper grain, flat matte shading with very soft long shadows, no outlines, minimal calm ' +
  'composition with generous empty paper around the objects, no text, no letters, no numbers, ' +
  'no watermark, no border, no UI';

const SPECS = [
  {
    id: 'hero',
    prompt:
      'An open notebook with a sage-green cover lies flat, and around it, arranged like a quiet ' +
      'desk at the end of a working day: a small stack of index cards, a brass compass, a single ' +
      'glowing amber circuit tile the size of a domino, and a cream cup of tea. The objects should ' +
      `suggest study and play at once, without clutter. ${STYLE}.`,
  },
  {
    id: 'courses',
    prompt:
      'Four cloth-bound books stacked slightly askew, the top one open with a thin terracotta ' +
      `ribbon marker hanging out, a pencil resting against the stack, nothing else. ${STYLE}.`,
  },
  {
    id: 'games',
    prompt:
      'A small handmade board game on the paper: a winding path of pale tiles, two simple wooden ' +
      'pawns, one brass token and a single six-sided die, arranged as if a game just paused. The ' +
      `mood is playful but still and quiet, not a product shot. ${STYLE}.`,
  },
  {
    id: 'practice',
    prompt:
      'A fan of blank index cards held by a brass ring, one card standing upright, and a small ' +
      `round kitchen timer beside them set to a quarter turn. ${STYLE}.`,
  },
  {
    id: 'atlas',
    prompt:
      'A small brass compass lying open on a folded paper map with soft abstract contours, a ' +
      `pencil and a paper clip beside it, the map mostly empty parchment. ${STYLE}.`,
  },
];

async function generate(spec) {
  const body = { model: MODEL, prompt: spec.prompt, n: 1, size: '1536x1024' };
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
 * Hero keeps 3:2 (the block is close to that); the shelf plates are 4:3 so
 * four of them sit in a row without a letterbox.
 */
function finish(spec) {
  const src = path.join(RAW, `${spec.id}.png`);
  const out = path.join(OUT, `${spec.id}.jpg`);
  const filter =
    spec.id === 'hero'
      ? 'scale=1200:-2:flags=lanczos'
      : 'crop=1365:1024:86:0,scale=900:-2:flags=lanczos';
  execFileSync(
    FFMPEG,
    ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-vf', filter, '-q:v', '4', out],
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
