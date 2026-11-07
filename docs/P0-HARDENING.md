# P0 硬化实施总纲 · Luma Study

> 范围由用户锁定为**三项速赢**：版本控制 + 测试隔离 + 存档容错。
> SRS 引擎重写、LLM 接入、Electron 大版本升级**不在本轮**。
> 本文件是"怎么做"，决策理由在 `docs/decisions/ADR-*.md`，接口形状在 `docs/contracts/ipc-contract.yaml`。

---

## 0. 本轮要建立的三个东西

| # | 项 | 现状 | 本轮之后 |
| --- | --- | --- | --- |
| 1 | 版本控制 | 无 `.git`、无 lockfile、依赖版本是 `^33.0.0` | 仓库已初始化、依赖精确锁定、有基线提交可回滚 |
| 2 | 测试隔离 | 2 个 e2e 直接写用户真实存档；5 个 e2e 抢占真实单实例锁 | 全部 e2e 跑在临时 userData 里，用户的存档碰不到 |
| 3 | 存档容错 | JSON 解析失败 = 静默回出厂种子，无备份 | 损坏显式暴露 + 3 份备份轮转 + 可从备份恢复 |

三项都做完后，才有资格碰 SRS 引擎这种"改错了会毁掉用户学习数据"的东西。

---

## 1. 版本控制（已完成大部分，见 `docs/decisions/OPEN-DECISIONS.md`）

### 1.1 必须做对的三件事

**a) `.gitattributes` —— 这是最容易踩的坑**

`Start Luma Study.bat` 与 `Start Luma Study (debug).bat` **必须保持 CRLF**。cmd.exe 对 LF 结尾的 `.bat` 标签解析不可靠，双击启动器会失效。

仓库根目录的 `.gitattributes` 已经就位（见该文件），关键三条：

```
*.bat  text eol=crlf      # 启动器必须是 CRLF
*.js   text eol=lf        # 代码统一 LF
package-lock.json text eol=lf
```

提交后用 `git ls-files --eol` 复核：两个 `.bat` 的 `eol` 列应显示 `crlf`，`.js` 应显示 `lf`。

**b) 依赖版本精确锁定**

`package.json` 里 `"electron": "^33.0.0"` 改成 `"electron": "33.4.11"`（精确值，不用 `^`/`~`）。
理由：`^33.0.0` 意味着任何人 `npm install` 拿到的都可能是不同的 33.x，而 Electron 的每个小版本都会带来 Chromium 行为差异，e2e 断言（尤其是分数黄金带 `[1070,1100]`、截图逐帧对比）对渲染时序敏感。**可复现是 e2e 可信的前提。**

**c) `package-lock.json` 必须入库**

没有 lockfile，`npm install` 解析出的依赖树随时间漂移，`npm audit` 直接 ENOLOCK 失败。生成方式用 `npm install --package-lock-only`（不重装 node_modules，保留已验证的 33.4.11）。

### 1.2 首次提交的内容边界

- **要进**：源码、文档、素材、`package.json` / `package-lock.json`、`.gitattributes`
- **不进**：`node_modules/`、`test/shots/`（已在 .gitignore）、本地临时产物
- **提交前先扫一眼未跟踪文件**：`test/__probe_tmp.js` / `test/__probe2_tmp.js` 这类本地探针脚本不要进首次提交
- **建议分两个提交**：`chore: 建立仓库基线`（不含任何行为改动）→ 后续每个 P0 项一个提交。基线提交的价值就是"出事先回滚到它"。

---

## 2. 测试隔离

### 2.1 现在的两个真问题

**问题一：两个 e2e 直接写用户真实存档**

`test/e2e-focus.js` 与 `test/e2e-features.js` **完全没有** `app.setPath('userData', ...)`，而它们会 `Store.save(true)`。跑一次测试 = 往用户的 `%APPDATA%/Luma Study/luma-data.json` 里写测试数据。

**问题二：五个 e2e 抢真实单实例锁**

Electron 文档原文：*"On Windows, the operating system will create a lock file in the userData directory."*
`main.js` 在模块顶层调用 `app.requestSingleInstanceLock()`，所以**锁文件落在当时的 userData 目录**。

现在的写法是：

```js
require('../main.js');                                    // ← 先拿锁，锁在真实 userData
app.setPath('userData', fs.mkdtempSync(...));             // ← 再改路径，已经晚了
```

后果：① 用户正在运行 App 时，测试进程 `app.quit()` 直接退出，测试"静默通过"（连窗口都没起）；② 两个测试并行跑，第二个被第一个挤掉。

**正确的顺序是：先隔离，再 require。**

### 2.2 统一 harness

新建 `test/helpers/harness.js`：

```js
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');

/**
 * 隔离测试环境。**必须在 require('../main.js') 之前调用**——
 * 单实例锁文件落在 userData 目录，顺序反了锁就抢在真实用户目录上。
 */
function isolate(name) {
  const { app } = require('electron');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `luma-e2e-${name}-`));
  app.setPath('userData', dir);              // 存档 / 锁文件
  app.setPath('sessionData', path.join(dir, 'session'));  // cookie / cache / localStorage
  return dir;
}

/**
 * 版本兼容的 console 监听。
 * Electron >= 35 把 console-message 的位置参数换成了 Event 对象，
 * 且 level 从数字变成字符串 'info' | 'warning' | 'error' | 'debug'。
 * 现在 6 个测试脚本都写的是 `level >= 2`——一旦升 Electron，
 * 错误检测会**静默失效**（'error' >= 2 是 false）。这里一次写对两个版本。
 */
function watchConsole(win, errors) {
  win.webContents.on('console-message', (payload, legacyLevel, legacyMessage) => {
    const modern = payload && typeof payload === 'object' && 'level' in payload;
    const level = modern ? payload.level : legacyLevel;
    const message = modern ? payload.message : legacyMessage;
    if (level === 'error' || (typeof level === 'number' && level >= 2)) {
      errors.push(String(message));
    }
  });
}

module.exports = { isolate, watchConsole };
```

### 2.3 六个脚本的改造

每个 e2e 脚本统一成这个开头：

```js
'use strict';
const { isolate, watchConsole } = require('./helpers/harness');
isolate('modules');              // ← 必须在下一行之前
require('../main.js');
const { app, BrowserWindow } = require('electron');
```

| 脚本 | 现状 | 改成 |
| --- | --- | --- |
| `e2e-modules.js` | 先 require 后 setPath | `isolate('modules')` 前置 |
| `e2e-programs.js` | 同上 | `isolate('programs')` 前置 |
| `e2e-studio.js` | 同上 | `isolate('studio')` 前置 |
| `e2e-modes.js` | 同上 | `isolate('modes')` 前置 |
| `e2e-game.js` | 同上 | `isolate('game')` 前置 |
| `e2e-focus.js` | **完全没有隔离** | 补 `isolate('focus')` |
| `e2e-features.js` | **完全没有隔离** | 补 `isolate('features')` |
| `smoke.js` | 自己注册 IPC mock，不 require main.js，不抢锁 | 已是隔离的；可加 `isolate('smoke')` 让 localStorage 也不落盘 |

顺带把 6 处 `win.webContents.on('console-message', (_e, level, message) => ...)` 换成 `watchConsole(win, errors)`，一次解决 Electron 升级时的静默失效。

### 2.4 验收

1. 用户存档存在的前提下跑完全部 e2e → `%APPDATA%/Luma Study/luma-data.json` 的**内容与 mtime 都不变**。
2. 两个 e2e 同时跑 → 都能跑完，不再互相挤掉。
3. 用户正在运行 App 时跑 e2e → 测试正常执行（不再静默退出）。
4. `npm run test:all` 一条命令跑完全部 e2e。

---

## 3. 存档容错

规格见 `docs/decisions/ADR-001-storage-versioned-migration.md`，接口形状见 `docs/contracts/ipc-contract.yaml`。这里只列实现清单。

### 3.1 落点

| 文件 | 动作 |
| --- | --- |
| `main.js` 的持久化段（或独立出的 `lib/persistence.js`） | 读状态机、备份轮转、原子写、repair。纯 Node、无 Electron 依赖，可被测试直接 require |
| `preload.js` | 暴露 `store.repair`（如实现） |
| `renderer/js/domain/store.js` | 解包 envelope；暴露 `Store.status` / `Store.recovery`；迁移阶梯 `migrateSchema()` |
| `renderer/js/app.js` | boot 后按 `recovery.status` 弹提示（recovered / corrupt / future） |
| `renderer/js/modules/settings/index.js` | 数据区：存档健康状态 + 备份份数 + "从备份恢复" |
| `renderer/js/core/i18n.js` | 新增 `store.*` / `settings.store*` 键，**en 与 zh 必须同时补，不允许硬编码英文** |
| `test/e2e-storage.js` | 本协议的回归测试 |

### 3.2 关键实现约束（照抄即可，别自由发挥）

- `store:load` 返回 envelope；**返回值不是带 `status` 字段的对象时，一律按 `status:'missing'` 处理**——这样 `smoke.js` 现有的 `() => null` mock 不用改，升级风险为零。
- 状态词汇统一为 **`missing | ok | recovered | corrupt | future`**，不要出现同义词。
- `recovered` 必须是**独立 status**，不能只靠 `recoveredFrom` 字段判断——漏检该字段的调用方会把"从备份恢复"当成正常加载。
- `corrupt` 时：原始字节另存为 `luma-data.corrupt.json`（**不删**），`data` 必须是 `null`，**绝不能用出厂种子填充**。
- `future` 时：`store:save` 必须拒绝写入（返回 `ok:false, error:'FUTURE_SCHEMA'`），否则旧程序会用旧 schema 覆盖新存档。
- **备份轮转在写成功之后**：`.1` = 当前状态的镜像（主文件损坏时首选恢复它，不丢用户最后一次改动），`.2` / `.3` = 更早两代。代价是有效历史只有两代，要更深就把份数提到 4。
- 写盘顺序：`写 tmp → fsync(tmp) → rename(tmp → 主文件)`。

### 3.3 验收（逐条可测）

1. 空目录启动 → `status='missing'`，引导正常，磁盘出现 `luma-data.json`。
2. 连续保存 3 次 → `.1/.2/.3` 存在，`.1` == 当前主文件，`.2` == 上一次写入，`.3` == 再上一次。
3. 写坏主文件 + 保留有效备份 → `status='recovered'`，数据 == 备份内容，主文件被修复写回，界面有提示。
4. 写坏主文件 + 删光备份 → `status='corrupt'`，`luma-data.corrupt.json` 内容 == 原损坏内容，此后 save 不影响它，界面有提示。
5. `version` 高于程序支持版本 → `status='future'`，不加载，save 被拒。
6. 写入过程不留半截文件：主文件要么是上一份完整内容，要么是这一份完整内容。

---

## 4. 本轮明确不做（以及为什么）

| 项 | 为什么不做 |
| --- | --- |
| SRS 引擎重写（learning steps / fuzz / leech / 每卡难度） | 用户已锁定三项速赢；它改的是学习数据本身，必须等回滚点与备份就位之后 |
| LLM 接入 / "真 AI 学伴" | 同上，且需要账号、密钥、成本模型 |
| Electron 33 → 45 升级 | 跨 12 个大版本，每步都要跑全量 e2e。**前置条件已备好**（git + lockfile + 测试隔离），但本轮不冒险 |
| `programs.ensure()` 读时写重构 | 见 ADR-004，本轮只列边界 + 两条零成本守护 |
| `programs.version` / `curriculum.version` 字段清理 | 按 ADR-001 D3.1 **删除**（它们是第二个、从不读取的真相源）；嵌套的 `game.version` 作为子 schema 标记保留 |

### Electron 升级的执行清单（留给下一个批次）

1. 先把 6 处 `console-message` 监听换成 `watchConsole`（**升之前必须先做完**，否则错误检测静默失效）。
2. `dialog.showSaveDialog` 在 Electron 43 起 `defaultPath` 默认改成 Downloads 目录 → 需要自己记住上次目录。
3. `nativeImage.toBitmap()` 在 43 起默认归一化到 sRGB → 依赖原始像素的地方要显式传 `colorSpace`。
4. `webContents.navigationHistory` 替代 32 起弃用的 `goBack` 等（本项目未用，忽略）。
5. 每升一个大版本跑全量 e2e；分数黄金带 `[1070,1100]` 与截图逐帧对比是回归探针。

---

## 5. 风险与回滚

| 风险 | 影响 | 处置 |
| --- | --- | --- |
| `store:load` 返回体变更漏改一处 | 存档读不出来 | 向后兼容规则（无 `status` 字段 → `missing`）+ `e2e-storage` 覆盖 |
| 备份轮转逻辑写错，把好备份冲掉 | 损坏时无可用备份 | 轮转只复制"写成功"的主文件，损坏文件走 `corrupt.json` 另存；`e2e-storage` 第 2、3 条覆盖 |
| `.gitattributes` 写错，`.bat` 被转成 LF | 启动器失效 | `*.bat text eol=crlf`；提交后用 `git ls-files --eol` 复核 |
| Electron 升级时 `console-message` 静默失效 | 测试不再报错，回归漏过 | 本轮就换成 `watchConsole`，把风险前置消除 |
| e2e 隔离顺序写反 | 测试又写用户存档 | harness 的 `isolate()` 强制在 `require('../main.js')` 之前；代码评审逐个核对 |

**回滚**：每项一个独立提交，出事用 `git revert` 单项回滚，不动其它两项。
