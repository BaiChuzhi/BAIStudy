# 品牌规范 · BAIStudy

> "一株会发光的幼苗" —— 学习不是灌输，而是每天长一点。

---

## 1. 构成

| 元素 | 说明 | 文件 |
| --- | --- | --- |
| **App 图标 / 标记** | 圆角方砖（squircle），深藏青底 `#0E1A2F → #1A2B45` 渐变，砖内一株**金色幼苗**（细茎 + 两片对称叶 + 土丘） | `assets/brand/png/icon-*.png` |
| **字标** | 几何无衬线 "BAIStudy"，深藏青 `#1B2438`，字距略收紧，单行 | `assets/brand/png/lockup.png` |
| **横版组合** | 只有字标（图标单独使用时已经是完整徽标） | 同上 |
| **竖版组合** | 图标在上、字标在下，用于 Hub 页头与欢迎页 | `assets/brand/png/lockup-stacked.png` |

命名读法：`BAI` 大写 + `Study` 词首大写，整体不拆分、不加空格、不写成 "Bai Study"。

---

## 2. 色板

| 名称 | 色值 | 用途 |
| --- | --- | --- |
| Tile Navy | `#0E1A2F` | 图标砖底色（渐变起点），与应用深色界面同源 |
| Tile Navy Light | `#1A2B45` | 图标砖渐变终点，制造极轻微的体积感 |
| Seedling Gold | `#D4AF37` | 幼苗主体，唯一强调色 |
| Seedling Light | `#F2D98A` | 叶片高光，面积不超过幼苗的 1/4 |
| Wordmark Ink | `#1B2438` | 字标颜色 |
| Paper | `#F6F5F2` | 界面底色（沿用应用设计系统） |
| Ink | `#1C1D20` | 主文字 |

规则：
- 图标里只有**两色**（藏青 + 金），不出现第三种颜色，保证 16 px 下仍是"金苗 + 深底"的剪影；
- 金色是**强调**，字标不用金色，避免和界面里的按钮抢注意力；
- 渐变只用于图标砖，不给正文、按钮或字标加渐变。

---

## 3. 素材清单

| 文件 | 尺寸 | 用途 |
| --- | --- | --- |
| `assets/brand/png/icon-16.png` | 16² | 标题栏、托盘（专用紧裁版） |
| `icon-24 / 32 / 48 / 64` | 24²–64² | 侧边栏、列表、系统对话框 |
| `icon-128 / 256 / 512 / 1024` | 128²–1024² | 关于页、商店图、文档插图 |
| `assets/img/icon.ico` | 16–256（PNG in ICO） | Windows 窗口 / 任务栏 / 快捷方式 |
| `assets/brand/png/lockup.png` | 963×273 | 字标：README、文档头图 |
| `assets/brand/png/lockup-stacked.png` | 720×508 | 竖版组合：欢迎页、Hub 页头 |
| `assets/img/_brand/*-source.png` | 1024² / 1536×1024 | 生成原图（保留，用于重新导出） |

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
- 16/24 px 的图标由"紧裁版"生成（去掉砖外留白），否则幼苗在窗格里会糊成一团。
- 侧边栏文字从 4 个字符变成 8 个字符（Luma → BAIStudy），排布时以 `letter-spacing: .01em`
  为基准；若容器变窄，优先缩字号而不是压字距。

---

## 5. 深浅色用法

- 浅色界面（默认）：直接用 PNG，`opacity: 1`；
- 深色界面：图标自带深底，直接用；**字标是深藏青，深色底上必须提亮**，否则会融进背景：

```css
[data-theme='dark'] .hub__brand {
  filter: brightness(1.9) saturate(0.95) drop-shadow(0 12px 26px rgba(0, 0, 0, 0.5));
}
```

- 不要在深色底上给字标加白色描边或白底卡片。

---

## 6. 禁止事项

- ✗ 拉伸、压扁、旋转图标或字标；
- ✗ 改色（例如把金色幼苗换成薄荷绿）、加描边、加投影以外的小特效；
- ✗ 把横版组合塞进小尺寸位置（16–32 px）；
- ✗ 在图标上叠加文字或数字（"BAI" 已经在字标里，不要重复放进砖内）；
- ✗ 用截图或压缩后的社交图代替源 PNG。

---

## 7. 重新生成 / 重新导出

素材由图像生成模型产出，再用**纯 Node** 管线处理成全套尺寸：

```bash
node tools/build-brand.js      # 不需要 Electron，不需要 native 依赖
```

输入（生成原图，保留在 `assets/img/_brand/`）：

- `icon-source.png` — 1024²，白底 + 藏青圆角砖 + 金色幼苗
- `wordmark-source.png` — 1536×1024，白底单行 "BAIStudy"

管线做的事（`tools/build-brand.js` + `tools/lib/png.js`）：

1. **去白底**：图标用 `keyWhite` 按亮度阈值抠底；字标用 `keyLightNeutral` 按"浅色 + 低饱和"判定背景，保留抗锯齿边缘；
2. **去水印**：生成模型会在右下角写"AI 生成"角标 —— 字标那张落点在空白纸面，整块 `erase` 掉；
3. **去碎屑**：清除与主体不相连的孤立小块（`dropSpecks`）；
4. **归一化**：裁到内容边界后重新留 2.5% 呼吸位，保证各尺寸视觉重量一致；
5. **导出**：16–1024 九档 PNG、PNG-in-ICO（16–256）、横版 / 竖版组合。

### 生成时使用的提示词（换风格时改这里）

```
图标：Minimal flat vector app icon, Windows 11 squircle tile centered on pure white,
       tile #0E1A2F → #16243D subtle gradient, one golden seedling (slim stem,
       two symmetric rounded leaves) in #D4AF37, flat vector, no text, no watermark

字标：Minimal logo wordmark on pure white, exact text "BAIStudy"
       (capital B, A, I, S + lowercase tudy), modern geometric sans-serif,
       semi-bold, tight tracking, dark navy #0E1A2F, single line, no icon
```

> 拼写风险：生成模型写长单词会串字母。**每次重新生成后必须逐字核对**（本轮已核对为
> `BAIStudy`）；若模型持续写错，退回用字体渲染（Segoe UI Semibold + 负字距）出字标，
> 图案仍用生成模型。
