/* global URL, console */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { collision } from './solid.mjs';
import { furniture } from './room.mjs';
import { paws } from './paws.mjs';
const world = await collision(
  ...['solid.bin', 'Collision.glb'].map(
    (name) =>
      Uint8Array.from(fs.readFileSync(new URL('../../assets/world/' + name, import.meta.url)))
        .buffer,
  ),
);
const house = furniture(new Scene());
house.set({ flip: false });
world.setFurniture(house.blocked);
for (const dt of [0.016, 0.05, 0.25]) {
  const p = new Vector3(3.15, -6.54, 58.5),
    goal = new Vector3(5.34, -6.54, 58.5),
    move = paws();
  move(p, p, p, world, 0, true);
  let offset = 0;
  for (let i = 0; i < 10 / dt && p.distanceTo(goal) > 0.15; i++) {
    const step = move(p, goal, goal, world, dt, false);
    assert.ok(step.length() <= 6.31 * dt);
    assert.ok(!house.blocked(p.x, p.z));
    offset = Math.max(offset, Math.abs(p.z - 58.43));
  }
  console.log('dt', dt, 'detour', offset, 'remaining', p.distanceTo(goal));
  assert.ok(offset >= 1.35 && p.distanceTo(goal) < 0.15);
}
world.dispose();
