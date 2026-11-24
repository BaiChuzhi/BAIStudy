'use strict';

/**
 * tools/gen-home-art.js — the pictures the home page shows.
 *
 * The hero used one 4:3 still-life that had to be darkened by a CSS filter for
 * the dark theme, and the four shelf cards were type plus a 30px grey icon.
 * This script makes the six plates that replace them:
 *
 *   hero-day / hero-night   2:1 plates for the hero column, one per theme, so
 *                           dark mode gets a real night scene instead of a
 *                           brightness(0.58) filter over a daylight picture.
 *   stamp-*                 four 1:1 tiles that sit at 44px inside the shelf
 *                           cards — one object each, because anything busier
 *                           turns to mush at that size.
 *
 * One style clause for all of them, taken from docs/BRAND.md: warm ivory
 * paper, sage, brass, ink navy, a single rose accent, gouache grain.
 *
 * Credentials come from the environment, never the repo:
 *   IMG_API_URL   default https://foropencode.com
 *   IMG_API_KEY   the channel key
 *   IMG_MODEL     default gpt-image-2.6-sunburst
 *
 *   node tools/gen-home-art.js [--force] [--only hero-day,stamp-games]
 *
 * Raw output: 素材/首页配图/raw/*.png
 * Shipped:    assets/img/home/*.jpg
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, '素材', '首页配图', 'raw');
const OUT = path.join(ROOT, 'assets', 'img', 'home');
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

/**
 * The house style. Everything in this app is drawn in it: soft gouache on warm
 * paper, no outlines, one rose accent, and the paper is always visible.
 */
const STYLE =
  'Soft gouache illustration on warm ivory paper (#F3EFE6), muted palette of sage green (#7C8B7E), ' +
  'dusty brass (#B28E63), warm grey and ink navy (#1B2438), at most one small rose (#E3B8BA) accent, ' +
  'visible paper grain, flat matte shading with a very soft shadow, gentle diffuse daylight, ' +
  'calm and deliberate composition with generous empty paper, no outlines, no text, no letters, ' +
  'no numbers, no watermark, no border, no user interface';

const DESK =
  'An open cloth-bound book lies flat with a small living sprout growing out of its pages, four ' +
  'leaves and a thin stem, softly lit; beside it a small brass cup, a fan of three blank cards, and ' +
  'a matchbox-sized circuit tile with two brass traces. Low three-quarter view, the sprout slightly ' +
  'right of centre, the left third of the paper left empty. The whole plant — stem and every leaf — ' +
  'sits well inside the frame with a wide band of empty paper above it; nothing is cropped and no ' +
  'object runs off the edge';

const SPECS = [
  { id: 'hero-day', size: '1536x1024', prompt: `${DESK}. ${STYLE}.` },
  {
    id: 'hero-night',
    size: '1536x1024',
    prompt:
      `${DESK}. ${STYLE}. The scene is at night: deep ink-navy paper (#101A2B), the sprout and the ` +
      'brass cup glowing warm amber and being the only light, the rest in cool blue shadow, the paper ' +
      'grain unchanged. One single undivided picture — no split view, no diptych, no day-and-night ' +
      'comparison, no panels, no border, no text, no letters, no watermark',
  },
  {
    id: 'stamp-courses',
    size: '1024x1024',
    prompt:
      'A single object filling most of the square: three cloth-bound books stacked flat, their ' +
      `upright spines facing the viewer in sage, brass and ivory. Nothing else. ${STYLE}.`,
  },
  {
    id: 'stamp-games',
    size: '1024x1024',
    prompt:
      'A single object filling most of the square: one oversized hand-made wooden six-sided die ' +
      `showing five pips, and one small brass pawn standing beside it. Nothing else. ${STYLE}.`,
  },
  {
    id: 'stamp-practice',
    size: '1024x1024',
    prompt:
      'A single object filling most of the square: three blank cards fanned out, held together by ' +
      `a brass ring at the corner, seen from above at a slight angle. Nothing else. ${STYLE}.`,
  },
  {
    id: 'stamp-abilities',
    size: '1024x1024',
    prompt:
      'A single object filling most of the square: a brass compass rose lying flat, eight points, ' +
      `a thin engraved ring around it, seen directly from above. Nothing else. ${STYLE}.`,
  },
];

async function generate(spec) {
  const body = { model: MODEL, prompt: spec.prompt, n: 1, size: spec.size };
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
 * The hero column is roughly 2:1 at the default window, so the 1536×1024 plate
 * is cropped to that shape from the lower two thirds (the subject sits there).
 * The stamps ship at 320px: they render at 44px, and the extra room is for a
 * HiDPI screen and for the card to grow.
 */
function finish(spec) {
  const src = path.join(RAW, `${spec.id}.png`);
  const out = path.join(OUT, `${spec.id}.jpg`);
  // The hero ships the full 3:2 plate: the card is narrower than that, so CSS
  // does the little vertical crop it needs — pre-cropping here only cut the
  // top of the plant twice.
  const filter = spec.id.startsWith('hero')
    ? 'scale=1200:-2:flags=lanczos'
    : 'crop=1024:1024:0:0,scale=320:-2:flags=lanczos';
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
