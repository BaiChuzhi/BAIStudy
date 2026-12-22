/* global URL, console */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { circuit, roam } from './roam.mjs';
import { collision } from './solid.mjs';
const solid = await collision(
  ...['solid.bin', 'Collision.glb'].map(
    (n) =>
      Uint8Array.from(fs.readFileSync(new URL('../../assets/world/' + n, import.meta.url))).buffer,
  ),
);
for (const dt of [0.05, 0.25])
  for (const direction of [-1, 1]) {
    const pos = new Vector3(),
      far = new Vector3(0, 0.16, 18),
      values = [0.01, direction === 1 ? 0.8 : 0.1];
    const ai = roam(() => values.shift() ?? 0.51);
    let seen = 0,
      checked = false;
    for (let i = 0; i < 200 / dt && seen <= circuit.length; i++) {
      const state = ai.tick(pos, far, solid, dt);
      assert.ok(!state.waiting);
      assert.ok(state.delta.length() <= 0.9 * dt);
      if (state.mode === 'roam' && !checked) {
        const start = pos.clone(),
          near = pos.clone();
        near.x += 2;
        for (let j = 0; j < 60; j++) assert.equal(ai.tick(pos, near, solid, dt).mode, 'sit');
        near.x += 1;
        assert.ok(ai.tick(pos, near, solid, dt).waiting);
        assert.ok(pos.equals(start));
        const resume = ai.tick(pos, far, solid, dt);
        assert.equal(resume.index, state.index);
        assert.equal(resume.mode, 'roam');
        checked = true;
      }
      if (state.mode === 'groom' && state.index === (seen * direction + 80) % 8) {
        seen++;
      }
    }
    console.log({ dt, direction, seen, checked });
    assert.equal(seen, circuit.length + 1);
  }
solid.dispose();
