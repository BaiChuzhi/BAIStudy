const list = (v) => (Array.isArray(v) ? v : []);
const values = (v) => (v && typeof v === 'object' ? Object.values(v) : []);
const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
export const thresholds = [0, 10, 50, 150, 400, 1000];
const milestones = {
  library: [1, 3, 8, 15, 30],
  garden: [1, 10, 50, 150, 400],
  court: [1, 15, 60, 150, 300],
  home: [1, 2, 4, 7, 10],
  arena: [1, 3, 8, 15, 30],
  lab: [1, 3, 6, 10, 15],
};
export function ranks(islands) {
  return Object.fromEntries(
    Object.entries(milestones).map(([id, steps]) => {
      const n = count(islands?.[id]),
        level = steps.filter((x) => x <= n).length;
      return [id, { level, next: steps[level] ?? null }];
    }),
  );
}
export function settlement(before, after) {
  if (!before) return null;
  const old = ranks(before.islands),
    now = ranks(after.islands);
  const changes = [];
  for (const id of Object.keys(now)) {
    const delta = after.islands[id] - before.islands[id];
    if (delta < 0) return null;
    if (delta > 0) changes.push({ id, delta, from: old[id].level, to: now[id].level });
  }
  if (!changes.length) return null;
  return {
    xp: after.score - before.score,
    flowers: Math.max(0, after.flowers - before.flowers),
    changes,
  };
}
export function quests(p, week, target) {
  const minutes = list(week).reduce((sum, row) => sum + count(row?.focusMin), 0);
  const rows = [
    ['study', p.todayReviewed, 10],
    ['focus', p.todayMinutes, 15],
    ['focus', minutes, count(target) || 150],
  ];
  return rows.map(([route, done, goal]) => ({ route, done, goal, complete: done >= goal }));
}
export function progress(data = {}, day = '') {
  const daily = data.daily || {};
  let reviewed = 0,
    minutes = 0,
    flowers = 0;
  for (const [key, row] of Object.entries(daily)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || key > day) continue;
    reviewed += count(row?.reviewed);
    minutes += count(row?.focusMin);
    flowers += Number(count(row?.reviewed) >= 10) + Number(count(row?.focusMin) >= 15);
  }
  const lessons = list(data.curriculum?.courses).reduce(
    (sum, c) => sum + list(c?.lessons).filter((l) => l?.progress === 100).length,
    0,
  );
  const cleared = [data.signal, data.battle].reduce(
    (sum, g) => sum + values(g?.stars).filter((x) => count(x) > 0).length,
    0,
  );
  const medals = values(data.medals).filter((m) => m && typeof m === 'object' && m.at).length;
  const games = list(data.games?.log).filter((g) => g?.slug).length;
  const score = reviewed + minutes + 10 * (lessons + cleared);
  const level = thresholds.filter((n) => n <= score).length;
  const next = thresholds[level] ?? null;
  const islands = {
    library: lessons,
    garden: reviewed,
    court: minutes,
    home: medals,
    arena: games,
    lab: cleared,
  };
  return {
    score,
    flowers,
    level,
    next,
    islands,
    todayReviewed: count(daily[day]?.reviewed),
    todayMinutes: count(daily[day]?.focusMin),
  };
}
