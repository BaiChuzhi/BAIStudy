/* global window */
import * as T from 'three';
const inks = {
  tree: '#88611b',
  library: '#21516f',
  garden: '#40623d',
  court: '#594683',
  home: '#913e27',
  arena: '#8c2e43',
  lab: '#236063',
};
export function crest(ctx, id) {
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = inks[id];
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (...v) => {
    ctx.beginPath();
    for (let i = 0; i < v.length; i += 2) ctx.lineTo(v[i], v[i + 1]);
    ctx.stroke();
  };
  const oval = (x, y, w, h, a = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    ctx.stroke();
  };
  if (id === 'home') {
    line(-45, 0, 0, -39, 45, 0);
    line(-32, -7, -32, 33, 32, 33, 32, -7);
    line(-9, 33, -9, 5, 9, 5, 9, 33);
    line(20, -21, 20, -35, 29, -35, 29, -13);
  }
  if (id === 'garden') {
    oval(0, -14, 11, 32);
    for (const s of [-1, 1]) oval(21 * s, 7, 11, 31, 0.68 * s);
    line(-31, 35, 31, 35);
  }
  if (id === 'court') {
    for (const y of [-1, 16, 33]) line(-37, y, -19, y - 6, 0, y, 19, y - 6, 37, y);
    oval(0, -29, 12, 12);
  }
  if (id === 'arena') {
    line(-29, -33, 29, -33, 23, 2, 0, 21, -23, 2, -29, -33);
    line(0, 21, 0, 36, -19, 36, 19, 36);
    for (const s of [-1, 1]) line(s * 29, -25, s * 45, -25, s * 40, -6, s * 23, 2);
  }
  if (id === 'tree') {
    line(0, 38, 0, -42);
    for (const s of [-1, 1]) {
      line(0, 27, 36 * s, -5);
      line(0, 1, 25 * s, -24);
      line(0, 25, s * 17, 39);
    }
  }
  if (id === 'library') {
    oval(0, 0, 44, 16, 0.68);
    oval(0, 0, 44, 16, -0.68);
    oval(0, 0, 6, 6);
    oval(0, 0, 45, 45);
  }
  if (id === 'lab') {
    oval(0, 0, 14, 14);
    oval(0, 0, 31, 31);
    ctx.lineWidth = 10;
    for (let j = 0; j < 10; j++) {
      ctx.rotate(Math.PI / 5);
      line(0, 30, 0, 40);
    }
  }
  ctx.restore();
  return inks[id];
}
export function paper(leaf) {
  const g = new T.PlaneGeometry(0.232, 0.314, 18, 4);
  g.translate(0.118, 0, 0.005);
  const page = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ side: T.DoubleSide, color: 0xffedd1, roughness: 0.92 }),
  );
  leaf.add(page);
  const pos = g.attributes.position,
    rest = pos.array.slice();
  return (f) => {
    const arc = Math.sin(Math.PI * f);
    for (let i = 0; i < pos.count; i++) {
      const x = rest[3 * i],
        u = x / 0.234,
        y = rest[3 * i + 1];
      pos.setXYZ(
        i,
        x * (1 - 0.13 * arc),
        y,
        0.005 + arc * (0.042 * Math.sin(u * Math.PI) + 0.012 * u * y),
      );
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  };
}
export function dust(book) {
  const m = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffdf81, transparent: true, depthWrite: false }),
    22,
  );
  book.add(m);
  m.frustumCulled = false;
  const o = new T.Object3D();
  return (t) => {
    m.visible = t > 0.74 && t < 2.13;
    if (!m.visible) return;
    for (let i = 0; i < m.count; i++) {
      const k = T.MathUtils.clamp((t - 0.74 - (i % 6) * 0.065) / 1.04, 0, 1);
      o.position.set(
        (i % 2 ? 1 : -1) * (0.08 + 0.21 * k),
        0.18 * Math.sin(i * 7) + k * 0.09,
        0.02 + 0.1 * k,
      );
      o.scale.setScalar(0.005 * Math.sin(Math.PI * k) ** 2);
      o.scale.y *= 1.7;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
}
export function sound(signal) {
  let ctx,
    queue = [];
  const silence = () => {
    for (const o of queue) o.stop();
    queue = [];
  };
  signal.addEventListener(
    'abort',
    () => {
      silence();
      ctx?.close();
    },
    { once: true },
  );
  return {
    silence,
    play() {
      if (window.Store?.data?.settings?.sound === false || !window.AudioContext) return;
      try {
        ctx ??= new window.AudioContext();
        ctx.resume().catch(() => {});
        silence();
        const start = ctx.currentTime;
        for (const [lag, hz, dur, level] of [
          [0.05, 340, 0.34, 0.105],
          [0.68, 740, 0.32, 0.084],
          [1, 2050, 0.29, 0.038],
          [1.12, 2800, 0.25, 0.033],
          [1.25, 3400, 0.3, 0.026],
          [1.84, 659, 0.62, 0.024],
          [1.95, 988, 0.61, 0.012],
        ]) {
          const when = start + lag,
            env = ctx.createGain();
          let src;
          if (lag < 1.8) {
            const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
            const v = b.getChannelData(0);
            for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
            src = ctx.createBufferSource();
            src.buffer = b;
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(hz, when);
            filter.frequency.exponentialRampToValueAtTime(hz * 0.51, when + dur);
            src.connect(filter).connect(env);
          } else {
            src = ctx.createOscillator();
            src.frequency.value = hz;
            src.connect(env);
          }
          env.gain.setValueAtTime(0, when);
          env.gain.linearRampToValueAtTime(level, when + dur * 0.19);
          env.gain.exponentialRampToValueAtTime(0.00001, when + dur);
          env.connect(ctx.destination);
          src.start(when);
          src.stop(when + dur);
          queue.push(src);
        }
      } catch {
        silence();
      }
    },
  };
}
