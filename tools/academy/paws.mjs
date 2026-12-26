// Local detours use the same ground support, furniture and wall checks as walking.
export function detour(start, goal, solid) {
  const distance = (p) => Math.hypot(p.x - goal.x, p.z - goal.z);
  const first = { p: start, x: 0, z: 0, cost: 0, rank: distance(start) },
    open = [first],
    seen = new Set(['0,0']);
  let best = first;
  for (let i = 0; open.length && i < 52; i++) {
    open.sort((a, b) => b.rank - a.rank);
    const node = open.pop();
    if (distance(node.p) < distance(best.p)) best = node;
    if (distance(best.p) < 0.45) break;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const x = node.x + dx,
        z = node.z + dz,
        key = x + ',' + z;
      if (seen.has(key)) continue;
      const d = start.clone().set(dx * 0.39, 0, dz * 0.39),
        p = solid.move(node.p, d, 0);
      if (Math.hypot(p.x - start.x - x * 0.39, p.z - start.z - z * 0.39) > 0.04) continue;
      seen.add(key);
      const cost = node.cost + d.length();
      open.push({ x, z, p, cost, rank: cost + 1.25 * distance(p), parent: node });
    }
  }
  const path = [];
  while (best.parent) {
    path.unshift(best.p);
    best = best.parent;
  }
  return path;
}
export function paws() {
  let speed = 0,
    blocked = 0,
    cooldown = 0,
    path = [],
    leader = null;
  return (pos, goal, target, solid, dt, reset) => {
    const teleport = reset || !leader || leader.distanceTo(target) > 5;
    if (teleport) {
      pos.copy(target);
      speed = blocked = cooldown = 0;
      path = [];
    }
    leader = target.clone();
    cooldown -= dt;
    if (path.length && path.at(-1).distanceTo(goal) > 2.2) path = [];
    if (path.length && path[0].distanceTo(pos) < 0.14) path.shift();
    const v = (path[0] || goal).clone().sub(pos);
    v.y = 0;
    const dist = v.length();
    if (dist < 0.075) {
      speed = blocked = 0;
      return v.setScalar(0);
    }
    speed +=
      (Math.min(6.3, dist * 3.4 + (path.length ? 1.3 : 0)) - speed) * (1 - Math.exp(-dt * 9));
    const next = solid.move(pos, v.clampLength(0, dt * speed), 0),
      actual = next.clone().sub(pos);
    actual.y = 0;
    if (actual.length() < v.length() * 0.38) blocked += dt;
    else blocked = 0;
    pos.copy(next);
    if (blocked > 0.16 && cooldown <= 0) {
      path = detour(pos, goal, solid);
      cooldown = 0.67;
      blocked = 0;
    }
    return actual;
  };
}
