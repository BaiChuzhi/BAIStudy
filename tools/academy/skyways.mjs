import * as T from 'three';
import paths from './paths.json';
// All six flights share geometry and align to the original collision centre lines.
export function treadOffset(pos, ground, speed) {
  for (const p of Object.values(paths)) {
    const a = (p.azimuth * Math.PI) / 180,
      d = -pos.x * Math.sin(a) - pos.z * Math.cos(a),
      x = pos.x * Math.cos(a) - pos.z * Math.sin(a),
      lo = Math.hypot(...p.start.slice(0, 2));
    if (Math.abs(x) > 1.86 || d < lo || d >= lo + p.tread * p.steps) continue;
    const index = Math.floor((d - lo) / p.tread),
      top = 0.105 + p.rise * index;
    const edge = (d - lo) / p.tread - index;
    const higher = p.rise > 0 ? edge > 0.79 : edge < 0.21;
    const adjust = higher ? Math.abs(p.rise) * 0.83 : 0;
    return (
      T.MathUtils.clamp(top - ground + adjust, -0.16, 0.28) *
      (1 - T.MathUtils.smoothstep(speed, 0.05, 1.2))
    );
  }
  return 0;
}
export function skyways(scene) {
  const batches = { box: [], lamp: [], cap: [] };
  const palette = [0x85e3e9, 0xbcea87, 0xbbb9ff, 0xffce83, 0xff9980, 0xf9aa63];
  const bronze = 0xb98340,
    dark = 0x233947;
  for (const [j, [name, p]] of Object.entries(paths).entries()) {
    const yaw = (p.azimuth * Math.PI) / 180,
      rot = new T.Matrix4().makeRotationY(yaw),
      lo = Math.hypot(...p.start.slice(0, 2));
    const add = (kind, x, y, d, w, h, l, color, tilt = 0) => {
      const o = new T.Object3D();
      o.position.set(x, y, -d);
      o.rotation.x = tilt;
      o.scale.set(w, h, l);
      o.updateMatrix();
      batches[kind].push([o.matrix.premultiply(rot), color]);
    };
    const bay = name === 'garden' ? -1 : ['home', 'library'].includes(name) ? 1 : 0;
    for (let i = 0; i < p.steps; i++) {
      const d = lo + (i + 0.5) * p.tread,
        y = 0.105 + i * p.rise,
        mid = Math.floor(p.steps / 2);
      add('box', 0, y - 0.142, d, 4.53, 0.28, p.tread * 0.978, i % 2 ? 0xe3d6bc : 0xe9ddc7);
      add('box', 0, y - 0.35, d, 4.28, 0.14, p.tread * 0.86, dark);
      add('box', 0, y - 0.015, d - p.tread * 0.485, 4.48, 0.036, 0.022, bronze);
      for (const s of [-1, 1]) {
        const x = s * 2.08;
        add('box', 1.84 * s, y + 0.003, d, 0.056, 0.01, p.tread * 0.977, palette[j]);
        if (s === bay && i === mid) continue;
        const lamp = i % 4 === 0 || i === p.steps - 1;
        add('box', x, y + 0.07, d, 0.25, 0.14, 0.25, dark);
        add('box', x, y + 0.63, d, 0.085, lamp ? 1.25 : 1.03, 0.085, bronze);
        if (lamp) {
          add('lamp', x, y + 1.39, d, 0.155, 0.4, 0.155, palette[j]);
          add('cap', x, y + 1.69, d, 0.239, 0.21, 0.239, dark);
        }
        if (i + 1 < p.steps && !(s === bay && i + 1 === mid)) {
          const len = Math.hypot(p.rise, p.tread) + 0.03,
            tilt = Math.atan2(p.rise, p.tread);
          for (const h of [0.48, 1.025])
            add(
              'box',
              x,
              y + h + p.rise / 2,
              d + p.tread / 2,
              0.086,
              h > 0.9 ? 0.078 : 0.035,
              len,
              h > 0.9 ? bronze : dark,
              tilt,
            );
        }
      }
    }
  }
  for (const [kind, list] of Object.entries(batches)) {
    const g =
      kind === 'box'
        ? new T.BoxGeometry()
        : new T.CylinderGeometry(kind === 'lamp' ? 1 : 0.06, 1, 1, 6);
    const mat =
      kind === 'lamp' ? new T.MeshBasicMaterial() : new T.MeshStandardMaterial({ roughness: 0.66 });
    const mesh = new T.InstancedMesh(g, mat, list.length);
    mesh.name = 'Skyway_' + kind;
    list.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new T.Color(c));
    });
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
