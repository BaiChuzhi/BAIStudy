# 未决决策登记册（OPEN-DECISIONS）

> 规则：只追加 + 就地关闭（OPEN → RESOLVED，补 Resolution 字段）。已关闭的项可升格为 ADR。

| Date | Source | Open Item | Related Constraints | Current Leaning | Blocked By | Resolves When | Status | Resolution |
|------|--------|-----------|---------------------|-----------------|------------|---------------|--------|------------|
| 2026-11-07 | Phase 0 用户确认 | P0 范围锁定为「三项速赢」：版本控制+测试隔离+存档容错。SRS 引擎重写与 LLM 接入**不在本轮** | 用户选择「三项速赢（推荐）」 | 速赢先行，把回滚点与数据安全建立起来再动学习内核 | — | 用户后续指定 | RESOLVED | 范围写入 `docs/P0-HARDENING.md`，并附"本轮明确不做"清单 |
| 2026-11-07 | Phase 0 用户确认 | GitHub 仓库可见性 = Private | 用户选择「Private 私有」 | 项目仍在迭代、含生成素材去水印脚本，不宜对外发布半成品 | — | 用户后续指定 | RESOLVED | 本轮只做本地 `git init`，远端仓库待定后创建 |
| 2026-11-07 | Phase 3 编排 | Electron 33.4.11 已 EOL，官方只维护最新 3 个稳定大版本 | 升级需逐个大版本跨越（33→45），每步跑全量 e2e | 本轮不升。已建立 git + lockfile + 单测，具备回滚与回归定位能力后再升 | P0 三项落地 | 有 CI 绿灯 + 单测覆盖后 | OPEN | 升级执行清单已前置写入 `docs/P0-HARDENING.md` §4（含 console-message 签名变更等 5 项） |
| 2026-11-07 | Phase 3 编排 | 代码签名证书未采购 | 未签名 exe 触发 SmartScreen 警告 | 本轮不采购，先出未签名安装包 | 证书采购流程 | 准备公开发布时 | OPEN | — |
| 2026-11-07 | Phase 3 编排 | 自动更新通道（electron-updater）未接入 | 需要发布渠道（GitHub Releases 或更新服务器） | 本轮不做，属后续 | 版本控制落地 + 打包产出 | 有首个可发布版本后 | OPEN | — |
| 2026-11-07 | Phase 3 编排 | `programs.js` / `curriculum.js` 的 version 字段形同虚设 | 顶层 version 是否作为唯一真相源 | 待架构师 ADR-001 定论 | ADR-001 | ADR-001 定稿 | RESOLVED | **ADR-001（存储层版本化迁移与损坏可恢复）D3.1 + 速查表第 5 行**：顶层 `data.version` 是文档 schema 的唯一真相源；`programs.version` 在 v1→v2 迁移中**删除**（它是第二个、从不读取的真相源），`curriculum.version` 不新增；嵌套的 `data.game.version` 保留为子 schema 标记。复核发现 `curriculum.js` 当时根本没有 version 字段，原登记项描述不准确。落地状态：迁移阶梯 `MIGRATIONS` 已实现；**未落地**——`future` 状态（新版存档被旧程序加载时仍会被改写）、切片 version 尚未删除，两条已登记进 `docs/decisions/DEVIATIONS.md` 第 2、3 条。→ `docs/decisions/ADR-001-storage-versioned-migration.md` |
| 2026-11-07 | Phase 3 编排 | `programs.js` 的 `ensure()` 读时写副作用（30+ getter 调用，且直接 mutate `Store.data.programs`） | 改动面大，影响所有第二阶段模块 | 待架构师定论：本次修 / 列已知边界 | ADR-001 | ADR-001 定稿 | RESOLVED | **不重构，列已知边界**——ADR-001 速查表第 3 行与 [ADR-004](./ADR-004-state-domain-ensure-side-effects.md) 结论一致：改动面 30+ 读点 × 9 模块，与 P0 范围冲突。落两条零成本守护：G1 boot 后默认结构确定性落盘（**静默失败，不弹 toast**；尚未落地）、G2 引用同一性写进架构边界规则（已落地）。P1 修法 `materialize()/read()` 拆分已预写，落点即 ADR-001 D3.2 的 `NORMALIZERS`（每次加载都跑的形状归一）。→ `docs/decisions/ADR-004-state-domain-ensure-side-effects.md` |
| 2026-11-07 | Phase 3 编排 | README 与代码数字三方矛盾（写 23 实为 27；截图数 29/36/45） | 文档债 | 本轮由项目总监统一修正 | 无 | 文档修正完成 | OPEN | — |
| 2026-11-07 | Phase 3 编排 | i18n zh 表缺 3 键（hub.filterAll/filterAvailable/filterPlanned） | 中文界面 Hub 筛选按钮显示原始 key | 本轮由项目总监补齐 | 无 | i18n 补齐完成 | OPEN | — |
