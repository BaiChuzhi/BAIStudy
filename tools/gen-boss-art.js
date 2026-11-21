'use strict';

/**
 * tools/gen-boss-art.js — generate one boss sheet per island.
 *
 * A boss is not "the mob again with more hearts": each island's boss gets its
 * own palette pulled from that island's painting (meadow green, glacier cyan,
 * terrace amber, volcano ember, nether violet), so the last stage of a world
 * reads as a different creature at a glance — and the fight does not look like
 * a recoloured repeat.
 *
 * Same contract as `gen-battle-art.js`: ONE sheet, three poses in a row
 * (idle / attack / hit), transparent background, sliced afterwards by
 * `tools/slice-sheet.js`. Three separate calls would drift in costume, scale
 * and camera.
 *
 * Credentials come from the environment, never the repo:
 *   IMG_API_URL   default https://foropencode.com
 *   IMG_API_KEY   the channel key
 *   IMG_MODEL     default gpt-image-2.6-sunburst
 *
 *   node tools/gen-boss-art.js [--force] [--only boss-1,boss-3]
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

const SHEET_STYLE =
  'character sheet with THREE full-body poses in a row, evenly spaced, each pose centred inside its ' +
  'own third of the image with clear empty gaps between them, identical creature in all three, ' +
  'same scale and camera, pure transparent background, no ground shadow, no text, no letters, ' +
  'no numbers, no UI, no watermark. Style: painted 2.5D game sprite, soft rim light, clean thick ' +
  'outline, saturated storybook colour, boss-scale silhouette that reads instantly next to a human ' +
  'hero (roughly two and a half times a person’s height)';

const POSES =
  'left pose: looming idle, breathing, weapon or claws at rest; middle pose: lunging forward with a ' +
  'heavy attack, the whole body committed; right pose: recoiling from a hit, flinching back, cracked ' +
  'or sparking where it was struck, pained expression';

const SPECS = [
  {
    id: 'boss-1',
    prompt:
      'Boss of a sunny meadow island: a towering moss-and-root golem with a crown of tiny white ' +
      'flowers, glowing golden sap veins, heavy stone fists wrapped in vines, grass growing on its ' +
      'shoulders. Palette: fresh grass green, warm sunlit gold, dark bark brown. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'boss-2',
    prompt:
      'Boss of a snowy island: a giant glacier knight built of blue ice and packed snow, faceted ' +
      'crystal armour, a huge icicle spear, a frozen cape, pale cyan light in the visor. Palette: ' +
      'glacier cyan, icy white, deep slate blue. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'boss-3',
    prompt:
      'Boss of a golden rice-terrace island: a colossal harvest reaper scarecrow with a pumpkin ' +
      'head, amber straw body, patched ochre robe, a long curved sickle, hanging rice sheaves, ' +
      'glowing lantern eyes. Palette: amber gold, burnt orange, straw yellow, deep umber. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'boss-4',
    prompt:
      'Boss of a volcanic island: a hulking magma drake of black basalt scales with rivers of ' +
      'glowing lava between the plates, molten horns, ember wings folded, smoke curling from its ' +
      'jaws. Palette: ember red, molten orange, charcoal black. ' +
      `${POSES}. ${SHEET_STYLE}.`,
  },
  {
    id: 'boss-5',
    prompt:
      'Boss of a dark nether island: a floating void sovereign, a crowned wraith of deep violet ' +
      'shadow with a cracked obsidian mask, six spectral arms, a halo of teal ghost fire, tattered ' +
      'royal robes dissolving into smoke. Palette: deep violet, indigo, black, teal ghost light. ' +
      `${POSES}. ${SHEET_STYLE}.`,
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
  await runPool(
    SPECS.filter((s) => !only || only.includes(s.id)),
    3,
  );
})();
