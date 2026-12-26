/* global URL,console */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { Vector3 as V } from 'three';
import { collision } from './solid.mjs';
const read = (n) => fs.readFileSync(new URL('../../assets/world/' + n, import.meta.url));
const data = read('Collision.glb');
const c = await collision(
  Uint8Array.from(read('solid.bin')).buffer,
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
);
const paths = JSON.parse(fs.readFileSync(new URL('./paths.json', import.meta.url)));
for (const [k, v] of Object.entries(paths)) {
  const angle = (v.azimuth * Math.PI) / 180,
    d = new V(-Math.sin(angle), 0, -Math.cos(angle)),
    p = d.clone().multiplyScalar(18);
  p.y = 0.16;
  const start = p.clone();
  for (let i = 0; i < 600; i++) {
    const q = c.move(p, d.clone().multiplyScalar(0.15), 0);
    if (q.distanceTo(p) < 0.001) break;
    p.copy(q);
  }
  const end = v.distance - v.radius * 0.68;
  assert.ok(p.dot(d) >= end, k);
  assert.ok(p.dot(d) < v.distance + v.radius, k);
  console.log(k, p.dot(d), p.y, 'goal', end);
  const reverse = d.clone().multiplyScalar(end);
  reverse.y = v.height + 0.108;
  for (let i = 0; i < 400 && reverse.dot(d) > 18.1; i++)
    reverse.copy(c.move(reverse, d.clone().multiplyScalar(-0.15), 0));
  assert.ok(reverse.distanceTo(start) < 0.3, k + ' return');
}
assert.ok(Math.abs(c.ground(0, 18, 0.16) - 0.16) < 0.001);
const edge = c.move(new V(0, 0, -21), new V(0, 0, -10), 0);
for (const jump of [0, 0.7]) {
  const stopped = c.move(edge, new V(5, 0, 0), jump);
  assert.ok(stopped.x > 1.2 && stopped.x < 1.85, 'rail');
}
const hall = c.move(new V(0, 10.54, -75), new V(0, 0, -14), 0);
assert.ok(hall.z < -80 && hall.z > -83, 'library back wall');
console.log('spawn, bridge edge, jumping at rail, library interior OK');
assert.equal(c.ground(300, 300, 0), null);
c.dispose();
