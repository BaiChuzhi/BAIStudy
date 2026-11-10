'use strict';

/**
 * fix-mascot.js — rebuild mascot-sprout.png with a real alpha channel.
 *
 * Why this exists: the first pass used nativeImage.toBitmap() (BGRA on Windows)
 * and fed it back through createFromBitmap() (which reads RGBA), so the alpha we
 * wrote landed in the blue channel — the exported PNG looked opaque on white.
 * This version does the whole path in plain JS: decode PNG -> crop -> key white
 * -> trim -> premultiplied bilinear resize -> encode PNG.
 *
 * Run with plain node: node tools/fix-mascot.js
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const IMG = path.join(__dirname, '..', 'assets', 'img');
const RAW = path.join(IMG, '_raw');
const CROP_BOTTOM = 86;

/* ------------------------------ PNG codec ------------------------------- */

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function readPNG(file) {
  const buf = fs.readFileSync(file);
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (bitDepth !== 8 || interlace !== 0) throw new Error('unsupported png');
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (!channels) throw new Error('unsupported color type ' + colorType);

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(width * height * 4);
  let prev = Buffer.alloc(stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const cur = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      if (filter === 1) cur[x] = (cur[x] + a) & 0xff;
      else if (filter === 2) cur[x] = (cur[x] + b) & 0xff;
      else if (filter === 3) cur[x] = (cur[x] + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        cur[x] = (cur[x] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 0xff;
      }
    }
    for (let x = 0; x < width; x++) {
      const s = x * channels, d = (y * width + x) * 4;
      out[d] = cur[s]; out[d + 1] = cur[s + 1]; out[d + 2] = cur[s + 2];
      out[d + 3] = channels === 4 ? cur[s + 3] : 255;
    }
    prev = cur;
  }
  return { width, height, data: out };
}

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePNG(img) {
  const { width, height, data } = img;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    data.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* -------------------------------- ops ----------------------------------- */

function crop(img, sx, sy, w, h) {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    img.data.copy(out, y * w * 4, ((sy + y) * img.width + sx) * 4, ((sy + y) * img.width + sx + w) * 4);
  }
  return { width: w, height: h, data: out };
}

/** White backdrop -> transparent, with a soft ramp on the anti-aliased edge. */
function keyWhite(img, solid = 242, ramp = 30) {
  const out = Buffer.from(img.data);
  for (let i = 0; i < out.length; i += 4) {
    const r = out[i], g = out[i + 1], b = out[i + 2];
    const dist = 255 - Math.min(r, g, b);
    if (r >= solid && g >= solid && b >= solid) out[i + 3] = 0;
    else if (dist < ramp) out[i + 3] = Math.round((dist / ramp) * 255);
  }
  return img2(out, img.width, img.height);
}

function img2(data, width, height) { return { width, height, data }; }

function trim(img, pad = 30) {
  let minX = img.width, minY = img.height, maxX = -1, maxY = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return img;
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  const w = Math.min(img.width - x, maxX - minX + 1 + pad * 2);
  const h = Math.min(img.height - y, maxY - minY + 1 + pad * 2);
  return crop(img, x, y, w, h);
}

/** Bilinear resize in premultiplied space so transparent edges don't fringe. */
function resize(img, targetH) {
  const scale = targetH / img.height;
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(targetH));
  const out = Buffer.alloc(w * h * 4);
  const src = img.data;

  for (let y = 0; y < h; y++) {
    const sy = (y + 0.5) / scale - 0.5;
    const y0 = Math.max(0, Math.min(img.height - 1, Math.floor(sy)));
    const y1 = Math.min(img.height - 1, y0 + 1);
    const fy = Math.max(0, Math.min(1, sy - y0));

    for (let x = 0; x < w; x++) {
      const sx = (x + 0.5) / scale - 0.5;
      const x0 = Math.max(0, Math.min(img.width - 1, Math.floor(sx)));
      const x1 = Math.min(img.width - 1, x0 + 1);
      const fx = Math.max(0, Math.min(1, sx - x0));

      let r = 0, g = 0, b = 0, a = 0;
      const samples = [[x0, y0, (1 - fx) * (1 - fy)], [x1, y0, fx * (1 - fy)], [x0, y1, (1 - fx) * fy], [x1, y1, fx * fy]];
      for (const [px, py, wgt] of samples) {
        const i = (py * img.width + px) * 4;
        const alpha = src[i + 3] / 255;
        r += src[i] * alpha * wgt;
        g += src[i + 1] * alpha * wgt;
        b += src[i + 2] * alpha * wgt;
        a += alpha * wgt;
      }
      const d = (y * w + x) * 4;
      if (a > 0.0001) {
        out[d] = Math.round(r / a);
        out[d + 1] = Math.round(g / a);
        out[d + 2] = Math.round(b / a);
      }
      out[d + 3] = Math.round(a * 255);
    }
  }
  return img2(out, w, h);
}

function alphaStats(img, label) {
  let zero = 0, semi = 0, solid = 0;
  for (let i = 3; i < img.data.length; i += 4) {
    const a = img.data[i];
    if (a === 0) zero++;
    else if (a < 250) semi++;
    else solid++;
  }
  const total = img.width * img.height;
  console.log(`  ${label}: ${img.width}x${img.height}  transparent ${(zero / total * 100).toFixed(1)}%  soft ${(semi / total * 100).toFixed(1)}%  opaque ${(solid / total * 100).toFixed(1)}%`);
  return zero / total;
}

/* -------------------------------- main ---------------------------------- */

const rawFile = fs.readdirSync(RAW).find((f) => f.includes('12-32-28'));
if (!rawFile) { console.error('raw mascot not found in', RAW); process.exit(1); }

let img = readPNG(path.join(RAW, rawFile));
console.log('raw', img.width + 'x' + img.height);

img = crop(img, 0, 0, img.width, img.height - CROP_BOTTOM);
img = trim(keyWhite(img, 242, 30), 30);
const big = resize(img, 512);
const small = resize(img, 96);

fs.writeFileSync(path.join(IMG, 'mascot-sprout.png'), encodePNG(big));
fs.writeFileSync(path.join(IMG, 'mascot-sprout-96.png'), encodePNG(small));

const z1 = alphaStats(big, 'mascot-sprout.png');
alphaStats(small, 'mascot-sprout-96.png');
console.log(z1 > 0.1 ? 'OK: alpha channel present' : 'FAIL: still opaque');
