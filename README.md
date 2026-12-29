# 风与远方 · 四季旅人

**当前试玩版 0.14.0「花落听风」**

《风与远方 · 四季旅人》是一款 2.5D 横向漫步网页游戏。跟着寻枝从春谷出发，在临湖站台与时屿重逢，再走过夏屿的船坞、秋穗原的麦田和冬灯岭的雪夜灯街。一路可以寄明信片、翻手账、观察小动物，也可以停下来和同行的人拍照。

![四季旅人实机画面，依次为春谷风邮渡口、夏屿流萤沙洲、秋穗原麦田小站和冬灯岭云上灯塔](https://raw.githubusercontent.com/lichenyyy/The-Wind-and-Distant-Places/develop/2.5d-rebuild/season-traveller/docs/views/moments.webp)

[本地试玩](#本地试玩) · [四岸地图与实拍](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/docs/SHORES.md) · [角色走跑实录](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/docs/motion/four-walk.mp4) · [开发日记](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/PROGRESS.md)

## 当前进展

- **四岸漫游。** 春谷、夏屿、秋穗原、冬灯岭均可探索。序章结束后按 **M** 打开行路图，再按 **1–4** 前往各岸，也可以沿环湖步道走一圈。
- **同行故事。** 在站台重逢后，按 **C** 与时屿同行。到手账的「小记」里找到《会打哈欠的鱼》，跟着路标在四岸完成招牌，在雪夜灯街拍下鱼灯合影。 [故事实拍](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/docs/views/fish-scenes.webp)
- **角色与风景。** 寻枝走跑变速、转身和停步时有连贯的动作，时屿会顺着她的目光看向小动物。四岸水面各有细节，春谷雏鸭跟游，冬灯岭有亮着舱灯的夜船。 [动作记录](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/docs/MOTION.md)
- **五首新配乐。** 春谷《花落听风》用钢琴和古琴留出静处，约 44 秒时箫声加入。夏屿是《白帆摇夏》，秋穗原是《麦田慢车》，冬灯岭是《雪灯未眠》，序章与四季湖共用《湖心微澜》。换岸时，新曲缓缓淡入。 [更新记录](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/CHANGELOG.md)

## 本地试玩

需要 Node.js 18 或更高版本。用下面的命令获取源码并启动，或先[下载开发分支源码 ZIP](https://github.com/lichenyyy/The-Wind-and-Distant-Places/archive/refs/heads/develop/2.5d-rebuild.zip)，解压后进入 `season-traveller/` 运行 `npm start`。

```sh
git clone --branch develop/2.5d-rebuild --single-branch https://github.com/lichenyyy/The-Wind-and-Distant-Places.git
cd The-Wind-and-Distant-Places/season-traveller
npm start
```

在 Chrome 或 Edge 打开 <http://127.0.0.1:3000/>。横屏时可用键盘或触屏操作。

| 按键 | 功能 |
| --- | --- |
| A / D 或 ← / →，Shift | 左右走，按住 Shift 奔跑 |
| E，F | 互动或继续对白，序章中可按 F 跳过 |
| M，1–4 | 打开地图，直达春、夏、秋、冬 |
| J，G | 打开手账，跟随选定的路标 |
| P，C，空格 | 进入摄影，在摄影模式下自动构图并保存照片 |
| Esc | 退出互动或暂停，查看当地曲名和调整音量 |

### 离线试玩

在 `season-traveller/` 目录执行 `npm run build`。生成的 `dist/index.html` 内含画面、音乐和配音，可直接复制到本地打开。也可关闭开发服务器，再运行 `npm run preview`，访问 <http://127.0.0.1:3000/>。换设备前可从暂停菜单导出存档，试玩时再载入。

## 开发资料

[游戏说明](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/README.md) · [源代码](https://github.com/lichenyyy/The-Wind-and-Distant-Places/tree/develop/2.5d-rebuild/season-traveller) · [测试记录](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/docs/TESTS.md) · [素材与许可](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/ASSET_LICENSES.md)

早期 Three.js 网页版和 Unreal Engine 5.5 原型见 [3D 原型归档](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/archive/3d-prototype/README.md)。
