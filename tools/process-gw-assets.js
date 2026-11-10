'use strict';

/**
 * process-gw-assets.js — finish the Word Garden 2.0 art:
 *   - crop the generator watermark strip (86px) off every raw image
 *   - key the pure-white background out of the mascot, trim it, export 512 + 96
 *   - backgrounds go out as JPEG (much smaller than PNG, no alpha needed)
 * Run: npx electron tools/process-gw-assets.js
 */

const { app, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

const RAW = path.join(__dirname, '..', 'assets', 'img', '_raw');
const OUT = path.join(__dirname, '..', 'assets', 'img');
const CROP_BOTTOM = 86;

const jobs = [
  { match: '12-32-01', out: 'bg-boss-canopy.jpg', mode: 'bg', quality: 88 },
  { match: '12-32-15', out: 'bg-world-map.jpg', mode: 'bg', quality: 88 },
  { match: '12-32-42', out: 'bg-world-1-grove.jpg', mode: 'bg', quality: 88 },
  { match: '12-32-28', out: 'mascot-sprout.png', mode: 'mascot' },
];

function cropWatermark(img) {
  const { width, height } = img.getSize();
  return img.crop({ x: 0, y: 0, width, height: height - CROP_BOTTOM });
}

/** White -> transparent, with a soft edge for the anti-aliased silhouette. */
function keyWhite(img) {
  const { width, height } = img.getSize();
  const bmp = img.toBitmap(); // BGRA
  for (let i = 0; i < bmp.length; i += 4) {
    const b = bmp[i], g = bmp[i + 1], r = bmp[i + 2];
    if (r > 243 && g > 243 && b > 243) {
      bmp[i + 3] = 0;
    } else {
      const d = 255 - Math.min(r, g, b);
      if (d < 30) bmp[i + 3] = Math.round((d / 30) * 255);
    }
  }
  return nativeImage.createFromBitmap(bmp, { width, height });
}

function trim(img, pad = 40) {
  const { width, height } = img.getSize();
  const bmp = img.toBitmap();
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (bmp[(y * width + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX) return img;
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  return img.crop({
    x, y,
    width: Math.min(width - x, maxX - minX + 1 + pad * 2),
    height: Math.min(height - y, maxY - minY + 1 + pad * 2),
  });
}

app.whenReady().then(() => {
  const raws = fs.readdirSync(RAW).filter((f) => f.endsWith('.png'));
  let done = 0;

  for (const job of jobs) {
    const file = raws.find((f) => f.includes(job.match));
    if (!file) {
      console.log('skip (raw not found):', job.match);
      continue;
    }
    const src = path.join(RAW, file);
    let img = cropWatermark(nativeImage.createFromPath(src));

    if (job.mode === 'bg') {
      const buf = img.toJPEG(job.quality || 88);
      fs.writeFileSync(path.join(OUT, job.out), buf);
      console.log(`${job.out}  ${img.getSize().width}x${img.getSize().height}  ${(buf.length / 1024).toFixed(0)} KB`);
    } else {
      img = trim(keyWhite(img), 40);
      const big = img.resize({ height: 512, quality: 'best' });
      fs.writeFileSync(path.join(OUT, job.out), big.toPNG());
      const small = img.resize({ height: 96, quality: 'best' });
      fs.writeFileSync(path.join(OUT, job.out.replace('.png', '-96.png')), small.toPNG());
      console.log(`${job.out}  ${big.getSize().width}x${big.getSize().height} + 96px`);
    }
    done++;
  }

  console.log('processed', done, 'assets');
  app.quit();
});
