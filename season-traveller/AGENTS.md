# 四季旅人 · 接续约定

## 第一章之后

- 当前目录包含春谷主路与四条支路。先读 docs/SPRING_CHAPTER.md、docs/WORLD_MAP.md；涉及真相时再读含完整剧透的 docs/STORY_BIBLE.md。地图只开放春谷。其他三岸只保留规划，等待春谷明确验收。
- 角色为寻枝与时屿。存档继续使用 wind.seasons.dev.v2，内容 version 3。沿用已得芍药、旧站名迁移、邮筒与声音设置。检查读档、取消、重复、自由探索和站台等候状态。
- src/chapter.js 是区域、入口和剧情表。改入口时核对 src/atlas.js 与 tests/routes.mjs。npm test 包括完整按键路径，另运行 WIND_ROOT=dist WIND_OFFLINE=1 npm test。录制见 docs/MOTION.md。
- 当前仓库为公开状态，仅本次已获得开发分支同步授权。不要改变仓库可见性、发布正式版本、开启 Pages 或改动 main 和 archive/3d-prototype。下方的旧分支位置以实际远端为准。

- 在现有仓库核对 `git status --short --branch`、`git log -5 --oneline` 和远端分支。保留未提交工作。开发范围为 `develop/2.5d-rebuild` 上的 `season-traveller/`。阅读 PROGRESS 最新段、README、docs/ART_DIRECTION 与 ASSET_LICENSES。
- 旧版 3D 归档在 304ec51。勿修改、合并、强推或删除原历史。未经所有者明确同意不公开、不启用 Pages、不发 Release、不推进后续场景。
- 当前为第一章春谷。先验证首次启动、樱花道路、湖滨、街巷与车站。修改后逐处复拍，检查遮挡、地面、图层接缝、角色步态与热切换。严禁用概念图替代实拍。保留可工作的画质、存档、明信片和无 UI 摄影。
- 优先改善同一条路线的构图。外部文件需逐项核实作者、修改权、仓库原文件再分发、商用和署名，登记实际修改和获取日期。按 ASSET_LICENSES 区分项目生成图、外部资源和代码。只提交核验过的运行素材和必要的实拍证据。不要提交下载缓存、原始候选、个人路径、密钥或 dist。
- 在该目录运行 `npm start`、`npm run build`、`npm test` 和 `npm run measure`。测试安装和环境变量见 docs/TESTS.md。更换美术时同步核对图层、测试计数、解码预算、首屏与单文件体积。720p 以稳定 30 FPS 为目标，1080p 需在集显实测。云端和笔记本分开记录。
- 重要节点验证后写入 PROGRESS、CHANGELOG 与相关文档，核对暂存区，再提交并同步开发分支，核实远端 SHA。若中断，保留明确的检查点及下一步。
