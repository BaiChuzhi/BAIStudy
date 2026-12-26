/* global window, document */
import * as T from 'three';
import portals from './portals.json';
import { handbook } from './handbook.mjs';
import { crest, paper, dust } from './folio.mjs';
import paths from './paths.json';
import { spots, nearby, visible } from './spots.mjs';
const V = T.Vector3,
  ease = T.MathUtils.smootherstep,
  PI = Math.PI;
const names = {
  lesson: ['演示课', 'Lessons'],
  import: ['导入讲义', 'Import'],
  dictation: ['听写', 'Dictation'],
  contrast: ['辨析', 'Contrast'],
  media: ['听学', 'Media'],
  live: ['课堂', 'Classroom'],
  scenario: ['情境学习', 'Scenarios'],
  blended: ['混合学习', 'Blended'],
  flipped: ['翻转课堂', 'Flipped'],
  credential: ['证书', 'Certificates'],
  play: ['词语花园', 'Word Garden'],
  challenge: ['挑战', 'Challenge'],
  bootcamp: ['训练营', 'Bootcamp'],
  signal: ['信号迷宫', 'Signal Maze'],
  battle: ['一行之差', 'Code Clash'],
  pbl: ['项目式学习', 'Projects'],
  competency: ['技能评估', 'Skills'],
};
function volume(root) {
  const book = new T.Group();
  root.add(book);
  book.visible = false;
  const cover = new T.Group();
  book.add(cover);
  function slab(p, x, y, z, w, h, d, color) {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color, roughness: 0.58 }),
    );
    m.position.set(x, y, z);
    p.add(m);
    return m;
  }
  const leaves = [],
    pages = [];
  for (const s of [-1, 1]) {
    const parent = s < 0 ? cover : book;
    slab(parent, s * 0.124, 0, -0.022, 0.251, 0.339, 0.012, 0x11473c);
    slab(parent, s * 0.122, 0, -0.01, 0.237, 0.321, 0.02, 0xdab882);
    for (const y of [-0.147, 0.147])
      slab(parent, s * 0.224, y, -0.023, 0.044, 0.045, 0.015, 0xce9e4e);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 704;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const page = new T.Mesh(
      new T.PlaneGeometry(0.234, 0.316),
      new T.MeshBasicMaterial({ map, toneMapped: false }),
    );
    parent.add(page);
    page.position.set(0.122 * s, 0, 0.001);
    pages.push(map);
  }
  slab(book, 0, 0, -0.015, 0.017, 0.34, 0.022, 0xb68039);
  slab(book, 0.159, -0.155, -0.004, 0.017, 0.085, 0.002, 0xa32f37);
  for (let i = 0; i < 3; i++) {
    const leaf = new T.Group();
    book.add(leaf);
    leaf.bend = paper(leaf);
    leaves.push(leaf);
  }
  const shimmer = dust(book);
  function paint(title, area, id) {
    pages.forEach(({ image: c }, i) => {
      const ctx = c.getContext('2d'),
        g = ctx.createLinearGradient(0, 0, 512, 0);
      g.addColorStop(i ? 0 : 1, '#d9c49d');
      g.addColorStop(0.5, '#fff6de');
      g.addColorStop(i ? 1 : 0, '#f4e7c8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 704);
      ctx.strokeStyle = '#b18a4b';
      ctx.lineWidth = 3;
      ctx.strokeRect(26, 26, 460, 652);
      ctx.strokeRect(34, 34, 444, 636);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#76522c';
      ctx.font = 'bold 21px Georgia';
      ctx.fillText('B A I   /   A C A D E M Y', 256, 102);
      ctx.save();
      ctx.translate(256, i ? 238 : 319);
      for (const r of [67, 76]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, PI * 2);
        ctx.stroke();
      }
      const ink = i ? '#174d43' : crest(ctx, id);
      if (i)
        for (let j = 0; j < 8; j++) {
          ctx.rotate(PI / 4);
          ctx.beginPath();
          ctx.moveTo(-9, 0);
          ctx.lineTo(0, 59);
          ctx.lineTo(9, 0);
          ctx.stroke();
        }
      ctx.restore();
      ctx.fillStyle = ink;
      ctx.font = 'bold 54px serif';
      ctx.fillText(i ? title : area, 256, i ? 416 : 500, 398);
      ctx.fillStyle = '#ac7833';
      ctx.font = '22px Georgia';
      ctx.fillText(i ? '◆   II   ◆' : '◆   I   ◆', 256, 621);
      pages[i].needsUpdate = true;
    });
  }
  function animate(t) {
    const pull = ease(t, 0.05, 0.76),
      open = ease(t, 0.66, 1.43);
    book.visible = t > 0.04;
    book.scale.setScalar(0.02 + 0.98 * ease(t, 0.04, 0.38));
    book.position.set(0.29 * (1 - pull), 0.86 + 0.385 * pull, -0.08 - 0.386 * pull);
    book.rotation.set(-1.01 * pull, -0.68 * (1 - pull), 0.26 * (1 - pull));
    cover.rotation.y = PI * (1 - open) + 0.055 * open;
    shimmer(t);
    leaves.forEach((leaf, i) => {
      const f = ease(t, 1 + i * 0.105, 1.54 + i * 0.105);
      leaf.visible = f > 0 && f < 1;
      if (leaf.visible) leaf.bend(f);
      leaf.rotation.y = -PI * f;
    });
  }
  return { book, paint, animate };
}
export function interaction({
  host,
  root,
  camera,
  tr,
  opt,
  read,
  enter,
  labels,
  stops,
  reduce,
  getSolid,
  canOpen,
  warp,
}) {
  const audio = opt.audio;
  const { book, paint, animate } = volume(root),
    panel = document.createElement('aside');
  panel.className = 'sky-action';
  host.append(panel);
  panel.hidden = true;
  const title = (k) => (names[k] ? tr(...names[k]) : window.t('nav.' + k));
  let area = '',
    choice = '',
    anchors,
    sequence = null;
  const markers = Array.from({ length: 2 }, () => {
    const m = document.createElement('span');
    m.className = 'sky-marker';
    m.hidden = true;
    host.append(m);
    return m;
  });
  function draw() {
    panel.replaceChildren();
    panel.hidden = !choice || !!sequence;
    host.dataset.zone = area;
    host.dataset.destination = choice;
    if (panel.hidden) return;
    const b = document.createElement('button');
    b.dataset.routeBook = choice;
    const key = document.createElement('kbd');
    key.textContent = 'E';
    b.append(key, title(choice));
    b.onclick = begin;
    panel.append(b);
  }
  function update(model, enabled, solid) {
    if (sequence) return;
    if (enabled && !anchors)
      anchors = spots(model, portals, paths).filter((a) => window.Luma.get(a.route));
    const candidates = enabled ? nearby(anchors, root.position, solid) : [];
    const best = candidates[0]?.d < 1.05 ? candidates[0] : null;
    if ((best?.route || '') !== choice) {
      choice = best?.route || '';
      area = best?.id || '';
      draw();
    }
    camera.updateMatrixWorld();
    if (best) {
      const w = host.clientWidth,
        h = host.clientHeight;
      const p = best.point.clone();
      p.y += host.dataset.mode === 'first' ? 1.63 : 2.05;
      const view = p.applyMatrix4(camera.matrixWorldInverse);
      const back = view.z >= -0.045;
      const screen = view.clone().applyMatrix4(camera.projectionMatrix);
      const pad = Math.min(w / 2, panel.offsetWidth / 2 + 15);
      const x = back
        ? view.x < 0
          ? pad
          : w - pad
        : T.MathUtils.clamp(((1 + screen.x) * w) / 2, pad, w - pad);
      const y = back
        ? h * 0.49
        : T.MathUtils.clamp(((1 - screen.y) * h) / 2, Math.min(127, h * 0.33), h - 107);
      panel.style.left = x + 'px';
      panel.style.top = y + 'px';
      panel.dataset.edge =
        back || Math.abs(screen.x) > 1 - (2 * pad) / w ? (x < w / 2 ? 'left' : 'right') : '';
    }
    let used = 0;
    const shown = [];
    for (const a of candidates) {
      if (used === 2 || best) break;
      const spot = a.point.clone().add(new V(0, 1.6, 0));
      if (!visible(solid, camera.position, spot)) continue;
      spot.project(camera);
      if (Math.abs(spot.x) > 0.85 || Math.abs(spot.y) > 0.74 || Math.abs(spot.z) > 1) continue;
      const x = ((1 + spot.x) * host.clientWidth) / 2,
        y = ((1 - spot.y) * host.clientHeight) / 2;
      if (shown.some((q) => Math.abs(x - q.x) < 155 && Math.abs(y - q.y) < 64)) continue;
      shown.push({ x, y });
      const m = markers[used++];
      m.hidden = false;
      m.style.left = x + 'px';
      m.style.top = y + 'px';
      const text = title(a.route) + ' · ' + a.d.toFixed(1) + ' m';
      if (m.textContent !== text) m.textContent = text;
    }
    for (; used < markers.length; used++) markers[used].hidden = true;
  }
  const journal = handbook({
    host,
    tr,
    labels,
    stops,
    title,
    enter,
    warp,
    close: cancel,
    signal: opt.signal,
  });
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.dataset.handbook = '';
  launch.textContent = tr('学园之书 · B', 'Journal · B');
  host.append(launch);
  function openJournal() {
    if (sequence || !canOpen() || host.dataset.state !== 'ready') return;
    if (host.hasAttribute('data-menu')) host.querySelector('[data-ui-toggle]').click();
    paint(tr('今日委托', 'Daily quests'), tr('学园之书', 'Journal'), 'tree');
    start(true);
  }
  launch.onclick = openJournal;
  function begin() {
    if (
      sequence ||
      !choice ||
      host.hasAttribute('data-menu') ||
      host.dataset.state !== 'ready' ||
      !window.Luma.get(choice)
    )
      return;
    const nearest = nearby(anchors, root.position, getSolid())[0];
    if (nearest?.route !== choice || nearest.d >= 1.05) return;
    paint(title(choice), labels[stops.indexOf(area)], area);
    start(false);
  }
  function start(portable) {
    if (!reduce) audio.play('book');
    sequence = {
      portable,
      t: 0,
      start: camera.position.clone(),
      rot: camera.quaternion.clone(),
      fov: camera.fov,
      first: host.dataset.mode === 'first',
    };
    host.dataset.book = 'draw';
    draw();
  }
  function cancel() {
    if (!sequence) return;
    journal.hide();
    sequence = null;
    audio.stop('book');
    if (!reduce) audio.play('close');
    book.visible = false;
    delete host.dataset.book;
    host.style.removeProperty('--paper');
    draw();
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (sequence?.portable && journal.key(e)) {
        if (e.target === window) e.stopImmediatePropagation();
        return;
      }
      if (e.code === 'KeyB' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
        if (!e.repeat) {
          if (sequence?.portable) cancel();
          else openJournal();
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (
        !sequence &&
        (!area || e.ctrlKey || e.metaKey || e.altKey || e.target?.tagName === 'SELECT')
      )
        return;
      if (sequence) {
        if (e.key === 'Escape') cancel();
      } else if (e.code === 'KeyE') {
        if (!e.repeat) begin();
      } else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    { signal: opt.signal, capture: true },
  );
  opt.signal.addEventListener('abort', () => book.traverse((o) => o.material?.map?.dispose()), {
    once: true,
  });
  function tick(dt, solid) {
    const s = sequence;
    if (!s) return false;
    s.t += dt;
    const t = reduce ? 2.39 : s.portable ? Math.min(2.39, s.t) : s.t;
    const pan = ease(t, 0.08, 1.12),
      zoom = ease(t, 1.08, 2.16);
    host.dataset.book = t < 1.08 ? 'draw' : t < 2.16 ? 'open' : 'focus';
    animate(t);
    read(ease(t, 0, 0.76), ease(t, 0.66, 1.43), s.first ? 0 : 1 - ease(t, 1.24, 1.78), book);
    root.updateMatrixWorld(true);
    const at = (x, y, z) => root.localToWorld(new V(x, y, z));
    const target = book.getWorldPosition(new V());
    const shoulder = at(0.96, 1.95, 0.26),
      finish = at(0, 1.245 + 0.54 * Math.sin(1.01), -0.466 + 0.54 * Math.cos(1.01));
    const aim = at(0, 1.27, -0.31).lerp(target, zoom);
    const start = new T.Spherical().setFromVector3(s.start.clone().sub(aim));
    const end = new T.Spherical().setFromVector3(shoulder.sub(aim));
    const angle = end.theta - start.theta;
    start.theta += Math.atan2(Math.sin(angle), Math.cos(angle)) * pan;
    start.radius = T.MathUtils.lerp(start.radius, end.radius, pan);
    start.phi = T.MathUtils.lerp(start.phi, end.phi, pan);
    const eye = s.first ? s.start.clone() : new V().setFromSpherical(start).add(aim);
    eye.lerp(finish, zoom);
    const line = eye.clone().sub(aim),
      length = line.length();
    line.normalize();
    const free = solid.clearance(aim, line, length + 0.095);
    if (free < length + 0.09) eye.copy(aim).addScaledVector(line, Math.max(0.09, free - 0.09));
    camera.position.copy(eye);
    camera.lookAt(aim);
    camera.quaternion.slerp(s.rot, 1 - ease(t, 0, 0.48));
    camera.fov = T.MathUtils.lerp(
      s.fov,
      Math.max(41, (360 / PI) * Math.atan(0.29 / (0.54 * camera.aspect))),
      zoom,
    );
    camera.updateProjectionMatrix();
    host.style.setProperty('--paper', String(ease(t, 2.48, 2.85)));
    if (s.portable) {
      if (!s.done && t >= 2.16) {
        s.done = true;
        journal.open();
      }
      return true;
    }
    if ((reduce ? s.t > 0.14 : t > 2.86) && !s.done) {
      s.done = true;
      const dest = choice;
      window.requestAnimationFrame(() => {
        if (!opt.signal.aborted && sequence === s) enter(dest);
      });
    }
    return true;
  }
  return {
    update,
    tick,
    get busy() {
      return !!sequence;
    },
  };
}
