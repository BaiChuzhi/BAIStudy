# 架构说明 · BAIStudy

> 目标：27 项学习能力共享一个内核，功能之间**不互相 import**，改一个模块不需要读别的模块。

---

## 1. 为什么这样划分

产品侧的能力清单（AI 学习、微证书、项目式学习、云端学校……）是**业务概念**，不是代码结构。
直接把 27 个功能写成 27 个页面，会得到 27 份重复的计时器、卡片渲染和存储调用。

因此分成两个正交的维度：

| 维度 | 载体 | 回答的问题 |
| --- | --- | --- |
| **能力目录**（内容数据） | `renderer/js/catalog.js` | 产品上"有什么、做到哪一步、下一步做什么" |
| **功能模块**（可执行代码） | `renderer/js/modules/*/index.js` | 代码上"谁来渲染、谁来读写数据" |

一项能力可以由**已有模块**承载（`micro` 同时覆盖"微学习"和"碎片化学习"），
也可以暂时没有模块（`module: null` → Hub 里显示规划卡片 + 路线图弹窗）。
新增能力时，先决定它是"新模块"还是"已有模块的新入口"，再动代码。

---

## 2. 分层与依赖方向

```
┌──────────────────────────────────────────────────────────┐
│ shell      app.js          路由 / 侧边导航 / 主题 / 语言 / 引导 │
├──────────────────────────────────────────────────────────┤
│ modules    home hub study courses micro focus …           │  26 个功能模块
├──────────────────────────────────────────────────────────┤
│ catalog.js                 能力目录（纯数据，不含 UI）        │
├──────────────────────────────────────────────────────────┤
│ domain     store.js  srs.js  quiz.js  programs.js           │ 业务领域
│            prefs.js  curriculum.js                          │
├──────────────────────────────────────────────────────────┤
│ core       kernel.js  i18n.js  ui.js                       │  基础设施
└──────────────────────────────────────────────────────────┘
```

依赖只能**向下**：

- `core/*` 不认识 `domain`、`catalog`、`modules`；
- `domain/*` 不碰 DOM，也不认识任何模块；
- `modules/*` 只通过 `ctx` 拿到共享服务，**不直接 new 状态、不读别的模块内部变量**；
- `app.js` 只做外壳：挂载/卸载模块、渲染导航、切换语言与主题。

`catalog.js` 是唯一允许"横跨四层"的文件，但它只导出数据与查询函数（`byId`、`byModule`、`stats`），不含任何 DOM 操作。

---

## 3. 模块契约

模块在自己的文件里同时声明元数据和实现：

```js
window.Luma.define({
  id: 'micro',              // 唯一且稳定，同时是路由 id
  group: 'learn',           // today | learn | practice | reflect | system
  surface: 'nav',           // nav | footer | hidden
  icon: 'timer',            // UI.icon 的键
  order: 20,                // 组内排序
  status: 'live',           // live | beta | soon
  phase: 1,                 // 交付阶段
  homeCard: true,           // 是否出现在首页模块宫格
  capabilities: ['micro', 'fragmented'],  // 对应 catalog 里的能力 id

  mount(el, ctx) { /* 把视图建到 el 里 */ },
  unmount() { /* 清定时器、rAF、事件监听 */ },
});
```

内核（`core/kernel.js`）只做三件事，不知道任何具体功能：

1. **注册表** `BAIStudy.define / get / list(filter)`
2. **事件总线** `BAIStudy.bus.on / off / emit`（跨模块通信的唯一通道）
3. **生命周期保证**：同一时刻只挂载一个模块，切换必先 `unmount`

`ctx` 是模块能看到的全部世界：

| 字段 | 作用 |
| --- | --- |
| `params` | 路由参数（如 `{mode:'review', deckId}`） |
| `store` | 数据模型、持久化、统计聚合 |
| `srs` | 间隔重复调度（SM-2-lite） |
| `quiz` | 出题池与选项生成 |
| `catalog` | 能力目录查询 |
| `ui` | 图标、toast、modal、时间格式化 |
| `t` | 当前语言的文案函数 |
| `go(route, params)` | 导航到另一个模块 |
| `bus` | 事件总线 |
| `programs` | 第二阶段的状态域：训练营 / 挑战 / 证书 / 项目 / 技能 / 预习包 / 混合日程 / 听力 / 情境 |
| `prefs` | 外观与各模式默认值的注册表（schema 驱动，见第 6 节） |

---

## 4. 模块清单

### 主界面（phase 1，进导航）

| id | 分组 | 状态 | 承载能力 | 职责 |
| --- | --- | --- | --- | --- |
| `home` | today | live | — | 分时问候、今日数字、模块宫格、随笔与心情、周目标 |
| `hub` | learn | live | — | 能力地图：分类 + 状态筛选、搜索、路线图弹窗 |
| `study` | learn | live | `study` | 卡片组 CRUD、间隔重复复习 |
| `micro` | learn | live | `micro`、`fragmented` | 3/5/10 分钟自评快刷 |
| `courses` | learn | live | — | 内置课程库：书库网格 + 章节阅读器（内容在 `js/content/courses/`） |
| `focus` | practice | live | — | 锁机专注（主进程权威计时） |
| `companion` | practice | beta | `ai-companion`、`ondemand` | 规则版学伴：今日计划 + 检索 |
| `stats` | reflect | live | — | 专注、掌握度、战绩 |
| `settings` | system | live | — | 语言、主题、背景、数据 |

### 第二阶段项目（phase 2，`surface: 'hidden'`，从 Hub 进入）

| id | 分组 | 承载能力 | 职责 | 关键约束 |
| --- | --- | --- | --- | --- |
| `credential` | reflect | `credential` | 掌握度 ≥ 90% 签发证书；证书墙；画布导出 PNG | 掌握度只读 Store，不手动标记 |
| `bootcamp` | practice | `bootcamp` | 7/14/30 天冲刺，每日分钟目标与打卡 | 分钟数从专注账本同步，不重复计数 |
| `challenge` | practice | `challenge` | 10 题 90 秒周挑战、速度奖励、徽章、周榜 | 榜单按 ISO 周自动重置，无定时任务 |
| `blended` | learn | `blended` | 复习段与专注段交替的当日日程 | 日程只活一天；分段按真实到期量生成 |
| `flipped` | learn | `flipped` | 预习 → 提问 → 课堂 → 收尾四步预习包 | 包内快照卡片 id，改卡组不打断 |
| `pbl` | learn | `pbl` | 项目 + 里程碑 + 复盘 | 里程碑可挂卡组，"下一步"由它推导 |
| `competency` | reflect | `competency` | 技能 ↔ 卡组映射、等级、雷达图 | 等级 = 掌握度分档，不靠自评 |
| `scenario` | practice | `scenario` | 四个情境脚本，按释义**写出**单词 | 生产型练习，与 Micro 的识别型互补 |
| `media` | learn | `media` | 系统语音播客 + 自动翻页卡片影像 | 离线 TTS；卸载即取消朗读 |
| `play` | practice | `game` | 词语花园 2.0（侧边栏位置让给课程后，只从游戏大厅第一张卡进入） | 关卡数据写死，卡池只读用户自己的卡片组 |

这十个模块不占导航位——它们共用 `practice` / `learn` / `reflect` 三个分组，
但从 Hub 的能力卡片进入，避免侧边栏堆满。`surface: 'hidden'` 就是这条边界。

### 个性化（`studio`，进导航）

| id | 分组 | 职责 |
| --- | --- | --- |
| `studio` | system | 三个标签页：外观（背景 / 强调色 / 圆角 / 密度 / 动效 / 主题）、学习方式（各模式默认值）、预设；只写 `Prefs`，不自己应用任何样式 |

### 第三阶段新范式（`surface: 'hidden'`，从 Hub 进入）

这五个模块刻意**不复用卡片的交互模式**：数据来源、界面骨架、操作动词都不同。

| id | 交互范式 | 核心机制 | 差异化动词 |
| --- | --- | --- | --- |
| `lesson` | 时间轴播放 | 章节刻度 + 自动推进 + 本地视频绑定 + **检查点主动暂停** + 笔记钉在章节上 | 播放 / 暂停 / 跳转章节 |
| `live` | 会跑的课 | 实时时钟 + 流程轨（开场→讲解→随堂测→答疑→收尾）+ 老师往白板上写词 + 纪要逐行生成 | 上课 / 下课 / 提问 |
| `import` | 向导式流水线 | 选文件/粘贴 → 解析预览 → 选转成什么 → **去重对比** → 写入并出报告；反向可导出 | 解析 / 转换 / 导出 |
| `dictation` | 只听不看的产出 | 系统语音播词（**不出示文字**）+ 逐字 diff + 重播 + 首字母提示 | 听 / 写 / 批改 |
| `contrast` | 两栏配对 | 两个近义释义 + 两个词，先点意思再点词；答错给并排对照卡 | 配对 / 对照 |

判别标准：如果一个学习方式的界面还能被描述成"一张卡 + 一个按钮"，
那它就不该是独立模块，而应该是 `study` / `micro` 的一种模式。

## 5. 边界规则（写代码时照这个查）

**必须**
- 模块之间只通过 `ctx.go` / `bus` 通信；
- 持久化只经过 `store`（它负责原子写入 + 数据结构迁移）；
- 用户输入进 DOM 前一律 `BAIStudy.esc()`（内核唯一的转义实现）；
- `unmount()` 清掉自己创建的一切副作用；
- 文案走 `t('key')`，中英文都要补；
- **state domain（`programs` / `curriculum` / `prefs`）的写操作必须用同一次 `ensure()` 取得的引用**——
  `ensure()` 会替换对象切片，下次调用后先前拿到的引用与 `Store` 脱钩（ADR-004 守护 G2）。

**禁止**
- 模块往 `window` 上挂自己的东西（旧的 `window.Views` 注册表已删除）；
- 模块直接读另一个模块的闭包变量或 DOM；
- 在请求/事件里做长任务（例如抓取、批量 IO）；
- 在模块里重复实现已有领域逻辑（出题、调度、统计都有现成的）；
- **禁止在 state domain 里新增版本号字段**——文档 schema 版本以顶层 `Store.data.version` 为唯一真相源
  （ADR-001 D3.1）；嵌套对象里的 `version` 是**子 schema 标记**，由该子域自己的迁移函数管理，
  禁止被文档迁移链读写，也禁止只是复制顶层版本号。

> 上一次重构就是把这四条落到代码里：删掉 `window.Views` 全局注册表、删掉 home 里的全局
> `escapeHtml`、把 9 份 manifest 收回各自模块作用域。
> 存档的容错协议（损坏不静默、备份轮转、恢复出口）见 `docs/decisions/ADR-001-storage-versioned-migration.md`，
> 主进程 <-> 渲染进程的 IPC 契约见 `docs/contracts/ipc-contract.yaml`。

---

## 6. 两个数据注册表

### 6.1 能力目录（catalog.js）

`catalog.js` 每条记录：

```js
{
  id: 'credential', cat: 'model', icon: 'medal', module: 'credential',
  status: 'live', phase: 2,
  zh: { t: '微证书 / 纳米证书', d: '…', plan: ['…', '…', '…'] },
  en: { t: 'Micro-credentials', d: '…', plan: ['…', '…', '…'] },
}
```

- `status: 'live'` → Hub 卡片直接跳转 `module`；
- `status: 'beta'` → 同上，但带 Beta 徽标（当前是 `companion`）；
- `status: 'soon'` → 卡片静态，点击打开**路线图弹窗**：阶段、所属分类、3 条实现计划，
  并在有重叠能力时给一个"今天就能用"的跳转；
- `phase` 是给用户看的排序承诺，不是代码开关。

双语内容写在数据里而不是 i18n 字典里：这些是**内容**，不是界面文案。
Hub 顶部的「全部 / 可用 / 规划中」筛选也由这份目录统计。

### 6.2 偏好注册表（prefs.js）

所有"可自定义"的东西集中在一个 schema 里，`Studio` 页面按 schema 渲染控件，
模块用 `Prefs.mod(id, key)` 读取——**UI 与读取方永远看同一份定义**，加一个开关只改一行数据：

```js
MODULES.challenge = {
  icon: 'target', label: 'module.challenge',
  items: [
    { key: 'length',  type: 'choice', def: 10, options: [5, 10, 15] },
    { key: 'seconds', type: 'choice', def: 90, options: [60, 90, 120] },
    { key: 'bonus',   type: 'toggle', def: true },
  ],
};
```

外观走 CSS 变量而不是重新渲染：`Prefs.apply()` 从一个基础色推导出整套 token
（`--bg / --surface* / --accent / --accent-strong / --sage* / --r-*`）写到 `<html>` 上，
浅色与深色各算一遍，所以换背景色不会塌掉卡片对比度。主题切换因此也收归 `Prefs`，
`app.applyTheme()` 只是转发。存量为旧存档保留了 `settings.theme` 的回退。

当前可自定义项：
- 外观：背景色（6 预设 + 任意色值）、强调色（6 预设 + 任意色值）、圆角三档、密度两档、动效两档、主题；
- 模式默认值：微学习（时长 / 选项数）、周挑战（题数 / 限时 / 选项数 / 速度奖励）、
  训练营（天数 / 每日目标）、混合式（专注段时长 / 轮数）、翻转课堂（每包卡片数）、
  听学（默认形式 / 语速 / 翻页间隔）、情境（首字母提示 / 严格拼写）、
  微证书（签发门槛）、技能（默认目标）；
- 预设：四个"场景"一键同时改背景、强调色、圆角与密度。

## 7. 阶段计划

### 第一阶段（核心，已交付）

微学习 / 碎片化学习（`micro`）、游戏化学习（`play`）、AI 学伴与按需学习（`companion`，beta）
+ 横切的卡片复习、专注、进度、设置、能力地图、首页。

### 第二阶段（已交付，9 项）

| 能力 | 模块 | 一句话实现 |
| --- | --- | --- |
| 模拟 / 情境学习 | `scenario` | 四个场景脚本，按释义写出词，错词回复习队列 |
| 播客 / 视频学习 | `media` | 系统 TTS 播客 + 自动翻页卡片影像，离线可用 |
| 混合式学习 | `blended` | 按到期量生成"复习 → 专注"交替日程 |
| 翻转课堂 | `flipped` | 预习包四步：预习 → 提问 → 课堂 → 收尾 |
| 微证书 / 纳米证书 | `credential` | 90% 掌握度签发，画布生成可保存的 PNG |
| 训练营 | `bootcamp` | 7/14/30 天冲刺，分钟数取自专注账本 |
| 项目式学习 | `pbl` | 项目 + 里程碑 + 复盘，里程碑可挂卡组 |
| 基于挑战的学习 | `challenge` | 每周 10 题 / 90 秒，速度奖励与徽章 |
| 技能本位学习 | `competency` | 技能 ↔ 卡组，等级与雷达随掌握度更新 |

九项共享 `domain/programs.js`（一个状态域、一套默认值与合并规则），
因此新增一项这类"项目型"能力只需要写 UI，不需要再碰存储。

### 第三阶段（5 项已交付 + 4 项升级）

| 能力 | 模块 | 一句话实现 |
| --- | --- | --- |
| 视频演示课 | `lesson` | 章节 / 检查点 / 时间轴笔记；可绑定本地视频 |
| 动态实时课堂 | `live` | 实时时钟 + 流程轨 + 白板 + 随堂测 + 答疑 + 课堂笔记导出 |
| 自定义课堂内容导入 | `import` | 讲义 / 词表 → 卡片与课时；支持去重与反向导出 |
| 听写与跟读 | `dictation` | 只出声不显示，逐字批改，近似写法标黄 |
| 对比辨析 | `contrast` | 近义配对板，答错给对照卡，易混对自动收录 |

外加 `ai-classroom` 从 `soon` 升级为 `beta`——本地课堂（`live`）就是它的第一版实现，
路线图里剩下的是"接入大模型主持"与"同学角色"。

**仍为规划中（8 项）**：`immersive` VR/AR/XR · `mooc` · `inquiry` 探究式 ·
`community` 社群驱动 · `mentor` 导师制 · `lifelong` 终身成长 · `informal` 非正式学习 ·
`cloud-school` 云端学校

这些多数需要云端账号、内容市场或 WebXR，属于生态级能力。

新增一个状态域 `domain/curriculum.js`：讲义解析、课程、课时、笔记、课堂记录、易混本。
它与 `programs.js` 的区别是——`programs` 存"学习项目"（训练营、证书），
`curriculum` 存"学习材料"（讲义、课程、课堂记录）。

## 8. 新增一个模块

1. 在 `catalog.js` 里把对应能力的 `status` 改为 `live`/`beta`，填 `module: '<新 id>'`；
2. 新建 `renderer/js/modules/<id>/index.js`，只写 `mount` / `unmount`；
3. 在 `renderer/index.html` 的脚本列表里按字母位置加一行；
4. 补 i18n：`nav.<id>`、`module.<id>`、`module.<id>Desc`；
5. 写一条 e2e 断言（注册表数量、导航项、关键交互），跑 `test/e2e-modules.js`。

删除模块就是反向操作：从 `html` 移除脚本、删目录、把能力退回 `soon`。
内核、外壳、其它模块都不用改。

---

## 9. 测试矩阵

| 脚本 | 覆盖 |
| --- | --- |
| `test/smoke.js` | 逐页截图 + console 错误汇总（当前 0） |
| `test/e2e-modules.js` | 内核注册表（24 模块）、导航分组、Hub 27 卡片 / 5 分类 / 状态筛选、路线图弹窗、微学习会话、学伴检索、中英切换、快速切换（32 条断言） |
| `test/e2e-programs.js` | 第二阶段九项：证书签发与画布导出、训练营同步、挑战计分与周榜、混合日程完成、翻转四步、项目里程碑、技能晋级、情境全对、播客/影像播放（42 条断言） |
| `test/e2e-studio.js` | 个性化：背景 / 强调色 token 与按钮重绘、圆角 / 密度 / 动效、深色推导、模式默认值落库且被模块真实读取、预设一键应用、重置、双语（27 条断言） |
| `test/e2e-modes.js` | 第三阶段五项：讲义导入与去重、导出、演示课生成与检查点、课堂流程与随堂测、听写三档批改（对/近/错）与逐字对齐、对比配对与易混本（49 条断言） |
| `test/e2e-game.js` | 词语花园：地图、对局、Fever、道具、结算、满分校验（36 条断言） |
| `test/e2e-focus.js` | 真实 kiosk 锁定、计时、关闭拦截、放弃释放 |
| `test/e2e-features.js` | 自定义背景、媒体暂停、自由时长 |

约定：**不 mock 服务层**，直接起真实窗口跑；截图前强制一次重绘，
避免合成层残留导致"DOM 已隐藏、截图还在"的假失败。

---

## 10. 已知边界

- 专注锁机只能"尽力"拦截快捷键，Ctrl+Alt+Del 等系统级组合属于操作系统安全边界；
- 学伴是规则版（计划 + 检索），不是大模型；真对话在 `ai-companion` 的路线图里；
- 所有数据只在本地（`%APPDATA%/BAIStudy/luma-data.json`），社群/导师/云端学校需要账号体系；
- 第二阶段的"项目型"状态统一挂在 `Store.data.programs` 下，删除某个模块不会污染其它模块的切片；
- 播客依赖系统语音：没有可用语音时自动降级为卡片影像，不阻塞流程；
- 自定义背景色推导的是色板 token；如果同时设置了自定义壁纸图片，图片会盖住底色，属预期行为；
- 强调色同时驱动主按钮（取"加深版"以保对比度）、选中 chip、进度条与选区高亮；
- 品牌素材是栅格图（1024² 主图 + 多尺寸导出），改形需要重新生成，见 `docs/BRAND.md`；
- 实时课堂的老师是**本地规则引擎**，只认识你卡片里的词，界面上明说这一点，不假装是大模型；
- 导入解析目前覆盖 Markdown / 纯文本 / CSV / TSV / JSON，PDF 与 Word 在路线图里；
- 视频演示课不内置播放器内核，用 `<video>` 播本地文件，演示课（无文件）走 TTS 朗读 + 章节推进；
- 听写与播客都依赖系统语音：没有可用语音时自动降级，不阻塞流程；
- **存档损坏的容错依赖主进程协议**：损坏时不再静默回出厂种子，而是从备份恢复
  或明确报错并保留损坏文件，详见 `docs/decisions/ADR-001-storage-versioned-migration.md`；
  ADR 决策与当前实现的逐条差异见 `docs/decisions/DEVIATIONS.md`；
- **`programs.ensure()` 是"读时写"**：`programs` / `curriculum` 的 getter 会重写 `Store` 里的对象切片，
  本轮列为已知边界不重构，改法（`materialize()` / `read()` 拆分）见 `docs/decisions/ADR-004-state-domain-ensure-side-effects.md`；
- **顶层 `Store.data.version` 是存档 schema 的唯一真相源**，迁移阶梯 `MIGRATIONS` 已实现（当前 schema = 2）；
  但**版本高于程序能力的存档尚未被拒绝**（`future` 状态未落地，旧程序仍会改写新存档），
  规则与待办见 `docs/decisions/ADR-001-storage-versioned-migration.md` 与 `docs/decisions/DEVIATIONS.md`。
