'use strict';

/**
 * tools/gen-battle-art.js — generate the code-battle art: two heroes, five
 * enemies, a heart and the HUD frames.
 *
 * Every character comes back as ONE sheet with three poses side by side
 * (idle / attack / hit) instead of three separate calls. Three calls drift:
 * the costume changes, the proportions change, and the fight looks like three
 * different people. One sheet keeps them identical by construction, and
 * `tools/slice-sheet.js` cuts it into thirds afterwards.
 *
 * Credentials come from the environment, never from the repo:
 *   IMG_API_URL   e.g. https://example.com
 *   IMG_API_KEY   the channel key
 *   IMG_MODEL     default gpt-image-2.6-sunburst
 *
 *   node tools/gen-battle-art.js [--force] [--only hero-male,enemy-3]
 *
 * Raw sheets land in `素材/游戏1素材/battle-raw/` (the material folder, so they
 * stay reviewable next to the sources they belong to).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '素材', '游戏1素材', 'battle-raw');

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

/** Shared clause: the sheets must look like one game, and be sliceable. */
const SHEET_STYLE =
  'character sheet with THREE full-body poses in a row, evenly spaced, each pose centred inside its ' +
  'own third of the image with clear empty gaps between them, identical character in all three, ' +
  'same scale and camera, pure transparent background, no ground shadow, no text, no letters, ' +
  'no numbers, no UI, no watermark. Style: painted 2.5D game sprite, soft rim light, clean thick ' +
  'outline, saturated storybook colour';

const POSES =
  'left pose: standing idle and confident; middle pose: lunging forward to attack, weapon swinging; ' +
  'right pose: recoiling from a hit, leaning back, pained expression';

const SPECS = [
  {
    id: 'hero-male',
    prompt:
      'A young male programmer adventurer: short black hair, teal hoodie over a white shirt, dark ' +
      'jeans, sneakers, holding a glowing keyboard-shaped short sword, small satchel. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'hero-female',
    prompt:
      'A young female programmer adventurer: dark ponytail, coral-red jacket over a white top, dark ' +
      'leggings, boots, holding a glowing keyboard-shaped short sword and a small round shield. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'enemy-1',
    prompt:
      'A round moss slime enemy with a tiny angry sprout on its head, dripping grass and mud. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'enemy-2',
    prompt:
      'A snow golem enemy built from packed snow and blue ice shards, glowing pale eyes. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'enemy-3',
    prompt:
      'A scarecrow warden enemy from rice fields: straw body, patched robe, wooden cross frame, ' +
      'glowing lantern eyes. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'enemy-4',
    prompt:
      'A magma imp enemy: small horned demon of black basalt with glowing orange lava cracks and ' +
      'embers around its fists. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
];

const SINGLES = [
  {
    id: 'enemy-5',
    prompt:
      'A shadow wraith enemy: hooded figure of dark purple smoke with a cracked bone mask, green ' +
      'ghost flame in one hand, tattered cloak. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'ui-heart',
    prompt:
      'A single glossy red heart icon for a game HUD, Minecraft-style pixel-friendly shape with soft ' +
      'shading and a bright highlight, centred, pure transparent background, no text, no outline box, ' +
      'no watermark, painted game asset.',
  },
  {
    id: 'ui-hp-frame',
    prompt:
      'An empty horizontal health-bar frame for a fantasy game HUD: dark carved wood with brass ' +
      'corners and a slim inner groove, wide and short (about 4:1), no fill, no text, no icons, ' +
      'transparent background, painted game UI asset, slight drop shadow.',
  },
  {
    id: 'ui-menu-bar',
    prompt:
      'A top menu bar for a fantasy game HUD: a long horizontal brass and dark-wood plank with a ' +
      'thin gold trim, slightly curved ends, empty centre, no text, no buttons, no icons, transparent ' +
      'background, painted game UI asset.',
  },
];

async function generate(spec) {
  const body = {
    model: MODEL,
    prompt: spec.prompt,
    n: 1,
    size: '1536x1024',
    background: 'transparent',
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
  const all = [...SPECS, ...SINGLES].filter((s) => !only || only.includes(s.id));
  await runPool(all, 3);
})();
