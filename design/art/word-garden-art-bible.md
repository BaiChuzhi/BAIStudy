# 词语花园 2.0 — 美术圣经（Word Garden Art Bible）

> 定位：**一朵在书桌上安静生长的花园**。视觉永远服务"读词"这件事——背景退让、文字前置。
> 基调：ins 极简 × Windows 11 规范 × 扁平纸艺。延续 `level-1/2/3.png` 已建立的纸艺剪影语言，只做纵向加深，不做横向改风格。

---

## 0. 与现有 `level-1/2/3.png` 的关系 —— 结论：**复用，不重新生成**

| 现有图 | 内容 | 结论 | 需要的处理 |
|---|---|---|---|
| `level-1.png` | 晨雾三层丘陵，中段干净 | **直接复用**为世界 1 背景 | 仅复制为 `bg-world-1.png`（保留旧名兼容） |
| `level-2.png` | 沙丘落日，云团在中上区 | **复用，但需柔化**为世界 2 背景 | 活动中段云边缘偏"满"，叠一层 `rgba(246,245,242,0.20)` 遮罩（深色主题见 §7） |
| `level-3.png` | 夜色层叠山脊 + 星月 | **直接复用**为世界 3 背景 | 同上，复制为 `bg-world-3.png` |

三张图的构图、纸纹质感、低饱和梯度全部符合本圣经，重画只会引入风格漂移。省下的 3 张预算用于 Boss 场景、世界地图、吉祥物。
**风险**：`level-2.png` 中部云团若在 460px 舞台下落到活动区，需按 §6 加强遮罩；若柔化后仍干扰，再启用备选 Prompt P2 重出。

---

## 1. 三个世界的视觉身份

### 世界 1 · 晨露苗圃 Morning Seedbed（5 关）
- **隐喻**：种子破土 → 双叶嫩芽。玩家的词从土里冒出来。
- **色彩**：`#F6F5F2` 暖白底 / `#E8EDE5` 雾绿 / `#7C8B7E` 主调 sage / `#5F6F63` 深 sage；嫩芽强调 `#A9B98F`
- **材质与形状**：圆拱形山丘、极软横向雾带、纸纤维颗粒（≈3% 噪点）；形状**只允许圆与长弧**，禁止尖角
- **构图**：丘陵压在下 25%，上 10% 浮 1–2 片孤叶；中段完全空白
- **情绪**：清晨、安静、被保护、可以慢一点
- **动效语义**：一切「上浮 + 淡入」

### 世界 2 · 沙丘花圃 Dune Bloom（5 关）
- **隐喻**：藤蔓在干沙里蔓延、沙棘开花。词句横向铺开。
- **色彩**：`#EFE6D9` 沙 / `#D9B79A` 暖沙 / `#B28E63` 深沙 / `#EFDFDB` 玫瑰晨昏；强调 `#C98F6E`
- **材质与形状**：长横弧沙脊（层数以"少而长"为佳）、球团状云（只许出现在四角）、底部细横向色带
- **构图**：地平线在 y≈45%，云团锁左右上角，中段留空
- **情绪**：温暖、开阔、有点晒、坚持下来
- **动效语义**：一切「横向流动 + 侧向推移」

### 世界 3 · 夜冠林 Canopy Night（5 关）
- **隐喻**：树冠合拢、星落成果实。夜色里词句沉淀成树。
- **色彩**：`#1B272C` 墨蓝 / `#2F4650` 深青 / `#7A929C` sky-deep / `#DCE6DE` 月光白；强调 `#C9A961` 哑光金
- **材质与形状**：深色层叠山脊、极小星点（≤1.5px）、柔和月盘带光晕、底部 10% 雾带
- **构图**：星点只在上 15%，山脊在下 30%，月盘在左上角
- **情绪**：沉静、微神秘、收束、值得
- **动效语义**：一切「呼吸 + 极缓浮动」

---

## 2. Boss 关场景 · 巨树之心 Heartwood（世界 3 终点）
- 构图采用**门框式**：两株巨大抽象树干剪影贴在画面**最左/最右边缘**（各占宽 18–22%），中间形成一条开阔光廊。中央 55% 绝对不能有主体，Boss 的压迫感由"两侧收拢"制造，不靠中央堆料。
- 色彩：树干 `#1B272C`，光廊中心 `#2F4650 → #1B272C` 径向过渡，哑光金点缀 `#C9A961`（仅 3–6 个点，不得成片）。
- 顶部垂 3–5 片半透明叶影（`#DCE6DE` @ 8%），只在上 15%。
- 与普通关的差异靠**光廊 + 边缘压暗**，不靠换色板。

---

## 3. 吉祥物 · BAIStudy（芽灵）
- **形态**：圆润种子形身体（`#EFE6D9`）+ 顶部一片微卷嫩叶（`#7C8B7E`）。**无手脚、无嘴、无衣物、无头发**。唯一拟人元素 = 两枚极小墨点眼（`#1C1D20`，直径 ≤ 体宽 6%）。
- 用光：左上柔光，右下极浅接地阴影；纸艺哑光，无高光点。
- 用途与尺寸：结算面板/引导气泡 160–220px 位图；HUD、提示小标 24–32px 用**同构造的 SVG 简化版**（更锐利、可换色、可做呼吸动画）。
- 深色主题不做另行出图：位图外围加 `drop-shadow(0 12px 24px rgba(0,0,0,.35))` + 亮度 `1.06` 即可。

---

## 4. 资产清单表

> 生成统一 1536×1024，**裁底 86px** → 成品 1536×938。列「Prompt」对应下方编号，完整英文 prompt 在 §5，可整段复制。

| # | 资产名 / 输出文件 | 用途 | 成品尺寸 | 格式 | 透明底 | Prompt | 后期处理 |
|---|---|---|---|---|---|---|---|
| 1 | `bg-world-1.png` | 世界 1 · 5 关背景 | 1536×938 | PNG/WEBP | 否 | **复用** `level-1.png`（备选 P1） | 改名复制；转 WEBP q88 压到 ≤220KB |
| 2 | `bg-world-2.png` | 世界 2 · 5 关背景 | 1536×938 | PNG/WEBP | 否 | **复用** `level-2.png`（备选 P2） | 改名复制；CSS 叠中段柔化遮罩；WEBP q88 |
| 3 | `bg-world-3.png` | 世界 3 · 5 关背景 | 1536×938 | PNG/WEBP | 否 | **复用** `level-3.png`（备选 P3） | 改名复制；WEBP q88 |
| 4 | `bg-boss-canopy.png` | Boss 关场景 | 1536×938 | PNG/WEBP | 否 | **P4**（必生成） | cropBottom 86 → 检查中央 55% 无杂物 → WEBP q90 |
| 5 | `bg-world-map.png` | 世界地图/关卡选择背景 | 1536×938 | PNG/WEBP | 否 | **P5**（必生成） | cropBottom 86 → 路径区域降对比 → WEBP q90 |
| 6 | `mascot-sprout.png` | 吉祥物（结算/引导） | 1536×938→trim→512×512 | PNG-24 | **是** | **P6**（必生成） | cropBottom 86 → `keyWhite` 去背 → `trim(30)` → 缩到 512 与 96 两版 |
| 7 | `bg-world-1-grove.png` | 可选：世界 1 第 4–5 关变体（藤蔓更密） | 1536×938 | PNG/WEBP | 否 | **P7**（可选） | cropBottom 86 → WEBP q88 |
| 8 | `bg-world-3-dawn.png` | 可选：世界 3 通关/无尽模式"日出"变体 | 1536×938 | PNG/WEBP | 否 | **P8**（可选） | cropBottom 86 → WEBP q88 |

**必生成 3 张（4/5/6），可选 2 张（7/8），总消耗 ≤ 5 张，远低于 8 张上限。**

---

## 5. 完整英文 Prompt（可直接整段复制）

**通用负面词**（所有 prompt 末尾都接上，或填进单独 negative 栏）：
```
--no text, no letters, no typography, no logo, no watermark, no signature, no people, no faces, no hands, no animal, no 3D render, no photorealism, no glossy highlights, no plastic sheen, no lens flare, no bokeh, no neon colors, no saturated colors, no thick outlines, no black outlines, no drop shadow text, no clutter, no busy center
```

**P4 · Boss 场景**
```
Extremely minimal flat paper-cut landscape illustration, wide 3:2 landscape. A night forest heartwood seen as a framed doorway: two enormous abstract tree trunk silhouettes stand at the extreme left and extreme right edges of the frame, each about one fifth of the width, in very dark blue-green #1B272C, with soft rounded bark-like vertical bands. Between them, a wide open corridor of soft glowing gradient from #2F4650 in the middle fading to #1B272C at the edges, like quiet moonlight coming through. Three to five translucent hanging leaf shapes in pale mist #DCE6DE at eight percent opacity hang from the top edge only. Three tiny muted brass gold dots #C9A961 floating in the upper area. Strict composition rule: the entire central band of the image, roughly from 35% to 76% of the height, must stay completely empty and smooth, with no shapes, no edges, no texture details and no glow hot spots. Layered matte paper shapes, very subtle paper fibre grain, soft airbrushed gradients inside each shape, no outlines. Muted low saturation, cinematic calm, generous negative space, nothing happening in the middle.
```
**P5 · 世界地图**
```
Extremely minimal flat paper-cut panorama illustration, wide 3:2 landscape, for a level select screen. A soft garden valley seen from slightly above, with three gently blended zones flowing from left to right: a pale sage green meadow zone #E8EDE5 and #7C8B7E on the left, a warm sand dune zone #EFE6D9 and #D9B79A in the middle, a cool deep teal night zone #7A929C and #2F4650 on the right, blended with long soft gradients rather than hard borders. One pale winding path in #EFE6D9 curves from the bottom left corner to the upper right corner. A few small abstract rounded plot shapes and single leaf marks along the path. No buildings, no signs, no structures, no characters. Composition rule: the central horizontal band from 35% to 76% of the height contains only smooth gradient and the softest part of the path, with no detailed elements, no sharp edges and no small shapes. Layered matte paper shapes, subtle paper fibre grain, no outlines. Muted low saturation, serene, airy, generous negative space.
```
**P6 · 吉祥物 BAIStudy**（纯白底，后续去背）
```
A single cute but restrained mascot character in flat paper-cut vector style, centered on a plain pure white background with nothing else in the frame. The character is a small rounded seed-shaped body in warm cream #EFE6D9 with a matte paper texture and a soft sage green #7C8B7E single curled sprout leaf growing from the top. Two tiny ink black dot eyes only, each no wider than six percent of the body width, placed simply on the upper part of the body. No mouth, no arms, no legs, no clothes, no hair, no accessories, no facial expression beyond the two dots. Soft studio light from the upper left, a very subtle flat shadow directly beneath the body, floating with no ground. Full body, small in the frame with generous even margin on all sides, 3:2 landscape canvas. Very simple silhouette, readable at small size, no outlines, no glossy highlights, no gradient meshes, no 3D shading.
```
**P7 · 世界 1 变体（可选）**：在 P1 基础上加"藤蔓更密、上浮叶片更多、右侧一小丛双叶嫩芽"，其余构图规则不变。
```
Extremely minimal flat paper-cut landscape illustration, wide 3:2 landscape. Soft rolling hills in layered muted sage green tones #5F6F63 #7C8B7E #E8EDE5 on a warm off-white sky #F6F5F2, gentle horizontal mist bands between the hill layers, slightly more foreground foliage than a first stage: a small cluster of two-leaf sprouts and a few thin curling vine lines in the bottom right corner, three tiny floating single leaves near the top edge. Strict composition rule: the entire central horizontal band from 35% to 76% of the height stays completely empty smooth gradient with no shapes, no edges and no detail. Subtle paper fibre grain, soft matte blends inside each layer, no outlines. Muted low saturation, calm, quiet, generous negative space.
```
**P8 · 世界 3 日出变体（可选）**
```
Extremely minimal flat paper-cut landscape illustration, wide 3:2 landscape. Layered hill ridges in deep muted blue-green #1B272C #2F4650 #7A929C, but the sky is beginning to warm at the very bottom of the sky area: a soft muted gold glow #C9A961 rising just behind the far horizon, low in the frame. A few very small star dots only in the top twelve percent fading out. Pale mist band #DCE6DE at ten percent opacity along the base. Strict composition rule: the entire central horizontal band from 35% to 76% of the height stays completely empty smooth gradient, no shapes, no edges, no glow hot spot in the middle. Layered matte paper shapes, subtle paper fibre grain, no outlines. Muted low saturation, hopeful, quiet, generous negative space.
```
**P1/P2/P3 · 三张世界背景的备选**（仅在复用图 QA 不通过时启用）：直接用现有 `level-1/2/3.png` 的生成 prompt 复跑，风格关键词保持一致：`flat paper-cut, layered matte paper shapes, muted low saturation, no outlines, soft airbrushed gradients, generous negative space`。

---

## 6. 可读性铁律（掉落区必须让位）

**基准舞台 994×460** → 背景 cover 渲染 994×607，`background-position: center 70%` 下可见源图区为 **y 159–870 / 938**。由此得到（以成品 1536×938 计）：

| 区域 | 占比区间（y） | 允许内容 |
|---|---|---|
| 顶部装饰带 | 17% – 32% | 星点、月、云团、垂叶、1–2 片孤叶 |
| **绝对活动区（中部 55%）** | **34% – 76%** | **只有平滑渐变。禁止任何边缘、纹理细节、亮斑、云边、山脊线、星点** |
| 底部装饰带 | 78% – 93% | 山脊、沙带、前景叶、雾带 |

- 该区间在舞台宽 900–1200px 内稳定成立；低于 900px 时按比例收紧活动区，不改背景。
- 活动区相邻两层背景的明度差控制 **ΔL\* ≤ 10**；活动区内任何局部对比 **≤ 3:1**。
- 气泡本体（白胶囊）与背景必须能分离：背景活动区明度保持 **L\* 78–92**（浅色主题），气泡 `rgba(255,255,255,0.9)` + `shadow 0 8px 24px -12px` 已足够，不加描边。
- 金色气泡 / 荆棘气泡 **不得靠色相区分**：金色 = 白胶囊 + `#C9A961` 1px 环 + 右上角 8px 星形角标；荆棘 = 白胶囊 + `#A98579` 1px 环 + 右上角锯齿角标。文字永远 `--ink`，绝不染红染绿（色盲 + 高对比双保险）。
- 命中/失误状态色只作用于**胶囊底色**，不加全屏闪、不加画面震动以外的反馈。
- 命中区最小可点尺寸 44×44（气泡 `padding: 10px 18px` 已达标，但**间距须 ≥ 12px**）。
- 尊重 `prefers-reduced-motion`：关掉粒子与抖动，保留 120ms 透明度反馈。
- 系统字号放大到 125%/150% 时气泡自动换行，背景不受影响——这也是把细节赶出中段的原因之一。

---

## 7. 深色主题处理

**当前实现问题**：`filter: brightness(0.56)` + 双遮罩叠加后，中段仍偏灰亮（≈L\* 48），而深色气泡是 `#262926`（L\* 15），造成"亮底黑胶囊"的割裂感。

**修正方案（不用改图，只改 CSS）**：
1. 去掉重度 `brightness(0.56)`，改为 `filter: brightness(0.82) saturate(0.92)` —— 保留山脊层次。
2. 单层平铺遮罩 `rgba(16,18,20,0.62)`，上下边再加深：`linear-gradient(180deg, rgba(16,18,20,0.30) 0%, transparent 30%, transparent 70%, rgba(16,18,20,0.34) 100%)`。
3. 目标：活动区背景落在 **L\* 22–32**，气泡改为 `rgba(46,50,46,0.94)` + `1px rgba(255,255,255,0.14)` 边 + 文字 `--ink`（`#F1F0EC`），对比 ≈ 11:1。
4. **禁止** `hue-rotate` 改夜色 —— 会把 sage 推向黄绿；只用遮罩 + 降饱和。
5. 金色强调深色下提亮到 `#E0C07A`，荆棘边提到 `#C89A8C`，保证在 L\* 27 背景上可辨。

---

## 8. 动效基调（给工程的实现提示）

- **缓动母版**：进 `cubic-bezier(0.16,1,0.3,1)`（easeOutExpo）；出 `cubic-bezier(0.4,0,1,1)`；弹性反馈 `cubic-bezier(0.34,1.56,0.64,1)`。与现有 `--ease: cubic-bezier(0.22,0.61,0.36,1)` 并存，不覆盖。
- **命中**：120ms `scale 1 → 1.08 → 1`，同时胶囊底色转 `--sage`；飘分沿用现有 `floatUp` 0.9s，可缩到 700ms。
- **失误**：90ms 横向 shake ±4px ×2 个来回，胶囊转 `--clay`，**不加红屏闪**；血心消失用 200ms 缩放+淡化。
- **Fever**：进入 600ms 缓入（光晕半径 0→1.25 倍并呼吸 1.6s）；期间气泡下落速度视觉上不变，只加**边缘金色渐变流动**（conic 6s linear infinite）。退出 400ms 淡出，不做"啪"一下。
- **升级 / 世界切换**：900ms 背景交叉淡入（`opacity` 0.6s + 世界色遮罩 0.9s），吉祥物入场 480ms 上浮 12px。
- **粒子预算上限**：同屏存活 ≤ 40；单次命中 ≤ 8；仅命中/Fever/通关触发。**禁止**全屏白闪（最高 `rgba(255,255,255,0.12)`，80ms）。
- **屏幕抖动上限**：位移 ≤ 2px，时长 ≤ 90ms，全局限流 1 次 / 240ms。
- **背景自身**：`bg-world-*` 加 24s/轮 的 ±6px 极缓位移（`prefers-reduced-motion` 下关闭），这是"花园在呼吸"的唯一来源。

---

## 9. 素材预算与禁用元素

**生成张数**：必做 3 张（Boss / 世界地图 / 吉祥物）+ 可选 2 张 = **≤ 5 张**，硬上限 8 张。三张世界背景复用现有资产，不占预算。

**必须避免**（出图后逐张核对）：
文字 / 字母 / 数字 / 伪文字笔画 · logo · 水印（含右下角生成器水印，靠 cropBottom 86 去掉，需目检残留）· 真人及人形 · 动物 · 卡通大眼与夸张表情 · 3D 渲染感 / 玻璃质 / 塑料高光 / 金属反射 · 厚涂笔触 / 油画肌理 · 赛博霓虹 / 荧光色 / 高饱和撞色 · 镜头光晕 flare / 景深 bokeh / 颗粒噪点（除纸纤维微纹理）· 黑色描边 / 硬投影 · 中段任何物体 · 贴图化的"卡通化 UI 元素"（按钮、面板、图标位图都不要，一律 SVG/CSS）

**优先 SVG / CSS 绘制（不要出位图）**：
道具图标 冻结 / 净化 / 提示 / 护心（24×24 stroke，`currentColor`）· 星级（★ path，可半填充）· 金色/荆棘气泡的环与角标（`border` + `mask` 锯齿）· 生命心形（复用 `icon('heart')`）· 地图关卡节点（圆 + SVG 芽）· 藤蔓进度条（`stroke-dasharray`）· Fever 光晕（`radial-gradient` + `conic-gradient`）· 结算面板底（纸白 + 极轻阴影）。
**唯一例外**：吉祥物大尺寸仍用位图（需要纸纹与柔光过渡，SVG 手搓难保质感），另配 32px SVG 简化版。

---

## 10. 命名与管线约定

- 命名：`bg-world-{1|2|3}.png`、`bg-boss-canopy.png`、`bg-world-map.png`、`mascot-sprout.png`；小写-kebab，前缀`bg-`/`mascot-`；不出现空格与中文。
- 所有生成图放 `assets/img/` 原名，跑 `node tools/prepare-assets.js` 产出台身；吉祥物在该脚本 plan 中追加 `op: (img) => trim(keyWhite(img), 30)` 且 `cropBottom: 86`（**先裁底再去背**，避免水印进入 bbox）。
- 格式：背景优先 WEBP q88–90（渐变→保留 PNG 也行，但要过 pngquant；单张目标 ≤ 220KB）。吉祥物 PNG-24 + alpha，512 与 96 两版。
- 现有 `play.js` 的 `LEVELS` 数组需按世界扩展背景路径，`game-bg` 用 `background-position: center 62%`–`70%` 微调构图（Boss 取 62% 多留天空）。

---

## 假设（未经确认，按最合理推断处理）

1. 3 个世界对应现有 3 张背景（晨/沙/夜），Boss 只设 1 个、位于世界 3 末端。若 Boss 每世界各一个，本方案的 `bg-boss-canopy` 可作模板，另两个世界用遮罩+换色派生，不必重出图。
2. 每世界 5 关共用同一张背景，靠 CSS `background-position-y` 位移 + 遮罩色 + SVG 前景装饰做关卡差异，**不逐关出图**。
3. 舞台宽度按 994px 估算（侧栏 228px + 窗口 1280）。安全带结论在 900–1200px 内有效。
4. 世界 3 复用 `level-3.png` 时，它本身是"深色主题友好"的图，浅色主题下偏暗属预期（夜色关），不额外提亮。
5. 吉祥物命名为 **BAIStudy**，与产品名同源；如产品方另有命名，仅改文件名，不影响构图。
6. 道具图标的 4 种语义（冻结/净化/提示/护心）按字面实现，若玩法语义调整，图标语义随之改，形状语言不变。
