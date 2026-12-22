/* global window */
import * as T from 'three';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
import { avatar } from './avatar.mjs';
import { treadOffset } from './skyways.mjs';
import { interaction } from './book.mjs';
const { cos, sin, PI } = Math,
  { clamp, damp, smootherstep } = T.MathUtils,
  V = T.Vector3;
export function walk({
  prefs,
  host,
  scene,
  camera,
  controls,
  keys,
  canvas,
  opt,
  tr,
  saved,
  labels,
  stops,
  navigate,
}) {
  const { root, suit, pose, read, stanceRoot, lounge } = avatar(scene),
    pos = root.position,
    velocity = new V(),
    ray = new T.Raycaster(),
    up = new V(0, 1, 0);
  pos.set(0, 0.16, 18);
  ray.firstHitOnly = true;
  let solid,
    worldModel,
    seat = null;
  function stand() {
    if (!seat) return;
    seat = null;
    lounge(null);
    pos.set(3.32, -6.54, 59.95);
    yaw = root.rotation.y = 0;
    pitch = 0.23;
    keys.clear();
    delete host.dataset.posture;
    sync();
  }
  function reset() {
    stand();
    pos.set(0, 0.16, 18);
    velocity.setScalar(0);
    vy = jump = air = yaw = root.rotation.y = 0;
    pitch = 0.154;
    keys.clear();
    resume();
  }
  let active = true,
    first = prefs.view === 'first',
    formal = false,
    yaw = 0,
    pitch = 0.154,
    zoom = 3.65,
    blend = 0,
    boom = zoom,
    elapsed = 0,
    vy = 0,
    jump = 0,
    air = 0,
    drag = null,
    started = false;
  const duration = 5.4,
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ui = host.querySelector('.sky-head'),
    hint = host.querySelector('small'),
    flight = hint.textContent;
  const btn = (id, label, action) => {
    const b = host.ownerDocument.createElement('button');
    b.dataset[id] = '';
    b.textContent = label;
    b.onclick = () => {
      action();
      b.blur();
    };
    if (id === 'resume' || id === 'skip') host.append(b);
    else ui.querySelector('.sky-controls').append(b);
    return b;
  };
  const outfit = btn('outfit', '', () => {
    formal = !formal;
    suit(formal);
    sync();
  });
  const pov = btn('pov', '', () => {
    first = !first;
    sync();
  });
  const skip = btn('skip', tr('跳过开场', 'Skip intro'), resume);
  const back = btn('resume', tr('返回角色', 'Resume walk'), resume);
  function sync() {
    host.dataset.outfit = formal ? 'suit' : 'casual';
    host.dataset.mode = !active
      ? 'orbit'
      : elapsed < duration
        ? 'intro'
        : first
          ? 'first'
          : 'third';
    outfit.textContent = (formal ? tr('西装', 'Suit') : tr('常服', 'Casual')) + ' C';
    pov.textContent =
      (first ? tr('切第三人称', 'Third person') : tr('切第一人称', 'First person')) + ' V';
    skip.hidden = !active || elapsed >= duration;
    back.hidden = active;
    pov.hidden = !active;
    outfit.hidden = !active;
    hint.textContent = active
      ? tr(
          'WASD 行走 · Shift 跑 · 空格跳跃 · 拖动环视 · 滚轮调距 · R 回出生点',
          'WASD walk · Shift run · Space jump · Drag to look · Scroll for distance · R respawn',
        )
      : flight;
  }
  function resume() {
    active = true;
    controls.enabled = false;
    elapsed = duration;
    host.querySelectorAll('[data-stop]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    sync();
  }
  function orbit() {
    stand();
    book.update(null, false);
    active = false;
    elapsed = duration;
    controls.enabled = true;
    drag = null;
    keys.clear();
    velocity.setScalar(0);
    pose(0, 0, 0, jump, 0, 0, 0);
    camera.fov = 51;
    camera.updateProjectionMatrix();
    sync();
  }
  controls.enabled = false;
  sync();
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        !active ||
        !started ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target?.tagName === 'SELECT'
      )
        return;
      if (seat) {
        if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Escape', 'Space', 'KeyR'].includes(e.code)) {
          e.preventDefault();
          stand();
        }
        return;
      }
      if (e.code === 'KeyR') reset();
      else if (e.code === 'KeyV') pov.click();
      else if (e.code === 'KeyC') outfit.click();
      else if (e.code === 'Space' && e.target?.tagName !== 'BUTTON') {
        e.preventDefault();
        if (elapsed < duration) resume();
        else if (!jump) vy = 5.1;
      }
    },
    opt,
  );
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!active || !started || book.busy) return;
      resume();
      drag = e.pointerId;
      canvas.setPointerCapture(drag);
    },
    opt,
  );
  const release = (e) => drag === e.pointerId && (drag = null);
  canvas.addEventListener('pointerup', release, opt);
  canvas.addEventListener('pointercancel', release, opt);
  canvas.addEventListener('lostpointercapture', () => (drag = null), opt);
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (drag !== e.pointerId) return;
      yaw -= e.movementX * 0.005;
      pitch = clamp(pitch + e.movementY * 0.004, -1.02, 1.17);
    },
    opt,
  );
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (active) zoom = clamp(zoom + e.deltaY * 0.003, 2.2, 6);
    },
    opt,
  );
  // Only visible, local LOD meshes participate. Build acceleration on demand.
  function hit(meshes, from, dir, limit) {
    ray.set(from, dir);
    ray.far = limit;
    let dist = limit;
    for (const o of meshes) {
      if (!o?.visible || !o.isMesh) continue;
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      if (g.boundingBox.distanceToPoint(from) > limit) continue;
      if (!g.boundsTree) {
        g.boundsTree = new MeshBVH(g, { indirect: true });
        o.raycast = acceleratedRaycast;
        o.material.side = T.DoubleSide;
      }
      const h = ray.intersectObject(o, false)[0];
      if (h) dist = Math.min(dist, h.distance);
    }
    return dist;
  }
  const travelTo = (dest, params, chapter) =>
    navigate(dest, {
      ...(chapter ? { chapter, params } : {}),
      pos: pos.clone().addScaledVector(up, -jump).toArray(),
      angle: root.rotation.y,
      formal,
      first,
      yaw,
      pitch,
      zoom,
    });
  const book = interaction({
    getSolid: () => solid,
    host,
    root,
    camera,
    tr,
    opt,
    read,
    labels,
    stops,
    reduce,
    enter: travelTo,
    canOpen: () => !seat && active && started && elapsed >= duration && !jump && !vy,
    warp(id) {
      const target = worldModel.getObjectByName(id === 'tree' ? 'SPAWN' : 'PORTAL_' + id).position;
      reset();
      pos.copy(target);
      pos.y = solid.ground(pos.x, pos.z, pos.y) ?? pos.y;
      yaw = id === 'tree' ? 0 : Math.atan2(-pos.x, -pos.z);
      root.rotation.y = yaw;
      boom = zoom;
    },
  });
  function step(dt, model, near) {
    worldModel = model;
    if (!active) return false;
    if (!started) {
      pos.copy(model.getObjectByName('SPAWN').position);
      started = true;
      if (saved) {
        pos.fromArray(saved.pos);
        root.rotation.y = saved.angle;
        formal = saved.formal;
        suit(formal);
        first = saved.first;
        blend = Number(first);
        yaw = saved.yaw;
        pitch = saved.pitch;
        zoom = saved.zoom;
        boom = zoom;
        resume();
      } else if (reduce || prefs.intro === 'off') {
        blend = Number(first);
        resume();
      }
    }
    if (seat) {
      keys.clear();
      pose(dt, 0, 0, 0, 0, 1, 0);
      lounge(seat);
      const lying = seat === 'bed';
      camera.position
        .copy(pos)
        .add(new V(pos.x > 3 ? -2.12 : 2.12, lying ? 2.75 : 1.68, lying ? -1.17 : 2.36));
      controls.target.copy(pos).add(new V(0, lying ? 0.74 : 0.9, 0));
      camera.lookAt(controls.target);
      camera.fov = 49;
      camera.updateProjectionMatrix();
      host.dataset.speed = '0';
      host.dataset.x = pos.x.toFixed(2);
      host.dataset.z = pos.z.toFixed(2);
      return true;
    }
    if (book.busy) {
      keys.clear();
      drag = null;
      velocity.setScalar(0);
      pose(dt, 0, 0, 0, 0, 1, 0);
      return book.tick(dt, solid);
    }
    const meshes = near ? [...model.children, near] : model.children;
    yaw += dt * 2.4 * (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight')));
    const wish = new V(
      +keys.has('KeyD') - keys.has('KeyA'),
      0,
      +keys.has('KeyS') - keys.has('KeyW'),
    )
      .applyAxisAngle(up, yaw)
      .normalize();
    if (elapsed < duration) {
      if (wish.lengthSq()) resume();
      else {
        elapsed += dt;
        if (elapsed >= duration) sync();
      }
    }
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    velocity.lerp(
      wish.multiplyScalar(sprint ? 4.85 : 1.72),
      1 - Math.exp(-dt * (jump ? 3 : wish.lengthSq() ? 8 : 12)),
    );
    if (velocity.length() < 0.016) velocity.setScalar(0);
    let speed = velocity.length(),
      turn = 0,
      slope = 0;
    if (!Number.isFinite(pos.y) || pos.y < -15) reset();
    if (speed && dt > 0) {
      const dir = velocity.clone().normalize(),
        base = pos.clone().addScaledVector(up, -jump),
        next = solid.move(base, velocity.clone().multiplyScalar(dt), jump);
      const travel = Math.hypot(next.x - pos.x, next.z - pos.z);
      const diff = Math.atan2(-dir.x, -dir.z) - root.rotation.y;
      turn = clamp(Math.atan2(sin(diff), cos(diff)), -1, 1);
      root.rotation.y += turn * (1 - Math.exp(-dt * 11));
      if (travel > 1e-6) {
        slope = clamp((next.y - base.y) / travel, -0.46, 0.46);
        speed = travel / dt;
        pos.copy(next).addScaledVector(up, jump);
      } else {
        velocity.setScalar(0);
        speed = 0;
      }
    }
    if (vy > 0) {
      const rise = vy * dt + 0.05,
        headroom = solid.clearance(pos.clone().addScaledVector(up, 1.8), up, rise);
      if (headroom < rise) vy = 0;
    }
    pos.y -= jump;
    jump = Math.max(0, jump + vy * dt - 0.5 * 14.5 * dt * dt);
    vy -= dt * 14.5;
    if (!jump) vy = 0;
    pos.y += jump;
    air = damp(air, Math.min(1, jump * 6), 18, dt);
    if (elapsed >= duration) blend = clamp(blend + ((first ? 1 : -1) * dt) / 0.56, 0, 1);
    const u = smootherstep(blend, 0, 1),
      intro = 1 - smootherstep(elapsed, 0, duration);
    const aim = pos.clone().addScaledVector(up, 1.22 + 0.39 * u);
    const backDir = new V(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
    const allowed = zoom * (1 - u);
    let reach = allowed;
    if (!intro && allowed > 0.001) {
      const side = new V(cos(yaw), 0, -sin(yaw));
      reach = Math.min(reach, Math.max(0, solid.clearance(aim, backDir, allowed + 0.21) - 0.18));
      for (const off of [0, -0.095, 0.095]) {
        const d = hit(meshes, aim.clone().addScaledVector(side, off), backDir, allowed + 0.21);
        reach = Math.min(reach, Math.max(0, d - 0.19));
      }
    }
    boom = Math.min(reach, damp(boom, reach, 14, dt));
    camera.position.copy(aim).addScaledVector(backDir, boom);
    camera.position.y += intro ** 2 * 146;
    camera.position.z += intro * 12;
    camera.position.x += sin(intro * PI) * intro * 17;
    if (intro) camera.lookAt(aim);
    else camera.rotation.set(-pitch + 0.045 * u, yaw, 0, 'YXZ');
    camera.fov = 51 + 17 * u + 9 * intro + 2 * smootherstep(speed, 2, 5);
    camera.updateProjectionMatrix();
    controls.target.copy(aim);
    stanceRoot.position.y = damp(
      stanceRoot.position.y,
      treadOffset(pos, pos.y - jump, speed),
      24,
      dt,
    );
    pose(dt, speed, air, jump, turn, intro ? 1 : smootherstep(boom, 0.42, 1.02), slope);
    const ds = host.dataset;
    ds.eye = u.toFixed(3);
    ds.speed = speed.toFixed(2);
    ds.altitude = camera.position.y.toFixed(2);
    ds.jump = jump.toFixed(2);
    ds.fov = camera.fov.toFixed(2);
    ds.x = pos.x.toFixed(2);
    ds.z = pos.z.toFixed(2);
    ds.heading = cos(yaw).toFixed(3);
    ds.yaw = yaw.toFixed(3);
    ds.facing = cos(root.rotation.y).toFixed(3);
    book.update(model, elapsed >= duration && !jump && !host.hasAttribute('data-menu'), solid);
    return true;
  }
  return {
    bind(world) {
      solid = world;
      host.dataset.collision = 'ready';
    },
    step,
    travelTo,
    orbit,
    stand,
    recline(kind, point) {
      if (book.busy || !active || !started) return;
      reset();
      book.update(null, false);
      opt.audio.play(kind);
      seat = kind;
      pos.copy(point);
      root.rotation.y = kind === 'bed' ? 0 : Math.PI;
      host.dataset.posture = kind;
    },
    visit(id) {
      if (!active || !started || book.busy) return;
      opt.audio.play('warp', 0.65);
      reset();
      if (id === 'room') {
        pos.set(3.32, -6.54, 61.3);
        pitch = first ? 0.36 : 0.26;
      } else if (id === 'home') {
        pos.set(0, -6.54, 59.45);
        pos.y = solid.ground(pos.x, pos.z, pos.y) ?? pos.y;
        yaw = root.rotation.y = Math.atan2(1.95, -1.2);
        pitch = first ? 0.5 : 0.3;
      } else pos.set(0, 0.16, 12);
      boom = zoom;
    },
    get position() {
      if (seat) return new V(3.45, -6.54, 60.4);
      const ground = pos.clone();
      ground.y -= jump;
      return ground;
    },
    get heading() {
      return yaw;
    },
    get active() {
      return active;
    },
  };
}
