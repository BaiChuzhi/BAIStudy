'use strict';

/**
 * tools/lib/png.js — dependency-free PNG codec + the handful of pixel
 * operations the asset pipeline needs (crop / trim / resize / key / inpaint).
 *
 * Shared by tools/prepare-assets.js and tools/brand-art.js so there is exactly
 * one implementation of the format in the repo.
 *
 * Everything works on { width, height, data } with 8-bit RGBA in `data`.
 */

const fs = require('fs');
const zlib = require('zlib');

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/* --------------------------------- codec -------------------------------- */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function readPNG(file) {
  const buf = fs.readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a png: ' + file);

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
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') break;
    pos += 12 + len;
  }

  if (bitDepth !== 8) throw new Error('unsupported bit depth ' + bitDepth);
  if (interlace !== 0) throw new Error('interlaced png unsupported');
  if (colorType !== 2 && colorType !== 6) throw new Error('unsupported color type ' + colorType);

  const channels = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(width * height * 4);
  let prev = Buffer.alloc(stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = Buffer.from(line);

    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      switch (filter) {
        case 1: cur[x] = (cur[x] + a) & 0xff; break;
        case 2: cur[x] = (cur[x] + b) & 0xff; break;
        case 3: cur[x] = (cur[x] + ((a + b) >> 1)) & 0xff; break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          const pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          cur[x] = (cur[x] + pred) & 0xff;
          break;
        }
        default: break;
      }
    }

    for (let x = 0; x < width; x++) {
      const s = x * channels;
      const d = (y * width + x) * 4;
      out[d] = cur[s];
      out[d + 1] = cur[s + 1];
      out[d + 2] = cur[s + 2];
      out[d + 3] = channels === 4 ? cur[s + 3] : 255;
    }
    prev = cur;
  }

  return { width, height, data: out };
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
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
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    PNG_SIG,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function savePNG(file, img) {
  fs.writeFileSync(file, encodePNG(img));
}

/* ---------------------------------- ops --------------------------------- */

function blank(width, height) {
  return { width, height, data: Buffer.alloc(width * height * 4) };
}

function crop(img, sx, sy, w, h) {
  const out = Buffer.alloc(w * h * 4);
  const x0 = Math.max(0, sx), y0 = Math.max(0, sy);
  const cw = Math.min(w, img.width - x0), ch = Math.min(h, img.height - y0);
  for (let y = 0; y < ch; y++) {
    img.data.copy(out, y * w * 4, ((y0 + y) * img.width + x0) * 4, ((y0 + y) * img.width + x0 + cw) * 4);
  }
  return { width: w, height: h, data: out };
}

/** Tight bounding box around pixels with alpha > 8, then pad. */
function trim(img, pad = 24) {
  let minX = img.width, minY = img.height, maxX = -1, maxY = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) return img;
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  const w = Math.min(img.width - x, maxX - minX + 1 + pad * 2);
  const h = Math.min(img.height - y, maxY - minY + 1 + pad * 2);
  return crop(img, x, y, w, h);
}

/** Remove a near-white backdrop, keeping anti-aliased edges. */
function keyWhite(img, threshold = 244) {
  const out = Buffer.from(img.data);
  for (let i = 0; i < out.length; i += 4) {
    const r = out[i], g = out[i + 1], b = out[i + 2];
    if (r > threshold && g > threshold && b > threshold) {
      out[i + 3] = 0;
    } else {
      const d = 255 - Math.min(r, g, b);
      if (d < 26) out[i + 3] = Math.round((d / 26) * 255);
    }
  }
  return { width: img.width, height: img.height, data: out };
}

/**
 * Area-average resize. Downscaling averages the whole source footprint with
 * premultiplied alpha (no dark halos); upscaling falls back to bilinear.
 */
function resize(img, w, h) {
  const dst = Buffer.alloc(w * h * 4);
  const sx = img.width / w;
  const sy = img.height / h;
  const down = sx > 1.001 || sy > 1.001;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      if (down) {
        const x0 = Math.floor(x * sx), x1 = Math.min(img.width, Math.ceil((x + 1) * sx));
        const y0 = Math.floor(y * sy), y1 = Math.min(img.height, Math.ceil((y + 1) * sy));
        for (let py = y0; py < y1; py++) {
          for (let px = x0; px < x1; px++) {
            const i = (py * img.width + px) * 4;
            const al = img.data[i + 3] / 255;
            r += img.data[i] * al; g += img.data[i + 1] * al; b += img.data[i + 2] * al;
            a += al; n++;
          }
        }
        const d = (y * w + x) * 4;
        if (!n || a === 0) { dst[d + 3] = 0; continue; }
        dst[d] = Math.round(r / a); dst[d + 1] = Math.round(g / a); dst[d + 2] = Math.round(b / a);
        dst[d + 3] = Math.round((a / n) * 255);
      } else {
        // bilinear on premultiplied values
        const fx = (x + 0.5) * sx - 0.5, fy = (y + 0.5) * sy - 0.5;
        const x0 = Math.max(0, Math.floor(fx)), y0 = Math.max(0, Math.floor(fy));
        const x1 = Math.min(img.width - 1, x0 + 1), y1 = Math.min(img.height - 1, y0 + 1);
        const tx = fx - x0, ty = fy - y0;
        const px = [[x0, y0, (1 - tx) * (1 - ty)], [x1, y0, tx * (1 - ty)],
          [x0, y1, (1 - tx) * ty], [x1, y1, tx * ty]];
        for (const [pxx, pyy, wgt] of px) {
          const i = (pyy * img.width + pxx) * 4;
          const al = (img.data[i + 3] / 255) * wgt;
          r += img.data[i] * al; g += img.data[i + 1] * al; b += img.data[i + 2] * al; a += al;
        }
        const d = (y * w + x) * 4;
        if (a === 0) { dst[d + 3] = 0; continue; }
        dst[d] = Math.round(r / a); dst[d + 1] = Math.round(g / a); dst[d + 2] = Math.round(b / a);
        dst[d + 3] = Math.round(Math.min(1, a) * 255);
      }
    }
  }
  return { width: w, height: h, data: dst };
}

/** Clear alpha inside a rectangle (for watermarks sitting on empty space). */
function erase(img, rect) {
  const out = Buffer.from(img.data);
  for (let y = Math.max(0, rect.y); y < Math.min(img.height, rect.y + rect.h); y++) {
    for (let x = Math.max(0, rect.x); x < Math.min(img.width, rect.x + rect.w); x++) {
      out[(y * img.width + x) * 4 + 3] = 0;
    }
  }
  return { width: img.width, height: img.height, data: out };
}

/**
 * Patch a rectangle with pixels copied from a shifted region, then feather the
 * seam. Used only where the area is a smooth gradient with nothing to lose.
 */
function inpaint(img, rect, dx, dy, feather = 10) {
  const out = Buffer.from(img.data);
  const at = (x, y) => (Math.min(img.height - 1, Math.max(0, y)) * img.width
    + Math.min(img.width - 1, Math.max(0, x))) * 4;

  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      const s = at(x + dx, y + dy);
      const d = (y * img.width + x) * 4;
      out[d] = img.data[s];
      out[d + 1] = img.data[s + 1];
      out[d + 2] = img.data[s + 2];
      out[d + 3] = img.data[s + 3];
    }
  }

  // blend a border ring with whatever was there before, so no visible cut
  if (feather > 0) {
    for (let y = rect.y; y < rect.y + rect.h; y++) {
      for (let x = rect.x; x < rect.x + rect.w; x++) {
        const edge = Math.min(
          x - rect.x, rect.x + rect.w - 1 - x,
          y - rect.y, rect.y + rect.h - 1 - y
        );
        if (edge >= feather) continue;
        const t = edge / feather; // 0 at the seam → 1 fully patched
        const d = (y * img.width + x) * 4;
        for (let c = 0; c < 3; c++) {
          out[d + c] = Math.round(img.data[d + c] * (1 - t) + out[d + c] * t);
        }
      }
    }
  }
  return { width: img.width, height: img.height, data: out };
}

/**
 * Fill a rectangle with a least-squares plane (a + bx + cy) fitted from an
 * opaque ring around it. For smooth gradients this is invisible, unlike
 * copying a patch from elsewhere. `band` is the ring width in pixels.
 */
function fillPlane(img, rect, band = 18) {
  const x0 = Math.max(0, rect.x - band), x1 = Math.min(img.width, rect.x + rect.w + band);
  const y0 = Math.max(0, rect.y - band), y1 = Math.min(img.height, rect.y + rect.h + band);
  const inside = (x, y) => x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;

  // normal equations for [1, x, y] → rgb
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const B = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  let n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (inside(x, y)) continue;
      const i = (y * img.width + x) * 4;
      if (img.data[i + 3] < 250) continue;
      const v = [1, x, y];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) A[r][c] += v[r] * v[c];
        B[r][0] += v[r] * img.data[i];
        B[r][1] += v[r] * img.data[i + 1];
        B[r][2] += v[r] * img.data[i + 2];
      }
      n++;
    }
  }
  if (n < 24) return img;

  // Gaussian elimination on the 3x4 augmented system, once per channel
  const coef = [];
  for (let ch = 0; ch < 3; ch++) {
    const m = [
      [A[0][0], A[0][1], A[0][2], B[0][ch]],
      [A[1][0], A[1][1], A[1][2], B[1][ch]],
      [A[2][0], A[2][1], A[2][2], B[2][ch]],
    ];
    for (let c = 0; c < 3; c++) {
      let p = c;
      for (let r = c + 1; r < 3; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
      [m[c], m[p]] = [m[p], m[c]];
      if (Math.abs(m[c][c]) < 1e-9) { coef.push(null); break; }
      for (let r = 0; r < 3; r++) {
        if (r === c) continue;
        const f = m[r][c] / m[c][c];
        for (let k = c; k < 4; k++) m[r][k] -= f * m[c][k];
      }
    }
    if (coef.length === ch) coef.push([m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]]);
  }
  if (coef.some((c) => !c)) return img;

  const out = Buffer.from(img.data);
  const feather = Math.min(8, Math.floor(Math.min(rect.w, rect.h) / 6));
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      const d = (y * img.width + x) * 4;
      let t = 1;
      if (feather > 0) {
        const edge = Math.min(x - rect.x, rect.x + rect.w - 1 - x, y - rect.y, rect.y + rect.h - 1 - y);
        if (edge < feather) t = 0.55 + 0.45 * (edge / feather);
      }
      for (let ch = 0; ch < 3; ch++) {
        const fitted = coef[ch][0] + coef[ch][1] * x + coef[ch][2] * y;
        const v = Math.max(0, Math.min(255, fitted));
        out[d + ch] = Math.round(img.data[d + ch] * (1 - t) + v * t);
      }
    }
  }
  return { width: img.width, height: img.height, data: out };
}

/**
 * Drop tiny disconnected islands of pixels (generator dust, stray watermark
 * specks). Anything not connected to a region of at least `minArea` pixels is
 * cleared. The main artwork is always one large component, so this only ever
 * touches debris.
 */
function dropSpecks(img, minArea = 240) {
  const { width, height } = img;
  const out = Buffer.from(img.data);
  const seen = new Uint8Array(width * height);
  const stack = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (seen[idx] || img.data[idx * 4 + 3] <= 8) continue;
      const members = [];
      stack.length = 0;
      stack.push(idx);
      seen[idx] = 1;
      while (stack.length) {
        const p = stack.pop();
        members.push(p);
        const px = p % width, py = (p - px) / width;
        const push = (nx, ny) => {
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) return;
          const ni = ny * width + nx;
          if (seen[ni] || img.data[ni * 4 + 3] <= 8) return;
          seen[ni] = 1;
          stack.push(ni);
        };
        push(px - 1, py); push(px + 1, py); push(px, py - 1); push(px, py + 1);
      }
      if (members.length < minArea) {
        for (const p of members) out[p * 4 + 3] = 0;
      }
    }
  }
  return { width, height, data: out };
}

/**
 * Drop components smaller than `maxArea` that start below `yMin` — used to
 * strip the "STUDY" line off the wordmark when composing the stacked lockup,
 * without touching the letters' long descender swash.
 */
function dropSmallComponents(img, maxArea, yMin) {
  const { width, height } = img;
  const out = Buffer.from(img.data);
  const seen = new Uint8Array(width * height);
  const stack = [];
  for (let y = Math.max(0, Math.floor(yMin)); y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (seen[idx] || img.data[idx * 4 + 3] <= 8) continue;
      const members = [];
      let top = y;
      stack.length = 0;
      stack.push(idx);
      seen[idx] = 1;
      while (stack.length) {
        const p = stack.pop();
        members.push(p);
        const px = p % width, py = (p - px) / width;
        if (py < top) top = py;
        const push = (nx, ny) => {
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) return;
          const ni = ny * width + nx;
          if (seen[ni] || img.data[ni * 4 + 3] <= 8) return;
          seen[ni] = 1;
          stack.push(ni);
        };
        push(px - 1, py); push(px + 1, py); push(px, py - 1); push(px, py + 1);
      }
      if (top >= yMin && members.length < maxArea) {
        for (const p of members) out[p * 4 + 3] = 0;
      }
    }
  }
  return { width, height, data: out };
}

/** Fit into a square canvas, centred, transparent padding. */function square(img, size, margin = 0) {
  const box = size - margin * 2;
  const scale = Math.min(box / img.width, box / img.height);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const scaled = resize(img, w, h);
  const out = blank(size, size);
  const ox = Math.round((size - w) / 2);
  const oy = Math.round((size - h) / 2);
  for (let y = 0; y < h; y++) {
    scaled.data.copy(out.data, ((oy + y) * size + ox) * 4, y * w * 4, (y + 1) * w * 4);
  }
  return out;
}

/* --------------------------------- ico ---------------------------------- */

/** Multi-resolution .ico with PNG payloads (Vista+), alpha preserved. */
function encodeICO(sizes, pngBuffers) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);

  const entries = [];
  let offset = 6 + sizes.length * 16;
  sizes.forEach((size, i) => {
    const buf = pngBuffers[i];
    const e = Buffer.alloc(16);
    e.writeUInt8(size === 256 ? 0 : size, 0);
    e.writeUInt8(size === 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(buf.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += buf.length;
    entries.push(e);
  });

  return Buffer.concat([header, ...entries, ...pngBuffers]);
}

module.exports = {
  readPNG, encodePNG, savePNG, blank, crop, trim, keyWhite, resize, erase, inpaint, fillPlane, dropSpecks, dropSmallComponents, square, encodeICO,
};
