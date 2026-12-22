/* global window */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import forms from './forms.json';
import { garment, weave, haircut } from './tailor.mjs';
const { sin, cos, PI } = Math;
function form(name) {
  const [v, i] = forms[name];
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setIndex(i);
  g.computeVertexNormals();
  return g;
}
export function avatar(scene) {
  function joint(parent, x = 0, y = 0, z = 0) {
    const o = new T.Bone();
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  const root = joint(scene),
    stanceRoot = joint(root),
    hips = joint(stanceRoot, 0, 0.92),
    body = joint(hips),
    head = joint(body, 0, 0.64);
  const ink = 0x152338,
    hair = 0x36232a,
    skin = 0xe8a77d,
    cream = 0xfff4df,
    gold = 0xe5ac51,
    green = 0x13786c,
    bag = 0x864426;
  const mats = new Map();
  function piece(p, c, x, y, z, w, h, d, round = false) {
    if (!mats.has(c))
      mats.set(
        c,
        new T.MeshStandardMaterial({
          color: c,
          roughness: c === gold ? 0.34 : 0.76,
          metalness: c === gold ? 0.55 : 0,
          transparent: true,
        }),
      );
    const o = new T.Mesh(
      typeof round === 'string'
        ? form(round)
        : round
          ? new T.SphereGeometry(0.5, 18, 12)
          : new RoundedBoxGeometry(1, 1, 1, 2, 0.19),
      mats.get(c),
    );
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.receiveShadow = true;
    p.add(o);
    return o;
  }
  const casual = joint(body),
    formal = joint(body);
  piece(body, skin, 0, 0.535, 0, 0.155, 0.2, 0.16, true);
  piece(head, skin, 0, 0.06, -0.018, 0.366, 0.405, 0.355, 'face');
  piece(head, hair, 0, 0.107, 0.062, 0.402, 0.375, 0.31, 'hair');
  piece(head, skin, 0, 0.008, -0.194, 0.038, 0.048, 0.034, true);
  piece(head, hair, 0, 0.213, 0, 0.418, 0.209, 0.404, true);
  const locks = haircut(head, new T.MeshStandardMaterial({ roughness: 0.63, transparent: true }));
  mats.set('locks', locks.material);
  const eyes = [],
    brows = [];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  for (const s of [-1, 1]) {
    piece(head, skin, s * 0.181, 0.048, 0, 0.069, 0.094, 0.06, true);
    const eye = joint(head, s * 0.077, 0.062, -0.188);
    eyes.push(eye);
    piece(eye, cream, 0, 0, 0, 0.054, 0.058, 0.015, true);
    piece(eye, 0x245455, -s * 0.003, 0, -0.006, 0.039, 0.054, 0.017, true);
    piece(eye, ink, -s * 0.003, 0.005, -0.012, 0.029, 0.039, 0.01, true);
    piece(eye, 0xffffff, 0.004, 0.014, -0.018, 0.011, 0.012, 0.005, true);
    const brow = piece(head, hair, s * 0.081, 0.112, -0.184, 0.068, 0.015, 0.013, true);
    brows.push(brow);
    piece(head, 0xd88669, s * 0.101, 0.011, -0.164, 0.047, 0.018, 0.01, true).rotation.y =
      -s * 0.52;
    piece(head, hair, s * 0.174, 0.14, -0.073, 0.05, 0.155, 0.13, true);
  }
  const mouth = piece(head, 0x904639, 0, -0.026, -0.19, 0.058, 0.011, 0.01, true);
  for (const s of [-1, 1])
    piece(head, 0x904639, s * 0.029, -0.022, -0.189, 0.018, 0.009, 0.009, true).rotation.z =
      s * 0.55;
  function fabric(c) {
    const key = 'weave' + c;
    if (!mats.has(key)) mats.set(key, weave(mats.get(c), c === ink || c === 0x202a3e));
    return mats.get(key);
  }
  const hoodie = piece(casual, green, 0, 0.241, 0, 0.439, 0.562, 0.295, 'hoodie');
  hoodie.material = fabric(green);
  piece(casual, gold, 0, 0.25, 0.314, 0.039, 0.039, 0.012, true);
  for (const s of [-1, 1])
    piece(casual, cream, s * 0.019, 0.256, 0.324, 0.032, 0.023, 0.005).rotation.z = -s * 0.23;
  piece(casual, 0x0e655a, 0, 0.128, -0.135, 0.265, 0.114, 0.045, true);
  for (const s of [-1, 1]) {
    piece(casual, 0xe1ab5a, s * 0.118, 0.299, 0.298, 0.026, 0.119, 0.014);
    piece(casual, 0x523226, s * 0.118, 0.306, 0.306, 0.018, 0.092, 0.012);
  }
  piece(formal, 0x293955, 0, 0.225, 0.131, 0.007, 0.48, 0.009);
  piece(casual, 0x0c504e, 0, 0.005, 0, 0.422, 0.068, 0.292);
  piece(casual, cream, 0, 0.481, 0.092, 0.482, 0.19, 0.346, true);
  piece(casual, green, 0, 0.46, 0.128, 0.474, 0.198, 0.33, true);
  piece(casual, bag, 0, 0.235, 0.193, 0.345, 0.418, 0.167);
  piece(casual, 0xb66a39, 0, 0.316, 0.267, 0.353, 0.155, 0.058);
  piece(casual, 0x663521, 0, 0.146, 0.274, 0.261, 0.12, 0.039);
  piece(casual, gold, 0, 0.253, 0.301, 0.065, 0.065, 0.015).rotation.z = PI / 4;
  const jacket = piece(formal, ink, 0, 0.211, 0, 0.431, 0.615, 0.272, 'jacket');
  jacket.material = fabric(ink);
  piece(formal, gold, 0.139, 0.328, -0.15, 0.042, 0.046, 0.012).rotation.z = PI / 4;
  piece(formal, green, 0.139, 0.328, -0.157, 0.028, 0.032, 0.008).rotation.z = PI / 4;
  piece(formal, cream, 0, 0.416, -0.133, 0.159, 0.207, 0.024);
  piece(formal, 0x922f43, 0, 0.405, -0.152, 0.045, 0.205, 0.022);
  piece(formal, cream, 0.139, 0.362, -0.142, 0.069, 0.021, 0.018);
  for (const y of [0.105, 0.201]) piece(formal, gold, 0, y, -0.14, 0.023, 0.023, 0.016, true);
  const limbs = [-1, 1].map((s) => {
    piece(casual, bag, s * 0.149, 0.322, -0.145, 0.044, 0.367, 0.03);
    piece(casual, cream, s * 0.054, 0.409, -0.153, 0.012, 0.146, 0.018);
    piece(formal, 0x30425a, s * 0.071, 0.369, -0.155, 0.079, 0.333, 0.026).rotation.z = -s * 0.413;
    piece(formal, cream, s * 0.047, 0.482, -0.164, 0.058, 0.09, 0.023).rotation.z = s * 0.59;
    const thigh = joint(hips, s * 0.107),
      shin = joint(thigh, 0, -0.431),
      shoe = joint(shin, 0, -0.431),
      arm = joint(body, s * 0.256, 0.437),
      elbow = joint(arm, 0, -0.294);
    arm.rotation.z = s * 0.085;
    const variants = [0, 1].map((i) => {
      const cloth = i ? ink : green,
        pants = i ? 0x202a3e : 0x384960;
      if (!mats.has(pants))
        mats.set(
          pants,
          new T.MeshStandardMaterial({ color: pants, transparent: true, roughness: 0.87 }),
        );
      const parts = [
        garment(thigh, shin, fabric(pants), true),
        piece(shoe, i ? 0x311f20 : cream, 0, -0.009, -0.045, 0.174, 0.128, 0.309, 'shoe'),
        piece(shoe, i ? ink : 0xd4b483, 0, -0.066, -0.045, 0.176, 0.038, 0.315, 'sole'),
        garment(arm, elbow, fabric(cloth), false),
        piece(elbow, cream, 0, -0.252, 0, 0.132, 0.041, 0.14),
      ];
      if (!i) parts.push(piece(arm, cream, 0, -0.153, 0, 0.164, 0.048, 0.19));
      return parts;
    });
    piece(elbow, skin, 0, -0.31, 0, 0.087, 0.119, 0.11, true);
    for (let j = 0; j < 4; j++)
      piece(
        elbow,
        skin,
        0,
        -0.367 + 0.008 * Math.abs(1 - j),
        (j - 1.5) * 0.024,
        0.033,
        0.087,
        0.026,
        true,
      ).rotation.z = -s * 0.16;
    piece(elbow, skin, -s * 0.034, -0.328, -0.043, 0.035, 0.082, 0.043, true).rotation.x = 0.43;
    return { s, arm, elbow, thigh, shin, shoe, variants };
  });
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 32),
    new T.MeshBasicMaterial({ color: 0x231929, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -PI / 2;
  shadow.scale.set(0.48, 0.34, 1);
  shadow.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `diffuseColor.a *= 1.0-smoothstep(.06,.49,length(vUv-.5));\n#include <opaque_fragment>`,
    );
  };
  shadow.material.defines = { USE_UV: '' };
  scene.add(shadow);
  let impact = 0,
    lastLift = 0,
    grade = 0;
  let cycle = 0,
    time = 0,
    blend = 0,
    run = 0;
  function suit(on) {
    casual.visible = !on;
    formal.visible = on;
    for (const l of limbs)
      l.variants.forEach((parts, i) => parts.forEach((o) => (o.visible = i === Number(on))));
  }
  suit(false);
  function pose(dt, speed, air, lift, turn, opacity, slope) {
    time += dt;
    if (lastLift > 0 && lift === 0) impact = 0.084;
    lastLift = lift;
    impact = T.MathUtils.damp(impact, 0, 12, dt);
    grade = T.MathUtils.damp(grade, slope, 14, dt);
    slope = grade;
    const damp = T.MathUtils.damp;
    run = damp(run, T.MathUtils.smoothstep(speed, 1.9, 4.6), 9, dt);
    blend = damp(blend, Math.min(speed / 1.2, 1) * (1 - air), 16, dt);
    // Stance travels backwards at ground speed. Shorten contact time during flight.
    const stance = 0.6 - 0.23 * run,
      span = 0.59 + 0.22 * run;
    cycle = (cycle + ((speed * dt * stance) / span) * (1 - air)) % 1;
    const phase = cycle * 2 * PI;
    hips.position.y =
      0.919 -
      impact -
      Math.abs(grade) * 0.12 +
      blend * (0.024 * cos(phase * 2 - stance * 2 * PI) - 0.032 * run) +
      0.003 * sin(time * 3) -
      0.045 * air -
      0.041 * blend;
    hips.rotation.y = -0.085 * blend * cos(phase);
    casual.rotation.x = 0.014 * blend * sin(phase * 2);
    hips.position.x = 0.025 * blend * sin(phase);
    body.rotation.set(
      -0.035 * blend - 0.17 * run - 0.09 * air,
      0.103 * blend * cos(phase),
      turn * 0.091,
    );
    head.rotation.x = -body.rotation.x * 0.67;
    const idle = calm.matches ? 0 : 1 - blend;
    head.rotation.y = turn * 0.23 + 0.074 * idle * sin(time * 1.14);
    head.rotation.z = idle * 0.028 * sin(time * 0.89);
    locks.rotation.x = calm.matches ? 0 : 0.023 * blend * sin(phase * 2) + 0.036 * air;
    const blink = calm.matches
      ? 1
      : T.MathUtils.smoothstep(Math.abs((time % 4.63) - 3.26), 0.012, 0.116);
    eyes.forEach((eye, i) => {
      eye.scale.y = 0.1 + 0.9 * blink;
      eye.position.x = (i ? 1 : -1) * 0.077 + 0.004 * idle * sin(time * 1.14);
    });
    brows.forEach((b, i) => {
      b.rotation.z = (i ? 1 : -1) * (-0.09 + 0.28 * run);
      b.position.y = 0.112 + 0.008 * air;
    });
    mouth.scale.y = 0.011 + 0.014 * run + 0.009 * air;
    for (const l of limbs) {
      const p = (cycle + (l.s > 0 ? 0.5 : 0)) % 1,
        t = Math.max(0, (p - stance) / (1 - stance));
      const swing = sin(PI * t) ** 2;
      const forward =
        (p < stance ? 0.5 - p / stance : -0.5 + t * t * (3 - 2 * t)) * span * blend +
        air * l.s * 0.145;
      const up =
        blend * swing * (0.148 + 0.21 * run) + air * (0.184 + 0.079 * l.s) + forward * slope;
      const down = hips.position.y - 0.085 - up;
      const bend = Math.acos(T.MathUtils.clamp(Math.hypot(forward, down) / 0.862, 0, 1));
      l.thigh.rotation.x = Math.atan2(forward, down) + bend;
      l.shin.rotation.x = -2 * bend;
      l.shoe.rotation.x =
        -l.thigh.rotation.x +
        2 * bend -
        0.38 * swing * blend * (1 - t) -
        air * 0.32 +
        Math.atan(slope);
      l.arm.rotation.set(0, 0, l.s * 0.085);
      l.elbow.rotation.set(0, 0, 0);
      l.arm.rotation.x = -forward * 1.63 - 0.16 * run;
      l.elbow.rotation.x = 0.183 + 0.91 * run + 0.34 * air + 0.08 * blend;
    }
    root.visible = opacity > 0.005;
    for (const m of mats.values()) m.opacity = opacity;
    shadow.position.copy(root.position);
    shadow.position.y += 0.022 - lift + stanceRoot.position.y;
    shadow.rotation.order = 'YXZ';
    shadow.rotation.y = root.rotation.y;
    shadow.rotation.x = -PI / 2 + Math.atan(grade);
    shadow.material.opacity = (0.31 / (1 + lift)) * opacity;
  }
  function read(pull, open, visibility, book) {
    root.visible = true;
    head.rotation.x = -0.38 * pull;
    for (const l of limbs) {
      const reach = l.s > 0 ? pull : pull * (0.72 + 0.28 * open);
      l.arm.rotation.x = T.MathUtils.lerp(l.arm.rotation.x, 0.48, reach);
      l.elbow.rotation.x = T.MathUtils.lerp(l.elbow.rotation.x, 1.55, reach);
      l.arm.rotation.z = l.s * (0.085 - 0.22 * reach + 0.09 * open);
      // Solve elbow on the outward side of the shoulder-to-grip axis.
      const grip = new T.Vector3(l.s > 0 ? 0.214 : -0.214 * open, -0.083, -0.045);
      const delta = body.worldToLocal(book.localToWorld(grip)).sub(l.arm.position);
      const length = T.MathUtils.clamp(delta.length(), 0.045, 0.602),
        axis = delta.normalize();
      const pole = new T.Vector3(0.39 * l.s, -1, 0.24);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      const along = (length * length + 0.294 ** 2 - 0.31 ** 2) / (2 * length);
      const upper = axis
        .clone()
        .multiplyScalar(along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, 0.294 ** 2 - along ** 2)));
      const lower = axis.multiplyScalar(length).sub(upper).normalize(),
        down = new T.Vector3(0, -1, 0);
      const armQ = new T.Quaternion().setFromUnitVectors(down, upper.normalize());
      const foreQ = new T.Quaternion()
        .setFromUnitVectors(down, lower)
        .premultiply(armQ.clone().invert());
      const weight =
        l.s > 0 ? T.MathUtils.smoothstep(pull, 0, 0.48) : T.MathUtils.smoothstep(open, 0, 0.56);
      l.arm.quaternion.slerp(armQ, weight);
      l.elbow.quaternion.slerp(foreQ, weight);
    }
    for (const m of mats.values()) m.opacity = visibility;
    shadow.material.opacity = 0.31 * visibility;
  }
  function lounge(kind) {
    shadow.visible = !kind;
    stanceRoot.rotation.x = 0;
    hips.rotation.x = 0;
    casual.children.forEach((o) => {
      if (o.position.z > 0.15) o.visible = !kind;
    });
    if (!kind) return;
    const lying = kind === 'bed';
    stanceRoot.position.y = 0;
    hips.position.set(0, lying ? 0.82 : 0.63, 0);
    hips.rotation.set(lying ? PI / 2 : 0, 0, 0);
    body.rotation.set(0, 0, 0);
    head.rotation.set(lying ? -0.1 : 0, 0, 0);
    if(lying)eyes.forEach(eye=>eye.scale.y=.09);
    for (const l of limbs) {
      l.thigh.rotation.x = lying ? 0 : PI / 2;
      l.shin.rotation.x = lying ? 0 : -PI / 2;
      l.shoe.rotation.x = 0;
      l.arm.rotation.set(lying ? 0.1 : 0.24, 0, l.s * 0.12);
      l.elbow.rotation.set(lying ? 0.15 : 1.15, 0, 0);
    }
  }
  return { root, suit, pose, read, stanceRoot, lounge };
}
