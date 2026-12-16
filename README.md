# 风与远方 · 四季旅人

《风与远方 · 四季旅人》是一款 **2.5D 横向漫步**网页游戏。场景用 Canvas 2D 绘制，远山、湖面、街屋与近处的樱枝以不同速度随镜头移动，形成视差。

当前试玩开放首区 **春日山谷**，处于阶段 B 验收。沿樱花小路走到湖滨，在长椅歇脚，经过街巷和花店，再到临湖站台看湖光号进站。旅途中可以记录明信片、翻看旅行手账，也可以拍下无界面的照片。湖光号目前仅在本站停靠。

[新版游戏说明](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/README.md) · [五处游戏实拍](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/docs/REVIEW.md) · [动作与互动实录](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/docs/MOTION.md)

## 本地试玩

2.5D 源码位于 [`develop/2.5d-rebuild` 分支的 `season-traveller/` 目录](https://github.com/lichenyyy/The-Wind-and-Distant-Places/tree/develop/2.5d-rebuild/season-traveller)。使用 Node.js 18 或更高版本，无需安装第三方运行依赖。

```sh
git clone --branch develop/2.5d-rebuild --single-branch https://github.com/lichenyyy/The-Wind-and-Distant-Places.git
cd The-Wind-and-Distant-Places/season-traveller
npm start
```

用浏览器打开 <http://127.0.0.1:3000/>。

## 操作

| 按键 | 功能 |
| --- | --- |
| A / D 或 ← / → | 左右漫步，按住 Shift 奔跑 |
| E | 根据附近提示记录明信片、休息、交谈或进入站台 |
| 邮筒旁 E / Q | E 预览明信片，Q 换片，再按 E 投递 |
| J | 打开或合上旅行手账 |
| P，随后按空格 | 进入摄影模式，导出无界面 PNG |
| Esc | 退出摄影或当前互动，或打开暂停菜单 |

## 离线版

在 `season-traveller/` 目录运行 `npm run build`，生成包含画面与音频的单文件 `dist/index.html`。停止开发服务器后，运行 `npm run preview`，可在同一地址预览，也可从暂停菜单保存离线版。

## 开发资料

[开发进度](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/PROGRESS.md) · [测试与性能记录](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/docs/TESTS.md) · [资源许可](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/develop/2.5d-rebuild/season-traveller/ASSET_LICENSES.md)

## 历史版本

早期 Three.js 网页版和 Unreal Engine 5.5 原型的说明见 [3D 原型归档](https://github.com/lichenyyy/The-Wind-and-Distant-Places/blob/archive/3d-prototype/README.md)。
