'use strict';

/**
 * tools/gen-media-art.js — the backdrop for Podcast & card film.
 *
 * The page had no focal point: a headline, a chip, then a two-column card grid
 * all at the same visual weight. The fix is a hero band with one place for the
 * eye to land, so this image is composed for it — a quiet still life pushed to
 * the right, and a third of the frame left deliberately empty for the title.
 *
 *   node tools/gen-media-art.js [--force]
 *
 * Raw:     素材/媒体/raw/hero.png
 * Shipped: assets/img/media/hero.jpg   (1400×700, 2:1)
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, '素材', '媒体', 'raw');
const OUT = path.join(ROOT, 'assets', 'img', 'media');
const FFMPEG = path.join(__dirname, 'ffmpeg', 'ffmpeg.exe');

const API_URL = (process.env.IMG_API_URL || 'https://foropencode.com').replace(/\/+$/, '');
const API_KEY = process.env.IMG_API_KEY || '';
const MODEL = process.env.IMG_MODEL || 'gpt-image-2.6-sunburst';

const force = process.argv.includes('--force');

const PROMPT =
  'A wide editorial still life for a calm study app, 3:2 landscape. Warm ivory paper (#F3EFE6) ' +
  'ground, a soft sage-green wash (#9DBFA5) drifting in from the right edge, a quiet arrangement ' +
  'in the right half: a short stack of blank cream index cards, a slim brass tuning fork, three ' +
  'thin concentric sound-wave arcs drawn in ink drifting toward the right, two translucent cards ' +
  'floating above the stack at a slight angle. The left third is empty paper with nothing on it. ' +
  'Soft light from the upper left, long gentle shadows, fine paper grain, muted and low contrast ' +
  'so text can sit on it. Absolutely no text, letters, numbers, logos or watermark.';

async function generate() {
  const body = { model: MODEL, prompt: PROMPT, n: 1, size: '1536x1024' };
  const res = await fetch(`${API_URL}/v1/images/generations`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(240000),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`hero: HTTP ${res.status} ${text.slice(0, 200)}`);
  }
  const json = await res.json();
  const item = (json.data || [])[0] || {};
  if (!item.b64_json) throw new Error('hero: no b64_json');
  return Buffer.from(item.b64_json, 'base64');
}

(async () => {
  if (!API_KEY) {
    console.error('IMG_API_KEY is not set');
    process.exit(1);
  }
  fs.mkdirSync(RAW, { recursive: true });
  fs.mkdirSync(OUT, { recursive: true });

  const raw = path.join(RAW, 'hero.png');
  if (fs.existsSync(raw) && !force) {
    console.log('skip     hero.png');
  } else {
    const png = await generate();
    fs.writeFileSync(raw, png);
    console.log(`ok       hero.png — ${Math.round(png.length / 1024)} KB`);
  }

  // The band is 2:1; crop the middle band of the 3:2 frame rather than squash it.
  const out = path.join(OUT, 'hero.jpg');
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      raw,
      '-vf',
      'crop=1536:768:0:160,scale=1400:-2:flags=lanczos',
      '-q:v',
      '5',
      out,
    ],
    { stdio: 'inherit' },
  );
  console.log(`         → hero.jpg  ${Math.round(fs.statSync(out).size / 1024)} KB`);
})();
