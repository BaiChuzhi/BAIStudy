/* global window, document */
import * as T from 'three';
import { cat } from './cat.mjs';
import { furniture, wallet, furnish, prices } from './room.mjs';
import { progress } from './progress.mjs';
import { lifeState, changeLife, modes, skies } from './life-state.mjs';

export function life({ host, scene, sky, sun, player, tr, opt }) {
  const S = window.Store,
    companion = cat(scene),
    calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const score = () => Number(host.dataset.growth) || 0;
  const house = furniture(scene),
    balance = () => wallet(S.data.pet, progress(S.data, S.dayKey()).flowers);
  let roomMode = false,
    confirm = '',
    bound;
  house.set(balance().room);
  let visible = true;
  const readLife = () => {
    const value = lifeState(S.data.pet, score());
    value.state.follow = visible;
    return value;
  };
  let data = readLife(),
    where = '',
    rest = false,
    busy = false,
    last = '',
    timer = 0,
    stamp = '',
    lightKey = '';
  const button = document.createElement('button');
  button.className = 'sky-pet-btn';
  button.textContent = tr('猫咪与生活 · P', 'Cat & life · P');
  button.setAttribute('aria-expanded', 'false');
  host.append(button);
  const panel = document.createElement('section');
  panel.className = 'sky-life';
  panel.hidden = true;
  host.append(panel);
  const say = document.createElement('div');
  say.className = 'sky-life-msg';
  say.setAttribute('role', 'status');
  say.hidden = true;
  host.append(say);
  function message(text) {
    say.textContent = text;
    say.hidden = false;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => (say.hidden = true), 2700);
  }
  opt.signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true });
  // A reading lamp, pet cushion and woven mat sit beside the existing pet desk.
  const decor = new T.Group();
  scene.add(decor);
  decor.position.set(-1.95, -6.54, 60.65);
  function disc(x, y, z, r, h, c) {
    const o = new T.Mesh(
      new T.CylinderGeometry(r, r, h, 32),
      new T.MeshStandardMaterial({ color: c }),
    );
    o.position.set(x, y, z);
    decor.add(o);
    return o;
  }
  const mat = disc(0, 0.025, 0, 1.05, 0.025, 0x17605c);
  disc(0, 0.05, 0, 0.68, 0.07, 0x934f33);
  disc(0, 0.098, 0, 0.59, 0.061, 0xffdba2);
  disc(0.92, 0.1, 0.2, 0.21, 0.14, 0x795231);
  disc(0.92, 0.63, 0.2, 0.032, 1.02, 0xc79041);
  const shade = disc(0.92, 1.21, 0.2, 0.228, 0.32, 0xf7b65c);
  const lamp = new T.PointLight(0xffbb69, 0, 4.4);
  lamp.position.set(0.92, 1.35, 0.2);
  decor.add(lamp);
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  const night = (sky.material.uniforms.night = { value: 0 }),
    mist = (sky.material.uniforms.mist = { value: 0 });
  function environment() {
    const s = data.state,
      hour = new Date().getHours(),
      mode =
        s.mode === 'auto'
          ? hour < 6 || hour >= 20
            ? 'night'
            : hour < 8 || hour >= 17
              ? 'dusk'
              : 'day'
          : s.mode;
    const key = [mode, s.sky, s.rug, s.lamp].join('/');
    if (key === lightKey) return;
    lightKey = key;
    host.dataset.daylight = mode;
    host.dataset.weather = s.sky;
    host.dataset.lamp = String(s.lamp);
    night.value = mode === 'night' ? 1 : mode === 'dusk' ? 0.44 : 0;
    mist.value = s.sky === 'clear' ? 0 : s.sky === 'rain' ? 0.62 : 0.9;
    sun.color.setHex(mode === 'day' ? 0xffe3b7 : mode === 'night' ? 0xa8c6ff : 0xff9e51);
    sun.intensity = (3.15 - night.value * 2.46) * (1 - mist.value * 0.4);
    hemi.intensity = 1.82 - 0.85 * night.value;
    scene.fog.color.setHex(mode === 'night' ? 0x2e435f : mode === 'dusk' ? 0xe2b990 : 0xc5e0ee);
    scene.fog.density = 0.00193 + mist.value * 0.008;
    mat.material.color.setHex(s.rug ? 0x963f49 : 0x17605c);
    shade.material.emissive.setHex(s.lamp ? 0xff9729 : 0);
    lamp.intensity = s.lamp ? 5 : 0;
  }
  const actions = tr(
    {
      idle: '好奇',
      run: '跟随中',
      eat: '进食中',
      pet: '开心',
      sleep: '休息中',
      away: '已收起',
      sit: '坐等互动',
      groom: '舔爪洗脸',
      watch: '观察四周',
      roam: '散步中',
    },
    {
      idle: 'Curious',
      run: 'Following',
      sit: 'Waiting',
      groom: 'Grooming',
      watch: 'Watching',
      roam: 'Strolling',
      eat: 'Eating',
      pet: 'Happy',
      sleep: 'Asleep',
      away: 'Away',
    },
  );
  const standButton = document.createElement('button');
  standButton.className = 'sky-stand';
  standButton.textContent = tr('起身 · 空格', 'Stand · Space');
  standButton.onclick = player.stand;
  standButton.hidden = true;
  host.append(standButton);
  const use = document.createElement('button');
  use.className = 'sky-use-room';
  use.hidden = true;
  host.append(use);
  use.onclick = () => {
    if (!use.hidden) player.recline(use.dataset.kind, house[use.dataset.kind].position);
  };
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        !use.hidden &&
        e.code === 'KeyF' &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !host.dataset.book
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        use.click();
      }
    },
    { ...opt, capture: true },
  );
  function draw() {
    const s = data.state;
    const btn = (id, text, disabled = false, on = false) =>
      `<button type="button" data-life="${id}" ${disabled ? 'disabled' : ''} class="${on ? 'selected' : ''}">${text}</button>`;
    const lock = S.writeBlocked || busy,
      far = companion.free && !companion.waiting,
      full = far || !s.follow || data.affection >= 100 || lock;
    const { coins, owned, room } = balance();
    host.dataset.coins = coins;
    if (roomMode) {
      const item = (id, name, active) =>
        `<h4>${name}</h4><div>${btn(id, owned[id] ? (active ? tr('换回基础款', 'Use basic') : tr('使用升级款', 'Use upgrade')) : confirm === id ? tr(`确认兑换 · ${prices[id]} 币`, `Confirm · ${prices[id]}`) : tr(`兑换 · ${prices[id]} 币`, `Redeem · ${prices[id]}`), lock || (!owned[id] && coins < prices[id]))}${btn(id === 'bed' ? 'lie' : 'sit', id === 'bed' ? tr('躺下', 'Lie down') : tr('坐下', 'Sit'), busy)}</div>`;
      panel.innerHTML = `<header>${tr('小屋装修', 'Furnishings')}${btn('back', tr('返回', 'Back'))}</header><div>${tr('学园币', 'Coins')} · <b>${coins}</b></div><p>${tr('每天复习 10 次、专注 15 分钟各得 10 币。历史达标天数也计入。', '10 coins each day for 10 reviews and 10 more for 15 focus minutes.')}</p>${item('chair', tr('木椅 → 莓红扶手椅', 'Chair → Berry armchair'), room.seat)}${item('bed', tr('单人床 → 松绿金边床', 'Bed → Pine & gold bed'), room.cover)}<h4>${tr('布置', 'Layout')}</h4>${btn('flip', tr('交换床椅位置', 'Swap furniture'), lock)}<p>${tr('基础款免费。已购家具可反复切换。空格或移动键起身。', 'Basic furniture is free. Use Space or movement keys to stand.')}</p>`;
      return;
    }
    panel.innerHTML = `<header>${tr('学园生活', 'Academy life')}${btn('close', '×')}</header><div>${window.t('pet.level.' + data.bond)} · ${tr('好感', 'Bond')} ${data.affection}/100 · <span data-mood></span></div><progress max="100" value="${data.affection}"></progress>
 <div>${btn('follow', s.follow ? tr('收起', 'Dismiss') : tr('召唤', 'Summon'), busy)}${btn('lead', companion.free ? tr('叫来跟随', 'Call to follow') : tr('自由活动', 'Free roam'), !s.follow || busy)}${btn('pet', tr('摸摸', 'Pet'), !s.follow || far)}${btn('petPage', tr('宠物任务', 'Cat tasks'), busy)}</div><p data-cat-info></p>
 <h4>${tr('背包 · 点击喂食', 'Bag · Feed')}</h4><div>${btn('fruit', tr('知识果', 'Fruit') + ' ×' + data.fruit, full || !data.fruit)}${btn('kibble', tr('猫粮', 'Kibble') + ' ×' + data.food.kibble, full || !data.food.kibble)}${btn('can', tr('罐头', 'Can') + ' ×' + data.food.can, full || !data.food.can)}</div>
 <p>${tr('知识树 50 点起每 10 点结一枚可采果。', 'First fruit at 50 growth, then every 10.')}</p>${btn('pick', tr('摘一枚', 'Harvest') + ' · ' + data.ripe, where !== 'tree' || lock || !data.ripe)}${btn('tree', tr('去树下', 'To tree'), busy)}
 <h4>${tr('项圈收藏', 'Collars')} · ${data.unlocked}/3</h4><div>${[0, 1, 2].map((i) => btn('collar' + i, tr(['松绿', '莓红', '鎏金'], ['Pine', 'Berry', 'Gold'])[i] + (i >= data.unlocked ? ' · ' + [0, 1, 5][i] : ''), lock || i >= data.unlocked, s.collar === i)).join('')}</div><p>${tr('累计喂食 1 / 5 枚知识果解锁。', 'Feed 1 / 5 fruits to unlock.')}</p>
 <h4>${tr('个人小屋 · 猫窝角', 'Lodge · Cat corner')}</h4><div>${btn('home', tr('去猫窝', 'Visit'), busy)}${btn('rest', rest ? tr('唤醒', 'Wake') : tr('休息', 'Rest'), where !== 'home' || !s.follow)}${btn('lamp', s.lamp ? tr('关灯', 'Lamp off') : tr('开灯', 'Lamp on'), where !== 'home' || lock)}${btn('rug', tr('换地毯', 'Rug'), where !== 'home' || lock)}</div>
 <h4>${tr('时光与天气', 'Time & weather')}</h4><div>${modes.map((id, i) => btn(id, tr(['自动', '白昼', '黄昏', '夜晚'], ['Auto', 'Day', 'Dusk', 'Night'])[i], lock, id === s.mode)).join('')}</div><div>${skies.map((id, i) => btn(id, tr(['晴空', '薄雾', '细雨'], ['Clear', 'Mist', 'Rain'])[i], lock, id === s.sky)).join('')}</div><p>${S.writeBlocked ? tr('受保护存档，只读', 'Protected save') : tr('自动模式跟随本机时间', 'Auto follows local time')}</p>`;
    panel.querySelector('[data-mood]').textContent = actions[host.dataset.cat] || '';
    panel
      .querySelector('header')
      .insertAdjacentHTML(
        'afterend',
        btn('room', tr(`小屋装修 · ${coins} 学园币`, `Furnishings · ${coins} coins`), busy),
      );
  }
  function toggle(open) {
    panel.hidden = !open;
    confirm = '';
    roomMode = false;
    if (open) player.stand();
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      data = readLife();
      draw();
    }
  }
  button.onclick = () => toggle(panel.hidden);
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        host.dataset.book ||
        e.isComposing ||
        e.repeat ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.target.matches?.('input,textarea,select')
      )
        return;
      if (
        (e.code === 'KeyP' &&
          player.active &&
          host.dataset.state === 'ready' &&
          !host.hasAttribute('data-menu')) ||
        (!panel.hidden && e.key === 'Escape')
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        toggle(panel.hidden);
      }
    },
    { ...opt, capture: true },
  );
  panel.onclick = async (e) => {
    const id = e.target.closest('[data-life]')?.dataset.life;
    if (!id) return;
    if (id === 'close') {
      toggle(false);
      return;
    }
    if (busy) return;
    if (id === 'room' || id === 'back') {
      roomMode = id === 'room';
      if (roomMode) {
        player.visit('room');
        rest = false;
        say.hidden = true;
      }
      confirm = '';
      draw();
      panel.scrollTop = 0;
      return;
    }
    if (id === 'sit' || id === 'lie') {
      const kind = id === 'sit' ? 'chair' : 'bed';
      toggle(false);
      player.recline(kind, house[kind].position);
      rest = false;
      return;
    }
    if (id === 'follow' || id === 'lead') {
      if (id === 'follow') visible = !visible;
      companion.setFree(id === 'lead' ? !companion.free : false);
      rest = false;
      data = readLife();
      draw();
      return;
    }
    if (companion.free && !companion.waiting && ['pet', 'fruit', 'kibble', 'can'].includes(id))
      return;
    if (id === 'petPage') {
      toggle(false);
      player.travelTo('pet');
      return;
    }
    if (id === 'home' || id === 'tree') {
      player.visit(id);
      rest = false;
      return;
    }
    if (id === 'rest') {
      if (companion.free) companion.setFree(false);
      rest = !rest;
      draw();
      return;
    }
    if (id === 'pet') {
      rest = false;
      companion.act('pet');
      message(tr('呼唤小猫…', 'Calling your cat…'));
      return;
    }
    if (S.writeBlocked) return;
    const decorating = ['bed', 'chair', 'flip'].includes(id);
    if (decorating && id !== 'flip' && !balance().owned[id] && confirm !== id) {
      confirm = id;
      draw();
      return;
    }
    confirm = '';
    const old = S.data.pet,
      updated = decorating
        ? furnish(old, progress(S.data, S.dayKey()).flowers, id)
        : changeLife(
            { ...old, academyLife: { ...old?.academyLife, follow: visible } },
            score(),
            id,
            where,
          );
    if (!updated) return;
    busy = true;
    S.data.pet = updated;
    draw();
    let ok = false;
    try {
      ok = await S.save(true);
    } catch {
      ok = false;
    }
    if (!ok && S.data.pet === updated) S.data.pet = old;
    busy = false;
    if (opt.signal.aborted) return;
    data = readLife();
    environment();
    draw();
    if (!ok) {
      message(tr('未能保存，请重试', 'Save failed. Retry.'));
      return;
    }
    if (decorating) opt.audio.play('furniture');
    else if (id === 'pick') opt.audio.play('pick');
    else if (!['fruit', 'kibble', 'can'].includes(id)) opt.audio.play('click');
    if (decorating) {
      house.set(balance().room);
      if (id === 'flip' && house.blocked(player.position.x, player.position.z))
        player.visit('home');
      message(tr('小屋布置已保存', 'Layout saved'));
    }
    if (['fruit', 'kibble', 'can'].includes(id)) {
      rest = false;
      companion.act('eat');
      message(tr('喂食成功 · 好感 ', 'Fed · Bond ') + data.affection);
    }
    if (id === 'pick') message(tr('知识果 +1', 'Fruit +1'));
  };
  return (dt, solid) => {
    if (bound !== solid) {
      bound = solid;
      solid.setFurniture(house.blocked);
    }
    standButton.hidden = !host.dataset.posture;
    const spot = player.position;
    const kind =
      spot.distanceTo(house.bed.position) < spot.distanceTo(house.chair.position) ? 'bed' : 'chair';
    use.hidden =
      !!host.dataset.posture ||
      !!host.dataset.book ||
      !panel.hidden ||
      !player.active ||
      host.hasAttribute('data-menu') ||
      spot.distanceTo(house[kind].position) > 1.85;
    if (use.dataset.kind !== kind) {
      use.dataset.kind = kind;
      use.textContent = kind === 'bed' ? tr('F · 躺下', 'F · Lie down') : tr('F · 坐下', 'F · Sit');
    }
    const p = player.position;
    house.room.visible = player.active && Math.abs(p.x) < 15 && Math.abs(p.z - 60) < 14;
    const place =
      Math.hypot(p.x, p.z) < 19 ? 'tree' : Math.hypot(p.x + 1.95, p.z - 60.65) < 3.6 ? 'home' : '';
    if (place !== 'home') rest = false;
    if (host.dataset.book || host.hasAttribute('data-menu') || !player.active) {
      if (!panel.hidden) toggle(false);
    }
    const current = [score(), Math.floor(Date.now() / 60000), place].join('/');
    if (current !== stamp && !busy) {
      where = place;
      stamp = current;
      data = readLife();
      environment();
      if (!panel.hidden) draw();
    }
    decor.visible = player.active && p.distanceTo(decor.position) < 15;
    const wasWaiting = companion.waiting;
    const mood = companion.animate(dt, player, solid, data, calm.matches, rest);
    if (wasWaiting !== companion.waiting) {
      if (!panel.hidden && !busy && !roomMode) draw();
      if (companion.waiting && panel.hidden && player.active && !host.dataset.book)
        message(tr('小猫坐下了 · 按 P 互动', 'Your cat is waiting · P to interact'));
    }
    const info = panel.querySelector('[data-cat-info]');
    if (!panel.hidden && info) {
      const text = !visible
        ? ''
        : companion.free
          ? companion.waiting
            ? tr('小猫在等你，可以摸摸或喂食', 'Ready for a pat or food')
            : tr(
                `中央岛南侧 · 相距 ${companion.distance.toFixed(1)} 米，靠近互动`,
                `South lawn · ${companion.distance.toFixed(1)} m away`,
              )
          : tr('正在跟随 · 本次有效', 'Following this visit');
      if (info.textContent !== text) info.textContent = text;
    }
    if (host.dataset.catMode !== (companion.free ? 'free' : 'follow'))
      host.dataset.catMode = companion.free ? 'free' : 'follow';
    if (mood !== last) {
      const dx = companion.position.x - p.x,
        dz = companion.position.z - p.z;
      const pan = Math.max(
        -0.85,
        Math.min(0.85, (dx * Math.cos(player.heading) - dz * Math.sin(player.heading)) * 0.42),
      );
      if (visible && player.active && Math.hypot(dx, dz) < 4 && !host.dataset.book) {
        if (mood === 'sit' && last !== 'pet' && last !== 'eat') opt.audio.play('cat', 0.58, pan);
        if (mood === 'pet' || mood === 'eat')
          opt.audio.play(mood === 'pet' ? 'purr' : 'eat', 1, pan);
      }
      if (mood === 'pet') message(tr('小猫靠过来蹭了蹭你', 'Your cat nuzzles you'));
      last = mood;
      host.dataset.cat = mood;
      const text = panel.querySelector('[data-mood]');
      if (text) text.textContent = actions[mood];
    }
  };
}
