import { Vector3 } from 'three';
// Closed two-way circuit around the south lawn. No player coordinates in routing.
export const circuit = [
  [-4.4, 14.8],
  [-5, 12.6],
  [-2.6, 9.2],
  [1.6, 8.7],
  [4.4, 11.9],
  [4.7, 14.7],
  [1.45, 14.5],
  [-1.65, 13.4],
];
export function roam(random = Math.random) {
  const point = new Vector3(),
    zero = new Vector3();
  let index = Math.floor(random() * circuit.length),
    direction = random() < 0.5 ? -1 : 1,
    waiting = false,
    walking = false,
    remaining = 0,
    activity = '',
    initialized = false,
    stuck = 0;
  const roll = () => {
    const r = random();
    activity = r < 0.36 ? 'sleep' : r < 0.73 ? 'groom' : 'watch';
    remaining = (activity === 'sleep' ? 11 : 5) + random() * 7;
    walking = false;
  };
  const aim = () => point.set(circuit[index][0], 0.16, circuit[index][1]);
  const advance = () => {
    index = (index + direction + circuit.length) % circuit.length;
    aim();
    walking = true;
    stuck = 0;
  };
  function tick(pos, target, solid, dt, acting = false) {
    if (!initialized) {
      pos.copy(aim());
      pos.y = solid.ground(pos.x, pos.z, pos.y) ?? pos.y;
      roll();
      initialized = true;
    }
    const distance = pos.distanceTo(target);
    waiting = distance <= (waiting ? 3.45 : 2.25);
    const result = (mode, delta = zero) => ({ mode, delta, index, waiting, distance });
    if (waiting || acting) return result('sit');
    if (!walking) {
      remaining -= dt;
      if (remaining > 0) return result(activity);
      advance();
    }
    const dir = point.clone().sub(pos);
    dir.y = 0;
    if (dir.length() < 0.065) {
      roll();
      return result(activity);
    }
    const speed = Math.min(0.89, 0.21 + dir.length() * 1.65);
    const next = solid.move(pos, dir.clampLength(0, speed * dt), 0),
      delta = next.clone().sub(pos);
    delta.y = 0;
    pos.copy(next);
    stuck = delta.length() < dt * 0.06 ? stuck + dt : 0;
    if (stuck > 1.3) {
      direction *= -1;
      advance();
    }
    return result('roam', delta);
  }
  return {
    tick,
    restart() {
      initialized = false;
      waiting = false;
      stuck = 0;
    },
  };
}
