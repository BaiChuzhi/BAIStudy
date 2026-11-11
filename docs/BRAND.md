# 品牌规范 · BAIStudy

> "一本书、一支笔、一朵玫瑰" —— 书是内容，笔是记录，玫瑰是每天长出来的那点东西。

---

## 1. 构成

| 元素 | 说明 | 文件 |
| --- | --- | --- |
| **App 图标（日间）** | 圆角方砖，暖白到浅蓝的玻璃质感，砖内 **"BAi"** 三个字压在摊开的书页上，右下角一朵粉玫瑰 | `assets/brand/png/icon-*.png` |
| **App 图标（夜间）** | 同一幅画，换成深藏青砖 + 白色字；玻璃高光换成月光 | `assets/brand/png/icon-night-*.png` |
| **字标** | 几何无衬线 "BAIStudy"，深藏青 `#1B2438`，字距略收紧，单行 | `assets/brand/png/lockup.png` |
| **横版组合** | 只有字标（图标单独使用时已经是完整徽标） | 同上 |
| **竖版组合** | 图标在上、字标在下，用于 Hub 页头与欢迎页 | `assets/brand/png/lockup-stacked.png` |

命名读法：`BAI` 大写 + `Study` 词首大写，整体不拆分、不加空格、不写成 "Bai Study"。
图标里的 `BAi` 是同一套字母的**图形化**写法（i 的圆点兼作花苞），不是新的拼写。

### 为什么是一对，而不是一个加滤镜

日间和夜间是**两幅画**：底色、书页亮度、字母的明暗关系都不同。
把日间图标用 CSS `filter` 压暗，得到的是"脏白砖"，不是夜间图标 ——
所以主题切换是**换文件**，不是调色（见 §5）。

---

## 2. 色板

| 名称 | 色值 | 用途 |
| --- | --- | --- |
| Tile Cream | `#F9F5F2` | 日间砖渐变起点（暖白，最亮处） |
| Tile Sky | `#BDDAF8` | 日间砖渐变终点（浅蓝，右下） |
| Tile Navy | `#122F5A` | 夜间砖渐变起点（右上） |
| Tile Navy Light | `#2B4C78` | 夜间砖渐变终点（左下） |
| Book Blue | `#5698D9` / `#82B2DD` | 书页（日 / 夜） |
| Letter Ice | `#9BC0EC` | 日间 "BAi" 的冰蓝字身 + 白色高光 |
| Letter Snow | `#F5F5F7` | 夜间 "BAi" 的白字 |
| Rose Blush | `#E3B8BA` | 玫瑰花瓣，全图唯一暖色 |
| Wordmark Ink | `#1B2438` | 字标颜色 |
| Paper | `#F6F5F2` | 界面底色（沿用应用设计系统） |
| Ink | `#1C1D20` | 主文字 |

规则：
- 图标里只有**蓝 + 白 + 一点粉**：粉只在玫瑰上，面积不超过图标的 5%，是"每天长一点"的唯一暖色；
- 渐变只给砖底和书页，不给字标、按钮或正文加渐变；
- 日间图标**不要**描深色边，夜间图标**不要**描白色边 —— 砖本身自带柔和的高光边，描边会同时破坏两层质感。

---

## 3. 素材清单

| 文件 | 尺寸 | 用途 |
| --- | --- | --- |
| `assets/brand/png/icon-16.png` | 16² | 标题栏、托盘（专用紧裁版） |
| `icon-24 / 32 / 48 / 64` | 24²–64² | 侧边栏、列表、系统对话框 |
| `icon-128 / 256 / 512 / 1024` | 128²–1024² | 关于页、商店图、文档插图 |
| `icon-night-16 … icon-night-1024` | 同上 | 上面每一项的夜间版本，一一对应 |
| `assets/img/icon.ico` / `icon-night.ico` | 16–256（PNG in ICO） | Windows 窗口 / 任务栏 / 快捷方式 |
| `assets/brand/png/lockup.png` | 963×273 | 字标：README、文档头图 |
| `assets/brand/png/lockup-stacked.png` | 720×508 | 竖版组合：欢迎页、Hub 页头 |
| `assets/img/_brand/icon-{day,night}-source.png` | 384² | 生成原图（保留，用于重新导出） |

> 快捷方式与安装包只认一份 `.ico`，用的是**日间**那套：桌面/开始菜单里它是静止的，
> 没有"跟随主题"的语境。跟随主题的是运行中的窗口（§5）。

---

## 4. 尺寸与间距

| 场景 | 尺寸 | 说明 |
| --- | --- | --- |
| Windows 图标 | 16 / 24 / 32 / 48 / 256 | `.ico` 内含 7 档，系统自动选 |
| 标题栏 | 16 px | 只用图标，不加文字 |
| 侧边栏 | 34 px | 图标 + 文字 "BAIStudy" |
| 欢迎卡片 | 52 px | 图标独立摆放，不套白底方框 |
| Hub 页头 | 118 px 宽（竖版组合） | 右侧留白 ≥ 24 px |

- **最小尺寸**：图标 16 px，字标 96 px 宽，竖版组合 64 px 宽；再小请只用图标。
- **清晰空间**：四周留白 ≥ 标记高度的 25%，任何文字、边框都不得进入该区域。
- 16/24 px 的图标由"紧裁版"生成（去掉砖外留白），否则小尺寸下砖边会被窗口边框吃掉一半。
- 侧边栏文字是 8 个字符，排布以 `letter-spacing: .01em` 为基准；容器变窄时优先缩字号，不要压字距。

---

## 5. 深浅色用法

图标**跟随应用主题**，不是跟随系统主题 —— 应用里可以手动选浅色/深色，图标必须跟的是那一个。

- 渲染层：任何 `<img>` 只要同时给出 `data-mark-day` 与 `data-mark-night` 两个地址，就会在
  主题变更时被 `App.applyBrandIcon()` 换掉 `src`（挂在 `prefs:applied` 事件上，和壁纸同一拍）。
- 主进程：窗口是无边框的，但任务栏与 Alt-Tab 取的是窗口图标，所以主题解析后由渲染层
  通过 `win:icon` 转发一次，主进程只负责换文件（见 `docs/contracts/ipc-contract.yaml`）。

```html
<!-- 侧边栏 / 欢迎卡片都这么写 -->
<img src="../assets/brand/png/icon-64.png"
     data-mark-day="../assets/brand/png/icon-64.png"
     data-mark-night="../assets/brand/png/icon-night-64.png" alt="" />
```

- ✅ 日间界面用 `icon-*`，深色界面用 `icon-night-*`；
- ✅ 字标是深藏青，深色底上仍要提亮，否则会融进背景：

```css
[data-theme='dark'] .hub__brand {
  filter: brightness(1.9) saturate(0.95) drop-shadow(0 12px 26px rgba(0, 0, 0, 0.5));
}
```

- ✗ 不要在深色底上给字标加白色描边或白底卡片；
- ✗ 不要用 `filter: invert()` / `brightness(.4)` 把日间图标"变成"夜间图标。

---

## 6. 禁止事项

- ✗ 拉伸、压扁、旋转图标或字标；
- ✗ 给砖加描边、外发光或第二种投影（原图的高光边已经在那儿了）；
- ✗ 用滤镜把日间图标压成夜间图标（§1：那是两幅画）；
- ✗ 把横版组合塞进小尺寸位置（16–32 px）；
- ✗ 在图标上再叠文字或数字（"BAi" 已经在砖内）；
- ✗ 用截图或压缩后的社交图代替源 PNG。

---

## 7. 重新生成 / 重新导出

素材由图像生成模型产出，再用**纯 Node** 管线处理成全套尺寸：

```bash
node tools/build-brand.js      # 不需要 Electron，不需要 native 依赖
```

输入（生成原图，保留在 `assets/img/_brand/`）：

- `icon-day-source.png` — 384²，白底 + 浅色圆角砖 + "BAi" / 书 / 玫瑰
- `icon-night-source.png` — 384²，白底 + 藏青圆角砖，同一幅画
- `wordmark-source.png` — 1536×1024，白底单行 "BAIStudy"

管线做的事（`tools/build-brand.js` + `tools/lib/png.js`）：

1. **抠砖**：图标用**几何遮罩**（砖自己的圆角矩形 + 抗锯齿）而不是抠白底 —— 日间砖本身就接近
   纸白，`keyWhite` 会把砖一起吃掉。边缘像素的颜色取自内侧约 2 px，避免白底混进来形成浅色描边；
2. **去水印**：生成模型在右下角写"AI 生成"。两张图的水印都落在**砖外**的白纸上，遮罩连同白纸
   一起去掉，不需要修补画面（字标那张的角落是空纸，仍然用 `erase` 直接清掉）；
3. **去碎屑**：字标清除与主体不相连的孤立小块（`dropSpecks`）；
4. **归一化**：裁到砖边界后重新留 2.5% 呼吸位，保证各尺寸视觉重量一致，日夜两张同尺寸对齐；
5. **导出**：日/夜各 16–1024 九档 PNG、PNG-in-ICO（16–256）、横版 / 竖版组合。

遮罩矩形是按 384² 原图**手测**的（`ICONS[].tile`）：两张砖的高光边很软，自动找边会落在光晕上，
图标就会偏一两像素。重新生成原图后需要重新量这四个数（左右上下 + 圆角半径）。

### 生成时使用的提示词（换风格时改这里）

```
日间图标：Glassmorphism app icon, rounded square tile on pure white, cream to pale sky-blue
         gradient, three letters "BAi" embossed in ice blue over an open book with soft blue
         pages, one small pink rose in the bottom-right corner, soft studio light, no text
         besides the letters, no watermark

夜间图标：same composition, tile in deep navy #122F5A → #2B4C78, letters in white with a
         moonlit rim, book pages in cool blue, the same small pink rose, no watermark

字标：Minimal logo wordmark on pure white, exact text "BAIStudy"
     (capital B, A, I, S + lowercase tudy), modern geometric sans-serif,
     semi-bold, tight tracking, dark navy #0E1A2F, single line, no icon
```

> 拼写风险：生成模型写长单词会串字母。**每次重新生成后必须逐字核对**（本轮已核对为
> `BAIStudy` / 砖内为图形化的 `BAi`）；若模型持续写错，退回用字体渲染（Segoe UI Semibold +
> 负字距）出字标，图案仍用生成模型。
