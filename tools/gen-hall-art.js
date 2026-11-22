'use strict';

/**
 * tools/gen-hall-art.js — the six door cards on the lobby's Hall page.
 *
 * Each card used to be a flat gradient with a faint glyph; four of them had no
 * image at all, which read as "not finished". These are wide key-art strips in
 * the lobby's own palette (midnight navy, brass, warm rim light), composed with
 * the subject on the right: the card lays its title over the bottom-left corner.
 *
 * Credentials come from the environment, never the repo:
 *   IMG_API_URL   default https://foropencode.com
 *   IMG_API_KEY   the channel key
 *   IMG_MODEL     default gpt-image-2.6-sunburst
 *
 *   node tools/gen-hall-art.js [--force] [--only play,study]
 *
 * Raw output: 素材/大厅封面/raw/*.png
 * Shipped:     assets/lobby/hall-*.jpg  (1000×300)
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, '素材', '大厅封面', 'raw');
const OUT = path.join(ROOT, 'assets', 'lobby');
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
 * One style clause for all six: the hall is a single room, so the cards have to
 * look like six paintings hung in it, not six different games.
 */
const STYLE =
  'Painted storybook key art for a learning app’s hall, deep midnight-navy background with a warm ' +
  'brass rim light, subtle aged-paper texture, soft painterly brushwork, rich but not saturated, ' +
  'cinematic ultra-wide composition with the main subject on the right third, dark quiet space on ' +
  'the left for a title, shallow depth of field, no text, no letters, no numbers, no watermark, ' +
  'no border, no UI';

const SPECS = [
  {
    id: 'play',
    prompt:
      'A small round green sprout creature with two leaf arms stands on a floating grassy island, ' +
      'holding up a glowing wooden letter tile; behind it a winding golden path climbs through ' +
      `floating islands into a starlit sky, a few loose letter tiles drift in the air. ${STYLE}.`,
  },
  {
    id: 'study',
    prompt:
      'A fan of aged parchment flashcards held together by a brass ring, the top card glowing warm ' +
      'from a single rune-like ink mark, a slim brass pen resting beside them, faint dust motes in ' +
      `the lamplight. ${STYLE}.`,
  },
  {
    id: 'dictation',
    prompt:
      'A pair of brass-and-leather headphones resting on an open notebook, soft concentric sound ' +
      'waves rising from them as thin gold lines, a fountain pen mid-stroke on the page, warm desk ' +
      `lamp glow from the right. ${STYLE}.`,
  },
  {
    id: 'scenario',
    prompt:
      'A small round café table seen from a low three-quarter angle: two cups of coffee, a folded ' +
      'newspaper, and two soft speech bubbles floating above the cups as glowing parchment shapes, ' +
      `rain-streaked window light behind. ${STYLE}.`,
  },
  {
    id: 'challenge',
    // The pennant rides high and to the right; a centred window cuts its banner.
    cropY: 60,
    cropW: 1200,
    cropX: 336,
    prompt:
      'A tall brass pennant flag planted on a rocky hilltop, its banner catching warm light, a ring ' +
      'of seven small carved stones around the base like a weekly tally, distant mountains under a ' +
      `deep navy sky. ${STYLE}.`,
  },
  {
    id: 'micro',
    prompt:
      'A brass hourglass with glowing amber sand, tipped slightly, a few sparks escaping the upper ' +
      'bulb, a small open notebook and a pencil beside it on a dark wooden desk, warm light from ' +
      `the upper right. ${STYLE}.`,
  },
];

async function generate(spec) {
  const body = {
    model: MODEL,
    prompt: spec.prompt,
    n: 1,
    size: '1536x1024',
  };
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

/** Crop to the strip the card actually shows, then downscale. */
function finish(spec) {
  const id = spec.id;
  const src = path.join(RAW, `${id}.png`);
  const out = path.join(OUT, `hall-${id}.jpg`);
  // The card is 344×209 (1.65:1), so the art ships at that shape: a 1280×777
  // window from the middle of the 1536×1024 plate keeps the subject and still
  // leaves the left third quiet for the title. `cropY` nudges the window for a
  // subject that rides high (the pennant) or low (a table top).
  const cw = spec.cropW || 1280;
  const chh = Math.round(cw / 1.647);
  const y = spec.cropY == null ? 124 : spec.cropY;
  const x = spec.cropX == null ? Math.round((1536 - cw) / 2) : spec.cropX;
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
      `crop=${cw}:${chh}:${x}:${y},scale=1000:-2:flags=lanczos`,
      '-q:v',
      '4',
      out,
    ],
    { stdio: 'inherit' },
  );
  const kb = Math.round(fs.statSync(out).size / 1024);
  console.log(`         → hall-${id}.jpg  ${kb} KB`);
}

async function runPool(specs, limit) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, specs.length) }, async () => {
    while (cursor < specs.length) {
      const spec = specs[cursor];
      cursor += 1;
      const raw = path.join(RAW, `${spec.id}.png`);
      if (!fs.existsSync(raw) || force) {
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
      } else {
        console.log(`skip     ${spec.id}.png`);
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
