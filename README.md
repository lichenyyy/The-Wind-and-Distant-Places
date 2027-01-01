# 风与远方 · 四季旅人

**七日旅行 · 0.19.7**　寻枝攒了十二张没有地址的明信片。十八岁生日，她从春谷出发，想把它们亲手交给时屿。

![雪夜灯街的橱窗，时屿对着玻璃试着挥手](season-traveller/docs/seven/window-wave.jpg)

到了第六天，寻枝坚持要从半条街外，重新走来赴约。茶铺的玻璃里有个少年在练习挥手。等她真的走到他面前，他只说了一声「嗨」。

[灯街的第一次约会](season-traveller/docs/seven/README.md#雪夜灯街) · [开始游戏](season-traveller/README.md) · [四岸实拍与录屏](season-traveller/docs/seven/README.md) · [第五天的水车坊](season-traveller/docs/seven/README.md#银杏水车坊) · [开发进度](season-traveller/PROGRESS.md) · [运行测试](season-traveller/docs/TESTS.md) · [美术与音乐许可](season-traveller/ASSET_LICENSES.md)

在本分支 `develop/2.5d-rebuild` 使用 Node.js 18 或更新版本。

```sh
cd season-traveller
npm start
```

用浏览器打开 <http://127.0.0.1:3000/>。按 **A / D** 或方向键走动，**Shift** 跑，**E** 互动。按 **J** 给下一段路选好目标，再按 **G** 跟随路标。要带走单文件版，在同一目录运行 `npm run build`，打开 `dist/index.html`。换设备或版本前可以按 **Esc** 导出存档。

| 月桥 · 第七张卡 | 银杏水车坊 · 等一封信 |
| --- | --- |
| ![并排摊开的手](season-traveller/docs/seven/beside.jpg) | ![时屿写信时的桌边](season-traveller/docs/seven/wait-letter.jpg) |

---

## 以下保留旧版 3D 分支的历史说明

正式开发已转入 [Unreal Engine 5.5 源工程](UE5/README.md)。保留初始提交、网页版历史和独立的 UE5 目录。当前里程碑完成源场景制作与导入工具，**仍需在装有 UE 5.5 的 Windows 电脑上首次编译、生成地图并完成实机验收**。目前没有可直接运行的 UE 游戏包。

- [安装要求、启动与操作](UE5/README.md) · [源模型布景检查图](UE5/Review/README.md) · [外部资产台账](ASSET_LICENSES.md) · [开发进度](PROGRESS.md)
- 本地准备好 UE 5.5 和 C++ 工具链后，在仓库根目录的 PowerShell 中运行下方命令。若引擎安装路径不同，请参考启动说明中的 `-EngineRoot`。

```powershell
powershell.exe -NoProfile -File .\UE5\Launch.ps1 -Mode Editor
```

旧版封存在 `web-before-ue5`，最初的可玩基线为 `valley-phase1`。下方保留网页版帮助，封面及相关测试记录仅适用于 Three.js 版本。UE5 离线备份请使用 `python UE5/Tools/package_source.py`。

---

## 历史版本 · 樱风山谷（Web）

第一块可以连续步行的区域。沿樱花坡道下行，左转穿过林地就能到钟楼。右侧第二条小径伸向湖岸栈桥，沿岸继续可绕到北岸牧场和望雪岭。地图上的六处地点也可以直接前往。雪山是空间远景，湖面供观赏，房屋目前只开放室外。

![山谷实景](assets/cover.jpg)

## 直接游玩网页版

从 GitHub 克隆或下载的源码需要先构建。在项目根目录依次运行 `npm ci`、`npm run build` 和 `npm start`，然后访问 [本地游戏](http://localhost:3000/)。开发环境和测试步骤见[继续开发](#继续开发)。

完整包解压后，打开 WindValley 里的 `dist/index.html`。若下载了单文件版，打开 `WindValley.html` 即可。建议用支持 WebGL 2 且开启硬件加速的桌面浏览器，横屏效果最好。游戏内的程序纹理、云层、声音合成和 Three.js 均在文件中，不用登录或配置密钥。默认静音，点右上角扬声器开启。

若浏览器管理策略禁止打开本地 HTML，可以在 WindValley 目录运行以下任一命令，用浏览器访问 `http://localhost:3000/`。第一条只需要 Node.js，第二条只需要 Python 3。两条均使用已有构建产物。

```sh
node serve.mjs
```

```sh
python -m http.server 3000 --directory dist --bind 127.0.0.1
```

## 操作

| 功能 | 操作 |
| --- | --- |
| 行走与奔跑 | WASD 行走，按住 Shift 奔跑。触控设备用左下摇杆，推远可跑 |
| 环顾 | 按住鼠标拖动，或用方向键。也可双击画面锁定鼠标，Esc 释放。触控设备滑动画面 |
| 休息 | 靠近长椅按 E，或点击提示。按 E 或移动起身 |
| 时间与天气 | T 或左上角地点标志。可冻结时刻，调节时间，切换晴朗、多云、薄雾和细雨 |
| 地图 | M 打开。选择地名后点“前往”。地图显示玩家位置和方向 |
| 自由摄影 | C 进入或退出。WASD 移动，Q 降低，E 升高，滚轮变焦。可切换构图线与滤镜 |
| 留影 | 摄影时按空格或点击快门，再点“保存照片”。如下载受限，右键或长按图片另存 |
| 隐藏界面 | H 隐藏或恢复。摄影时仍可按空格。触屏由眼睛图标恢复 |
| 设置 | P 或 Esc 暂停，调画质、镜头灵敏度、步行起伏和音量。F 尝试切换全屏 |

一次日夜循环约 36 分钟。摄影期间自动时间暂停，退出摄影会回到进入前的位置。键鼠灵敏度、画质和音量等偏好在浏览器允许时保存在本地。步行位置随本次游玩保留，刷新后从坡道重新出发。

## 继续开发

先阅读项目中的 AGENTS.md、PROGRESS.md，核对当前 Git 分支、最近提交和未提交的修改。这个项目已经存在，请在此基础上继续。

```sh
git status --short --branch
git log -5 --oneline
```

源码使用 JavaScript 模块。测试环境为 Node.js 24、npm、Three.js 0.180.0、esbuild 0.25.11。首次开发或缺少依赖时运行 `npm ci`。构建和运行命令如下。

```sh
npm test
npm run build
npm start
```

访问 `http://localhost:3000/`。服务使用 3000 端口，可通过 PORT 环境变量变更。修改源码后重新构建并刷新即可。项目使用固定的随机种子，已有云纹理可以直接复用。日常开发不需要编译 clouds.cpp。如何复测见 [TESTS.md](TESTS.md)。

| 路径 | 用途 |
| --- | --- |
| PROGRESS.md、AGENTS.md | 版本进度和续开发约定 |
| src/land.js、src/terrain.js | 地形高度、湖岸、道路、地点、碰撞和山脉 |
| src/geometry.js、src/town.js、src/nature.js | 空间分块、建筑、树木、栈桥和其他静态几何 |
| src/paint.js、src/shaders.js、src/render.js | 程序纹理、光照、天空、阴影和镜像反射 |
| src/player.js、src/life.js、src/sound.js | 控制器、飞鸟、花瓣、雨、路灯与声音 |
| index.html、src/main.js、src/ui.js、src/style.css | 运行入口、时间、摄影导出、设置、地图和界面 |
| assets、clouds.cpp | 云层光照纹理、游戏实拍加载图和云纹理生成程序 |
| test、checks | Node 测试及可选的 Playwright 浏览器回归 |
| build.mjs、serve.mjs、guide.html、tools/package.py | 单文件构建、静态服务、下载页与发布打包 |
| dist | 可以重新生成的产物。Git 管理的是源码 |

## 版本保护和恢复

- 每个里程碑先写入项目和 PROGRESS.md，再执行测试、提交 Git。中断前即使尚未完成，也应把中断点和下一步写清楚，保存阶段性提交。不要把唯一副本留在临时预览里。
- 在单独检出的 `web-before-ue5` 根目录运行 `python tools/package.py` 可重新构建并在 dist 下生成 WindValley.zip，包含可玩版、已提交的源码、可用的 Git 工作副本以及独立的 history.bundle。脚本会在临时目录检查解压结果、执行 git fsck 并从 bundle 试恢复。发布前应完成当前阶段的提交。复用旧包之前先比较其版本，保留较新的工作。
- 解压后若 `git status` 正常，直接在 WindValley 内接着做。只有当解压工具丢失了隐藏的 .git 目录，或原仓库已丢失时，才需要在 history.bundle 旁使用下面的命令恢复到新的空目录。请勿覆盖原有文件。

```sh
git clone history.bundle WindValley-restored
cd WindValley-restored
git status --short --branch
git log -5 --oneline
```

项目源码和提交历史保存在 [GitHub 私有仓库](https://github.com/lichenyyy/The-Wind-and-Distant-Places) 的 `main` 分支。云端预览和工作区的保留时间取决于运行环境。完整 ZIP 可作为独立副本，未来的开发应保留每次最新的工程包。

## 资源与许可

Three.js 来自 [threejs.org](https://threejs.org/) 和 npm 包 three，采用 MIT 许可。构建工具 esbuild 来自 [esbuild.github.io](https://esbuild.github.io/)，采用 MIT 许可。许可文本见 licenses。树皮、屋瓦、灰泥、石材和路面取自 Poly Haven，详见 [CC0 资源清单](licenses/PolyHaven.md)。其余地形、场景模型、云层纹理、植物图集、图标和音频均由项目代码生成。封面来自游戏实拍，字体使用浏览器可用的本地字体。未使用商业游戏资产、外链图床或音频服务。
