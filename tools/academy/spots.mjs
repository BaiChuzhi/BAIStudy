import { Vector3 } from 'three';
// Stand beside the object, not inside its collision shape. Offsets are local to each island.
export function spots(model, portals, paths) {
  const points = [];
  for (const [id, p] of Object.entries(portals)) {
    const angle = ((paths[id]?.azimuth || 0) * Math.PI) / 180;
    for (const [i, route] of p.routes.entries()) {
      const n = model.getObjectByName(
        id === 'tree' ? p.node : (id === 'library' ? 'LIB_' : 'USE_') + route,
      );
      if (!n) throw Error('Missing interaction anchor: ' + route);
      const [x, z] =
        id === 'tree'
          ? [
              [0, 1],
              [-7, -7],
              [7, -7],
            ][i]
          : {
              lobby: [0, 2],
              study: [0, -0.15],
              micro: [-0.68, 0],
              dictation: [0.68, 0],
              profile: [0, -0.55],
              pet: [0.1, -0.28],
              focus: [0, -0.68],
              competency: [0, -0.62],
              courses: [0, 1.15],
            }[route] || [0, 0];
      const point = n.position
        .clone()
        .add(new Vector3(x, 0, -z).applyAxisAngle(new Vector3(0, 1, 0), angle));
      points.push({ id, route, point });
    }
  }
  return points;
}
export function visible(solid, origin, end) {
  const d = end.clone().sub(origin),
    l = d.length();
  return l < 0.05 || solid.clearance(origin, d.normalize(), l) >= l - 0.045;
}
export function nearby(points, pos, solid) {
  const eye = pos.clone();
  eye.y += 1.32;
  return points
    .map((a) => ({ ...a, d: Math.hypot(a.point.x - pos.x, a.point.z - pos.z) }))
    .filter(
      (a) =>
        a.d < 6.8 &&
        Math.abs(a.point.y - pos.y) < 0.82 &&
        visible(solid, eye, a.point.clone().add(new Vector3(0, 1.28, 0))),
    )
    .sort((a, b) => a.d - b.d);
}
