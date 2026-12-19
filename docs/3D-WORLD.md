# V1.0.1–V1.0.5.2 浮空学园运行说明

## 启动与世界偏好

打开设置页顶部「启动与世界」。启动方式：自动（默认，按设备分档）、浮空学园（优先尝试 3D）、经典首页。学园开场运镜可播放或跳过，不影响应用欢迎片。默认第三人称，可选第一人称；默认画质自动，可指定标准或轻量。启动偏好在重启生效，其他选项在新会话生效；学园菜单临时改变的视角与画质不会覆盖默认设置。学习后返回优先恢复之前的位置和视角。

存档 `settings.academy` 的 `start/intro/view/quality` 分别默认 `auto/on/third/auto`，读取旧存档或非法枚举按字段回退。显式选择学园仍受存档告警、专注锁定和加载失败保护。紧急回退可用 `BAI_CLASSIC_START=1`。

## V1.0.5.2 分层网格与光影

`extract.py` 分离石板、座椅、树干和地表。两档均保留 1,212 块石板的顶面和长椅，标准档另抽样保留草丛与花朵。没有导出悬挂曲线的树灯暂不显示。`skyways.mjs` 根据 `paths.json` 实例化 143 级踏板、扶手与灯柱，保留三处观景台开口。单独打开 GLB 只含平台和观景台，完整道路需要运行客户端。`budget.json` 仅记录文件中的网格，不含运行时实例、阴影绘制和角色。

`folio.mjs` 提供七区印章、曲面纸页、短时光点及本地合成翻书音效，遵循 `settings.sound`。第三人称通过双段手臂 IK 跟随书边；第一人称隐藏角色。减少动态效果时跳过动画和音效。

## V1.0.5.1 建筑交互

右上角学园菜单收纳画质、服装、视角、航拍与操作提示。`signs.mjs` 在运行时按界面语言绘制六块双面路牌，`extract.py` 排除旧 Wayfinder 字模，避免减面造成乱码。

`spots.mjs` 将功能绑定到室内或开放场地的独立位置，中央树区设三个点。6.8 米内最多显示两个无遮挡的目标名和距离。走到最近点 1.05 米内，点击唯一提示或按 E 取书，不再通过入口或 Q 轮换。取书、展开封面、翻页、聚焦后由大厅调用现有模块；Esc 可取消。开启减少动态效果时直接短暂显示书页。航拍与腾空时不触发。运行 `node tools/academy/check-spots.mjs` 检查从各区起点到 30 个目标的可达性。

`tools/academy/portals.json` 对应七区 30 个模块，`book.mjs` 负责提示、书页与运镜。页面右下角「返回浮空学园」恢复本次会话的位置、朝向、服装、画质和视角。退出进程后不保留。

V1.0.3.1 的角色由 `tailor.py` 生成十种曲面部件，`Tailor.blend` 是部件库，不是整人绑定工程。`forms.json` 随渲染器打包，`avatar.mjs` 组装关节、服装和动作。V1.0.4 按 R 返回中央岛。

## 产物

| 文件 | 作用 |
|---|---|
| `assets/world/academy.glb` | 标准档：七岛、树、建筑、道路，约 8.88 MB |
| `assets/world/lite.glb` | 轻量档：相同地图的低面数版本，约 4.56 MB |
| `assets/world/*-near.glb` | 六座外围岛的近景替换资产，靠近建筑时按需加载 |
| `assets/world/view.min.js` | Three.js 离线渲染器的构建产物 |
| `assets/world/budget.json` | 提取、压缩和三角面预算记录 |
| `assets/world/THREE-LICENSE.txt` | Three.js 许可文本 |
| `tools/academy/` | 提取、打包和渲染器源码；依赖目录内的 `three`、`three-mesh-bvh`、`meshoptimizer`、`esbuild` |

源 Blender 工程和高精度 `.blend`/渲染图仍在 `D:/Astudy/SkyAcademy09`，不进入应用安装包。

## 当前入口

`renderer/js/core/academy.js` 独立管理主大厅。启动时本地检测 WebGL 2、软件渲染、纹理上限和浏览器报告的逻辑核数、内存。首次完成或跳过欢迎设置后，以及后续启动，符合条件直接进入学园，不预挂载首页或游戏大厅。经典侧栏顶部有独立入口，原游戏大厅快捷入口保留。

自动进入要求硬件 WebGL 2、至少 4096 纹理、4 逻辑核、4 GiB 估计内存；8192、8 核、8 GiB 及以上优先标准档，其余用轻量档。缺少核数或内存提示按 4 估算。仅为启发式选择，不代表帧率保证。检测不通过、锁定或存档告警优先经典模式。加载超时 25 秒、脚本错误或最终加载失败回退；Esc 退出自动入口到首页，手动打开则返回原页。环境变量 `BAI_CLASSIC_START=1` 可强制经典启动。

- 标准档：默认 `academy.glb`，七岛全景，184,675 三角面；靠近六座建筑会请求对应 `*-near.glb`。
- 轻量档：`lite.glb`，94,610 三角面，距入口 17 米内按需加载一处近景，离开至 23 米后释放，实时阴影关闭。
- 画质选择和当前加载失败时不会改动学习存档。
- V1.0.3：默认高空下降至出生点，可跳过；系统减少动态效果时直接进入角色模式。WASD 相对镜头行走，Shift 奔跑，空格跳跃，拖动环视，滚轮调距。C 切换常服与西装，V 切换第一/第三人称。开场中按 V 选择落地视角。下方预设进入航拍（WASD、Q/E、拖动、右键平移），点「返回角色」恢复。
- `avatar.mjs` 使用程序化关节、双段腿部逆运动学和共用步态。`solid.mjs` 用 V0.8 的 `Collision.glb` 检测坡道与观景台，使用 `solid.bin` 检测岛面和建筑。胶囊体分段移动、贴墙滑动，脚下多点探测防止越界。碰撞层不随画质切换，镜头另检测可见网格遮挡。服装和位置仅在本次浏览中保留。
- 建筑入口节点保留为 glTF 节点名：`PORTAL_tree`、`PORTAL_library`、`PORTAL_garden`、`PORTAL_court`、`PORTAL_home`、`PORTAL_arena`、`PORTAL_lab`，用于镜头定位与建筑交互；另读取 `LIB_*` 和 `USE_*` 节点。

## 资源与数据边界

三维世界是现有学习平台的展示层。它不连接 MySQL，不写 `Store`，不修改星数、复习记录、战绩或路线进度。下一阶段接入建筑交互时，使用入口 ID 映射已有模块；建筑自身不成为第二份数据源。

## 复现构建

在有 Blender 的机器上从 V0.9.5 工程提取 raw 分组，之后用 Node 生成 GLB：

```text
# 从仓库根目录运行（Git Bash，Blender 加入 PATH）
npm ci --prefix tools/academy
blender -b D:/Astudy/SkyAcademy09/Final/V0.9.5/V0.9.5-home.blend --python-exit-code 1 -P tools/academy/extract.py -- "$PWD/tools/academy"
node tools/academy/pack.mjs ../../assets/world
# 保留 V0.8 的 assets/world/Collision.glb，以下命令重建建筑代理和角色部件
node tools/academy/bake-solid.mjs tools/academy assets/world/solid.bin
blender -b --factory-startup -P tools/academy/tailor.py -- "$PWD/tools/academy"
node tools/academy/check-solid.mjs
tools/academy/node_modules/.bin/esbuild tools/academy/view.mjs --bundle --minify --outfile=assets/world/view.min.js
```

构建脚本会输出 `budget.json`，低面数资产只保留体验所需几何；原始高精度工程不被覆盖。

## 验证

```text
npm run lint
npm run test:unit
node test/run-suite.js --only world
node test/run-suite.js --only modules
```

`test/e2e-world.js` 逐项验证：世界加载、标准/轻量切换、七个区域导航、关闭回大厅、路由离开销毁、共享 profile 未改变。另测开场、换装、转向、起停、跳跃与双视角。碰撞验证另见 `check-solid.mjs`；仅覆盖主路和部分障碍。小装饰面被过滤，桥边通过支撑范围限行，不是逐根栏杆的物理模拟。
