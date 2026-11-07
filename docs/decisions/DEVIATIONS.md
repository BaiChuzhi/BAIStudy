# 决策与实现的差异台账（DEVIATIONS）

> 本文件回答一个问题：**ADR 里写的，和代码里跑的，有什么不一样？**
>
> ADR 是决策的记录，代码是决策的落地，两者一旦分叉，必须有一本账。
> 本轮 P0 的改动量大、落地快，台账比"事后补文档"更重要。
>
> 规则：
> - 只追加 + 就地更新状态。每条记录：差异 / 影响 / 裁决 / 处置。
> - 处置写"已改 ADR"时，**必须同时改 ADR 正文**，否则台账就成了第二真相源。
> - 处置写"待办"时，必须有归属人。
> - 状态标记：**[已闭合]** 实现已与决策一致 · **[待仲裁]** 需要人拍板 · **[待办]** 已知缺口，归属明确
>
> **两条配套纪律**（已由 ADR-001 D1.3.2 立为正式写法要求，本台账同样遵守）：
> 1. **"测试全绿" ≠ "不变式成立"。** 一条绿色的测试组只证明**它测的那条形态**没问题。A14 的闸二在形态①修好后测试全绿，形态②/③照样漏网。
> 2. **可达性也要测。** 闸一的实现会把闸二的测试路径**遮住**：先 `store:load` 过，主进程就知道主文件损坏，闸一直接拒掉，根本走不到归档那一步。凡是"两道闸前后相接"的场景，断言必须写成「先健康 load → 再外部弄坏 → 再保存」。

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

---

## 8. §1 的裁决已因实现演进而失效，ADR D2.2 改写为"提交后镜像 + 四份环"

> 追加时间：2026-11-07 13:2x（架构师）· 关联 [ADR-001](./ADR-001-storage-versioned-migration.md) D2.2

| | 内容 |
| --- | --- |
| **§1 原裁决** | "实现更优，建议改 ADR，不改实现"——当时实现是"复制主文件到 `.bak1`"（镜像语义），ADR 是"写前快照"，结论是镜像更适合恢复场景，处置为"待办（改 ADR）" |
| **前提变化** | 实现随后被改成了**写前快照**（`snapshotPrimary()` + `rotateBackups()` 里 `renameSync(snapFile(), backupFile(1))`）。**§1 裁决所依据的"当前实现是镜像语义"已不成立**，该条台账自此过时 |
| **重新推演** | 两个语义**各有一处硬伤**，谁也不完全对：<br>· **写前快照**：`.bak1` = 上一次提交**之前**的状态。用户手改坏主文件后恢复，拿到的是"上一次提交前"的内容 → **用户最后一次改动丢失**（内容 gen5 的唯一副本就是那个已损坏的主文件）<br>· **镜像 × 3**：`.bak1` = 最新好状态，恢复完整（已实现） 但 `.bak1` 与主文件同内容，**有效历史深度只有 2 代** |
| **实测证据** | 契约测试断言 `the restored save holds the LAST committed state, not an older one` 实测为 `tag=gen4`（最新是 gen5）——**确认当前实现会丢最后一次改动** |
| **裁决** | **采纳合成方案：提交后镜像 + `BACKUP_COUNT = 4`。** `.bak1` = 最近一次成功提交（与主文件同内容），`.bak2/.bak3/.bak4` = 上一代/上两代/上三代。既保住"最新好状态可恢复"，又保住 3 代历史深度。<br> ADR 初稿"被丢掉的内容正是坏掉的主文件，已经不可用"这一论证**是错的**：主文件损坏通常发生在**提交之后**（磁盘位翻转、杀软/备份软件触碰、用户手改），内容本身是好的，只是所在文件坏了 |
| **处置** | **待办（改实现）**：① `BACKUP_COUNT` 3 → 4；② `rotateBackups()` 改为"先移位 `.bak1`→`.bak2`→`.bak3`→`.bak4`，再 `copyFileSync(主文件 → 临时名)` + `renameSync(临时名 → .bak1)`"；③ `writeStore()` 去掉写前快照调用，保留写失败时清理临时名。**"轮转必须在提交之后"这条不变式不变。**<br> **已改 ADR**：ADR-001 D2.2 已整体改写（含修订理由与三方案对比表） |
| **归属** | backend（任务 #25） |

---

## 9. §3 的"六态只落地两态"已过时

> 追加时间：2026-11-07 13:2x（架构师）

| | 内容 |
| --- | --- |
| **§3 原记载** | 渲染层六态只落地两态，`future` 与 `error` 未实现；`future` 未实现 = 旧程序会改写新存档 |
| **当前实现** | `renderer/js/domain/store.js` 已实现 `enterProtectedState(state, error)`，`future` / `error` 两态均已落地；`version > SCHEMA_VERSION` → 不合并、不迁移、**拒绝写入**（`writeBlocked = true`） |
| **裁决** | **已闭合。** `future` 态这条不可逆数据损失路径已封堵 |
| **处置** | **已改实现**（已实现）（§3 结论保留在案，作为"当时确实存在过这个洞"的留档） |

---

## 10. §4 要求的"在 ADR 里写明例外"已落地

> 追加时间：2026-11-07 13:2x（架构师）

| | 内容 |
| --- | --- |
| **§4 裁决** | "接受为已知边界，但要在 ADR 里写明例外"——主进程可以校验版本字段的**形状**，但不得知道 `CURRENT_VERSION` |
| **已改 ADR** | ADR-001 D5 节首新增「**分界例外**」小节：主进程**可以**校验"版本字段是否存在、是否为整数"，**不得**知道 `CURRENT_VERSION` 是多少、**不得**据此做迁移判断；`version > CURRENT_VERSION` 的判断只在渲染层做。实现 `main.js` 的 `!Number.isInteger(data.version) \|\| data.version < 1` **符合该例外，无需改实现**（已实现） |

---

## 11. §5 / §6 的待办已闭合（部分）

> 追加时间：2026-11-07 13:2x（架构师）

| § | 原待办 | 现状 |
| --- | --- | --- |
| §5 | 损坏件归档改成内容哈希或时间戳，不覆盖 | **已闭合** —— 已实现 `luma-data.corrupt-<sha>.json`（内容寻址，同名跳过） |
| §6 | 危险键校验 | **已闭合** —— 已实现 `hasReservedKey()` |
| §6 | `store:backups` / `store:restore` 记入 P1 | **已闭合** —— 主进程 handler、`store.js` 的 `backups()` / `restoreBackup()`、`preload.js` 的两个桥均已就位 |

---

## 12. 契约 YAML 与实现的四处漂移 —— [已闭合]

> 追加时间：2026-11-07（架构师 高见远）· 关联 `docs/contracts/ipc-contract.yaml`（任务 #16）

由另一位架构师（`mvp-dev-expert-team-architect-2`）复核发现，契约与实现存在四处漂移，已全部修正：

| # | 漂移 | 处置 |
| --- | --- | --- |
| A13 | 契约定义了 `store:repair`，但主进程没有这个 handler；其语义与已实现的 `store:restore` 完全重复 | **契约删除 `store:repair`**，只保留 `store:restore`（请求接受裸路径或 `{ path }` 信封，由 preload 桥接层拆包——那是唯一同时知道两种形态的地方） |
| — | 磁盘布局注释过时：备份 3 份 / 固定名损坏件 | **契约按实现更新**：4 份环、`.1` 镜像最新好状态、`.2` 本次提交前、`.3`/`.4` 更早三代、损坏件内容寻址 `luma-data.corrupt-<sha8>.json`；并补一段说明"镜像在前、历史在后"的理由 |
| — | `store:backups` / `store:restore` 仍标 `status: planned` | **契约去掉 planned 标记**，改为已实现；响应 schema 按实现补齐 `{path, kind, index, size, mtime, valid}`，`kind` 枚举补上 `primary` |
| — | 契约的 `StoreStatus` 写了 5 态，实现是 3 态 | **契约按两层写清**：主进程三态（`missing` / `ok` / `corrupt`，恢复以 `recoveredFrom` 字段表达）→ 渲染层 `loadState` 六态（新增 `LoadState` schema）；"恢复不是一种 status"这一取舍写进 schema 描述 |

**A12（原子写缺 `fsync`）不在此处闭合** —— 契约的承诺是对的，要改的是实现，见下一条。

---

## 13. 原子写缺 `fsync` —— [已闭合 · ADR-001 A12]

| | 内容 |
| --- | --- |
| **契约** | `ipc-contract.yaml` 的 `store:save` 承诺「原子写（tmp -> **fsync** -> rename）」 |
| **实现（当时）** | `main.js` `writeAtomic()`：`fs.writeFileSync` + `fs.renameSync`，**全文件无 `fsync` / `fdatasync`** |
| **差异后果** | `tmp -> rename` 保证的是"读者不会看到半截文件"，**不保证"掉电后内容还在"**。没有 fsync 时 rename 已成功（用户看到"保存成功"），但页缓存尚未落盘——突然断电后文件存在、内容可能是旧的或空的。对这个产品是最坏的那种失败：不报错、不崩溃、界面照常，只是数据没了 |
| **裁决** | **契约保持承诺，改实现。** 写 tmp 时改用文件句柄 + `fs.fsyncSync(fd)`，SSD 上约 1–5 ms |
| **落地** | `main.js` `writeAtomic()` 已改为 `openSync` → `writeFileSync(fd)` → **`fs.fsyncSync(fd)`** → `closeSync` → `renameSync` ✅ |
| **状态** | **已闭合**。契约措辞与实现现已一致 |

---

## 14. `restoreFrom()` 不归档当前完好的主存档 —— [已闭合 · ADR-001 A11]

| | 内容 |
| --- | --- |
| **ADR** | ADR-001 A11：恢复旧备份时必须先归档当前主文件 |
| **实现（当时）** | `main.js` `restoreFrom()`：只在当前主文件**读不出来**时（`!current.ok`）才 `archiveCorrupt()`；当前主文件**完好**时直接覆盖 |
| **差异后果** | 用户从备份恢复一个旧版本时，磁盘上那个**完好的、当前版本**的存档就此消失——既没归档，备份环里也没有对应的一份（`.1` 是当前状态的镜像，但它会在下一次写入时被轮转掉）。用户想反悔时无路可退 |
| **裁决** | **必须补。** 这与 A1 的不变式是同一件事的两个面：`.bak1` 之所以必须是"最近一次成功提交"，就是为了在恢复路径上兜底；而恢复本身又会把当前状态吃掉——于是需要归档 |
| **落地** | `restoreFrom()` 现在**无论当前主文件是否完好**都先归档为 `luma-data.pre-restore-<sha8>.json`；**归档失败则拒绝恢复**（`code: 'ARCHIVE_FAILED'`），当前状态不许消失。路径白名单 `isRestorablePath()` 已把 `luma-data.pre-restore-[0-9a-f]{8}.json` 纳入 ✅ |
| **状态** | **已闭合** |

---

## 15. 归档失败时仍然写入，损坏字节被静默销毁 —— [部分闭合 · ADR-001 A14]

| | 内容 |
| --- | --- |
| **ADR** | ADR-001 D1.3.1 闸二：损坏件归档是"取证"动作，取证失败时**不得**继续覆盖原件 |
| **实现（当时）** | `main.js` `writeStore()` 调用 `snapshotPrimary()` 但**丢弃其返回值**；`snapshotPrimary()` 在主文件读不出来时返回 `{ok:false, reason:'corrupt', corruptPath}`，而 `archiveCorrupt()` 在写入失败时（例如 userData 只读、磁盘满）返回 `''` 并只打一行日志 |
| **差异后果** | 归档失败 → 代码继续写入新载荷 → **损坏的原始字节被彻底销毁，且没有任何报错**（只有一行 console.log）。这与本轮消灭的"损坏静默清零"是同一类问题，只是方向相反：不是用种子覆盖好数据，而是用种子覆盖**唯一的证据** |
| **裁决** | **必须补。** 取证失败必须**中止写入**，而不是"尽力而为然后继续"。反过来的代价（用户因为磁盘只读而无法保存）是可以接受的——那本来就是真问题；数据被静默销毁则不可接受 |
| **落地（形态 ①）** | `writeStore()` 检查归档结果：`archiveCorrupt()` 返回空 → `{ok:false, code:'ARCHIVE_FAILED'}`，**不碰主文件**；`restoreFrom()` 同样在归档失败时拒绝恢复 ✅ |
| **落地（形态 ②）** | `archiveFile()` 的幂等快捷路径改为 `fs.statSync(target).isFile()` 才算"已归档"——**目录占位不再被当成取证成功**。探针复跑：目录占位 → `{ok:false, code:'ARCHIVE_FAILED'}`，主存档与损坏字节均保住 ✅ |
| **残留（形态 ③）** | ① 快捷路径**只验"是文件"、不验"是这份字节"**（文件名编码的是内容的 sha1，代码不核）；② **归档写本身不是原子的**（`fs.writeFileSync` 直写目标路径）→ 崩溃会在证据路径上留下半截文件，此后被当成合法归档。<br>**实测（两路独立复现）**：在归档路径放一份**别的内容的普通文件**再保存 → `{ok:true}`、损坏的主存档被覆盖、损坏字节消失、归档里装的是错的字节；架构师-2 另构造"上一次归档写到一半崩了"（归档里 30 字节 / 应为 95 字节，`isFile()` 通过）→ 同样 `{ok:true}`、主存档被覆盖、归档仍是半截<br>**形态 ③ 比形态 ② 更隐蔽**：归档**存在**，所以任何"归档在不在"的检查都会说"在"——用户拿到一份被截断的证据，完整的损坏字节已经没了<br>**改法（一处收掉 ③ 与"陈旧文件"，已写进 ADR-001 D1.3.1 闸二）**：`statSync().isFile() && size 相同 && contentHash(内容) === hash` 才算已归档；否则用 **tmp + rename** 原子重写（目标是目录时 `renameSync` 失败 → 返回 `''` → `ARCHIVE_FAILED`，保持现状行为）<br>**两个改动缺一不可**：校验内容挡住"残缺文件"，**原子写治因**——让半截归档根本不可能存在。ADR 已单列一条要求：**"证据文件本身也必须是原子的"**，理由是"一份半截归档不是完整副本，它只是'证据存在'的错觉；证据必须完整，否则'取证'这件事本身从根上就不可靠"<br>**可达性**：闸一存在时，本条只在**"主进程尚未察觉损坏"的那一次保存**里可达——即"应用运行中文件被外部改坏"（ADR 风险项 R18）。闸一会遮住闸二的测试路径，所以断言必须写成"先健康 load → 再外部弄坏 → 再保存" |

---

## 16. 主进程不知道"主存档已损坏"，例行保存会覆盖它 —— [已闭合 · ADR-001 A15]

> 2026-11-07 由 `test/storage-contract.js` 的 QA-006 暴露（当时 77 通过 / 2 失败）

| | 内容 |
| --- | --- |
| **失败断言** | `QA-006: a save in the corrupt state leaves the main file byte-identical`（"the damaged primary was rewritten"）与 `QA-006: the damaged bytes are still on disk`（"the damage was overwritten"） |
| **实现（当时）** | `main.js` `writeStore()` → `snapshotPrimary()`：主文件读不出来时把它归档成 `luma-data.corrupt-<sha8>.json`，**然后照常写入新载荷**。损坏的字节没有丢（归档里有），但**主存档被换掉了** |
| **差异后果** | 渲染层已经在损坏态阻断发送（QA-006 的第三条断言通过），所以例行保存走不到主进程。但主进程**自己不记得**主存档曾经损坏过——一旦有别的路径发来一次保存（代码缺陷、未来新增的写入口、或一次误操作），主文件就被换成种子数据：**下一次启动会看到一份完全合法的种子文件，status = 'ok'，用户被静默重置**，损坏证据只剩一个用户不会再打开的归档文件。这正是本轮 P0 要消灭的"损坏静默清零"，只是换了个更隐蔽的路径 |
| **裁决** | **补一道主进程的不变式。** 渲染层的阻断保护的是**体验**（不打扰用户、不写坏数据），文件层的不变式保护的是**数据**——主存档是主进程的地盘，"一个已知损坏的主存档不被例行写入覆盖"这条性质理应由它自己保证，而不是指望每个调用方都记得自己是第几个 |
| **落地形态** | 主进程记 `damagedPrimary`；`writeStore(data, options)` 在 `damagedPrimary && !force` 时返回 `{ok:false, code:'WRITE_BLOCKED'}`，**一个字节都不碰**。<br>**接口形态经复核后改用独立的 `store:reset` 通道**（而不是给 `store:save` 加 `force` 布尔）——独立通道让"这次写入是例行的还是显式的"在调用点上一眼可辨，不依赖调用方记得传参。`store:reset` 内部等价于带 force 的写入；`store:restore` 不受影响（恢复通道本来就该覆盖主文件） |
| **契约** | `ipc-contract.yaml` 已按最终形态更新：`store:save` 不带任何绕过开关，`store:reset` 为独立通道（请求 = 完整存档快照），错误码用实现实际返回的 **`WRITE_BLOCKED`** |
| **状态** | **已闭合**。`node test/storage-contract.js` → **95 通过 / 0 失败 / 0 pending** |

---

## 17. 闸门关上了，出路没装上 —— [已闭合 · ADR-001 A16]

> 2026-11-07 由架构师-2 在 A15 落地后发现并实测

| | 内容 |
| --- | --- |
| **现象** | 主进程实现了 `store:reset`，`preload.js` 的 store 桥却没有 `reset` → 渲染层 `typeof bridge.reset === 'function'` 为 false → 回落到普通 `store:save` → 被 A15 的闸一拒绝（`WRITE_BLOCKED`）→ **设置页的"重置"按钮静默无效** |
| **后果** | **用户被困住了**：既不能保存，也不能"重新开始"。闸一把用户关在保护态里却不开门，比没有闸更糟——没有闸他至少还能用（代价是数据被覆盖） |
| **裁决** | **闸门必须有出路。** ADR-001 新增 D1.3.2「闸一需要渲染层有一条真实的出路」：主进程拒绝例行写入的同时，必须存在一条**真实可达**的出路——"`reset()` 在损坏态下就是那个'显式重新开始'的动作"是**硬要求**，不是可选优化 |
| **落地** | `preload.js` 补 `reset: (data) => ipcRenderer.invoke('store:reset', data)`；渲染层 `Store.reset()` 走 `bridge.reset(data)` |
| **防回归** | `test/storage-contract.js` 遍历 `main.js` 里全部 `ipcMain.handle('store:…')`，逐个核对 `preload.js` 有没有 invoke 它——**"主进程实现了但 preload 没暴露" = 渲染层永远够不着的死代码**。这类缺口本轮已真实发生两次（A9 的 `store:backups`/`store:restore`、A16 的 `store:reset`），现在会自动变红，不用等用户去发现 |
| **契约** | 契约文件末尾新增「桥接清单不变式」：主进程每一个 store 通道都必须同时出现在 preload 桥与契约里 |
| **状态** | **已闭合**。`node test/storage-contract.js` → **95 通过 / 0 失败 / 0 pending**；`test/e2e-storage.js` → 65 PASS / 0 FAIL |

---

## 18. `rotateBackups()` 的同族短路：单个槽位失败会中止整个轮转 —— [待办 · P1 · backend]

| | 内容 |
| --- | --- |
| **形状** | 与 §15 同源：**"存在性检查把异常当成正常"**。`main.js` `rotateBackups()` 用 `fs.existsSync()` 判断备份槽位，槽位若是**目录**：`unlinkSync(dir)` 抛 EISDIR、`renameSync` 目标被目录占住也抛——异常冒到外层那一个 `try`，被 catch 吞掉（只留一行 console.log），**整个轮转中止** |
| **后果** | 主文件是安全的（已原子写），但 **`.bak1` 的镜像根本没写 → 备份环静默停止轮转**。之后主文件一旦损坏，`recoverStore()` 首选 `.bak1` 拿到的是**过期状态** → 用户最后一次改动丢失——**正好是 4 槽设计（`.bak1` 镜像最新好状态）要防的那个场景** |
| **裁决** | **改。** 轮转里任何一槽的失败都不该中止其余槽位——现在是一个 `try` 包住全部，一处失败全线停摆。槽位若是目录：跳过该槽（记日志），或改名让开；`renameSync` 目标被占住时同样跳过 |
| **处置** | **待办（backend · P1）**：与 §15 的 `archiveFile()` 一起改（同一文件、同一类问题、同一套改法：确认是普通文件 + 逐槽隔离失败） |

---
