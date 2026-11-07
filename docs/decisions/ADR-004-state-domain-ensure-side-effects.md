# ADR-004: state domain 的 `ensure()` 读时写副作用 —— 本轮列边界，不重构

## Status: Accepted (2026-11-07)

> 编号说明：本 ADR 最初写作 ADR-002，与 [ADR-001 存储层版本化迁移与损坏可恢复](./ADR-001-storage-versioned-migration.md) 的 D3.10 编号冲突。
> 2026-11-07 复核后改为 ADR-004：ADR-001/002/003 是本项目的正式决策集
> （版本化迁移与损坏可恢复 / 原生 JS 不引入构建步骤 / 单文件 JSON 不用 SQLite），
> 本 ADR 是对其中"ensure() 本轮修不修"这一条的**展开与补充**，不重复其它内容。
> ADR-001 的速查表第 3 行「`ensure()` 的读时写副作用本次修不修 → 不重构」与本 ADR 结论一致。

## Background

`programs.js` 与 `curriculum.js` 都用同一个模式：一个 `ensure()` 函数负责"补齐默认结构"，然后被 30 多个 getter 反复调用。

```js
// programs.js
function ensure() {
  const data = window.Store.data;
  if (!data.programs || typeof data.programs !== 'object') data.programs = {};
  const p = data.programs;
  for (const key of Object.keys(DEFAULTS)) {
    const def = DEFAULTS[key];
    if (p[key] === undefined) p[key] = clone(def);
    else if (Array.isArray(def)) { if (!Array.isArray(p[key])) p[key] = clone(def); }
    else if (def && typeof def === 'object') p[key] = Object.assign(clone(def), p[key]);
  }
  return p;
}
```

三个具体后果：

1. **"读"会改写 Store**。`credentials.list()` 这种纯读 getter，内部会把 `Store.data.programs` 整个重写一遍。
2. **对象身份会漂移**。对象切片走 `p[key] = Object.assign(clone(def), p[key])`——每次 `ensure()` 都产生**新对象**。所以 `const m = ensure().media` 拿到的引用，在下一次 `ensure()` 之后就与 Store 脱钩了。当前所有写点都是"同一次 ensure() 内取即写"，所以**今天没有活 bug**，但这是一个等着被踩的陷阱。
3. **"内存有、磁盘无"**。`ensure()` 不调 `save()`。`app.js` boot 里的 `Programs.ensure()` / `Curriculum.ensure()` 只在内存里补齐默认结构，磁盘上可能根本没有 `programs` 字段，直到某次无关的保存把它捎带写进去。存档的真实形状因此是不确定的。

> **2026-11-07 复核补充**：本轮给切片加了 `migrate()` 之后，`ensure()` 变得更重了——它现在**每次调用都会把 `flipped` 里的每一个 pack 重新 map 一遍**（`p.flipped = p.flipped.map(migrateFlipPack)`）。也就是说，一次纯读 getter 不只是改写 Store，还会对全部条目做一次对象替换。结论不变（**本轮不重构**），但 P1 的必要性比原先更强：这不是"有点脏"，而是每次读都在重写用户数据。

同时要说清楚**没有**的问题：合并逻辑本身是对的（默认里的键补上、旧存档多出来的键保留、数组类型被强制），`migrateGame` 的分层合并也正确，`Store.reset()` 后自愈也没问题。这不是"代码写错了"，是**契约写错了**：一个叫 `ensure` 的东西同时承担了"读"和"迁移"两种语义。

## Decision

**本轮不重构，列为已知边界。** 理由按重要性排：

1. **改动面与收益不匹配**。`ensure()` 被 `programs.js` 内部 30+ 个 getter 和 9 个功能模块间接依赖。要把它拆成"纯读 + 一次性物化"，得逐个改写所有读点，并给每个 state domain 补一次迁移入口。这是 P1 的体量。
2. **本轮 P0 的目的是建立回滚点与数据安全**（版本控制 / 测试隔离 / 存档容错三件速赢）。在还没有稳定回滚点、还没有 CI 绿灯的时候重构领域层，会同时花掉回滚预算并制造新的回归面——正好违反 OPEN-DECISIONS 里定的节奏。
3. **没有与之关联的数据丢失事故**。上面三条后果里，第 1、2 条今天不产生可观测的错误数据，第 3 条在 P0-1 的存档容错落地后会被备份轮转兜住。

**但必须落两条零成本守护**（这两条属于本轮，代价各一行）：

- **G1 · 默认结构确定性落盘**：`app.js` boot 中 `Programs.ensure()` / `Curriculum.ensure()` / `Prefs.ensure()` 之后，立即 `Store.save(true)` 一次。让"磁盘上的存档形状"从不确定变成确定：要么不存在（全新安装，且此后立刻被创建），要么就是完整的默认结构。
  **必须静默失败**：启动期的写失败不能弹 toast——磁盘只读/写满是用户自己看得见的事，不该由启动横幅来报。保存失败时保留内存状态继续运行，等用户后续操作触发真正的保存再报错（那时报才有意义）。
- **G2 · 边界规则入文**：在 `docs/ARCHITECTURE.md` 的"必须/禁止"清单里补一条——**state domain 的 getter 返回的引用，不保证与 Store 中的对象同一；在下一次 `ensure()` 之后必须重新取用**。写操作必须在同一次 `ensure()` 取得的引用上完成。（已落地）

> 2026-11-07 复核：G2 已写进 `docs/ARCHITECTURE.md` §5；**G1 尚未落地**（`app.js` 的 `boot()` 里三个 `ensure()` 之后没有保存）。

**P1 的正式修法（先写清楚，避免下次重新讨论）**：

```
materialize()   幂等；boot 时调一次；写盘一次；承担真正的"迁移/补齐"语义
read()          纯读；返回 Store 中的对象引用，不做任何替换
```

所有 getter 走 `read()`。`materialize()` 只在 boot 与 `Store.reset()` 后调用。届时"引用漂移"和"读时写"同时消失。

## Consequences

正面：
- P0 批次不引入领域层回归面，回滚预算全部留给存档容错与测试隔离；
- G1 让存档形状确定，为 P0-1 的"损坏存档"判定提供了可靠前提（不会再出现"文件能解析但缺字段"的半坏状态被误判为正常）；
- G2 把陷阱写进架构文档，模块作者不再需要读 `programs.js` 全文才能安全写代码。

负面 / 代价：
- 缺陷仍然存在，只是被记录、被约束、不再扩散；
- 未来每个读点仍要记住"同一次 ensure 取即写"的纪律，直到 P1 落地；
- 本 ADR 不产出可回归的自动化测试（G1 可以用一条 e2e 断言覆盖：boot 后磁盘文件存在且含 `programs` 字段）。

## Related ADRs

- [ADR-001 存储层版本化迁移与损坏可恢复](./ADR-001-storage-versioned-migration.md) —— 其 D3.10 与速查表第 3 行给出同一结论（不重构，列为已知边界）；其 D3.2 的 `NORMALIZERS`（每次加载都跑的形状归一）正是本 ADR 的 P1 修法的落点
- [ADR-002 原生 JS 不引入构建步骤](./ADR-002-native-js-no-build-step.md) —— `ensure()` 依赖 IIFE 装载顺序与 `window.Store` 全局，这也是它不能轻易改成纯读的结构性原因之一
- `docs/decisions/DEVIATIONS.md` —— ADR 决策与当前实现的逐条差异台账
