'use strict';

/**
 * make-icon.js — builds assets/img/icon.ico (multi-size, PNG-compressed)
 * from the generated icon.png, so Windows shortcuts and the taskbar can use it.
 * Run: npx electron tools/make-icon.js
 */

const { app, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

const SIZES = [256, 128, 64, 48, 32, 16];

app.whenReady().then(() => {
  const src = path.join(__dirname, '..', 'assets', 'img', 'icon.png');
  const out = path.join(__dirname, '..', 'assets', 'img', 'icon.ico');
  const img = nativeImage.createFromPath(src);
  if (img.isEmpty()) {
    console.error('cannot read', src);
    app.exit(1);
    return;
  }

  // square crop, then downscale per size
  const { width, height } = img.getSize();
  const side = Math.min(width, height);
  const square = img.crop({
    x: Math.round((width - side) / 2),
    y: Math.round((height - side) / 2),
    width: side,
    height: side,
  });

  const blobs = SIZES.map((size) => ({
    size,
    png: square.resize({ width: size, height: size, quality: 'best' }).toPNG(),
  }));

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);          // reserved
  header.writeUInt16LE(1, 2);          // type: icon
  header.writeUInt16LE(blobs.length, 4);

  const dir = Buffer.alloc(16 * blobs.length);
  let offset = 6 + dir.length;

  blobs.forEach((blob, i) => {
    const p = i * 16;
    dir.writeUInt8(blob.size >= 256 ? 0 : blob.size, p);       // width
    dir.writeUInt8(blob.size >= 256 ? 0 : blob.size, p + 1);   // height
    dir.writeUInt8(0, p + 2);                                   // palette
    dir.writeUInt8(0, p + 3);                                   // reserved
    dir.writeUInt16LE(1, p + 4);                                // planes
    dir.writeUInt16LE(32, p + 6);                               // bpp
    dir.writeUInt32LE(blob.png.length, p + 8);                  // bytes
    dir.writeUInt32LE(offset, p + 12);                          // offset
    offset += blob.png.length;
  });

  fs.writeFileSync(out, Buffer.concat([header, dir, ...blobs.map((b) => b.png)]));
  console.log('wrote', out, fs.statSync(out).size, 'bytes,', blobs.length, 'sizes');
  app.quit();
});
