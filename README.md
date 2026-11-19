# BAIStudy

> 一株会发光的幼苗。简单学习，快乐学习。

一款 ins 风极简、贴合 Windows 11 视觉规范的桌面学习应用。**27 项学习能力**共享一个模块化内核：
今天能用的直接跑，没做的以「规划中 + 路线图」的形式显式占位，并标明属于哪个阶段、下一步做什么。

- 界面全量中英双语，**默认英文**，设置页切换并长期保留
- 数据默认只存在本地：无账号、无强制联网；可选接入自己的 MySQL 做镜像备份（设置 → 数据）
- **16 项可用 · 3 项内测 · 8 项规划**；25 个功能模块
- 本轮回归：`e2e-modules` **32/32**、`e2e-programs` **74/74**、领域层单测 **110/110**；视觉规则、改动文件 ESLint / Prettier 检查通过，桌面测试 0 console error

安装位置：`D:\BAIStudy`

![品牌](assets/brand/png/lockup.png)

---

## 一键启动

| 入口 | 说明 |
| --- | --- |
| **桌面「BAIStudy」快捷方式** | 双击即启动，带应用图标（开始菜单里也有一个） |
| `D:\BAIStudy\Start BAIStudy.bat` | 双击启动；找不到运行时会自动执行一次 `npm install` |
| `D:\BAIStudy\Start BAIStudy (debug).bat` | 带控制台，启动失败时用这个看报错 |

启动器做三件事：切到应用目录、清掉 `ELECTRON_RUN_AS_NODE`（某些 IDE 会注入，会让 Electron 变成纯 Node 而启动失败）、
用 `node_modules\electron\dist\electron.exe` 直接拉起应用。**单实例**：重复双击只会把已打开的窗口提到前台。

> 两个 `.bat` 都用 `%~dp0` 定位自身，**项目搬到任意目录都不用改脚本**（当前在 `D:\BAIStudy`，原 `D:\Astudy` 已废弃）；
> 但桌面与开始菜单里的快捷方式存的是绝对路径，目录一搬就要右键 → 属性 → 目标 重指一次。

> 因为单实例只做「提到前台」而不重新加载，**改完代码要先关掉旧窗口再双击**，
> 否则看到的还是上次那份渲染结果。命令行参数会原样透传，方便挂调试器：
>
> ```bash
> "Start BAIStudy.bat" --remote-debugging-port=9222
> ```

```bash
cd /d D:\BAIStudy
unset ELECTRON_RUN_AS_NODE   # Git Bash；CMD 里用 set ELECTRON_RUN_AS_NODE=
npm start
```

> 视频演示课要用 ffmpeg 现场合成 MP4。先跑一次 `npm run fetch:ffmpeg`，它会把
> `ffmpeg.exe / ffprobe.exe` 取到 `tools/ffmpeg/`（约 100 MB，已被 `.gitignore` 排除）。
> 不取也能启动：那一页会显示「缺少 ffmpeg」并把命令写在旁边；系统里装了 ffmpeg
> （在 `PATH` 上）同样会被找到，`BAI_FFMPEG` 环境变量可以指定任意路径。

---

## 现在就能用的（第一阶段）

| 能力 | 状态 | 入口 |
| --- | --- | --- |
| 学习卡片 + 间隔重复 | 可用 | Study |
| **微学习 / 短格式学习** | 可用 | Micro：3 分钟 5 词 / 5 分钟 8 词 / 10 分钟 15 词，记 → 选 → 拼，学过的词可回看 |
| **碎片化学习** | 可用 | Micro（同一引擎，抽中的词下一组不再重复，已学词可搜索回看） |
| **游戏化学习** | 可用 | 游戏大厅 → 词语花园 2.0，18 关 × 3 模式 |
| **内置课程库** | 可用 | Courses：四门 CS 基础 + Python / Java 长课（各 10 万字） |
| 锁机专注 | 可用 | Focus：1–240 分钟，可暂停其它播放 |
| **AI 学伴** | 内测 | Companion：由真实学习数据生成今日计划 |
| **按需学习** | 内测 | Companion：想到什么就检索什么，答案带出处卡片 |

学伴目前是**规则版**（`Beta · local edition`），不假装是大模型；真对话辅导在路线图里。

侧边栏还有一个**游戏大厅**（`lobby`）：把散落在各处的练习收进一屏六张卡，卡面数字直接读真实学习数据，详见下文。

从**学习中心**进入任意能力模块时，左侧栏会**自动收起**，把整幅宽度让给内容（顶部只剩一个小箭头），
点箭头可以随时拉回来；回到 Hub、首页这类导航页时又会自动展开——导航页需要它，练习页不需要。

### 第二阶段：九个学习项目（本次交付）

它们不占侧边栏位置，从 **学习中心 → 能力卡片** 进入（Hub 顶部可按「可用 / 规划中」筛选）。

| 能力 | 入口 | 一句话说明 |
| --- | --- | --- |
| 微证书 / 纳米证书 | Credentials | 卡组掌握度 ≥ 90% 即签发；证书在本地画布绘制，可保存 PNG |
| 训练营 | Bootcamp | 7 / 14 / 30 天冲刺，每日分钟目标；分钟数直接读专注记录 |
| 基于挑战的学习 | Challenge | 每周 10 题 / 90 秒，答得快有速度奖励，周榜按 ISO 周自动重置 |
| 混合式学习 | Blended | 按真实到期量生成「复习 → 专注」交替日程，一天有效 |
| 翻转课堂 | Flipped | 预习包四步：预习 → 提问 → 课堂 → 收尾；课堂评分照常进入调度 |
| 项目式学习 | Projects | 项目 + 可交付里程碑（可挂卡组）+ 复盘 |
| 技能本位学习 | Competency | 技能 = 卡组 + 目标；等级与雷达图随掌握度更新，不靠自评 |
| 模拟 / 情境学习 | Scenario practice | 咖啡店 / 机场 / 面试 / 诊所各 4 轮固定自然英文对话，在完整回答中内联填写挖空单词；保留对话历史并提供结果复盘 |
| 播客 / 视频学习 | Listening | 系统语音播客（离线）+ 自动翻页卡片影像 |

> 九项共享一个状态域 `domain/programs.js`：默认值、旧存档合并、保存都在一处，
> 所以删掉其中任何一项都不会影响其它项的数据。

### 情境练习（Scenario practice）

从 **Hub（学习中心）→ 模拟 / 情境学习** 或 **游戏大厅 → 情境对话** 进入；两处入口卡均使用真实图片素材作图标。
四个场景 `cafe`（咖啡店）、`airport`（机场）、`interview`（面试）、`clinic`（诊所）各有 **4 轮固定、连贯自然的英文对话**。
每轮先读 NPC 的话，再在用户完整英文回答的句内输入框中补齐一个挖空单词。

- **NPC 在左、用户在右**，练习过程中保留已完成轮次的对话历史。
- 提交后停留在反馈状态，答错或跳过都会显示正确的完整英文回答；点击「下一轮」才推进，最后一轮点击查看结果。
- 结果页显示正确率、逐轮正确整句、作答或跳过记录，支持再次练习或返回场景列表。
- **个性化 → 情境**可切换首字母提示与严格拼写；非严格模式对长度超过 4 的目标词允许一个字符的拼写误差，短词仍须准确拼写。
- 支持中英界面与浅色 / 深色主题；对话和完整回答始终为英文，中文界面附中文译文。

**场景词汇内置以保证语义**，不会随机抽取个人卡片拼成对话，无卡组也能完成练习。
只有个人卡组中已有与目标词同词的卡片时，才更新该卡的 SRS 和卡片复习数；没有同词卡不会创建卡片，也不会增加卡片复习数。
场景练习记录独立保存。

场景图片为预先实际生成的本地素材，存放在 `assets/scenarios/`；**应用运行时离线读取素材，不调用模型**。
生成来源、凭据配置与重新生成的计费说明见下文「素材 → 情境练习素材」。

### 卡片库（Study）

侧边栏 **学习 / Study** 内置五个卡组：

| 卡组 | 卡片数 | 内容 |
| --- | ---: | --- |
| 四级核心词（CET-4 Core） | 2000 | 四级考试高频核心词，含音标与中文释义 |
| 六级核心词（CET-6 Core） | 3000 | 六级考试核心词，**不与四级卡组的 2000 词重复** |
| 英语核心词 / 设计与色彩 / 生物入门 | 12 / 8 / 8 | 首批示例卡组，保留 |

词表来自 [ECDICT](https://github.com/skywind3000/ECDICT)（MIT 许可，许可文本随数据放在
`renderer/js/data/ECDICT-LICENSE.txt`），按 Collins 星级、
Oxford 标记与 COCA 词频排序取核心词，并跳过最高频的约 1200 个基础词（state、point、system 等），
避免"核心词"退化成入门词表。六级优先收六级独有词，再用六级标签中未进四级卡组的词补足。

- 运行文件为 `renderer/js/data/wordbooks.js`（约 337 KB），由 `tools/build-wordbooks.py` 生成；
  66 MB 的 ECDICT 原始 CSV 只在生成时使用，**不入库**。应用运行时离线读取，不联网、不调用模型。
- 卡组管理弹窗对 2000 / 3000 张卡做了**搜索 + 分页**（每次 60 行，可继续加载），不再一次性渲染全部行。
- 闪卡正面在单词下方显示 IPA 音标；旧卡片没有音标字段时该行自动隐藏。
- 旧存档通过 **v2 → v3 迁移**补上两个卡组：已存在的同 id / 同 `builtinKey` 卡组原样保留，
  不会重复添加，也不会覆盖用户改过的卡片。
- 首次启动时 5000 张新卡都处于到期状态，侧边栏待复习徽标按既有上限显示 `99+`。

重新生成（会重写上面那个运行文件，不会改动用户存档）：

```bash
python tools/build-wordbooks.py path/to/ecdict.csv
```

## 第三阶段：五种新的学习方式（不再只是卡片）

前两阶段的所有练习，本质上都是「卡片 + 不同的壳」。这一阶段补上五种**交互范式不同**的学习方式：
它们的界面不是卡的变形，数据来源也不只是卡片。

| 学习方式 | 核心功能特点 | 适用场景 | 与现有系统的整合 |
| --- | --- | --- | --- |
| **视频演示课**（Video Lessons） | **ffmpeg 现场合成真实 MP4**：单词卡组或课程章节二选一，四张实景背景、Ken Burns 推近、系统语音旁白、进度条与可取消的渲染，成品可在线观看 / 下载 / 回看历史；另有章节大纲模式（检查点、时间轴笔记） | 需要"跟着讲解走"的知识点：设计原理、公式推导、操作流程；也适合把一组单词做成可反复看的短片 | 章节来自 MySQL 镜像（`db:courses`，不可用时退回内置课程）；单词来自卡组；成片存进 `userData/videos` 并由 `bai-media://` 协议播放；检查点答题走 SRS，笔记与进度仍存 `Curriculum` |
| **动态实时课堂**（Live Classroom） | 一节**会跑起来**的课：实时时钟、流程轨（开场→讲解→随堂测→答疑→收尾）、老师把词**写在白板上**、纪要逐行生成、中途一道快问快答、最后答疑并导出课堂笔记 | 有人带着讲、想被提问、想留下完整课堂记录的学习时段 | 白板与纪要由本地规则引擎驱动（不联网、不接模型，界面上明说）；讲义只来自你的卡组；课堂记录与笔记进 `Curriculum.sessions`，可导出 Markdown |
| **自定义课堂内容导入**（Import） | 向导式：选文件/粘贴 → 解析预览（识别标题、术语、问答对、表格行）→ 选择转成卡片 / 课时 / 两者 → **去重对比**（新增几条、跳过几条）→ 写入并给出报告；反向还能把卡组/课程导出成 CSV / JSON / Markdown | 你手上已有讲义、课程大纲、词表、Markdown/CSV 讲义摘录，不想重新录入 | 解析与写入都在 `domain/curriculum.js`；新增卡片直接进卡组并进入调度，课时进课程库供演示课播放；导出让内容可以离开本应用 |
| **听写与跟读**（Dictation） | 只出声不显示：听到什么写什么，**逐字比对**（接近的写法标黄、写错标红），可反复重播、只要首字母提示 | 拼写、发音、听辨；通勤或洗碗时的无视觉复习 | 系统语音离线可用；批改按字符距离分"全对/接近/没听出来"三档，分别走 good/again 写回复习队列；错词自动进"回到队列"清单 |
| **对比辨析**（Contrast Drill） | 两栏**配对板**：两个相近的意思 + 两个词，先点意思再点词；答完给一张并排对照卡，并把这一对收进**易混本** | 形近义近、容易互相串味的词（近义词、形近词） | 配对由释义相似度自动挑选（相似度优先，不够再随机补）；两词都写回复习队列；易混本存在 `Curriculum.confusions`，可以随时回看或删除 |

> 五个入口都在 **学习中心 → 能力卡片**（`surface: 'hidden'`，不进侧边栏，避免导航膨胀）。
> 新增能力共 4 条目录项 + 1 条升级（`ai-classroom` 现在有本地课堂实现，状态 beta）。

### 视频演示课：渲染管线

这一页不再只是「幻灯片 + 播放按钮」——它真的产出一个 MP4。拆开看是这么几层：

| 层 | 位置 | 做什么 |
| --- | --- | --- |
| 界面 | `renderer/js/modules/lesson/index.js` + `renderer/css/video.css` | 大播放器（16:9）、生成面板、进度条、历史记录、章节大纲 |
| 片源 | `Store.deck()` / `CourseData` / `db:courses` | 单词卡组取 4/6/10 个词；课程章节取 1 个封面 + 至多 4 条要点 |
| 渲染 | `main/video/render.js` | 每个场景一个 ffmpeg 进程，`-c copy` 拼接，截一帧当封面 |
| 声音 | `main/video/tts.js` | 一次脚本进程调 `System.Speech`，所有场景的旁白一次合成 |
| 播放 | `main/video/protocol.js` | `bai-media://video/<id>.mp4`，支持 Range 206 才能拖动进度 |
| 存储 | `userData/videos/` | `<id>.mp4` + `<id>.jpg` + `index.json`（最多 60 条） |

渲染参数是固定的，不做成旋钮：**1280×720 · 25 fps · H.264 (CRF 21) + AAC 128k**，每个场景
由背景图 Ken Burns 推近（1.00 → 1.06）、一层 56% 的深绿遮罩、按语种自动选字体的文字、
以及首尾 0.4 s 淡入淡出组成。720p 下一段 5 个场景的短片约 2–3 秒出片、500 KB 上下。

几个必须知道的实现细节：

- **字体要按行选**：`msyh.ttc` 有汉字没有 IPA，`segoeui.ttf` 反之。一行里出现汉字就用前者，
  否则用后者——否则中文小标题会变成一排空心方块（tofu）。
- **路径里不能有冒号**：ffmpeg 的滤镜语法用 `:` 分隔参数，`C:/…` 会被拆开。所以背景图和两种
  字体都用硬链接放进任务目录，再把 ffmpeg 的 `cwd` 设成那里，滤镜里全是相对路径。
- **滤镜脚本的写法随版本变**：ffmpeg 7 起 `-filter_complex_script` 被移除，改成 `-/filter_complex`。
  启动时按 `ffmpeg version N` 的主版本号二选一。
- **`file://` 放不了视频**：Chromium 会以 `Media load rejected by URL safety check` 拒绝。
  自定义协议是唯一稳的路子，顺带把可访问范围限制成 `userData/videos` 里的 `<id>.mp4|jpg`。
- **一次只跑一个任务**：第二个请求直接回 `BUSY`；生成按钮在渲染期间被替换成「取消」，
  再加一层 `st.busy` 判断，双击也起不了第二个 ffmpeg。
- **边界**：1–40 个场景、单个 2.5–16 秒、总长 ≤ 10 分钟；超出返回 `TOO_MANY` / `TOO_LONG`，
  界面翻成一句人话，而不是让编码器跑到一半失败。
- **装 ffmpeg 不需要命令行**：进页面就探测一次，找到就显示绿色 `ffmpeg 9.0.2`；没找到时这颗
  chip 变成按钮，点开是应用内安装器——下载（约 115 MB，带百分比与已下载/总大小）、解压、
  落到 `userData/ffmpeg`，全程可取消（取消不会留下半个文件或 zip），装完可「打开文件位置」。
  下载任务在主进程里跑，关掉弹窗或离开页面都不会中断，回来时进度还在。
- **解析顺序**：`BAI_FFMPEG` → 打包的 `resources/ffmpeg` → **`userData/ffmpeg`（应用内安装）**
  → 仓库里的 `tools/ffmpeg` → `PATH`。只有命中会缓存，失败每次都重新探测——否则用户装完
  还得重启应用才认。

失败码一览：`NO_FFMPEG`（没装）· `BUSY`（已在渲染）· `EMPTY`（没内容）· `BAD_SCENE`（缺标题）·
`TOO_MANY` / `TOO_LONG`（超限）· `FFMPEG_FAILED`（编码器报错）· `MISSING`（文件被删）· `CANCELLED`。

## 个性化（设置 → 「个性化」卡片）

个性化原来是一个独立页面（`studio`）；现在它作为**设置页里的一张卡片**存在，组件只有一份
（`window.StudioView`），设置嵌它、旧路由 `studio` 也还注册着（`surface: 'hidden'`，深链接不会 404）。
侧边栏空出来的那个位置给了**宠物**。

所有可自定义的东西都注册在 `domain/prefs.js` 一个 schema 里，面板按 schema 渲染，模块按 schema 读取——加一个开关只改一行数据。

**外观**

| 项 | 可选 |
| --- | --- |
| 背景 | 默认是内置玻璃背景图；打开「纯色背景」后改用下面的颜色 |
| 背景色 | 纸感 / 雾蓝 / 暖沙 / 藕粉 / 苔绿 / 石灰 / 任意色值（浅色与深色主题都自动推导表面色） |
| 强调色 | 苔绿 / 陶土 / 雾青 / 梅紫 / 珊瑚 / 靛青 / 任意色值；驱动主按钮、选中 chip、进度条、选区高亮 |
| 圆角 | 柔和 / 更圆 / 硬朗 |
| 密度 | 舒适 / 紧凑（卡片与列表间距） |
| 动效 | 完整 / 减弱 |
| 主题 | 浅色 / 深色 / 跟随系统（与设置页同步） |

改完即时生效（颜色可拖动取色器实时预览），不用重启。

**背景是二选一，不是叠加**：「纯色背景」关着的时候色板是灰的、点不动，整窗用 `assets/img/wallpaper-glass.jpg`；
打开开关才轮到色板与自定义色值，背景图同时隐藏。这样「用图」和「用色」不会打架——
`--bg` 也只在纯色模式下取色板的值，用图时取图里采样出的淡蓝 `#e9f1fa`（深色主题 `#0c1421`），
卡片、输入框的表面色跟着它推导，不会出现「白卡片浮在白背景上」。

背景图默认按主题加一层遮罩（浅色 30%、深色 84%），再模糊 9px：原图本身是一张带玻璃面板的合成画面，
不处理的话面板边缘会在空白处显形，像是另一个 UI 层。设置页「背景柔化」滑杆仍可在此基础上加减。

**各学习方式的默认值**

| 方式 | 可调 |
| --- | --- |
| 微学习 | 默认时长 3/5/10 分钟（对应 5/8/15 个词） |
| 周挑战 | 题数 5/10/15；限时 60/90/120 秒；选项数；速度奖励开关 |
| 训练营 | 冲刺天数 7/14/30；每日目标 10–120 分钟 |
| 混合式 | 专注段时长；轮数（自动 / 1 / 2 / 3） |
| 翻转课堂 | 每包卡片数 3/5/8 |
| 听学 | 默认形式（播客 / 卡片影像）；语速；翻页间隔 |
| 情境 | 首字母提示开关；严格拼写开关 |
| 微证书 | 签发门槛 80/85/90/95% |
| 技能 | 默认目标 50–100% |

**预设**：纸上 / 晨光 / 雾 / 苔 四个场景，一键改背景 + 强调色 + 圆角 + 密度；
「全部恢复默认」只重置外观与默认值，卡片与学习记录不受影响。

---

## 27 项能力地图

Hub（学习中心）是这张表的可视化：分类筛选、搜索、状态徽标，点「规划中」的卡片会弹出路线图。

| 分类 | 能力 | 状态 | 模块 / 阶段 |
| --- | --- | --- | --- |
| AI 与技术驱动 | AI 学伴 | 内测 | companion · P1 |
| | 全 AI 守护课堂 | 内测 | live · P3 |
| | 微学习 / 短格式学习 | 可用 | micro · P1 |
| | 模拟 / 情境学习 | 可用 | scenario · P2 |
| | 视频演示课 | 可用 | lesson · P3 |
| | 听写与跟读 | 可用 | dictation · P3 |
| | 自定义课堂内容导入 | 可用 | import · P3 |
| | 播客 / 视频学习 | 可用 | media · P2 |
| | 对比辨析 | 可用 | contrast · P3 |
| | 沉浸式学习（VR/AR/XR） | 规划 | — · P3 |
| | 游戏化学习 | 可用 | play · P1 |
| 模式与证书 | 混合式学习 | 可用 | blended · P2 |
| | 翻转课堂 | 可用 | flipped · P2 |
| | 微证书 / 纳米证书 | 可用 | credential · P2 |
| | 训练营 | 可用 | bootcamp · P2 |
| | MOOC | 规划 | — · P3 |
| 方法与能力 | 项目式学习 | 可用 | pbl · P2 |
| | 基于挑战的学习 | 可用 | challenge · P2 |
| | 探究式学习 | 规划 | — · P3 |
| | 技能本位学习 | 可用 | competency · P2 |
| | 社群驱动学习 | 规划 | — · P3 |
| | 导师制 / 辅导 | 规划 | — · P3 |
| | 碎片化学习 | 可用 | micro · P1 |
| | 按需学习 | 内测 | companion · P1 |
| 理念与生态 | 终身成长型学习 | 规划 | — · P3 |
| | 非正式学习 | 规划 | — · P3 |
| | 云端学校 / 未来学习中心 | 规划 | — · P3 |

> 16 可用（live）· 3 内测（beta）· 8 规划中（soon），共 27 项。
> 一项能力可以由已有模块承载（如「碎片化学习」复用微学习引擎），不必一个能力一个页面。

---

## 模块化架构

```
renderer/js/
  core/      kernel.js  i18n.js  ui.js         基础设施：注册表/总线、文案、图标与弹窗
  domain/    store.js  srs.js  quiz.js  programs.js  prefs.js  curriculum.js
             持久化 · 调度 · 出题 · 项目型状态 · 外观偏好 · 课程/讲义
  catalog.js                                   能力目录（纯数据，唯一"产品真相"）
  content/    courses/*.js                     四门内置课程（纯数据：章节 + 内容块）
  modules/   27 个模块：10 个主界面（nav）+ 16 个隐藏项目（hidden，从 Hub / 大厅进入）+ 1 个设置页脚（footer）
  app.js                                       外壳：路由、导航、主题、语言、引导
```

- 模块在自己的文件里声明 manifest + 实现，内核只负责**注册、事件总线、单实例挂载**；
- 模块之间只通过 `ctx`（store / srs / quiz / catalog / ui / t / go / bus）通信，禁止互相 import；
- 依赖单向向下：`core ← domain ← modules ← shell`；
- 删除一个模块只需要删目录 + 从 `index.html` 去掉一行脚本，其它模块不受影响。

细节（契约字段、边界规则、如何新增模块、测试矩阵）：**[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**

---

## 品牌

App 图标与字标由**图像生成**产出（圆角砖 + "BAi" 压在书页上 + 一朵玫瑰 / 几何字标 "BAIStudy"），
经纯 Node 管线抠砖、去水印、归一化后导出 9 档尺寸与 `.ico`。

图标是**一对**：日间（暖白→浅蓝玻璃砖）与夜间（深藏青砖）是两幅画，不是一张加滤镜。
运行中跟随应用主题切换 —— 侧边栏与欢迎卡片的 `<img>` 换 `src`，任务栏/Alt-Tab
由主进程换窗口图标；桌面快捷方式与安装包只认一份 `.ico`，用日间那套。

| 元素 | 尺寸 | 用在哪 |
| --- | --- | --- |
| `assets/brand/png/icon-16/24/32/48/64/128/256/512/1024.png` | 16²–1024² | 日间：标题栏、侧边栏、欢迎页、关于页 |
| `assets/brand/png/icon-night-16…1024.png` | 16²–1024² | 夜间，与上一行一一对应 |
| `assets/img/icon.ico` / `icon-night.ico` | 16–256（PNG in ICO） | 窗口 / 任务栏 / 快捷方式 |
| `assets/brand/png/lockup.png` | 963×273 | 字标：README、文档头图 |
| `assets/brand/png/lockup-stacked.png` | 720×508 | 竖版：欢迎卡片、Hub 页头 |

主色：Tile Cream `#F9F5F2` → Tile Sky `#BDDAF8`（日间砖），Tile Navy `#122F5A` → `#2B4C78`（夜间砖），
Book Blue `#5698D9`（书页），Rose Blush `#E3B8BA`（玫瑰，全图唯一暖色），字标深藏青 `#1B2438`。
深色主题下字标需要提亮（已内置 CSS）。

规范、最小尺寸、禁止事项、重新生成与提示词：**[docs/BRAND.md](docs/BRAND.md)**

```bash
node tools/build-brand.js     # 重新导出全套尺寸（纯 Node，不需要 Electron）
```

### 命名约定（改名的边界在哪）

项目原名 **Luma Study**，与同名项目冲突，2026-11 起对外统一为 **BAIStudy**。改动范围：

| 改了 | 没改（有意保留） |
| --- | --- |
| 窗口标题、侧边栏、引导页、i18n 全部文案 | 内核命名空间 `window.Luma`（27 个模块的注册契约） |
| `package.json` name `baistudy` / productName / appId `com.baistudy.app` | IPC 桥 `window.luma`（`preload.js` + 契约文档） |
| 安装包产物 `baistudy-<ver>-Setup.exe`、快捷方式名 | 存档文件名 `luma-data.json`（**重命名等于让用户丢档**） |
| 用户数据目录 `%APPDATA%\BAIStudy` | localStorage 键 `luma.study.v1`（浏览器模式的兜底） |
| MySQL 库 / 表 / 账号前缀 `bai_*` | |

内部标识不动是刻意的：它们是数据格式与模块契约的一部分，改名只会制造迁移风险，
对"和别人重名"这件事没有任何帮助。旧目录 `%APPDATA%\Luma Study` 里的存档会在
首次启动时自动搬到新目录（只搬 JSON 存档，不搬 Chromium 缓存），见"数据"一节。

---

## 宠物（侧边栏「宠物 / Pet」）

一只橘猫，把「学一点」和「被需要」连成同一个循环：

| 环节 | 规则 | 数据来源 |
| --- | --- | --- |
| 任务 | 板子上固定 **两个短任务 + 一个长任务**，每 **10 分钟**换一批 | 页面渲染时生成并写进存档 |
| 短任务（猫粮） | 复习 8 张卡 / 完成一轮听写，约 4–5 分钟 | `Store.today().reviewed`、`games.log` 里的听写记录 |
| 长任务（罐头） | 复习 24 张卡 / 专注 10 分钟，约 10 分钟 | 同上、`Store.today().focusMin` |
| 喂食 | 猫粮 **+2**，罐头 **+6**，上限 100 | 任务领取后进食物柜 |
| 掉好感 | 超过 **12 小时**没喂食，每 12 小时 **−3**，进页面时结算 | `lastFedAt` / `decayAt` 锚点，防重复扣 |

- **进度只认真实行为**：进度条读的是应用本来就在记的计数器（今日复习数、专注分钟、听写局数），
  点任务本身不会让进度动。
- **每个任务都带出口**：卡片右侧的「去复习 / 去听写 / 去专注」直接跳到对应的模块
  （复习任务还会带上 `mode: 'review'`），回来时进度已经走了一段——任务不是一句口号。
- **背包**：四个格子的简易容器——现在能放猫粮与罐头，格子会显示数量与「好感 +N」，
  空位画成虚线占位，方便以后加食物而不改版式。任务领取后立刻出现在背包里。
- **好感度分级**：0–19 怕生、20–49 亲近、50–79 黏人、80+ 形影不离——状态同时决定猫咪播哪段动画。
- **八段动画**：待机（坐着 / 舔毛 / 挠痒）、吃猫粮、吃罐头、打招呼、睡觉、饥饿；
  满足感低或超过一天没吃 → 饥饿，23:00–07:00 → 睡觉，喂食后先播进食再播感谢。
- **素材处理**：源文件是 960×720 HEVC 绿幕 + 右下角「AI 生成」水印。`tools/fix-pet.js`
  依次做三件事：`delogo` 抹掉水印（水印在纯绿上，插值后不留痕迹）→ `chromakey #229039` + `despill`
  抠绿并去掉毛边的绿光 → **VP9 `yuva420p`**（Chromium 不解 HEVC，且只有带 alpha 平面的 VP9
  能保留透明）。每段另出一张带 alpha 的 PNG 海报，首帧和「视频解不开」两种情况下都不露底。
  取海报必须用 `-c:v libvpx-vp9` 解码，ffmpeg 内置 VP9 解码器会丢掉 alpha，导出的 PNG 带一圈黑底。

## 开屏动画

启动时先播一段八秒的开屏，然后**整页淡入**——不是"啪"地出现：

- 两段素材（白色系 / 黑色系）每次启动**随机**挑一段，素材在 `assets/splash/`；
- 视频铺在标题栏下方的内容区（标题栏保留，慢机器上不会像卡死），
  `html.is-booting` 让 `.shell`、壁纸、首启欢迎卡一起保持透明，结束时一个 750ms 的淡入淡出把两边接上；
- 点击任意处、按任意键都能跳过（前 600ms 不响应，避免把"启动应用"那一下点击吃掉）；
- `prefers-reduced-motion` 下不播视频，直接 400ms 淡入；9.5 秒硬超时兜底，视频坏了也不会停在黑屏；
- 素材同样走 `delogo` 去水印 + VP9 转码（白色那段源文件是 HEVC，Chromium 不能播），
  脚本 `tools/fix-splash.js`，两段共 700 KB 左右；
- 测试用 `BAI_SKIP_SPLASH=1` 直接跳过（`test/helpers/e2e-env.js` 默认设置），
  开屏本身由 `modules` 套件调 `window.BaiSplash.play()` 单独验证。

## 内置课程库（侧边栏「课程 / Courses」）

四门计算机基础课，按章阅读：**数据结构**（6 章）、**计算机组成原理**（5 章）、
**操作系统**（6 章）、**计算机网络**（5 章）—— 22 章、286 个内容块、66 段可运行代码。

**英文版**：课程允许带 `lang: 'en'`（缺省视为中文），书库与视频课按界面语言排序——
当前语言有对应版本就排前面，没有的仍会列出并挂 `EN` / `中文` 小标签，切换语言不会让课程消失。
英文版目前完成五门，均与中文版逐块对应（块数、代码段数、表格行列数逐一核对）：

| 英文版 | 章节 | 内容块 | 代码块 | 字符 |
| --- | --- | --- | --- | --- |
| Data Structures | 6 | 78 | 18 | 20,458 |
| Computer Organisation | 5 | 65 | 15 | 20,183 |
| Operating Systems | 6 | 78 | 18 | 26,858 |
| Computer Networks | 5 | 65 | 15 | 24,388 |
| **Python** | **46** | **882** | **173** | **174,832** |
| **Java** | **35** | **731** | **146** | **161,145** |

**六门课的英文版全部齐全**（合计 103 章 / 1,899 块 / 385 段代码）。
`node tools/en-parity.js python java` 逐块比对中英版结构：缺章、块数、块类型、代码语言、
提示语气、列表条目、表格行列、章序任一不符都会报出来。

另有两门**出版级长课**，均已达标 10 万字：**Python 编程**（46 章 / 882 块 / 173 段代码 / **100,636 字符**）、
**Java 编程**（35 章 / 729 块 / 146 段代码 / **100,562 字符**）。两门都含完整索引、章内例题、章末练习与参考答案。
进度用一条命令核，不靠估计：

```bash
node tools/course-stats.js python java
```

该脚本统计「正文字符数（段落 / 标题 / 提示 / 列表 / 表格）」「代码字符数与有效行数」
「章数 / 代码块数」，达不到 10 万字会直接打印还差多少——用表行凑字数的课程过不了这一关。

内容不是 UI 文案，走的是 `catalog.js` 那条先例：**纯数据 + 由模块渲染**。
一门课一个文件放在 `renderer/js/content/courses/`，规范见
**[docs/courses-content-schema.md](docs/courses-content-schema.md)**。

| 读的地方 | 做法 |
| --- | --- |
| 书库 | 四张卡，卡片左侧一道课程强调色，标章数 / 学时 / 代码段数；读过之后顶部出现「继续：操作系统 · 调度」 |
| 目录 | 左侧固定栏，六章一眼看完，读过的一章序号会变色，滚正文时目录不动 |
| 正文 | **17.5px / 1.85 行高**（紧凑模式也有 17px），行宽约 68ch，一屏不超过 35 个汉字 |
| 强调 | 三级：`**术语**` 加粗染强调色、`==结论==` 强调色 + 2px 粗下划线、`` `代码` `` 浅底等宽 |
| 代码 | 自带四语言（JS / Python / C / SQL）tokenizer，注释斜体、字符串绿、数字赭、关键字染强调色；顶栏标语言 + 复制 |
| 提示 | `key` / `warn` / `tip` 三种旁注，左图标 + 底色，不打断正文节奏 |
| 章末 | 「本章带走」虚线卡 3 条结论 + 上一章 / 下一章翻页 |

**浅色 / 深色是两套配色而不是一个滤镜**：每门课的强调色在浅色下是深色墨水
（如 indigo `#45578f`），在深色下换成同色系高亮（`#a8baf3`），代码块底色、
下划线、表格表头、目录选中态全部跟着 `[data-theme]` 走。切换主题时不需要重渲染。

**和 MySQL 的关系**：阅读永远读本地打包的内容（服务器挂了照样能看），
MySQL 里那份是**镜像**，由 `npm run seed:courses` 写入，供查询/导出/将来做全文检索。
两份同源——脚本读的就是渲染层那几个文件，不会漂移。

---

## 词语花园 2.0（游戏化学习）

词条全部来自**你自己的卡片组**，三种模式共用一套引擎与一张参数表。

| 模式 | 规则 |
| --- | --- |
| 关卡 | 3 世界 × 5 关 + Boss = 18 关，逐关解锁，三星评级 |
| 无限 | 只刷分，每 5 题升级，速度/荆棘率递增 |
| 每日 | 固定种子，每天同一套题，120 秒 |

核心机制：**盛开 Fever**（连击到阈值进入 10 秒双倍）、花园带、4 种道具、4 种气泡、Boss 三阶段（先破盾再掉血）。
答错只扣心不扣分，并把该词送回复习队列。

数值：`par = 0.68 × 该关可达上限`，★★ = 0.8par，★★★ = 1.15par，因此 18 关的三星线都落在可达上限的 78% 左右。
完整参数见 `design/gdd/word-garden-2.md`，美术状态见 `design/art/`。

---

## 游戏大厅（侧边栏「游戏大厅 / Game Lobby」）

一张沉浸式的入口大厅：进去后侧边栏让位给大厅自己的竖栏，六张金框卡把散落的练习收在一个屏里。

### 大厅里的五栏

左侧竖栏不再只是"离开大厅的四个快捷方式"——它是大厅自己的五个分区，每一栏都有实际作用：

| 分区 | 做什么 | 数据从哪来 |
| --- | --- | --- |
| **大厅 Hall** | 六张金框卡 + 今日数据 + 「开始学习」 | `Store`（本地存档） |
| **游戏库 Library** | 8 款游戏：5 款可玩、1 款内测、3 款占位（每张带封面、计划清单、最高分与次数） | `games:catalog` → `bai_games` + `bai_game_scores` |
| **排行榜 Ranking** | 每款游戏的玩家最好成绩，可按游戏筛选 | `games:ranking` → `GROUP BY player` |
| **战绩 Records** | 最近 30 局：游戏、分数、对错数、时间 | `games:recent` → 记分表；连不上时用本地镜像 |
| **设置 Settings** | 榜上显示的名字、声音、动效、数据库状态与「打开完整设置」 | `Store` + `Prefs` + `db-config` |

竖栏底部是**退出**（回学习中心），所以五栏都在大厅内部切换，不会把用户悄悄送到别的路由。

- **成绩是真写进数据库的**：词语花园结算与听写通关都会调 `window.LumaGames.record()`——先写本地镜像
  （`Store.data.games.log`，最近 40 局，离线可用），再追加一行到 MySQL 的 `bai_game_scores`。
  断网时只在本地留痕，界面上的来源标签会写「本地」，不会假装排行榜是服务器算的。
- **占位是工程态，不是死图**：三款未完成的游戏在 `renderer/js/content/games.js` 里就是普通条目
  （`status: 'planned'` + `cover`），点开是计划面板，榜单与战绩按 slug 自动容纳它们。
  **加一款新游戏只需要：清单里加一条 → 补两条 i18n 文案 → （占位时）放一张封面 → 重启**，
  `bai_games` 会在下一次读取时自动 upsert，不需要改任何查询。
- 素材：三张占位封面由 `tools/generate-game-covers.js` 用同一渠道生成（`assets/games/`），深色桌面 + 单一暖光，
  文字标签由卡片自己画在照片上。

**词语花园从这里进**：它原来占一个侧边栏位置（`nav.play`），现在那个位置给了「课程」，
游戏本身改成 `surface: 'hidden'`——大厅的第一张卡就是它，路由 `play` 不变，
所以旧的书签式跳转和 `e2e-game` 都不受影响。

| 卡片 | 去哪（模块 id） | 卡面数字 |
| --- | --- | --- |
| 词语花园 | `play`（不再占侧边栏，只从这里进） | 历史最高分 |
| 记忆卡片 | `study`（复习模式，带 `deckId` 直达） | 今日到期张数 |
| 听写训练 | `dictation` | 今日已复习张数 |
| 情境对话 | `scenario` | 今日练习次数 |
| 周挑战 | `challenge` | 今日练习次数 |
| 微学习 | `micro` | 今日练习次数 |

- **数字都是真的**：卡面读 `Store.data.game.best` / `Store.dueTotal()` / `Store.today()`，不是写死的文案；
- **弹窗只有两个动作**：「开始学习」直接进对应模块，「查看详情」展开 `catalog.js` 里那一条的说明与三步计划，所以介绍不会和实际功能漂移；
- **「开始学习」按钮**挑第一副有到期卡的卡组进复习，没有到期就走普通复习；
- 三态齐全（hover 提亮 + 上浮 8px + 金框发光，active 下沉），点击先放大再开面板；`Esc` 关闭、`Tab` 在面板内循环；
- 右下角吉祥物是**透明 WebM**（绿幕 keying + 往返循环），叠加 CSS 呼吸浮动；视频被系统拦截时退回海报帧，不会留空。

素材在 `assets/lobby/`，是 4 张「AI 生成的平面图」经纯 Node 管线修出来的：
四边留白裁到画面边界、右下角水印用邻域插值回填、卡框外缘近白像素染回深色（否则九宫格拉伸后卡片顶上会有一条白线）、
`mascot.mp4` 是 HEVC + 绿幕（Chromium 不解 HEVC），用 `delogo → colorkey → VP9 yuva420p` 转成带 alpha 的 WebM。
原图备份在 `.workbuddy/backup-assets/`。

布局是**流式**的（`clamp()` 控制间距与边框厚度、字号用固定 px），不是 1920 画布等比缩放——
桌面窗口默认 1200×780，画布缩放在那个尺寸下正文只剩 7px。样式全部 `lb-*` 前缀，不和 `app.css` 抢类名。

---

## 专注锁机

`main.js` 里的计时器是**主进程权威**，渲染层刷新或改状态都无法提前结束：

- `setKiosk` + `alwaysOnTop('screen-saver')`，任务栏被遮住；
- 尽力拦截 Alt+Tab / Alt+F4 / Win / Ctrl+Esc 等（Ctrl+Alt+Del 属系统安全边界，拦不住）；
- 关闭 / 最小化 / 失焦会被拉回；可选每 4 秒 `taskkill` 干扰应用（默认不勾选）；
- 时长 1–240 分钟自由设置，页面内 `−/+` 步进或直接输入；
- **锁机时暂停其它应用的音乐/视频**（WinRT 媒体会话 + `TryPause`），每 20 秒复查；失败即静默降级，不自动恢复播放；
- 放弃需要长按 3 秒。

---

## 自定义背景

默认就是内置的玻璃背景图（`assets/img/wallpaper-glass.jpg`），想换自己的图片走 **设置 → 外观 →「背景」**：
渲染层用 canvas 缩到最长边 1920px、JPEG 0.82 后以 data URL 存入设置，
**不写项目目录、不需要额外文件权限**。同时作用于主界面、欢迎页、锁屏；「背景柔化」控制遮罩强度（20%–92%），
「恢复默认」回到内置图。选「纯色背景」则连图一起关掉，只用色板颜色。

素材处理（去水印）用的是本地脚本而不是修图软件：水印落在玻璃面板下方的纯渐变区，
按列在上下两行干净像素之间做纵向插值，横向结构（面板边线、投影）因此不会被抹平；
高亮框 `assets/img/frame-select.png` 是白底图，按 `alpha = 1 - min(R,G,B)/255` 反解出透明度再还原颜色，
才能贴在任意底色上而不带白边。

---

## 目录结构

```
main.js                     主进程：窗口、持久化、专注锁定、媒体暂停、单实例
main/db/                    可选 MySQL 镜像：连接池 / 配置(DPAPI) / 迁移 / 同步
preload.js                  contextBridge 暴露的 window.luma API
renderer/
  index.html                应用外壳 + 脚本装配顺序
  css/app.css               设计系统：色板、圆角、浅/深色、各模块样式
  css/lobby-hall.css        游戏大厅：金框九宫格、三态、流式布局（类名全 `lb-*`）
  css/courses.css           课程阅读：书库卡片、目录、正文排版、代码块（类名全 `co-*`）
  js/core/kernel.js         模块注册表 / 事件总线 / 唯一转义实现
  js/core/i18n.js           中英词条（默认 en）
  js/core/ui.js             图标、toast、modal、时间格式化
  js/domain/store.js        数据模型、持久化、统计
  js/domain/srs.js          间隔重复调度（again 10min / good ×2.5 / easy 更高）
  js/domain/quiz.js         出题池与选项
  js/domain/programs.js     第二阶段状态域：训练营/挑战/证书/项目/技能/预习包/日程
  js/domain/prefs.js        外观 + 各模式默认值的 schema 与 CSS token 推导
  js/domain/curriculum.js   讲义解析/预览/写入、课程、课时、笔记、课堂记录、易混本
  js/catalog.js             27 项能力目录（双语 + 状态 + 阶段 + 计划）
  js/content/courses/*.js   四门内置课程：一门一个文件，章节 + 内容块（见 docs/courses-content-schema.md）
  js/modules/*/index.js     27 个功能模块，各自带 manifest
  js/modules/courses/index.js └ 课程（id `courses`）：书库网格 + 章节阅读器
  js/modules/lobby/index.js └ 游戏大厅（id `lobby`）：6 张入口卡、通用弹窗、吉祥物
  js/modules/scenario/index.js └ 情境练习：四场景各 4 轮内置对话、句内挖空、反馈与复盘
  css/scenario.css           情境练习：图片场景卡、左右对话气泡、浅/深色主题
  js/modules/lesson/index.js └ 视频演示课：ffmpeg 生成面板 + 播放器 + 历史 + 章节大纲
  css/video.css              视频演示课：大播放器、进度条、历史卡片、浅/深色主题
  js/app.js                 路由 / 导航 / 主题 / 语言 / 引导
main/video/                  视频渲染：ffmpeg.js（找二进制/字体）· scenes.js（场景规则）
                             · tts.js（系统语音）· render.js（任务）· library.js（索引）
                             · protocol.js（bai-media:// 播放协议）
assets/lessons/             视频背景：lecture-hall / studio-desk / notes-wall / night-class（1536×1024）
assets/lobby/               大厅素材：bg_lobby / card_frame / btn_frame / mascot（webm + 海报）
assets/scenarios/           情境图片：cafe.png / airport.png / interview.png / clinic.png（各 1536×1024）
assets/brand/png/           图标 9 档 × 日/夜 + 横版/竖版组合
assets/img/                 插画、关卡背景、icon.ico、生成原图（_brand/）
assets/img/wallpaper-glass.jpg  内置背景图（去水印后 1600×899，105 KB）
assets/img/frame-select.png     选中态高亮框（245×103，白底已反解为透明）
tools/lib/png.js            PNG 编解码与像素操作（唯一实现）
tools/build-brand.js        品牌导出：抠圆角砖/去水印/多尺寸/ICO（日间 + 夜间两套）
tools/seed-courses.js       把内置课程写进 MySQL 镜像（幂等，可反复跑）
tools/prepare-assets.js     插画去水印
tools/generate-scenario-images.js  情境图片生成：环境变量凭据、调用图像 API（重新运行会再次计费）
docs/                       ARCHITECTURE.md · BRAND.md
test/                       smoke + 10 个 e2e + 单测
```

---

## 数据

- 桌面端：`%APPDATA%/BAIStudy/luma-data.json`（先写 `.tmp` 再 rename，原子写入）
- 浏览器直开 `renderer/index.html` 时退化为 `localStorage`
- 设置页可导出完整 JSON 备份；「清空所有数据」保留语言偏好

### 改名带来的存档迁移

应用名从 `Luma Study` 变成 `BAIStudy` 后，Electron 的 `userData` 目录也跟着变。
首次启动时会执行一次搬迁（`main.js` → `migrateLegacyProfile()`）：

- 起点 `%APPDATA%\Luma Study`，终点 `%APPDATA%\BAIStudy`；
- **只搬** `luma-data.json` 与 `.1/.2/.3` 轮转备份；Chromium 缓存、GPU 状态一律不搬；
- 新目录里已经有存档就跳过，绝不覆盖；
- 任何异常只打日志、不阻断启动——存档丢了还能重新导入，应用起不来就什么也做不了。

---

## MySQL 镜像（可选）

本地 JSON 永远是主存储。MySQL 是**可选镜像**：开关在「设置 → 数据」，
连不上只会显示一行状态，不影响任何学习功能。

| 能力 | 说明 |
| --- | --- |
| 测试连接 | 先无库连接探活，再按库名连一次，把「密码错 / 服务没起 / 库不存在」分开报 |
| 保存并建表 | 配置写入 `db-config.json`，密码经 Electron `safeStorage`（DPAPI）加密，然后按序跑迁移 |
| 立即同步 | 整份存档在一个事务里 delete+insert，孤儿自动消失；内容没变直接跳过 |
| 从数据库恢复 | 取最近一份快照，二次点击确认后写回本地存档 |

结构（库 `bai_study`，表前缀 `bai_`）：`bai_devices` `bai_snapshots` `bai_sync_runs`
`bai_decks` `bai_cards` `bai_focus_sessions` `bai_daily` `bai_schema_migrations`。
只把值得在 Navicat 里直接查的东西拆成表，其余整份 JSON 进 `bai_snapshots`，恢复时无损。

课程是**内容**不是用户数据，所以单独两张表、不带 `device_id`、也不进快照：

| 表 | 一行是什么 | 关键列 |
| --- | --- | --- |
| `bai_courses` | 一门课 | `id` `title` `level` `icon` `accent` `hours` `chapter_count` `block_count` `checksum` |
| `bai_course_chapters` | 一章 | `(course_id, id)` `ordinal` `title` `intro` `blocks`(JSON) `takeaways`(JSON) `checksum` |

`blocks` 存 JSON 而不是拆成第三范式：渲染层消费的就是「有序的判别式块数组」，
拆成行只会多一个 join 并丢掉顺序，而顺序正是它存在的理由。

```bash
# 建库/建号（首次）：BAI_DB_ADMIN_PASSWORD=… BAI_DB_PASSWORD=… node tools/init-db.js
npm run seed:courses            # 读 BAI_DB_* 环境变量，幂等：内容没变就一行不写
```

`seed-courses.js` 顺带执行 `002_courses.sql`（`CREATE TABLE IF NOT EXISTS`，与迁移互不冲突），
并把打包内容里已经删掉的课程 / 章节从库里清掉，不留幽灵行。

首次建库（用管理员账号跑一次，之后应用用低权限账号即可）：

```sql
CREATE DATABASE IF NOT EXISTS bai_study CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS 'bai'@'localhost' IDENTIFIED BY '换成你的密码';
GRANT ALL PRIVILEGES ON bai_study.* TO 'bai'@'localhost';
FLUSH PRIVILEGES;
```

跑一次端到端连通测试（会另建 `bai_test` 库，不碰正式数据）：

```bash
BAI_DB_USER=root BAI_DB_PASSWORD=*** npm run test:db
```

---

## 测试

```bash
unset ELECTRON_RUN_AS_NODE

# 门禁（不启动 Electron，秒级）
npm run test:guard      # 视觉/图标等硬规则
npm run test:unit       # 领域层单测（node:test）— 137 条
npm run test:contract   # 存储层契约：主进程 + 渲染层 — 112 条

# 端到端（真 Electron）
npm run test:e2e        # 全部套件 + 共享 profile 指纹守护（见下）
npm run test:storage    # 存档损坏 / 恢复 / 迁移 — 77 条
npm run test:banner     # 存档告警横幅 — 15 条
npm run test:modules    # 内核/开屏/导航/卡片库/Hub/大厅/宠物/双语 — 95 条
npm run test:programs   # 第二阶段九项 + 四场景完整流程与异常交互 — 74 条
npm run test:studio     # 个性化：背景/纯色开关/预设/模式默认值 — 31 条
npm run test:modes      # 五种新学习方式全流程（含真实视频渲染）— 66 条
npm run test:game       # 词语花园全流程 — 36 条
npm run test:focus      # 真实锁机流程 — 14 条
npm run test:features   # 自定义背景 / 媒体暂停 / 自由时长 — 14 条
npm run test:ui         # 逐页截图 + console 错误汇总
```

`npm run test:e2e` 会给每个套件套一层**共享 profile 指纹守护**：跑之前对
`%APPDATA%` 下两个共享 profile 做整棵目录树的递归指纹，跑完再比一次。
严格的 `Electron` profile 逐字节比对；真实 `BAIStudy` profile 的用户数据逐字节、
其余按结构比对（容忍 Chromium 缓存 churn）。某个套件写进了不属于它的目录，
会**大声失败**，而不是悄悄毁掉别人的存档。

Scenario practice、微学习与卡片库本轮回归：**modules 95/95、programs 74/74、modes 66/66、unit 137/137**，
两套桌面端测试均使用隔离的临时用户目录，console error 为 0；视觉规则与改动文件的 ESLint / Prettier 检查通过。
Scenario 覆盖四场景完整四轮、图片加载、浅深主题、窄窗口、空提交、错答、跳过、严格 / 宽松拼写、
输入法组合状态、重复按键、语言切换保留草稿、再次练习、路由卸载、一次记录与匹配卡片的 SRS 更新。
微学习覆盖 3/5/10 分钟的词量、卡组限定抽词、三张时长背景加载与切换、记忆 → 选词 → 拼写完整流程、
错选标记、语言切换保留进行中的会话、深色主题、结果页词表、已学词不重复抽取、退出不消耗词池、
一次记录与 SRS 更新；已学词汇页覆盖空状态、词表内容、按卡组筛选、搜索收窄、返回设置、深浅主题与中文文案。
卡片库覆盖 2000 / 3000 张卡的数量与字段、六级不重复四级、v2 → v3 迁移不重复不覆盖、
卡组分页与搜索、音标显示。
视频演示课覆盖两种片源（卡组 / 课程章节）、渲染进度与取消按钮、**真实 ffmpeg 出片**
（单词片与章节片各一段，校验时长、体积、封面、kind 与落盘位置）、章节大纲的检查点与笔记、
以及中英文案。
听写覆盖三个阶段的照片带（设置页耳机、练习页音箱、结束页笔记本）、波形与输入框位置、
逐字比对的三种结果与结束统计；导航覆盖「Hub 卡片进入模块 → 侧栏收起 → 箭头拉回 → 回导航页展开」。
大厅覆盖五栏切换、8 款游戏（含 3 款占位封面加载）、排行榜空态与筛选、**一次真实记录落到战绩列表**、
设置项写回存档，以及退出按钮回到导航。
宠物覆盖「两短一长的任务板 / 视频真的挂上并解码 / 空食物柜禁用喂食 / 每个任务的跳转落到对应模块 /
背包四格与领取后的数量 / 完成听写后领取猫粮 / 喂食扣食物并加两点好感 / 一天不喂掉六点」；个性化覆盖「设置里嵌的是同一份面板」与导航换人。

本轮完整 `test:e2e` 实测 **10/10 套件通过**：contract 112/112、storage 77/77、banner 15/15、
modules 95/95、programs 74/74、studio 32/32、modes 66/66、game 36/36、focus 14/14、
features 14/14、unit 137/137；每个套件的共享 profile 守护均为 `isolated=true`。
`ui` 截图套件也通过；测试环境没有注册 MySQL 面板的 IPC，因此会打印既有的
`db:status` console error，不影响该套件结果。

---

## 素材

界面插画、关卡背景、品牌图标与情境图片均由图像生成模型产出；其中品牌与既有插画再用本地脚本二次处理：

| 脚本 | 处理 |
| --- | --- |
| `node tools/build-brand.js` | 去角标、抠白底、去碎屑、归一化、导出 9 档 + ICO + 横竖组合 |
| `node tools/prepare-assets.js` | 裁掉生成器右下角水印（hero / welcome / 三张关卡） |

两套脚本共用 `tools/lib/png.js`，所以 PNG 编解码在这个仓库里只有一份实现。

### 情境练习素材（`assets/scenarios/`）

四张 PNG 已通过 `https://foropencode.com/v1` 使用 **`gpt-image-2.6-sunburst` 实际生成**，尺寸均为 **1536×1024**：

| 素材 | 场景与用途 |
| --- | --- |
| `cafe.png` | 咖啡店；同时用作 Hub 与游戏大厅情境入口卡的图片图标 |
| `airport.png` | 机场 |
| `interview.png` | 面试会议室 |
| `clinic.png` | 诊所 |

四张图用于场景选择卡与对话界面。**应用运行时只离线读取这些本地素材，不调用图像模型或对话模型。**

生成脚本为 `tools/generate-scenario-images.js`，仅从 **`FOROPENCODE_API_KEY` 环境变量**读取凭据；
可选 `FOROPENCODE_BASE_URL` 覆盖默认 API 地址 `https://foropencode.com/v1`。
密钥不写入脚本、文档或运行时应用。
**重新运行脚本会再次调用 API 并产生计费，覆盖对应图片；不要将其作为启动或测试步骤。**

### 微学习素材（`assets/micro/`）

| 素材 | 用途 |
| --- | --- |
| `entry.png` | Hub 与游戏大厅微学习入口的图片图标（1254×1254） |
| `focus-3.png` | 3 分钟会话背景（1536×1024） |
| `focus-5.png` | 5 分钟会话背景 |
| `focus-10.png` | 10 分钟会话背景 |

设置页随所选时长预览对应背景，练习页用同一张图作整页背景；三张图分别对应
「明亮窗边 / 午后书桌 / 入夜台灯」三种专注氛围。
生成脚本为 `tools/generate-micro-images.js`，与情境素材使用同一网关、同一模型
（`gpt-image-2.6-sunburst`），凭据只从 `FOROPENCODE_API_KEY` 读取；
**重新运行会再次调用 API 并计费**，不要把它当作启动或测试步骤。
应用运行时只离线读取这些本地 PNG，不访问模型。

### 听写素材（`assets/dictation/`）

| 素材 | 用途 |
| --- | --- |
| `entry.png` | 学习中心「听写与跟读」卡片的照片图标（512×512；目前由 `headphones.png` 中心裁方得到） |
| `headphones.png` | 设置页卡片顶部的照片带（耳机 + 笔记本 + 茶） |
| `listen.png` | 练习页波形带：音箱、暖灯、昏暗书桌 |
| `result.png` | 结束页照片带：空白笔记本与铅笔 |

三张背景都是 1536×1024 实拍风照片，在卡片顶部被压在一层深色薄纱下，白色波形与文字压在上面；
底部有一条 22 px 的渐隐，让照片融进卡片而不是硬切。入口图只做 40 px 的卡片图标，脚本会把它
缩到 512×512。生成脚本 `tools/generate-dictation-images.js`（同一渠道、`gpt-image-2.6-sunburst`，
支持 `--only=`；`--only=entry` 会按“麦克风 + 耳机”重新拍一张方形入口图），运行时只读本地 PNG。

### 视频演示课素材（`assets/lessons/`）

| 素材 | 用途 |
| --- | --- |
| `entry.png` | 学习中心「视频演示课」卡片的照片图标（512×512，三分线构图：相机对着空黑板） |
| `lecture-hall.png` | 阶梯教室：默认背景，也是页面顶部照片条 |
| `studio-desk.png` | 夜间录音书桌：偏静、适合单词片 |
| `notes-wall.png` | 便签墙：纸质感，适合章节要点 |
| `night-class.png` | 黄昏教室：暗调，适合长片 |

四张背景都是 1536×1024 的实拍风照片，**同时用作 ffmpeg 合成背景与页面视觉**：视频里被压到
56% 遮罩之下，页面上只作为顶部一条 55% 不透明度的照片带。入口图 `entry.png` 只做 40px 的卡片
图标，所以生成后由脚本自动缩到 512×512（2 MB → 300 KB，避免首屏解码时出现空白方块）。生成脚本
`tools/generate-lesson-images.js`，与情境 / 微学习素材同一网关、同一模型
（`gpt-image-2.6-sunburst`），凭据只从 `FOROPENCODE_API_KEY` 读取，**重跑会再次计费**。
应用运行时只读本地 PNG，不访问模型。

### 游戏大厅素材（`assets/lobby/`）

| 素材 | 处理 |
| --- | --- |
| `btn_frame` / `card_frame` | 裁掉生成器四周的留白与右下角水印；卡框顶部菱形是凸出边框的，外缘白底回填为 `#0A1321`，否则九宫格拉伸后会出现白边 |
| `bg_lobby` | 右下角水印用邻域插值回填 |
| `mascot` | 原片是 **HEVC + 绿幕**（Chromium 不解 HEVC，且没有 alpha）：抠绿→裁掉阴影与水印→VP9 `yuva420p` 输出 `mascot.webm`（`alpha_mode=1`），另出透明首帧 `mascot.png` 作 poster / 兜底 |

宠物素材在 `assets/pet/`：8 段 VP9（带 alpha）+ 8 张同帧 PNG 海报，约 6.5 MB；
重跑用 `node tools/fix-pet.js`（加 `--force` 覆盖已有的），源文件在 `素材/宠物/`。

三张占位游戏封面在 `assets/games/`（`word-duel` / `memory-flip` / `word-chain`，各 1536×1024），
由 `tools/generate-game-covers.js` 生成：深色桌面、单一暖光、无文字——卡片把状态标签画在照片上。
服务不可用时可以只重跑一张：`node tools/generate-game-covers.js --only=word-duel`。

吉祥物转码命令（需 ffmpeg）：

```bash
ffmpeg -i mascot.mp4 -filter_complex \
  "[0:v]delogo=x=752:y=630:w=196:h=76,colorkey=0x93A874:0.14:0.06,crop=560:620:257:50,scale=400:-2,format=yuva420p,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]" \
  -map "[v]" -an -c:v libvpx-vp9 -pix_fmt yuva420p -auto-alt-ref 0 -b:v 0 -crf 36 mascot.webm
```

`split/reverse/concat` 把 4s 的待机动作接成 8s 首尾同帧的往返循环，避免循环处跳帧。
