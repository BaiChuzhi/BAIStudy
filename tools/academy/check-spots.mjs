/* global URL,console */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { Vector3 as V } from 'three';
import { collision } from './solid.mjs';
import { spots, nearby } from './spots.mjs';
const read = (n) => fs.readFileSync(new URL(n, import.meta.url));
const asset = (n) => read('../../assets/world/' + n);
const world = asset('academy.glb');
const nodes = JSON.parse(world.subarray(20, 20 + world.readUInt32LE(12))).nodes;
const c = await collision(
  ...['solid.bin', 'Collision.glb'].map((k) => Uint8Array.from(asset(k)).buffer),
);
const paths = JSON.parse(read('paths.json')),
  portals = JSON.parse(read('portals.json'));
const points = spots(
  {
    getObjectByName: (name) => ({
      position: new V(...nodes.find((n) => n.name === name).translation),
    }),
  },
  portals,
  paths,
);
assert.equal(new Set(points.map((p) => p.route)).size, 30);
let errors = 0;
for (const [id, p] of Object.entries(portals)) {
  const start = new V(p.xyz[0], p.xyz[2], -p.xyz[1]);
  if (id === 'tree') start.set(0, 0.16, 18);
  else assert.ok(!nearby(points, start, c).some((a) => a.d < 1.1));
  const targets = points.filter((a) => a.id === id),
    left = new Set(p.routes),
    queue = [start],
    seen = new Set();
  for (let j = 0; j < queue.length && left.size && j < 5600; j++) {
    const q = queue[j];
    const near = nearby(targets, q, c)[0];
    if (near?.d < 1.04) left.delete(near.route);
    for (const [x, z] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const delta = new V(0.45 * x, 0, 0.45 * z);
      const v = q.clone().add(delta);
      const key = (r) => `${Math.round(r.x / 0.45)},${Math.round(r.z / 0.45)}`;
      if (seen.has(key(v)) || v.distanceTo(start) > 21) continue;
      const next = c.move(q, delta, 0);
      if (!seen.has(key(next))) {
        queue.push(next);
        seen.add(key(next));
      }
    }
  }
  console.log(id, p.routes.length - left.size, '/', p.routes.length, [...left]);
  errors += left.size;
}
c.dispose();
assert.equal(errors, 0);
