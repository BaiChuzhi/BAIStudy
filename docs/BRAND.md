# 品牌规范 · Luma Study

> "一株会发光的幼苗" —— 学习不是灌输，而是每天长一点。

---

## 1. 构成

| 元素 | 说明 | 文件 |
| --- | --- | --- |
| **App 图标 / 标记** | 圆角方砖（squircle），薄荷→天蓝渐变，深青双叶幼苗 + 珊瑚色"太阳" | `assets/brand/png/icon-*.png` |
| **艺术字标** | 手写体 "Luma"，从亮薄荷渐变到深松绿，字母 m 上方一颗珊瑚点，a 的尾笔收成叶片 | `assets/brand/png/lockup.png` |
| **横版组合** | 字标 + 字距拉开的 "STUDY" 副标 | 同上 |
| **竖版组合** | 图标在上、字标在下（去掉 STUDY，保持视觉居中） | `assets/brand/png/lockup-stacked.png` |

副标 `STUDY` 使用暖灰而不是纯灰，和界面里的 `--ink-3` 属于同一色系。

---

## 2. 色板

| 名称 | 色值 | 用途 |
| --- | --- | --- |
| Beacon Mint | `#3BFF97` | 图标渐变起点（最亮处），少量高光 |
| Lagoon | `#4FCDD1` | 图标中段，青绿过渡 |
| Sky | `#5CA4FC` | 图标渐变终点 |
| Sprout Teal | `#028C6E` | 图标主体（叶、茎） |
| Deep Pine | `#07503E` | 字标渐变终点、深色底上的强调 |
| Sun Coral | `#FF895B` | 唯一暖色点缀：太阳点、强调徽标 |
| Study Grey | `#81736D` | 副标、说明文字 |
| Paper | `#F6F5F2` | 界面底色（沿用应用设计系统） |
| Ink | `#1C1D20` | 主文字 |

规则：
- 珊瑚色是**点缀**，单幅画面面积不超过 5%，否则会抢走"安静的成长感"；
- 渐变只用于图标砖与字标，不要给正文或按钮加渐变；
- 浅色界面用原色，深色界面把字标整体提亮（见第 5 节），不要另做一套配色。

---

## 3. 素材清单

| 文件 | 尺寸 | 用途 |
| --- | --- | --- |
| `assets/brand/png/icon-16.png` | 16² | 标题栏、托盘（专用紧裁版） |
| `icon-24 / 32 / 48 / 64` | 24²–64² | 侧边栏、列表、系统对话框 |
| `icon-128 / 256 / 512 / 1024` | 128²–1024² | 关于页、商店图、文档插图 |
| `assets/img/icon.ico` | 16–256（PNG in ICO） | Windows 窗口 / 任务栏 / 快捷方式 |
| `assets/brand/png/lockup.png` | 1260×625 | 横版组合：README、启动图、宽版头图 |
| `assets/brand/png/lockup-stacked.png` | 720×603 | 竖版组合：欢迎页、Hub 页头 |
| `assets/img/_brand/*-source.png` | 1024² / 1536×1024 | 生成原图（保留，用于重新导出） |

---

## 4. 尺寸与间距

| 场景 | 尺寸 | 说明 |
| --- | --- | --- |
| Windows 图标 | 16 / 24 / 32 / 48 / 256 | `.ico` 内含 7 档，系统自动选 |
| 标题栏 | 16 px | 只用图标，不加文字 |
| 侧边栏 | 34 px | 图标 + 文字 "Luma" + 一句话 tagline |
| 欢迎卡片 | 52 px | 图标独立摆放，不套白底方框 |
| Hub 页头 | 118 px 宽（竖版组合） | 右侧留白 ≥ 24 px |

- **最小尺寸**：图标 16 px，横版组合 96 px 宽，竖版组合 64 px 宽；再小请只用图标。
- **清晰空间**：四周留白 ≥ 标记高度的 25%，任何文字、边框都不得进入该区域。
- 16/24 px 的图标由"紧裁版"生成（去掉砖外留白），否则幼苗在窗格里会糊成一团。

---

## 5. 深浅色用法

- 浅色界面（默认）：直接用 PNG，`opacity: 1`；
- 深色界面：图标可直接用；**字标必须提亮**，否则深松绿会融进背景：

```css
[data-theme='dark'] .hub__brand {
  filter: brightness(1.62) saturate(0.92) drop-shadow(0 12px 26px rgba(0, 0, 0, .5));
}
```

- 不要在深色底上给字标加白色描边或白底卡片——会破坏渐变。

---

## 6. 禁止事项

- ✗ 拉伸、压扁、旋转图标或字标；
- ✗ 改色（例如把珊瑚点换成蓝色）、加描边、加投影以外的小特效；
- ✗ 把横版组合塞进小尺寸位置（16–32 px）；
- ✗ 在图标上叠加文字或数字；
- ✗ 用截图或压缩后的社交图代替源 PNG。

---

## 7. 重新生成 / 重新导出

素材由图像生成模型产出，再用**纯 Node** 管线处理成全套尺寸：

```bash
node tools/build-brand.js      # 不需要 Electron，不需要 native 依赖
```

输入（生成原图，保留在 `assets/img/_brand/`）：

- `icon-source.png` — 1024²，砖 + 幼苗，白底
- `wordmark-source.png` — 1536×1024，手写 "Luma" + "STUDY"，**棋盘格假透明底**

管线做的事（`tools/build-brand.js` + `tools/lib/png.js`）：

1. **去白底**：`keyWhite` 按亮度阈值抠底，保留抗锯齿边缘；
2. **去水印**：图标右下角的水印落在平滑渐变上 → 用周围像素做最小二乘平面拟合回填（`fillPlane`），再恢复原始 alpha 保住圆角轮廓；
3. **去棋盘格**：字标的"透明"背景实际被烘焙成了灰白棋盘 → 按"浅色 + 低饱和"判定为背景一键抠除（`keyLightNeutral`），水印一并消失；
4. **去碎屑**：清除与主体不相连的孤立小块（`dropSpecks`）；
5. **归一化**：裁到内容边界后重新留 2.5% 呼吸位，保证各尺寸视觉重量一致；
6. **导出**：16–1024 九档 PNG、PNG-in-ICO（16–256）、横版/竖版组合（竖版用 `dropSmallComponents` 去掉 STUDY 行再合成）。

### 生成时使用的提示词（换风格时改这里）

```
图标：Flat vector app icon, rounded squircle tile, bright gradient mint #6FE3BE → sky #8FD0F2,
       centered minimal sprout (two bold rounded leaves, short stem) in deep teal #0E6B5B,
       one small coral-orange #FF9E6E sun dot above, no text, no outline, no shadow,
       reads clearly at 16×16

字标：Artistic hand-lettered wordmark "Luma", lowercase, soft rounded organic curves,
       gradient mint → deep teal, tiny coral dot above the m, tail of the a curls into a leaf,
       "STUDY" in small wide-tracked warm grey below, flat vector, transparent background,
       no extra words, no watermark
```

生成模型会：(a) 往右下角写水印；(b) 把"透明"渲染成棋盘格。两者都在管线里处理掉，
重新生成后直接跑 `build-brand.js` 即可，无需手工修图。
