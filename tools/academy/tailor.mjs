import * as T from 'three';
const { sin, cos, PI } = Math;
// Rings are in the upper bone's bind space. The shared seam blends both bones.
export function garment(upper, lower, material, leg) {
  const length = -lower.position.y,
    positions = [],
    indices = [],
    weights = [],
    joints = [],
    uv = [];
  const rings = leg
    ? [
        [0.05, 0.078],
        [0.012, 0.106],
        [-0.17, 0.102],
        [-0.32, 0.093],
        [-0.38, 0.09],
        [-0.409, 0.094],
        [-0.431, 0.094],
        [-0.455, 0.09],
        [-0.49, 0.085],
        [-0.6, 0.089],
        [-0.76, 0.078],
        [-0.8, 0.082],
        [-0.831, 0.074],
        [-0.845, 0.072],
      ]
    : [
        [0.068, 0.018],
        [0.052, 0.054],
        [0.016, 0.078],
        [-0.05, 0.085],
        [-0.18, 0.078],
        [-0.23, 0.076],
        [-0.26, 0.079],
        [-0.294, 0.078],
        [-0.327, 0.075],
        [-0.36, 0.069],
        [-0.46, 0.071],
        [-0.51, 0.074],
        [-0.54, 0.067],
      ];
  const n = 16;
  rings.forEach(([y, r], j) => {
    const w = T.MathUtils.smoothstep(-y, length - 0.085, length + 0.085);
    for (let i = 0; i <= n; i++) {
      const a = (2 * PI * i) / n,
        rad = r * (1 + 0.023 * sin(5 * a + y * 18));
      positions.push(rad * cos(a), y, rad * sin(a) * 1.08);
      uv.push(i / n, -y);
      joints.push(0, 1, 0, 0);
      weights.push(1 - w, w, 0, 0);
      if (j && i) {
        const b = j * (n + 1) + i;
        indices.push(b - n - 2, b - n - 1, b, b - n - 2, b, b - 1);
      }
    }
  });
  for (let i = 1; i < n - 1; i++) {
    const k = (rings.length - 1) * (n + 1);
    indices.push(0, i + 1, i, k, k + i, k + i + 1);
  }
  const g = new T.BufferGeometry();
  for (const [key, data, size] of [
    ['position', positions, 3],
    ['uv', uv, 2],
    ['skinWeight', weights, 4],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(data, size));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  g.setIndex(indices);
  g.computeVertexNormals();
  const o = new T.SkinnedMesh(g, material);
  upper.add(o);
  upper.updateWorldMatrix(true, true);
  o.bind(new T.Skeleton([upper, lower]), o.matrixWorld.clone());
  o.frustumCulled = false;
  o.receiveShadow = true;
  return o;
}
export function weave(mat, formal) {
  const m = mat.clone();
  m.customProgramCacheKey = () => (formal ? 'pinstripe' : 'knit');
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 clothPos;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nclothPos=position;',
      );
    s.fragmentShader =
      'varying vec3 clothPos;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec2 thread=vec2(clothPos.x+clothPos.z*.55,clothPos.y)*${formal ? '16.' : '26.'};
 float clarity=1.-smoothstep(.23,.65,max(fwidth(thread.x),fwidth(thread.y)));
 diffuseColor.rgb*=1.+clarity*${formal ? '(.34*smoothstep(.85,1.,cos(thread.x*6.283)))' : '(.11*sin(thread.y*6.283)*cos(thread.x*6.283+abs(sin(thread.y*3.1416))))'};`,
      );
  };
  return m;
}
// Tapered curved locks, batched as a single vertex-coloured mesh.
export function haircut(parent, material) {
  const vertices = [],
    colors = [],
    index = [];
  function lock(a, b, c, w, tint) {
    const curve = new T.QuadraticBezierCurve3(...[a, b, c].map((p) => new T.Vector3(...p))),
      base = vertices.length / 3;
    for (let j = 0; j <= 9; j++) {
      const u = j / 9,
        p = curve.getPoint(u),
        axis = curve.getTangent(u),
        normal = p
          .clone()
          .sub(new T.Vector3(0, 0.09, 0))
          .normalize(),
        side = axis.clone().cross(normal).normalize();
      normal.crossVectors(side, axis);
      const r = w * (0.045 + Math.pow(sin((0.21 + 0.79 * u) * PI), 0.78));
      for (let k = 0; k < 8; k++) {
        const v = (k * PI) / 4,
          q = p
            .clone()
            .addScaledVector(side, r * cos(v))
            .addScaledVector(normal, r * 0.59 * sin(v));
        vertices.push(...q.toArray());
        colors.push(
          ...new T.Color(tint).multiplyScalar(0.74 + 0.35 * sin(v) + 0.22 * sin(u * PI)).toArray(),
        );
        if (j) {
          const l = base + j * 8 + k,
            h = base + j * 8 + ((k + 1) % 8);
          index.push(l - 8, l, h, h, h - 8, l - 8);
        }
      }
    }
  }
  for (let i = -8; i <= 8; i++) {
    const a = i * 0.205;
    lock(
      [0.063 * sin(a), 0.297, 0.072 * cos(a) + 0.02],
      [0.261 * sin(a + 0.34), 0.212, 0.259 * cos(a + 0.34) + 0.052],
      [0.185 * sin(a + 0.13), -0.024 + 0.027 * cos(i * 2), 0.156 * cos(a + 0.13) + 0.046],
      0.053,
      [0x422931, 0x513030, 0x49292c][(i + 9) % 3],
    );
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.042;
    lock(
      [-0.067 + x * 0.54, 0.28, -0.034],
      [x - 0.065, 0.321, -0.197 + Math.abs(x) * 0.27],
      [x, 0.138 + 0.044 * cos(i * 1.39) + 0.028 * (i < 0), -0.193 + 2 * x * x],
      0.059,
      i % 3 ? 0x54302e : 0x713d30,
    );
  }
  lock([-0.12, 0.27, 0], [0.009, 0.405, -0.055], [0.124, 0.298, -0.072], 0.038, 0x63382e);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  material.vertexColors = true;
  material.side = T.DoubleSide;
  const hair = new T.Mesh(g, material);
  parent.add(hair);
  return hair;
}
