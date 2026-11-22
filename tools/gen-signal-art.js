'use strict';

/**
 * tools/gen-signal-art.js — generate the art for Signal Maze.
 *
 * One file per component, all from the same style clause, so the board looks
 * like one machine instead of a pile of unrelated icons. Components are
 * transparent squares with a generous margin: the UI draws the ports, so the
 * art must not have wires sticking out of it.
 *
 * Credentials come from the environment, never the repo:
 *   IMG_API_URL   default https://foropencode.com
 *   IMG_API_KEY   the channel key
 *   IMG_MODEL     default gpt-image-2.6-sunburst
 *
 *   node tools/gen-signal-art.js [--force] [--only and,or,cover]
 *
 * Raw output: 素材/游戏2素材/raw/
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '素材', '游戏2素材', 'raw');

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

const STYLE =
  'Painted 2.5D game asset for a circuit-building puzzle, dark teal and charcoal ceramic body with ' +
  'brass edging, warm amber energy core, soft top-left light, clean thick outline, subtle rim glow, ' +
  'isolated on a fully transparent background, centred with generous even margin, square ' +
  'composition, no text, no letters, no numbers, no watermark, no UI frame';

const SPECS = [
  {
    id: 'and',
    size: '1024x1024',
    prompt:
      'A single AND gate tile shaped like a semicircular slab with a flat left edge: two short ' +
      `brass input pins on the flat side, one output pin on the round side, amber core in a slot. ${STYLE}.`,
  },
  {
    id: 'or',
    size: '1024x1024',
    prompt:
      'A single OR gate tile shaped like a rounded shield with a concave left edge: two brass input ' +
      `pins on the left, one output pin on the right, amber core glowing through a slit. ${STYLE}.`,
  },
  {
    id: 'not',
    size: '1024x1024',
    prompt:
      'A single NOT gate tile shaped like a triangle pointing right, with a small glowing bubble at ' +
      `the tip: one brass input pin on the left, one output pin after the bubble, amber core. ${STYLE}.`,
  },
  {
    id: 'xor',
    size: '1024x1024',
    prompt:
      'A single XOR gate tile shaped like a rounded shield with a concave left edge, with an extra ' +
      'curved brass rail floating in front of that edge: two input pins on the left, one output on ' +
      `the right, amber core. ${STYLE}.`,
  },
  {
    id: 'dff',
    size: '1024x1024',
    prompt:
      'A single memory-cell tile: a square ceramic slab with a small rectangular clock notch on the ' +
      'bottom edge, a pulsing amber core and a tiny brass latch, one input pin on the left and one ' +
      `output pin on the right. ${STYLE}.`,
  },
  {
    id: 'delay',
    size: '1024x1024',
    prompt:
      'A single delay tile: a square ceramic slab with an hourglass-shaped amber core and a curved ' +
      `brass arrow looping around it, one input pin on the left and one output on the right. ${STYLE}.`,
  },
  {
    id: 'split',
    size: '1024x1024',
    prompt:
      'A single fan-out splitter tile: a Y-shaped brass and teal body, one input socket on the left ' +
      `and two output sockets on the right, amber core at the junction. ${STYLE}.`,
  },
  {
    id: 'input',
    size: '1024x1024',
    prompt:
      'A signal source node: a brass socket on a small teal base, a single glowing amber pin ' +
      `pointing right, warm pulse inside the socket. ${STYLE}.`,
  },
  {
    id: 'output',
    size: '1024x1024',
    prompt:
      'An output probe: a small glass lamp with a filament on a brass base, one socket on the left, ' +
      `warm amber light inside the glass. ${STYLE}.`,
  },
  {
    id: 'port',
    size: '1024x1024',
    prompt:
      'A tiny circular patch port seen from directly above: a brass ring with a dark teal ceramic ' +
      `collar and a glowing amber centre, no pin, centred, generous margin. ${STYLE}.`,
  },
  {
    id: 'cable',
    size: '1024x1024',
    prompt:
      'A short coiled patch cable with two brass plugs, teal fabric braid and a faint amber glow ' +
      `along its length, lying diagonally, isolated on a transparent background, painted game asset.`,
  },
  {
    id: 'board',
    size: '1536x1024',
    prompt:
      'An empty dark teal circuit board seen from directly above, faint copper traces and vias, a ' +
      'subtle square grid etched into the surface, soft vignette at the edges, a few unpopulated ' +
      'brass mounting holes, painted game background, no components, no text, no letters, no ' +
      'numbers, no watermark, no UI.',
  },
  {
    id: 'hud',
    size: '1536x1024',
    prompt:
      'A long horizontal game HUD rail: brushed brass with rivets and dark teal enamel inlays, ' +
      'slightly curved ends, empty centre, shallow depth, painted game UI asset, isolated on a ' +
      'fully transparent background, no text, no letters, no numbers, no icons, no watermark.',
  },
  {
    id: 'cover',
    size: '1536x1024',
    prompt:
      'Key art for a signal-routing puzzle game: a labyrinth of glowing copper circuit traces on a ' +
      'dark teal board, a small bright amber signal pulse travelling through brass logic gates, ' +
      'depth of field, dramatic warm rim light, cinematic 3:2 landscape, clear empty space in the ' +
      'upper left for a title, no text, no letters, no numbers, no watermark, no UI.',
  },
];

async function generate(spec) {
  const body = {
    model: MODEL,
    prompt: spec.prompt,
    n: 1,
    size: spec.size,
    background: spec.id === 'board' || spec.id === 'cover' ? 'opaque' : 'transparent',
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

async function runPool(specs, limit) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, specs.length) }, async () => {
    while (cursor < specs.length) {
      const spec = specs[cursor];
      cursor += 1;
      const out = path.join(OUT, `${spec.id}.png`);
      if (fs.existsSync(out) && !force) {
        console.log(`skip     ${spec.id}.png`);
        continue;
      }
      const started = Date.now();
      try {
        const png = await generate(spec);
        fs.writeFileSync(out, png);
        console.log(
          `ok       ${spec.id}.png — ${Math.round(png.length / 1024)} KB in ` +
            `${((Date.now() - started) / 1000).toFixed(0)}s`,
        );
      } catch (err) {
        console.error(`failed   ${err.message}`);
      }
    }
  });
  await Promise.all(workers);
}

(async () => {
  if (!API_KEY) {
    console.error('IMG_API_KEY is not set');
    process.exit(1);
  }
  fs.mkdirSync(OUT, { recursive: true });
  await runPool(
    SPECS.filter((s) => !only || only.includes(s.id)),
    3,
  );
})();
