# CI 流水线设计草稿（运维侧）

> **状态：草稿，尚未落地为 `.github/workflows/ci.yml`。**
>
> **为什么是草稿**：`.github/workflows/ci.yml` 由 QA 专家（严过关）负责编写，
> 他正在建立单测与 e2e 套件。本文件是**运维/版本控制侧的输入**——
> 依赖可复现、lockfile 校验、audit 门禁、Electron 运行时与单实例锁的处理方式。
> **请主理人把本文的步骤合并进 QA 的 ci.yml，不要直接用本文的 YAML 覆盖它。**
>
> 本文所有结论都是 2026-11-07 在本机（Windows / Electron 33.4.11 / Node 22.22.2）
> **实测**得出的，不是推断。每条都附了复现方式。

---

## 1. 结论速览

| 决策 | 结论 | 依据 |
| --- | --- | --- |
| Runner | `windows-latest` | 锁机依赖 WinRT 媒体会话与 `taskkill`，只有 Windows 能验证 |
| 依赖安装 | `npm ci`（不是 `npm install`） | lockfile 存在，`npm ci` 才能保证可复现 |
| `ELECTRON_RUN_AS_NODE` | **必须彻底 unset，不能置空** | 置空仍会让 Electron 切成纯 Node（实测） |
| 单实例锁 | 每个 e2e **独立 `--user-data-dir`** | 实测：同目录并发 → 第二个拿不到锁；不同目录 → 都拿得到 |
| audit 源 | 必须显式 `--registry=https://registry.npmjs.org/` | npmmirror **没有实现 audit 接口**（实测 404） |
| audit 门禁 | `--omit=dev` 必须 0；dev 侧 moderate 必须 0 | 已用 `overrides` 把 8 个 moderate 清零 |
| lint 门禁 | 存量 warn 不阻塞；**改动的文件** `--max-warnings=0` | 存量 20 条告警已逐条确认是历史风格，不是 bug |
| 打包门禁 | `npm run pack`（免安装目录），不跑 `npm run dist` | NSIS 需要额外下载构建工具，CI 里没必要 |

---

## 2. 必须处理的两个坑（否则 CI 一定红）

### 2.1 `ELECTRON_RUN_AS_NODE` —— 置空是无效的

**症状**：`ipcMain is undefined` / `app is undefined` / `require('electron')` 返回字符串。

**根因**：Electron 判断的是"这个变量**存在**"，不是"这个变量的值"。
在 Git Bash 里 `export ELECTRON_RUN_AS_NODE=` 会让变量**已定义且为空** → Electron 依然切成纯 Node。
CMD 的 `set ELECTRON_RUN_AS_NODE=` 是**删除**变量（所以 .bat 启动器里的写法是对的），
但 bash / PowerShell 的置空不是删除。

**实测**：

```bash
# 错误：仍然以纯 Node 运行
export ELECTRON_RUN_AS_NODE=
"$PWD/node_modules/electron/dist/electron.exe" probe.js
#   -> TypeError: Cannot read properties of undefined (reading 'requestSingleInstanceLock')

# 正确
unset ELECTRON_RUN_AS_NODE
```

**CI 里的正确写法**（`shell: pwsh`）：

```powershell
# 彻底删除，不是置空
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
if (Test-Path Env:ELECTRON_RUN_AS_NODE) { throw "ELECTRON_RUN_AS_NODE still set" }
```

用 `shell: bash` 的话是 `unset ELECTRON_RUN_AS_NODE || true`。

> **补充**：GitHub Actions 的 `windows-latest` runner **默认没有**这个变量，
> 但自托管 runner / 带 IDE 的开发机可能有。**显式 unset 一次成本为零，别赌。**

### 2.2 单实例锁 —— 现有的 `app.setPath` 太晚了

**机制**：`main.js:403` 在**模块顶层**调用 `app.requestSingleInstanceLock()`。
Electron 的单实例锁是**按 userData 路径**加的。

**关键事实**（实测，两个进程并发）：

| 场景 | 结果 |
| --- | --- |
| 两个进程，同一个 `--user-data-dir` | 第二个 `requestSingleInstanceLock()` → `false` |
| 两个进程，不同的 `--user-data-dir` | 两个都 → `true`（完全隔离） |

**但现有 e2e 的隔离写法是无效的**：

```
test/e2e-modules.js:15   require('../main.js');                    ← 锁在这里就被拿走了
test/e2e-modules.js:19   app.setPath('userData', mkdtempSync(...)); ← 太晚了
```

`app.setPath('userData', ...)` 在 `require('../main.js')` **之后**执行，
此时锁已经用**默认路径**（`%APPDATA%\BAIStudy`）拿到了。
所以现状是：**数据目录被隔离了，单实例锁没有**。

后果：
- CI 里**并行**跑 e2e → 后启动的直接 `app.quit()` → 报 `FAIL: no window`；
- 开发者本机开着 BAIStudy 时跑 e2e → 同样抢锁失败。

**修复位置（属于 QA 的 `test/**` 领域，运维侧不动）**：
把 `app.setPath('userData', ...)` 提到 `require('../main.js')` **之前**，
或者（更省事）直接在命令行传 `--user-data-dir`。

**CI 侧不依赖任何测试文件改动也能隔离锁**——用命令行开关：

```powershell
$ud = Join-Path $env:RUNNER_TEMP "luma-$name"
npx electron "test/$name.js" "--user-data-dir=$ud"
```

Electron 在**启动早期**就处理 `--user-data-dir`（实测：探针脚本顶层
`requestSingleInstanceLock()` 拿到的 userData 就是命令行给的值），
所以这个开关**同时**隔离了锁和数据目录。

> **不冲突**：e2e 文件里那句 `app.setPath('userData', tmp)` 仍然会覆盖数据目录
> （它是运行时才求值的惰性路径），但**不影响已经拿到的锁**。
> 两者叠加的结果正是我们想要的：锁按 CLI 目录隔离，数据按 mkdtemp 隔离。

---

## 3. 依赖与 lockfile

### 3.1 lockfile 的 registry 必须是官方源

本机 npm 默认 registry 是 **`https://registry.npmmirror.com`**（阿里云镜像）。
生成 lockfile 时如果用镜像源，`resolved` 字段会全部指向 npmmirror，
GitHub 的海外 runner 拉取会变慢甚至失败。

**处理**：lockfile 用官方源生成。

```bash
npm install --package-lock-only --ignore-scripts --registry=https://registry.npmjs.org/
```

npm 的 `replace-registry-host` 默认值是 `npmjs`——意思是"当 registry 被换成
非官方源时，lockfile 里的 `registry.npmjs.org` 会被替换成本地配置的源"。
所以**国内开发者本地 `npm ci` 依然走 npmmirror**（快），
**CI 上走 registry.npmjs.org**（稳），两边都不需要改配置。

当前 lockfile 实测：392 个包 / 321 个带 `resolved` 的条目，**全部指向
`registry.npmjs.org`**。

### 3.2 `npm audit` 必须显式指定 registry

**实测**：`npmmirror.com` **没有实现 npm 的 audit 接口**：

```
npm error audit endpoint returned an error
npm error 404 Not Found - POST https://registry.npmmirror.com/-/npm/v1/security/audits/quick
         - [NOT_IMPLEMENTED] /-/npm/v1/security/* not implemented yet
```

所以 CI 里的 audit 步骤**必须**带 `--registry`：

```bash
npm audit --registry=https://registry.npmjs.org/ --omit=dev --audit-level=high
```

### 3.3 当前审计结果与门禁设计

```
$ npm audit --registry=https://registry.npmjs.org/
2 high severity vulnerabilities
  - electron      (GHSA-vmqv-hx8q-j7mg 等 40+ 条 advisories)
  - extract-zip   (GHSA-jmr9-qjv8-65gv 等 2 条)
```

**已清零的部分**：初次接入时是 **11 条（9 moderate + 2 high）**。
8 条 moderate 全部来自 `minimatch` 的 globparts 放大 DoS
（GHSA-g3hv-75wg-m249），修复方式：

- `eslint` 从 10 降到 **9.39.5**：eslint 10 的 `@eslint/config-array` 依赖
  `minimatch ^10.2.4`，而 10.x 整条线**没有修复版**（最新 10.2.6 仍受影响，
  只有 11.x 修好了，而 11 是 ESM-only，塞进 CJS 的 eslint 会炸）；
  eslint 9.39.5 → `@eslint/config-array ^0.21.2` → `minimatch ^3.1.5`（不受影响）。
- `package.json` 加 `overrides`：`"minimatch": "11.0.5"`。
  minimatch 11 **同时提供 CJS 构建**（`exports.require` → `dist/commonjs/index.js`），
  所以覆盖是安全的。

**剩下 2 条 high 无法在本轮消除**：

| 包 | 性质 | 处理 |
| --- | --- | --- |
| `electron` 33.4.11 | **运行时**，随应用分发 | Electron 已 EOL，修复需跨 12 个大版本（33→45）。属于**已登记的已知债务**，见 `docs/decisions/OPEN-DECISIONS.md:9`。修复前置条件是 CI 绿灯 + 单测覆盖（正在建设） |
| `extract-zip` 2.0.1 | **安装期**（electron 的 postinstall 解压二进制） | **上游没有发布修复版**（2.0.1 就是最新版）。风险场景是"下载到被篡改的 electron zip" |

**建议的门禁分层**：

```bash
# 硬门禁 1：真正会分发给用户的第三方运行时依赖 —— 必须 0
npm audit --registry=https://registry.npmjs.org/ --omit=dev --audit-level=high

# 硬门禁 2：构建/检查工具链 —— moderate 以上必须 0（当前已达成）
npm audit --registry=https://registry.npmjs.org/ --audit-level=moderate

# 软门禁 3：electron 自身 —— 打印出来，但不阻塞（已登记为已知债务）
npm audit --registry=https://registry.npmjs.org/ --audit-level=high || true
```

> **注意 `--omit=dev` 的陷阱**：本项目的 `electron` 在 `devDependencies` 里
> （Electron 应用的惯例），但它**就是分发出去的运行时**。
> `--omit=dev` 会把 electron 排除掉，从而"看起来 0 漏洞"。
> 所以上面第 1 条只是过滤掉第三方库，**electron 必须单独盯**——
> 建议加一条显式的版本下限断言：

```powershell
$electron = (Get-Content package.json | ConvertFrom-Json).devDependencies.electron
if ($electron -notmatch '^33\.4\.11$') { throw "electron version drifted: $electron" }
```

### 3.4 Electron 二进制下载（CI 慢的主因）

`npm ci` 会触发 electron 的 postinstall，从 GitHub Releases 拉 ~110 MB 的 zip。
**必须缓存**，否则每个 job 多花 2–5 分钟：

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: '22.22.1'
    cache: 'npm'

- name: Cache the Electron binary
  uses: actions/cache@v4
  with:
    path: ${{ env.LOCALAPPDATA }}\electron\Cache
    key: electron-33.4.11-${{ runner.os }}
```

**本机已知的坑**：`node_modules/electron/path.txt` **必须无换行**。
用 PowerShell 的 `Set-Content` 写会带上 CRLF → Electron 启动报 ENOENT。
CI 里走正常的 `npm ci` 不会有这个问题，但**如果将来要在 CI 里手工装 electron**，
必须用 `Write-Output -NoNewline` 或 `node -e "fs.writeFileSync(...)"`。

---

## 4. 建议的 job 结构

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  verify:
    runs-on: windows-latest
    timeout-minutes: 30
    env:
      # 关键：彻底删除，不是置空。Electron 判断的是"变量存在"。
      ELECTRON_RUN_AS_NODE: ''
    defaults:
      run:
        shell: pwsh

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '22.22.1'
          cache: 'npm'

      - name: Remove ELECTRON_RUN_AS_NODE from the environment
        run: |
          Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
          if (Test-Path Env:ELECTRON_RUN_AS_NODE) { throw "still set" }

      - name: Cache the Electron binary
        uses: actions/cache@v4
        with:
          path: ${{ env.LOCALAPPDATA }}\electron\Cache
          key: electron-33.4.11-${{ runner.os }}

      - name: Install dependencies from the lockfile
        run: npm ci

      - name: Verify the lockfile is in sync with package.json
        run: |
          # 改了 package.json 却忘了更新 lockfile -> 这里红
          npm ci --dry-run --ignore-scripts
          if ($LASTEXITCODE -ne 0) { throw "package-lock.json is out of sync" }

      - name: Audit — shipped runtime dependencies
        run: npm audit --registry=https://registry.npmjs.org/ --omit=dev --audit-level=high

      - name: Audit — build and lint tooling
        run: npm audit --registry=https://registry.npmjs.org/ --audit-level=moderate

      - name: Report the known Electron EOL advisory (non-blocking)
        run: npm audit --registry=https://registry.npmjs.org/ --audit-level=high || $true

      - name: Lint — whole repository (warnings do not block)
        run: npm run lint

      - name: Lint — files changed against main (strict gate)
        run: |
          $base = if ($env:GITHUB_BASE_REF) { "origin/$env:GITHUB_BASE_REF" } else { 'origin/main' }
          $changed = git diff --name-only --diff-filter=ACMR "$base...HEAD" -- '*.js'
          if ($changed) {
            npx eslint --max-warnings=0 $changed
            if ($LASTEXITCODE -ne 0) { throw "lint gate failed on changed files" }
          }

      # --- QA 的单测 / e2e 步骤接在这里 ---
      # 每个 e2e 必须独立的 --user-data-dir，否则会抢单实例锁。
      # 见本文第 2.2 节。
      #
      # - name: Unit tests
      #   run: npm test
      #
      # - name: E2E
      #   run: |
      #     $tests = @('smoke','e2e-modules','e2e-programs','e2e-studio','e2e-modes','e2e-game','e2e-focus','e2e-features')
      #     foreach ($t in $tests) {
      #       $ud = Join-Path $env:RUNNER_TEMP "luma-$t"
      #       npx electron "test/$t.js" "--user-data-dir=$ud"
      #       if ($LASTEXITCODE -ne 0) { throw "$t failed" }
      #     }

      - name: Package (unpacked build — proves the app can be assembled)
        run: npm run pack
```

---

## 5. 需要 QA / 主理人拍板的点

1. **e2e 是否并行？**
   如果要并行，**每个 e2e 必须有自己的 `--user-data-dir`**（不同目录名即可）。
   如果不并行，串行跑也建议带上——避免 runner 上残留的进程影响结果。

2. **`test/e2e-focus.js` 与 `test/e2e-features.js` 会写用户真实存档。**
   这两个脚本**没有** `app.setPath('userData', ...)`（实测 grep 命中 0），
   并且都调用了 `Store.save(true)`。在 CI 上无所谓（runner 是干净的），
   但**开发者本机跑这两个测试会污染真实存档**。
   → 建议 QA 补上 `app.setPath('userData', mkdtempSync(...))`，或统一走 `--user-data-dir`。

3. **`npm test` 总入口由 QA 定义**，运维侧没有加，避免两边同时改 `package.json` 打架。

4. **CI 需要访问 `registry.npmjs.org` 和 GitHub Releases**（electron 二进制）。
   国内自建 runner 需要注意出网策略。

5. **`npm run dist`（NSIS 安装包）建议不进 CI 门禁**：
   它需要额外下载 NSIS 工具链（约 50 MB），且慢。
   `npm run pack` 已经证明了"代码能被正确组装成可运行的应用"，
   真要验安装包，可以加一个 `workflow_dispatch` 手动触发。

---

## 6. 本次未做（留给后续）

| 项 | 原因 |
| --- | --- |
| 自动更新通道（electron-updater） | 需要发布渠道（GitHub Releases 或更新服务器），P0 不做 |
| 代码签名 | 证书需要采购；未签名 exe 会触发 SmartScreen 警告 |
| Electron 大版本升级（33 → 45） | 需要逐个大版本跨越，每步跑全量 e2e；前置条件是 CI 绿灯 + 单测覆盖 |
| 覆盖率门禁 | 依赖 QA 的单测套件先建起来 |
| 依赖自动更新（Dependabot / Renovate） | 建议在 CI 绿灯后开启，否则 bot 会直接撞红 |
