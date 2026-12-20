import * as T from 'three';
import paths from './paths.json' with { type: 'json' };

// Two persistent batches shared by all entrances, independent of building LOD.
export function landmarks(scene) {
  function batch(g, m, n) {
    const o = new T.InstancedMesh(g, m, n);
    o.count = 0;
    o.frustumCulled = false;
    scene.add(o);
    return o;
  }
  const frame = batch(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.5, metalness: 0.18 }),
    240,
  );
  const crystals = batch(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ toneMapped: false }),
    72,
  );
  const temp = new T.Object3D();
  return (model, levels) => {
    frame.count = crystals.count = 0;
    Object.entries(levels).forEach(([id, { level }], i) => {
      if (!level) return;
      const origin = model.getObjectByName('PORTAL_' + id).position,
        a = (paths[id].azimuth * Math.PI) / 180;
      const tint = [0x71ddef, 0x88d594, 0xbda2f2, 0xffbb78, 0xef7861, 0x57caba][i],
        gold = 0xe6b566,
        wood = 0x284549;
      function put(mesh, x, y, z, w, h, d, c, rot = 0) {
        temp.position
          .set(x, y, z + 1.6)
          .applyAxisAngle(new T.Vector3(0, 1, 0), a)
          .add(origin);
        temp.rotation.set(0, a, rot, 'YXZ');
        temp.scale.set(w, h, d);
        temp.updateMatrix();
        mesh.setMatrixAt(mesh.count, temp.matrix);
        mesh.setColorAt(mesh.count++, new T.Color(c));
      }
      const box = (...args) => put(frame, ...args);
      for (const s of [-1, 1]) {
        const x = s * 2.35;
        box(x, 0.96, 0, 0.29, 2.52, 0.29, wood);
        box(x, 0.26, 0, 0.58, 0.64, 0.58, wood);
        for (const y of [0.57, 2.14]) box(x, y, 0, 0.45, 0.12, 0.45, gold);
        put(crystals, x, 2.6, 0, 0.28, 0.46, 0.28, tint);
        if (level >= 2) {
          box(x + s * 0.55, 2.05, 0, 1.35, 0.105, 0.14, gold);
          box(x + s * 0.75, 1.37, 0, 0.76, 1.28, 0.08, tint);
          box(x + s * 0.75, 0.78, 0, 0.76, 0.1, 0.1, gold);
          box(x + s * 0.75, 1.45, 0.06, 0.34, 0.34, 0.07, wood, 0.785);
        }
        if (level >= 3) {
          box(x, 3.18, 0, 0.22, 1.86, 0.22, wood);
          box(x, 4, 0, 0.52, 0.2, 0.52, gold);
          box(s * 1.95, 3.57, 0, 1.18, 0.16, 0.18, gold, -s * 0.785);
        }
        if (level >= 4) {
          box(s * 1.39, 4.76, 0, 3.1, 0.23, 0.96, wood, -s * 0.365);
          box(s * 1.39, 4.9, 0, 3.12, 0.08, 1.02, gold, -s * 0.365);
        }
      }
      if (level >= 3) {
        box(0, 4.16, 0, 5.83, 0.3, 0.56, wood);
        box(0, 4.3, 0, 6, 0.09, 0.65, gold);
      }
      if (level >= 5) {
        for (let j = -2; j <= 2; j++)
          put(
            crystals,
            j * 0.46,
            5.6 - Math.abs(j) * 0.19,
            0,
            0.23,
            0.72 - 0.18 * Math.abs(j),
            0.25,
            j ? tint : 0xffe297,
            j * -0.24,
          );
      }
    });
    for (const m of [frame, crystals]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    return frame.count + crystals.count;
  };
}
