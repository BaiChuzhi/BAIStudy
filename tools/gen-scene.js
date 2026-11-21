'use strict';

/**
 * tools/gen-scene.js — generate the painted scene for Word Garden's level map.
 *
 * The map is no longer "a picture with badges painted on it". It is a clean
 * backdrop plus five island sprites, each its own element, so a level can be
 * clicked, lifted and pressed like a real game object.
 *
 * That means two kinds of image:
 *   bg    — the map itself: a winding path with five EMPTY clearings, no
 *           markers, no numbers, no text. Everything clickable is drawn later.
 *   isle  — one floating island per level, transparent background, seen at the
 *           same angle as the map so it can sit on a clearing.
 *
 * Credentials come from the environment and never from the repo:
 *   IMG_API_URL   e.g. https://example.com
 *   IMG_API_KEY   the channel key
 *   IMG_MODEL     default gpt-image-2.6-sunburst
 *
 *   node tools/gen-scene.js --kind bg            # all background variants
 *   node tools/gen-scene.js --kind isle --only 3 # only island 3
 *   node tools/gen-scene.js --force              # overwrite
 *
 * Raw output lands in `assets/games/word-garden/scene/`; `prepare-game-art.js`
 * resizes it afterwards.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'games', 'word-garden', 'scene');

const API_URL = (process.env.IMG_API_URL || 'https://foropencode.com').replace(/\/+$/, '');
const API_KEY = process.env.IMG_API_KEY || '';
const MODEL = process.env.IMG_MODEL || 'gpt-image-2.6-sunburst';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const value = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i > -1 ? argv[i + 1] : fallback;
};

const force = flag('force');
const kindFilter = value('kind', '');
const only = (value('only', '') || '').split(',').filter(Boolean);

/** Shared style clause: without it, thirteen calls drift apart. */
const STYLE =
  'hand-illustrated storybook fantasy map, warm saturated colour, soft painterly brushwork, ' +
  'clean shapes readable at small size, no text, no numbers, no letters, no logos, no watermark';

const BACKGROUNDS = [
  {
    id: 'bg-a',
    prompt:
      'A wide fantasy world map seen from a high three-quarter view, a winding stone path running ' +
      'from the lower left to the upper right across five EMPTY round clearings of grass and rock, ' +
      'varied terrain around them (green meadow, snowy pine forest, golden rice terraces, volcanic ' +
      'slope, dark purple wasteland), rivers, tiny trees, distant mountains and clouds at the edges, ' +
      'the clearings are completely bare with nothing standing on them, ' +
      `${STYLE}.`,
  },
  {
    id: 'bg-b',
    prompt:
      'A wide storybook map of five floating islands drifting in a soft sky, arranged in a gentle ' +
      'arc from lower left to upper right, joined by a rope bridge and a winding path of clouds, ' +
      'each island is a BARE patch of ground with nothing built on it, the five islands differ in ' +
      'ground colour only (green meadow, snow, golden rice terrace, volcanic rock, dark purple ' +
      'crystal), distant clouds and light rays behind, ' +
      `${STYLE}.`,
  },
];

const ISLAND_SUBJECTS = [
  'bright green meadow grass with a young sprout, wildflowers, mossy stones and a small stream running off the edge',
  'deep snow drifts with snow-laden pine trees, blue-grey rocks and a frozen waterfall at the rim',
  'golden rice terraces stepping down the side, ripe grain, a tiny wooden windmill',
  'black basalt rock with glowing orange lava cracks, embers, a thin plume of smoke',
  'dark purple crystal shards and dead trees, a ghostly green glow seeping from the cracks',
];

/**
 * Second reading of a level: a round PATCH of terrain instead of a floating
 * island. It sits inside one of the map's clearings, so the map stays one
 * continuous landscape and the clickable object is the ground itself.
 */
const PATCHES = ISLAND_SUBJECTS.map((subject, i) => ({
  id: `patch-${i + 1}`,
  prompt:
    `A round patch of terrain shaped like a level marker for a world map: ${subject}. ` +
    'Seen from the same high three-quarter angle as the surrounding landscape, an irregular rim of ' +
    'rock and earth, sitting flat as part of the ground rather than floating, soft contact shadow, ' +
    `isolated on a fully transparent background with a clear margin, ${STYLE}.`,
}));

const ISLANDS = ISLAND_SUBJECTS.map((subject, i) => ({
  id: `isle-${i + 1}`,
  prompt:
    `A single floating island: ${subject}. ` +
    'Seen from the same high three-quarter angle as a world map, the underside of the island is ' +
    'rough rock tapering to a point, soft rim light, isolated object on a fully transparent ' +
    `background with a clear margin around it, ${STYLE}.`,
}));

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
  if (!item.b64_json) throw new Error(`${spec.id}: no b64_json in response`);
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

  const all = [...BACKGROUNDS, ...ISLANDS, ...PATCHES];
  const specs = all.filter((spec) => {
    const kind = spec.id.startsWith('bg-') ? 'bg' : spec.id.startsWith('patch-') ? 'patch' : 'isle';
    if (kindFilter && kind !== kindFilter) return false;
    if (only.length) {
      const n = spec.id.split('-')[1];
      return only.includes(n) || only.includes(spec.id);
    }
    return true;
  });

  if (!specs.length) {
    console.log('nothing to do');
    return;
  }
  await runPool(specs, 3);
})();
