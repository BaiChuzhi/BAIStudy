import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { prices, wallet, furnish } from './life-state.mjs';
export function furniture(scene) {
  const room = new T.Group(),
    bed = new T.Group(),
    chair = new T.Group();
  room.add(bed, chair);
  scene.add(room);
  const walnut = 0x75412c,
    brass = 0xd4a35c,
    ivory = 0xffe9bd;
  function box(parent, c, x, y, z, w, h, d) {
    const o = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, Math.min(0.055, w * 0.25, h * 0.25, d * 0.25)),
      new T.MeshStandardMaterial({ color: c, roughness: 0.72 }),
    );
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  const extras = [new T.Group(), new T.Group()];
  chair.add(extras[0]);
  bed.add(extras[1]);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      box(bed, walnut, s * 0.6, 0.17, t * 1.04, 0.12, 0.34, 0.12);
      box(chair, walnut, s * 0.31, 0.22, t * 0.29, 0.085, 0.44, 0.085);
      box(extras[1], brass, s * 0.6, 0.13, t * 1.04, 0.14, 0.085, 0.14);
    }
    box(chair, walnut, s * 0.31, 0.81, -0.31, 0.09, 0.91, 0.09);
    box(extras[0], brass, s * 0.34, 0.74, 0, 0.08, 0.08, 0.7);
    box(extras[0], walnut, s * 0.34, 0.57, 0.25, 0.07, 0.33, 0.07);
    box(extras[1], walnut, s * 0.68, 0.72, 1.13, 0.11, 1.27, 0.12);
    box(extras[1], brass, s * 0.68, 1.37, 1.13, 0.14, 0.1, 0.14);
  }
  box(bed, walnut, 0, 0.31, 0, 1.44, 0.19, 2.33);
  box(bed, walnut, 0, 0.73, 1.14, 1.44, 0.62, 0.12);
  box(bed, ivory, 0, 0.51, 0, 1.37, 0.22, 2.19);
  box(bed, 0xfff7db, 0, 0.68, 0.8, 0.96, 0.13, 0.41);
  const blanket = box(bed, 0x80a8ac, 0, 0.623, -0.35, 1.38, 0.064, 1.49);
  for (const z of [-0.98, -0.91, 0.24, 0.31])
    box(extras[1], brass, 0, 0.659, z, 1.37, 0.014, 0.031);
  box(extras[1], 0x195d56, 0, 0.93, 1.054, 1.21, 0.53, 0.095);
  box(extras[1], brass, 0, 1.19, 1.06, 1.25, 0.04, 0.12);
  box(chair, walnut, 0, 0.42, 0, 0.75, 0.11, 0.72);
  box(chair, walnut, 0, 1.02, -0.31, 0.7, 0.36, 0.08);
  const cushion = box(chair, 0xd8ba92, 0, 0.49, 0, 0.71, 0.084, 0.66);
  box(extras[0], 0x873647, 0, 0.99, -0.258, 0.57, 0.45, 0.11);
  box(extras[0], brass, 0, 1.24, -0.31, 0.76, 0.055, 0.135);
  function set(s) {
    bed.position.set(s.flip ? 2.38 : 4.22, -6.54, 58.43);
    chair.position.set(s.flip ? 4.22 : 2.38, -6.54, 58.43);
    extras[0].visible = s.seat;
    extras[1].visible = s.cover;
    blanket.material.color.setHex(s.cover ? 0x16655e : 0x80a8ac);
    cushion.material.color.setHex(s.seat ? 0x98364b : 0xd8ba92);
  }
  function blocked(x, z) {
    return (
      (Math.abs(x - bed.position.x) < 0.91 && Math.abs(z - 58.43) < 1.35) ||
      (Math.abs(x - chair.position.x) < 0.57 && Math.abs(z - 58.43) < 0.56)
    );
  }
  return { set, blocked, room, bed, chair };
}
