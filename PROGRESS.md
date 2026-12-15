# 风与远方 · 樱风山谷

本目录是项目根目录。首次开发环境中的位置为 /workspace/valley。恢复时先读 AGENTS.md 和本文件，检查 git status --short --branch 和 git log -5 --oneline。按下方进度往前做，保留未提交的工作。各阶段的版本号可用 git log --oneline -- PROGRESS.md 查询。

## 当前范围

只做一座连贯的春季山谷。优先保证樱花林、湖岸、欧式小镇、远山的可见层次和自由步行体验。其他区域、列车、NPC 暂缓。

## 阶段记录

### 01 · 工程与场景基础
- 原工作区没有可用仓库。已保留现有文件，在游戏项目内建立独立 Git 版本库。Node 24、Three.js 0.180、esbuild 已就绪。
- src/land.js 统一了地形、湖岸、样条路线、六处地点和碰撞数据。src/geometry.js 负责几何批处理。src/paint.js 与 src/shaders.js 负责程序纹理、天空、材质和水面。
- clouds.cpp 已运行并生成 assets/sky.webp。已查看云层通道图。纹理已入库，常规构建无需重算。JavaScript 已做语法检查，尚未集成渲染。

## 下次起点
阶段 02 连接渲染器，建造山脉、林地和小镇，检查实景。之后制作步行与摄影、音景和界面，最后测试并打包。不要重新生成已有云图。
