/* global process, Buffer, URL */
import fs from 'node:fs';
import path from 'node:path';
import { Vector3 } from 'three';
const [src, out] = process.argv.slice(2),
  paths = JSON.parse(fs.readFileSync(new URL('./paths.json', import.meta.url)));
const result = [],
  a = new Vector3(),
  b = new Vector3(),
  c = new Vector3();
for (const [name, h] of [['tree', 0], ...Object.entries(paths).map(([k, v]) => [k, v.height])]) {
  const ring = JSON.parse(fs.readFileSync(new URL('./edges.json', import.meta.url)))[name];
  const angle = ((paths[name]?.azimuth || 0) * Math.PI) / 180,
    dist = paths[name]?.distance || 0;
  const x = -Math.sin(angle) * dist,
    z = -Math.cos(angle) * dist,
    level = h + (name === 'tree' ? 0.16 : 0.108);
  const rim = ring.map((r, i) => [
    x + (r - 0.46) * Math.cos(angle + (i * 2 * Math.PI) / ring.length),
    level,
    z - (r - 0.46) * Math.sin(angle + (i * 2 * Math.PI) / ring.length),
  ]);
  rim.forEach((p, i) => result.push(x, level, z, ...p, ...rim[(i + 1) % rim.length]));
  // Narrow thresholds: blend the last half metre before the sill into its top.
  const thresholds = {
    garden: [-6.45, -5.7, 0.38, 1.84],
    home: [-4.3, -3.48, 0.42, 1.22],
    court: [-9.65, -8.6, 0.54, 1.46],
  };
  if (thresholds[name]) {
    const [lo, hi, top, w] = thresholds[name];
    const p = (u, v, y) => [
      x + u * Math.cos(angle) - v * Math.sin(angle),
      h + y,
      z - u * Math.sin(angle) - v * Math.cos(angle),
    ];
    const l = p(-w, lo, 0.108),
      r = p(w, lo, 0.108),
      s = p(w, hi, top),
      t = p(-w, hi, top);
    result.push(...l, ...r, ...s, ...l, ...s, ...t);
    if (name === 'court') {
      const left = p(-w, -0.16, 0.903),
        right = p(w, -0.16, 0.903);
      result.push(...t, ...s, ...right, ...t, ...right, ...left);
    }
  }
  const groups =
    name === 'tree' ? ['tree', 'trunk', 'benches', 'paving', 'turf', 'edging'] : [name];
  const raw = Buffer.concat(groups.map((k) => fs.readFileSync(path.join(src, k + '.raw')))),
    v = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  for (let i = 0; i < v.length; i += 12) {
    a.fromArray(v, i);
    b.fromArray(v, i + 3);
    c.fromArray(v, i + 6);
    if (Math.max(a.y, b.y, c.y) < h - 0.42 || Math.min(a.y, b.y, c.y) > h + 4.5) continue;
    const normal = b.sub(a).cross(c.sub(a));
    if (normal.length() < 0.055) continue;
    result.push(...v.subarray(i, i + 9));
  }
}
fs.writeFileSync(out, Buffer.from(new Float32Array(result).buffer));
