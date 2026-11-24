# 更新日志 · BAIStudy

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

---

## [Unreleased]

正在进行：

- 单测套件与 CI 门禁（QA 负责）
- 存储版本化迁移与存档容错契约（架构师 / 后端负责）

### 首页换上成套插画：日 / 夜两张主图 + 四枚书架小印

- 渠道恢复后重跑 `tools/gen-home-art.js`（上一轮写好但接口对所有图像模型返回 404）。
  六张图共用一段风格子句，取自 `docs/BRAND.md`：暖白纸、鼠尾草绿、黄铜、墨蓝，一点玫瑰。
- **主图两张**：同一张静物（摊开的书里长出幼苗、铜杯、三张卡、一块电路砖）。夜间版是
  **重画的夜景**，不是给白天那张加 `brightness(0.58)` 滤镜——深色主题终于不再是"隔着墨镜看照片"。
  两张按 `data-theme` 切换，都留出左侧空白给文字。
- **四枚 44px 小印**（书堆 / 骰子 / 卡牌 / 罗盘）替掉书架卡上原来的 30px 灰图标，
  数字仍是主角，插画只回答"这是哪一类东西"。
- 取景不再预裁：主图直接交 3:2 原图，边框交给 CSS 的 `object-fit` + 1.16 缩放，
  芽尖被裁两次的问题一次解决；左侧渐变从 38% 收到 24%，只负责接缝、不再把纸糊白。
- 顺带删掉 `assets/img/hero.png`（2.3 MB，替换后已无任何引用）。
- 生成脚本支持 `--only` / `--force`，重画单张不用整批跑；夜景第一次被画成"日夜对照图"，
  提示词补上 "one single undivided picture, no diptych" 才稳定出单张。

### 卡片库扩到八本词书：雅思、托福

- ECDICT 本身就带 `ielts` / `toefl` 标签，所以沿用同一条流水线而不是另找词表：
  `tools/build-wordbooks.py` 现在生成四本考试词书，运行文件仍是
  `renderer/js/data/wordbooks.js`（345 KB → **582 KB**，8,900 张词卡）。
- **四本词书是一架梯子，不是四份拷贝**：雅思只收四六级没覆盖的词（1,200 张），
  托福只收前三本都没覆盖的词（2,700 张）。同一个单词永远只有一张卡、一套 SRS 状态——
  在两本卡组里各复习一次同一个词，是调度器里的 bug。代价是这两本不等于完整考纲，
  它们是「四六级之外的增量」，文档里写清楚了。
- 规模是量出来的，不是拍脑袋：ECDICT 里可用雅思词 4,920、托福词 6,911，但累积去重
  加上「跳过最高频 1,200 词」的门槛之后剩 1,268 / 2,782，目标定在 1,200 / 2,700，
  留一点余量给将来的 ECDICT 更新，不够时脚本会直接报错而不是默默少收。
- 存档 **v3 → v4 迁移**：已有存档只补缺的两本，同 id / 同 `builtinKey` 一律不动，
  重复运行不产生变化（迁移契约）。新卡组配色 `rose` / `violet`，深浅主题各一组变量。
- 测试：unit 150 → **151**（新增 v3 → v4 迁移用例、四本词书两两不重复），
  modules 121/121（卡组库断言改成四本 + 三本示例，微学习的卡组胶囊从 6 个变 8 个）。

### 仓库主页重写：首屏讲清「里面有什么」

- README 首屏换成真正的落地页：浅/深两种主题的字标（`<picture>` + 生成一张浅色版）、
  五枚徽章、一张首页大图、六张界面截图（游戏大厅、一行之差、信号迷宫、课程库、学习中心、微学习）、
  一张真实规模表（12 门课 206 章 / 5,028 张卡片 / 90 道题 / 12 关 84 用例 / 10 款游戏 /
  27 项能力 / 29 个模块）、三条命令跑起来、四层架构、十个 e2e 套件的现状、8 项路线图。
- 删掉过期的首屏数字（「16 项可用 · 25 个功能模块」「e2e-modules 32/32」）与本机安装路径；
  「测试」章节按本轮实测更新（modules 121、unit 150、game 40、合计 453 条断言），
  「8 款游戏」改成现存的 10 款。
- 截图不再手工拍：新增 `tools/shoot-readme.js`，用真 Electron 起一次，喂一份有历史的 profile
  （12 天连击、两款游戏都有星），按「最后一个完整可见元素」自动裁掉空白，压成 JPG 存
  `docs/screenshots/`（8 张共 1.1 MB）；顺便生成深色主题用的浅色字标
  `docs/brand/lockup-light.png`（保留 alpha、只换颜色，边缘不会出现描边）。
- 顺带修：信号迷宫的关卡星级是描边图标，`is-on` 只改了描边颜色，已过关与未过关几乎一样
  （页面写着 21 / 36，十二行却像全空）。`.sg-star.is-on svg` 补上 `fill`。

### 课程支持英文版：书库按语言排序

- 课程数据新增 `lang` 字段（缺省中文），`courses` 与 `lesson` 模块按界面语言排序：当前语言版本排前，
  其余仍列出并显示 `EN` / `中文` 徽标，切换语言不会让课程从书库消失。
- 新增英文版 `en/data-structures.js`（6 章 / 78 块 / 18 段代码）、
  `en/computer-organization.js`（5 章 / 65 块 / 15 段代码）、
  `en/operating-systems.js`（6 章 / 78 块 / 18 段代码）、
  `en/computer-networks.js`（5 章 / 65 块 / 15 段代码），均与中文版逐块对应，代码原样保留。
- `tools/course-stats.js` 现在会扫描 `en/` 子目录；字数目标只对带 `target` 的长课生效，
  短课与译文显示 `reference course`，不再报「还差 8 万字」。
- 新增英文版 `en/python.js` 全 46 章（**882 块 / 173 段代码 / 174,832 字符**），与中文版逐块对应：
  块数、块类型顺序、代码 `lang`、提示 `tone`、列表条目数、表格行列数、章序全部一致。
- 新增 `tools/en-parity.js`：一条命令核对中英版结构（`node tools/en-parity.js python`），
  缺章、块数不符、类型错位、表格行列不一致都会直接报出。
- 新增英文版 `en/java.js` 全 35 章（**731 块 / 146 段代码 / 161,145 字符**），同样与中文版逐块对应；
  六门课的英文版至此齐全（103 章 / 1,899 块 / 385 段代码）。
- 顺手修正中文版附录 C 的条数：表里实际有 48 条陷阱，标题与索引原先写「四十五」，两版一并改为「四十八 /
  Forty-Eight」。

### 课程库：新增 Python / Java 两门长课（第一批）

- 新增 `renderer/js/content/courses/python.js`（**46 章 / 882 块 / 173 段代码 / 100,636 字符**）与
  `java.js`（**35 章 / 729 块 / 146 段代码 / 100,562 字符**），已注册进书库，卡片与阅读器与其他四门一致。
- 两门课均已达标 10 万字。Python 从环境与对象模型写到并发、SQLite、打包、部署；Java 从 JDK/字节码
  写到集合、泛型、Stream、并发、JVM、构建、测试、JDBC、虚拟线程，两门各含四个附录
  （术语与错误速查、标准库速查、常见陷阱、一小时复习卡）。
- 章节结构按出版级铺：导读与**完整索引**（24 章表 + 术语索引表）、每章「目标 → 动机 → 定义 →
  可运行例题 → 易错提示 → 章末练习 → 练习参考 → 带走」。
- 新增 `tools/course-stats.js`：统计正文字符、代码字符、章数与代码块数，并按 10 万字目标打印差额，
  防止用表格行充数。
- 未完成：两门课距 10 万字目标仍有差距（见脚本输出），后续按章补齐，不改结构。

### 开屏动画：两段随机，整页淡入

- 新增 `assets/splash/`（`light.webm` / `dark.webm` + 同帧海报，共约 700 KB），
  由 `tools/fix-splash.js` 从 `素材/开屏动画/` 转码：`delogo` 去右下角水印 → 去音轨 → VP9。
  白色那段源文件是 HEVC，Chromium 根本不解码，不转就是黑屏。
- `renderer/js/core/splash.js`：每次启动随机选一段；播完（或点击 / 按键跳过）后
  `html.is-booting` 移除，`.shell` 与壁纸 750ms 淡入并轻微上移，开屏同步淡出——一次过渡，不是闪现。
  标题栏保留可用；`prefers-reduced-motion` 不播视频；9.5s 硬超时兜底。
- 首启欢迎卡与锁屏在 `is-booting` 期间一并隐藏（它们 `z-index` 比开屏高，否则会从开屏里透出来）。
- 测试：`BAI_SKIP_SPLASH=1`（`e2e-env.js` 与 `smoke.js` 默认设置）跳过；
  `modules` 95/95 新增两条（开屏覆盖且 shell 透明、结束后淡入完成），完整 `test:e2e` 10/10。

### 首页重做：把「有什么」摊开讲，数字全部来自内容

- 旧首页只有问候、三个数字和五张模块卡，十二门课 / 两款游戏 / 九十道题都藏在一个链接后面。
  现在四个数字（今日专注、待复习、连续天数、通关关卡 `7 / 32`）、三张「接下来」（复习、
  一行之差第几关、信号迷宫第几关，各带进度条）、四块「这里有什么」（课程 / 游戏 / 练习题 /
  能力），底下才是随笔与目标。
- **数字不写死**：课程数、章数、游戏数、题数、隐藏用例数、卡片数、能力数全部现算，
  `e2e-modules` 新增两条断言把书架数字和注册表逐一对比——手敲的数字过不了。
- 三张「接下来」的文案会说实话：没开始的对战显示「还没开始 · 先去选角色」，而不是假装有进度。
- 书架卡整张是按钮（不是「卡片里再放个小链接」），点哪都进得去；1092 宽下 CTA 一行放得下，
  ≤1180 书架两列、≤900「接下来」单列。
- 顺带把 hero 文案列加宽（`1.16fr / 0.84fr`），英文三个按钮不再换行。
- 新增 `renderer/css/home.css`（首页专用块）与 `tools/gen-home-art.js`。配图暂未生成——
  2026-11-23 该渠道对所有图像模型都返回 `model_not_supported`（`gpt-image-2.6-sunburst`、
  `-2.6-flare`、`-2.5-sunburst`、`gpt-image-2` 均 404），所以这一版先复用现有 `hero.png`
  与两款游戏的封面；渠道恢复后 `node tools/gen-home-art.js` 可一次补齐五张。

### 修复 CI：三处只在干净 runner 上才炸的失败

本地全绿、GitHub Actions 红五个 job，原因都是「干净机器」才具备的条件，不是功能回归：

- **ffmpeg 解压（影响 `unit` 与 `modes`）**：`Expand-Archive` 在 PowerShell 7 宿主上会抛
  `Cannot find an overload for ExtractToDirectory and the argument count: 3`，却仍以 0 退出，
  留下空目录——于是单测报 `no ffmpeg binary in the archive`，`modes` 在 `fetch:ffmpeg` 就死了。
  解压顺序改成 `tar`（bsdtar，1803+ 自带）→ .NET `ZipFile` 两参重载 → `Expand-Archive` 兜底，
  `tools/get-ffmpeg.js` 与 `main/video/ffmpeg-download.js` 两处同步。
- **开屏动画（影响 `modules`）**：runner 关掉了系统动画，`prefers-reduced-motion: reduce` 命中，
  `BaiSplash.play()` 走「只淡入」分支，视频 `src` 为空，断言自然失败。`play()` 新增
  `ignoreReducedMotion`（只有那条测试会传），测试显式要求播片——用 CDP 模拟 reduce 验证过：
  不传是 `src:"" booting:false`，传了是 `src:…/dark.webm booting:true`。
- **存储隔离（影响 `storage`）**：`test/e2e-storage.js` 在重定向之前读了 `app.getPath('userData')`，
  这个调用会**创建**默认 profile 目录；干净 runner 上于是凭空出现 `%APPDATA%\Electron`，
  被隔离守卫判为「污染共享 profile」。改成用 `appData` + `app.getName()` 拼路径（纯查询、不建目录），
  用空 `APPDATA` 复跑，结果为 `shared profiles untouched`。
- **`features` 的竞态**：`window.Store.path` 要等 `store.load()` 往返后才填，慢 runner 上 2.2 s 还没到，
  断言读到空串（而且空串能让下一条「不在共享目录」糊过去）。改成轮询等待，最多 6 s。

验证：`test:e2e` 10/10、`test:unit` 150、`test:guard`、`lint` 全绿；另用 `git archive` 还原的干净树
加空 `APPDATA` 复跑 `storage` / `features`，两个都 `isolated=true`。

### 大厅六张卡换成满版插画；信号迷宫补了 47 秒开场片

- **大厅六张卡不再「空白素材」**：`assets/lobby/hall-*.jpg`（1000×608，6 张共 ~390 KB）由
  `tools/gen-hall-art.js` 生成，同一段风格子句（深蓝夜色 + 黄铜描金，主体偏右、左侧留白）。
  插画铺满整卡，文字压在上面：底部渐变从透明到 0.93，标题另带描边阴影；悬停时插画轻微放大。
  早先只有情境对话与微练习两张卡带 82×76 小图、其余四张是纯色渐变，`lb-card__scene-image` /
  `lb-card__micro-image` 两套缩略图规则一并删除，`lb-card--art` 成为唯一形态。
- **《信号迷宫》开场片**：`assets/games/signal-maze/intro/signal-maze-intro.mp4`（1280×720 / 47 s /
  7.1 MB）。首次进入自动播放，可跳过，看完或跳过写进 `signal.introSeen`；关卡页右上角的
  「介绍片」可重看。九个镜头：封面、关卡列表、半加器布线板、七种元件、失败波形、七例全过、
  沙盒、数字、落版。
- 片子仍由 ffmpeg 从真实素材生成（`tools/make-signal-intro.js`）：五张实际截图裁掉窗口边框后
  放在模糊底板上、元件用生成的贴图拼一块「七种元件」板，镜头 `zoompan` 推拉、`xfade` 转场、
  ASS 中英字幕，配乐是合成的钟表底噪，叠上新增的 `place / wire / clock / fail / pass` 五个
  现场合成音效（`tools/gen-signal-sfx.js`，共 169 KB）。`npm run intro:signal` 可重做。
- 顺带修：关卡页铜条上的「第 4 章 · 12」原本压在返回按钮的亮边上、几乎看不清，HUD 内边距改到
  `0 74px 0 96px`，章节文字提亮；`e2e-modules` 新增 2 条（首进出现介绍片、跳过后记住并进入关卡），
  并新增「六张卡都有插画且全部解码成功」一条，119/119。

### 第二个游戏：信号迷宫（逻辑门 / 状态机 / 调试）

- 新模块 `signal`，大厅第二张卡：**12 关 + 沙盒**，四章（组合逻辑、组合进阶、时序与记忆、
  状态与调试）。玩法不是写代码，而是在元件上限与预算内布线，把输入波形变成目标波形。
- 仿真内核 `domain/signal-engine.js`：按 tick 求值，AND/OR/NOT/XOR、DFF、延迟器、分线器；
  DFF/延迟交出一拍的值，组合环路报错而不是死循环。成本/延迟/星级的计算也在内核里。
- 关卡 `content/signal-levels.js`：每关有参考函数、样例与 **6 组隐藏用例**、par、预设（调试关）
  和解法。提交时跑全部 7 个用例，避免只对样例硬编码；失败定位到具体拍并展示那组波形。
- 24 关内容里的关键设计：XOR 不给异或门、半加器要求分线复用、锁存器靠 DFF 反馈、
  101 识别用两个 DFF 串历史、最后一关修一台接错进位的半加器。
- `tools/check-signal-levels.js` 用真引擎跑每关解法 × 84 个用例，并验证预算、元件上限、
  坏电路的预设确实失败；`npm run test:levels` 已进 `npm test`。
- 素材：`素材/游戏2素材/raw/` 生成 14 张（元件、输入/输出节点、底板、HUD、封面、接口、排线），
  处理到 `assets/games/signal-maze/`；端口用生成的铜环，连线为 SVG，沙盒卡用排线图。
- 测试：模块数 28 → 29、隐藏模块 17 → 18、游戏卡 9 → 10、排行 chip 10 → 11；
  `e2e-modules` 新增 7 条（关卡列表、第一关布线、七用例通过并解锁、NOT 关、沙盒 7 元件与
  可编辑波形），116/116。

### 更名《一行之差》，并补了一段 46 秒开场片

- 游戏更名为 **《一行之差》/ One Line Apart**（原名 Code Clash / 代码对决），入口 slug 仍是
  `code-clash`，存档与排行榜不受影响。名字取自玩法本身：只差一行，攻守就反过来。
- **开场片** `assets/games/code-clash/intro/one-line-apart-intro.mp4`：1280×720 / 46.1s / 10.6 MB。
  首次进入游戏自动播放，可跳过；跳过或看完写进 `battle.introSeen`，之后不再打扰；地图标题旁新增
  「介绍片」可随时重看。
- 片子由 `tools/make-intro-video.js` 用 ffmpeg 从游戏素材生成：8 个镜头（封面、地图横移、机制、
  交战、答错讲解、五个首领、数字、落版），每段 `zoompan` 推拉、`xfade` 转场，字幕用 ASS
  （微软雅黑，中英双行），配乐现场合成并叠上游戏自己的挥击 / 命中 / 首领低吼 / 通关音效。
- 说明镜头用真实 UI 截图（裁掉窗口标题栏），战斗镜头用高分辨率切片重拼；生成脚本可重复执行，
  `npm run intro` 即可重做。
- 顺带修：首领关卡按钮在浅色主题下文字对比度不足，锁定态透明度 0.55 → 0.68。
- `e2e-modules` 新增 2 条（首次进入出现介绍片、跳过后记住并进入选角），109/109。

### 代码对决加首领、打击感与 90 道题库

- **五个首领各一张立绘**（3 姿态联图）：苔原巨像 / 冰川守望者 / 丰收收割者 / 余烬龙 /
  虚空之主，配色分别取自草绿、冰蓝、琥珀、熔岩红、幽紫。首领关（每岛第 4 关）换成自己的
  贴图与 5 颗心，血量框、关卡按钮也带上该岛的色；登场有一段名牌与低吼。
- **打击感**：挥击有前冲与风声，230ms 后命中——受击方换受击姿态、闪红、战场震屏（首领更重）、
  跳伤害数字、血条刷新。音效 8 个 cue 由 `tools/gen-sfx.js` 现场合成（噪声 + 振荡器 + 包络），
  共 384 KB，无外部音频版权；开关仍跟设置里的「音效」。
- **每题结束才推进，答错先讲再走**：答错或超时后停在当前题，显示正确写法与解释，按「继续」
  进入下一题；普通关 4 题、首领 6 题，每题仍限时 5 分钟。
- **题库 20 → 90 题**（Python 78 / Java 8 / SQL 4），普通关 4 题、首领 6 题；首领题更跨一步
  （`defaultdict`、`zip`、`yield`、`classmethod`、`setter`、`HAVING`、`pytest.approx` 等）。
- **题库自证**：`tools/check-quiz.js` 把答案填进空位后真的执行，逐字比对 `expect`；
  74 条 Python 通过，其余（pytest / 数据库 / JDK）只做结构检查。`npm test` 已包含这一步。
- 修掉两处会教错的细节：`normalise` 曾把 `//` 当注释剥掉，导致整除题的正确答案被判错；
  `sorted` 那条解释原先写反了。

### 新玩法：代码对决（补全代码 + 回合制对打）

- 大厅第一张卡换成 **Code Clash / 代码对决**，模块 `battle`：选男 / 女主角 → 五座岛的地图 →
  一关一道补全题 → 结算。词语花园的模块与路由保留，只是不再占首卡。
- 题库 `content/code-quiz.js`：20 题（5 世界 × 4 关），Python 为主、含 4 道 Java；每题一段带 `___`
  的代码、一句提示、答后讲解。判分统一走 `CodeQuiz.check()`：折叠空白、去尾分号与注释、
  接受多种等价写法。
- 对战：每道题 **5 分钟**倒计时、随时提交；答对我方攻击、敌方掉 1 颗心；答错或超时敌方攻击、
  我方掉 1 颗；心是**一颗 1 点**（我的世界式），不是血条。
- 素材：男女主角与五个敌人各一张**三姿态联图**（待机/攻击/受击），切图工具按最大连通块裁，
  避免邻位姿态越界的碎片混进来；另有心的图标、顶部菜单栏、封面。统一放
  `素材/游戏1素材/battle-raw/`，处理后的副本在 `assets/games/code-clash/`。
- 工具：`tools/gen-battle-art.js`（10 张，3 并发，凭据只读环境变量）、`tools/slice-sheet.js`。
- 测试：模块数 27 → 28、隐藏模块 16 → 17、游戏库 8 → 9 张卡、排行榜筛选 9 → 10 个 chip；
  `modules` 新增 5 条断言（选角 → 选岛 → 开题 → 双方初始心数 → 答对扣敌方一颗），100/100。

### 选关改成「在地图里点地方」：干净底图 + 每关一块地形贴片

- 上一版把徽章排在右侧列里，仍然不是「点地图」。这一版换掉整张底图：`scene/map.jpg` 是一条小路
  串起五个**空着的圆形空地**、没有任何编号或标记的干净画；每关再生成一块地形贴片
  （`scene/trim/patch-1..5.png`，透明底），按百分比坐在对应空地上，**贴片本身就是按钮**。
- 交互：悬停抬起 7px + 放大 1.04 + 阴影加深；按下回落到 -1px 并缩到 0.965；未解锁去饱和并挂锁标；
  当前关脚下有一圈呼吸光晕。点贴片从右下角滑出关卡坞（4 个关卡 + 关闭），点关卡才开局。
- 舞台高度从 552 提到 600，画布 797×531，贴片宽度按空地大小逐个调（30% → 24%）。
- 新工具：`tools/gen-scene.js`（`bg` / `patch` / `isle` 三类，3 并发，支持 `--only`）、
  `tools/trim-sprite.js`（按 alpha 求内容框再裁切缩放，生成图四周的透明边不再靠猜）。
- 清理：上一版的五枚圆形徽章、`tools/gen-level-art.js`、两张带徽章的地图（`map-zh` / `map-en`）
  一并删除；`prepare-game-art.js` 只保留封面与五张岛背景。
- `e2e-game` 40/40：断言改为「5 块贴片 / 4 块锁 / 贴片就是 patch-1.png 且解码成功 /
  底图是 scene/map.jpg / 关卡坞 4 个按钮」。

### 关卡按钮做成实物：五枚生成徽章 + 悬停/按下动效

- 原来选关页的热点是「贴在画上的透明圆圈」，看着像在图片上画了个圈。现在每座岛有一枚
  单独生成的徽章（`levels/world-1..5.png`，圆形金框 + 悬浮岛、透明底），是真正的按钮：
  悬停上浮 2px + 金框发光 + 图标放大 1.07，按下回弹缩到 0.985，未解锁灰度化并在右下角挂锁标。
- 生成走用户提供的图片渠道（`/v1/images/generations`，模型 `gpt-image-2.6-sunburst`），
  脚本 `tools/gen-level-art.js`：五段主体描述 + 同一段风格描述，凭据只从环境变量读，
  不落仓库；`--force` / `--only 2,3` 便于单张重跑。
- 选关页重排为三带：左插画（保持 4:3）+ 右岛列（真实按钮）+ 下关卡条；地图不再承担点击，
  4:3 的限制也从「热点对齐」变成「插画不变形」。
- 关卡条收窄成固定 92px 四格，避免整行拉成空白长条。`e2e-game` 40/40（新增「按钮带自己的徽章
  且图片真的解码」一条）。

### 词语花园换美术：五座岛、画出来的选关地图、新封面

- 素材进 `assets/games/word-garden/`（8 张，3.9 MB）：`map-zh` / `map-en` 两张选关地图、
  `world-1..5` 五张岛屿背景、`cover.jpg` 封面。`tools/prepare-game-art.js` 负责去水印
  （`delogo` 框按原图量过，小一格角上会留半个字）与缩放，可重复执行。
- 封面用图片渠道生成，以选关地图为风格参考，提示词要求「无文字、无水印、左上留白」，
  生成后同一脚本再去一次水印。
- 选关画面重做：画布保持 4:3，五个透明热点按百分比压在画好的徽章上，右侧列出该岛的四关
  （星级、锁态）；语言切换换整张地图（徽章文字是画进去的）。地图背景不再重复同一张画，
  改成当前所在岛的插画。
- 战役由 3 个世界 × 6 关改为 **5 座岛 × 4 关**（3 关 + 首领），难度参数沿用旧表重排，
  解锁门槛改为「上一座岛 8 星」。进关背景取所在岛，三关用不同 `background-position` 取景。
- 玩法本轮不动：只接线素材与关卡索引，岛上机制留待下一步。`e2e-game` 39/39（地图断言改写、
  长关卡 id 随之改为 `w5-3`、金标区间放宽到 1050–1160 并写明原因）。

### 个性化并入设置；侧边栏换成宠物页

- **个性化**（原 `studio` 独立页）现在作为**设置页的一张卡片**，组件只有一份 `window.StudioView`：
  设置嵌它，旧路由仍注册但改为 `surface: 'hidden'`（深链接不 404）。设置卡片里标签条收成内容宽、
  内层卡片压平，避免「卡片套卡片」。
- **宠物（新导航项，接替 studio 的位置）**：任务板固定两个短任务 + 一个长任务，每 10 分钟刷新；
  短任务约 4–5 分钟给猫粮，长任务约 10 分钟给罐头；喂食猫粮 +2、罐头 +6（上限 100）；
  超过 12 小时不喂，每 12 小时 −3，进页面结算一次。进度只读真实计数器（今日复习数 / 专注分钟 /
  听写局数），点任务本身不会动。
- **素材**：`素材/宠物` 的 8 段 HEVC 绿幕视频经 `tools/fix-pet.js` 处理——`delogo` 去右下角
  「AI 生成」水印 → `chromakey #229039` + `despill` 抠绿 → VP9 `yuva420p` 保透明，另出带 alpha
  的 PNG 海报；产物在 `assets/pet/`（约 6.5 MB）。
- 动画按状态切换：待机三种轮播、进食、感谢、睡觉（23–7 点）、饥饿（好感低或一天没吃）。
- **宠物任务带出口 + 背包**：每张任务卡右侧有「去复习 / 去听写 / 去专注」，直接跳到对应模块
  （复习任务带 `mode: 'review'`）；新增四格背包，显示食物数量与「好感 +N」，空位用虚线占位，
  领取后即时进包。
- 验证：`modules` 93/93（新增 13 条宠物断言）、`studio` 32/32（新增「设置里是同一份面板」）、
  `programs` 74/74、`unit` 137/137、`contract` 112/112、完整 `test:e2e` 10/10。

### 游戏大厅：五栏各有实职，成绩写进 MySQL

- **侧栏重做**：`home / hub / lobby / stats / settings` 五个"离开大厅的快捷方式"改成大厅自己的
  五个分区——大厅、游戏库、排行榜、战绩、设置；底部单独一枚「退出」回学习中心。切换只重绘
  主列，吉祥物与顶栏不重挂。
- **游戏库（8 款）**：5 款可玩（词语花园、听写闯关、情景对话、对比辨析、微学习冲刺）、
  1 款内测、3 款占位（拼词对决、记忆翻牌、词汇接龙）。占位不是死图：清单条目 + 三行计划 +
  封面 + 「看计划」面板，`status: 'planned'` 是普通状态。
- **真实数据**：新增 `003_games.sql`（`bai_games` 内容表 + `bai_game_scores` 追加式记分表）、
  `main/db/games.js`（catalog / record / ranking / recent）、`games:*` 四个 IPC 通道。
  词语花园结算与听写通关通过 `window.LumaGames.record()` 同时写本地镜像（最近 40 局）与数据库；
  连不上时只留本地，来源标签写「本地」。排行榜是 `GROUP BY player` 的最好成绩，战绩是最近 30 行。
- **设置栏**：玩家名字（上榜用）、声音、动效（走 `Prefs.setAp('motion')`）、数据库状态与
  「打开完整设置」。
- **素材**：三张占位封面 `assets/games/*.png` 由 `tools/generate-game-covers.js` 同渠道生成。
- **加游戏的方式**：`renderer/js/content/games.js` 加一条 → 补两条 i18n → （占位）放封面 →
  重启；`bai_games` 下次读取自动 upsert，查询与界面都不用改。
- 验证：`modules` 80/80（新增 11 条大厅断言，含封面加载与真实记录入列表）、完整 `test:e2e`
  10/10；数据库链路实测「catalog 8 条 → 写一行 → 排行第 1 → 战绩首条 → 清理」。

### 学习中心：听写卡片也换成照片图标

- 「听写与跟读」的 Hub 卡片图标从线性麦克风改为实景照片（耳机搭在笔记本上），与微学习、
  情景练习、视频演示课四张照片图标一致；入口图 512×512，只在 40 px 的卡片里显示。
- 由于图片服务当下返回 `503 No available compatible accounts`，这张入口图暂时由
  `headphones.png` 中心裁方得到；服务恢复后跑 `node tools/generate-dictation-images.js --only=entry`
  即可换成专门拍的「麦克风 + 耳机」方形图。
- 验证：`modules` 70/70（新增一条：Hub 上四张照片图标都能加载），完整 `test:e2e` 10/10。

### 布局：进入能力模块时侧边栏自动收起；听写加上实景照片

- **侧边栏**：从学习中心点进任意能力模块，左侧栏自动收起并把宽度让给内容（视图上限从
  1010 px 放宽到 1320 px）；回到 Hub / 首页等导航页自动展开。侧栏右缘新增一枚小箭头按钮，
  两种状态下都能点，用来手动收起/放出；箭头带 `aria-expanded` 与语言相关标签。
  收起是动画而不是跳变（`width` + `opacity` 过渡），`prefers-reduced-motion` 下直给。
- **听写**：新增三张 1536×1024 实景照片——设置页（耳机与笔记本）、练习页（音箱与暖灯）、
  结束页（空白笔记本）。照片放在卡片顶部、压一层深色薄纱，波形与提示文字压在上面；
  底部 22 px 渐隐让照片融进卡片。练习页卡片随之放宽到 820 px（侧栏收起后空间够用）。
- 素材脚本 `tools/generate-dictation-images.js`（foropencode + `gpt-image-2.6-sunburst`，
  支持 `--only=`），运行时只读本地图片。
- 验证：`modules` 69/69（新增 3 条侧栏断言）、`modes` 66/66（新增 3 条照片带断言）、
  完整 `test:e2e` 10/10；guard 与 ESLint / Prettier 通过。

### 视频演示课：进页面自动检测 ffmpeg，缺了就应用内下载

- 打开页面即探测一次：找到时显示**绿色 `ffmpeg 9.0.2`**（带来源与版本），没找到时同一颗 chip
  变成按钮「缺少 ffmpeg · 点此安装」，点开就是安装弹窗。
- 安装器：说明体积与安装位置 → **开始下载并安装** → 进度条 + 百分比 + 已下载/总大小 →
  解压阶段 → 完成态（可「打开文件位置」）。任何阶段都能**取消**，取消不会留下半个文件或 zip；
  失败给出原因并可重试。
- 下载在**主进程**里跑，关掉弹窗或离开页面都会继续；回来时进度条接着走。同一时间只允许一个
  下载任务。
- 装到 `userData/ffmpeg`，解析顺序变为 `BAI_FFMPEG` → 打包 `resources/ffmpeg` →
  **`userData/ffmpeg`** → 仓库 `tools/ffmpeg` → `PATH`。只有命中会缓存：装完立刻就能用，
  不需要重启。
- 验证：`unit` 137/137（新增 9 条：查找 bin 目录、字节格式化、下载进度、HTTP 失败、取消清理、
  真实 zip 解压与拷贝、临时目录回收）、`modes` 63/63（新增绿色检测断言），完整 `test:e2e`
  10/10 套件通过。另用本地镜像跑通了「下载 114 MB → 解压 → 检测到版本 → 用它渲染一段视频」
  的完整链路。

### 视频演示课：真的生成 MP4（ffmpeg · 背景图 · 进度条 · 历史记录）

- **重做布局**：播放器占主栏（16:9，宽度占比 ~70%），右侧是生成面板，历史记录紧贴播放器下方，
  章节大纲与时间轴笔记留在下半区。四张实景背景既做视频底图，也做页面顶部的照片带。
- **两种片源**：单词卡组（4 / 6 / 10 个词，弱卡优先）与**课程章节**（优先读 MySQL 的
  `bai_courses` / `bai_course_chapters`，数据库不可用时退回内置四门课）。
- **ffmpeg 渲染**：每场景一个进程（Ken Burns 推近 + 深绿遮罩 + 文字 + 首尾淡入淡出），
  `-c copy` 拼接，`-ss 0.8` 截一帧当封面；1280×720 / 25 fps / H.264 CRF 21 / AAC 128k。
- **系统语音旁白**：一次脚本进程批量合成（中英自动挑音色）；没有语音时静音出片，不阻断渲染。
- **进度与并发**：`video:progress` 事件推送 5 个阶段（准备 / 旁白 / 场景 / 拼接 / 封面），
  按钮在渲染期间换成「取消」，模块内部再用 `st.busy` 兜一次双击；第二个请求由主进程回 `BUSY`。
- **播放与下载**：新增 `bai-media://` 私有协议（`file://` 会被 Chromium 以
  `Media load rejected by URL safety check` 拒绝），支持 Range 206 以便拖动进度；
  下载走系统保存对话框，默认落到「视频」目录；历史记录显示封面、时长、场景数、分辨率、体积与时间。
- **存储**：`userData/videos/<id>.mp4|jpg` + `index.json`（最多 60 条），原子写入；
  删条目会连文件一起删，文件被手动删掉时条目标记为 `exists:false` 而不是消失。
- **边界与文案**：1–40 场景、单场景 2.5–16 秒、总长 ≤ 10 分钟；失败码
  （`NO_FFMPEG` / `BUSY` / `TOO_LONG` / `FFMPEG_FAILED`…）逐条翻成人话。
- **ffmpeg 获取**：`npm run fetch:ffmpeg` 把静态构建放到 `tools/ffmpeg/`（gitignored，约 100 MB）；
  也可用 `BAI_FFMPEG` 或 PATH 上的安装。打包时 `extraResources` 带进 `resources/ffmpeg`。
- 素材：`assets/lessons/` 四张 1536×1024 背景 + 一张 512² 入口图（学习中心卡片的照片图标，
  与微学习 / 情景练习一致），脚本 `tools/generate-lesson-images.js`（`--only=` 可只重跑一张）。
- 验证：`unit` 128/128（新增 15 条场景规则）、`modes` 62/62（含两段真实渲染）、
  完整 `test:e2e` 10/10 套件通过；视觉门禁与 ESLint / Prettier 通过。

### 修复：v2 → v3 迁移不再给新卡组盖“当前时间”

- 上一轮的考试卡组迁移用 `createdAt: Date.now()` 造 CET-4 / CET-6 卡组，
  导致**同一份存档迁移两次得到不同字节**（`dueAt` 也跟着变），`storage` 套件的
  「同一存档迁移两次结果一致」断言因此间歇性失败——而且每次加载 v2 存档都会重新盖时间。
- 迁移现在把新卡组的时间锚定在存档自身（`profile.joinedAt`，缺失则 0），
  迁移步骤因此可复现；工厂种子仍用当前时间。
- 新增单测「a save migrates to the same bytes whatever the clock says」：在同一次运行里
  推进注入的时钟再迁移一次，字节必须一致（已确认该用例能抓住旧实现）。unit 113/113。

### 微学习：已学过的词可以随时回看

- 设置页右上角的「已学 N 个词」变成入口，点开是**已学词汇页**：按最近学习时间倒序，
  每行给出单词、音标、释义、所属卡组与学习日期。
- 支持**搜索**（单词、音标、释义都能命中，输入即筛，不丢焦点）与**按卡组筛选**（每个卡组带自有的词数）。
- 一轮都没学完时显示空状态说明，不摆一排筛不出东西的控件。
- 已学列表是只读的：它反映 `Programs.micro.seen`，不提供清除入口，避免误操作把词池重置。
  存档里若卡片已被删除，这些词不列出，并在页脚注明数量。
- 验证：`modules` 66/66（新增 8 条：入口计数、空状态、词表内容、卡组筛选、搜索收窄、返回设置、
  深色主题、中文文案）、`unit` 113/113，完整 `test:e2e` 10/10 套件通过。

### 升级 Micro Learning：按时间抽词，记 → 选 → 拼，学完给出词表

- 时长直接决定词量：**3 分钟 5 个词、5 分钟 8 个、10 分钟 15 个**。开始前可选卡片组，
  设置页的默认时长仍然生效。
- 一轮固定三段：**记忆**（单词 + 音标 + 释义逐词过一遍）→ **选词**（给中文释义，四选一）
  → **拼写**（给释义，输入完整单词，长词允许一个字母误差）。每段都有明确反馈与显式「下一个词」，
  选词阶段也支持 1–4 数字键。
- 结束页列出**本轮学到的每个词**、音标、释义，以及选词 / 拼写两步的对错和正确率。
- 抽中的词在完成后写入 `Programs.micro.seen`，**下一轮不会再抽到**；所选卡组的新词不足时，
  从最久没出现的词开始循环，并在结束页说明其中有几个是复习。
- 三个时长各配一张 1536×1024 的真实摄影背景（`assets/micro/focus-3/5/10.png`）：
  设置页随选择预览，练习页按所选时长切换；Hub 与游戏大厅的微学习入口改用照片图标
  `assets/micro/entry.png`。
- 素材通过 `https://foropencode.com/v1` 与 **`gpt-image-2.6-sunburst`** 实际生成；
  脚本 `tools/generate-micro-images.js` 只从 `FOROPENCODE_API_KEY` 读取凭据，应用离线读取素材。
- 中途退出不写入已学记录，避免误触消耗词池；卡片 SRS 在完成一轮时按拼写结果统一记一次。
- 验证：`modules` 58/58、`unit` 112/112，桌面测试 console error 为 0；
  视觉规则与 ESLint / Prettier 通过；真实应用截图检查了设置页、三阶段与结果页。

### 升级卡片库：四级核心词 2000、六级核心词 3000

- 内置卡组新增 **CET-4 核心词 2000 张**、**CET-6 核心词 3000 张**，每张卡含单词、
  IPA 音标与中文释义；六级卡组不重复四级卡组的 2000 词，原有三个示例卡组保留。
- 词表来自 ECDICT（MIT 许可），按 Collins 星级、Oxford 标记与 COCA 词频选核心词，
  并跳过最高频的约 1200 个基础词；生成逻辑在 `tools/build-wordbooks.py`，
  运行时数据为 `renderer/js/data/wordbooks.js`（约 337 KB），应用离线读取。
  66 MB 原始 CSV 只在生成时使用，不进入仓库。
- 存档格式升到 **v3**，新增 v2 → v3 迁移：旧存档补上两个卡组，同 id / 同 `builtinKey`
  的卡组原样保留，不重复、不覆盖用户卡片；无词表文件时仍可退回三个示例卡组启动。
- 卡组管理弹窗支持**搜索与分页**（每次 60 行），避免一次渲染 3000 行卡死；
  闪卡正面显示 IPA 音标。
- 验证：`unit` 112/112、`modules` 35/35、`programs` 74/74，`modules` / `programs` 桌面测试
  console error 为 0，完整 `test:e2e` 10/10 套件通过；
  真实应用截图检查了五个卡组、2000 张卡的分页搜索与音标闪卡。

### 更新 Scenario practice：真实图片入口、四轮完整对话与结果复盘

- Hub（学习中心）与游戏大厅的情境入口卡换用真实图片素材作图标。
- 四个内置场景 `cafe`（咖啡店）/ `airport`（机场）/ `interview`（面试）/ `clinic`（诊所）
  各提供 4 轮固定、连贯自然的英文对话，在用户完整回答中内联挖空一个单词。
- NPC 气泡在左、用户气泡在右，练习过程中保留对话历史；提交后显示反馈，由显式「下一轮」推进，
  答错与跳过均展示正确整句，最后进入结果复盘，显示正确率、逐轮正确整句与作答 / 跳过记录。
- 支持首字母提示与严格拼写设置；非严格模式对长度超过 4 的目标词允许一个字符的拼写误差，短词仍须准确拼写。
  支持中英界面与浅色 / 深色主题，英文对话在中文界面附译文。
- **场景词汇内置以保证语义**，不从个人卡组随机抽词；只有个人卡组已有同词卡时才更新该卡 SRS 与卡片复习数。
  无同词卡仍可练习并保存场景记录，不创建卡片、不增加卡片复习数。
- 四张素材 `assets/scenarios/{cafe,airport,interview,clinic}.png` 已通过 `https://foropencode.com/v1`
  使用 `gpt-image-2.6-sunburst` 实际生成，尺寸均为 1536×1024；应用运行时离线读取本地素材，不调用模型。
- 生成脚本 `tools/generate-scenario-images.js` 仅从 `FOROPENCODE_API_KEY` 环境变量读取凭据，
  可选 `FOROPENCODE_BASE_URL` 覆盖默认 API 地址；重新运行会再次调用计费并覆盖图片，不作为启动或测试步骤。
- README 同步更新玩法、素材与目录说明；切换界面语言时保留正在进行的对话、答题状态和未提交内容。
- 回归验证：`programs` 74/74、`modules` 32/32、`unit` 110/110；桌面测试 0 console error，
  视觉规则、改动脚本 ESLint 与格式检查通过；覆盖四场景完整对话、双主题、输入与评分边界、卸载和记录。

### 新增「课程」模块：四门内置基础课，接管原「小游戏」的侧边栏位置

- 新模块 `courses`（learn / order 15，图标 `graduation`）：书库网格 + 章节阅读器，
  读完一章会记住位置，回到书库顶部给一条「继续：操作系统 · 调度」
- 四门课 **数据结构 / 计算机组成原理 / 操作系统 / 计算机网络**，共 22 章、286 个内容块、
  66 段可运行代码；内容按 `catalog.js` 的先例做成纯数据，一门课一个文件放
  `renderer/js/content/courses/`，规范见新增的 `docs/courses-content-schema.md`
- 阅读排版单独一套：正文 17.5px / 1.85 行高（紧凑模式 17px）、行宽 ~68ch、
  三级行内强调（`**术语**` 加粗、`==结论==` 强调色 + 2px 下划线、`` `代码` `` 浅底等宽）
- 自带四语言 tokenizer（JS / Python / C / SQL），没有引入任何高亮依赖；代码块顶栏标语言并支持复制，
  复制走 `navigator.clipboard` + `execCommand` 兜底（窗口没聚焦时前者会被拒）
- 浅色 / 深色是两套配色：课程强调色在浅色下为深墨水（indigo `#45578f`），深色下换同色系高亮
  （`#a8baf3`），代码块、下划线、表格表头、目录选中态全部跟 `[data-theme]` 走
- **「小游戏」不再占侧边栏**：`play`（词语花园）改为 `surface: 'hidden'` + `homeCard: false`，
  只从游戏大厅第一张卡进入；路由 id 不变，`e2e-game` 与 Hub 的 `game` 入口照旧
- MySQL：新增迁移 `002_courses.sql`（`bai_courses` / `bai_course_chapters`，内容表不带 `device_id`）
  与 `npm run seed:courses`（幂等，读渲染层同一批文件，删掉的章节会从库里清掉）。
  阅读路径仍只读打包内容——服务器挂了照样能看，库里那份是镜像
- 测试：模块总数 25 → 26、hidden 14 → 15（nav 仍是 10，`studio` 仍排最后），
  `e2e-*` 全绿；`i18n-parity` 覆盖新增的 `nav.courses` / `module.courses*` / `courses.*`

### 图标换成「一本书 + 一支笔 + 一朵玫瑰」，并拆成日间 / 夜间两套

- 新图标：圆角玻璃砖，**"BAi"** 压在摊开的书页上，右下角一朵粉玫瑰；日间为暖白→浅蓝，
  夜间为深藏青砖 + 白字 —— **两幅画**，不是一张加滤镜
- `tools/build-brand.js` 重写图标段：改用**几何遮罩**（砖自己的圆角矩形 + 抗锯齿）抠图，
  不再 `keyWhite` —— 日间砖本身就接近纸白，抠白底会把砖一起吃掉；边缘颜色取内侧 2px，
  避免白底混进来变成浅色描边
- 两张源图的「AI 生成」角标都落在**砖外的白纸**上，随遮罩一起去掉，无需修补画面
- 新增 `assets/img/_brand/icon-{day,night}-source.png`；删除旧母版 `icon-source.png` / `icon-master.png`
- 产物翻倍：`icon-*` 与 `icon-night-*` 各 16–1024 九档、`icon-night.ico`、
  `brand-mark-night.png`；`icon.ico` 仍是日间（桌面快捷方式/安装包只认一份）
- 界面：侧边栏与欢迎卡片的 `<img>` 带 `data-mark-day` / `data-mark-night`，
  `App.applyBrandIcon()` 在 `prefs:applied` 时换 `src`；新增 IPC `win:icon`，
  让任务栏 / Alt-Tab 的窗口图标跟着主题走
- 文档：`docs/BRAND.md` 重写（色板、日/夜用法、遮罩管线、提示词），README 与契约同步

### 背景改为图片，纯色变成开关

- 新增内置背景图 `assets/img/wallpaper-glass.jpg`（1600×899，去水印）；主界面、欢迎页、锁屏统一使用
- 个性化 →「背景」改为 **纯色背景** 开关：关（默认）用图、色板置灰不可点；开才用预设/自定义色值
- `--bg` 在图片模式下取图里采样出的 `#e9f1fa`（深色 `#0c1421`），卡片表面色随之推导；纯色模式仍取色板值
- 图片模式按主题加遮罩（浅色 30% / 深色 84%）并模糊 9px，避免原图自带的玻璃面板边缘在空白处显形
- 新增选中态高亮框 `assets/img/frame-select.png`：应用在分段控件（主题/圆角/密度/动效）与色板上，
  九宫格切割保证任意宽度下圆角不变形；`.chip` 不用，密集网格里色块填充比淡玻璃框更快识别
- 设置页「背景」行改为显示当前背景缩略图（默认即内置图），「恢复默认」回到内置图
- 测试：`e2e-studio` 27 → 31 条（新增默认背景、开关门禁、解锁后仍可换色），`e2e-features` 的
  「恢复默认」断言改为回落到内置图

---

## [2.1.0] - 2026-11-10

### 改名：Luma Study → BAIStudy

项目名与同名项目冲突，对外品牌整体换成 **BAIStudy**；内部数据格式与模块契约保持不动。

- 界面与文档全量改名：窗口标题、侧边栏、引导页、i18n 双语词条、README、品牌规范、构建产物
- `package.json`：`name` → `baistudy`、`productName` → `BAIStudy`、`author` → `BaiChuzhi`
- `electron-builder.yml`：`appId` → `com.baistudy.app`；安装包 → `baistudy-2.1.0-Setup.exe`
- 启动脚本改名：`Start BAIStudy.bat` / `Start BAIStudy (debug).bat`（脚本仍用 `%~dp0` 自定位）
- 快捷方式脚本改为生成 `BAIStudy.lnk`
- **存档迁移**：`userData` 从 `%APPDATA%\Luma Study` 变为 `%APPDATA%\BAIStudy`，
  首次启动自动搬迁 `luma-data.json` 与轮转备份，新目录已有存档则跳过
- 有意保留：`window.Luma` / `window.luma` 命名空间、`luma-data.json` 文件名、`luma.study.v1` 键
  （数据格式与模块契约，改名只会制造迁移风险）

### 新 Logo

- 图标改为「藏青圆角砖 + 金色幼苗」，字标为几何无衬线 **BAIStudy**
- `tools/build-brand.js` 改为面向无水印源图：去掉 `fillPlane` 回填、去掉"竖版剥离 STUDY 行"的步骤
- 重新导出 9 档 PNG、`.ico`（16–256）、横版 / 竖版组合
- 吉祥物素材 `mascot-luma*.png` → `mascot-sprout*.png`

### 可选 MySQL 镜像

- 新增 `main/db/`：连接池、DPAPI 加密配置、按序迁移、整份存档事务同步
- 设置页新增「数据」卡片：测试连接 / 保存并建表 / 自动同步 / 立即同步 / 从数据库恢复
- 库 `bai_study`，表前缀 `bai_`；密码错 / 服务未起 / 库不存在分别报错
- `npm run test:db` 端到端连通测试（另建 `bai_test`，不碰正式库）

---

## [2.0.0] - 2026-11-07

这一版的重点不是"加功能"，而是**给已有的 27 项能力补上工程地基**：
从"能跑"变成"可复现、可回滚、可分发、可审计"。

### 工程基建

**版本控制与可复现安装**

- 建立 git 仓库（`main` 分支），项目首次进入版本控制
- 生成 `package-lock.json`（lockfileVersion 3，392 个包），`npm ci` 可精确复现依赖树
- `electron` 从 `^33.0.0` 改为**精确锁定 `33.4.11`**——caret 范围 + 无 lock
  意味着每次安装可能拿到不同版本
- lockfile 的 `resolved` 指向官方 `registry.npmjs.org`；
  国内开发者本地 `npm ci` 仍走 npmmirror（npm 的 `replace-registry-host=npmjs` 自动替换）
- 新增 `.gitattributes`：仓库统一 LF，`*.bat` / `*.cmd` 强制 CRLF
  （`cmd.exe` 解析 LF 结尾的 batch 标签会出错，`Start BAIStudy.bat` 依赖这个）
- 完善 `.gitignore`：补齐 `release/`、`test/shots/`、密钥文件、编辑器配置

**打包与分发**

- 引入 `electron-builder` 26.18.0（**仅 devDependency**，不进运行时）
- 产出 Windows NSIS 安装包与免安装目录
- `files` 采用**白名单**（`main.js` / `preload.js` / `renderer/` / `assets/`），
  `test/` `design/` `tools/` `docs/` `production/` 一律不进安装包
- 排除约 14 MB 素材构建中间产物（`_raw/` `_brand/` 与生成原图），
  它们是 `tools/prepare-assets.js` / `tools/build-brand.js` 的输入，不是运行时资源
- 卸载时**不删除**用户学习数据（`deleteAppDataOnUninstall: false`）
- 安装时自动创建桌面与开始菜单快捷方式，指向打包后的 exe

**代码规范门禁**

- 引入 ESLint 9（flat config）+ Prettier 3 + EditorConfig
- 存量代码**只告警不阻塞**（全部规则设为 `warn`，`npm run lint` 退出码恒为 0）；
  新代码受严格门禁：提交前 husky + lint-staged 对暂存文件跑
  `eslint --max-warnings=0`，CI 对相对 `main` 改动的文件跑同一条
- **不对 15676 行存量代码做全量 prettier 重排**——那会产生一个无法 review 的
  上万行 diff。prettier 只对新增文件自动执行
- 清理死代码 `renderer/js/modules/study/index.js` 的 `gameKeysUnused` 空函数

**治理文档**

| 文件 | 内容 |
| --- | --- |
| `LICENSE` | MIT，与 `package.json` 的 `license` 字段对齐 |
| `CONTRIBUTING.md` | 环境要求、跑测试、模块契约、提交规范、**已知坑清单** |
| `SECURITY.md` | 漏洞报告渠道、威胁模型、诚实的安全缺口清单 |
| `docs/DEPLOYMENT.md` | 打包、发布、SmartScreen 影响、回滚 |
| `docs/CI-DRAFT.md` | CI 流水线设计 + 两个必踩的坑（含实测复现） |
| `docs/decisions/ADR-002-native-js-no-build-step.md` | 为什么不用 webpack / vite |
| `docs/decisions/ADR-003-json-file-storage.md` | 为什么不用 SQLite |

**已知坑被固化进仓库**

原先只存在于个人笔记（`.workbuddy/memory/`）里的 14 条踩坑记录，
现在整理进 `CONTRIBUTING.md` 第 6 节——包括 `ELECTRON_RUN_AS_NODE` 置空仍然失效、
Electron 主进程不往 stdout 输出、Git Bash 路径传给 `electron.exe` 不会转换等。

### 修复

- **桌面快捷方式不再指向 `.bat`**：改为优先指向打包后的 exe，其次是
  `node_modules/electron/dist/electron.exe`，最后才回退到 bat。
  快捷方式目标改指 exe 之后，启动时不再有黑色控制台窗口一闪而过
- 修复 `hub/index.js` 中裸 `t(...)` 导致的 `ReferenceError`
  （该文件的其它位置一律使用 `window.t(...)`）

### 安全

| 项 | 变化 |
| --- | --- |
| `npm audit` | 从 **11 条（9 moderate + 2 high）** 降到 **2 high** |
| moderate 清零 | 8 条全部来自 `minimatch` 的 globparts 放大 DoS（GHSA-g3hv-75wg-m249）。修复方式：eslint 10 → 9.39.5（eslint 10 依赖的 `minimatch ^10.2.4` 整条线无修复版，且 minimatch 11 是 ESM-only），并在 `package.json` 加 `overrides` 固定 `minimatch: 11.0.5`（它同时提供 CJS 构建） |
| 剩余 2 条 high | `electron` 33.4.11 已 EOL（修复需跨 12 个大版本），`extract-zip` 2.0.1 上游**未发布**修复版。两者均已在 `SECURITY.md` 与 `docs/decisions/OPEN-DECISIONS.md` 登记 |
| 供应链 | `package.json` 增加 `private: true`，杜绝误发 npm |

### 已知边界（本版明确不做）

| 项 | 原因 |
| --- | --- |
| 代码签名 | 证书需采购。未签名安装包会触发 SmartScreen「Windows 已保护你的电脑」，需点「更多信息 → 仍要运行」 |
| 自动更新 | 不接入 `electron-updater`——它需要发布渠道（GitHub Releases 或更新服务器），本轮没有 |
| Electron 大版本升级（33 → 45） | 需逐个大版本跨越，每步跑全量 e2e。前置条件是 CI 绿灯 + 单测覆盖 |
| 依赖自动更新（Dependabot / Renovate） | 建议等 CI 绿灯后再开，否则 bot 会直接撞红 |
| 覆盖率门禁 | 依赖单测套件先建起来 |

---

## 产品能力（v2.0.0 交付范围内的功能面）

本节记录 v2.0.0 交付时**代码里实际存在**的能力面，供对照：

- **27 项学习能力**：16 可用 · 3 内测 · 8 规划中
- **24 个功能模块**：10 个主界面（侧边栏）+ 14 个隐藏项目（从 Hub 进入）
- **分层**：`core`（内核 / i18n / UI）← `domain`（store / srs / quiz / programs / prefs / curriculum）← `modules` ← `shell`
- **全量中英双语**，默认英文
- **数据只存本地**：无账号、无联网依赖，单文件 JSON + 原子写入 + 三代替代副本
- **专注锁机**：主进程权威计时（渲染层无法作弊），kiosk + alwaysOnTop，
  可选暂停其它应用的媒体播放（WinRT），放弃需长按 3 秒
- **词语花园 2.0**：18 关 × 3 模式（关卡 / 无限 / 每日），4 种道具 + Fever + Boss 三阶段
- **个性化**：外观（背景色 / 强调色 / 圆角 / 密度 / 动效 / 主题）+ 9 种学习方式的默认值
- **导入 / 导出**：讲义解析（md / txt / markdown / csv / tsv / json）、
  卡片与课程导出（CSV / JSON / Markdown）
- **e2e 断言**：188 条真行为断言（含分数黄金带 `[1070, 1100]`），
  模块级错误边界、原子写入、严格的 `file:save-*` 参数校验

> 详细能力清单见 [`README.md`](./README.md) 与
> [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)。
