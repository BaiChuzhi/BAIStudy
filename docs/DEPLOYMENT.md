# 部署与分发 · BAIStudy

> 面向**要把这个应用交到用户手上**的人。
> 日常开发只需要 [`CONTRIBUTING.md`](../CONTRIBUTING.md)。

---

## 1. 一句话现状

| | |
| --- | --- |
| 分发形态 | Windows x64，NSIS 安装包（免安装目录另出） |
| 打包工具 | `electron-builder` 26.18.0（**仅 devDependency**） |
| 运行时 | Electron 33.4.11（**已 EOL，见第 6 节**） |
| 签名 | **无**（见第 5 节） |
| 自动更新 | **无**（见第 6 节） |
| 目标平台 | 仅 Windows（依赖 WinRT 媒体会话与 `taskkill`） |

---

## 2. 构建

```bash
npm ci                 # 必须用 ci，不要用 install
npm run pack           # 免安装目录 -> release/win-unpacked/
npm run dist           # NSIS 安装包  -> release/baistudy-<version>-Setup.exe
```

`npm run dist` 与 `npm run dist:portable` 会先跑 `tools/check-release-version.js`：
`package.json`、锁文件与渲染器内核里的版本必须一致，否则构建直接失败。
上传之前再用 `npm run release:check` 把标签和产物名一起核对（见 4.2）。

| 产物 | 路径 | 实测大小（v2.0.0 实测，仅供参考） |
| --- | --- | --- |
| 免安装目录 | `release/win-unpacked/` | 284 MB（含完整 Electron 运行时） |
| NSIS 安装包 | `release/baistudy-<version>-Setup.exe` | **98.26 MB** |
| 增量更新块图 | `release/baistudy-<version>-Setup.exe.blockmap` | 0.10 MB |

> blockmap 是 electron-builder 为**将来**做差分更新生成的。
> 本轮没有自动更新通道，它暂时只是产物的一部分（见第 6 节）。

### 2.1 构建耗时与网络依赖

| 步骤 | 首次 | 之后 |
| --- | --- | --- |
| 下载 Electron 二进制（~110 MB） | 约 2–5 分钟 | 走缓存，几秒 |
| 下载 NSIS 工具链（nsis + nsis-resources + 7zip，约 50 MB） | 约 1–2 分钟 | 走缓存 |
| 打包本身 | 约 20 秒 | 同左 |

> **实测踩坑**：下载 GitHub Release 资源时遇到过 **502 Bad Gateway**（网络抖动）。
> 重跑一次即可 —— electron-builder 会复用已下载的缓存。
> 如果反复失败，先删掉 `%LOCALAPPDATA%/electron-builder/Cache` 再试。

### 2.2 缓存目录

| 用途 | 路径 |
| --- | --- |
| Electron 二进制 | `%LOCALAPPDATA%/electron/Cache/` |
| NSIS / winCodeSign | `%LOCALAPPDATA%/electron-builder/Cache/` |

CI 里把这两个目录做 cache，可以把每个 job 从 ~6 分钟压到 ~1 分钟。

### 2.3 Windows 成品冒烟（不发布、不安装）

在 **Windows x64、Node 22、有交互桌面**的干净 CI 工作区运行。零参数入口专测 `release/win-unpacked/BAIStudy.exe`；自定义构建目录用 `--exe <完整路径>`。下列命令在仓库根目录分别执行，任一步非零即停止：

```powershell
npm ci
npm run pack -- --win --x64 --publish never
node test/packaged-smoke.js
# 使用已验过的目录生成真实 NSIS，避免再打包或清空 win-unpacked。
npm run dist -- --x64 --prepackaged release/win-unpacked --publish never
node test/packaged-smoke.js --installer release/baistudy-2.1.0-Setup.exe
```

载荷检查需要能读 NSIS 的完整 7-Zip；若未安装在标准位置或 PATH 中，加 `--seven-zip <7z.exe完整路径>`。解包版和载荷版各自使用仓库外的空 CWD 和 userData。烟测检查 asar 中的主进程文件与 SQL，并从运行的页面核对实际 Electron 版本与 lockfile 一致；输入引导名字、看到首页、打开设置并切换主题后，从隔离存档核验结果。`--work-parent <已有仓库外目录>` 控制证据位置，`--timeout-ms 120000` 调整页面验证时限。每次保留 `report.json`、日志和独立现场，成功还会保存截图；脚本不批量清理目录，CI 可使用临时 runner。

`--installer` 只从刚指定的 Setup 提取 `$PLUGINSDIR/app-64.7z`，再启动**解出的程序**，不复用 `win-unpacked`。这验证了安装内容，不验证安装向导、注册表、快捷方式、升级或卸载。只对本地可信构建运行此脚本。

---

## 3. 安装包内容

`electron-builder.yml` 用的是**白名单**，不是黑名单：

| 进包 | 不进包 |
| --- | --- |
| `main.js`、`main/**`（含 `db/migrations/*.sql`、`games/`、`video/`） | `test/` |
| `preload.js` | `design/` |
| `renderer/**` | `tools/` |
| `assets/**`（去掉素材构建中间产物） | `docs/` |
| `package.json`（剥掉 npm scripts） | `production/` |
| | `.workbuddy/` |

排除的 ~14 MB 素材构建中间产物（`_raw/`、`_brand/` 与生成原图）
是 `tools/prepare-assets.js` / `tools/build-brand.js` 的**输入**，不是运行时资源。

> **耦合提示**：如果你新增一张生成原图，记得在 `electron-builder.yml` 的
> `files` 里同步加一条排除规则，否则它会被打进安装包。

### 3.1 安装行为

| 项 | 值 | 理由 |
| --- | --- | --- |
| 安装范围 | 每用户（`%LOCALAPPDATA%\Programs`） | 不需要 UAC 提权 |
| 安装界面 | 非一键（可选目录） | 用户能看清装到哪 |
| 桌面快捷方式 | 创建 | 指向打包后的 exe，**不再有黑框** |
| 开始菜单快捷方式 | 创建 | 同上 |
| 卸载时删除用户数据 | **否** | 学习数据属于用户，不属于程序 |
| 安装语言 | 简体中文 + English | |

---

## 4. 分发

### 4.1 手工分发

把 `release/baistudy-<version>-Setup.exe` 发给用户即可。

### 4.2 GitHub Releases（推荐）

```bash
# 四处版本必须一致（package.json、锁文件、标签、产物名），且产物必须存在。
# 任何一处对不上，这一步就以非零退出，后面的上传不要执行。
npm run release:check -- --tag v2.1.0 --artifact release/baistudy-2.1.0-Setup.exe

gh release create v2.1.0 release/baistudy-2.1.0-Setup.exe \
  --title "BAIStudy 2.1.0" \
  --notes-file CHANGELOG.md
```

**注意**：本项目是**私有仓库**。GitHub Releases 产物对未授权用户不可见，
私有仓库的 release 只能分享给有仓库权限的人。
公开分发需要先改仓库可见性——**这一步尚未决策**。

### 4.3 推送到 GitHub（注意本机的 HTTPS 拦截）

**本机的 HTTPS 被 Steam++（Watt Toolkit）中间人劫持，导致 git 推送失败。**

```
$ git push origin main
fatal: unable to access 'https://github.com/BaiChuzhi/luma-study.git/':
  schannel: next InitializeSecurityContext failed: CRYPT_E_NO_REVOCATION_CHECK (0x80092012)
```

这不是 GitHub 的问题，也不是证书过期。实测链路：

| 环节 | 实测结果 |
| --- | --- |
| 代理呈现的证书 | `CN=SteamTools Certificate`（自签，签发者=本身）——**不是** GitHub 的真证书 |
| Windows 信任库 | 认得这个 CA（所以 curl 配 `--ssl-no-revoke` 能通） |
| 吊销检查 | **CRL 端点不可达** → schannel 报 `CRYPT_E_NO_REVOCATION_CHECK` |
| Node https | 不认这个 CA → `unable to verify the first certificate` |
| git（openssl 后端） | 同上：`unable to get local issuer certificate` |

`http.schannelCheckRevoke=false` **无效**——这个 git 构建的
`git-remote-http` 不带 schannel 后端，该选项被忽略。

**推荐修法（治本）**：在 Steam++ 的设置里把 `github.com` 与 `api.github.com`
加入 **HTTPS 解密/hosts 代理的排除名单**（或做 git 操作时先退出 Steam++）。
之后 git 的证书链与吊销检查都恢复正常，`git push` 直接可用。

**绕过方案（本次采用）**：改走 GitHub REST 的 Git Data API 推送。
`api.github.com` 经代理可达：

```text
POST /repos/{owner}/{repo}/git/blobs     # 上传 blob，返回的 sha 与本地逐一相同
POST /repos/{owner}/{repo}/git/trees     # 建 tree，返回的 sha 与本地逐一相同
POST /repos/{owner}/{repo}/git/commits   # 建 commit，返回的 sha 与本地逐一相同
PATCH /repos/{owner}/{repo}/git/refs/heads/{branch}
```

**两个必须知道的坑**：

1. GitHub 会把 commit 的时区**归一化到 `+0000`**，而本地提交默认是 `+0800`。
   内容完全相同也会算出不同的 SHA。因此**提交时必须用 UTC**：

   ```bash
   # 提交前设置，或用 git commit-tree 重建
   export TZ=UTC
   ```

   否则两端 SHA 不一致，之后再 push 会被判为 non-fast-forward。

2. **完全空的仓库不能直接建 blob**（返回 `409 Git Repository is empty`）。
   先用 Contents API 建一个占位文件初始化分支，再走上面的流程。

**GitHub MCP 连接器看不到这个私有仓库**：连接器用的是 GitHub App 的
installation token，它只对 App 已安装的仓库有效。新建的私有仓库
`BaiChuzhi/luma-study` 需要在 GitHub 上把该 App 授权到这个仓库，
否则 MCP 工具会返回 404。

### 4.4 回滚

| 层次 | 怎么做 | 影响 |
| --- | --- | --- |
| **应用版本** | 装回上一个版本的 Setup.exe | 旧版本读同一个 `luma-data.json`，数据不丢（存档结构变更见 ADR-001） |
| **代码** | `git revert` 或 `git checkout <上一个 tag>` 后重新构建 | 有 git 就能回滚——这就是本轮建立版本控制的意义 |
| **用户数据** | 从 `%APPDATA%/BAIStudy/luma-data.1.json`（上一代替代副本）恢复 | 主进程每次成功保存都轮转一份，共 3 代 |

**用户数据与安装目录是分离的**：卸载重装、换安装路径、跨版本回滚，
都不会动 `%APPDATA%/BAIStudy/`。

---

## 5. 未签名 exe 的影响（必读）

**当前的安装包没有代码签名。** 后果：

1. **SmartScreen 拦截**：用户双击安装包会看到
   「Windows 已保护你的电脑」→ 需要点「更多信息」→「仍要运行」。
   首次运行的新应用几乎必然触发。
2. **无法校验发布者身份**：右键 → 属性 → 数字签名 处是空的。
   用户无法确认这个 exe 是不是你出的。
3. **UAC 提示文案不同**：无签名时 UAC 的发布者显示为「未知发布者」。

### 5.1 缓解办法（短期）

- 在发布说明里明确写「需要点更多信息 → 仍要运行」，并给出截图；
- 提供 **SHA-256 校验和**，让用户自行核对：

  ```bash
  # Windows
  certutil -hashfile release\baistudy-2.1.0-Setup.exe SHA256
  ```

- 提供**免安装目录**（`release/win-unpacked/`）的 zip，
  解压即用，完全绕开 SmartScreen（代价是没有开始菜单/桌面入口）。

### 5.2 根治办法（长期）

采购 **OV（Organization Validation）代码签名证书**（约 ¥2000–5000/年），
用 `signtool` 对 `Setup.exe` 与 `BAIStudy.exe` 签名，
并在 `electron-builder.yml` 里配置：

```yaml
win:
  certificateFile: ${env:CSC_LINK}
  certificatePassword: ${env:CSC_KEY_PASSWORD}
```

**采购不在本轮范围**，已登记在
[`docs/decisions/OPEN-DECISIONS.md`](decisions/OPEN-DECISIONS.md)。

---

## 6. 已知边界

### 6.1 没有自动更新

**不接入 `electron-updater`**。它需要发布渠道（GitHub Releases 或更新服务器），
而本项目是私有仓库、还没有公开发布决策。

electron-builder 已经生成了 `.blockmap`（差分更新所需），
所以**将来**接自动更新的成本很低：加一个 `publish` 配置 + 引入
`electron-updater`（devDependency）+ 在主进程里调 `checkForUpdates()`。

在此之前，更新方式是"下载新版本安装覆盖"。

### 6.2 Electron 33.4.11 已 EOL

Electron 官方只维护**最新 3 个稳定大版本**（当前 45.x），33.x 早已停止更新。
`npm audit` 会把它报成 **high**（40+ 条 advisory：ASAR 完整性绕过、
多个 use-after-free、IPC 越界等）。

**本轮不升级**，原因与升级路径见
[`docs/decisions/OPEN-DECISIONS.md`](decisions/OPEN-DECISIONS.md)：

- 33 → 45 需要**逐个大版本跨越**（33→34→…→45），每一步都要跑全量 e2e；
- 直接跳版本会引入行为变化（BrowserWindow / session / protocol 的破坏性改动）；
- **前置条件是 CI 绿灯 + 单测覆盖**——现在正在建设。

在升级完成前，本项目**不适合面向公众分发**：一个已停止安全更新的运行时，
拿到公网上意味着已知的可利用漏洞是敞开的。

### 6.3 `extract-zip` 的已知 advisory

`electron` 的安装期依赖 `extract-zip@2.0.1` 有 2 条 high advisory
（符号链接路径穿越）。**上游尚未发布修复版**（2.0.1 就是最新版）。
影响场景仅限于"下载到被篡改的 Electron 压缩包"，属于供应链层面。

### 6.4 只支持 Windows x64

专注锁机依赖 WinRT 媒体会话（`GlobalSystemMediaTransportControlsSessionManager`）
与 `taskkill`，这两样都是 Windows 专有的。
macOS / Linux 上锁机功能会降级，**没有做适配，也不打算做**。

---

## 7. 发布检查清单

- [ ] `npm ci` 通过（lockfile 与 package.json 同步）
- [ ] `npm audit --registry=https://registry.npmjs.org/ --omit=dev --audit-level=high` → 0
- [ ] `npm run lint` → 退出码 0
- [ ] `npm run test:guard && npm run test:unit` → 通过
- [ ] `npm run test:e2e` → 全套通过且"shared profiles untouched"
- [ ] `npm run pack` → `release/win-unpacked/` 生成
- [ ] 手工启动 `release/win-unpacked/BAIStudy.exe` → 窗口正常、图标正确
- [ ] `npm run dist` → 安装包生成
- [ ] 校验和已记录（`certutil -hashfile ... SHA256`）
- [ ] CHANGELOG 已更新
- [ ] （公开发布时）代码签名证书已配置
- [ ] （公开发布时）SmartScreen 提示的说明已写进发布说明

---

## 8. 相关文档

| 文档 | 内容 |
| --- | --- |
| [`CONTRIBUTING.md`](../CONTRIBUTING.md) | 开发流程、跑测试、已知坑清单 |
| [`SECURITY.md`](../SECURITY.md) | 漏洞报告渠道、威胁模型 |
| [`docs/CI-DRAFT.md`](CI-DRAFT.md) | CI 流水线设计与踩坑 |
| [`electron-builder.yml`](../electron-builder.yml) | 打包配置本身（带逐条注释） |
| [`docs/decisions/OPEN-DECISIONS.md`](decisions/OPEN-DECISIONS.md) | 未决决策登记册 |
