/* global window */
import * as T from 'three';

// A single clock drives the cloud bank, foliage and falling leaves.
export function breeze(scene, sky, signal) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clock = { value: 0 };
  sky.material.uniforms.windTime = clock;
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, -0.5, 0, -0.24, -0.06, 0, 0, 0, 0.12, 0.24, -0.06, 0, 0, 0.56, 0],
      3,
    ),
  );
  g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
  g.computeVertexNormals();
  const leaves = new T.InstancedMesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }), 216);
  const temp = new T.Object3D();
  leaves.name = 'academy-gold-leaves';
  leaves.frustumCulled = false;
  leaves.instanceMatrix.setUsage(T.DynamicDrawUsage);
  leaves.visible = false;
  scene.add(leaves);
  const seeds = Array.from({ length: leaves.count }, (_, i) => {
    leaves.setColorAt(i, new T.Color([0xffbb32, 0xffdf78, 0xdb7621, 0xffed9f][i % 4]));
    const a = i * 2.399963,
      r = 5 + 13 * (((i * 71) % 217) / 217);
    return [Math.sin(a) * r, Math.cos(a) * r, a, 0.055 + (i % 9) * 0.004];
  });
  function plant(model, lite) {
    leaves.count = lite ? 48 : seeds.length;
    for (const name of ['crown', 'meadow', 'flowers']) {
      const mesh = model.getObjectByName(name);
      if (!mesh) continue;
      const mat = (mesh.material = mesh.material.clone());
      const crown = name === 'crown';
      mat.customProgramCacheKey = () => (crown ? 'academy-canopy' : 'academy-stems');
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.windTime = clock;
        shader.vertexShader =
          'uniform float windTime;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
          float gust=sin(dot(position.xz,vec2(.52,.31))-windTime*1.65)+.32*sin(position.z*1.6-windTime*3.1);
          float flex=${crown ? '(.08+.24*smoothstep(10.,38.,position.y))' : '.105*smoothstep(.02,.86,position.y)'};
          transformed.xz+=vec2(1.,.38)*gust*flex*min(windTime,1.);`,
          );
      };
    }
  }
  let last = 0;
  function step(dt, camera, active) {
    const t = clock.value;
    if (motion.matches) {
      leaves.visible = false;
      clock.value = 0;
      last = 0;
      return t !== 0;
    }
    clock.value += dt;
    if (!active && clock.value - last < 1 / 24) return false;
    last = clock.value;
    leaves.visible = camera.position.length() < 100;
    if (leaves.visible) {
      for (let i = 0; i < leaves.count; i++) {
        const [x, z, a, rate] = seeds[i],
          u = (last * rate + ((i * 83) % 217) / 217) % 1;
        const phase = a + last * 1.8;
        temp.position.set(
          x + 2.8 * u + Math.sin(phase) * 0.48,
          0.24 + 14 * (1 - u),
          z + Math.cos(phase * 0.73) * 0.67,
        );
        temp.rotation.set(0.5 + Math.cos(phase), phase * 0.83, a + 0.62 * Math.sin(phase));
        temp.scale.setScalar((0.105 + 0.018 * (i % 5)) * Math.min(1, u * 12, (1 - u) * 12));
        temp.updateMatrix();
        leaves.setMatrixAt(i, temp.matrix);
      }
      leaves.instanceMatrix.needsUpdate = true;
    }
    return true;
  }
  signal.addEventListener(
    'abort',
    () => {
      leaves.visible = false;
    },
    { once: true },
  );
  return { plant, step };
}
