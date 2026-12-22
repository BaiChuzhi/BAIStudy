const n = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
export const prices = { chair: 20, bed: 40 };
export function wallet(pet, flowers) {
  const raw = pet?.academyLife?.room || {};
  const owned = { chair: raw.chair === true, bed: raw.bed === true };
  const spent = (owned.chair ? prices.chair : 0) + (owned.bed ? prices.bed : 0);
  return {
    coins: Math.max(0, n(flowers) * 10 - spent),
    owned,
    room: {
      ...owned,
      seat: owned.chair && raw.seat !== false,
      cover: owned.bed && raw.cover !== false,
      flip: raw.flip === true,
    },
  };
}
export function furnish(pet, flowers, id) {
  const { coins, owned, room } = wallet(pet, flowers);
  if (id === 'flip') room.flip = !room.flip;
  else if (id === 'chair' || id === 'bed') {
    const key = id === 'bed' ? 'cover' : 'seat';
    if (!owned[id] && coins < prices[id]) return null;
    room[id] = true;
    room[key] = !room[key];
  } else return null;
  return { ...pet, academyLife: { ...pet?.academyLife, room } };
}
export const modes = ['auto', 'day', 'dusk', 'night'];
export const skies = ['clear', 'mist', 'rain'];
export function lifeState(pet = {}, score = 0, now = Date.now()) {
  pet = pet || {};
  const raw = pet.academyLife || {},
    picked = n(raw.picked),
    used = Math.min(n(raw.used), picked);
  const anchor = Math.max(n(pet.lastFedAt), n(pet.decayAt)) || now;
  const decay = Math.max(0, Math.floor((now - anchor) / 43200000)) * 3;
  const unlocked = used >= 5 ? 3 : used >= 1 ? 2 : 1;
  const state = {
    collar: n(raw.collar) < unlocked ? n(raw.collar) : 0,
    picked,
    used,
    follow: raw.follow !== false,
    lamp: raw.lamp !== false,
    rug: raw.rug === 1 ? 1 : 0,
    mode: modes.includes(raw.mode) ? raw.mode : 'auto',
    sky: skies.includes(raw.sky) ? raw.sky : 'clear',
  };
  const ripe = Math.max(0, Math.floor(n(score) / 10) - 4 - picked);
  const affection = Math.max(0, Math.min(100, n(pet.affection)) - decay);
  const food = { kibble: n(pet.food?.kibble), can: n(pet.food?.can) };
  return {
    state,
    unlocked,
    affection,
    food,
    ripe,
    fruit: picked - used,
    bond:
      affection >= 80 ? 'bonded' : affection >= 50 ? 'close' : affection >= 20 ? 'friendly' : 'shy',
  };
}
export function changeLife(pet, score, action, where, now = Date.now()) {
  const { state, affection, food, ripe, fruit, unlocked } = lifeState(pet, score, now);
  const result = { ...pet, academyLife: state };
  if (pet?.academyLife?.room) state.room = pet.academyLife.room;
  if (action === 'pick' && where === 'tree' && ripe) state.picked++;
  else if (/^collar[0-2]$/.test(action) && Number(action[6]) < unlocked)
    state.collar = Number(action[6]);
  else if (action === 'follow') state.follow = !state.follow;
  else if (action === 'lamp' && where === 'home') state.lamp = !state.lamp;
  else if (action === 'rug' && where === 'home') state.rug = 1 - state.rug;
  else if (modes.includes(action)) state.mode = action;
  else if (skies.includes(action)) state.sky = action;
  else if (['fruit', 'kibble', 'can'].includes(action) && affection < 100 && state.follow) {
    if (action === 'fruit') {
      if (!fruit) return null;
      state.used++;
    } else {
      if (!food[action]) return null;
      food[action]--;
      result.food = { ...pet.food, ...food };
    }
    result.affection = Math.min(100, affection + { fruit: 4, kibble: 2, can: 6 }[action]);
    result.decayAt = result.lastFedAt = now;
  } else return null;
  return result;
}
