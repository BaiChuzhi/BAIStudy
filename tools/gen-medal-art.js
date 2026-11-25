'use strict';

/**
 * tools/gen-medal-art.js — the two completion medals, as card faces.
 *
 * Each game gets one medal. It is drawn as a collector's card, not a sticker:
 * a brass medallion on ink-navy leather, a guilloche edge, and — the part the
 * feature depends on — a **blank brass nameplate** below the medallion that
 * the renderer later engraves with whatever the player typed. So every prompt
 * here ends with "empty smooth plate, no engraving, no text".
 *
 * A single shared back plate lets the card rotate 360° without showing a
 * cardboard cut-out from behind.
 *
 * Credentials come from the environment, never the repo:
 *   IMG_API_URL   default https://foropencode.com
 *   IMG_API_KEY   the channel key
 *   IMG_MODEL     default gpt-image-2.6-sunburst
 *
 *   node tools/gen-medal-art.js [--force] [--only code-clash]
 *
 * Raw output: 素材/勋章/raw/*.png
 * Shipped:    assets/img/medals/*.jpg  (720×960, the card is shown at ~240×320)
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

/** Same house style as the rest of the app, plus a metal-specific clause. */
const STYLE =
  'Aged brass (#B28E63) with soft patina, deep ink-navy leather (#1B2438), warm ivory paper ' +
  '(#F3EFE6), one small rose accent (#E3B8BA) at most, fine paper grain, soft studio light from ' +
  'the upper left, shallow depth of field, photographic still life, no text, no letters, no ' +
  'numbers, no watermark, no user interface';

const CARD =
  'A vertical collector card, 3:4, seen straight on: a fine guilloche engraved border inset from ' +
  'the edge, the card face in warm ivory paper, a deep ink-navy leather oval field in the middle';

const PLATE =
  'Below the medallion, a smooth blank brass nameplate, rectangular with softly rounded corners, ' +
  'empty and unengraved, with a thin recessed rim — it is a slot waiting for a name, nothing is ' +
  'written on it';

const SPECS = [
  {
    id: 'code-clash-front',
    prompt:
      `${CARD}, holding a circular aged-brass medallion. The medallion is embossed with a straight ` +
      'sword laid diagonally across a large curly bracket, and five small raised island dots around ' +
      `the rim. ${PLATE}. ${STYLE}.`,
  },
  {
    id: 'signal-maze-front',
    prompt:
      `${CARD}, holding a circular aged-brass medallion. The medallion is embossed with a circuit ` +
      'trace that runs across the disc and turns into a square waveform, with three tiny gate ' +
      `symbols around the rim. ${PLATE}. ${STYLE}.`,
  },
  {
    id: 'back',
    crop: '914:1219:110:55',
    prompt:
      'The back of a vertical collector card, 3:4, seen straight on: deep ink-navy grained leather, ' +
      'a thin brass rule inset from the edge, and a small circular brass seal in the centre ' +
      `embossed with a single sprout. Plain, quiet, nothing else. ${STYLE}.`,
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
 * The plates are photographed with paper around the card; the 3D component
 * wants the face edge to edge, so each is cropped to the card itself. 720×960
 * keeps it sharp at the 240×320 it is shown at on a 2× screen, and the three
 * faces cost well under 400 KB together.
 *
 * The crop also fixes where the blank plate lands: everything below reads the
 * plate as 63.5%–77% of the card height, which is what `medals.css` types on.
 */
const FRONT_CROP = '960:1280:32:104';

function finish(spec) {
  const src = path.join(RAW, `${spec.id}.png`);
  const out = path.join(OUT, `${spec.id}.jpg`);
  const crop = spec.crop || FRONT_CROP;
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
      `crop=${crop},scale=720:-2:flags=lanczos`,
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
