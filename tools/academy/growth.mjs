/* global window, document */
import * as T from 'three';
import { progress, thresholds, quests, ranks, settlement } from './progress.mjs';
import { landmarks } from './landmarks.mjs';
import { receipt } from './receipt.mjs';
import paths from './paths.json';
import { orchard } from './orchard.mjs';

export function growth(scene, host, tr, labels, signal, saved) {
  let previousLevel = saved?.treeLevel,
    before = saved?.learning;
  const upgrade = landmarks(scene);
  const snapshot = () => progress(window.Store?.data, window.Store?.dayKey?.());
  const tree = orchard(scene, host, tr, signal);
  const stages = tr(
    ['初芽', '新叶', '抽枝', '繁荫', '花冠', '满树星光'],
    ['Sprout', 'Leaves', 'Branches', 'Canopy', 'Bloom', 'Starlight'],
  );
  const units = tr(
    ['已完成课时', '复习次数', '专注分钟', '获得勋章', '近期对局', '通关关卡'],
    ['Lessons finished', 'Reviews', 'Focus minutes', 'Medals', 'Recent games', 'Levels cleared'],
  );
  const panel = document.createElement('section');
  panel.className = 'sky-growth';
  panel.setAttribute('aria-label', tr('学园成长', 'Academy growth'));
  host.append(panel);
  const gems = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ toneMapped: false }),
    160,
  );
  gems.name = 'learning-lights';
  gems.frustumCulled = false;
  scene.add(gems);
  const temp = new T.Object3D();
  let model,
    key = '',
    lastCheck = 0;
  function redraw(p) {
    const { score, level, next, islands } = p;
    const base = thresholds[level - 1],
      fraction = next ? (score - base) / (next - base) : 1;
    const active = Object.values(islands).filter(Boolean).length;
    const levels = ranks(islands);
    host.dataset.buildingParts = upgrade(model, levels);
    const tiers = tr(
      ['未点亮', '晶灯', '彩旗', '门廊', '金檐', '星冠'],
      ['Unlit', 'Lights', 'Banners', 'Arch', 'Eaves', 'Crown'],
    );
    tree.update(model, p, previousLevel, stages[level - 1]);
    previousLevel = level;
    host.dataset.growth = score;
    host.dataset.treeLevel = level;
    host.dataset.litIslands = active;
    panel.innerHTML = `<header><b>LV. ${level}</b><span>${tr('知识树', 'Tree')} · ${stages[level - 1]}</span><em>${score}${next ? ' / ' + next : ''}</em></header><div class="sky-track"><i style="width:${next ? (100 * score) / next : 100}%"></i></div><div class="sky-ledger"><h3>${tr('岛屿灯火', 'Island lights')} <em>${active} / 6</em></h3>${Object.entries(
      islands,
    )
      .map(
        ([id, n], i) =>
          `<div class="sky-island" data-island="${id}" data-rank="${levels[id].level}" data-lit="${n > 0}"><span>${labels[id]} <b>Lv.${levels[id].level}</b></span><span>${units[i]} <b>${n}${levels[id].next ? ' / ' + levels[id].next : ' · MAX'}</b></span></div>`,
      )
      .join(
        '',
      )}<p>${next ? tr(`再积累 ${next - score} 点，进入「${stages[level]}」`, `Earn ${next - score} more for ${stages[level]}`) : tr('知识树已满级，成长值继续累计', 'Max level · Growth still counts')}</p><div class="sky-rules">${tr('每复习 1 次或专注 1 分钟 +1；每完成 1 个课程库课时或首次通过 1 个实验室关卡 +10。各岛有记录即亮灯。', '+1 per review or focus minute. +10 per completed course lesson or cleared lab level. Each island lights up with its first record.')}</div></div>`;
    const titles = tr(
      ['今日复习 · 次', '今日专注 · 分钟', '近 7 天专注 · 分钟'],
      ['Reviews today', 'Focus today · min', '7-day focus · min'],
    );
    const done = p.tasks.slice(0, 2).filter((q) => q.complete).length;
    host.dataset.dailyDone = done;
    host.dataset.flowers = p.flowers;
    const ledger = panel.querySelector('.sky-ledger');
    ledger.classList.add('sky-scroll');
    const tasks = document.createElement('div');
    tasks.className = 'sky-tasks';
    tasks.innerHTML =
      `<h3>${tr('每日任务', 'Daily tasks')} <em>${done} / 2</em></h3>` +
      p.tasks
        .map(
          (q, i) =>
            `${i === 2 ? `<h3>${tr('每周目标', 'Weekly goal')}</h3>` : ''}<button type="button" data-quest-route="${q.route}" data-complete="${q.complete}"><span>${titles[i]} <b>${q.done} / ${q.goal}</b></span><strong>${q.complete ? tr('已达成', 'Done') : tr('前往 →', 'Go →')}</strong></button>`,
        )
        .join('') +
      `<p>${tr(`每日每项开花 1 朵 · 累计 ${p.flowers} 朵`, `One bloom per daily goal · ${p.flowers} total`)}<br>${p.tasks[2].complete ? tr('周目标已达成 · 金环已点亮', 'Weekly halo active') : tr('达成周目标，点亮树下金环', 'Meet the weekly goal to light the halo')}</p>`;
    ledger.prepend(tasks);
    const shortcut = document.createElement('button');
    shortcut.className = 'sky-quest-toggle';
    shortcut.type = 'button';
    shortcut.textContent = tr(`每日任务 ${done}/2  ›`, `Daily tasks ${done}/2  ›`);
    shortcut.onclick = () => {
      host.querySelector('[data-ui-toggle]').click();
      host.querySelector('[data-leaf="0"]')?.click();
    };
    panel.append(shortcut);
    let index = 0;
    function gem(x, y, z, r, color) {
      temp.position.set(x, y, z);
      temp.scale.set(r, r * 1.65, r);
      temp.updateMatrix();
      gems.setMatrixAt(index, temp.matrix);
      gems.setColorAt(index++, new T.Color(color));
    }
    const crown = model.getObjectByName('crown');
    if (crown) {
      crown.material.emissive.setHex(0xffa634);
      crown.material.emissiveIntensity = (level - 1) * 0.036 + fraction * 0.021;
    }
    // Ascending wreath around the trunk. Keep the interaction path unobstructed.
    const buds = Math.min(120, score);
    for (let i = 0; i < buds; i++) {
      const a = i * 2.399963,
        r = 4.5 + 0.45 * Math.sin(i * 1.7) + Math.floor(i / 24) * 1.05;
      gem(
        Math.sin(a) * r,
        3.25 + i * 0.104 + 0.42 * Math.sin(a * 3),
        Math.cos(a) * r,
        0.094 + 0.018 * (i % 4),
        i % 3 ? 0xffdf89 : 0xfff7d5,
      );
    }
    Object.entries(islands).forEach(([id, n], i) => {
      const angle = (paths[id].azimuth * Math.PI) / 180,
        portal = model.getObjectByName('PORTAL_' + id).position;
      const color = n ? [0x93efff, 0xb9ff83, 0xceb6ff, 0xffdc8d, 0xff9c87, 0xffbf63][i] : 0x506367;
      for (const side of [-1, 1]) {
        const x = side * 1.66,
          z = -21.2;
        gem(
          x * Math.cos(angle) + z * Math.sin(angle),
          2.06,
          z * Math.cos(angle) - x * Math.sin(angle),
          0.16,
          color,
        );
        const a = portal.clone().multiplyScalar(0.95);
        gem(
          a.x + side * 1.65 * Math.cos(angle),
          portal.y + 2.46,
          a.z - side * 1.65 * Math.sin(angle),
          0.21,
          color,
        );
      }
      const button = host.querySelector(`[data-stop="${i + 2}"]`);
      button.dataset.lit = String(n > 0);
      const rank = levels[id].level;
      button.title = `Lv.${rank} · ${tiers[rank]} · ${units[i]} ${n}`;
      button.querySelector('span').textContent = labels[id] + (rank ? ' · ' + rank : '');
      panel.querySelector(`[data-island="${id}"]`).title = button.title;
      panel
        .querySelector(`[data-island="${id}"]`)
        .setAttribute('aria-label', `${labels[id]} ${button.title}`);
    });
    gems.count = index;
    gems.instanceMatrix.needsUpdate = true;
    gems.instanceColor.needsUpdate = true;
    if (before) {
      const result = settlement(before, p);
      before = null;
      if (result) receipt(host, tr, labels, result, signal, tiers);
    }
  }
  function refresh() {
    if (!model || signal.aborted) return false;
    const store = window.Store,
      p = progress(store?.data, store?.dayKey?.());
    p.tasks = quests(p, store?.weekStats?.(), store?.data?.settings?.weeklyGoalMin);
    p.picked = store?.data?.pet?.academyLife?.picked || 0;
    const stamp = JSON.stringify(p);
    if (key === stamp) return false;
    key = stamp;
    redraw(p);
    return true;
  }
  return {
    snapshot,
    bind(obj) {
      model = obj;
      key = '';
      refresh();
    },
    tick(t, dt) {
      const moving = tree.tick(dt);
      if (t - lastCheck < 3000) return moving;
      lastCheck = t;
      return refresh() || moving;
    },
  };
}
