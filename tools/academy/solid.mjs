import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const V = T.Vector3;
export async function collision(bytes, roadBytes) {
  const roads = (await new GLTFLoader().parseAsync(roadBytes, '')).scene;
  roads.updateMatrixWorld(true);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(bytes), 3));
  const tree = new MeshBVH(geo),
    down = new V(0, -1, 0),
    ray = new T.Raycaster(),
    probe = new T.Ray(),
    seg = new T.Line3(),
    a = new V(),
    b = new V(),
    normal = new V(),
    bounds = new T.Box3();
  const surfaces = [];
  roads.traverse((o) => {
    if (o.isMesh) {
      o.material.side = T.DoubleSide;
      surfaces.push(o);
    }
  });
  if (surfaces.length !== 6) throw Error('Missing skyways');
  function ground(x, z, y) {
    probe.origin.set(x, y + 0.325, z);
    probe.direction.copy(down);
    ray.set(probe.origin, down);
    ray.far = 0.86;
    const bridge = ray
      .intersectObjects(surfaces, false)
      .find((h) => Math.abs(h.face.normal.y) > 0.68);
    if (bridge) return bridge.point.y;
    const top = tree.raycastFirst(probe, T.DoubleSide, 0, 0.86);
    return top && Math.abs(top.face.normal.y) > 0.66 ? top.point.y : null;
  }
  function supported(x, z, y) {
    const h = ground(x, z, y);
    if (h === null) return null;
    for (const [dx, dz] of [
      [0.17, 0],
      [-0.17, 0],
      [0, 0.17],
      [0, -0.17],
    ])
      if (ground(x + dx, z + dz, h) === null) return null;
    return h;
  }
  function wall(p, lift) {
    const r = 0.248;
    seg.start.copy(p);
    seg.start.y += 0.55 + lift;
    seg.end.copy(p);
    seg.end.y += 1.57 + lift;
    bounds.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end).expandByScalar(r);
    return tree.shapecast({
      intersectsBounds: (box) => box.intersectsBox(bounds),
      intersectsTriangle: (tri) => {
        if (tri.closestPointToSegment(seg, a, b) >= r) return false;
        tri.getNormal(normal);
        if (Math.abs(normal.y) > 0.68 && a.y < seg.start.y) return false;
        normal.subVectors(b, a);
        normal.y = 0;
        normal.normalize();
        return true;
      },
    });
  }
  let furniture;
  function move(from, delta, lift) {
    const p = from.clone(),
      steps = Math.max(1, Math.ceil(delta.length() / 0.075)),
      d = delta.clone().divideScalar(steps);
    for (let i = 0; i < steps; i++) {
      const test = (dx, dz) => {
        const q = p.clone();
        q.x += dx;
        q.z += dz;
        const y = supported(q.x, q.z, p.y);
        normal.setScalar(0);
        if (y === null || (q.z > 56 && q.z < 61 && furniture?.(q.x, q.z))) return false;
        q.y = y;
        if (wall(q, lift)) return false;
        p.copy(q);
        return true;
      };
      if (test(d.x, d.z)) continue;
      if (normal.lengthSq()) {
        const slide = d.clone().addScaledVector(normal, -d.dot(normal));
        if (test(slide.x, slide.z)) continue;
      }
      if (Math.abs(d.x) > Math.abs(d.z)) {
        if (!test(d.x, 0)) test(0, d.z);
      } else if (!test(0, d.z)) test(d.x, 0);
    }
    return p;
  }
  function clearance(origin, dir, limit) {
    probe.set(origin, dir);
    return tree.raycastFirst(probe, T.DoubleSide, 0, limit)?.distance ?? limit;
  }
  return {
    ground,
    setFurniture(fn) {
      furniture = fn;
    },
    move,
    clearance,
    dispose() {
      geo.dispose();
      for (const m of surfaces) {
        m.material.dispose();
        m.geometry.dispose();
      }
    },
  };
}
