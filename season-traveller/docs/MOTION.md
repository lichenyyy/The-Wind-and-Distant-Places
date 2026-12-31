# 四季旅人 · 动作与停留实录

## 0.19.5 · [月桥](seven/README.md#月桥)

时屿开口后留出 0.65 秒，待玩家选好再换镜。靠近和伸手随拖动推进，允许往回拖，经过目标后停在最终姿态。并肩时两人有各自的呼吸、眨眼和说话节奏。握手时单切到手部，避免和背包带上的手同时出现。

船头的位置从确认那一刻的指针读数接续。月光取自丰收夜市原画，逐行切开，水纹以不同速度推开左右两半。分开后保留这一帧的构图，玩家按 E 才让船驶出画面。减少动态时保留两个独立的静止构图。回到地图后，小船从桥下周期性通过。

在游戏目录执行 `WIND_BATCH=1 python tests/moon.py`。实拍取自输出目录 moon 下的 together.jpg、wake.jpg 和 whole.jpg，画布 1920×1080，浏览器视口 1280×720。另测 844×390 横屏触控。测试时钟每秒 20 次，不能用于帧率测量。

## 0.19.4 · 等你先迈步

[冰瀑谷牵手实录](seven/holding.mp4) · [雪栏](seven/drawing.jpg) · [牵手近景](seven/clasp.jpg) · [靠肩近景](seven/lean.jpg)

停着时，两只手留在较高的位置。累计走过 46 个场景单位后才降到身侧，松手后再次牵起会重新等第一步。两人共用一个随步伐起伏的握点。握点先经舞台变换转入绘图缓冲区，再用各自肩部的逆变换求解肘角和前臂角。寻枝的手从背包后方伸出，时屿空着的手减少前摆。换边时给彼此让出纵深，两人重新落脚才再伸手。连续短折返时，时屿可短暂提速，追近后再减速。

在游戏目录录制时使用 1080p 画布，以每秒 20 次回调推进游戏，逐帧截取两人中点附近的 480×270 区域。编码时统一放大两倍，无补帧和配音。录制所用固定时钟不能当作帧率测试。

```sh
WIND_FILM=1 npm run test:hands
ffmpeg -framerate 20 -i test-output/hands/%04d.png -vf scale=960:540:flags=lanczos,format=yuv420p -c:v libx264 -threads 2 -crf 17 -movflags +faststart test-output/holding.mp4
```

## 0.13.1 · 招牌四幕

[带对白的实拍](views/fish-scenes.webp) · [画册样张](views/fish-album.webp)

运行 `python tests/record_sign.py`。脚本从四个对应进度的存档入场，按 Q 开始，再按 E 切到相关对白。以 24 FPS 从游戏画布直接采样，每岸 96 帧，不含操作界面和声音。依次展示纸样、尾轴、铜铃和鱼灯。以下命令将默认输出目录的实拍帧合并为 16 秒视频。

```sh
ffmpeg -framerate 24 -i test-output/sign-film/%04d.jpg -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart -an test-output/fish-journey.mp4
```

## 0.11.0 · 寻枝的四季近照

独行时走到喜欢的地方，按 P 冻结动作，再按 C 将寻枝放进画面。朝向前方的一侧会多留一些空间。拖动可以调整位置，按空格保存照片，按 0 回到原景。以下四张图是 tests/portraits.py 在 1080p 下用上述操作导出的照片，转换为 WebP 供预览。

| 春谷 · 湖滨小路 | 夏屿 · 阵雨 |
| --- | --- |
| ![寻枝在湖边经过两只蝴蝶](views/portraits/road.webp) | ![寻枝冒雨跑过船坞](views/portraits/summer.webp) |
| 秋穗原 · 石墙 | 冬灯岭 · 雪地 |
| ![石墙旁的落叶](views/portraits/autumn.webp) | ![雪地上的脚印](views/portraits/winter.webp) |

## 0.10.6 · 走跑、收脚、转身

[四季双人实录](motion/four-walk.mp4) 每格取自游戏 1080p 画布，左上春谷、右上夏屿、左下秋穗原、右下冬灯岭。每岸 288 帧。先走，按住 Shift 加速，松开 Shift，再换方向追赶和站定。

[寻枝动作对照](motion/stride-106.mp4) 左侧为 5b4fd7a，右侧为本次修改。按下方相同时间表操作。相同的 570 帧中，人物位置、朝向和镜头坐标逐帧一致。放慢播放可以对照衣袖、裙褶、支撑脚和转身。经过正面时加入斜侧脸，取自同一张角色图集中的坐姿。侧面、斜侧面、正面仍是分段绘稿。

两段实录均静音。用 tests/record.py 与 tests/record_four.py 在浏览器中通过键盘操作，固定时钟按每秒 60 帧采样。画面截取旅人周围区域。设备实际帧率需另行测量。

## 早期春谷记录

[打开走跑对比影片](motion/stride.mp4)　·　[打开互动影片](motion/visits.mp4)　·　[操作说明](../README.md)　·　[测试数据](TESTS.md)

私有仓库需登录才能查看。若 GitHub 未提供内嵌播放，下载 MP4，或在游戏目录构建并运行 `npm run preview`，访问本地预览的 `/stride.mp4` 和 `/visits.mp4`。两段影片均为无声画面记录。进入游戏后按任意方向键开启环境音和音乐。

## 走跑对比

左侧为试玩版 [187e2ff](https://github.com/lichenyyy/The-Wind-and-Distant-Places/commit/187e2ffcd1109c523d3f2fde684603707fec28c7)，右侧为修正后 [e6ee7c2](https://github.com/lichenyyy/The-Wind-and-Distant-Places/commit/e6ee7c296a1ebf63d08630c707d31f0434a597ee)。两侧以相同输入从出生点出发，逐帧核对了水平位置与步态相位。各取旅人周围 260×174 像素的画面，放大两倍并排播放。[更早的 38942ee 与 187e2ff 对比](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/187e2ffcd1109c523d3f2fde684603707fec28c7/season-traveller/docs/MOTION.md)仍在历史提交中。

| 片内时间 | 看哪里 |
|---|---|
| 0 至 2.42 秒 | 由静止开始走。观察手臂与对侧腿前摆、两只脚轮流着地 |
| 2.42 至 5.17 秒 | 按下 Shift，连续奔跑。留意支撑、蹬离、腾空、落脚，以及头部和背包的高度 |
| 5.17 至 6.03 秒 | 松开 Shift，回到步行 |
| 6.03 至 7.70 秒 | 刹停、经正面转身、向左走跑 |
| 7.70 至 9.50 秒 | 再次停止，转回右侧走几步后站定 |

重点看脚跟落地、支撑脚经过腰部下方和后脚离地时的姿势。本次收回前脚，调整髋部高度和膝盖弯曲幅度，裙摆按两膝的相对位置连续过渡。起停和方向切换沿用原时序。转向、坐下和背身仍有短暂的绘稿混合，暂停逐帧检查时可能看见两幅轮廓。

## 春谷沿途

| 片内时间 | 体验 |
|---|---|
| 约 0 秒 | 在湖边长椅坐下，停一会儿再起身 |
| 约 8 秒 | 到绳栏边扶帽看山，切进摄影模式再返回 |
| 约 14 秒 | 在花店门前和铃姨说话，接过芍药，别在背包上 |
| 约 20 秒 | 从花店沿街跑到车站，经过两座建筑交接处 |
| 约 23 秒 | 按 E 进入临湖站台，等湖光号从左侧入画、完整停靠和驶离 |
| 约 39 秒 | 在红邮筒旁切换明信片，寄出湖滨的留言 |
| 约 45 秒 | 坐上站台长椅，最后翻开手账核对记录 |

| 湖边长椅 | 湖滨远眺 |
|---|---|
| ![长椅](motion/bench.webp) | ![观湖](motion/lake.webp) |
| **花店递花** | **车站停靠** |
| ![递花](motion/shop.webp) | ![列车](motion/station.webp) |
| **红邮筒** | **旅行手账** |
| ![投递](motion/mail.webp) | ![手账](motion/journal.webp) |

| 街巷与车站交界 | 站台长椅 |
|---|---|
| ![街面和路边房屋](motion/town.webp) | ![木椅两侧和坐下后的旅人](motion/platform.webp) |

## 取帧方式

用 Chromium 执行游戏自身的绘制回调和键盘输入。固定每次回调时间间隔为 1/60 秒以保留连续画面，走跑影片保存每一帧，共 570 帧。互动影片每三次绘制截取一次含操作提示的完整页面，缩至 1024×576 存储，共 1039 帧、51.95 秒。前半段略过部分赶路，离开花店之后保留连续画面和完整的进站、停靠与离站过程。无插帧。影片的播放帧率由采样决定。性能报告使用浏览器正常时钟，独立于取帧过程。

已安装 Playwright 时，在游戏目录执行 `python tests/record.py`，输出到 `test-output/stride`，含每帧输入后状态的 JSON。将 WIND_ROOT 指向从 187e2ff 导出的游戏目录并修改 WIND_TEST_OUT 可以录制基线，工作区无需切换分支。两次都应在默认 720p 运行。

录制互动用 `python tests/visits.py`，默认将逐帧 JPEG 写入 `test-output/visits`，可用 WIND_TEST_OUT 另选空目录。按 20 FPS 编码，片中按键为实际游戏界面。
