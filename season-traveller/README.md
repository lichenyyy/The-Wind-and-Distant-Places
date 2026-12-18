# 风与远方 · 四季旅人

## 序章　今天，去往远方 · 0.5.8

跟寻枝一起收拾十二张未寄出的明信片，走过樱花路，到临湖站台与时屿重逢，再一起登上山坡。当前可走春谷主路、樱花林、山坡、湖滨广场和南岸旧码头。

[春谷实录](docs/MOTION.md) · [地图与步道长度](docs/WORLD_MAP.md) · [旧版路线（含剧透）](docs/SPRING_CHAPTER.md) · [全四章设定（含结局剧透）](docs/STORY_BIBLE.md) · [测试](docs/TESTS.md) · [进度](PROGRESS.md) · [许可](ASSET_LICENSES.md)

樱花林入口移到垂樱右侧的小径，旧码头、湖滨广场和栈桥捷径按新版地图排列。走到路牌旁按 E 可换道。

### 先走一走

- 在「倚栏看湖」「远望四季湖」或「栈桥听水」停稳后，按 V 或点「第一视角」。用左右方向键、画面下方按钮或拖动画面环顾。湖面、风中花瓣与纸船随时间移动。时屿与你同行时，一直看向右边能看到他的侧脸。按 P 进入摄影，空格保存 1920 × 1080 照片。按 Esc 返回原观景位置。
- 在「停步看花」按 E 停稳，每次都会弹出春谷题诗。在「倚栏看湖」停稳，每次都会弹出四季湖题诗。两首诗各收录一次，按 J 在手账的「沿途小记」回读。

- 新旅程按键或轻触开始。序章 **E** 下一句，空格暂停，**F** 跳过。片头按钮可开关寻枝的普通话合成配音（百炼 Qwen-Audio-3.1-TTS-Plus）。游戏内按 Esc 可单独调节配音音量。在昨夜镜头按 **E** 唤风。继续旧档可在 **J** 手账中选择「重看序章」。[片段与配音](docs/PROLOGUE.md)
- 出生处按 **E** 翻看未寄出的明信片，或沿樱花路向右前往钟楼。**A / D** 或左右方向键移动，按住 **Shift** 跑。也可按住画面左右两侧移动，靠近边缘时奔跑。横屏与键盘体验最佳。
- **E** 停留、看景或进入路牌标出的支路。花店等寻枝停下后再按一次 E 接花。字幕会随时间推进，E 读下一句，F 跳过，Esc 或方向键退出。在站台先等车停稳。老许指路后，可按 Q 替铃姨捎花。
- **J** 翻开手账。右页有下一步提示与可展开的对白，左页收集明信片和最近六次导出的照片缩略图。**M** 展开地图，Q 或左右键切换春谷与四季湖。Esc 逐层收起。
- 重逢后离开站台，按 **C** 或点「时屿跟随」。再次按 C 让他等候。即使在另一张地图也能重新邀请，等候位置可在地图查看。
- **P** 冻结取景，空格保存无界面 PNG。互动中空格暂停。自由行走时按 Esc 调节音量、静音、画质或返回起点。邮筒按 E 预览、Q 换片、E 投递。投递只在本机模拟。
- 本版可走春谷主路与四条新支路。湖光号完成到站和离站演出。夏屿、秋穗原、冬灯岭在世界地图中可见，尚未开放。章末可继续漫步、回访、拍照。

### 本地运行

推荐近期 Chrome 或 Edge，默认 720p。下载安装 Node.js 18 或更新版本后，在仓库外执行下面的命令。已有开发分支时直接进入 season-traveller 运行 npm start。

```powershell
git clone --branch develop/2.5d-rebuild --single-branch https://github.com/lichenyyy/The-Wind-and-Distant-Places.git
cd The-Wind-and-Distant-Places/season-traveller
npm start
```

在浏览器打开 <http://127.0.0.1:3000/>。无 npm 运行依赖。首次按键或点击开启音频。音量、画质、路线、等候地点、手账和剧情进度保存在浏览器本地。浏览器、地址或端口改变时存档可能不同。关闭时未完成的段落可在原地重新触发，已完成的纪念品不会重复发放。

### 儿时动作

启动本地开发版后打开 [六岁那年](http://127.0.0.1:3000/childhood.html)。选择站立、散步、奔跑、招手、点头，点「暂停」可核对姿势。预览和春谷存档相互独立。

`src/childhood.js` 的 `Childhood.draw(ctx, image, name, pose)` 接收已载入的 childhood.webp、角色名 xunzhi 或 shiyu 及动作参数。x、y 为足底中心，height 为站立高度，face 取 1 或 −1，time 为动作秒数，distance 为已走距离，与 height 使用同一世界单位。action 取 idle、walk、run、wave 或 nod。

### 离线携带

在游戏目录运行，先关闭同端口的开发服务器。

```powershell
npm run build
npm run preview
```

在暂停面板选择「保存离线版」，或下载 <http://127.0.0.1:3000/offline.html>。也可复制 dist/index.html。图像、音频、代码和许可说明均内嵌。浏览器可能限制直接打开本地网页或存储，遇到限制请用上面的本地 HTTP 方式。影片单独提供，不进游戏包。

### 开发接续

- src/chapter.js 管区域入口、迁移、对白与条件。src/atlas.js 绘制地图。src/paths.js 负责新场景。src/company.js 负责同行、修船和新增人物。
- src/game.js 管输入、存储、镜头、事件和面板。src/journey.js 管停留与列车。src/spring.js 合成场景和缓存。src/traveller.js 驱动寻枝。src/sound.js 管音频。旧 3D 工程在仓库根目录保留。
- npm test、npm run measure 使用 Python Playwright，配置见 [复测命令](docs/TESTS.md#复测命令)。生成素材与第三方许可见 [资源登记](ASSET_LICENSES.md)。
