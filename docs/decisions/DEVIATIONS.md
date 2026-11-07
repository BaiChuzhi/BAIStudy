# 决策与实现的差异台账（DEVIATIONS）

> 本文件回答一个问题：**ADR 里写的，和代码里跑的，有什么不一样？**
>
> ADR 是决策的记录，代码是决策的落地，两者一旦分叉，必须有一本账。
> 本轮 P0 的改动量大、落地快，台账比"事后补文档"更重要。
>
> 规则：
> - 只追加。每条记录：差异 / 影响 / 处置（已改实现 · 已改 ADR · 接受为已知边界 · 待办）。
> - 处置写"已改 ADR"时，**必须同时改 ADR 正文**，否则台账就成了第二真相源。
> - 处置写"待办"时，必须有归属人。

---

## 1. 备份环 `.bak1` 的语义：ADR 与实现指向不同的东西

| | 内容 |
| --- | --- |
| **ADR** | [ADR-001](./ADR-001-storage-versioned-migration.md) D2.2：② 快照（写之前把旧内容复制走）→ ③④ 写 + rename → ⑤ 环轮转（`.bak.tmp → .bak1`）。结论是「`.bak1` 永远是最近一次成功提交**之前**的状态」 |
| **实现** | `main.js` `rotateBackups()`：先原子写，再 `copyFileSync(dataFile(), backupFile(1))`。结论是「`.bak1` 是当前主文件的**镜像**」 |
| **差异后果** | ADR 语义下 `.bak1` = 上一次提交前的状态 → 主文件损坏时恢复它，**丢掉用户最后一次改动**（那份内容正是坏掉的主文件本身，已经不可用）。实现语义下 `.bak1` = 最近一次成功写入的内容 → 主文件损坏时恢复它，**完整拿回最后一次改动** |
| **裁决** | **实现更优，建议改 ADR，不改实现。** ADR D2.2 的不变式（"环轮转必须在写成功之后"）是对的、实现也遵守；但它推出的「快照必须在写之前」这一步在恢复场景下是错的——快照拷贝的是**即将被替换的旧内容**，而恢复场景需要的是**最近一次成功提交的内容** |
| **处置** | **待办（改 ADR）**：ADR-001 D2.2 需补一段，把 `.bak1` 的内容来源在两种方案间讲清楚并选定"写成功后复制主文件"，同时注明代价——`.bak1` 与主文件同内容，**有效历史深度少一代**（`.bak2`/`.bak3` 两代）。要更深历史就把 `BACKUP_COUNT` 提到 4 |
| **补充** | 用户的真实需求是"恢复"，不是"撤销"。以恢复为目标时，`.bak1` 应当等于最新好状态，而不是最新好状态的前一个 |

---

## 2. `programs.version` / `curriculum.version`：ADR 要求删除，实现保留并镜像顶层

| | 内容 |
| --- | --- |
| **ADR** | ADR-001 D3.1 + 速查表第 5 行：顶层 `data.version` 是唯一真相源；`programs.version` 在 v1→v2 迁移中**删除**（它是第二个、从不读取的真相源）；`curriculum.version` **不新增**；嵌套 `data.game.version` **保留**（子 schema 标记） |
| **实现** | `programs.js` `storeVersion()` / `ensure()` / `migrate()` 保留 `programs.version`（镜像顶层版本）；`curriculum.js` 同样保留。`store.js` 的 `migrateV1toV2()` 调用两个切片的 `migrate()` |
| **差异后果** | 实现里这两个字段**有读者**（切片的 `migrate()` 会写它们），但它们不是子 schema 标记——它们只是顶层版本的镜像。一个永远等于顶层版本的第二版本号，是冗余状态：将来有人读它做分支判断，就会读到"和顶层一样"这个废话 |
| **裁决** | **按 ADR 删除。** 顶层唯一真相源是更干净的不变式；切片要演进，应该长出自己的、真正独立的子 schema 标记（像 `game.version` 那样），而不是复制顶层版本号 |
| **处置** | **待办（改实现）**：删除 `programs.version` / `curriculum.version` 的写入与 DEFAULTS 条目；`test/e2e-storage.js` 中「the program slice follows the store version」「the curriculum slice follows the store version」两条断言随之改为断言"切片不再携带自己的版本号" |
| **注意** | 迁移链本身（`MIGRATIONS` + 切片 `migrate(slice, targetVersion)` 的调用方式）**保留不变**——切片仍然需要知道目标版本才能修复条目，只是不再把版本号存进存档 |

---

## 3. 渲染层六态只落地了两态

| | 内容 |
| --- | --- |
| **ADR** | ADR-001 D1.4：`ok` / `missing` / `recovered` / `corrupt` / `future` / `error` 六态 |
| **实现** | `renderer/js/domain/store.js` `recovery.status` 只有 `missing` / `ok` / `corrupt` 三种取值路径；`future` 与 `error` 未实现 |
| **差异后果** | ① **`future` 未实现 = 旧程序会改写新存档**：ADR D1.4 明确「不合并、不迁移、不写入，只提示用户升级」，但实现的 `migrateSchema()` 对 `version > SCHEMA_VERSION` 返回原样对象继续加载，随后 `mergeDefaults` → `migrateGame()` 把 `game.version` 强制写成 2、旧默认值被合并进去。② `error` 态缺失：迁移链断裂与"文件本身损坏"在 UI 上无法区分 |
| **裁决** | **必须补。** `future` 是不可逆数据损失的唯一剩余路径 |
| **处置** | **待办（改实现）**：主进程读档判 `version > CURRENT` → `status:'future'`、`data=null`；写档拒绝（`ok:false`, `error:'FUTURE_SCHEMA'`）。渲染层补 `error` 态与 `loadError` 字段 |

---

## 4. 主进程与渲染层的分界有一处渗漏

| | 内容 |
| --- | --- |
| **ADR** | ADR-001 速查表第 2 行：**主进程管文件完整性（字节层），渲染层管 schema 演进（语义层）**；主进程"完全不理解 `decks`/`settings`/`programs` 长什么样" |
| **实现** | `main.js` `writeStore()` 校验 `typeof data.version !== 'number'` → 拒绝写入 |
| **差异后果** | 主进程开始理解"存档有 schema 版本"这件事。这条校验的实际价值是**防呆**（挡住 `undefined` / `NaN` 落盘），但它把版本语义泄漏进了字节层 |
| **裁决** | **接受为已知边界，但要在 ADR 里写明例外。** 版本字段的存在性校验属于"载荷形状校验"，D5 允许主进程做形状校验；争议只在"主进程是否知道 CURRENT_VERSION 是多少"。实现只校验"是不是数字"，不知道具体版本号——**分界守住了**，无需改实现 |
| **处置** | **待办（改 ADR）**：ADR-001 D5 补一句「主进程可以校验载荷的形状与类型（含 `version` 是否为数字），但不得引用 `CURRENT_VERSION` 的具体值——版本比较只在渲染层发生」 |

---

## 5. 备份与损坏件的文件命名两套并存

| | 内容 |
| --- | --- |
| **ADR** | `luma-data.json.bak1` / `.bak2` / `.bak3`；损坏件归档 `luma-data.json.corrupt-<sha1-8>`（内容哈希，幂等，**同名已存在则跳过**，只增不覆盖） |
| **实现** | `luma-data.1.json` / `.2.json` / `.3.json`；损坏件 `luma-data.corrupt.json`（**固定名**） |
| **差异后果** | 命名不同本身无害（两边各自自洽即可），但**固定名的损坏件归档会覆盖上一次事故的现场**——用户手工修好第一次损坏、再次损坏时，第一次的取证文件就没了。ADR 用内容哈希正是为了避开这一点 |
| **裁决** | **备份命名保留实现**（`luma-data.N.json` 更短，且 `e2e-storage.js` 已按它写断言）；**损坏件归档改成内容哈希或时间戳**，与 ADR 的"取证不覆盖"意图一致 |
| **处置** | **待办（改实现）**：`preserveCorrupt()` 改为写 `luma-data.corrupt-<sha1-8>` 或 `<时间戳>`；已存在的同名文件不覆盖 |

---

## 6. 主进程侧的两条 ADR 要求尚未落地

| | 内容 |
| --- | --- |
| **ADR** | D5：IPC 载荷需做**危险键校验**（`__proto__` / `constructor` / `prototype` 不得原样落盘）；C1：需提供 `store:backups`（列出可恢复的备份）与 `store:restore`（从指定备份恢复）两条通道 |
| **实现** | 危险键校验未实现；`store:backups` / `store:restore` 未实现（`preload.js` 只有 `load` / `save` / `path`） |
| **差异后果** | ① 危险键：`JSON.parse` 得到的对象带 `__proto__` 键时，原样 `JSON.stringify` 写出不会造成原型污染（`JSON.stringify` 会跳过 `__proto__`），但**手写拼装的载荷**绕过这一层时值得挡住，属纵深防御；② 缺 `store:backups` / `store:restore` → 用户没有"主动回到更早状态"的出口，只能被动接受启动时的自动恢复 |
| **裁决** | 危险键校验：本轮可做（几行），建议做。`store:backups` / `store:restore`：P0 范围外，列为 P1（自动恢复已覆盖主场景） |
| **处置** | **待办（改实现）**：危险键校验列入本轮；`store:backups` / `store:restore` 记入 P1 |

---

## 7. 已闭合的差异（留档，供回溯）

| 项 | 结论 |
| --- | --- |
| "根不是普通对象"（`[]` / `null` / 数字）算不算损坏 | ADR D1 第 5 条判定为 corrupt。实现 `main.js` `readJsonFile()` 已用 `ESHAPE` 覆盖 ✅ |
| 存档大小上限 | ADR D5.2 定 64 MiB。实现 `MAX_STORE_BYTES = 64 * 1024 * 1024` ✅ |
| 写入失败的传播 | ADR D4 要求失败可见。实现 `store.js` `persist()` 已 await + 检查 `ok` + 提示 ✅ |
| 损坏件归档时机 | ADR D1.3 要求**加载时立刻归档**。实现 `recoverStore()` 在读档路径里调用 `preserveCorrupt()` ✅ |
| `ensure()` 本轮修不修 | ADR-001 D3.10：不重构，列已知边界。与 [ADR-004](./ADR-004-state-domain-ensure-side-effects.md) 一致 ✅ |
| 顶层 `data.version` 是否唯一真相源 | ADR-001 D3.1：是。实现 `store.js` `SCHEMA_VERSION` + `MIGRATIONS` 阶梯已落地 ✅ |
