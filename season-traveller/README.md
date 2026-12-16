# 风与远方 · 四季旅人

**春日山谷　｜　阶段 B · 首区验收候选**

![春谷长椅小憩实拍](docs/motion/bench.webp)

沿樱花小路走到能看见帆船的长椅，再经过街角的面包店，抵达挂着钟的乡间车站。当前版本只开放这一段步道。可以坐在长椅上歇脚，在湖边望向雪山，和花店的铃姨说两句话，再到站台等一班湖光号。列车仅在本站停靠。

[动作与互动实录](docs/MOTION.md) · [五处实拍对照](docs/REVIEW.md) · [运行测试和性能](docs/TESTS.md) · [美术规范](docs/ART_DIRECTION.md) · [进度与接续](PROGRESS.md) · [资源许可](ASSET_LICENSES.md)

## 运行

Windows 11 建议用近期 Edge 或 Chrome。克隆现有开发分支之后，在游戏目录执行以下命令。已在仓库内时从第二行开始。需要 Node.js 18 或以上。无第三方运行时依赖。

```powershell
git clone --branch develop/2.5d-rebuild --single-branch https://github.com/lichenyyy/The-Wind-and-Distant-Places.git
cd The-Wind-and-Distant-Places/season-traveller
npm start
```

打开 <http://127.0.0.1:3000/>。已有 Python 3 时也可在同一目录执行 `python -m http.server 3000 --bind 127.0.0.1`。仓库根目录的旧版命令仍指向以前的 3D 工程。

## 随身副本

```powershell
npm run build
npm run preview
```

先停掉同端口的开发服务器。打开同一地址，在暂停菜单选择「保存离线版」，或访问 <http://127.0.0.1:3000/offline.html> 下载。也可直接复制构建生成的 `dist/index.html`。图像、两条声音轨道、脚本、许可说明均已内嵌，无需外部服务。浏览器对本地文件的存储、下载和打开权限不同，推荐 HTTP 运行。云端已验证单文件在断网拦截环境中的完整流程，受管浏览器禁止 file 导航，尚未在 Windows 双击验证。

## 操作

| 键位 | 作用 |
| --- | --- |
| A / D 或 ← / → | 左右漫步，按住 Shift 奔跑 |
| E | 按附近提示记录明信片或停留，在花店再次按 E 接花 |
| 邮筒旁 | E 预览，Q 换一张，E 投入邮筒。只在本地模拟，手账保留原卡及留言 |
| J | 翻开或合上旅行手账，点选已获得的明信片看图 |
| 互动中 | 空格暂停，Esc 或按住方向键离开。摄影和手账打开时先按 Esc 返回互动 |
| P | 冻结取景，空格导出当前分辨率的无界面 PNG |
| Esc | 退出摄影或暂停，查看最近帧率，切换分辨率、调音、回到起点 |

第一次游玩可以在起点按 E 留下樱花道路明信片。向右走，看到能望见白帆的长椅时停下，按 E 坐一会儿。起身后向右走到绳栏边看湖。街角的绿色花店可以领一枝芍药。继续到车站钟楼下，按 E 到临湖站台候车。湖光号从左侧进站，停稳后按 P 可以拍到整节车厢。按 Esc 回到街上，再往右依次是红邮筒和廊下的木长椅。起点往左也有一张长椅。

点击右上角手账、相机和暂停图标也能操作。首次按键或点击才会播放声音。位置、画质、明信片、手账和音量保存在当前浏览器的站点存储。地址、端口或浏览器改变时存档相互独立。回到起点保留手账。读档时回到自由行走状态，途中动画不会自动重播。

## 项目与权限

- `src/game.js` 负责加载、镜头、移动、存档、互动与导出。沿用原来的存档键，兼容旧版车站名称。
- `src/spring.js` 负责视差、布局、图层缓存、动植物与粒子，`src/traveller.js` 负责连续步态和姿势，`src/journey.js` 负责地点互动与列车，`src/sound.js` 管理音频，`src/style.css` 管理界面。
- `assets/art/spring/` 和 `assets/audio/` 是运行资源。旧 18 张图留在父目录供复查。当前构建不加载它们。
- `tools/` 使用 Node 内置库。测试使用 Python Playwright，复测见 [TESTS](docs/TESTS.md)。
- [来源与权利边界](ASSET_LICENSES.md)和[外部筛选过程](ASSET_DOWNLOAD_LIST.md)须一同检查。两项第三方声音为 CC0。私有开发版没有为生成插画或整体代码擅自授予新的公开许可。
