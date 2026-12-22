import * as T from 'three';
const { sin, cos, PI } = Math,
  TAU = 2 * PI,
  V = T.Vector3;
const smooth = T.MathUtils.smoothstep;
// Local -Z is forward. Touchdown offsets are hind L, fore L, hind R, fore R.
export function gaitRig() {
  const feet = Array.from({ length: 4 }, (_, i) => ({
    front: i % 2 === 1,
    side: i < 2 ? -1 : 1,
    world: new V(),
    local: new V(),
    planted: false,
  }));
  let cycle = 0,
    speed = 0,
    rotation = 0,
    velocity = new V(),
    last = null;
  return (matrix, delta, dt, solid, curl, reduce) => {
    const center = new V().setFromMatrixPosition(matrix),
      theta = Math.atan2(matrix.elements[8], matrix.elements[10]);
    const reset = !last || last.distanceTo(center) > 2 || dt > 0.19;
    const yaw = reset ? 0 : Math.atan2(sin(theta - rotation), cos(theta - rotation));
    const replant = reset || Math.abs(yaw) > 0.8 || delta.length() > 0.45;
    rotation = theta;
    last = center;
    const distance = delta.length(),
      step = Math.max(0.001, dt),
      rate = distance / step;
    speed = T.MathUtils.damp(speed, rate, 13, dt);
    velocity.lerp(delta.clone().divideScalar(step), 1 - Math.exp(-dt * 17));
    const trot = smooth(speed, 0.72, 1.65),
      gallop = smooth(speed, 2.75, 4.2),
      weight = smooth(speed, 0.025, 0.62) * (1 - curl);
    if (replant) velocity.copy(delta).divideScalar(step);
    const stride = 0.45 + 0.22 * trot + 0.36 * gallop + 0.035 * Math.min(speed, 5),
      duty = 0.66 - 0.19 * trot - 0.15 * gallop;
    cycle = (cycle + (distance + 0.15 * Math.abs(yaw)) / stride) % 1;
    const inverse = matrix.clone().invert(),
      scale = new V().setFromMatrixScale(matrix).x;
    for (const [i, f] of feet.entries()) {
      const offset =
        [0, 0.22 + 0.28 * trot, 0.5, 0.72 + 0.28 * trot][i] * (1 - gallop) +
        [0, 0.47, 0.12, 0.59][i] * gallop;
      const phase = (cycle - offset + 2) % 1;
      const base = new V(
        f.side * (f.front ? 0.087 : 0.098),
        0.035,
        (f.front ? -0.19 : 0.22) - 0.052 * curl,
      ).applyMatrix4(matrix);
      const reach = velocity
        .clone()
        .clampLength(0, Math.max(speed, 0.1))
        .multiplyScalar(Math.min(0.24, (stride * duty * 0.5) / Math.max(speed, 0.1)));
      reach.clampLength(0, 0.196 * scale);
      // Interpolate around the moving foot socket, never towards a far future world point.
      if (replant || curl > 0.15) {
        f.world.copy(base);
        f.planted = false;
      } else if (speed < 0.045 && Math.abs(yaw) < 0.001) {
        f.world.lerp(base, 1 - Math.exp(-dt * 10));
        f.planted = false;
      } else if (phase < duty) {
        if (!f.planted || f.world.distanceTo(base) > 0.25 * scale) {
          f.world.copy(base).addScaledVector(reach, 1 - (2 * phase) / duty);
          f.world.y = (solid.ground(f.world.x, f.world.z, center.y) ?? center.y) + 0.035 * scale;
          f.planted = true;
        }
      } else {
        f.planted = false;
        const u = (phase - duty) / (1 - duty);
        f.world.copy(base).addScaledVector(reach, 2 * smooth(u, 0, 1) - 1);
        f.world.y = (solid.ground(f.world.x, f.world.z, center.y) ?? center.y) + 0.035 * scale;
        f.world.y += sin(PI * u) ** 2 * (0.064 + 0.046 * trot + 0.047 * gallop) * weight;
      }
      f.local.copy(f.world).applyMatrix4(inverse);
    }
    return {
      feet,
      phase: cycle * TAU,
      weight: reduce ? 0 : weight,
      trot,
      gallop,
      turn: T.MathUtils.clamp(yaw / step, -4, 4),
      speed,
    };
  };
}
// A continuous ring surface for the trunk, tapered tail and each articulated leg.
export function coat(scene) {
  const sides = 12,
    counts = [17, 20, 10, 10, 10, 10],
    vertices = counts.reduce((a, b) => a + b) * sides;
  const geo = new T.BufferGeometry(),
    xyz = new T.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(T.DynamicDrawUsage),
    colors = new T.BufferAttribute(new Float32Array(vertices * 3), 3),
    idx = [];
  let base = 0;
  counts.forEach((n, section) => {
    for (let j = 0; j < n; j++)
      for (let k = 0; k < sides; k++) {
        const a = base + j * sides + k,
          b = base + j * sides + ((k + 1) % sides);
        if (j) idx.push(a - sides, b - sides, a, a, b - sides, b);
        const underside = sin((TAU * k) / sides),
          t = j / (n - 1);
        const color =
          section === 0
            ? underside < -0.48
              ? 0xffe5ba
              : (j === 4 || j === 7 || j === 12) && underside > 0.1
                ? 0x9e4921
                : 0xd97a33
            : section === 1
              ? t > 0.84
                ? 0xffebc7
                : j % 5 < 2
                  ? 0x9f4720
                  : 0xd77b34
              : t > 0.72
                ? 0xffedd2
                : t > 0.49 && t < 0.6
                  ? 0xb35723
                  : 0xd97a33;
        colors.setXYZ(a, ...new T.Color(color).toArray());
      }
    base += n * sides;
  });
  geo.setIndex(idx);
  geo.setAttribute('position', xyz);
  geo.setAttribute('color', colors);
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  mesh.name = 'feline-coat';
  mesh.matrixAutoUpdate = false;
  mesh.frustumCulled = false;
  scene.add(mesh);
  let cursor = 0;
  const tangent = new V(),
    side = new V(),
    normal = new V(),
    xAxis = new V(1, 0, 0);
  function tube(points, widths, depths = widths) {
    for (let j = 0; j < points.length; j++) {
      const p = points[j];
      tangent
        .subVectors(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)])
        .normalize();
      side.copy(xAxis).addScaledVector(tangent, -tangent.x).normalize();
      normal.crossVectors(tangent, side);
      for (let k = 0; k < sides; k++) {
        const u = (TAU * k) / sides,
          a = widths[j] * cos(u),
          b = depths[j] * sin(u);
        xyz.setXYZ(
          cursor++,
          p.x + side.x * a + normal.x * b,
          p.y + side.y * a + normal.y * b,
          p.z + side.z * a + normal.z * b,
        );
      }
    }
  }
  const tail = Array.from({ length: 20 }, () => new V());
  let bend = 0;
  function update(matrix, g, y, curl, clock, reduce) {
    mesh.visible = true;
    mesh.matrix.copy(matrix);
    mesh.matrixWorldNeedsUpdate = true;
    cursor = 0;
    const { phase, weight, gallop, feet, turn } = g;
    const flex = sin(phase) * weight * gallop,
      roll = sin(phase) * weight * 0.018;
    const chest = new V(roll, y + 0.013 + 0.029 * flex, -0.188 - 0.054 * flex),
      pelvis = new V(-roll, y + 0.024 - 0.03 * flex, 0.217 + 0.054 * flex);
    const sit = g.sit || 0;
    pelvis.y -= sit * 0.208;
    pelvis.z -= sit * 0.093;
    chest.y += sit * 0.027;
    const spine = [],
      w = [],
      h = [];
    for (let j = 0; j < 17; j++) {
      const t = j / 16,
        p = new V().lerpVectors(chest, pelvis, (t - 0.18) / 0.64);
      p.y += sin(t * PI) * (0.011 - 0.046 * flex);
      p.x += turn * 0.012 * sin(t * PI);
      const cap = Math.sqrt(Math.max(0.0001, 1 - Math.pow(2 * t - 1, 6))),
        waist = 1 - 0.18 * Math.exp(-((t - 0.59) ** 2) / 0.026);
      spine.push(p);
      w.push(0.146 * cap * waist);
      h.push(0.165 * cap * waist);
    }
    tube(spine, w, h);
    bend = T.MathUtils.lerp(bend, turn, 0.12);
    const radii = [];
    tail[0].copy(pelvis).add(new V(0, 0.057, 0.039));
    const tucked = Math.min(1, curl + sit * 0.87);
    for (let j = 0; j < 20; j++) {
      const t = j / 19,
        arc = (1 - tucked) * (0.29 + 1.44 * sin(t * 2.27) - 0.99 * weight),
        swirl = reduce ? 0 : 0.33 * sin(clock * 2.6 - t * 3.9);
      const a = (0.17 + swirl + bend * 0.23) * t + tucked * 3.55 * t;
      if (j)
        tail[j]
          .copy(tail[j - 1])
          .addScaledVector(
            new V(sin(a) * cos(arc), sin(arc) - 0.28 * tucked, cos(a) * cos(arc)),
            0.035,
          );
      radii.push((0.049 - 0.019 * t) * (j === 19 ? 0.18 : 1));
    }
    tube(tail, radii);
    for (const f of feet) {
      const top = (f.front ? chest : pelvis).clone();
      top.x += f.side * 0.074;
      top.z += T.MathUtils.clamp((f.local.z - top.z) * 0.23, -0.045, 0.045);
      top.y += 0.026;
      top.y += 0.012 * weight * f.side * sin(phase) * (f.front ? 1 : -1);
      const paw = f.local,
        ankle = paw
          .clone()
          .add(new V(0, (f.front ? 0.043 : 0.079) * (1 - 0.7 * curl), f.front ? 0.018 : 0.065));
      // Let the shoulder/hip slide within the coat before releasing an unreachable foot.
      const limit = f.front ? 0.359 : 0.395;
      const axis = new V().subVectors(ankle, top);
      if (axis.length() > limit) {
        top.addScaledVector(axis, Math.min(0.078, axis.length() - limit) / axis.length());
        axis.subVectors(ankle, top);
        if (axis.length() > limit + 1e-7) {
          const correction = axis.clone().setLength(limit).sub(axis);
          ankle.add(correction);
          paw.add(correction);
          axis.subVectors(ankle, top);
          f.world.copy(paw).applyMatrix4(matrix);
          f.planted = false;
        }
      }
      const len = axis.length(),
        pole = new V(0, axis.z, -axis.y).normalize();
      const knee = top
        .clone()
        .lerp(ankle, 0.49)
        .addScaledVector(
          pole,
          (f.front ? 1 : -1) *
            Math.sqrt(Math.max(0.0001, (f.front ? 0.18 : 0.198) ** 2 - len * len * 0.25)),
        );
      knee.y = Math.max(0.086, knee.y);
      knee.x += f.side * 0.032 * curl;
      const curve = new T.CatmullRomCurve3([top, knee, ankle, paw]);
      tube(
        curve.getPoints(9),
        [0.026, 0.072, 0.078, 0.064, 0.049, 0.039, 0.032, 0.031, 0.035, 0.025],
      );
    }
    xyz.needsUpdate = true;
    geo.computeVertexNormals();
    return chest;
  }
  return { mesh, update };
}
