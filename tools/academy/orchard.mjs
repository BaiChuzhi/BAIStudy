/* global window, document */
import * as T from 'three';

export function orchard(scene, host, tr, signal) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const badge = document.createElement('div');
  badge.className = 'sky-rise';
  badge.hidden = true;
  badge.setAttribute('role', 'status');
  host.append(badge);
  const halo = new T.Mesh(
    new T.TorusGeometry(4.65, 0.046, 6, 96),
    new T.MeshBasicMaterial({ color: 0xffca52, toneMapped: false }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 2.91;
  halo.visible = false;
  scene.add(halo);
  const batch = (name, g, n) => {
    const mesh = new T.InstancedMesh(
      g,
      new T.MeshStandardMaterial({ roughness: 0.55, emissive: 0x432004, emissiveIntensity: 0.42 }),
      n,
    );
    mesh.name = name;
    mesh.count = 0;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const petals = batch('tree-blossoms', new T.SphereGeometry(1, 7, 5), 6 * 96),
    fruit = batch('tree-fruit', new T.IcosahedronGeometry(1, 1), 48),
    sparks = batch('level-up', new T.OctahedronGeometry(1), 36);
  const obj = new T.Object3D();
  function add(mesh, x, y, z, w, h, d, angle, color) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, 0, angle);
    obj.updateMatrix();
    mesh.setMatrixAt(mesh.count, obj.matrix);
    mesh.setColorAt(mesh.count++, new T.Color(color));
  }
  function flush(mesh) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  let timer,
    elapsed = 3,
    start = 1,
    end = 1,
    crown,
    trunk;
  let anchors = [];
  function branches() {
    const coords = trunk.userData.rest;
    const result = [];
    for (let i = 0; i < 48; i++) {
      const a = i * 2.399963,
        r = 7.8 + (i % 4) * 1.7,
        x = r * Math.sin(a),
        z = r * Math.cos(a),
        y = 11 + (i % 7) * 1.43;
      let best = Infinity,
        at = -1;
      for (let j = 0; j < coords.length; j += 3) {
        if (coords[j + 1] < 8) continue;
        const d = (coords[j] - x) ** 2 + (coords[j + 1] - y) ** 2 + (coords[j + 2] - z) ** 2;
        if (d < best) {
          at = j;
          best = d;
        }
      }
      if (at >= 0) result.push(at / 3);
    }
    return result;
  }
  function hang() {
    const pos = trunk.geometry.attributes.position;
    for (let i = 0; i < fruit.count; i++) {
      const at = anchors[i];
      obj.position.fromBufferAttribute(pos, at);
      obj.position.y -= 0.26;
      obj.scale.set(0.32, 0.394, 0.32);
      obj.rotation.set(0, 0, 0.13 * Math.sin(i));
      obj.updateMatrix();
      fruit.setMatrixAt(i, obj.matrix);
    }
    fruit.instanceMatrix.needsUpdate = true;
  }
  function grow(v) {
    // Preserve the tree base and all ground-level collision by growing only the upper vertices.
    for (const mesh of [trunk, crown]) {
      if (!mesh) continue;
      const pos = mesh.geometry.attributes.position,
        rest = mesh.userData.rest;
      for (let i = 0; i < pos.count; i++) {
        const y = rest[3 * i + 1],
          f = T.MathUtils.smoothstep(y, 3, 17) * (v - 1);
        pos.setXYZ(
          i,
          rest[3 * i] * (1 + f * 0.038),
          y + Math.max(0, y - 3) * f * 0.032,
          rest[3 * i + 2] * (1 + f * 0.038),
        );
      }
      pos.needsUpdate = true;
      mesh.geometry.computeBoundingSphere();
      mesh.geometry.computeBoundingBox();
    }
  }
  function update(model, p, previous, stage) {
    trunk = model.getObjectByName('trunk');
    crown = model.getObjectByName('crown');
    for (const mesh of [trunk, crown])
      if (mesh && !mesh.userData.rest)
        mesh.userData.rest = mesh.geometry.attributes.position.array.slice();
    end = p.level;
    const up = previous > 0 && end > previous;
    start = up ? previous : end;
    elapsed = up && !reduced.matches ? 0 : 3;
    grow(elapsed ? end : start);
    halo.visible = p.tasks[2].complete;
    host.dataset.weekLit = String(halo.visible);
    petals.count = fruit.count = sparks.count = 0;
    const blooms = Math.min(60, p.flowers) + (end >= 5 ? 36 : 0);
    for (let i = 0; i < blooms; i++) {
      const a = 2.399963 * i,
        r = 4.78 + 0.25 * Math.sin(a * 4),
        x = r * Math.sin(a),
        z = r * Math.cos(a),
        y = 2.85 + 0.29 * Math.sin(a * 3) + 0.025 * i;
      for (let j = 0; j < 5; j++) {
        const b = j * Math.PI * 0.4;
        add(
          petals,
          x + 0.142 * Math.cos(b),
          y + 0.142 * Math.sin(b),
          z,
          0.134,
          0.082,
          0.084,
          b,
          i % 2 ? 0xffabb1 : 0xfff0cc,
        );
      }
      add(petals, x, y, z, 0.095, 0.095, 0.107, 0, 0xffac20);
    }
    if (end >= 3 && trunk) anchors = trunk.userData.fruitAnchors ??= branches();
    const capacity = trunk ? Math.min(anchors.length, [0, 0, 0, 6, 14, 26, 48][end]) : 0;
    const total = Math.max(0, Math.floor(p.score / 10) - 4),
      remaining = Math.max(
        0,
        total - (Number.isSafeInteger(p.picked) && p.picked > 0 ? p.picked : 0),
      );
    const fruits = total ? Math.ceil((Math.min(capacity, total) * remaining) / total) : 0;
    fruit.count = fruits;
    for (let i = 0; i < fruits; i++) fruit.setColorAt(i, new T.Color(i % 3 ? 0xff9a22 : 0xef5127));
    if (fruits) hang();
    flush(petals);
    flush(fruit);
    host.dataset.blooms = blooms;
    host.dataset.fruits = fruits;
    if (up) {
      badge.textContent = tr(
        `知识树升级 · LV. ${end} ${stage}`,
        `Tree level up · LV. ${end} ${stage}`,
      );
      badge.hidden = false;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        badge.hidden = true;
      }, 3600);
    }
  }
  signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true });
  function tick(dt) {
    if (elapsed >= 2) return false;
    elapsed = reduced.matches ? 2 : Math.min(2, elapsed + dt);
    const u = elapsed / 2;
    grow(start + (end - start) * T.MathUtils.smoothstep(u, 0, 1));
    if (fruit.count) hang();
    sparks.count = 0;
    if (u < 1)
      for (let i = 0; i < 36; i++) {
        const a = i * 2.4 + u,
          r = 3.7 + u * 3,
          s = 0.13 * Math.sin(u * Math.PI);
        add(
          sparks,
          Math.sin(a) * r,
          2 + u * (4 + (i % 8)),
          Math.cos(a) * r,
          s,
          s * 2,
          s,
          a,
          0xffdf70,
        );
      }
    flush(sparks);
    return true;
  }
  return { update, tick };
}
