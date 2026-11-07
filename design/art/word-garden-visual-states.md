# 词语花园 2.0 · 视觉状态层规格（P0 零新图）

> 配套 `word-garden-art-bible.md`。**P0 不产出任何新位图**：Boss 氛围、花瓣、花带、地图、星级全部由 CSS + `UI.icon()` 完成。
> 美术圣经里的 3 张必生成图（Boss / 世界地图 / 吉祥物）整体降级到 **P2**，prompt 已在圣经 §5 备好，不阻塞工程。
> 网格说明：本文件所有类名前缀沿用 `.game-` / `.word-bubble`，设计稿里的 `.stage` = `.game-stage`。

---

## 1. 三个新图标 path（直接贴进 `renderer/js/ui.js` 的 `icons`）

现有渲染器固定为 `viewBox 0 0 24 24, fill:none, stroke:currentColor, stroke-width:1.55, linecap/linejoin:round`，以下 path 全部按此标定，与 nav 图标同族。

```js
star: '<path d="M12 3.7 14.3 9.1 20.2 9.6 15.7 13.5 17.1 19.3 12 16.2 6.9 19.3 8.3 13.5 3.8 9.6 9.7 9.1Z"/>',
starFilled: '<path fill="currentColor" d="M12 3.7 14.3 9.1 20.2 9.6 15.7 13.5 17.1 19.3 12 16.2 6.9 19.3 8.3 13.5 3.8 9.6 9.7 9.1Z"/>',
snowflake: '<path d="M12 3.4v17.2M4.6 7.7 19.4 16.3M19.4 7.7 4.6 16.3"/><path d="M12 7 10.6 4.6M12 7 13.4 4.6M12 17 10.6 19.4M12 17 13.4 19.4"/>',
```

- `star` 外接 8.6 半径、内外比 0.45（不是 0.38 的军用星，边角更软，配 1.55 描边 + round join 不会糊成一块）。15–17px 下实心/空心都能分辨。
- **不推荐 JS 切换两个名字**：18 格地图 + 结算共 60+ 个星，改 `className` 比重新渲染便宜。只用 `star`，靠 CSS 填充：

```css
.star.is-on .ic path { fill: currentColor; }
```

- `snowflake` 只给 6 臂 + 上下各一对短枝。**不要再加四对枝**——15px 下枝杈会互相粘连，反而看不出是雪花。
- 顺手送一个 `bloom`（四瓣花），花带点亮态用它比纯 CSS 拼花锐利得多，且能跟着 `scale` 弹动不失真；更关键的是结算界面「你种下了 N 朵」要用同一个图形，否则玩家链接不起"这是我刚才种的那一朵"：

```js
bloom: '<circle cx="12" cy="12" r="2.1"/><ellipse cx="12" cy="6.1" rx="2.6" ry="3.2"/><ellipse cx="12" cy="17.9" rx="2.6" ry="3.2"/><ellipse cx="6.1" cy="12" rx="3.2" ry="2.6"/><ellipse cx="17.9" cy="12" rx="3.2" ry="2.6"/>',
```

---

## 2. 视觉状态层 CSS（整段可贴到 `app.css` 的 `.game-*` 段之后）

**前置铁律**：所有动效只用**独立变换属性** `translate` / `scale` / `rotate`，不要用 `transform`。
原因：`.word-bubble:hover { transform: scale(1.04) }` 已在用 `transform`；气泡位置由 `style.left/top` 驱动（已核实 `play.js:186`），`transform` 是空闲的但会被 hover 抢走。用独立属性两者可叠加，互不覆盖。Electron 的 Chromium 全支持。

```css
/* ── 0. 金色气泡：额外机会，不是陷阱 ─────────────────── */
.word-bubble--gold {
  background: linear-gradient(135deg, #f9efdc 0%, #f1e0c2 100%);
  border-color: rgba(178, 142, 99, 0.42);
  animation: goldBreath 2.4s var(--ease) infinite;
}
.word-bubble--gold::after {              /* 星形角标 = 色盲可辨的第二编码 */
  content: ''; position: absolute; top: -6px; right: -6px; width: 9px; height: 9px;
  background: var(--sand-deep);
  clip-path: polygon(50% 0, 61% 35%, 100% 38%, 69% 60%, 79% 100%, 50% 76%, 21% 100%, 31% 60%, 0 38%, 39% 35%);
}
@keyframes goldBreath {
  0%, 100% { box-shadow: 0 8px 24px -12px rgba(30,40,32,.4), 0 0 0 0 rgba(178,142,99,.34); }
  50%      { box-shadow: 0 8px 24px -12px rgba(30,40,32,.4), 0 0 0 6px rgba(178,142,99,0); }
}

/* ── 1. 荆棘气泡：唯一的"看准"张力，但不吓人 ─────────── */
.word-bubble--thorn {
  border-radius: 6px;                    /* 14px → 6px，形状即区分 */
  background: #f6e9e3;
  border: 1.2px solid var(--clay);
  animation: thornNudge 3s ease-in-out infinite;
}
.word-bubble--thorn::after {             /* 三枚尖角，与金色星形一眼可分 */
  content: ''; position: absolute; top: -7px; right: -5px; width: 14px; height: 8px;
  background: var(--clay);
  clip-path: polygon(0 100%, 15% 0, 33% 100%, 50% 0, 67% 100%, 84% 0, 100% 100%);
}
@keyframes thornNudge {
  0%, 86%, 100% { translate: 0 0; }
  89%           { translate: -1px 0; }
  94%           { translate: 1px 0; }
}

/* ── 2. Boss 护盾：环包住词，不侵占文字 ──────────────── */
.word-bubble--shield {
  border-color: transparent;
  box-shadow: inset 0 0 0 3px rgba(91,94,100,.5), 0 8px 24px -12px rgba(30,40,32,.45);
}

/* ── 3. 冻结中 ──────────────────────────────────────── */
.word-bubble.is-frozen {
  filter: saturate(0.55);
  border-color: rgba(122,146,156,.75);
  box-shadow: inset 0 0 0 1px rgba(122,146,156,.35), 0 8px 24px -12px rgba(30,40,32,.4);
}

/* ── 4. Fever 盛开态（stage 级）───────────────────────── */
.game-stage.is-fever {
  box-shadow: var(--shadow-sm), inset 0 0 140px -50px rgba(201,169,97,.42);
}
.game-stage.is-fever::before {           /* 底部暖光，压在最底层 */
  content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none;
  background: radial-gradient(120% 90% at 50% 100%, rgba(201,169,97,.14), transparent 62%);
}
.petal--ambient {                        /* JS 建 8 个，只设 --x/--dur/--delay/--s */
  position: absolute; bottom: -16px; left: var(--x, 50%);
  width: var(--s, 9px); height: var(--s, 9px);
  background: linear-gradient(160deg, #e8dcc4, #c9a961);
  border-radius: 50% 0 50% 0;
  opacity: 0; pointer-events: none; z-index: 1;
  animation: petalDrift var(--dur, 9s) var(--delay, 0s) ease-in-out infinite;
  will-change: translate, opacity;
}
@keyframes petalDrift {
  0%   { opacity: 0;   translate: 0 0;         rotate: 0deg; }
  12%  { opacity: .75; }
  78%  { opacity: .55; }
  100% { opacity: 0;   translate: 6px -420px;  rotate: 140deg; }
}

/* ── 5. 命中开花粒子（JS 建 4–6 个，设 --dx/--dy/--rot）── */
.petal {
  position: absolute; z-index: 4; width: 8px; height: 8px; pointer-events: none;
  border-radius: 50% 0 50% 0;
  background: linear-gradient(160deg, #e8dcc4, #b28e63);
  animation: petalBurst .7s cubic-bezier(.16,1,.3,1) forwards;
}
@keyframes petalBurst {
  0%   { opacity: 0; translate: 0 0;                     scale: .4; rotate: 0deg; }
  18%  { opacity: 1; }
  100% { opacity: 0; translate: var(--dx,18px) var(--dy,-26px); scale: 1; rotate: var(--rot,90deg); }
}

/* ── 6. 底部花带：整局最大的情绪回报 ───────────────────── */
/* 格子数 = 本关目标题数（8–24），由 JS 设 --bloom-gap：>16 格时 5px，否则 8px */
.bloom-band {
  position: absolute; left: 50%; bottom: 16px; translate: -50% 0; z-index: 3;
  display: flex; gap: var(--bloom-gap, 8px); pointer-events: none;
}
.bloom-band__slot { position: relative; width: 18px; height: 18px; }
.bloom-band__slot::before {              /* 未点亮：极淡圆点 */
  content: ''; position: absolute; inset: 7px; border-radius: 50%;
  background: rgba(28,28,30,.14); transition: opacity .2s var(--ease);
}
.bloom-band__slot.is-lit::before { opacity: 0; }
.bloom-band__slot.is-lit::after {        /* 点亮：四瓣花，纯 CSS 兜底（有 bloom 图标则优先用 SVG） */
  content: ''; position: absolute; inset: 0;
  background:
    radial-gradient(circle at 50% 18%, var(--sage) 34%, transparent 35%),
    radial-gradient(circle at 50% 82%, var(--sage) 34%, transparent 35%),
    radial-gradient(circle at 18% 50%, var(--sage) 34%, transparent 35%),
    radial-gradient(circle at 82% 50%, var(--sage) 34%, transparent 35%);
  animation: bloomPop .42s cubic-bezier(.34,1.56,.64,1) both;
}
/* 金色花：三编码（色 + 外环 + 尺寸），不能只换颜色 */
.bloom-band__slot.is-fever .ic, .bloom-band__slot.is-fever::after {
  color: var(--sand-deep);
  box-shadow: 0 0 0 1.5px rgba(178,142,99,.5);
  scale: 1.06;
}
@keyframes bloomPop {
  0%   { scale: .3;  opacity: 0; }
  60%  { scale: 1.28; opacity: 1; }
  100% { scale: 1;   opacity: 1; }
}

/* ── 7. 道具条：放 HUD 行，不放左下角（见 §8.5）──────── */
/* 必须是 .game-hud 的子元素，插在 .game-hud__hearts 之前 */
.game-item-bar { display: flex; gap: 6px; margin-left: auto; }
.game-item-bar.is-hidden { display: none; }   /* 不用 :empty —— 模板缩进会让它永远失效 */
.game-hud__hearts { margin-left: 10px; }      /* 让位给 margin-left:auto 的道具条 */
.game-item-pill {
  display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px;
  border-radius: 999px; cursor: pointer;
  background: rgba(255,255,255,.72); backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,.6); box-shadow: var(--shadow-sm);
  font-size: 11px; font-weight: 600; color: var(--ink);
  transition: scale .12s var(--ease);
}
.game-item-pill:active { scale: .96; }
.game-item-pill__n { font-variant-numeric: tabular-nums; color: var(--ink-2); }

/* ── 8. Boss 关氛围 ─────────────────────────────────── */
.game-stage.is-boss .game-bg { filter: saturate(.8) brightness(.94); }
.game-stage.is-boss::after {             /* 暗角，pointer-events:none，不碰内容 */
  content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none;
  background: radial-gradient(120% 100% at 50% 50%, transparent 42%, rgba(27,39,44,.26) 100%);
}

/* ── 9. 18 关地图：一行一世界 ────────────────────────── */
.stage-map { position: absolute; inset: 0; z-index: 2; display: grid; gap: 10px; padding: 20px 22px; }
.stage-map__row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
.stage-map__cell {
  position: relative; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 5px; min-height: 78px; border-radius: 14px; cursor: pointer;
  background: rgba(255,255,255,.66); backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,.6); box-shadow: var(--shadow-sm);
  transition: scale .14s var(--ease);
}
.stage-map__cell:hover { scale: 1.03; }
.stage-map__cell.is-locked { opacity: .42; cursor: not-allowed; box-shadow: none; }
.stage-map__cell.is-locked:hover { scale: 1; }
.stage-map__cell.is-boss {
  scale: 1.06; z-index: 1;
  border-color: rgba(178,142,99,.55);
  box-shadow: 0 0 0 2px rgba(178,142,99,.22), var(--shadow-sm);
}
.stage-map__cell.is-boss::before {       /* 虚线外环 = "这不是普通关" */
  content: ''; position: absolute; inset: -6px; border-radius: 18px;
  border: 1px dashed rgba(178,142,99,.45); pointer-events: none;
}

/* ── 10. 结算星级：逐颗弹入 ─────────────────────────── */
.star-row { display: flex; gap: 8px; }
.star-row .ic { color: var(--ink-3); animation: starPop .4s cubic-bezier(.34,1.56,.64,1) both;
                animation-delay: calc(var(--i, 0) * 120ms); }
.star-row .ic.is-on { color: var(--sand-deep); }
.star-row .ic.is-on path { fill: currentColor; }
@keyframes starPop {
  0%   { scale: .4;  opacity: 0; }
  60%  { scale: 1.22; opacity: 1; }
  100% { scale: 1;   opacity: 1; }
}
```

---

## 3. 深色主题覆盖（必须单独检查，不能只靠上面那套）

```css
[data-theme='dark'] .word-bubble--gold {
  background: linear-gradient(135deg, #3a3225 0%, #4a3e2b 100%);
  border-color: rgba(214,184,146,.5);
}
[data-theme='dark'] .word-bubble--thorn { background: #3b2e2b; border-color: #c89a8c; }
[data-theme='dark'] .word-bubble--shield { box-shadow: inset 0 0 0 3px rgba(242,240,236,.35), 0 8px 24px -12px rgba(0,0,0,.55); }
[data-theme='dark'] .word-bubble.is-frozen { border-color: rgba(169,193,202,.8); }
[data-theme='dark'] .bloom-band__slot::before { background: rgba(255,255,255,.16); }
[data-theme='dark'] .stage-map__cell { background: rgba(38,41,38,.72); border-color: rgba(255,255,255,.1); }
[data-theme='dark'] .game-item-pill { background: rgba(38,41,38,.86); border-color: rgba(255,255,255,.12); }
[data-theme='dark'] .star-row .ic { color: rgba(255,255,255,.22); }
[data-theme='dark'] .star-row .ic.is-on { color: #d6b892; }
[data-theme='dark'] .game-stage.is-fever { box-shadow: var(--shadow-sm), inset 0 0 140px -50px rgba(201,169,97,.3); }
/* 暗角在暗色主题必须减半，否则和现有 .game-bg 的 brightness(.56) 叠死 */
[data-theme='dark'] .game-stage.is-boss::after {
  background: radial-gradient(120% 100% at 50% 50%, transparent 48%, rgba(11,15,17,.16) 100%);
}
/* 关键：is-boss 的 filter 选择器特异性高于 [data-theme='dark'] .game-bg，会顶掉暗色压暗，必须显式覆盖 */
[data-theme='dark'] .game-stage.is-boss .game-bg { filter: brightness(.52) saturate(.7); }
```

---

## 4. 无障碍 / reduced-motion

```css
@media (prefers-reduced-motion: reduce) {
  .petal, .petal--ambient { display: none; }
  .word-bubble--thorn { animation: none; }
  .word-bubble--gold { animation: none; }
  .bloom-band__slot.is-lit::after,
  .star-row .ic { animation: none; }
  .stage-map__cell, .game-item-pill { transition: none; }
}
```

---

## 5. 工程注意（三条实测坑）

1. **`transform` 已被占用**：`.word-bubble:hover { transform: scale(1.04) }`。荆棘抖动、花瓣飞散、星星弹入一律用 `translate` / `scale` / `rotate` 独立属性，否则 hover 会打断抖动、抖动会吃掉 hover 缩放。
2. **`filter` 的作用域**：`.game-stage.is-boss .game-bg`（只压背景）而不是 `.game-stage.is-boss`（会把气泡文字一起脱饱和）。且它特异性高于暗色主题的 `.game-bg` 规则，**必须补 §3 最后那条覆盖**，否则 Boss 关在暗色主题下会突然变亮。
3. **z-index 层级表**（当前实际）：`1` = boss 暗角 / Fever 底光 / 环境花瓣；`2` = 气泡、地图层；`3` = HUD、题面、花带；`4` = 飘分、命中花瓣、道具条；`5` = 结算遮罩。新增层请落进这张表，别再自造数值。

---

## 6. 回答你的信息层级问题

**同意"不做弹窗套弹窗"，但你的方案要改两点**：

1. **一行一世界，不是 6×3 网格**。18 关 = 3 世界 × 6（5 普通 + 1 Boss），`grid-template-columns: repeat(6,1fr)` × 3 行，行与行之间是"世界"语义。这比打散成 3×6 更符合文案，也让 Boss 格天然落在行末——强化"通了这一世界才到它"的仪式感。我已在 `.stage-map__row` 里按这个写。

2. **别让 stage 高度固定 460**。模式选择（~300px）、地图（460）、对战（460）、结算（~420）四种态共用一个固定高度会顶出滚动条或大片空白。改成 `--stage-h` 变量 + `transition: height .32s var(--ease)`，由 `data-stage-mode` 驱动。

3. **用单一状态属性管显隐**，别散落 4 套 display 逻辑：`#stage[data-stage-mode="mode|map|play|result"]`，CSS 只写 4 条 `[data-stage-mode="x"] .y { display: … }`。HUD / 题面 / 气泡层 / 花带 / 道具条 / 地图 / 结算各自挂在自己的 mode 下，一个属性切换全场，也顺手解决了"结算态还残留 HUD"这类 bug。

4. **侧栏随模式换内容、不换 DOM**：地图态 `.game-side` 显示「世界进度 / 总星数 / 距下一世界还差几星」，对战态显示「牌组 / 本局统计」。两块都渲染，用同一个 `data-stage-mode` 控制显隐——你的"参数侧栏保留在下方"没问题，只是内容要是两套。

---

## 7. 三条红线自检

| 红线 | 本方案的落实 |
|---|---|
| 低压力：无红色警报 | 荆棘用 `--clay`(#B98A72) 而非纯红；扣心不抖动、不闪屏；冻结期误点无任何负反馈；`.bloom-band` 只加不减，永不回退 |
| 可读性优先 | 花瓣层 / 暗角 / 花带全部 `pointer-events: none`；暗角只在 42% 半径外起效，不压题面；金色气泡明度封顶 `#f9efdc`（**低于**普通气泡的 `rgba(255,255,255,.9)`，绝不会比"答对高亮"更亮）；金色/荆棘都带**形状角标**做第二编码 |
| 单时钟 | 本文件零处新增倒计时类元素；Fever 光晕只做呼吸（不递减视觉）；花带是累积不是消耗；`.is-frozen` 只改滤镜不改任何时间指示 |

---

## 8. 几何换算与落地判定（v2 修订，与 design-strategist 对齐后）

### 8.1 关键：我给的是**源图百分比**，不是 stage 百分比

美术圣经里的"17%–32% / 34%–76% / 78%–93%"是**成品图 1536×938 上的百分比**。舞台只显示源图 y 159–870 这一段（711px）并映射到 460px。换算后：

| 区域 | 源图 % | → stage px | → stage % |
|---|---|---|---|
| 顶部装饰带 | 17–32% | 0–91 | 0–19.8% |
| 缓冲 | 32–34% | 91–104 | 19.8–22.5% |
| **干净区（禁 UI + 禁细节）** | **34–76%** | **104–359** | **22.5–78.0%** |
| 缓冲 | 76–78% | 359–371 | 78.0–80.5% |
| 底部装饰带 | 78–93% | 371–460 | 80.5–100% |

**结论：stage 0–91px 是图像装饰带，可以放 HUD；stage 371–460px 是装饰带，可以放控件。** 数值上两套百分比很接近，但基准不同，写代码时一律用 **stage px**。

### 8.2 落地判定必须按**底边**，不能按顶边

现状 `play.js:256`：`const floor = state.height - 26;` → 434，且比较的是 `b.y`（**顶边**）。
单行气泡高 ≈ 39px → 落地瞬间底边 = 473，**超出 460，底部被 `overflow:hidden` 裁掉 13px**（这是现存的小 bug）。

改为底边判定（`h` 在 append 后量一次存进 `state.bubbles`）：

```
const FLOOR_BOTTOM = 444;                 // 460 - 16
if (b.y + b.h >= FLOOR_BOTTOM) miss();
```

- 单行（39px）：顶边 405，底边 444 → **与 design-strategist 的 405 完全一致，速度表 ×0.905 成立**
- 双行（57px）：顶边 387，底边 444 → 自动上浮，**不会裁切、不会压住花带**
- 字号放大 150% 变三行（~76px）：顶边 368 → 同样自动适配

这是底边判定的最大价值：**落地位置与气泡高度解耦**，换行、缩放、中英混排都不需要再调参。

### 8.3 `.word-bubble` 换行修复（现存真 bug）

`white-space: nowrap` 在字号放大时会顶出右边界。加三行：

```css
.word-bubble {
  white-space: normal;
  max-width: 180px;
  overflow-wrap: anywhere;   /* 长英文单词才能断，否则溢出 */
  line-height: 1.25;
  text-align: center;
}
```

安全性已核实：`play.js:180` 是在 append 之后读 `bubble.offsetWidth`，所以 `max-width` 生效后的实际换行宽度会被正确测量，`left` 定位不会偏。而且三个生成槽位各宽 0.24×994 ≈ 238px，180px 上限留了 58px 富余。

### 8.4 花带：格子数跟随目标，点亮规则为"每次答对都长"

关卡目标从 8 题（w1-1）到 24 题（w3-5），固定 12 格在两端语义都不对。`--slots = 本关目标题数`：
- 8 格：8×18 + 7×8 = 200px
- 24 格：24×18 + 23×5 = 547px

均在 994px 宽度内，**宽度从来不是瓶颈，高度才是**。所以不要减格数，把格子做到 18px。

**点亮规则（v3 修订）**：每次答对长一朵；Fever 中答对长的是**金色花**。理由：若格数=目标题数但只有 Fever 才填，24 格关卡可能只填 6 格，一条大半空着的花带看起来像失败。每次答对都长 → 通关时整条盛开，这是"花园"隐喻真正成立的地方。

**金色花必须是三编码，不能只换颜色**（否则违反本项目「形状+颜色双编码」的可访问性约定）：
1. 色 `--sand-deep`
2. **外环** `box-shadow: 0 0 0 1.5px rgba(178,142,99,.5)` —— 18px 下唯一能辨的形状差是**轮廓**，不是瓣数
3. 尺寸 `scale: 1.06`

> 不采用"金色双瓣"：18px 尺寸下多出来的第二层花瓣会与主瓣粘连，既不可辨也让两种花看起来一样脏。**外环比双瓣在 18px 下清晰一个数量级。**

**格子底边对齐 `FLOOR_BOTTOM = 444`**，不留无意义空隙：`bottom: 16px` + 18px 高 = 426–444。弹动 `scale(1.28)` 会外溢 ±2.5px（423.5–446.5），**花带容器不得设 `overflow: hidden`**；`.game-stage` 的 `overflow:hidden` 只裁 460 以外，446.5 安全。

那 444–460 的 16px 空是有意留白：花不能贴住 stage 26px 圆角的底边。

### 8.5 最终布局（stage px）

| 元素 | 位置 | 说明 |
|---|---|---|
| HUD（含道具条） | 0–91px | 装饰带内，图像细节不干扰可读性 |
| 题面胶囊 | 58–97px | 底边落在 91–104 缓冲带，未进禁区 |
| **干净区** | **104–359px** | 只有平滑渐变，禁一切 UI 与细节 |
| 气泡落点 | 底边 444px | 单行顶边 405，双行 387 |
| 花带 | **426–444px**，居中 | 格子 18px，底边对齐落地线，弹动外溢至 446.5 |
| ~~道具条~~ | **移到 HUD 行** | 见下 |

**道具条为什么不放左下角**：气泡顶边落到 405 时底边在 444，会完整盖住 409–428 的道具 pill。这不是 z-index 能救的问题——pill 在上层挡词、在下层被误点，两头都输。**几何隔离优先于层级**。桌面端（鼠标 + F/P/H/S 键位）顶部与底部操作成本相同，放 HUD 行右侧零损失，还换来底部整条给花带。

---

## 9. 已闭环（原待确认项，均已定稿）

1. **18 关 = 3 世界 × 6（5 普通 + 1 Boss）** —— 已核 GDD §3，`repeat(6,1fr)` × 3 行成立，Boss 天然落行末。
2. **道具条隐藏用 `.is-hidden`**，不用 `:empty`（模板字符串缩进会让 `:empty` 永远失效）。已改 §2 第 7 节。
3. **`bloom` 图标加，进 P0** —— 结算「你种下了 N 朵」要与场上花带同形，是跨界面一致性锚点。
4. **花带格子数 = 本关目标题数**（8–24），不是固定 12。见 §8.4。
5. **落地按底边 `FLOOR_BOTTOM = 444`**，道具条移入 HUD 行（A 方案）。见 §8.2 / §8.5。
6. **对战态 stage 锁死 460px** → `speed × (stageH/460)` 归一化可以删掉：下落速度是 px/s，只与高度相关、与宽度无关，高度恒定即无需补偿。
