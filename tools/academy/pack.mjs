import process from 'node:process';
import { Buffer } from 'node:buffer';
import { URL } from 'node:url';
import console from 'node:console';
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { fileURLToPath } from 'node:url';
process.chdir(process.argv[3] || fileURLToPath(new URL('.', import.meta.url)));
await S.ready;
const source = JSON.parse(fs.readFileSync('scene.json'));
const dir = process.argv[2];
let report = {
  sourceTriangles: source.sourceTriangles,
  anchors: Object.keys(source.anchors).length,
};
for (const lod of [
  'academy',
  'lite',
  ...['library', 'garden', 'home', 'arena', 'court', 'lab'].map((k) => k + '-near'),
]) {
  const g = {
    asset: { version: '2.0', generator: 'BAIStudy 1.0.1' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [
      { doubleSided: true, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.78 } },
    ],
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  let bytes = 0,
    total = 0;
  const chunks = [];
  function node(o) {
    g.scenes[0].nodes.push(g.nodes.length);
    g.nodes.push(o);
  }
  function add(a, extra) {
    let bi = g.bufferViews.length;
    g.bufferViews.push({ buffer: 0, byteOffset: bytes, byteLength: a.byteLength, target: 34962 });
    bytes += a.byteLength;
    chunks.push(Buffer.from(a.buffer));
    return (
      g.accessors.push({
        bufferView: bi,
        count: a.length / (a instanceof Float32Array ? 3 : 4),
        ...extra,
      }) - 1
    );
  }
  for (const key of lod.endsWith('-near') ? [lod.split('-')[0]] : source.groups) {
    let raw = new Float32Array(Uint8Array.from(fs.readFileSync(key + '.raw')).buffer),
      n = raw.length / 12;
    let pos = new Float32Array(n * 9);
    for (let i = 0; i < n; i++) pos.set(raw.subarray(i * 12, i * 12 + 9), i * 9);
    let indices = Uint32Array.from({ length: n * 3 }, (_, i) => i);
    let budget =
      {
        tree: 13600,
        turf: 6800,
        trunk: 14500,
        crown: 15000,
        library: 23000,
        lab: 12000,
        home: 11000,
        court: 13500,
        arena: 13000,
        garden: 16000,
      }[key] || 7700;
    let target = lod === 'lite' ? Math.round(budget * 0.4) : budget;
    if (['paving', 'edging', 'benches', 'flowers', 'meadow'].includes(key)) {
      if (lod === 'lite' && ['flowers', 'meadow'].includes(key)) continue;
      if (key === 'meadow') indices = indices.filter((i) => Math.floor(i / 21) % 2 === 0);
      if (key === 'paving') {
        // Every slab has two bottom triangles, two top triangles and eight sides.
        // Top faces plus exposed edges at the inner and outer radii and along paths.
        if (n % 12) throw Error('Paving topology changed');
        indices = indices.filter((i) => {
          if (i % 36 < 12) return i % 36 >= 6;
          if (lod === 'lite') return false;
          const offset = Math.floor(i / 6) * 18;
          const x = (pos[offset] + pos[offset + 3]) * 0.5,
            z = (pos[offset + 2] + pos[offset + 5]) * 0.5;
          const r = Math.hypot(x, z),
            lateral =
              r *
              Math.abs(
                Math.sin(
                  Math.atan2(x, z) - (Math.round((Math.atan2(x, z) * 3) / Math.PI) * Math.PI) / 3,
                ),
              );
          return r < 6.26 || (r > 10.99 && r < 11.06) || (r > 11 && lateral > 2.3);
        });
      }
    } else if(key.startsWith('road_')){
      // Landing slabs and lookout assemblies are small. Never collapse their supports.
    } else if (key === 'crown') {
      if (lod === 'lite') {
        indices = indices.filter((i) => Math.floor(i / 6) % 2 === 0);
      }
    } else if (!lod.endsWith('-near') && n > target) {
      let remap = S.generatePositionRemap(pos, 3);
      const protectedSurface = key === 'turf' || key === 'trunk';
      indices = S.simplify(
        remap,
        pos,
        3,
        target * 3,
        protectedSurface ? 0.015 : 0.055,
        protectedSurface ? ['Permissive'] : ['Prune', 'Permissive'],
      )[0];
      if (!protectedSurface && indices.length > target * 3.6) {
        let alt = S.simplifySloppy(remap, pos, 3, null, target * 3, 0.04)[0];
        if (alt.length > target) indices = alt;
      }
    }
    const verts = new Float32Array(indices.length * 3),
      colors = new Uint8Array(indices.length * 4);
    let min = [Infinity, Infinity, Infinity],
      max = min.map((x) => -x);
    for (let i = 0; i < indices.length; i++) {
      let j = indices[i],
        off = Math.floor(j / 3) * 12 + 9;
      for (let k = 0; k < 3; k++) {
        let x = pos[j * 3 + k];
        verts[i * 3 + k] = x;
        min[k] = Math.min(min[k], x);
        max[k] = Math.max(max[k], x);
        colors[4 * i + k] = Math.round(255 * Math.min(1, raw[off + k]));
      }
      colors[4 * i + 3] = 255;
    }
    node({ name: key, mesh: g.meshes.length });
    g.meshes.push({
      name: key,
      primitives: [
        {
          attributes: {
            POSITION: add(verts, { componentType: 5126, type: 'VEC3', min, max }),
            COLOR_0: add(colors, { componentType: 5121, type: 'VEC4', normalized: true }),
          },
          material: 0,
        },
      ],
    });
    total += indices.length / 3;
    console.log(key, n, indices.length / 3);
  }
  for (let [name, translation] of Object.entries(source.anchors)) node({ name, translation });
  g.buffers.push({ byteLength: bytes });
  let json = Buffer.from(JSON.stringify(g));
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
  let head = Buffer.from(
    new Uint32Array([0x46546c67, 2, 28 + json.length + bytes, json.length, 0x4e4f534a]).buffer,
  );
  let full = Buffer.concat([
    head,
    json,
    Buffer.from(new Uint32Array([bytes, 0x004e4942]).buffer),
    ...chunks,
  ]);
  fs.writeFileSync(dir + '/' + lod + '.glb', full);
  report[lod] = { bytes: full.length, triangles: total };
}
console.log(report);
fs.writeFileSync(dir + '/budget.json', JSON.stringify(report, null, 2));
