import * as T from 'three';
import { paws } from './paws.mjs';
import { coat, gaitRig } from './feline.mjs';
const { sin, cos, PI } = Math;
import { roam } from './roam.mjs';
export function cat(scene, free = true, random = Math.random) {
  const patrol = roam(random);
  let sit = 0,
    groom = 0,
    waiting = false,
    distance = Infinity;
  const skin = coat(scene),
    stride = gaitRig(),
    move = paws();
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 14, 10),
    new T.MeshStandardMaterial({ roughness: 0.81 }),
    56,
  );
  mesh.name = 'academy-cat';
  mesh.frustumCulled = false;
  scene.add(mesh);
  const ears = new T.InstancedMesh(
    new T.ConeGeometry(1, 1, 5),
    new T.MeshStandardMaterial({ roughness: 0.85 }),
    4,
  );
  ears.frustumCulled = false;
  scene.add(ears);
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({
      color: 0x2a1921,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -PI / 2;
  scene.add(shadow);
  const root = new T.Object3D(),
    head = new T.Object3D(),
    part = new T.Object3D(),
    matrix = new T.Matrix4(),
    pos = root.position,
    v = new T.Vector3(),
    tint = new T.Color();
  const fur = 0xd97a33,
    white = 0xffebcc,
    dark = 0x3e221d,
    stripe = 0x9f4720;
  let index = 0,
    clock = 0,
    idle = 0,
    action = '',
    until = 0,
    pending = '',
    ready = false,
    collar = -1,
    paint = true,
    curl = 0,
    nod = 0,
    joy = 0,
    look = 0,
    drawY = 0,
    lean = 0;
  function piece(batch, i, parent, color, x, y, z, w, h, d, rz = 0, rx = 0) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(rx, 0, rz);
    part.updateMatrix();
    batch.setMatrixAt(i, matrix.multiplyMatrices(parent, part.matrix));
    if (paint) batch.setColorAt(i, tint.setHex(color));
  }
  const oval = (...args) => piece(mesh, index++, ...args);
  function animate(dt, player, solid, life, reduce, rest) {
    clock += dt;
    const visible = life.state.follow && (free || player.active);
    mesh.visible = ears.visible = shadow.visible = skin.mesh.visible = visible;
    if (!visible) {
      ready = false;
      pending = '';
      until = idle = 0;
      return 'away';
    }
    const target = player.position,
      angle = player.heading,
      near = pending || clock < until;
    v.set(near ? 0.58 : 0.91, 0, near ? -0.5 : 0.44)
      .applyAxisAngle(T.Object3D.DEFAULT_UP, angle)
      .add(target);
    if (rest) {
      v.set(-1.95, -6.54, 60.65);
      pending = '';
      until = 0;
    }
    const state = free ? patrol.tick(pos, target, solid, dt, clock < until) : null;
    waiting = !!state?.waiting;
    distance = pos.distanceTo(target);
    const delta = state ? state.delta : move(pos, v, target, solid, dt, !ready),
      travel = delta.length(),
      moving = travel > 0.0008;
    if (pending && (waiting || (!free && pos.distanceTo(target) < 1.22))) {
      action = pending;
      pending = '';
      until = clock + 2.1;
    }
    const acting = clock < until;
    idle = moving || acting ? 0 : idle + dt;
    const inBed = rest && pos.distanceTo(v) < 0.34,
      sleep = free ? state.mode === 'sleep' : inBed || (!rest && idle > 12);
    const mode = acting ? action : free ? state.mode : sleep ? 'sleep' : moving ? 'run' : 'idle';
    const damp = (a, b, k) => (reduce ? b : T.MathUtils.damp(a, b, k, dt));
    curl = damp(curl, +sleep, 5);
    sit = damp(sit, Number(waiting || mode === 'groom'), 7);
    groom = damp(groom, Number(mode === 'groom'), 8);
    nod = damp(nod, +(mode === 'eat'), 8);
    joy = damp(joy, +(mode === 'pet'), 7);
    const face = inBed
      ? -0.23
      : moving
        ? Math.atan2(-delta.x, -delta.z)
        : acting || waiting
          ? Math.atan2(pos.x - target.x, pos.z - target.z)
          : root.rotation.y;
    if (!ready) root.rotation.y = angle + PI;
    const diff = Math.atan2(sin(face - root.rotation.y), cos(face - root.rotation.y));
    root.rotation.y += damp(0, diff, 12);
    lean = damp(lean, T.MathUtils.clamp(diff, -0.65, 0.65), 8);
    look = damp(
      look,
      reduce ? 0 : moving ? lean : acting ? 0 : 0.34 * sin(clock * 1.47) * cos(clock * 0.63),
      6,
    );
    const ground = pos.y + (inBed ? 0.13 : 0);
    drawY = !ready || Math.abs(ground - drawY) > 1 ? ground : damp(drawY, ground, 18);
    ready = true;
    root.scale.setScalar(0.96 + life.affection * 0.001);
    root.updateMatrix();
    root.matrix.elements[13] = drawY;
    const gait = stride(root.matrix, delta, dt, solid, curl, reduce),
      { weight, phase, gallop } = gait;
    const wave = reduce ? 0 : sin(clock * 2.7),
      bounce = weight * (0.012 * sin(2 * phase - 0.8) + gallop * 0.037 * sin(phase - 0.6));
    const y = 0.365 - 0.199 * curl + bounce + 0.005 * wave - 0.04 * nod;
    const lick = reduce ? 0 : Math.sin(clock * 7.3);
    gait.sit = sit;
    for (const f of gait.feet) {
      if (!f.front) f.local.lerp(new T.Vector3(f.side * 0.126, 0.036, -0.045), sit);
      else if (f.side === 1) f.local.lerp(new T.Vector3(0.067, 0.27 + 0.012 * lick, -0.438), groom);
    }
    const chest = skin.update(root.matrix, gait, y, curl, clock, reduce);
    shadow.position.copy(pos);
    shadow.position.y = ground + 0.012;
    shadow.rotation.order = 'YXZ';
    shadow.rotation.y = root.rotation.y;
    shadow.scale.set(0.18, 0.41, 1);
    index = 0;
    paint = collar !== life.state.collar;
    collar = life.state.collar;
    for (const f of gait.feet) {
      const p = f.local;
      oval(root.matrix, white, p.x, p.y, p.z - 0.022, 0.046, 0.035, 0.067);
    }
    const neck = y + 0.08 - 0.043 * curl - 0.076 * nod;
    oval(root.matrix, fur, chest.x, neck, -0.232, 0.123, 0.17, 0.143, 0, -0.52);
    oval(root.matrix, white, chest.x, neck - 0.034, -0.284, 0.108, 0.168, 0.103, 0, -0.41);
    oval(
      root.matrix,
      [0x15706d, 0xa52539, 0xffb728][collar],
      chest.x,
      neck + 0.041,
      -0.259,
      0.148,
      0.04,
      0.151,
      0,
      -0.4,
    );
    oval(root.matrix, 0xefbb42, chest.x, neck - 0.02, -0.399, 0.028, 0.034, 0.028);
    head.position.set(
      chest.x + 0.058 * groom,
      y +
        0.19 -
        0.132 * curl -
        nod * (0.246 + 0.023 * wave) -
        0.6 * bounce +
        0.026 * joy +
        0.035 * sit -
        groom * (0.097 + 0.019 * lick),
      -0.337 - 0.031 * weight - 0.055 * nod,
    );
    head.rotation.set(
      -0.12 * weight - 0.65 * nod + 0.19 * joy + 0.26 * sit - 0.97 * groom - 0.11 * groom * lick,
      look * (1 - sit),
      lean * 0.19 + joy * 0.15 * wave,
      'YXZ',
    );
    head.updateMatrix();
    head.matrix.premultiply(root.matrix);
    const m = head.matrix;
    oval(m, fur, 0, 0, 0, 0.169, 0.146, 0.148);
    oval(m, white, 0, -0.054, -0.071, 0.128, 0.084, 0.093);
    const blink = Math.max(
      curl,
      joy,
      reduce ? 0 : 1 - T.MathUtils.smoothstep(Math.abs((clock % 4.1) - 3.72), 0.015, 0.113),
    );
    for (const s of [-1, 1]) {
      const j = s < 0 ? 0 : 2,
        tilt = -s * (0.29 + 0.22 * curl + 0.09 * wave);
      piece(ears, j, m, fur, s * 0.106, 0.137, -0.005, 0.086, 0.182, 0.056, tilt);
      piece(ears, j + 1, m, 0xe69a84, s * 0.111, 0.14, -0.038, 0.059, 0.126, 0.033, tilt);
      oval(m, white, s * 0.038, -0.063, -0.138, 0.053, 0.041, 0.044);
      for (let k = -1; k <= 1; k++)
        oval(m, white, s * 0.126, -0.061 + k * 0.018, -0.158, 0.095, 0.0019, 0.002, s * k * 0.16);
      oval(m, 0x446137, s * 0.073, 0.005, -0.131, 0.032, 0.032 - 0.028 * blink, 0.015, -s * 0.14);
      oval(m, dark, s * 0.073, 0.005, -0.141, 0.015, 0.029 - 0.026 * blink, 0.009);
      oval(m, white, s * 0.069, 0.014, -0.15, 0.006, 0.007 - 0.006 * blink, 0.003);
      oval(m, stripe, s * 0.045, 0.09, -0.105, 0.011, 0.038, 0.009, -s * 0.23, 0.81);
    }
    oval(m, 0x9c5548, 0, -0.041, -0.183, 0.021, 0.014, 0.012);
    oval(
      m,
      0xe78583,
      0,
      -0.094,
      -0.169,
      0.0001 + 0.015 * groom,
      0.0001 + 0.007 * groom,
      0.001 + groom * (0.025 + 0.014 * lick),
    );
    mesh.count = index;
    mesh.instanceMatrix.needsUpdate = ears.instanceMatrix.needsUpdate = true;
    if (paint) mesh.instanceColor.needsUpdate = ears.instanceColor.needsUpdate = true;
    return mode;
  }
  return {
    animate,
    get free() {
      return free;
    },
    get waiting() {
      return waiting;
    },
    get distance() {
      return distance;
    },
    get position() {
      return pos;
    },
    setFree(value) {
      free = value;
      ready = false;
      waiting = false;
      pending = '';
      until = 0;
      if (free) patrol.restart();
    },
    act(name) {
      pending = name;
      until = 0;
      idle = 0;
    },
  };
}
