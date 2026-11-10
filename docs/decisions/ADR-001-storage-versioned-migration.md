# ADR-001: 存储层版本化迁移与损坏可恢复

## Status: Accepted (2026-11-07)

> **实现核对：2026-11-07 12:53（后端专家已并行落地初版实现）**
> 本文是**决策记录**：记录"为什么这样定"，不是实现说明。
> 后端专家在本文定稿前已独立落地了 `main.js` / `store.js` / `programs.js` / `curriculum.js` 的改造（12:51–12:53）。
> 经**实测核对**（stub 掉 electron 后直接驱动真实的 `ipcMain` handler 与真实的 `store.js`），实现与本文的决策**大方向一致**，但有 4 项 P0 语义缺口与 10 项建议项**尚未闭合**。
> **缺口清单与实测证据见 [§0 实现现状核对](#0-实现现状核对与待补清单)。**
> 本文正文中的行号引用均指向**改造前**的代码（`main.js` 431 行版 / `store.js` 387 行版），作为历史证据保留。

> 决策人：首席架构师（高见远）
> 适用范围：BAIStudy v2.0.0 · Electron 33.4.11 · Chromium 130 · Node 20.18.x
> 实现方：后端专家（贝洛奇）· 测试方：QA 专家
> 关联未决项：`docs/decisions/OPEN-DECISIONS.md` 第 6、7 行（`programs.js`/`curriculum.js` 的 version 形同虚设、`ensure()` 读时写副作用）—— 本 ADR 定稿，两项均转为 RESOLVED。

---

## 0. 实现现状核对与待补清单

> **状态快照（2026-11-07 13:12，由 `test/storage-contract.js` 实测得出）**
> 缺口清单在下方 §0.3 / §0.4。**截至此刻的闭合情况**：
>
> | 项 | 状态 |
> |---|---|
> | B1 损坏态阻断写入 | **已闭合** —— `store.js` 实现了 `writeBlocked` + `enterProtectedState()`；且在保护态下把 `data.profile.onboarded` 置 `true`，**引导页不再出现**（引导页的"开始"就是一次写入），从根上消除了"用户被引导着去覆盖"的路径 |
> | B2 损坏件归档幂等 | **已闭合** —— `main.js` 改为 `luma-data.corrupt-<sha>.json` 内容寻址 |
> | B3 关键路径类型错判损坏 | **已闭合** —— `store.js` 实现了 `validateDocument()`，类型不符 → `enterProtectedState('corrupt')` |
> | B4 外壳持久横幅 + i18n | **已闭合** —— `store.js` 的双语 `MESSAGES` 表（`window.t` 优先）+ `index.html` / `app.js` 的外壳横幅均已就位 |
> | A1 备份环语义 | **已闭合，且优于本文 D2.2 的修订版** —— `BACKUP_COUNT = 4`；轮转同时做了两件事：把"本次提交前"的内容放进 `.bak2`（`renameSync(snapFile(), backupFile(2))`），把"刚提交的内容"镜像进 `.bak1`（`copyFileSync` 到临时名 + `renameSync` 原子换入）。于是 `.bak1` = 最新好状态、`.bak2` = 本次提交前、`.bak3/.bak4` = 更早三代 —— **既满足"恢复路径能拿到最新状态"，又保住了"本次提交之前"的快照**，比 D2.2 只镜像的方案多留了一层信息 |
> | A2 备份轮转原子性 | **已闭合** |
> | A3 `future` 态 | **已闭合** —— `version > SCHEMA_VERSION` → `enterProtectedState('future')`，不合并、不迁移、不写入 |
> | A4 迁移链缺口抛错 | **已闭合** |
> | A5 版本号整数校验 | **已闭合** |
> | A6 危险键拒绝 | **已闭合** |
> | A7 读取大小上限 | **已闭合** |
> | A8 `lastSaveError` 暴露 | **已闭合** —— 并新增 `saveState` / `onSaveState(cb)` |
> | A9 备份可见 / 用户可选 | **已闭合** —— `main.js` 的 `store:backups` / `store:restore`、`store.js` 的 `backups()` / `restoreBackup()`、`preload.js` 的两个桥均已就位 |
> | A10 错误码 | **已闭合** |
> | T25 迁移守卫 | **已闭合** —— 受保护路径清单全局固定，单条迁移只能通过 `allowShrink` 显式申请豁免 |
> | T28 切片版本号 | **已闭合** —— `programs.version` / `curriculum.version` 已删除，`ensure()` 不再复活 |
> | A14 归档失败仍覆盖损坏主文件 | **未闭合** —— `writeStore()` 丢弃了 `snapshotPrimary()` 的返回值；归档失败时损坏字节被静默销毁。详见 D1.3.1 闸二 |
> | A15 主进程不知道"主存档已损坏" | **已闭合** —— `main.js` 记录 `damagedPrimary`，例行写入返回 `WRITE_BLOCKED`；唯一的例外是**独立的 `store:reset` 通道**（`writeStore(data, {force:true})`）。详见 D1.3.1 闸一 |
> | A16 `store:reset` 未被 preload 暴露 | **已闭合** —— `preload.js` 补上了 `reset: (data) => ipcRenderer.invoke('store:reset', data)`。损坏态下"重新开始"这条出路**通了**；并且 `test/storage-contract.js` 现在会遍历 `main.js` 全部 `store:*` 通道逐个核对 preload 桥，**这类"实现了但够不着"的缺口以后自动变红**。详见 D1.3.3 |
>
> **剩余待办四件**：**A14**（归档失败必须拒绝写入，见 D1.3.1 闸二 —— 损坏字节唯一的去处是归档，归档失败还照样写 = 取证材料被静默销毁）+ **A12**（原子写缺 `fsync`，契约 YAML 已承诺而实现未兑现 —— tmp→rename 保证"读者不会看到半截文件"，不保证"掉电后内容还在"）+ **A11**（`restoreFrom()` 覆盖当前主文件前未归档它——当前主文件**完好**时直接被吃掉，既没归档、备份环里也没有对应一份，用户想反悔时无路可退）+ **A17**（已闭合）+ **A18**（`Store.reset()` 丢弃主进程返回的 `res.error`，失败时前端拿不到原因）+ **A19**（`reset()` 是"先换内存、后写盘"：写盘被拒时内存已是种子、磁盘仍是损坏文件，用户会误以为数据被清了）+ **A20**（损坏件路径无法点开查看：preload 只有 `shell:open-external`，需要一条受限的本地定位通道）。
>
> **A15 / A16 已闭合**：A15（主进程不记得"主存档已损坏"，例行保存会覆盖它）已落地为**独立的 `store:reset` 通道** + `WRITE_BLOCKED` 错误码；A16（闸门关上了但出路没装上——`preload.js` 未暴露 `store:reset`，用户被困在保护态）已修，并补了"主进程实现了但 preload 没暴露 = 死代码"的遍历式回归断言。契约 YAML 已按最终形态更新：`store:save` **不带任何绕过开关**（例行写入没有 force）、`store:reset` 为独立通道（请求 = 完整存档快照）、错误码用实现实际返回的 `WRITE_BLOCKED`、文件末尾新增「桥接清单不变式」。见 `DEVIATIONS.md` §16 / §17。
>
> **A13 已闭合**：契约 YAML 里的 `store:repair` 未实现且与 `store:restore` 语义重复 —— 契约已删除 `store:repair`，只保留已实现的 `store:restore`（请求接受裸路径或 `{ path }` 信封，由 preload 桥接层拆包）；契约的磁盘布局注释、`store:backups` 响应 schema、错误码表也已按实现同步（详见 `DEVIATIONS.md` §12）。
>
> **契约测试实测：`node test/storage-contract.js` → 95 通过 / 0 失败**。`npm run test:unit` → 110/110；`test/e2e-storage.js` → 65 PASS / 0 FAIL。
>
> **关于 QA-006**：它曾断言"损坏态下保存后主文件逐字节未变"+"损坏字节仍在主文件里"。**合法的实现是"先归档再写"** —— 损坏字节进了 `luma-data.corrupt-<sha8>.json`，主文件此时换成新状态（这正是"用户明确选择重新开始"要的效果）。**真正该保的不变式是"损坏字节没有从磁盘上消失"，而不是"损坏的主文件永远不被替换"**（后者会让"重新开始"那条出路消失）。该组在 A15 落地后已转绿。
>
> **本文的 T1–T44 已三层落地**（决策 → 可执行断言的完整可追溯链）：
> | 层 | 文件 | 覆盖 |
> |---|---|---|
> | 主进程 + 契约不变量 | `test/storage-contract.js` | 75 条断言；stub electron 驱动真实 `main.js`，复用 QA 的 VM realm 驱动真实 `store.js` |
> | 渲染层 ADR 场景 | `test/unit/store-adr.test.js` | 15 条，覆盖 T20/T21/T22/T29/T30/T34/T35/T36/T37/T38 |
> | 真 Electron 端到端 | `test/e2e-storage.js` | 损坏/恢复/迁移/写失败的全链路 |
>
> **T25 与 T28 是 QA 从本文的 T 清单补进来的断言**（原测试未覆盖），它们暴露了两处**实现与 ADR 不一致**：
> - **T25 · 迁移守卫缺失**：本文 D3.5 要求"迁移若让 `decks` 等受保护集合变小就抛错"，实现目前**没有这道闸**。一次写错的迁移可以静默吃掉用户卡组，而程序不会报错、不会崩溃、界面照常渲染——**这是防"沉默逻辑错误"最关键的一道闸**。D3.5 已据此修订为**全局固定的受保护路径清单 + 显式申请豁免**（失效方向朝"拦"的一边）。
> - **T28 · 切片版本号未删**：`programs.version` / `curriculum.version` 仍是顶层版本的镜像（DEVIATIONS §2 的裁决是"按 ADR 删除"，尚未落地）。它们是有读者的**第二个真相源**——将来有人拿它做分支判断，就会读到"和顶层一样"这个废话。
>
> **本轮最重要的一条实测结论**（断言 `the restored save holds the LAST committed state, not an older one` 实测为 `tag=gen4`）：
> 当前实现的"写前快照"语义下，用户手改坏数据文件后从备份恢复，**会丢掉最后一次改动**（恢复出来的是 gen4，最新的是 gen5）。
> 这正是 D2.2 修订的起因，详见 D2.2「修订理由」。

### 0.1 已落地且与本 ADR 一致的部分（**保持，不要动**）

| 决策点 | 实现位置 | 核对结论 |
|---|---|---|
| 顶层 `version` 为唯一真相源 | `store.js:20` `SCHEMA_VERSION = 2`；`programs.js:44` / `curriculum.js:40` 改为读 `Store.version` | **一致**。切片不再自带版本号 |
| 切片自持迁移 + per-item 归一 | `programs.js:81` `migrateFlipPack` / `:102` `migrate`；`curriculum.js:50-99` `migrateNote/migrateLesson/migrateCourse/migrate` | **一致且优于本文 D3.2 的设想**：切片自己拥有形状知识，`store.js` 只管版本链。**采纳实现方案，本文 D3.2 相应修订** |
| 迁移链按版本驱动 | `store.js:197` `migrateSchema` + `MIGRATIONS` 表 | **一致** |
| `migrateGame` 保持分层合并 | `store.js:44` `seedGame()` 抽出，`migrateGame` 复用 | **一致**（正面资产未被破坏） |
| 损坏 ≠ 不存在的判定 | `main.js` `readStore()` → `{status, data, error, path, recoveredFrom, corruptPath}` | **一致**。主进程是**三态**（`missing` / `ok` / `corrupt`），恢复态以 `recoveredFrom` 非空表达（见 0.2）；渲染层再收敛为六态 `loadState` |
| 损坏件另存 | `main.js` `archiveCorrupt()` → `luma-data.corrupt-<sha8>.json` | **一致**。内容寻址、同名跳过、永不覆盖（B2 已闭合） |
| 备份环 = 4 份 | `main.js` `BACKUP_COUNT = 4`；`rotateBackups()` 把"本次提交前"放进 `.2`、"刚提交的内容"镜像进 `.1` | **一致且优于本文 D2.2**（A1 已闭合，详见 D2.2「修订理由」） |
| 轮转在原子写之后 | `main.js` `rotateBackups()` 在 `writeAtomic` 成功之后调用 | **一致**（本文 D2.2 的核心不变式已守住） |
| 写入大小上限 64 MiB | `main.js` `MAX_STORE_BYTES = 64 * 1024 * 1024` | **与本文 D5.2 完全一致** |
| 写入形状校验 | `main.js` `writeStore()`：`version` 必须是 >= 1 的整数、禁危险键、超限拒绝 | **一致**（A5 / A6 已闭合）。主进程只校验形状、不比较版本号，分界例外见 D5 |
| 原子写 tmp + rename | `main.js` `writeAtomic()`，失败时清理 tmp | **一致且优于原实现**；**但缺 `fsync`**（A12，见 DEVIATIONS.md §13） |
| 写入失败被渲染层感知 | `store.js` `persist()` 改为 `await` + 检查 `res.ok`；`save()` 返回 Promise\<boolean\>；`saveState` / `onSaveState(cb)` | **一致**（B4 / A8 已闭合，提示走 i18n） |
| 去掉全量 JSON 深拷贝 | `store.js` 注释说明 IPC 层已做克隆 | **一致**（比 `structuredClone` 更省一次拷贝，且不改变语义） |
| 旧主进程兼容 | `store.js:296` `else if (res && typeof res === 'object') { status = 'ok' }` | **一致**（`test/smoke.js` 的 `store:load → null` 桩仍可工作） |
| 零新增依赖 | `package.json` `dependencies` 仍为 `{}` | **一致** |

### 0.2 契约差异（本文 D1/D2 与实现不同，以实现为准并在此登记）

| 项 | 本文原设计 | 实际实现 | 处置 |
|---|---|---|---|
| 备份文件名 | `luma-data.json.bak1..3` | `luma-data.1.json` … `luma-data.4.json` | **采纳实现**（更短、可读）。本文 D2.1 相应修订 |
| 损坏件文件名 | `luma-data.json.corrupt-<sha1-8>` | `luma-data.corrupt-<sha8>.json` | **一致**（B2 已闭合：内容寻址、同名跳过、永不覆盖） |
| 恢复态的表达 | 独立的 `status: 'recovered'` | `status: 'ok'` + `recoveredFrom` 非空 | **采纳实现**（语义等价且少一个枚举值）。本文 D1.4 修订为：`ok + recoveredFrom` 即恢复态；渲染层的六态 `loadState` 是最终对外形态 |
| 渲染层状态枚举 | 6 态（`ok/missing/corrupt/recovered/future/error`） | 4 态（`ok/missing/corrupt`）+ `Store.recovery` 字段 | **部分采纳**。`future` 与 `error` 两态缺失，必须补（见 A3/A4） |
| 备份环语义 | `.1` = 上一次写入**之前**的状态 | `.1` = **刚写入**的状态（与主文件重复） | **需修正**，见 A1 |
| IPC 通道 | 5 个（含 `store:backups` / `store:restore`） | 3 个 | **需补**，见 A9 |

### 0.3 Blocking —— P0 语义未闭合，**必须本轮修完**

> 以下每一条都经实测复现，不是推测。

#### B1. 损坏态**没有阻断写入**，主文件仍会被种子覆盖 —— **P0 中的 P0 仍未闭合**

**实测**（stub electron 后驱动真实 handler）：

```
=== CASE 1: corrupt primary, then a normal save ===
  load status : corrupt | error: Expected double-quoted property name …
  save        : {"ok":true}
  primary bytes changed by save?  true      <-- 主文件被改写
  primary now contains the seed?   true      <-- 且被换成了种子
```

```
=== CASE 7a: renderer store.js ===
  7a corrupt -> Store.status = corrupt | decks = 3 (seed)
       save(true) after a corrupt load -> bytes written to disk: 1   <-- 写入没有被拦下
```

**为什么这是 P0**：缺陷 1 的本质不是"损坏时显示种子"，而是"**损坏时下一次 save 会用种子覆盖用户数据**"。当前实现做到了前半（`status:'corrupt'` + 种子渲染 + 归档），但**没做到后半**：`store.js` 的 `persist()` 不检查 `recovery.status`，损坏态下任何一次 `save()` 都会把种子写回主文件。

**而且有一条高频触发路径**：`store.js` 的 `load()` 在损坏态下把 `data` 设为种子 → 种子里的 `profile.onboarded === false` → `app.js:327` 弹出引导页 → 用户点"开始"→ `app.js:166` `Store.save(true)` → **主文件当场被种子覆盖**。也就是说，损坏的用户不但没被保护，还被引导着去覆盖。

**修法**（本文 D1.2 / D4.3 的不变式）：

```js
// store.js — persist() 的第一行
if (recovery.status === 'corrupt' || recovery.status === 'future') {
  lastSaveError = 'writes are blocked: the save file is ' + recovery.status;
  return Promise.resolve(false);      // 一个字节都不写
}
```

同时 `reset()` 在损坏态下必须走"**用户显式选择重新开始**"的路径（归档 → 解除阻断 → 写种子），否则设置页的"重置"按钮会静默失效。

**验收**：损坏态下连续调用 10 次 `Store.save(true)`，主文件**逐字节未变**。

#### B2. 损坏件归档是**单个固定名**，第二次损坏会覆盖第一次的归档 —— 第一次损坏的证据永久丢失

**实测**：

```
=== CASE 5: corrupt archive idempotency ===
  first corrupt bytes survive a 2nd corruption? false
  archive now holds : "{\"DIFFERENT broken\":"
```

**修法**：归档名带**内容哈希**，同名已存在则跳过（幂等），永不覆盖：

```js
// main.js — preserveCorrupt(raw)
const hash = crypto.createHash('sha1').update(raw).digest('hex').slice(0, 8);
const target = path.join(app.getPath('userData'), 'luma-data.corrupt.' + hash + '.json');
if (fs.existsSync(target)) return target;      // 同一份内容不重复归档
fs.writeFileSync(target, raw, 'utf8');
return target;
```

`crypto` 是 Node 内置，**零新增依赖**。`corruptPath` 字段已经存在，改名即可，不影响调用方。

#### B3. `decks` 不是数组时**静默换出种子卡组** —— `store.js` 改造前的 `:163` 老缺陷**未修**

**实测**：

```
=== CASE 7c: decks:"oops" ===
  7c decks:"oops" -> Store.status = ok | decks now = 3 seed decks
```

JSON 合法，但 `decks` 类型不对 → 用户全部卡组被换成 3 个出厂卡组，**且状态是 `ok`，用户完全无感**。

**修法**（本文 D3.7 `validateDocument`）：加载后、合并前校验关键路径；违反 → 判 `corrupt`（进只读保护模式），**不用种子覆盖**：

```js
const CRITICAL_SHAPE = { decks: 'array', sessions: 'array', daily: 'object', notes: 'object', moods: 'object' };
// 违反任一条 → recovery.status = 'corrupt'，data = 种子，仅供渲染；并阻断写入（配合 B1）
```

**验收**：构造 `decks:"oops"` 的合法 JSON → `Store.status === 'corrupt'` + 主文件逐字节未变。

#### B4. 恢复态**从未被持续呈现给用户**，且提示文案是硬编码英文

**实测 / 实查**：

- `store.js:424` 暴露了 `get status()` 与 `get recovery()`，但**全仓库没有任何模块消费它们**——`grep -rn "Store\.status\|Store\.recovery" renderer/js` 除 `store.js` 自身外**零命中**。
- 唯一的用户信号是 `UI.toast(..., 'warn')`，而 `ui.js:74` 的 toast **2.4 秒后自动消失**。
- `store.js` 里的三条提示是**硬编码英文**：`'Your save file was damaged…'`、`'Your save was restored from the backup…'`、`'Save failed: '`。`renderer/js/core/i18n.js` **没有新增任何相关键**（实测 grep 只命中历史遗留的 `cred.saveFailed` / `imp.saveFailed`）。
- 这**违反 `docs/ARCHITECTURE.md` §5 的硬规则**："文案走 `t('key')`，中英文都要补"。

**后果**：损坏这件事，用户只在 2.4 秒内被告知一次，之后界面完全正常。而"恢复后的数据其实来自旧备份"这件更严重的事，连一次都没有被告知。

**修法**（本文 D4.4）：

1. `renderer/index.html` 加外壳横幅容器 `#shell-banner`；
2. `renderer/css/app.css` 加 `.shell-banner`（扁平背景 `var(--surface-2)` + 3px 左边框；**禁止渐变、禁止 emoji**）。
   > **2026-11-07 13:5x 修订（采纳实现的按状态取色）**：初稿写的是"一律 `var(--clay)` 左边框"。实现改为**按状态取色**，本 ADR 采纳 —— 因为 `clay` 在本项目里是"**需要你做决定**"的暖色警示（重置按钮就在用它），给一条纯告知性的横幅用 clay 属于**误报**。
   > 约定：`danger`（损坏 / 读取失败）/ `info`（版本过新）用 `var(--clay)`；`warn`（已从备份恢复，纯告知）用 `var(--sand-deep)`。基础样式留 **3px `transparent`** 左边框，保证三种状态下图标都在同一列、不会因边框有无而左右跳。
   > **这条修订不触碰 P0 规则** —— P0 禁的是"紫色→粉色类**渐变**方案"，不是多 token 的状态配色；实现已核验 `.shell-banner` 块内**零 gradient**，颜色 100% 走 token。
3. `renderer/js/app.js` 订阅 `BAIStudy.bus` 的 `store:save-error` / `store:saved`，并根据 `Store.status` / `Store.recovery` 渲染**不可自动关闭**的横幅（损坏态）/ 可关闭的信息横幅（恢复态）；
4. `store.js` 用 `window.Luma.bus.emit('store:save-error', { error })` / `emit('store:saved', …)` 通知外壳——`domain → core` 是合法的向下依赖（`ARCHITECTURE.md` §2），且不碰 DOM；
5. `i18n.js` 的 `en` 与 `zh` **同时**补齐键（可复用 `common.cancel` / `common.confirm` / `common.reset` / `common.close` / `common.save`）。

**注意**：本项目已有 i18n 欠账（zh 表缺 3 键，`OPEN-DECISIONS.md` 第 9 行），**本轮不得再新增缺口**。

### 0.4 Advisory —— 建议本轮闭合，非 P0 阻断

| # | 问题 | 实测/实查 | 修法 |
|---|---|---|---|
| A1 | **备份环语义按 D2.2 修订版定稿** | 13:1x 实现已改为"写前快照"（`.1` = 上一次提交**之前**的状态），契约测试此时是绿的 | **按 D2.2 修订版改**：`.1` = **最近一次成功提交**（与主文件同内容），`BACKUP_COUNT` 3 → **4**，历史深度保持 3 代。理由见 D2.2「修订理由」——写前快照在"用户手改文件 / 磁盘损坏发生在提交之后"这一最常见场景下会**丢用户最后一次改动** |
| A2 | 备份轮转用 `copyFileSync`，**非原子** | `main.js:210/215` | 改为"写 `.tmp` + `rename`"，避免进程在拷贝中途被杀留下半截备份 |
| A3 | **版本高于本版本时照常加载并回写**（无 `future` 态） | CASE 2/7b：`version:999` → `Store.status='ok'`，载荷以 `version:999` 回写，`mergeDefaults` 把 v2 的默认键混进了 v999 文档 | 加 `future` 态：`version > SCHEMA_VERSION` → 不合并、不迁移、**拒绝写入**，提示用户升级 |
| A4 | 迁移链**缺口被静默跳过** | `store.js` `migrateSchema`：`if (!step) break;` 之后仍 `data.version = SCHEMA_VERSION` | 缺口改为**抛错** → `loadState='error'` → 拒绝写入。（今天只有 v1→v2 一条，不触发；但 v3 上线时是一颗地雷） |
| A5 | `writeStore` 接受非整数 / 零 / 负数版本号 | CASE 4：`version:1.5` → ok=true；`version:0` → ok=true；`version:-3` → ok=true | 改为 `Number.isInteger(data.version) && data.version >= 1` |
| A6 | `writeStore` 接受含 `__proto__` 的载荷 → **原型污染向量** | CASE 4：`__proto__ payload -> ok=true` | 递归检查 `__proto__` / `constructor` / `prototype` 并拒绝（`store.js` 的 `Object.assign` 是 `[[Set]]` 语义，会真的换掉原型） |
| A7 | **读取没有大小上限**：2 GB 的坏文件会被整个读进主进程内存 | CASE 4：读取前无 `statSync` | `statSync` 先看 `size > MAX_STORE_BYTES` → 直接判 `corrupt`，不解析（主进程还负责专注锁计时器，不能被拖死） |
| A8 | `lastSaveError` 内部有值但**未暴露到 API** | `store.js:239/255/368` 有变量；`api` 里没有 getter | 加 `get lastSaveError()` |
| A9 | **没有 `store:backups` / `store:restore`** → 用户看不到、也选不了备份；`main.js:226` `recoverStore()` 是**静默自动恢复** | CASE 6：只有 3 个 store 通道 | 补两个通道（`store:backups` 列候选、`store:restore` 按路径恢复，`restore` 必须做路径白名单校验，见 D5.4）。最低要求：在设置页显示备份清单与"从备份恢复"入口 |
| A10 | 写入失败**没有错误码**，UI 无法区分"磁盘满"和"文件被占用" | `writeStore` 返回 `{ok, path, error}` | 返回值加 `code`（`TOO_LARGE` / `INVALID_PAYLOAD` / `INVALID_VERSION` / `WRITE_FAILED`），UI 据此给不同文案（"请关闭正在打开该文件的程序" vs "磁盘空间不足"） |
| A11 | **恢复旧备份时，当前的主文件没有被归档** —— 用户从备份恢复一个更早的版本时，**当前那个完好的存档被直接覆盖，没有任何副本** | `main.js` `restoreFrom()`：`if (!current.ok && current.raw) archiveCorrupt(current.raw)` —— **只在主文件已损坏时才归档**；主文件完好时直接 `writeAtomic(file, candidate.raw)` 覆盖 | **无条件归档**：恢复前把当前主文件的内容存成一份归档（复用 `archiveCorrupt` 的内容寻址机制即可，只是语义不同）。否则"恢复更早版本"这个动作本身就是一次不可逆的数据丢弃 |
| A12 | **原子写没有 fsync** —— "写 tmp → rename" 保证的是**不会读到半截文件**，但不保证**掉电后内容还在** | `main.js` `writeAtomic()` = `writeFileSync` + `renameSync`，全文件 grep **无 `fsync`/`fdatasync`**；而 `docs/contracts/ipc-contract.yaml` 的 `store:save` 说明里已经承诺了"tmp -> **fsync** -> rename" | 写 tmp 时用文件句柄 `fs.writeFileSync(fd, …)` + `fs.fsyncSync(fd)` + `close` + `rename`。SSD 上单次 fsync 约 1–5 ms，而保存是 240 ms 防抖且只在真实操作后触发，成本可接受。**这是契约已经承诺、实现没兑现的一项** |
| A13 | `docs/contracts/ipc-contract.yaml` 定义了 `store:repair` 通道，但 **主进程没有实现它** | YAML 第 73 行有 `store:repair`（"从备份恢复。备份 .N 被**复制**成主文件，备份位保留，用户可反悔"）；`main.js` 只有 `store:load/save/path/backups/restore` | 二选一：**① 删掉 YAML 里的 `store:repair`**（它的语义与 `store:restore` 完全重复，且 `store:restore` 的实现已经是"复制、备份位保留"的语义，符合 YAML 对 repair 的描述）；**② 标 `status: planned`**。**建议 ①**——两个语义相同的通道是维护负担，且渲染层不知道该调哪个 |
| A14 | **归档失败时仍然覆盖损坏的主文件 → 取证材料被静默销毁** | `main.js` `writeStore()`：`snapshotPrimary();` —— **返回值被丢弃**。主文件损坏时 `snapshotPrimary()` 会去归档它，但归档本身可能失败（磁盘满 / 目录只读 / 权限变更）；失败后代码继续往下写，**损坏字节当场被永久销毁，且不报任何错** | 按 D1.3.1 **闸二**：检查 `snapshotPrimary()` 的返回值，`reason==='corrupt' && !corruptPath` → **拒绝写入**，返回 `{ok:false, code:'DAMAGED_PRIMARY'}`。**这道闸对 `store:reset` 同样生效**——宁可让"重新开始"失败并报错，也不能静默销毁证据 |
| A16 | **`store:reset` 实现了但 preload 没暴露 → 损坏态下用户被困住** | `main.js:703` 有 `ipcMain.handle('store:reset', (_e, data) => writeStore(data, { force: true }))`；`store.js` 的 `reset()` 也确实走 `bridge.reset(data)`；**但 `preload.js` 的 store 桥只有 load/save/path/backups/restore** → `typeof bridge.reset === 'function'` 为 false → 回落到 `save(true)` → 主进程按闸一拒绝（`WRITE_BLOCKED`）→ **设置页的"重置"按钮在损坏态下静默无效** | **`preload.js` 补一行桥**：`reset: (data) => ipcRenderer.invoke('store:reset', data)`。**这一行的优先级最高**——它是损坏态下用户**唯一的出路**；没有它，闸一把用户关在保护态里却不开门。见 D1.3.3 |
| A17 | **损坏态下的重置确认文案是不准确的** | `renderer/js/modules/settings/index.js` 的重置按钮用**固定**文案 `settings.resetBody`（"All decks, cards, sessions, notes and goals will be deleted. This cannot be undone."）。**损坏态下这句话是错的**：用户的卡片组与学习记录**从未被载入**（渲染层手里是种子），不存在"被删除"；真正发生的是"损坏的主存档被出厂种子覆盖，损坏字节保留在归档里"。而损坏态下**这个按钮是用户唯一的出路**，对话框既没说清会覆盖那个损坏的文件，也没告诉他损坏件在哪 | 损坏态换一条专用文案，明确三件事：① 存档已损坏；② 重置会用出厂种子**覆盖**它；③ 损坏的原始内容保留在 `<corruptPath>`（可点开查看）。见 D1.3.4 与 D4.5「三条出路」——**每条出路都必须说清它对用户数据做什么** |
| A18 | **`Store.reset()` 把主进程返回的错误丢了** | `store.js`：`bridge.reset(data).then((res) => Boolean(res && res.ok))` —— 只取 `ok`，`res.error` 直接丢弃。于是失败时渲染层**拿不到"为什么失败"**（磁盘满？权限？），只能弹一条不含原因的话 | 失败时把 `res.error` 存进 `lastSaveError`（或 emit 一个带 error 的事件），前端即可显示真实原因。**与 A17 同一个根**：失败反馈必须准确，编一个原因和说谎一样糟 |
| A19 | **`reset()` 是"先换内存、后写盘"** | `store.js` `reset()`：`data = seedData()` 在写盘**之前**执行。写盘被闸门拒绝时，**内存已经是出厂种子、磁盘还是损坏文件** —— 渲染层显示一个全新的空状态，而磁盘上的东西没被动过。用户看到的是"应用把我的数据清了"，而磁盘上其实还在 | **改成"先写盘、成功后再换 `data`"**：写成功才提交内存状态的切换。**这比让前端补一次 `load()` 更干净** —— 前端的补偿性 reload 是为了掩盖这个顺序问题，顺序对了它就不需要了 |
| A20 | **损坏件路径无法点开查看** | `preload.js` 只有 `shell:open-external`（只放行 `http`/`https`），没有打开本地文件的通道。损坏件路径只能做成等宽可选中的文本 | 加一条**受限**的本地定位通道：**优先 `shell.showItemInFolder(path)`**（在文件管理器里定位，**不执行**任何东西）而不是 `shell.openPath`（会按关联程序**执行**该文件 —— 损坏件是用户数据，让系统去"打开"它本身就有风险）。该通道必须与 `store:restore` 同样的**路径白名单**：只接受 `app.getPath('userData')` 目录下的 `luma-data.corrupt-*.json` / `luma-data.*.json`，`path.resolve` 后比 `dirname`，不能用 `startsWith` 前缀比较 |
> **A11 与 A1 是同一条不变式的两个面**：`restoreFrom()` 覆盖当前主文件时，如果 `.bak1` 是"上一次提交之前"的旧内容，那么**当前这个完好的存档就此消失**（既没归档，备份环里也没有）。这给 D2.2 修订版的"镜像语义"提供了**第二条独立论据**：`.bak1` 必须是"最近一次成功提交"，恢复路径才能依赖它兜底。

### 0.5 与 team-lead 现状描述不符之处（以代码为准）

| team-lead 的描述 | 实测结果 | 结论 |
|---|---|---|
| "`node_modules` 里 63 个包全是 electron 的传递依赖" | 顶层 64 个目录；`package.json` 的 `dependencies` 为 `{}`，`devDependencies` 仅 `electron@^33.0.0`（实际装 33.4.11） | **零运行时依赖成立**（数字差异无关紧要） |
| "`main.js`（431 行）… `store.js`（387 行）… `programs.js`（626 行）… `curriculum.js`（529 行）" | 与改造前完全一致 | 引用准确 |
| "`main.js:116-123` readStore 损坏 == 不存在" | 准确（改造前） | 准确 |
| "`store.js:151-153` mergeDefaults 回退出厂种子" | 准确（改造前） | 准确 |
| "`store.js:189-196` persist() 未 await、未 catch、未检查 ok" | 准确（改造前） | 准确 |
| "`main.js:323-324` store:load/store:save 无校验" | 准确（改造前） | 准确 |
| "`programs.js:24` DEFAULTS.version: 1 形同虚设" | 准确（改造前）；**现已删除**，切片改读 `Store.version` | **已闭合** |
| "`curriculum.js:28-33` DEFAULTS 无 version" | 准确 | 准确 |
| "`store.js:129-143` migrateGame 是唯一真实迁移，是孤例" | 准确。**现已升级为完整的版本链 + 切片级 per-item 迁移** | **已闭合** |
| "`main.js:350-368` file:save-png / `375-392` file:save-text 已做严格校验，风格可照抄" | 准确 | 准确 |
| "`app.js:221-227` 模块级错误边界 / `kernel.js:55` bus 监听器隔离" | 准确 | 准确 |
| — | **任务书与 `OPEN-DECISIONS.md` 第 3 行均未提及，但影响 P0 可回滚性**：13:03 前后，`D:\Astudy`（现址 `D:\BAIStudy`，目录已整体迁移，内容一致）补齐了 `.git`、`package-lock.json`、`test/unit/`（含 `store.test.js`）、`test/e2e-storage.js`、`test/run-suite.js`、`test/guard-visual-rules.js`，并接入 eslint / prettier / husky / electron-builder | **与事实已不符，本行按最新状态更正。** 12:5x 核对时 `git log` 仍报 `branch 'main' does not have any commits yet`（仓库已初始化但尚无 commit）；**13:2x 起已有 5 个 commit**（CI 门禁 / lockfile / electron-builder / lint 规范 / 治理文件与 ADR 记录），**版本控制回滚点已建立** | **已闭合。** A1（备份环深度）当初从"建议项"升为"必须修"的理由（"没有 git 兜底时备份环是唯一退路"）已不成立——**现在备份环与 git 双重兜底**，A1 的修复从"必须"回落到"应该" |

### 0.6 可执行验收：`test/storage-contract.js`

本 ADR 的"端到端验证步骤"已落地为一个**可直接运行**的契约测试：

```bash
cd D:/BAIStudy
node test/storage-contract.js       # 纯 Node，不需要 Electron；退出码 1 = 有红线未闭合
```

它 **stub 掉 `electron` 后驱动真实的 `main.js`**，并 **复用 `test/unit/helpers/load-domain.js` 的 VM realm 驱动真实的 `store.js`** —— 测的是出货代码本身，不是副本。

它把本文的 T1–T44 收敛成 61 条可执行断言，覆盖：损坏判定、损坏件归档幂等、备份环代际、写入校验（形状/版本/危险键/大小）、写入失败不破坏磁盘与备份环、损坏态写阻断、新版存档不回写、关键路径类型错判损坏、保存失败可见性、i18n 完整性、外壳横幅存在性。

**当前状态：68 条通过 / 7 条失败**（失败项即 A1 的三条、T25 的两条、T28 的两条）。另 A11 / A12 / A13 三条暂无自动化断言，需人工核对。全部修完后重跑，应到 75/0。

> 该文件与 QA 的 `test/e2e-storage.js`（真 Electron 内跑真 main.js）、`test/unit/store.test.js`（VM 单测）有交叠。**取舍由 QA 决定**：主进程那部分建议以 e2e 为准，渲染层那部分建议折进 `test/unit/store.test.js`。无论怎么取舍，**§0.3/§0.4 列出的不变量必须最终有地方断言**。

---

## Background

BAIStudy 的全部产品价值等于用户累积的卡片组与学习历史。这些数据目前只有一个落盘位置：

`%APPDATA%/BAIStudy/luma-data.json`（单文件 JSON）

本轮 P0 的任务书已核实四个缺陷。逐条复核代码后，确认成立，且比描述更严重的一处是：**损坏的语义在主进程边界上就已经被销毁**，渲染层在物理上不可能感知到它。

| # | 缺陷 | 代码位置（已逐行核对） | 后果 |
|---|---|---|---|
| 1 | 损坏静默清零 | `main.js:116-123` `readStore()` 的 `catch` 返回 `null`；`store.js:151-153` `mergeDefaults()` 把 `null` 解释为"回退出厂种子" | 下一次任意 `save()` 用种子覆盖用户全部学习记录。**无备份、无提示、不可逆** |
| 2 | 无版本驱动迁移 | `store.js:32` `version: 1` 从不被读；`programs.js:24` `version: 1` 从不被读；`curriculum.js:28-33` `DEFAULTS` 无 version | 加字段靠"到处补默认值"，无升级路径、无回滚点 |
| 3 | 写入失败静默丢弃 | `store.js:189-196` `persist()` 未 await、未 catch、未检查 `{ok:false}` | 磁盘满 / 文件被占用 / 权限不足时，用户以为存上了，实际没有 |
| 4 | IPC 无校验 | `main.js:323-324` | 任意结构直接落盘，无大小上限 |

**缺陷 1 的关键放大器（本轮新增认定）**：`store.js:151-170` 的 `mergeDefaults()` 里，`store.js:163` 是 `out.decks = Array.isArray(loaded.decks) ? loaded.decks : base.decks;`。也就是说，**即使 JSON 完全合法**，只要 `decks` 不是数组（被手工编辑过、被截断后又被某个工具"修复"成 `{}`），用户的全部卡组同样会被静默替换成出厂种子。这说明"JSON 合法"与"文档有效"是两件事，必须分开判定——这是本 ADR 引入 `validateDocument()` 的原因。

**必须保护的正面资产（迁移时不得破坏）**

- `store.js:129-143` `migrateGame(base, loaded)` 的分层合并写法——它是本项目唯一的真实迁移范例，本 ADR 的迁移链以它为原型扩展。
- `main.js:125-136` 的 tmp + rename 原子写入——语义正确，只缺轮转与校验。
- `main.js:350-368` `file:save-png` 与 `main.js:375-392` `file:save-text` 的严格校验范式——`store:*` 直接照抄这个风格。
- `app.js:221-227` 模块级错误边界、`kernel.js:55` bus 监听器隔离——错误传播链可以直接挂在 bus 上而不必新建机制。

**架构约束（不可协商）**

1. **零第三方运行时依赖**。`package.json` 的 `dependencies` 为 `{}`，`devDependencies` 只有 `electron`。`node_modules` 顶层 64 个目录全部是 Electron 的传递依赖。本 ADR **不引入任何新依赖**——所需能力（`fs`、`path`、`crypto`）都是 Node 内置。
2. **无构建工具**。原生 JS + IIFE 命名空间 + `<script>` 标签装配。新增文件必须在 `renderer/index.html` 显式引入。
3. **分层方向不可逆**（`docs/ARCHITECTURE.md` §2）：`core` 不认识 `domain`，`domain` 不碰 DOM、不认识 `modules`，`modules` 只通过 `ctx` 拿共享服务。

---

## Decision

总纲：**把"文件完整性"和"数据结构演进"拆成两层，各归其位。**

```
┌─ 主进程 main.js ────────────────────┐   ┌─ 渲染层 store.js ─────────────────┐
│ 懂字节，不懂 schema：                 │   │ 懂 schema，不碰字节：              │
│  · 读文件 / 判损坏 / 大小上限         │   │  · CURRENT_VERSION / MIGRATIONS    │
│  · 原子写 + 备份环轮转                │   │  · NORMALIZERS（per-item 归一）    │
│  · 损坏件归档 / 备份清单 / 恢复       │   │  · validateDocument（文档有效性）  │
│  · 危险键与 payload 形状校验          │   │  · mergeDefaults（保留现状）       │
└──────────────┬───────────────────────┘   └──────────────┬───────────────────┘
               │  store:load / store:save / store:backups / store:restore
               │  {status,data,error,recoveredFrom}  /  {ok,path,error,code}
               └──────────────┬────────────────────────┘
                              ▼
                     app.js（外壳，唯一允许触碰 DOM 的层）
                     └─ 持久化横幅 + UI.modal 决策 + UI.toast 瞬时回声
```

主进程**完全不理解** `decks`/`settings`/`programs` 长什么样；渲染层**完全不知道**文件在磁盘上的路径布局。这条分界线是本 ADR 的核心，它同时解决了"迁移链放哪一层"和"谁负责发现损坏"两个问题。

---

### D1. 损坏 vs 不存在的区分契约

> **实现注记（2026-11-07 12:53）**：本文原设计用独立的 `status:'recovered'` 表示"从备份恢复"。实现改为 **`status:'ok'` + `recoveredFrom` 非空**（`main.js:257` `readStore()` / `main.js:226` `recoverStore()`）。语义等价、少一个枚举值、且 `recoveredFrom` 天然能指出"恢复自哪一份"。**采纳实现**。下文凡提到 `status:'recovered'` 处，一律读作"`ok` 且 `recoveredFrom` 非空"。
> 另：实现额外返回 `path` 与 `corruptPath` 两个字段，本文原设计没有。**采纳**（`corruptPath` 正是 B2 要改成内容寻址的字段）。

#### D1.1 三态判定与四态返回

`readStore()` 不再返回"数据或 null"，而是返回**一个带判定的对象**。判定顺序严格如下：

```
1. 文件不存在 (ENOENT)                → status: 'missing'   data: null
2. 文件存在但 stat.size > 64 MiB      → status: 'corrupt'   data: null  error: 'file too large'
3. 文件存在但读失败 (EACCES/EBUSY/…)  → status: 'corrupt'   data: null  error: <errno message>
4. 读成功但 JSON.parse 失败           → status: 'corrupt'   data: null  error: 'invalid JSON: …'
5. 读成功、JSON 合法但根不是对象
   （null / 数组 / 数字 / 字符串）      → status: 'corrupt'   data: null  error: 'root is not an object'
6. 以上都过，但备份环里找到可解析的备份 → status: 'recovered' data: <备份内容> recoveredFrom: <备份路径>
7. 全部通过                          → status: 'ok'        data: <解析结果> recoveredFrom: null
```

关键点：**第 5 条是新增的**。`JSON.parse('[]')` 成功，但 `[]` 不是文档。当前 `main.js:119` 会把它当成合法数据交给 `mergeDefaults()`，然后 `mergeDefaults` 走 `Object.assign({}, base, [])` 分支——用户数据同样被清空。**根不是普通对象，一律判损坏。**

#### D1.2 形状定稿

```js
// 主进程 readStore() 返回
{
  status: 'ok' | 'missing' | 'corrupt' | 'recovered',
  data: object | null,          // status==='ok'|'recovered' 时为解析出的普通对象；否则 null
  error: string | null,         // 人类可读原因（损坏时必有）
  recoveredFrom: string | null  // status==='recovered' 时 = 备份文件的绝对路径；否则 null
}
```

**为什么是这四个字段，而不是 `{status, data, error, recoveredFrom}` 之外再加 `path`/`size`/`mtime`**：路径与文件元信息属于"恢复 UI 需要但加载路径不需要"的信息，它们走独立的 `store:backups` 通道（见 D6.3）。把两类信息塞进同一个返回体会让加载结果对象的形状随 UI 需求漂移——那正是我们要消灭的"形同虚设"。

**为什么 `recoveredFrom` 是路径而不是布尔**：损坏恢复是一个**需要用户决策**的场景（"从哪个备份恢复？"），UI 必须能列出候选并按时间排序。一个布尔值表达不了"恢复到哪一份"。同时它天然承担了"数据来自备份而非主文件"的举证责任。

#### D1.3 损坏件另存策略

**永不删除、永不覆盖损坏的主文件。**

检测到主文件损坏时，主进程把它复制到：

```
luma-data.json.corrupt-<sha1-8>
```

- `<sha1-8>` = 损坏原始字节的 SHA-1 前 8 位十六进制（Node 内置 `crypto`，零依赖）。
- **同名已存在则跳过**——用内容哈希做幂等键，反复加载同一份坏文件不会堆积归档。
- 归档失败（userData 目录只读等）**不得影响加载**，try/catch 吞掉即可。
- 归档时机：**加载时立刻归档**（而不是等到写入时），因为在恢复模式下写入被阻断，主文件会一直原地不动，用户需要能立刻找到它。

归档的目的不是"备份"，而是"取证"：用户可以手工打开它、用文本编辑器抢救其中未被截断的片段、或者把它发给开发者。

#### D1.3.1 主进程保护已知损坏的主存档（两道独立的闸）

> **2026-11-07 13:4x 修订**：本节初稿只有一道闸（"归档失败时拒绝写入"）。复核时发现**另一条更靠前的闸**才是根本的那道 —— 由主进程记录"主存档已损坏"，让**例行写入**一律被拒，只有用户**显式选择重新开始**才能写入。本节改为两道闸，**第二道是第一道的前提**。

**闸一 · 主存档已损坏 → 例行写入一律被拒**

```
主进程状态：damagedPrimary（已知损坏主存档的原始字节）

writeStore(data, options):
  if (damagedPrimary && 当前主存档字节 === damagedPrimary && !options.force) {
    return { ok:false, code:'WRITE_BLOCKED',
             error:'the save file is damaged and protected: restore a backup before writing again' };
  }
```

**为什么这道闸必须由主进程自己守**：渲染层的 `writeBlocked` 保护的是**体验**（用户看到提示、界面不崩）；**文件层的不变式保护的是数据**。主存档是主进程的地盘 ——"一个已知损坏的主存档不被例行写入覆盖"这条性质，理应由它自己保证，**而不是指望每一个调用方都记得自己是第几个**。

**没有这道闸会怎样**（这是它必须存在的理由）：渲染层已经在损坏态阻断发送，所以常规保存走不到主进程；**但只要有别的路径发来一次保存**（代码缺陷、将来新增的写入口、误操作），主文件就被换成新载荷。下一次启动看到的是一份**完全合法的**存档，`status = 'ok'`，**用户被静默重置** —— 损坏现场只剩一个用户不会再打开的归档文件。**这正是本轮 P0 要消灭的"损坏静默清零"，只是换了个更隐蔽的路径。**

**唯一的例外是用户显式选择"重新开始"**，那是一次有意的、可辨识的覆盖，实现为**独立的 `store:reset` 通道**（而不是给 `store:save` 加一个布尔开关 —— 独立通道让"这次写入是例行的还是显式的"在**调用点**上一眼可辨，不依赖调用方记得传参）。`store:restore` 不受此闸约束：它写的是用户**指名要恢复的那一份**，是明确授权。

**闸二 · 归档失败 → 写入必须被拒绝（损坏字节绝不从磁盘上消失）**

```
  const snap = snapshotPrimary();
  if (snap.reason === 'corrupt' && !snap.corruptPath) {
    // 归档失败 → 损坏字节即将被永久销毁 → 拒绝写入
    return { ok:false, code:'DAMAGED_PRIMARY', error:'the damaged save could not be archived' };
  }
```

**为什么第二道闸仍然必要**：闸一拦住的是"例行写入"，但**显式的 `store:reset` 仍然会覆盖损坏的主文件**。这时损坏字节唯一的去处就是归档 —— 如果归档本身失败（磁盘满、userData 目录只读、权限变更），而代码继续往下写，损坏字节**当场被永久销毁，而且不报任何错**。这是"取证材料被静默销毁"，与"静默清零"同类，只是方向相反。

**闸二必须拦得住"归档失败"的三种形态**——只测其中一种是不够的：

| 形态 | 表现 | 闸二怎么拦 |
|---|---|---|
| ① **写不出来** | 磁盘满 / 目录只读 / 权限变更 → `writeFileSync` 抛错 | 归档函数返回 `''` → 调用方拒绝写入 |
| ② **路径被非文件占住** | 归档路径被一个**目录**占住 → **写都不会发生**（幂等快捷路径直接短路了） | 快捷路径必须**确认那是一个普通文件**才算"已归档"；否则返回 `''` → 调用方拒绝写入 |
| ③ **磁盘上已有一份半截的归档** | 上一次归档写到一半崩了 → 路径上留着一个**不完整**的文件；它**是普通文件**，于是被形态②那条快捷路径当成合法归档接受 | 快捷路径必须**校验内容**（大小 + 内容哈希都对得上）才算"已归档"；否则**重写**它。并且归档写入本身必须是**原子的**（tmp + rename），让半截归档**根本不可能存在** |

**形态 ② 与 ③ 是同一条捷径的两副面孔。** 那条幂等快捷路径的**职责**是"同一份字节不重复归档"，但它用 `fs.existsSync()` 来判断"在不在"，而：

- `fs.existsSync()` **对目录也返回 true** → 把"归档失败"翻译成"已经归档过了"（形态②）；
- 一个**半截文件**也满足 `isFile()` → 把"归档不完整"翻译成"已经归档过了"（形态③）。

两者都是**同一个后果**：调用方拿到路径、以为取证成功、照常写入，**损坏的原始字节被销毁且不报任何错**。

**修法（一次解决形态②与③）**：快捷路径只有在**确认目标确实是这份字节**时才成立，否则不短路、让写入自己去撞墙（目录占位 → `writeFileSync` 抛 EISDIR → 归档函数返回 `''` → 闸二中止写入）；**并且归档本身要原子写**，让半截归档不可能存在：

```js
if (fs.existsSync(target)) {
  try {
    const st = fs.statSync(target);
    if (st.isFile() &&
        st.size === Buffer.byteLength(raw, 'utf8') &&
        contentHash(fs.readFileSync(target, 'utf8')) === hash) {
      return target;               // 确实是这份字节，已经归档过了
    }
  } catch (_) { /* 落到下面重写 */ }
}
const tmp = target + '.tmp';
fs.writeFileSync(tmp, raw, 'utf8');
fs.renameSync(tmp, target);          // 原子：证据文件永远不会是半截的
```

**为什么"证据文件本身也必须原子"是一条独立要求**：闸二问的是"**损坏字节有没有被保住**"。一份半截的归档**不是**损坏字节的完整副本 —— 它只是"证据存在"的错觉。**证据必须是完整的，否则"取证"这件事本身从根上就不可靠。** 这条与主写入路径的原子性（A12 / D5.2）是同一条原则的两处应用。

**形态 ④（归档成功但主进程随后崩了）不归闸二管** —— 证据已落盘，主进程死在 rename 之前，那由 fsync + 原子写兜底。

#### D1.3.2 每道闸都必须枚举它要拦住的失败形态（写法要求）

这一轮出了三次同源的漏网，**根因完全一样**：

| 事件 | 闸 | 漏在哪 |
|---|---|---|
| **A16** | 闸一（保护损坏主存档） | 闸装上了，**门把手没装** —— 渲染层够不着强制写入的通道，用户被关在保护态里 |
| **A14 形态②** | 闸二（归档失败即中止） | 只堵了"写不出来"一种入口，"路径被占住"从另一个门进来了 |
| **F1** | e2e 的 userData 隔离 | 10 个套件里唯一没隔离的那个 —— 测试自己污染了用户存档 |

**共同形状：闸看起来闭环，其实只堵了一种入口。** 所以本 ADR 立一条**写法要求**：

> **每一道闸都必须枚举它必须拦住的失败形态，逐个配一条断言。只测一种形态的闸，等于没有闸 —— 因为它会让人误以为这一条已经安全。**

配套的两条纪律：
1. **"测试全绿"不等于"不变式成立"** —— 一条绿色的测试组只证明**它测的那条形态**没问题。A14 的闸二在形态①修好后测试是全绿的，形态②/③照样漏。
2. **可达性也要测** —— 闸一的实现会把闸二的测试路径**遮住**（先 `store:load` 过，主进程就知道主文件损坏，闸一直接拒掉，根本走不到归档那一步）。所以"归档失败"的断言必须写成"**先健康 load → 再外部弄坏 → 再保存**"才测得到闸二。**写测试时要确认自己真的走过了那扇闸。**

```js
if (fs.existsSync(target)) {
  try {
    if (fs.statSync(target).isFile()) return target;   // 同一份字节，不重复归档
  } catch (_) { /* stat 失败 → 落到下面的写入，让它报真实的失败 */ }
}
fs.writeFileSync(target, raw, 'utf8');   // 路径被目录占住时这里抛错 → catch → 返回 ''
return target;
```

**同一条不变式在 `restoreFrom()` 上同样成立** —— 它走的是同一个归档函数，所以修复必须落在**归档函数本身**，而不是某个调用点。

**两道闸的关系**：闸一保证"没有授权就不写"，闸二保证"授权了也要先把证据保住"。**闸二对 `store:reset` 同样生效**——宁可让"重新开始"失败并报错，也不能静默销毁证据。

**这一条与 D3.5 是同一种设计取向**：失效方向要朝"拦"的一边。守卫要默认拦、豁免要显式申请；保护要默认开、豁免要显式申请。

#### D1.3.3 闸一需要渲染层有一条真实的出路（否则用户会被困住）

闸一 + 渲染层的 `writeBlocked` 一起，会产生一个必须被正视的后果：**在损坏态下，用户如果既不能恢复备份、也不能"重新开始"，就被困住了**——而"被困住"比"数据被覆盖"更让人绝望（后者至少还能用）。

所以 ADR D4.3 要求的 "`reset()` 在损坏态下**就是**那个'显式选择重新开始'的动作"是**硬要求**，不是可选的优化。它要求：

1. `preload.js` 必须暴露 `store:reset`；
2. `store.js` 的 `reset()` 必须走**强制路径**（`bridge.reset(data)`），而不是回落到普通 `save()`；
3. **必须有一条断言保证这条路径没断** —— "主进程实现了但 preload 没暴露的通道 = 死代码"，本轮已经真实发生过一次（`store:reset` 实现了、`store.js` 也调用了，但 `preload.js` 忘了暴露，导致设置页的"重置"按钮**静默无效**）。现在 `test/storage-contract.js` 有一条断言遍历 `main.js` 里全部 `store:*` 通道，逐个检查 `preload.js` 是否暴露，**这类缺口以后会自动变红，而不是等用户去发现**。

#### D1.3.4 `store:reset` 的粒度：不为将来拆分通道

> 裁决（2026-11-07 13:5x）：主进程**不需要知道"用户想干什么"** —— 渲染层组装快照，主进程只负责"覆盖写入"。

**问题**：将来产品若要区分「恢复出厂（覆盖）」与「重置为默认偏好（保留卡片）」，`store:reset` 这条通道的粒度要不要重定？

**裁决：不需要。通道不用改，契约的措辞改。**

1. **force 与非 force 只在"主存档已知损坏"时才有区别。** 健康态下二者完全等价 —— 因为没有损坏的主存档需要保护，闸门根本不触发。而**唯一真正需要 force 的场景就是损坏态**，损坏态下又只有"重新开始"一个合理动作（渲染层手里是种子，没有用户数据可保留）。所以"粒度不够用"这个担心在实践中不会发生。

2. **快照内容由渲染层决定。** 将来要"只重置偏好、保留卡片"，渲染层组装一份"偏好取种子默认值、卡片与历史保留"的快照，调用**同一个** `store:reset` 即可 —— **主进程一行都不用改**，因为它写的是"这份快照"，不是"恢复出厂"。

3. **契约的措辞应表述为「覆盖写入（绕过已知损坏主存档的保护）」，而不是「恢复出厂」。** 前者是通道能力，后者是渲染层策略。主进程不区分、不应该区分。

4. **不改名。** 把 `store:reset` 改成 `store:overwrite` 之类要动 `main.js` / `preload.js` / `store.js` / 契约 YAML 四处，换来的只是"名字中性"。**把语义边界写进契约 description 更便宜也更有用**——本节即为该 description 的内容。

**但这条裁决带出一条必须补的边界：损坏态下的重置确认文案，现在是不准确的。**

`renderer/js/modules/settings/index.js` 的重置按钮用的是**固定**文案 `settings.resetBody`：
> "All decks, cards, sessions, notes and goals will be deleted. This cannot be undone."

**在损坏态下这句话是错的**：用户的卡片组与学习记录**从来没有被载入过**（渲染层手里是种子），不存在"被删除"；真正发生的是"**损坏的主存档被出厂种子覆盖**，损坏的原始字节保留在归档文件里"。而且在损坏态下，**这个按钮是用户唯一的出路**（闸一把用户关在保护态里，只留这一扇门），对话框却既没说清"会覆盖那个损坏的文件"，也没告诉他损坏件在哪。

**要求**：损坏态下的确认文案必须换一条，明确说清三件事：
1. 存档已损坏；
2. 重置会用出厂种子**覆盖**它；
3. 损坏的原始内容保留在 `<corruptPath>`（可点开查看）。

这属于 D4.5「三条出路」的直接要求 —— **每条出路都必须说清它对用户数据做什么**。缺了这一点，"知情权优先于便利性"就只做了一半。

#### D1.4 渲染层六态

主进程四态之外，渲染层要额外表达两种它才有能力判断的状态：

```js
window.Store.loadState
// 'ok'       主文件正常载入（可能已迁移）
// 'missing'  首次运行，无文件
// 'recovered'主文件损坏，已从备份恢复（主文件已归档）
// 'corrupt'  主文件损坏且无可用备份 → 只读保护模式
// 'future'   文件的 version 高于本版本 → 拒绝合并、拒绝写入
// 'error'    意外失败（IPC 异常 / 迁移链断裂）→ 拒绝写入
```

对应 `window.Store.loadError`（`string | null`）与 `window.Store.recoveredFrom`（`string | null`）。

**`future` 状态的必要性**：`data.version > CURRENT_VERSION` 意味着文件由更新版本写入（用户降级了应用）。此时任何迁移都是错的（我们不知道新版本长什么样），任何写入都是破坏性的（会用旧 schema 覆盖新 schema）。所以：**不合并、不迁移、不写入**，只提示用户升级。`data` 保持 `null`，界面渲染种子数据。

**`error` 状态的必要性**：迁移链断裂（缺口、抛错、守卫触发）必须与"文件损坏"区分开——前者文件是好的，只是我们的迁移有问题；后者文件本身坏了。两者 UI 文案与恢复动作不同。

---

### D2. 备份轮转策略

> **实现注记（2026-11-07 12:53）**：实现采用 `luma-data.1.json` / `luma-data.2.json` / `luma-data.3.json`（`main.js:138` `backupFile(n)`）作为备份文件名，而非本文原设计的 `luma-data.json.bak1..3`。**采纳实现命名**（更短、可读）。
> 实现的**轮转时机与本文 D2.2 的核心不变式一致**：`main.js:316` 的 `rotateBackups()` 在 `writeAtomic()` 成功之后才执行，写失败时环不前进。
> 但**环的语义与本文不同**（`.1` 是"刚写入的状态"而非"上一次写入之前的状态"），导致有效恢复深度只有 2 代 —— 见 **A1**，必须修。

#### D2.1 份数与命名

```js
const BACKUP_COUNT = 3;
```

```
luma-data.json            主文件
luma-data.json.bak1       最近一次成功写入之前的状态
luma-data.json.bak2       再往前一次
luma-data.json.bak3       再往前一次（最老保留）
luma-data.json.corrupt-<sha1-8>   损坏件归档（只增不轮转）
```

**为什么是 3 份，而不是 1 或 5**：

- **1 份不够**。备份环要覆盖的不只是"IO 损坏"这一类，还有"**JSON 合法但内容是错的**"这一类——迁移 bug、`reset()` 被误触发、某个模块写坏了某个字段。这类损坏在读取时完全无法检测，只有**时间上分离的多个副本**才能救回来。1 份备份和主文件是同一时刻的快照，对这一类零帮助。
- **2 份是下限**，能覆盖"上一次写入把数据写坏了"。
- **3 份**再往后，收益急剧衰减：用户能接受"回到 3 个版本之前"已经很宽容了，而磁盘成本是线性的。
- **5 份及以上否决**：本文件的典型体积在 1 MB 以内，5 份也才 5 MB；但恢复 UI 里排 5 个时间戳相近的候选对用户是负担而不是帮助。

#### D2.2 轮转时机——**提交后镜像 + 四份环**

> **2026-11-07 13:20 修订（重要）**：本节初稿写的是"写前快照 → `.bak1` = 上一次提交**之前**的状态"。
> 经与 `docs/decisions/DEVIATIONS.md` §1 的裁决对照，发现初稿在**最常见的恢复场景**下会丢用户最后一次改动，详见下方"修订理由"。**本节已按修订后的方案改写**，实现侧需要相应调整（本文 §0.4 A1）。

这是本 ADR 最容易被实现错的一点，所以把时序钉死：

```
writeStore(data) 的写入序列：

  ① 校验（形状 / version / 危险键 / 大小）——不通过直接返回 {ok:false}，不碰磁盘
  ② 写载荷：luma-data.json.tmp ← JSON.stringify(data, null, 2)
  ③ rename(luma-data.json.tmp → luma-data.json)   ← 原子提交点
  ④ 仅当 ③ 成功时执行环轮转（**先移位，再放入最新**）：
       unlink(.bak4)                    （若存在）
       rename(.bak3 → .bak4)            （若存在）
       rename(.bak2 → .bak3)            （若存在）
       rename(.bak1 → .bak2)            （若存在）
       copyFileSync(主文件 → .bak.tmp)   （把"刚提交的内容"复制到临时名）
       rename(.bak.tmp → .bak1)          （原子换入；主文件此刻已是最新好状态）
  ⑤ 若 ③ 失败：unlink(.bak.tmp)（主文件原封未动，仍是完好的；环不动）
  ⑥ 返回 { ok:true, path, backup: <.bak1 路径> }
```

**轮的语义（`BACKUP_COUNT = 4`）**：

| 槽位 | 内容 | 含义 |
|---|---|---|
| `luma-data.json` | 最新好状态 | 活的存档 |
| `luma-data.1.json` | **与主文件同内容** | 最近一次成功提交的内容（主文件被外部破坏时的救命副本） |
| `luma-data.2.json` | 上一代 | 再早一次成功提交 |
| `luma-data.3.json` | 上两代 | |
| `luma-data.4.json` | 上三代 | 最老保留 |

**为什么"轮转必须在提交之后"——这条不变式不变**：

环的意义是"`.bak1` 永远代表最近一次成功提交"。如果先轮转再写，而写失败了，那么我们白白销毁了 `.bak2`/`.bak3`/`.bak4` 这三层历史，而 `.bak1` 里的内容与仍然完好的主文件完全相同——环白转了一格，深层历史却永久损失。**环只有在新的好状态真正提交之后才允许前进。**

**修订理由：为什么 `.bak1` 必须是"最新好状态"而不是"上一次提交之前的状态"**

初稿的方案（写前快照）在**一个关键场景**下会丢用户最后一次改动：

> 用户在记事本里打开了 `luma-data.json` 想看看自己的数据，手滑删掉了一个字符并保存（这是本 ADR 自己的风险项 R18，也是端到端验收 T42 的场景）。此时：
> - **写前快照方案**：`.bak1` = 上一次提交之前的状态 → 恢复它 = **用户最后一次操作被抹掉**（那次操作的内容只存在于那个已经损坏的主文件里）。内容 X 彻底不可得。
> - **提交后镜像方案**：`.bak1` = 最近一次成功提交的内容 = 内容 X → 恢复它 = **完整拿回最后一次改动**。

初稿曾论证"被丢掉的那份内容正是坏掉的主文件本身，已经不可用"——**这个论证是错的**：主文件损坏通常发生在**提交之后**（磁盘位翻转、杀软/备份软件触碰、用户手改），而不是"内容 X 被写进去的那一刻"。在提交之后损坏的语义下，内容 X 本身是好的，只是它所在的文件坏了；而写前快照方案里，**唯一持有内容 X 的副本就是那个坏掉的文件**，因此内容 X 真的丢了。

**代价与补偿**：镜像方案让 `.bak1` 与主文件同内容，**表面上看浪费了一个槽位**。补偿办法是把 `BACKUP_COUNT` 从 3 提到 **4**：`.bak1`（最新）+ `.bak2`/`.bak3`/`.bak4`（三代历史）——**恢复能力比"三份写前快照"更强，同时历史深度不减**。

| 方案 | 槽位 | 最新好状态可恢复？ | 历史深度 |
|---|---|---|---|
| 写前快照 × 3（初稿） | `.bak1`/`.bak2`/`.bak3` | 否（最新只存在于主文件） | 3 代 |
| 镜像 × 3（实现上一版） | `.bak1`/`.bak2`/`.bak3` | 是 | 2 代 |
| **镜像 × 4（采纳）** | `.bak1`..`.bak4` | **是** | **3 代** |

**"先移位再放入"的顺序不可颠倒**：若先放入新的 `.bak1` 再移位，新内容会被顶到 `.bak2`。正确顺序是先把 `.bak1`→`.bak2`、`.bak2`→`.bak3`、`.bak3`→`.bak4`，最后才把新内容放进空出来的 `.bak1`。

**为什么第 ⑤ 步要丢弃残留的 `.bak.tmp`**：写失败时主文件没变，它就是最新的好状态；`.bak.tmp` 是它的冗余副本，留着只会让下次写入误以为"上一份已经处理过了"。

#### D2.3 快照的成本

每次成功写入都要复制一次整个文件。在 1 MB 量级（典型值）下是亚毫秒级 SSD 操作，可接受。在 64 MiB 上限附近会到几十毫秒——仍然可接受，因为写盘本身已经是这个量级。

**已知边界**：本轮不做"内容未变则跳过快照"的优化。判断"未变"需要比较内容哈希，成本与复制同量级，得不偿失。

#### D2.4 备份环救不了的两类情况（必须在 UI 里说清楚）

1. **所有副本都是同一时刻写出的**（例如用户先开了三个实例？不——单实例锁 `main.js:403-424` 已保证只有一个实例）。真正的情形是：用户在一次会话内连续触发多次写入，备份来自同一条链。环能救的是"回到上一次写入"，不是"回到昨天"。
2. **用户从未有过有效备份**（首次运行就损坏）。此时只有 `luma-data.corrupt-<sha8>.json` 归档和用户自己的导出文件可用。

---

### D3. 迁移链设计

> **实现注记（2026-11-07 12:53）**：实现的**迁移链分层与本文 D3.9 的结论一致**（主进程管文件完整性、渲染层管 schema），但**切片的形状知识归属与本文 D3.2 的设想不同**：
> 实现让 `programs.js` / `curriculum.js` **各自拥有**自己的 `migrate(slice, targetVersion)` 与 per-item 归一函数（`programs.js:81` `migrateFlipPack`、`:102` `migrate`；`curriculum.js:50-99` `migrateNote/migrateLesson/migrateCourse/migrate`），`store.js` 的 `migrateSchema` 只负责**版本链与调度**，在 v1→v2 这一步回调切片。
> **这是比本文设想更好的方案**：切片形状知识不重复、切片自己最懂自己的形状、per-item 归一天然幂等。**采纳实现**，本文 D3.2 的"归一器放在 store.js"修订为"**归一器由切片自持，store.js 只调度版本链**"。
> 实现已有的**优点**必须保留：`migrate()` 幂等（注释已声明 "Idempotent: migrating a slice that is already migrated changes nothing"）、`migrateFlipPack` 逐条修复而不让单条坏数据炸掉整次加载。
> 实现仍有的**缺口**：`migrateSchema` 在链路缺口时是 `break` 而不是抛错（A4）、缺少 `future` 态（A3）。

#### D3.1 版本真相源（同时回答关键问题 5）

**结论：顶层 `data.version` 是整个文档唯一的版本真相源。`programs.version` 删除，`curriculum.version` 不新增。嵌套的 `version` 键是子 schema 标记，由该切片自己负责。**

理由：

1. **一个文件是一个文档，一个文档只能有一个版本。** 多个版本共存时，"哪个是真的"这个问题无解——这正是 `programs.version` 形同虚设的根源：它是一个被写入但从不被读取的字段，是**第二个真相源**。留着它就等于留着 bug。
2. **只有顶层版本能表达"整个文件由旧版本写出"**，而这正是损坏检测与降级保护（`future` 状态）所需要的判断依据。子版本表达不了。
3. **子域独立演进的需求由"子 schema 标记"满足，而不是由第二个文档版本满足。** `data.game.version` 已经在做这件事，而且做得对（`store.js:129-143` `migrateGame` 是本项目唯一的真实迁移范例）。本 ADR 保留它，只补一条命名规则。

**命名规则（写进 `docs/ARCHITECTURE.md`）**：

> 根对象的 `version` 是**文档 schema 版本**，由 `store.js` 的迁移链独占管理。
> 任何嵌套对象里的 `version` 是**子 schema 版本**，由该子域自己的迁移函数管理，禁止被文档迁移链读写。

#### D3.2 两套机制，各管各的

per-item 迁移**不能**简单地挂在版本号上，因为同一数组里可以同时存在不同年份创建的条目——一个全局版本号区分不了它们。

| 机制 | 触发 | 适用 | 幂等要求 |
|---|---|---|---|
| `MIGRATIONS[]`（版本链） | 文档版本从 v 升到 v+1 时，每一步跑一次 | 整个集合一起变（字段改名、集合级语义变化） | 必须幂等（见 D3.4） |
| `NORMALIZERS[]`（形状归一） | **每次加载都跑** | 单条目形状差异（某张翻转卡缺 `step`） | 必须幂等且形状探测式 |

**判据**：如果"今天的条目"和"去年的条目"可能同时存在于同一个数组里 → 用 `NORMALIZERS`（形状探测式，看字段在不在/类型对不对）；如果所有条目必然同时改变 → 用 `MIGRATIONS`（版本门控）。

`NORMALIZERS` 是形状探测式的，例子：

```js
// 形状探测式：看字段本身，不看版本
function normalizeFlippedPack(p) {
  const o = Object.assign({}, p);
  o.cardIds   = Array.isArray(o.cardIds)   ? o.cardIds.slice()   : [];
  o.known     = Array.isArray(o.known)     ? o.known.slice()     : [];
  o.confused  = Array.isArray(o.confused)  ? o.confused.slice()  : [];
  o.questions = Array.isArray(o.questions) ? o.questions.map(String) : [];
  o.step        = typeof o.step === 'string' ? o.step : 'preview';
  o.completedAt = Number(o.completedAt) || 0;
  o.createdAt   = Number(o.createdAt) || 0;
  return o;
}
```

一个条目坏掉**不能**让整次加载失败——归一化器负责把它修成可用形状，实在修不了就丢弃该条目并计数上报。

#### D3.3 `MIGRATIONS` 的形状

```js
// renderer/js/domain/store.js（或新建 renderer/js/domain/migrations.js）
const CURRENT_VERSION = 2;

const MIGRATIONS = [
  {
    from: 1,
    to: 2,
    name: 'programs-version-retired',
    // 可选：显式申请豁免某条受保护路径（默认一律受保护，见 D3.5）
    allowShrink: [],
    apply: (data) => {
      const out = clone(data);
      // 1) 删除已作废的子版本标记（顶层 version 是唯一真相源）
      if (out.programs && typeof out.programs === 'object') delete out.programs.version;
      // 2) 归一化翻转卡包（也可只交给 NORMALIZERS，二选一，不要两边都做）
      if (out.programs && Array.isArray(out.programs.flipped)) {
        out.programs.flipped = out.programs.flipped.map(normalizeFlippedPack);
      }
      // 3) 归一化课程与课时
      if (out.curriculum && Array.isArray(out.curriculum.courses)) {
        out.curriculum.courses = out.curriculum.courses.map((c) => Object.assign({}, c, {
          lessons: (c.lessons || []).map(normalizeLesson),
        }));
      }
      return out;
    },
  },
  // 下一版追加：{ from: 2, to: 3, name: '…', allowShrink: [], apply: (d) => … }
];
```

**字段说明**

| 字段 | 必填 | 含义 |
|---|---|---|
| `from` / `to` | 是 | 版本区间。`to` 必须等于 `from + 1`，否则 runner 抛错 |
| `name` | 是 | 迁移的可读标识，进日志与 `store:state` 事件 |
| `allowShrink` | 否 | 显式申请豁免的受保护路径。**默认空 = 一条都不豁免**（见 D3.5，守卫是全局的、失效方向必须朝"拦"的一边） |
| `apply` | 是 | `(data) => data'`。**纯函数**：不改入参、不碰 `window`/`fs`/DOM |

> **注意**：受保护路径清单 `PROTECTED_PATHS` 是**全局固定**的，不在每条迁移里重复声明。重复声明会让"漏写就失守"重新变成可能。

#### D3.4 运行器（幂等性由构造保证）

```js
function runMigrations(data, fromVersion) {
  let cur = data;
  for (const m of MIGRATIONS) {
    if (m.to <= fromVersion) continue;          // 已经迁移过了，跳过
    if (m.from !== cur.version) {
      throw new Error('migration chain gap: expected v' + m.from + ', data is v' + cur.version);
    }
    const before = cur;
    const next = m.apply(clone(cur));            // 传入副本 → 迁移函数天然无副作用
    if (!next || typeof next !== 'object') throw new Error('migration ' + m.name + ' returned no object');
    assertGuards(m, before, next);               // 见 D3.5
    next.version = m.to;                         // 版本号由 runner 统一盖章
    cur = next;
  }
  if (cur.version !== CURRENT_VERSION) {
    throw new Error('migration did not reach CURRENT_VERSION (' + cur.version + ')');
  }
  return cur;
}
```

**幂等性如何被保证——三条机制叠加**：

1. **版本号由 runner 盖章，不由迁移函数自己写。** 迁移函数只管改形状，`next.version = m.to` 由 runner 统一赋值。这样"版本号与实际形状是否一致"这件事**不可能**被单个迁移函数搞错。
2. **每个迁移函数必须是幂等的**（自己跑两遍得到同样结果）。这不是可选的礼貌——落盘可能处于中间态（例如迁移已应用但版本号没来得及写就被杀进程），下次加载会**再跑一遍同一个迁移**。幂等是那份中间态的唯一自愈手段。
3. **链缺口是硬错误，不是跳过。** `MIGRATIONS` 少了一条，`m.from !== cur.version` 立刻抛错 → `loadState = 'error'` → **拒绝写入**。宁可打不开，也不静默跳过一个版本迁移——那正是"沉默逻辑错误"的温床。

**为什么 runner 最后还要断言 `cur.version === CURRENT_VERSION`**：防止有人往 `MIGRATIONS` 里塞了一条 `from: 1, to: 3`（跨版本），或者漏了一条导致版本停在中间。这条断言把"迁移没跑完"变成一次显式失败。

#### D3.5 守卫（防止迁移静默吃掉用户数据）

> **2026-11-07 13:2x 修订**：本节初稿把守卫清单放在**每条迁移自己身上**（`m.guard`）。QA 在把 ADR 的 T25 场景写成断言时暴露了这个设计的漏洞：**一条新写的迁移如果忘了声明 `guard`，它就可以自由地吃掉用户数据，而没有任何东西会拦它。** 守卫如果依赖"每条迁移自觉申报"，就等于没有守卫。
> **修订为：守卫清单是全局的、固定的，由 runner 对每一步强制执行；单条迁移只能显式"申请豁免"，不能"默认豁免"。** 失效方向从"漏写就失守"翻转为"漏写就被拦"。

```js
// 全局受保护路径清单：这些集合的规模在迁移中不得变小。
// 选取标准 = 用户不可再生的数据。偏好类字段（settings/profile/goals/
// game/streak）不在其中——它们本来就允许被默认值覆盖。
const PROTECTED_PATHS = ['decks', 'sessions', 'notes', 'daily', 'goals'];

function sizeOf(v) {
  if (Array.isArray(v)) return v.length;
  if (v && typeof v === 'object') return Object.keys(v).length;
  return 0;
}

function getPath(obj, p) {
  return p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function assertGuards(m, before, after) {
  // 单条迁移可以申请豁免某条路径，但必须显式声明（默认不豁免）。
  const exempt = (m && m.allowShrink) || [];
  for (const p of PROTECTED_PATHS) {
    if (exempt.indexOf(p) >= 0) continue;
    const b = sizeOf(getPath(before, p));
    const a = sizeOf(getPath(after, p));
    if (a < b) {
      throw new Error('migration ' + (m && m.name) + ' shrank ' + p + ' (' + b + ' → ' + a + ')');
    }
  }
}
```

**这是整份 ADR 里防"沉默逻辑错误"最关键的一条**。一次迁移如果不小心把 `decks` 从 12 张变成 3 张，程序不会报错、不会崩溃、界面照常渲染——用户只是发现自己的卡片少了很多。守卫把这类损失变成一次**响亮的失败**：抛错 → `loadState='error'` → 拒绝写入 → 磁盘上的原文件分毫未动 → 用户可以升级应用或联系开发者。

**为什么豁免必须显式申请**：确实存在"应当允许变小"的迁移（例如"合并用户重复创建的同名卡组"）。那种迁移在 `allowShrink: ['decks']` 里显式列出，并在迁移名与提交信息里写明。**默认不豁免**意味着：新写的迁移、忘记写 `allowShrink` 的迁移、评审时漏看的迁移——**全部会被守卫拦住**，而不是全部放行。

**验收**（ADR 的 T25，QA 已写成断言）：把 `MIGRATIONS[1]` 临时换成一个会把 `decks` 从 3 个砍到 1 个的函数，调用 `runMigrations()` 必须**抛错**，且错误信息里要出现 `deck` 字样（让人一眼看出是哪个集合被砍了）。

**`MIGRATIONS` 必须以引用形式可替换**（不能 `Object.freeze`），否则上面的注入式验收无法执行。

#### D3.6 版本号的三种异常输入

| 输入 | 处理 |
|---|---|
| `version` 缺失 | 视为 `1`（最老版本）。当前应用写出的文件必然带 `version:1`（`store.js:32` 的种子经 `mergeDefaults` 落地），但更早的构建可能没有 |
| `version` 不是整数（`"1"` / `null` / `NaN`） | 视为 `1`，并记录一条警告。**不判损坏**——数据本身大概率是好的，只是标记脏了 |
| `version > CURRENT_VERSION` | `loadState = 'future'`，不合并、不迁移、**拒绝写入**，提示用户升级 |

**为什么 `version` 缺失/非法不判损坏**：版本号只是一个标记，它坏了不代表内容坏了。而 `decks` 类型不对才是真的坏了（见 D1.1 第 5 条与 `validateDocument`）。**把标记问题升级成数据问题，会让大量本可恢复的存档直接进只读模式。**

#### D3.7 文档有效性校验（`validateDocument`）

JSON 合法 ≠ 文档有效。渲染层在合并之前必须校验：

```js
// 关键路径：类型不对 = 不可恢复的用户数据丢失，必须判损坏
const CRITICAL_SHAPE = {
  decks:    'array',   // 用户的全部卡组
  sessions: 'array',   // 专注历史
  daily:    'object',  // 每日统计
  notes:    'object',  // 笔记
  moods:    'object',  // 心情记录
};
// 软路径：类型不对只丢偏好，用默认值补，不判损坏
// （settings / profile / goals / game / streak / programs / curriculum）
```

`validateDocument(data)` 返回违规路径数组。**非空 → `loadState = 'corrupt'`，进只读保护模式。**

这一条直接堵住了 Background 里点名的 `store.js:163`：`loaded.decks` 不是数组时，当前代码静默换出种子；改造后它会进入保护模式，用户能看到"存档损坏"并从备份恢复。

#### D3.8 迁移后立即回写

迁移成功后（`applied.length > 0`），store.js 必须在首次渲染后**立即回写**一次，让磁盘收敛到新版本：

- 好处：下次启动不再重复迁移；磁盘上的文件与内存一致。
- 安全：这次回写走的是标准写入路径，因此 `.bak1` 里保存的正是**迁移前的 v1 文件**——**这正是迁移出 bug 时的救命稻草**。备份环在这里同时扮演"迁移快照"的角色，与 D2.4 的"合法但内容错"场景是同一个机制。
- 回写失败不阻断启动：磁盘停留在旧版本，下次启动重新迁移（幂等保证结果一致），同时 UI 报保存错误。

#### D3.9 迁移链放在哪一层（同时回答关键问题 2）

**结论：主进程做"文件完整性"，渲染层做"schema 演进"。迁移链本体在渲染层 `store.js`。**

| 方案 | 代价 | 判定 |
|---|---|---|
| 迁移链放主进程 | main.js 需要完整的数据模型知识（默认形状 + 逐字段规则），等于把 `store.js` 的领域知识复制一份；违反 `ARCHITECTURE.md` §2 的分层；main.js 已经是 431 行，再塞迁移链会失控；且浏览器/localStorage 路径完全拿不到迁移 | **否决** |
| 迁移链放渲染层，主进程只搬运字节 | 损坏检测与备份环必须贴着文件做，走 IPC 让渲染层指挥主进程复制文件会撑大 IPC 面，且渲染层 bug 可能请求任意路径 | **否决（部分）** |
| **主进程管文件完整性 + 渲染层管 schema** | 两层各司其职，跨界只有一个契约（IPC 返回形状）；主进程保持 schema-agnostic；渲染层可单测迁移（纯函数，不需要 Electron） | **采纳** |

**为什么不让渲染层直接读文件**：渲染层没有 `fs`（`contextIsolation: true`、`nodeIntegration: false`），而且让渲染层解析一个 64 MiB 的文件会卡住渲染进程——渲染进程卡住 = 界面冻结。**大文件的解析必须发生在主进程**（主进程解析 64 MiB JSON 在百毫秒量级）。

#### D3.10 `ensure()` 的读时写副作用（同时回答关键问题 3）

**结论：本轮不重构 `ensure()`，但把它降级为"防御性兜底"，并把它的工作在加载期由迁移链接管。登记为已知边界。**

理由：

1. **改动面与本轮范围冲突。** `ensure()` 在 `programs.js` 的 30+ 个 getter、`curriculum.js`、`prefs.js` 里被调用，还直接 mutate `window.Store.data.programs`（`programs.js:47`）。把它改成纯读，意味着重写 9 个第二阶段模块 + 3 个第三阶段模块的取数路径——那是另一个数量级的工程，且明确不是 P0 三项之一。
2. **本轮可以让它退化为 no-op。** `ensure()` 的唯一实际作用是"补齐缺失的键"。只要迁移链 + `NORMALIZERS` 在加载期就把 `programs`/`curriculum` 的形状补齐，`ensure()` 的 `p[key] === undefined` 分支在正常路径上**永远不触发**——它变成一个纯校验器，读时写副作用消失。
3. **残留风险可接受。** 即使 `ensure()` 仍在内存里 mutate 了 `Store.data.programs`，下一次 `save()` 写出去的也是同一份正确形状的数据——没有损失。
4. **一个必须处理的例外**：恢复模式下 `ensure()` 会在内存里造出 `programs`，而恢复模式**禁止写入**（D5.3），所以这份内存 mutation 不会落盘。天然安全。

**落地要求（必须做，成本极低）**：`store.js` 的加载序列必须在 `App.boot()` 调用 `Programs.ensure()` / `Prefs.ensure()` / `Curriculum.ensure()` **之前**，就把 `programs` / `curriculum` 两个切片的顶层键补齐（`app.js:306-311` 的 `boot()` 顺序不变，只是在 `Store.load()` 内部完成补齐）。

**登记到 `docs/ARCHITECTURE.md` 的已知边界**：

> `programs.js` / `curriculum.js` / `prefs.js` 的 `ensure()` 仍是读时写副作用：一次 getter 调用可能 mutate `Store.data`。改造后它在正常加载路径上退化为 no-op（迁移链已保证形状），但函数签名未变。建议下一轮改为 `ensure()` 只做校验 + 显式 `init()` 承担迁移职责。

---

### D4. 写入失败的传播路径（同时回答关键问题 4）

#### D4.1 完整链路

```
main.js writeStore(data)
  └─ 返回 { ok:false, error, code }        ← 已经是这个形状，本轮补齐 code
      │  IPC invoke（永不 reject：handler 内部必须 try/catch 兜底）
      ▼
preload.js  window.luma.store.save(data) → Promise<{ok, path?, error?, code?}>
      │
      ▼
store.js persist()
  └─ const p = window.luma.store.save(snapshot);        ← 本轮新增：接住返回值
     Promise.resolve(p).then(res => { ... }).catch(err => { ... })
      │                                    ↑
      │  成功 → saveState='ok'，emit('store:saved')
      │  失败 → saveState='error'，lastSaveError=…，emit('store:save-error')
      ▼
app.js（外壳）
  └─ window.Luma.bus.on('store:save-error', …) → 显示持久化横幅
     window.Luma.bus.on('store:saved', …)     → 撤下横幅
```

**为什么走 `BAIStudy.bus` 而不是回调**：bus 是 `kernel.js` 已有的跨模块通道，且 `kernel.js:55` 已经做了监听器隔离（一个监听器抛错不会影响其他监听器）。`domain/store.js` 通过 `window.Luma.bus.emit(...)` 通知——`domain` 依赖 `core` 是合法的向下依赖（`ARCHITECTURE.md` §2），而 `domain` 不碰 DOM 的约束也守住了（发事件不是碰 DOM）。

#### D4.2 store.js 对外新增的写状态接口

```js
window.Store.saveState     // 'idle' | 'saving' | 'ok' | 'error'
window.Store.lastSaveError // string | null
window.Store.onSaveState(cb) // (cb: (state, error) => void) => unsubscribe
```

`save(immediate)` 现在**返回 `Promise<boolean>`**（成功 `true`，失败 `false`）。现有调用点全部忽略返回值，因此**零破坏**；新代码可以 `await window.Store.save(true)`。

**debounce 路径的 Promise 语义**：`save()` 非 immediate 时返回的 Promise 在 240 ms 后的实际写入完成时 resolve。若在定时器触发前又有一次 `save()`，**所有**挂起的 resolve 必须一起被调用（用一个 `pendingWaiters` 数组统一收口），不能留下永不 settle 的 Promise。

#### D4.3 写入被阻断的两种情形

| 情形 | `loadState` | `persist()` 行为 |
|---|---|---|
| 文件损坏，无可用备份 | `'corrupt'` | **拒绝写入**，不碰磁盘，记 `lastSaveError` |
| 文件版本高于本版本 | `'future'` | **拒绝写入** |
| 迁移链断裂 / 意外异常 | `'error'` | **拒绝写入** |

**这是本 ADR 相对现状最关键的行为反转**：现状是"损坏 → 下一次 save 用种子覆盖"；改造后是"损坏 → **在用户做出明确选择之前，一个字节都不写**"。

**`Store.reset()` 在恢复模式下的行为（必须显式处理，否则是 UX 缺陷）**：`reset()` 会 `data = seedData()` 然后 `save(true)`。在恢复模式下写入被阻断，这个按钮会**静默失败**——用户点了"重置"什么都没发生。正确行为：`reset()` 在恢复模式下**就是**那个"显式选择重新开始"的动作，它应当：① 归档损坏件（主进程在加载时已归档，这里再确认一次）；② 清空 `writeBlocked`；③ 写入种子数据；④ 成功后才切回 `'ok'`。

#### D4.4 错误怎么到用户眼前——用哪条现有 UI 通道

已核实的现有 UI API（`renderer/js/core/ui.js`）：

| API | 位置 | 能力 | 本次用途 |
|---|---|---|---|
| `UI.toast(message, kind)` | `ui.js:65-77` | 2.4 秒后自动消失（`ui.js:74` 硬编码 2400ms）；`kind` 映射到 `.toast--<kind>` | **瞬时回声**，不承载关键信息 |
| `UI.modal({title, body, actions, wide})` | `ui.js:81-118` | 模态框；`actions: [{id, label, variant, onClick}]`，`onClick(close, host)` 返回 `true` 可阻止关闭 | **恢复决策**（损坏时选备份 / 重新开始） |
| `UI.confirm(title, body, okLabel)` | `ui.js:120-135` | Promise\<boolean\> | 破坏性动作二次确认 |
| `UI.icon(name, size)` | `ui.js:59-63` | 从 `ui.js:5-57` 的 SVG 图标表取路径 | 横幅与按钮图标 |
| `BAIStudy.bus.on/emit` | `kernel.js:41-58` | 事件总线，带监听器隔离 | **主通道**：store → app |
| `.empty-state` | `renderer/css/app.css:1797-1807` | 已有样式类 | 整页级错误面板 |

**结论：保存失败不能只用 toast。**

`UI.toast` 2.4 秒后自动消失。而保存失败的真实含义是"**你刚才做的事没有存下来**"。用户点完"标记 20 张卡片已复习"，2.4 秒后提示消失，他完全不会知道自己今晚的复习全部丢失——而这正是缺陷 3 存在的意义。**所以保存失败必须有一个不自动消失的指示器。**

**落地契约（由后端专家实现，QA 按此验收）**：

1. `renderer/index.html` 新增一个外壳级横幅容器（放在 `.shell` 之前或 `.titlebar` 之后，属于外壳不属于任何模块）：

```html
<div class="shell-banner" id="shell-banner" role="status" aria-live="polite" hidden>
  <span class="shell-banner__ic" id="shell-banner-ic"></span>
  <div class="shell-banner__body">
    <strong id="shell-banner-title"></strong>
    <span id="shell-banner-text"></span>
  </div>
  <div class="shell-banner__actions" id="shell-banner-actions"></div>
</div>
```

2. `renderer/css/app.css` 新增 `.shell-banner` 规则。**样式约束**：扁平背景 `var(--surface-2)` + 3px `var(--clay)` 左边框 + `var(--ink-2)` 文字。**禁止渐变**（项目 P0 规则明令禁止紫色→粉色类渐变方案），**禁止 emoji**（图标一律走 `UI.icon`）。

3. `renderer/js/app.js`（外壳层，唯一允许操作外壳 DOM 的地方）订阅 bus：

```js
window.Luma.bus.on('store:save-error', ({ error }) => showBanner({
  icon: 'heartShield',                       // UI.icon 表中已有的键
  title: t('store.saveFailedTitle'),
  text: error,
  actions: [{ id: 'retry', label: t('common.retry'), variant: 'soft', icon: 'refresh' }],
}));
window.Luma.bus.on('store:saved', () => hideBanner());
```

`UI.icon` 表（`ui.js:5-57`）里**没有** `alert` / `warning` 键。**不要新增 emoji，也不要为了一个图标去重画整张表**——直接用现有的 `heartShield`（保护/防护语义）表达"数据受保护"，用 `refresh` 表达"重试"。若确实需要新图标，必须以 SVG path 形式加进 `ui.js` 的 `icons` 表（那是本项目锁定的图标库），禁止混用第二套图标体系。

4. **同时给一次 toast 回声**：`UI.toast(t('toast.saveFailed'), 'warn')`。`ui.js` 现有 CSS 只有 `.toast--warn`（`app.css:1795`），没有 `.toast--error`——**用 `warn`**，避免为了一个 class 去改 CSS 的语义体系。

5. **i18n**：所有新增文案必须同时补 `renderer/js/core/i18n.js` 的 `en` 与 `zh` 两张表（`i18n.js:8` 的 `dict = { en: {...}, zh: {...} }`，扁平键）。可复用现有键：`common.cancel`、`common.confirm`、`common.close`、`common.reset`、`common.save`（已核实存在）。需要新增的键至少包括：`store.saveFailedTitle`、`toast.saveFailed`、`store.corruptTitle`、`store.corruptBody`、`store.recoveredTitle`、`store.recoveredBody`、`store.retry`、`store.backupPick`、`store.startFresh`。**本项目已有 i18n 欠账（zh 表缺 3 键，见 OPEN-DECISIONS 第 9 行），本轮不得再新增缺口。**

#### D4.5 损坏时渲染层显示什么（同时回答关键问题 1）

**结论：继续用种子数据渲染，但进入"只读保护模式"，在用户做出明确选择之前禁止任何写入。不采用"直接报错停止启动"。**

三种状态三种呈现：

| `loadState` | 界面 | 写入 | 用户可做的事 |
|---|---|---|---|
| `'corrupt'` | 种子数据正常渲染 + **不可关闭的横幅**（说明"存档损坏，已进入只读保护模式，你的原文件在 <path>，我们不会覆盖它"） | 禁止 | ① 从备份恢复（列出候选，带时间/大小）② 打开数据文件夹/查看损坏件路径 ③ **明确选择"重新开始"**（此时才归档 + 写入种子） |
| `'recovered'` | 备份数据正常渲染 + **可关闭的信息横幅**（"已从 <时间> 的备份恢复"） | 允许（主文件已在加载时归档） | 正常使用 |
| `'future'` | 种子数据渲染 + 横幅"此数据由更新版本创建，请升级 BAIStudy 后再打开" | 禁止 | 升级应用 |

**为什么不"直接报错停止启动"**：

1. 用户拿不到任何东西——连"打开数据文件夹把坏文件拷出来"都做不到，因为应用没起来。
2. 应用的价值是用户的卡片组与学习历史，但坏掉的是**存档**而不是**程序**。程序能跑、界面能渲染、数据在磁盘上没被动过——这是一次**可恢复**的状态，不该被当成不可恢复的失败。
3. 只读保护模式把"最坏情况"从"静默清零"改成"数据原地不动 + 用户明确知情 + 有三条出路"。这在**用户可感知性**上是决定性的：静默清零是不可逆的，只读保护是可逆的。

**为什么损坏时不自动用最新备份顶上（而是让用户选）**：自动恢复会把"主文件已损坏、你现在跑的是旧数据"这件事藏起来。用户可能基于旧数据继续学习，几天后才发现。**知情权优先于便利性。**

---

### D5. IPC 校验与大小上限（同时回答关键问题 4 的另一半）

> **分界例外（2026-11-07，按 `DEVIATIONS.md` §4 的裁决补入）**：
> 本文 D3.9 主张"主进程完全不理解 schema"。**允许一处例外**：主进程可以校验**版本字段是否存在、是否为整数**，但**不得知道 `CURRENT_VERSION` 是多少**，也不得据此做任何迁移判断。
>
> - 为什么允许：这条校验的实际价值是**防呆**——挡住 `version` 为 `undefined` / `NaN` / 负数 / 字符串的载荷落盘。那属于**载荷形状校验**（D5 允许主进程做），不属于 schema 语义。
> - 为什么仍然守住分界：主进程**不持有**当前版本号常量，它无法判断"这个文件是不是太新了"。`version > CURRENT_VERSION` 的判断只在渲染层做（`store.js` 的 `enterProtectedState('future')`）。**主进程不认识版本语义，只认识版本字段的形状。**
> - 实现现状：`main.js` 的 `writeStore()` 用 `!Number.isInteger(data.version) || data.version < 1` 判定——**只查形状，不查具体版本**，分界守住了，**接受为已知边界，无需改实现**。

> **实现注记（2026-11-07 12:53）**：`main.js:281-298` 的 `writeStore()` 已实现 ① 形状校验、② 版本号存在性校验、④ 大小上限（`MAX_STORE_BYTES = 64 MiB`，与本文 D5.2 **完全一致**）。
> 仍缺：② 只查 `typeof === 'number'`，未查整数与下限（A5）；③ 危险键检查完全缺失（A6）；**读取路径没有大小上限**（A7）；返回值没有 `code`（A10）。
> IPC 通道目前只有 `store:load` / `store:save` / `store:path` 三个，`store:backups` 与 `store:restore` 未实现（A9）。

#### D5.1 校验范式

照抄 `main.js:350-368` `file:save-png` / `main.js:375-392` `file:save-text` 已有的严格校验风格。

```js
function writeStore(data) {
  // ① 形状
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, code: 'INVALID_PAYLOAD', error: 'payload must be a plain object' };
  }
  // ② 版本号（文档不变量）
  if (!Number.isInteger(data.version) || data.version < 1) {
    return { ok: false, code: 'INVALID_VERSION', error: 'payload has no integer version' };
  }
  // ③ 危险键（原型污染）
  if (hasReservedKey(data)) {
    return { ok: false, code: 'INVALID_PAYLOAD', error: 'payload contains reserved keys' };
  }
  // ④ 大小
  let text;
  try { text = JSON.stringify(data, null, 2); }
  catch (err) { return { ok: false, code: 'SERIALIZE_FAILED', error: String(err && err.message) }; }
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes > MAX_STORE_BYTES) {
    return { ok: false, code: 'TOO_LARGE', error: 'payload too large (' + bytes + ' bytes)' };
  }
  // ⑤ 落盘（见 D2.2 的 ①→⑦）
  ...
}
```

**为什么必须拒绝 `__proto__` / `constructor` / `prototype`**：`JSON.parse` 会把 `__proto__` 建成**自有属性**，而 `store.js:154` 的 `Object.assign({}, base, loaded)` 用的是 `[[Set]]` 语义——目标对象的原型会被换掉。`programs.js:56` 的 `Object.assign(clone(def), p[key])` 同理。用户手工编辑 `luma-data.json` 就能触发。一行 `hasReservedKey` 递归检查即可堵死，成本为零。

**为什么必须要求整数 `version`**：文档版本是迁移链的锚点。一个没有版本号的载荷落盘，等于把一份"来源不明"的数据交给下次启动的迁移链。拒绝它比事后猜测安全。（`seedData()` 自带 `version: 1`，`reset()` 走的就是这条路，不受影响。）

#### D5.2 大小上限定稿

```js
const MAX_STORE_BYTES = 64 * 1024 * 1024;   // 64 MiB
```

**同一个数字用于读和写**，理由：

- **写**：载荷序列化后的 UTF-8 字节数 > 64 MiB → 拒绝，返回 `TOO_LARGE`。
- **读**：文件 `statSync().size` > 64 MiB → 不解析，直接判 `corrupt`（`error: 'file too large'`）。**必须先 stat 再读**，否则一个 2 GB 的坏文件会把主进程内存打爆。

**为什么是 64 MiB 这个量级**：

1. **主进程不能被阻塞太久**。主进程同时负责专注锁定的权威计时器（`main.js:263-267` 的 500ms tick）、窗口事件、媒体暂停。主进程卡住 = 倒计时不准 = 专注锁的功能承诺被破坏。64 MiB 的 JSON 解析在百毫秒量级，不会造成可感知的中断；512 MiB 就会。
2. **它远高于任何真实用户**。64 MiB 紧凑 JSON 约合 30 万张卡片或数千门课程的完整讲义。而应用自身已经对集合做了上限裁剪（`store.js:271` sessions ≤ 300、`programs.js:448` flipped ≤ 20、`programs.js:273` challenge runs ≤ 60、`curriculum.js:490` sessions ≤ 30、`curriculum.js:512` confusions ≤ 60）。这个上限**只会在失控或损坏时触发**，不会误伤正常用户。
3. **磁盘成本可忽略**：3 份备份 + 主文件 = 256 MiB 上限，远低于任何桌面机剩余空间。

**为什么不设更小的上限（比如 8 MiB）**：那会误伤重度用户（导入了大量课程与卡组的教学者完全可能超过 8 MiB），把一个正常使用场景变成"数据被拒绝保存"。上限的作用是拦住**失控**，不是拦住**重度使用**。

#### D5.3 IPC 通道清单

| 通道 | 方向 | 请求 | 返回 |
|---|---|---|---|
| `store:load` | invoke | 无 | `{status, data, error, recoveredFrom}` |
| `store:save` | invoke | `data`（普通对象） | `{ok, path?, error?, code?, backup?}` |
| `store:path` | invoke | 无 | `string`（**保持不变**，见下） |
| `store:backups` | invoke | 无 | `Array<BackupInfo>`（新增） |
| `store:restore` | invoke | `path`（string） | `{ok, path?, error?}`（新增） |

**`store:path` 必须继续返回字符串**，不能改成对象。原因：`renderer/js/modules/settings/index.js:167` 直接把它插进模板 ` ${S.path || (window.luma ? '' : 'localStorage')} `，改成对象会渲染成 `[object Object]`。**改这个返回类型会破坏设置页的数据路径显示。**

**所有 `store:*` handler 必须内部 try/catch，绝不向渲染层抛异常**。`ipcRenderer.invoke` 在 handler 抛错时会 reject，如果渲染层没有 `.catch()`，就会变成一个未处理的 Promise rejection——比原来的静默失败更难排查。统一返回结果对象。

#### D5.4 `store:restore` 的路径校验（安全硬约束）

`store:restore` 是"把某个文件写回主文件"的能力。**如果不校验路径，它就是一个任意文件写原语**（渲染层可以让主进程把任何文件复制到 userData）。因此：

```js
function isRestorablePath(p) {
  const dir = path.resolve(app.getPath('userData'));
  const target = path.resolve(p);
  if (path.dirname(target) !== dir) return false;               // 必须在 userData 目录下
  const base = path.basename(target);
  return /^luma-data\.json\.bak[123]$/.test(base)
      || /^luma-data\.json\.corrupt-[0-9a-f]{8}$/.test(base);
}
```

- 必须 `path.resolve` 后比较 `path.dirname`，**不能用 `startsWith` 字符串前缀**（`C:\Users\x\evil` 与 `C:\Users\x\evil2` 前缀相同）。
- 匹配失败 → `{ ok: false, error: 'not restorable' }`。
- 恢复动作本身也要走原子写：先读候选、解析校验、**归档当前主文件**、再原子写入主文件。**绝不直接 `copyFile` 覆盖**——那会绕过"先归档再写"的保护。

---

## 接口契约（可直接实现）

> 以下是给后端专家（贝洛奇）的最终定稿。**按此实现，不要自由发挥。**

### C1. 主进程 `main.js`

```js
// ---------- 常量 ----------
const BACKUP_COUNT = 3;
const MAX_STORE_BYTES = 64 * 1024 * 1024;   // 64 MiB

// ---------- 路径（必须惰性求值，禁止模块加载时缓存） ----------
// e2e 测试会在 require('../main.js') 之后调用 app.setPath('userData', …)
// （见 test/e2e-programs.js:25），缓存路径会导致测试写错目录。
const dataFile   = () => path.join(app.getPath('userData'), 'luma-data.json');
const backupFile = (n) => path.join(app.getPath('userData'), 'luma-data.json.bak' + n);
const tmpFile    = () => path.join(app.getPath('userData'), 'luma-data.json.tmp');
const snapTmp    = () => path.join(app.getPath('userData'), 'luma-data.json.bak.tmp');

// ---------- 解析与校验 ----------
/** @returns {{ok: boolean, value?: object, error?: string}} */
function parseStoreText(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return { ok: false, error: 'empty file' };
  let value;
  try { value = JSON.parse(raw); }
  catch (err) { return { ok: false, error: 'invalid JSON: ' + String(err && err.message) }; }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, error: 'root is not an object' };
  }
  return { ok: true, value };
}

/** 递归检测原型污染用键 */
function hasReservedKey(v, depth) {
  if (!v || typeof v !== 'object' || depth > 20) return false;
  for (const k of Object.keys(v)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') return true;
    if (hasReservedKey(v[k], depth + 1)) return true;
  }
  return false;
}

// ---------- 读 ----------
/**
 * @returns {{status:'ok'|'missing'|'corrupt'|'recovered',
 *            data: object|null, error: string|null, recoveredFrom: string|null}}
 */
function readStore() { /* 见 D1.1 判定顺序 */ }

/** 把损坏的主文件归档为 luma-data.json.corrupt-<sha1-8>；同名已存在则跳过；失败不抛。 */
function archiveCorrupt(raw) { /* crypto.createHash('sha1') */ }

// ---------- 写 ----------
/**
 * @returns {{ok: boolean, path?: string, error?: string, code?: string, backup?: string}}
 */
function writeStore(data) { /* 见 D5.1 + D2.2 的 ①→⑦ */ }

// ---------- 备份清单 ----------
/**
 * @returns {Array<{path:string, kind:'primary'|'backup'|'corrupt',
 *                  index:number, size:number, mtime:number, valid:boolean}>}
 * 按 mtime 倒序；valid = 能否解析成普通对象。
 */
function listRecoverable() { /* 见 C1 下方实现提示 */ }

// ---------- IPC ----------
ipcMain.handle('store:load',    () => readStore());
ipcMain.handle('store:save',    (_e, data) => writeStore(data));
ipcMain.handle('store:path',    () => dataFile());                       // 不变，仍返回 string
ipcMain.handle('store:backups', () => listRecoverable());
ipcMain.handle('store:restore', (_e, p) => restoreFrom(p));             // 必须走 isRestorablePath 校验
```

`listRecoverable()` 实现提示：扫 `userData` 目录，取 `luma-data.json` + `luma-data.json.bak1..3` + `luma-data.json.corrupt-*`，逐个 `statSync` 拿 size/mtime，逐个尝试 `parseStoreText` 拿 `valid`。**只读，不改任何文件。**

### C2. `preload.js`

```js
contextBridge.exposeInMainWorld('luma', {
  // ... 现有字段不变 ...
  store: {
    load:    () => ipcRenderer.invoke('store:load'),
    save:    (data) => ipcRenderer.invoke('store:save', data),
    path:    () => ipcRenderer.invoke('store:path'),
    backups: () => ipcRenderer.invoke('store:backups'),
    restore: (p)   => ipcRenderer.invoke('store:restore', p),
    reset:   (data) => ipcRenderer.invoke('store:reset', data),   // 覆盖写入，绕过损坏保护
  },
  shell: {
    // ... 现有字段不变 ...
    showItem: (p) => ipcRenderer.invoke('shell:show-item', p),    // 在文件管理器里定位，不执行
  },
  // ...
});
```

全部返回 Promise。`store:load` → `Promise<{status, data, error, recoveredFrom}>`；`store:save` → `Promise<{ok, path?, error?, code?, backup?}>`。

> **桥接清单不变式（2026-11-07 补入，因 A9 / A16 两次真实事故）**：
> **主进程里每一个 `ipcMain.handle('…')` 都必须在 `preload.js` 里有对应的 invoke** —— 否则它是渲染层永远够不着的死代码，而这类缺口在用户看来表现为"按钮点了没反应"，极难定位。
> 回归断言见 `test/storage-contract.js`（遍历 `main.js` 的通道逐个核对 `preload.js`）。**新增通道时，preload 桥与 `docs/contracts/ipc-contract.yaml` 必须同时更新。**
>
> 因此：`store:reset` 与 `shell:show-item` **都在本契约范围内**，不是可选的增量。`store:reset` 是损坏态下用户**唯一的出路**（D1.3.3），`shell:show-item` 是 D4.5「三条出路」之一的实现手段。

### C3. `renderer/js/domain/store.js`

> **实现注记（2026-11-07 12:53）**：实现的对外 API 名为 `Store.status` / `Store.recovery` / `Store.version` / `Store.SCHEMA_VERSION` / `Store.migrate(data)`，本文原设计写的是 `Store.loadState` / `Store.loadError` / `Store.recoveredFrom` / `Store.onSaveState(cb)` / `Store.backups()` / `Store.restoreBackup(p)`。
> **采纳实现的命名**（`status` / `recovery` 更短，且 `recovery` 已经把 `error`/`recoveredFrom`/`corruptPath` 打包好了）。
> 仍需补齐：`Store.lastSaveError` 的 getter（A8）、`onSaveState(cb)` 订阅口（B4 第 4 点需要它作为 bus 之外的备选通道）、`backups()` / `restoreBackup()`（A9）。
> 另：实现**没有**用 `structuredClone`，而是直接把 `data` 交给 IPC（依赖 Electron 的结构化克隆）。这比 `structuredClone` 更省一次拷贝，语义也等价 —— **采纳实现**，本文 C3 中关于 `structuredClone` 的建议作废。

```js
window.Store = {
  // ... 现有成员全部保留，签名不变 ...

  // ---- 加载状态 ----
  loadState,        // 'ok'|'missing'|'corrupt'|'recovered'|'future'|'error'
  loadError,        // string | null
  recoveredFrom,    // string | null

  // ---- 保存状态 ----
  saveState,        // 'idle'|'saving'|'ok'|'error'
  lastSaveError,    // string | null
  onSaveState(cb),  // (cb: (state, error) => void) => unsubscribe

  // ---- 备份与恢复 ----
  backups(),         // () => Promise<Array<BackupInfo>>
  restoreBackup(p),  // (path) => Promise<{ok: boolean, error?: string}>

  // ---- 迁移（导出以便 QA 直接单测，无需启动 Electron） ----
  migrations: { CURRENT_VERSION, MIGRATIONS, NORMALIZERS, runMigrations, validateDocument },
};
```

**行为契约**

```js
// load() 的新语义
async function load() {
  // 1) 取原始结果。必须兼容两种形状：
  //    a) 新契约 {status, data, error, recoveredFrom}
  //    b) 旧契约 —— 直接是解析后的对象，或 null（现有 test/smoke.js:20 的桩就是 null）
  //    归一化：null/undefined → {status:'missing'}；普通对象 → {status:'ok', data:obj}
  //    这一条保证 test/smoke.js 不需要改就能继续跑。
  // 2) status==='corrupt' → loadState='corrupt'，data=seedData()，writeBlocked=true
  // 3) status==='recovered' → loadState='recovered'，data=备份内容
  // 4) status==='ok' → validateDocument(data)
  //      · 关键路径违规 → loadState='corrupt'，writeBlocked=true
  //      · version > CURRENT_VERSION → loadState='future'，writeBlocked=true，data 不合并
  //      · 否则 → runMigrations → loadState='ok'（或 'missing'）
  // 5) 迁移成功且 applied.length>0 → 首次渲染后立即回写一次（见 D3.8）
  // 6) writeBlocked 时，persist() 直接拒绝写入并设置 lastSaveError
}

// persist() 的新语义
function persist() {
  if (writeBlocked) { setSaveError('writes are blocked: ' + loadState); return Promise.resolve(false); }
  let snapshot;
  try { snapshot = structuredClone(data); }         // 见下方说明
  catch (err) { setSaveError('snapshot failed: ' + msg(err)); return Promise.resolve(false); }
  setSaveState('saving');
  return Promise.resolve(window.luma.store.save(snapshot))
    .then((res) => {
      if (res && res.ok) { setSaveState('ok'); bus.emit('store:saved', { path: res.path }); return true; }
      setSaveError(res && res.error ? res.error : 'save failed');
      return false;
    })
    .catch((err) => { setSaveError(String((err && err.message) || err)); return false; });
}
```

**关于 `JSON.parse(JSON.stringify(data))` → `structuredClone(data)` 的替换**

现状 `store.js:190` 每次保存做一次全量 JSON 深拷贝，代价 O(总数据量)。改为 `structuredClone(data)`：

- `structuredClone` 是 Chromium 98+ 的 Web API（本项目 Chromium 130），也存在于 Node 17+；**不是新增依赖**。
- 它与 Electron IPC 用的结构化克隆算法一致，因此渲染层快照与实际传输的语义完全对齐——现在的 `JSON.parse(JSON.stringify())` 反而与 IPC 的克隆语义不同（Date 会变成字符串，`undefined` 会被丢弃）。
- **失败时抛错而不是静默丢弃**：如果将来某个模块不小心把 DOM 节点或函数塞进了 `Store.data`，现在的写法会静默丢掉它（用户数据悄悄少一块），`structuredClone` 会抛错 → 被 `persist()` 捕获 → 变成一条明确的保存错误。**这正是缺陷 3 想解决的那类沉默失败。**
- 快照语义本身没变（仍然在调用点抓取一份与后续修改隔离的副本）。

**风险提示**：`structuredClone` 不会像 JSON 往返那样"清洗"数据。当前数据模型全是纯 JSON 值，因此行为等价；但这是一处**语义上的细微变化**，QA 需专门覆盖一条用例（见 T19）。

### C4. 外壳与 UI 层（`renderer/index.html` + `renderer/css/app.css` + `renderer/js/app.js`）

| 文件 | 改动 |
|---|---|
| `renderer/index.html` | 新增 `#shell-banner` 容器（D4.4） |
| `renderer/css/app.css` | 新增 `.shell-banner` 规则；扁平背景 + `--clay` 左边框；**禁止渐变、禁止 emoji** |
| `renderer/js/app.js` | 订阅 `store:save-error` / `store:saved`；实现 `showBanner` / `hideBanner`；损坏/恢复/未来版本三态的横幅文案与动作 |
| `renderer/js/core/i18n.js` | 新增文案键，`en` 与 `zh` **同时**补齐 |

**损坏态的动作按钮**（用 `UI.modal`，`ui.js:81-118`）：

| 动作 | 行为 |
|---|---|
| 从备份恢复 | `UI.modal` 列出 `Store.backups()` 的候选（含时间、大小、来源），用户选一个 → `Store.restoreBackup(path)` → 成功后重新 `Store.load()` |
| 打开数据目录 | `shell.openPath(app.getPath('userData'))`——**需新增一个 IPC**（见下） |
| 重新开始 | `UI.confirm` 二次确认 → `Store.reset()`（在恢复模式下即"显式解除阻断并写入种子"，见 D4.3） |

**新增 IPC（可选但推荐）**：

```js
ipcMain.handle('shell:open-user-data', () => { shell.openPath(app.getPath('userData')); return { ok: true }; });
// preload: openUserData: () => ipcRenderer.invoke('shell:open-user-data')
```

**若时间紧张，最小可交付版本是**：横幅（`#shell-banner`）+ `UI.modal` 的恢复决策 + `Store.loadState` 的六态判定。**备份列表 UI 与"打开目录"按钮可以延后**，但**主进程的备份环与归档必须本轮做完**——那才是不可逆损失的真正防线。

---

## 五个关键设计问题的结论（速查）

| # | 问题 | 结论 |
|---|---|---|
| 1 | 损坏时渲染层显示什么？ | **继续用种子数据渲染 + 进入只读保护模式（禁止写入直到用户明确选择）**。不采用"报错停止启动"——用户将无法导出坏文件、无法到达设置页、应用变成砖。详见 D4.5 |
| 2 | 迁移链放在哪一层？ | **拆开：主进程管文件完整性（损坏检测/备份环/大小上限/原子写），渲染层 `store.js` 管 schema 演进（`MIGRATIONS` + `NORMALIZERS` + `validateDocument`）**。跨界只有 IPC 返回形状一个契约。详见 D3.9 |
| 3 | `ensure()` 的读时写副作用本次修不修？ | **不重构**（30+ getter，改动面 = 全部第二/三阶段模块，与 P0 范围冲突）。**但**通过迁移链在加载期补齐形状，使其在正常路径退化为 no-op；并登记为 `ARCHITECTURE.md` 已知边界。详见 D3.10 |
| 4 | 大小上限定多少？ | **64 MiB (`MAX_STORE_BYTES`)**，读写同一上限。理由：主进程还负责专注锁定计时器，不能被大文件解析阻塞；64 MiB ≈ 30 万张卡片，远高于任何真实用户，只会在失控/损坏时触发。详见 D5.2 |
| 5 | `programs.js`/`curriculum.js` 的 version 怎么办？ | **顶层 `data.version` 是唯一真相源**。`programs.version` 在 v1→v2 迁移中**删除**（它是第二个、从不读取的真相源）；`curriculum.version` **不新增**；嵌套的 `data.game.version` **保留**（子 schema 标记，`migrateGame` 已正确处理），并写入命名规则。详见 D3.1 |

---

## 被否决的替代方案

### V1. SQLite（`better-sqlite3` / `node:sqlite`）—— 否决

- **破坏零依赖架构资产**：`better-sqlite3` 是原生模块，需要 node-gyp 编译或按 Electron ABI 预编译二进制。Electron 33 → ABI 130，每次升级 Electron 都要重新编译。OPEN-DECISIONS 第 3 行已经记着"Electron 33 已 EOL，33→45 要逐个大版本跨越"——引入原生模块会让这条升级路径的每一步都多一个编译失败点。
- **Node 内置 `node:sqlite` 不可用**：它需要 Node 22.5+，而 Electron 33 内置 Node 20.18.x。
- **迁移成本与收益不成比例**：当前整个数据模型就是**一个 JSON 对象**，与文件一一对应。换成 SQLite 意味着重写整个数据层 + 引入一套 schema 迁移框架（`user_version` pragma），远超 P0 范围。
- **会破坏既有产品能力**：`Store.exportJSON()`（`store.js:381-383`）与设置页的"导出"按钮（`settings/index.js:323-332`）产出的就是**这个 JSON 文件本身**。SQLite 是二进制文件，导出会变成 `.sqlite` 文件，产品形态改变。
- **保留条件**：将来若需要关系化查询、多窗口并发写入、或单文件超过百 MB 级，再单开 ADR 评估。

### V2. localStorage 作为主存储 —— 否决

- **配额**：Chromium 的 localStorage 约 5–10 MB 且**按源**计算。本应用的课程讲义（`curriculum.js`）、导入的卡组、课堂记录完全可能超过这个量级——超限即写入失败，而且没有任何补救路径。
- **同步阻塞**：`localStorage.setItem` 是同步 API，在渲染进程主线程上执行。每 240 ms 一次的保存会直接卡住 UI。
- **存放位置**：localStorage 落在 Chromium 的 Profile 目录里，**不在 `app.getPath('userData')` 下**，用户找不到、备份脚本找不到、我们自己的备份环也管不到。
- **定位澄清**：当前代码把 localStorage 当作**浏览器模式的兜底**（`store.js:179-180`），这个定位是对的，**保持不变**。本次改造必须让 localStorage 路径**同样走迁移链与 `validateDocument`**，否则浏览器模式会继续静默清零。

### V3. "先轮转备份，再写主文件" —— 否决（改为"先快照，后轮转"）

见 D2.2 的完整论证。一句话：**环只有在新的好状态真正提交之后才允许前进**；否则一次失败的写入会白白销毁两层深层历史。快照（复制旧内容）必须在写之前，因为 rename 之后旧内容不复存在——这两件事必须拆开。

### V4. 只保留 1 份备份 —— 否决

1 份备份与主文件是同一时刻的快照，只能救"主文件在本次写入后损坏"。救不了"**JSON 合法但内容是错的**"这一类（迁移 bug、误触发的 `reset()`、某模块写坏了字段）——而这一类恰恰是本轮 P0 最想防的。至少 2 份，实践中取 3 份。

### V5. 快照式全量迁移（每个版本存一份完整文档快照，升级时整份替换） —— 否决

- 存储成本线性放大：每个版本一份完整文档（最坏 64 MiB × N 个版本）。
- 需要人工为每个版本生产快照，无法在开发流程中自然维护。
- 无法逐步验证：一次替换要么全对要么全错，出了问题无法二分定位。

**逐步增量链**（v1→v2→v3，每步一个小函数，可单独单测）体积小、可评审、可二分定位。
**注意区分**：备份环本质上也是"快照"，但它是**时间维度**的快照（防 IO 损坏与误操作），与"版本维度"的快照（防迁移 bug）是两种机制，各有其位。

### V6. 损坏时直接报错停止启动 —— 否决

见 D4.5。用户将无法导出坏文件、无法到达设置页、无法打开数据目录，应用变成一块砖。而"损坏"是可以恢复的状态（备份环 + 归档件 + 用户自己的导出文件），不该被当成不可恢复的失败。

### V7. 自动用最新备份顶上、静默恢复 —— 否决

用户不会知道自己的主文件已经损坏、也不知道自己正在用旧数据学习，可能几天后才发现。**知情权优先于便利性。** 恢复必须是显式的、可感知的（`loadState='recovered'` + 信息横幅 + 用户可自行选择恢复哪一份）。

### V8. 本轮把 `ensure()` 改成纯读 —— 否决（列为已知边界）

见 D3.10。30+ getter × 12 个模块的改动面与 P0 三项的范围不匹配；本轮通过"迁移链在加载期补齐形状"把它的危害降到零，性价比远高于重构。

### V9. 迁移链整体放主进程 —— 否决

见 D3.9。等于把 `store.js` 的领域知识复制一份到 main.js，破坏 `ARCHITECTURE.md` §2 的分层，且浏览器路径拿不到迁移。

---

## 风险与回归清单

### R. 本次改造可能引入的回归风险点

| # | 风险 | 触发条件 | 缓解措施（必须实现） |
|---|---|---|---|
| R1 | 老存档迁移后字段错位 | 迁移函数字段改名/重排 | 迁移**默认只增不删**；改名必须"复制而非搬移"并保留一个版本周期；`guard` 守住集合规模 |
| R2 | 迁移静默吃掉用户数据 | 迁移函数写错 | `guard` 断言（集合规模不得变小）+ 迁移前后**立即回写**（`.bak1` 保留迁移前的 v1 文件） |
| R3 | 版本号缺失或非法导致崩溃 | 手工编辑的文件、更早的构建 | 缺失/非法 → 视为 v1 + 警告，不判损坏（D3.6） |
| R4 | 版本倒退被旧应用覆盖 | 用户降级应用后启动 | `version > CURRENT_VERSION` → `loadState='future'`，**拒绝写入**（D3.6） |
| R5 | 迁移链缺口被静默跳过 | 有人加了 v3 迁移但漏了 v2 | runner 在版本不连续时**抛错** → `loadState='error'` → 拒绝写入（D3.4） |
| R6 | 备份文件本身也损坏 | 磁盘故障 | 恢复扫描逐个尝试，**跳过坏的继续试下一个**，不做"第一个就是它"的假设 |
| R7 | 备份是"合法 JSON 但内容错" | 迁移 bug / 误触发 reset | 备份环提供时间上分离的多个副本（D2.1）；恢复 UI 显示时间与大小供用户判断 |
| R8 | 并发写入交错 | 多次 `persist()` 与 `save(true)` 同时在途 | 主进程 `writeStore` 目前是**全同步 fs**，Node 事件循环天然串行——**保持同步，或改异步时必须加写队列**。另：写入结果用单调递增序号，**只有最新一次写入的结果能更新 `saveState`** |
| R9 | Electron userData 路径变化 | e2e 测试在 `require('../main.js')` 之后 `app.setPath('userData', …)`（`test/e2e-programs.js:25`） | **所有路径惰性求值**，禁止模块加载时缓存（现有 `dataFile()` 已是惰性，**必须保持**） |
| R10 | `.tmp` / `.bak.tmp` 残留 | 进程在 `writeFileSync` 与 `renameSync` 之间被杀 | 残留无害（从不被读取），但主进程启动时应清理一次；两个临时路径必须**互不相同** |
| R11 | 写入失败后内存与磁盘不一致 | 磁盘满 / 文件被占用 | 持久化横幅 + 重试按钮；下一次 `save()` 自然重试；`saveState` 保持 `'error'` 直至成功 |
| R12 | `Store.reset()` 在恢复模式下静默失效 | 恢复模式 + 用户点重置 | `reset()` 在恢复模式下**必须**走"解除阻断 → 归档 → 写入种子"的显式路径（D4.3） |
| R13 | localStorage 模式未同步改造 | 浏览器模式用户 | localStorage 路径**必须**同样走 `validateDocument` + 迁移链；损坏时保留原值不覆盖 |
| R14 | 新文案只补了一种语言 | 忘了补 zh | 新增键**必须** en + zh 同时补；QA 用一条用例卡住（见 T22） |
| R15 | 既有 e2e 桩被新契约打破 | `test/smoke.js:20-22` 桩 `store:load → null` | store.js 的**归一化器**必须把 `null` 解释为 `'missing'`，使既有桩**无需修改**继续工作（C3 行为契约第 1 条） |
| R16 | `structuredClone` 与 JSON 往返语义不同 | 数据里出现 Date / undefined / 函数 | 当前数据模型全是纯 JSON，行为等价；但 `structuredClone` 会**抛错**而不是静默丢弃——这是有意的，报错文案要能指引（C3） |
| R17 | 备份复制成本 | 每次成功写入复制整个文件 | 1 MB 量级是亚毫秒级；不实现"内容未变跳过快照"的优化（D2.3） |
| R18 | Windows 文件锁导致 rename 失败 | 用户用记事本打开 `luma-data.json` | `rename` 失败 → `{ok:false, error}` → 横幅提示。**这是真实场景**，用户应当被告知"请关闭正在打开该文件的程序" |
| R19 | 归档失败 | userData 目录只读 | 归档 try/catch 吞掉，不影响加载（D1.3） |
| R20 | `programs.version` 删除后被 `ensure()` 复活 | `programs.js:24` 的 DEFAULTS 仍含 `version: 1` | **必须**同时从 `programs.js` 的 `DEFAULTS` 删除 `version` 键，并在 v1→v2 迁移里 `delete out.programs.version` |

### T. 必须被测试覆盖的场景清单（交给 QA 专家）

**第一组 · 主进程存储层**

| # | 场景 | 断言 |
|---|---|---|
| T1 | 文件不存在 | `readStore()` → `{status:'missing', data:null, error:null}`；不产生任何备份文件 |
| T2 | 文件是合法 JSON 但根是数组 `[]` | `status:'corrupt'`；`data:null`；**未覆盖主文件** |
| T3 | 文件是合法 JSON 但根是 `null` / `42` / `"abc"` | 同 T2 |
| T4 | 文件是截断的 JSON（`{"decks":[`） | `status:'corrupt'`；`error` 含 `invalid JSON` |
| T5 | 文件是 0 字节 | `status:'corrupt'`；`error` 含 `empty file` |
| T6 | 文件超 64 MiB | `status:'corrupt'`；`error` 含 `too large`；**未尝试解析**（不能 OOM） |
| T7 | 主文件损坏 + `.bak1` 完好 | `status:'recovered'`；`data` === bak1 内容；`recoveredFrom` === bak1 路径；主文件已归档为 `.corrupt-<hash>` |
| T8 | 主文件损坏 + `.bak1` 也损坏 + `.bak2` 完好 | `status:'recovered'`；`recoveredFrom` === bak2 路径 |
| T9 | 主文件损坏 + 全部备份损坏 | `status:'corrupt'`；`data:null`；主文件已归档 |
| T10 | 归档幂等 | 连续两次加载同一个损坏文件 → **只有一个** `.corrupt-<hash>` 文件 |
| T11 | 写入成功 | 返回 `{ok:true, path}`；文件内容 === 载荷；`.bak1` 存在且内容 === 写前的主文件 |
| T12 | 连续写入 4 次 | 备份环共 **4 个编号槽**（`BACKUP_COUNT = 4`），互不相同：`.bak1` = **最近一次成功提交的内容**（镜像）、`.bak2` = **本次提交之前**的内容、`.bak3`/`.bak4` = 更早两代。**不存在 `.bak5`**。（原文写的是"3 个槽、装提交前的状态"，已按 D2.2 修订版与最终实现更新） |
| T13 | 写入失败（模拟 rename 失败） | 返回 `{ok:false, error}`；**主文件内容不变**；`.bak2/.bak3` **未被销毁**（验证 D2.2 的"轮转在写之后"不变式） |
| T14 | 写入 payload 不是对象 / 是数组 / 是 null | `{ok:false, code:'INVALID_PAYLOAD'}`；磁盘未变 |
| T15 | 写入 payload 无整数 `version` | `{ok:false, code:'INVALID_VERSION'}`；磁盘未变 |
| T16 | 写入 payload 含 `__proto__` 键 | `{ok:false, code:'INVALID_PAYLOAD'}`；磁盘未变 |
| T17 | 写入 payload 超 64 MiB | `{ok:false, code:'TOO_LARGE'}`；磁盘未变 |
| T18 | `store:restore` 传入 userData 之外的路径 | `{ok:false}`；**任何文件都未被写入** |
| T19 | `store:restore` 传入合法 `.bak2` 路径 | 主文件 === bak2 内容；**旧主文件已归档**；恢复走的是原子写 |

**第二组 · 迁移链**

| # | 场景 | 断言 |
|---|---|---|
| T20 | 迁移链完整性 | 断言 `MIGRATIONS` 的 `from`/`to` **首尾相连、无缺口**，`最后一条.to === CURRENT_VERSION`；缺一条即测试失败 |
| T21 | 版本缺失 | 视为 v1，迁移到 v2，文件里出现 `version:2` |
| T22 | `version: "1"`（字符串）/ `version: null` | 视为 v1，正常迁移，**不进入损坏态** |
| T23 | `version: 999`（高于 CURRENT） | `loadState==='future'`；**不合并、不迁移**；`persist()` 被拒绝；磁盘文件逐字节未变 |
| T24 | 迁移幂等 | 对同一份 v1 夹具连续跑两遍 `runMigrations`，两次结果 `JSON.stringify` 完全相同 |
| T25 | 迁移守卫触发 | 构造一个 `decks` 会变小的迁移 → `runMigrations` **抛错** → `loadState==='error'` → 写入被拒绝 |
| T26 | 迁移后立即回写 | 载入 v1 文件 → 迁移成功 → 磁盘文件变成 v2；**`.bak1` 里仍是原始 v1 文件**（迁移前的内容） |
| T27 | per-item 归一 | `programs.flipped` 里混入一个缺 `step`/`known`/`questions` 的旧条目 → 加载后该条目被补齐；**其它条目逐字节未变** |
| T28 | `programs.version` 消失 | 载入含 `programs.version:1` 的旧文件 → 迁移后该键**被删除**；再次加载不会复活 |
| T29 | `data.game.version` 保留 | 迁移**不触碰** `data.game.version`；`migrateGame` 的行为不变 |
| T30 | 关键路径类型错误 | 构造 `decks: "oops"` 的合法 JSON → `loadState==='corrupt'`；**不用种子覆盖**（这条直接对应 `store.js:163` 的老缺陷） |

**第三组 · 写失败传播与 UI**

| # | 场景 | 断言 |
|---|---|---|
| T31 | 写入失败 | `saveState==='error'`；`lastSaveError` 非空；`#shell-banner` **可见**；`UI.toast` 也被触发 |
| T32 | 横幅不自动消失 | 等待 ≥ 3 秒（> toast 的 2400ms）后 `#shell-banner` **仍在** |
| T33 | 写入恢复成功 | 下一次 `save()` 成功 → `saveState==='ok'`；横幅消失 |
| T34 | `save()` 返回值 | `await Store.save(true)` 在成功时 resolve `true`，失败时 resolve `false`；**debounce 路径下连续两次 `save()` 的两个 Promise 都会 settle** |
| T35 | 损坏态禁止写入 | `loadState==='corrupt'` 时连续调用 10 次 `Store.save(true)` → 磁盘主文件**逐字节未变**；`saveState==='error'` |
| T36 | 恢复态允许写入 | `loadState==='recovered'` 时 `save()` 成功；写入前主文件已归档 |
| T37 | `reset()` 在恢复模式 | 走"解除阻断 → 归档 → 写入种子"；成功后 `loadState` 回到 `'ok'`；原损坏件仍在 `.corrupt-*` |
| T38 | localStorage 模式 | 在浏览器模式下重复 T21/T22/T30；损坏的 localStorage 值**不被覆盖** |
| T39 | i18n 完整性 | 断言新增键在 `en` 与 `zh` 两张表里**都存在**且非空 |
| T40 | 图标合规 | 断言横幅与按钮内是 `UI.icon()` 产出的 `<svg>`；**页面中不出现 emoji 字符** |
| T41 | 既有 e2e 不回归 | `npm run test:ui` / `test:programs` / `test:modes` / `test:modules` / `test:studio` / `test:features` / `test:game` / `test:focus` 全绿；**且 `test/smoke.js` 无需修改**（靠 T15 的归一化器兼容） |

**第四组 · 端到端人工验收（不可省略）**

| # | 步骤 | 期望 |
|---|---|---|
| T42 | 用真实用户数据目录启动 → 记下 `luma-data.json` 大小 → 关闭 → 用记事本打开该文件、随便删掉中间几个字符、保存 → 重新启动 | 出现"存档损坏"横幅；界面用种子数据渲染但**可操作**；磁盘上的损坏文件**逐字节未变**；能找到 `.corrupt-*` 归档 |
| T43 | 在上面的状态下点"从备份恢复"，选一个备份 | 数据恢复；横幅变为"已从备份恢复"；此后可正常保存 |
| T44 | 制造写入失败（用记事本独占打开 `luma-data.json`）→ 在应用里做一次保存 | 出现持久化横幅；提示里能看出是文件被占用；关闭记事本后再保存 → 横幅消失 |

---

## 端到端验证步骤

按顺序执行，全部通过才算本 ADR 落地：

```bash
cd D:/BAIStudy

# 1. 静态检查：本轮不得引入任何新依赖
node -e "const p=require('./package.json'); if(Object.keys(p.dependencies||{}).length) { console.error('FAIL: new runtime dependency'); process.exit(1);} console.log('OK: zero runtime deps');"
# 期望输出：OK: zero runtime deps

# 2. 迁移链自检（纯函数，不需要 Electron）
node -e "
  global.window = { Store:{ uid:()=>'x' } };
  require('./renderer/js/domain/store.js');   // 若迁移链独立成 migrations.js，改为 require 该文件
  const M = window.Store.migrations;
  let v = M.CURRENT_VERSION;
  for (const m of M.MIGRATIONS) {
    if (m.from !== v) { console.error('FAIL: chain gap at v'+m.from); process.exit(1); }
    v = m.to;
  }
  if (v !== M.CURRENT_VERSION) { console.error('FAIL: chain does not reach CURRENT'); process.exit(1); }
  console.log('OK: migration chain contiguous, v1 → v'+M.CURRENT_VERSION);
"
# 期望输出：OK: migration chain contiguous, v1 → v2

# 3. 全量回归（8 个 e2e + 冒烟）
npm run test:ui && npm run test:focus && npm run test:features && npm run test:modules \
  && npm run test:game && npm run test:programs && npm run test:studio && npm run test:modes
# 期望：全部退出码 0，且每个脚本末尾 "--- console errors ---" 段落为 none

# 4. 数据安全人工验收（对应 T42/T43/T44）
#    4a. 备份一份真实的 %APPDATA%/BAIStudy/luma-data.json
#    4b. 破坏它 → 启动 → 确认横幅、确认磁盘文件未被改写、确认出现 .corrupt-* 归档
#    4c. 从备份恢复 → 确认数据回来 → 确认可以正常保存
#    4d. 用记事本独占打开数据文件 → 在应用内保存 → 确认出现持久化横幅
```

---

## Out of Scope（本次明确不做）

1. **不改** `srs.js`、`quiz.js` 的任何逻辑（SRS 引擎与出题不在本轮）。
2. **不接** LLM / 不做云同步 / 不做账号体系。
3. **不碰** 打包分发、代码签名、自动更新（OPEN-DECISIONS 第 4、5 行另议）。
4. **不升级** Electron（33.4.11 → 45 的大版本跨越另议）。
5. **不重构** `programs.js` / `curriculum.js` / `prefs.js` 的 `ensure()`（D3.10，登记为已知边界）。
6. **不实现** "内容未变则跳过快照"的备份优化（D2.3）。
7. **不做** 数据库迁移框架、不做 SQLite。
8. **不做** 数据加密（本地单用户应用，威胁模型不含离线取证；加密会引入密钥管理问题，收益不匹配）。
9. **不改** `renderer/js/modules/*` 下的任何模块文件（除非为了在设置页暴露"恢复备份"入口，且必须走 `ctx` 而非直接依赖）。
10. **不重写** `Store.exportJSON()` 的输出格式（它是用户的导出文件，改格式会破坏既有用户的导出兼容）。

---

## 验收标准（EARS 句式，逐条可验）

1. **当** 主数据文件无法解析时，**系统应当** 渲染种子数据、显示不可关闭的损坏横幅、且**不写入**任何字节到主文件。
2. **当** 主数据文件无法解析且存在可解析的备份时，**系统应当** 从最新的可用备份加载、标记 `loadState==='recovered'`、并在用户可见处说明数据来自备份。
3. **当** 损坏的主文件被检出时，**系统应当** 生成 `luma-data.json.corrupt-<sha1-8>` 归档，且该归档在重复加载下不重复生成。
4. **当** 一次写入成功时，**系统应当** 保证 `.bak1` 保存的是**该次写入之前**的主文件内容。
5. **当** 一次写入失败时，**系统应当** 保证主文件内容不变、且 `.bak2`/`.bak3` 不被销毁。
6. **当** 文档版本高于 `CURRENT_VERSION` 时，**系统应当** 拒绝合并与写入，并提示用户升级。
7. **当** 迁移链存在缺口或某个迁移使受保护集合变小时，**系统应当** 抛错并进入 `loadState==='error'`，且保持磁盘文件不变。
8. **当** 同一个迁移被重复执行时，**系统应当** 产生完全相同的结果。
9. **当** 迁移成功且文档版本发生变化时，**系统应当** 在首次渲染后立即回写，使磁盘收敛到新版本，且回写前的原文件保留在 `.bak1`。
10. **当** 写入失败时，**系统应当** 通过 `BAIStudy.bus` 发出 `store:save-error`，并让一个**不自动消失**的指示器出现在外壳上。
11. **当** 写入失败发生时，**用户应当** 能在不重启应用的情况下重试，且成功后指示器消失。
12. **当** 载荷不是普通对象、缺少整数 `version`、含 `__proto__`/`constructor`/`prototype`、或超过 64 MiB 时，**系统应当** 拒绝写入并返回结构化的 `{ok:false, code}`。
13. **当** `store:restore` 收到 userData 目录之外或不符合命名规则的路径时，**系统应当** 拒绝操作且不写任何文件。
14. **当** 新增用户可见文案时，**系统应当** 在 `en` 与 `zh` 两张 i18n 表中同时提供非空翻译。
15. **当** 本轮改造完成时，**代码库应当** 仍然没有 `dependencies`（零第三方运行时依赖），且既有的 8 个 e2e 脚本无需修改即可通过。

---

## Consequences

> 这一节回答一个问题：**接受了上面的决策，接下来要付什么代价、得到什么保证。**
> 分两部分：正面（买到的不变式）、负面（新增的成本与新的失败模式）。负面部分不是免责声明，是**要交给测试与运维盯着的东西**。

### 正面后果（买到的不变式）

1. **不可逆数据损失的唯一路径被封堵。** 损坏不再等于不存在，损坏也不等于"下一次 save 就覆盖"。主文件在用户做出明确选择之前**一个字节都不会被改写**（`writeBlocked`）。这直接消灭了 Background 里点名的缺陷 1——那条路径一旦存在，用户全部卡片组与学习历史就没了。

2. **"合法 JSON"与"有效文档"被分开判定。** 这是本次改造里最容易被低估、却最值钱的一条：`decks` 不是数组时，改造前会静默换出 3 个出厂卡组（用户无感），现在会被判为损坏并进入保护模式。**JSON 能 parse ，从来就不代表数据是好的。**

3. **每一次写入都有可回退的落点。** 备份环提供 4 个时间上分离的快照（`.bak1` = 最近一次成功提交，`.bak2/.bak3/.bak4` = 更早三代），且**轮转只在提交成功后前进**——写失败不会白白销毁深层历史。

4. **schema 演进从"到处补默认值"变成"一条显式阶梯"。** 顶层 `version` 是唯一真相源；切片自持 per-item 归一（幂等）；每一代迁移都可被单独测试、单独评审、单独回滚。

5. **最贵的那类错误（沉默逻辑错误）被变成了响亮的失败。** 迁移守卫保证"用户不可再生的集合不得在迁移中变小"；写失败必须可见；损坏必须可见。**这三道闸的共同点是：出错时宁可停下，也不悄悄继续。**

6. **分层没有被破坏。** 主进程仍然完全不理解 `decks`/`settings`/`programs` 长什么样（唯一的例外已在 D5 写明：它可以校验版本字段的形状，但不持有 `CURRENT_VERSION`）。`ARCHITECTURE.md` §2 的依赖方向一条都没动。

7. **零第三方依赖这条架构资产保住了。** 全部能力由 Node 内置的 `fs`/`path`/`crypto` 支撑；契约测试只用 Node 内置的 `module`/`vm`。

8. **决策本身可审计。** 本文 + `DEVIATIONS.md` 台账 + `test/storage-contract.js` 三者构成一条链：决策有记录、差异有台账、不变式有可执行断言。**下一次改 schema 的人不需要重新推演本轮的全部论证。**

### 负面后果（新增的成本与新的失败模式）

1. **损坏态下用户不能直接保存。** 保护模式拒绝一切写入，用户必须先在设置页明确选择"从备份恢复"或"重新开始"。这是**有意付出的 UX 代价**：用一次明确的点击，换取"绝不会静默覆盖"这个保证。代价是——损坏的用户会发现应用"记不住东西"，必须读懂提示才能继续。

2. **旧版本应用打不开新版本写的存档。** `future` 态拒绝写入。**这是有意的**：降级运行的用户若继续用旧 schema 保存，会把新 schema 的数据改坏。代价是——降级用户看到的是"请升级应用"，而不是自己的数据。（对同一台机器上的正常升级流程无影响。）

3. **每次成功写入多一次文件复制。** 备份环的成本是 4 份文件体积 + 每次写入一次 `copyFileSync`。1 MB 量级是亚毫秒级；接近 64 MiB 上限时是几十毫秒——**与写盘本身同量级**，可接受，但如果未来数据量再涨一个数量级，这一项需要重新评估。

4. **迁移守卫会挡住某些合法的迁移。** "合并用户重复创建的同名卡组"这类迁移**理应**允许 `decks` 变小，但守卫默认会拦下它，必须显式写 `allowShrink: ['decks']`。代价是——**每一条迁移都要多一次"我是否需要豁免"的判断**。这是有意的摩擦：漏写豁免的代价（用户数据被吃）远大于多写一行豁免声明。

5. **64 MiB 上限是一个硬边界。** 超限的载荷会被拒绝（`TOO_LARGE`），不会被截断也不会被静默丢弃。代价是——**理论上存在一个"数据多到存不下"的场景**。这个场景在当前数据模型下不可能出现（集合本身都有上限裁剪），但如果将来加入"无限增长的日志类数据"，必须重新设计而不是调大这个数字。

6. **i18n 字典被拆成了两处。** `store.js` 有一张本地 `MESSAGES` 表（`window.t` 优先、本地表回退），`renderer/js/core/i18n.js` 是另一处。功能正确，但**两处都有同名的存储类文案**，将来加键容易漏改一处。建议在下一轮把 7 个键搬进 `i18n.js` 后删掉本地表。

7. **IPC 面变宽了。** 从 3 个 `store:*` 通道变成 5 个（多了 `store:backups` / `store:restore`）。每多一个通道就多一处需要做路径校验与输入校验的面——`store:restore` 尤其：**它必须做路径白名单校验，否则等于给了渲染层一个任意文件写原语。** 这条已写进 D5.4，是不可省略的。

8. **本 ADR 自身在实现过程中被改写了两次**（D2.2 备份环语义、D3.5 守卫的失效方向）。这不是返工，是"规格即契约"的正常演化——但它意味着**本文的 §0 状态快照必须随实现继续更新**，否则它会变成第二个真相源。`DEVIATIONS.md` 台账的存在就是为了让这类改写留痕可查。

9. **仍然没有版本控制回滚点。** 本 ADR 解决的是**用户数据**的回滚，不是**代码**的回滚。`git log` 至今是 "branch 'main' does not have any commits yet"——下一次改 schema 时，能救命的仍然只有备份环。**这一条不在本 ADR 的职责范围内，但它比本 ADR 的任何一条结论都更急。**

---

## Related ADRs

- `ADR-002`（待定）：Electron 33 → 45 的大版本升级路径与原生依赖策略。本 ADR 引入的备份环与迁移链将显著降低该升级的风险。
- `ADR-003`（待定）：自动化发布通道与代码签名。
- `OPEN-DECISIONS.md` 第 6 行（`programs.js`/`curriculum.js` 的 version 形同虚设）→ **RESOLVED by ADR-001 D3.1**
- `OPEN-DECISIONS.md` 第 7 行（`ensure()` 读时写副作用）→ **RESOLVED by ADR-001 D3.10**（结论：本轮不修，登记为已知边界）
- `docs/ARCHITECTURE.md` §2 分层与依赖方向、§5 边界规则 —— 本 ADR 是这两节的存储层落地细则
- `docs/decisions/OPEN-DECISIONS.md` 第 3 行（Electron EOL）—— 本 ADR 的"先建数据安全网再动大版本"决策支持该行的 Current Leaning
