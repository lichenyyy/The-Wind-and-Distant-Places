# 四季旅人 · 开发检查点 02（WIP）

日期：2026-12-16。父检查点 `15954219443c7b0b5215474473b4c583e2d8bcfd`。旧版基线 `304ec51ce0eeef2a50d9a28cdd0386a7e17a9437`，archive/3d-prototype 保留，main 不修改。新版仅在 develop/2.5d-rebuild 的 season-traveller 目录开发。

## 本次
- 生成原创手绘风格图像三张；实际裁切、去背景、压缩并整合 18 个 WebP，非直接显示游戏概念图。
- Canvas 独立渲染远景/草岸/植被与道具/道路/角色/前景/花瓣；有限粒子与视野裁剪；移动、奔跑、方向、5 帧角色、暂停、摄影、明信片、画质和异常存档回退。首区仍是技术+美术 WIP；车站方向是占位，不代表已建成车站。
- 两轮实机截图检查与修订。第一轮发现湖面被遮、树边浅色、草岸浮空；第二轮修正后复测。仍需要真实独立天空/山/湖/建筑、更多完整高清树形、无缝地面与角色动作。
- 外部素材待下载见 ASSET_DOWNLOAD_LIST.md，生成资源许可见 ASSET_LICENSES.md。

## 测试
`node --check` 检查内联 JavaScript；`WIND_OFFLINE=1 CHROMIUM_PATH=/usr/bin/chromium python tests/check.py` 进行离线测试（Python Playwright/Chromium 已安装）。第二轮：18/18 图片解码，无 pageerror、requestfailed；走跑、景点记录、暂停、720p/1080p、窗口切换、摄影 PNG（3,323,232 bytes）、模拟存档恢复、损坏存档回退均通过。首帧稳定后观测 58 FPS（720p），湖景截图 60 FPS，不是完整性能基准，也不代表 MateBook 结果。

HTTP 测试 `python tests/check.py` 在本容器因 net::ERR_BLOCKED_BY_ADMINISTRATOR 无法导航至本地 HTTP；未改变浏览器策略。离线模式将同样的 WebP 字节内嵌并使用内存存档替身，不代表真实 HTTP/浏览器持久化已通过。用户本地需复测。npm/素材下载 DNS 阻塞，无第三方音频入库。

## 下一步
1. 获取音频候选，试听并核验实际许可、文件后才导入；实现独立音乐/环境声/音量。
2. 继续生成真正独立高清树木、步道/石墙、车站和建筑、角色动作；增加湖面与云层独立动态。消除草岸接缝、重复树形、精灵低清问题。
3. 完成樱花路—湖滨—乡村车站的五个可玩视角、实景互动与至少两轮迭代，真机测性能。当前不具备首区验收条件，不扩图、不建 PR 或 Release、不合并或公开部署。

## 接续检查点 03 · 恢复版（Codex Cloud，2026-12-16）

开发分支基线 1595421。上传 ZIP 的 SHA-256 为 `f19f2cdff88f5dab2296e5d2ad2b3221eda02d5f181d96f8692c9e76f2de06b2`。29 项 CRC 正常，25 个工程文件已对照恢复，4 张旧测试图单留作对比。初始对比仅 index.html 与远端同名。旧工程不动。沿用生成记录，仅私有开发，未给生成输出另授开源许可。

使用系统 Chromium 156 和 Python Playwright 执行 `CHROMIUM_PATH=/usr/bin/chromium python tests/check.py`，本轮本地 HTTP 已通。18/18 WebP 解码、跑动、道路和湖滨明信片、暂停、两档画质、摄影导出 PNG（3,324,184 字节）、真实 localStorage 重载及坏档回退均通过，无页面异常和失败请求。原测试在 pagehide 自动保存之前写入坏档，重载时被覆盖。改为在新文档初始化时注入，游戏逻辑未变。npm 可下载。下一步在此版本上复拍五处、审查外部授权并升级首区美术。此记录之后以最新段落为准。

## 检查点 04 · 声音

恢复提交 `4feccad` 已推送并复核。将原页面脚本提取到 src/game.js，src/sound.js 单独管理两轨 CC0 本地音频，首次按键或点击后渐入，暂停降低音量，支持独立音量和静音。HTTP Chromium 实测两轨时间推进、静音、音量与存档，原回归仍通过。WIND_OFFLINE=1 已改为直接打开 file URL。下一步接入多层插画，复拍同一路线。

## 检查点 05 · 五处景别第一轮

沿用原 4000 × 720 世界、互动、相机、存档、摄影和两档画质。恢复旧版暂定车站卡片的名称映射。云端 HTTP 20 张图加载，五处实走实拍，回归通过。新版角色 18 帧。初拍问题为船和树枝重叠、草簇底边平直、老灯与花箱偏糊、FPS 条影响构图。下一步按实拍复调。此处 Chromium 受管，直接导航 file URL 报 ERR_BLOCKED_BY_ADMINISTRATOR，当前验证入口为本地 HTTP。
