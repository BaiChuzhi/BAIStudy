/* global console */
import assert from 'node:assert/strict';
import { Matrix4, Vector3, Scene } from 'three';
import { gaitRig, coat } from './feline.mjs';
// Stress the actual rendered shoulder/hip to ankle distance, not just contact drift.
for (const dt of [1 / 60, 1 / 30, 0.1, 0.18, 0.25]) {
  const step = gaitRig(),
    skin = coat(new Scene()),
    pos = new Vector3(),
    matrix = new Matrix4();
  let max = 0,
    maxPaw = 0;
  for (let i = 0; i < 360; i++) {
    const speed = i % 90 < 55 ? 6.3 : i % 90 < 75 ? 4.6 : 0,
      yaw = i % 90 < 38 ? 0 : Math.PI;
    const delta = new Vector3(0, 0, -speed * dt).applyAxisAngle(new Vector3(0, 1, 0), yaw);
    pos.add(delta);
    if (i === 158) pos.x += 12;
    matrix
      .makeRotationY(yaw)
      .scale(new Vector3(0.96, 0.96, 0.96))
      .setPosition(pos);
    const g = step(matrix, delta, dt, { ground: () => 0 }, 0, false);
    skin.update(matrix, g, 0.365 + 0.049 * Math.sin(g.phase), 0, i * dt, false);
    const xyz = skin.mesh.geometry.attributes.position;
    for (const [j, f] of g.feet.entries()) {
      const top = new Vector3();
      for (let k = 0; k < 12; k++)
        top.add(new Vector3().fromBufferAttribute(xyz, (37 + j * 10) * 12 + k));
      top.divideScalar(12);
      const ankle = f.local
        .clone()
        .add(new Vector3(0, f.front ? 0.043 : 0.079, f.front ? 0.018 : 0.065));
      max = Math.max(max, top.distanceTo(ankle) / (f.front ? 0.36 : 0.396));
      maxPaw = Math.max(maxPaw, top.distanceTo(f.local));
    }
  }
  console.log({ dt, max, maxPaw });
  assert.ok(max <= 1.0001 && maxPaw < 0.5, 'leg overextension');
}
for (const speed of [0.63, 1.85, 4.6]) {
  const step = gaitRig(),
    skin = coat(new Scene()),
    matrix = new Matrix4(),
    dt = 1 / 60,
    delta = new Vector3(0, 0, -speed * dt),
    floor = { ground: () => 0 };
  let previous = [],
    drift = 0,
    locked = 0,
    high = 0,
    contacts = [];
  for (let i = 0; i < 240; i++) {
    matrix.makeTranslation(0, 0, delta.z * i);
    const g = step(matrix, delta, dt, floor, 0, false);
    skin.update(matrix, g, 0.36, 0, i * dt, false);
    assert.ok(skin.mesh.geometry.attributes.position.array.every(Number.isFinite));
    if (i > 60) {
      g.feet.forEach((f, j) => {
        if (f.planted && previous[j]?.planted) {
          drift = Math.max(drift, f.world.distanceTo(previous[j].world));
          locked++;
        }
        if (f.planted && !previous[j]?.planted) contacts.push(j);
        high = Math.max(high, f.world.y);
      });
    }
    previous = g.feet.map((f) => ({ world: f.world.clone(), planted: f.planted }));
  }
  console.log({ speed, locked, drift, high, contacts: contacts.slice(0, 8) });
  assert.ok(locked > 80 && drift < 0.0001 && high > 0.08 && new Set(contacts).size === 4);
}
