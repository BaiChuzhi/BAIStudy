# ADR-002 · 原生 JS 装配，不引入构建步骤

- **状态**：Accepted（已生效，代码即证据）
- **日期**：2026-11-07
- **决策者**：MVP 开发专家团 · 运维/架构联合
- **相关**：[ADR-001 存储版本化迁移](./ADR-001-storage-versioned-migration.md)（架构师）、[ADR-003 单文件 JSON 存储](./ADR-003-json-file-storage.md)
- **影响范围**：`renderer/index.html`、`renderer/js/**`、`tools/**`、CI 流水线、打包配置

---

## 1. 背景

Luma Study 是一个 Windows 桌面应用：Electron 33 + 渲染层 HTML/CSS/JS。

项目从第一天起就是"双击 `Start Luma Study.bat` 就能跑"的状态——没有 `build` 脚本，没有
`webpack.config.js`，没有 `vite.config.js`，没有 `node_modules` 之外的任何运行时依赖
（`node_modules` 里 63 个包全部是 `electron` 自身的传递依赖）。渲染层通过
`<script>` 标签按固定顺序装配，每个模块以 IIFE 挂载到 `window.Luma` 命名空间。

这不是"还没来得及加构建工具"，而是一个已经被验证过的工作方式。P0 阶段要做的
是把这条已有的路**加上护栏**，而不是把它换掉。

## 2. 决策

**继续使用原生 `<script>` 标签装配 + IIFE 命名空间，不引入 webpack / vite / rollup / esbuild 等任何打包器。**

具体形态保持不变：

- `renderer/index.html` 用 `<script src="...">` 按依赖顺序显式装配脚本；
- 每个模块文件是 IIFE，向 `window.Luma` 注册自己，不使用 `import` / `export`；
- 模块之间**不互相 import**，只通过内核提供的 `ctx`（store / srs / quiz / catalog / ui / bus）通信；
- 依赖方向严格单向向下：`core ← domain ← modules ← shell`。

## 3. 理由

### 3.1 `file://` 下的 ESM 限制是硬约束，不是偏好

渲染层可以直接用浏览器打开：`renderer/index.html` 双击即可运行（数据自动降级到
`localStorage`，见 ADR-003）。这是项目刻意保留的降级路径——没有 Electron 的机器上
也能看界面。

在 `file://` 协议下，`<script type="module">` 会被浏览器的 CORS 规则拒绝：
模块脚本以 CORS 模式发起请求，`file://` 源的 `Origin` 是 `null`，绝大多数浏览器
直接拒绝加载，Chrome 控制台报 `Access to script at 'file:///...' from origin
'null' has been blocked by CORS policy`。

用打包器可以把 ESM 编译成一个 IIFE bundle 来绕开这个限制，但那样"双击 HTML 就能看"
这条降级路径就没了。而这个降级路径的价值是：**任何人都能在不安装 Node、不装 Electron
的情况下看到产品长什么样**。对一个"给用户看效果"的桌面学习应用来说，这个能力值得保留。

原生 `<script>` 标签（非 module 类型）不受此限制，这正是当前方案能工作的原因。

### 3.2 零构建 = 零构建期故障面

当前安装链路只有一步：`npm install` → 拿到 `electron` 一个运行时 → 跑。

引入打包器后，链路变成：`npm install` → `npm run build` → 产物目录 → 跑。中间多出：

- 一套构建配置要维护（入口、输出、插件、兼容目标）；
- 一个构建产物目录要进 `.gitignore`、要进 `electron-builder` 的 `files` 白名单、要能被清理；
- 一套 source map / chunk / 哈希文件名策略要决定；
- 构建失败成为新的失败模式（"代码没问题但构建挂了"）；
- 开发时的心智模型从"改完刷新"变成"改完等构建"。

对一个**已经跑通 27 项能力、8 个 e2e 套件**的项目，在 P0 阶段引入一个新的失败模式，
收益为负。

### 3.3 模块边界靠约定而非编译器已经够用

webpack/vite 真正的价值之一是强制模块边界。但本项目的模块边界**不是靠 import 关系
维持的，而是靠内核契约维持的**——模块之间根本不 import，只走 `ctx`。编译器能提供的
"你 import 了不该 import 的东西"这类检查，在这里没有对应物；真正需要检查的是
"模块有没有遵守 manifest 契约"，那是 `test/e2e-modules.js` 在做的事（32 条断言）。

换句话说，引入打包器解决的是本项目**不存在的问题**，而没有解决本项目**真实存在**的问题。

### 3.4 现有代码风格已经自洽

实测全项目 18000 行 JS 风格高度统一：2 空格缩进、camelCase 标识符、单引号为主、
每个文件顶部有 JSDoc 注释块。引入 prettier 大规模重排会产生一个上万行的无意义 diff，
把 P0 阶段真正需要 review 的改动淹没掉。本项目因此采用 **prettier 只做检查不做全量重排**
的策略（见 `eslint.config.js` 与 `.prettierrc` 的说明），存量代码按 warn 处理。

## 4. 后果

### 4.1 接受的代价

| 代价 | 现状 | 是否接受 | 缓解方式 |
| --- | --- | --- | --- |
| 无法使用 npm 上的 ESM 生态包 | 渲染层零第三方依赖 | 接受 | 本项目渲染层无需第三方库；真要引入需先评估 `file://` 降级路径 |
| 全量脚本加载，无按需加载 | 24 个模块全部加载 | 接受 | 模块规模小，首屏无感知；未来若成为瓶颈，可按路由拆 `<script>` 而非引入打包器 |
| 无法 tree-shaking | — | 接受 | 渲染层代码量小，无死代码（除已清理的 `gameKeysUnused`） |
| 手工维护 `<script>` 装配顺序 | `renderer/index.html` | 接受 | 由 `test/e2e-modules.js` 覆盖；顺序写错会立刻白屏失败，不会静默劣化 |

### 4.2 引入构建步骤的触发条件

以下任一条件成立时，重新评估本 ADR：

1. 渲染层代码量超过 5 万行，或首屏加载超过 2 秒且经测量确认瓶颈在脚本解析；
2. 需要引入一个有 ESM-only 分发形态的第三方库，且愿意放弃 `file://` 降级路径；
3. 需要多入口打包（主进程 / 预加载 / 渲染层分别产出）。

届时的推荐路径是 **esbuild**（单二进制、无配置负担），而非 webpack（配置成本高）
或 vite（为浏览器 SPA 设计，Electron 主进程场景需额外适配）。

### 4.3 与打包器的关系（重要区分）

本 ADR 说的是**渲染层代码的装配方式**；`electron-builder` 打包的是**整个应用**，
把 `main.js` / `preload.js` / `renderer/` / `assets/` 打成 NSIS 安装包。

两者不冲突：`electron-builder` 的 `files` 白名单直接包含 `renderer/` 源文件，
不做任何代码转换（见 `electron-builder.yml`）。**引入 electron-builder 不等于引入构建步骤。**

## 5. 参考

- 实测记录：2026-11-07 于 Electron 33.4.11 / Node 22.22.2 上验证 `file://` 下
  非 module `<script>` 正常加载、渲染层可脱离 Electron 独立运行
- 架构分层与模块契约：[`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- 未决决策登记册：[`docs/decisions/OPEN-DECISIONS.md`](./OPEN-DECISIONS.md)
