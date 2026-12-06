# 贡献指南 · BAIStudy

> 一株会发光的幼苗。简单学习，快乐学习。

BAIStudy 是一个 **Windows 桌面学习应用**（Electron 33 + 原生 JS，无构建工具）。
这份文档面向**要在这个仓库里改代码的人**——包括第一次来的人。

如果你只想用应用，见 [README](./README.md)。

---

## 0. 五分钟上手

```bash
git clone https://github.com/BaiChuzhi/luma-study.git
cd luma-study
npm ci                 # 用 lockfile 精确复现依赖，不要用 npm install
npm start              # 启动应用
```

要求：**Windows 10/11**（专注锁机依赖 WinRT 媒体会话与 `taskkill`）、
**Node.js >= 22.22.1**（`package.json` 的 `engines` 字段已声明）。
这个下限来自锁定的 `lint-staged@17.6.0`：提交钩子要在声明的最低版本上真的能跑，
声明一个更低的版本只会让钩子在某些机器上直接失败。CI 固定用这个版本验证。

> **重要**：仓库里有 `package-lock.json`，**必须提交**。`npm ci` 会严格按 lockfile 安装；
> `npm install` 可能把 Electron 换成另一个小版本，而本项目对 Electron 版本敏感。

---

## 1. 跑测试

测试全是 Electron 脚本（不是 Jest/Vitest），每个脚本自己拉起一个真实窗口。

```bash
npm run test:ui        # test/smoke.js         逐页截图 + console 错误汇总
npm run test:modules   # test/e2e-modules.js   内核 / 导航 / Hub / 双语
npm run test:programs  # test/e2e-programs.js  第二阶段九项能力全流程
npm run test:studio    # test/e2e-studio.js    个性化：外观 / 预设 / 模式默认值
npm run test:modes     # test/e2e-modes.js     五种新学习方式全流程
npm run test:game      # test/e2e-game.js      词语花园 2.0 全流程
npm run test:focus     # test/e2e-focus.js     真实锁机流程（kiosk / 计时 / 放弃）
npm run test:features  # test/e2e-features.js  自定义背景 / 媒体暂停 / 自由时长
```

### 1.1 跑测试前必须知道的三件事

**（1）`ELECTRON_RUN_AS_NODE` 会让 Electron 变成纯 Node。**

某些 IDE / 工具链会注入这个环境变量。Electron 一旦看到它（**哪怕值是空字符串**），
就以纯 Node 模式启动，表现为 `ipcMain is undefined`、`app is undefined`。

```bash
# Git Bash
unset ELECTRON_RUN_AS_NODE

# PowerShell
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue

# CMD（注意：CMD 的 `set VAR=` 是删除变量，不是置空）
set ELECTRON_RUN_AS_NODE=
```

> **踩坑实测**：在 Git Bash 里写 `export ELECTRON_RUN_AS_NODE=` 是**无效**的——
> 变量仍然"已定义"，Electron 依然会切成纯 Node。必须用 `unset`。

**（2）每个 e2e 必须用独立的 `--user-data-dir`，否则会抢单实例锁。**

`main.js` 在模块顶层调用 `app.requestSingleInstanceLock()`，而这个锁是**按
userData 路径**加的。默认 userData 是 `%APPDATA%\BAIStudy`，所以：

- 两个 e2e **并行**跑 → 后启动的那个拿不到锁 → `app.quit()` 立刻退出 → 报 `FAIL: no window`；
- 本机正开着 BAIStudy 时跑 e2e → 同样抢锁失败。

实测结论（2026-11-07，Electron 33.4.11）：

| 场景 | 结果 |
| --- | --- |
| 两个进程，同一个 `--user-data-dir` | 第二个 `requestSingleInstanceLock()` 返回 `false` |
| 两个进程，不同的 `--user-data-dir` | 两个都返回 `true`（锁完全隔离） |

所以跑 e2e 一律带上独立目录：

```bash
npx electron test/e2e-modules.js --user-data-dir="$(mktemp -d)/luma-modules"
```

> **注意**：现有 e2e 里那些 `app.setPath('userData', mkdtempSync(...))` 的调用
> **来得太晚**——它们在 `require('../main.js')` **之后**执行（`e2e-modules.js:15` require，
> `:19` 才 setPath），而锁在 require 的那一刻就已经用默认路径拿到了。
> 结果是：**数据目录被隔离了，单实例锁没有**。
> `--user-data-dir` 命令行开关则是在 Electron 启动早期生效的，
> 实测它能正确隔离锁（见上表）。**CI 一律用命令行开关。**

**（3）截图要丢一帧。**

`capturePage()` 只推进一帧。正确姿势是先丢一次，再等 ~280ms 取第二张；
带 CSS transition 的导航高亮在截图里也会晚一帧（真实使用无影响）。

---

## 2. 加一个功能模块

完整步骤见 [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)。骨架：

1. 在 `renderer/js/modules/<name>/index.js` 写一个 IIFE，
   里面 `window.Luma.define({ id, group, surface, title, icon, ... })`；
2. 在 `renderer/index.html` 里按依赖顺序加一行 `<script src="...">`；
3. 模块之间**不互相 import**，只用内核给的 `ctx`（`store` / `srs` / `quiz` /
   `catalog` / `programs` / `prefs` / `ui` / `t` / `go` / `bus`）；
4. 依赖方向严格单向向下：`core ← domain ← modules ← shell`；
5. 在 `renderer/js/catalog.js` 里加能力条目（`catalog.js` 是唯一的产品真相源）。

**模块契约**（`window.Luma.define` 的字段）见 `docs/ARCHITECTURE.md`。
`unmount()` 可以是空函数——那是契约的一部分，不是 bug。

---

## 3. 风格与门禁

### 3.1 现有风格（不要改）

实测全项目 15676 行 JS 风格高度统一：2 空格缩进、camelCase 标识符、单引号为主、
每个文件顶部有 JSDoc 注释块。**问题从来不是风格混乱，而是没有机器守护。**

### 3.2 eslint：存量 warn，新代码 gate

`eslint.config.js` 用的是 **ESLint 9 flat config**，所有规则都设成 `warn`：

```bash
npm run lint          # 全项目扫描，退出码恒为 0（存量告警不阻塞）
npm run lint:fix      # 可自动修复的告警（当前约 2 处）
```

**新代码是严格受 gate 的**，靠两层机制实现：

| 层 | 命令 | 作用 |
| --- | --- | --- |
| 提交前 | husky + lint-staged → `eslint --max-warnings=0 <暂存的 js>` | 你**刚写**的代码只要有一条告警就提交不了 |
| CI | `eslint --max-warnings=0 <相对 main 改动的 js>` | 合并前再拦一道 |

存量文件里的告警不会因为你没碰它就失败；但你一旦改到那一行，它就得干净。

**把某条规则升级为 error**（对所有人生效）前，请先确认存量代码在该规则下是干净的，
否则一次全量改动会淹没真正的 P0 变更。

### 3.3 prettier：格式规范当前是**建议**，不是门禁

> **状态：格式规范（prettier）当前是非阻塞的建议项，尚未成为门禁。**
> ESLint 是门禁，prettier 不是。这不是默认状态，是一次有记录的裁决。

```bash
npm run format         # 格式化整个仓库（谨慎：会产生上万行 diff）
npm run format:check   # 检查（当前会报出未格式化文件，不阻塞 CI）
```

**现状数字（2026-11-07 复测）**：`npx prettier --list-different . | wc -l` → **57 个文件**
未格式化（55 个 `.js` + `renderer/css/app.css` + `renderer/index.html`）。
这个数字会随文件增删自行变化（lint-staged 只对新增文件自动格式化，所以它只会缓慢下降），
随时可用上面的命令复测——它让"未格式化"成为**可见、可查、有据**的债，而不是隐形债务。

**为什么不直接跑一次 `--write`**：这些文件一次性重排会产生一个上万行的
无语义 diff，把 P0 的实质变更淹没在噪音里——对 code review 是灾难而不是改善。
prettier 因此由 lint-staged **只对新增文件**自动执行（见 `.lintstagedrc.mjs`），
存量文件保持原样。

**什么时候转为门禁**（按顺序，缺一不可）：

1. P0 收官；
2. 单独落一个**纯格式化**的提交（只改格式、不改任何行为），供 reviewer 单独看；
3. 从那个提交起，所有**新增或修改**的文件必须通过 `format:check`；
4. `format:check` 进入 CI 成为**硬门禁**。

在第 2 步落地之前，格式规范只是建议。

### 3.4 .editorconfig

编辑器层面的统一约定（缩进、换行、编码）。装一个 EditorConfig 插件即可。

### 3.5 换行符（重要）

`.gitattributes` 规定：仓库内统一 **LF**，但 `*.bat` / `*.cmd` 强制 **CRLF**。

> `cmd.exe` 解析 LF 结尾的 `.bat` 标签（`goto` / label）会出错，
> 所以 `Start BAIStudy.bat` 必须保持 CRLF。
> 改这两个启动脚本时**不要**用会自动转换换行的编辑器保存。

---

## 4. 提交

```
<type>(<scope>): <subject>

feat(hub): add roadmap filter for planned capabilities
fix(store): keep user data when luma-data.json fails to parse
chore(deps): pin electron to 33.4.11
docs(adr): record the single-file JSON storage decision
```

常用 type：`feat` / `fix` / `chore` / `docs` / `test` / `refactor` / `perf` / `build` / `ci`。

- 一次提交只做一件事；
- 提交信息用中文或英文都可以，但**祈使句**、**说明为什么**而不是"改了什么"；
- `main` 分支受保护，走 PR 评审。

---

## 5. 分发与回滚

```bash
npm run pack      # 免安装目录：release/win-unpacked/     （开发验证用）
npm run dist      # NSIS 安装包：release/baistudy-2.1.0-Setup.exe
```

安装包是**未签名**的：Windows SmartScreen 会弹「Windows 已保护你的电脑」，
需要点「更多信息 → 仍要运行」。详见 [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md)。

**回滚**：`main` 的每一个提交都是一个可回滚点。用户数据在
`%APPDATA%/BAIStudy/`，与安装目录无关——回滚应用版本**不会**动用户数据。

---

## 6. 仓库里已知的坑（别再踩第二遍）

这一节把散落在个人笔记里的经验固化下来。

| 坑 | 症状 | 处理 |
| --- | --- | --- |
| `ELECTRON_RUN_AS_NODE` 被注入 | `ipcMain is undefined` / `app is undefined` | 启动前 `unset`（**不是**置空） |
| `ELECTRON_RUN_AS_NODE=`（Git Bash） | 仍然报上面那个错 | 变量只要"已定义"就生效，必须 `unset` |
| Electron 主进程不往 stdout 输出 | 脚本里 `console.log` 看不到 | Windows 上 Electron 是 GUI 子系统，输出不接控制台；写文件或用 `ELECTRON_ENABLE_LOGGING=1` |
| 路径传给 electron.exe | 脚本"找不到模块" | Git Bash 的 `/tmp/...` 不会转成 Windows 路径，用 `cygpath -w` |
| 并行跑 e2e | 后一个报 `FAIL: no window` | 每个 e2e 单独的 `--user-data-dir` |
| `node_modules/electron/path.txt` 带 CRLF | Electron 启动报 ENOENT | 该文件必须**无换行**；用 PowerShell 写会带 CRLF |
| npm 装 Electron 二进制极慢 | 装了几十分钟 | 用 `%LOCALAPPDATA%/electron/Cache/` 的 zip 手动解压到 `node_modules/electron/dist` |
| 截图晚一帧 | 截到上一帧 / 合成残留 | 先丢一次 `capturePage()`，等 ~280ms 再取 |
| 背景窗口 timer 被节流 | 测试假失败（250ms 实际 1.2s） | 改成轮询等待，不要用固定 sleep |
| `app.getPath('programs')` 抛错 | 快捷方式脚本失败 | try/catch 回退到 `%APPDATA%\Microsoft\Windows\Start Menu\Programs` |
| PowerShell 禁止 COM | `New-Object -ComObject WScript.Shell` 被安全策略拦 | 用 Electron 的 `shell.writeShortcutLink()` |
| CSS `opacity` 起始帧 | 整页不可见 | 视图 / 锁屏动画只用 `transform`，不用 `opacity` |
| `color-mix()` | 老 Chromium 不支持 | 需要 Chromium 111+（Electron 33 远超） |
| WinRT 异步在 PS 5.1 | `.GetAwaiter()` 不存在 | `Add-Type -AssemblyName System.Runtime.WindowsRuntime` + 反射取 `AsTask` 泛型方法 |
| `nativeImage.createFromBitmap` 通道序 | 导出 PNG 不透明 | BGRA vs RGBA 不一致，用自写 PNG 编解码（`tools/lib/png.js`） |

---

## 7. 相关文档

| 文档 | 内容 |
| --- | --- |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | 分层、模块契约、依赖方向、如何新增模块 |
| [`docs/BRAND.md`](./docs/BRAND.md) | 色板、尺寸、禁止事项、如何重新生成品牌资源 |
| [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) | 打包、发布、未签名 exe 的影响、回滚 |
| [`docs/CI-DRAFT.md`](./docs/CI-DRAFT.md) | CI 流水线设计草稿与踩坑清单 |
| [`docs/decisions/ADR-001-*.md`](./docs/decisions/) | 存储版本化迁移 |
| [`docs/decisions/ADR-002-native-js-no-build-step.md`](./docs/decisions/ADR-002-native-js-no-build-step.md) | 为什么不用 webpack / vite |
| [`docs/decisions/ADR-003-json-file-storage.md`](./docs/decisions/ADR-003-json-file-storage.md) | 为什么不用 SQLite |
| [`docs/decisions/OPEN-DECISIONS.md`](./docs/decisions/OPEN-DECISIONS.md) | 未决决策登记册（只追加） |
| [`SECURITY.md`](./SECURITY.md) | 漏洞报告渠道 |

---

## 8. 许可

[MIT](./LICENSE) © 2026 BaiChuzhi（白初枝）。
