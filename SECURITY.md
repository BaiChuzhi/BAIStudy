# 安全策略 · Luma Study

> Luma Study 是一个**纯本地**的 Windows 桌面学习应用：无账号、无联网依赖、
> 数据只存在用户自己的机器上（`%APPDATA%/Luma Study/`）。

---

## 1. 报告漏洞

**请不要用公开 issue 报告安全漏洞。**

| 渠道 | 适用 | 说明 |
| --- | --- | --- |
| **GitHub 私密漏洞报告** | 首选 | 仓库 Settings → Security → Advisories → "Report a vulnerability"。会生成一条只有维护者可见的私密线程 |
| **邮件** | 备选 | `szy189abc@163.com`，主题请写 `[Luma Study Security]` |
| **直接联系** | 紧急 | @BaiChuzhi |

请在报告里包含：

- 受影响版本（应用版本号 / 打包日期）；
- 复现步骤；
- 你的系统版本（Windows 10 / 11，版本号）；
- 影响范围（是否能读到或篡改用户数据、是否能执行任意代码）。

**响应时效**：

| 类型 | 首次响应 | 目标修复 |
| --- | --- | --- |
| 可导致数据丢失 / 任意代码执行 | 72 小时内 | 14 天内 |
| 提权 / 逃逸 | 7 天内 | 下一个版本 |
| 低危 / 信息泄露 | 14 天内 | 排入常规迭代 |

> 本项目目前是**单人维护**的私有仓库，上述时效是目标值而非 SLA。

---

## 2. 威胁模型（这个应用实际面对什么）

### 2.1 防御了什么

| 面 | 措施 | 位置 |
| --- | --- | --- |
| 渲染层注入 | `contextIsolation: true`、`nodeIntegration: false` | `main.js` 的 `webPreferences` |
| 渲染层 → 系统 | 只通过 `preload.js` 的 `contextBridge` 暴露白名单 API | `preload.js` |
| 外部链接 | `shell.openExternal` 只允许 `http(s)://` | `main.js:395` |
| 文件写入 | `file:save-png` / `file:save-text` 做严格参数校验 | `main.js` IPC handler |
| 存档写入 | 原子写入（写 `.tmp` 再 `rename`）+ 三代替代副本 + 损坏文件隔离 | `main.js:118-176` |
| 依赖 | 运行时**零第三方依赖**；lockfile 精确锁定；`npm audit` 进 CI | `package-lock.json` / `docs/CI-DRAFT.md` |

### 2.2 没有防御什么（诚实清单）

| 面 | 现状 | 影响 | 计划 |
| --- | --- | --- | --- |
| **Electron 版本已 EOL** | 固定在 33.4.11（当前稳定 45.x），官方只维护最新 3 个大版本 | `npm audit` 报 **high**：ASAR 完整性绕过、多个 use-after-free、IPC 越界等 40+ 条 advisory | 逐个大版本升级（33→45），每步跑全量 e2e。前置条件：CI 绿灯 + 单测覆盖 |
| **安装包未签名** | 无代码签名证书 | SmartScreen 弹「Windows 已保护你的电脑」；用户无法校验发布者身份 | 采购 OV 代码签名证书。公开分发前必须完成 |
| **无自动更新** | 不接入 electron-updater | 用户拿不到安全补丁 | 需要发布渠道（GitHub Releases 或更新服务器） |
| **本机单实例锁** | 依赖 Electron 的 `requestSingleInstanceLock()` | 防止多进程写同一存档 | 已有。CI 中需独立 `--user-data-dir` |
| **无沙箱强化** | `sandbox: false`（preload 需要 Node 能力） | 渲染层逃逸的爆炸半径更大 | 依赖 Electron 自身安全更新 + 严格的 `preload` 白名单 |
| **供应链** | `extract-zip` 有 2 条 high advisory（上游**未发布**修复版） | 仅影响"下载被篡改的 electron zip"这一场景 | 等上游发版；缓解靠官方 registry + lockfile 完整性校验 |

### 2.3 明确不在威胁模型内

- **物理接触用户机器**的本地攻击者 —— 应用的数据本来就在那台机器上，
  攻击者有文件管理器就能直接读 `%APPDATA%/Luma Study/luma-data.json`。
  应用层加密对这个威胁模型无意义（密钥也在同一台机器上）。
- **用户自己的恶意内容**：用户导入的讲义/卡片内容由用户自己负责。

---

## 3. 用户数据

| 项 | 说明 |
| --- | --- |
| 位置 | `%APPDATA%/Luma Study/luma-data.json`（由 `productName` 决定） |
| 备份 | 同目录 `luma-data.1.json` / `.2.json` / `.3.json`（每次成功保存后轮转） |
| 损坏隔离 | 解析失败的原始字节存为 `luma-data.corrupt.json` |
| 卸载 | 卸载**不会**删除用户数据（`deleteAppDataOnUninstall: false`） |
| 出网 | 应用**不发起任何网络请求**。没有账号、没有遥测、没有自动更新 |
| 导出 | 设置页可导出完整 JSON 备份 |

---

## 4. 支持的版本

| 版本 | 状态 | 备注 |
| --- | --- | --- |
| 2.0.x | 当前开发版 | 接收安全报告 |
| < 2.0 | 不支持 | 未发布过公开版本 |

---

## 5. 依赖安全流程

```bash
# 只看会分发给用户的第三方运行时依赖 —— 必须 0
npm audit --registry=https://registry.npmjs.org/ --omit=dev --audit-level=high

# 构建与检查工具链 —— moderate 以上必须 0
npm audit --registry=https://registry.npmjs.org/ --audit-level=moderate
```

> **注意**：`npmmirror.com` **没有实现 npm 的 audit 接口**，直接跑 `npm audit` 会 404。
> 必须显式带 `--registry=https://registry.npmjs.org/`。

CI 配置见 [`docs/CI-DRAFT.md`](docs/CI-DRAFT.md)。

---

## 6. 致谢

欢迎负责任地报告问题。不会因为报告漏洞而受到追责——
这正是我们希望被找到并修复的东西。
