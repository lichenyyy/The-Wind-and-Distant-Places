# 源场景维护与历史恢复

启动游戏请先读[本机操作说明](../README.md)。完整的 99 份源文件已入库。以下步骤只在修改美术源文件或独立重建时使用。

## 从已有项目继续

先看根目录 AGENTS.md、PROGRESS.md，以及 Git 的状态和历史。保留他人的未提交修改。每完成一个阶段，记录真实测试、限制和下次起点再提交。未通过 UE 实机检查时请保留该状态。

```sh
git status --short --branch
git log -5 --oneline
git tag
```

已提交的工程可用 Python 3.10+ 和 Git 在干净的 main 工作区执行 `python UE5/Tools/package_source.py`。脚本在 dist 下按提交号创建 ZIP 和 SHA-256，包含源工程、历史包 history.bundle 和 RESTORE.txt。它会校验解压结果，从打包后的 bundle 克隆，核对提交和两个历史标签、运行 git fsck、重算源资产哈希。新手工制作的地图和资源需要先纳入提交才会进入包。

若原仓库已丢失，将离线包解压后，在包含 history.bundle 的目录将历史恢复到新的空路径。

```sh
git clone --branch main history.bundle WindValley-restored
cd WindValley-restored
git status --short --branch
git log -5 --oneline
```

克隆自 bundle 的 origin 是本地文件。要与已有 GitHub 仓库同步，确认仓库归属后使用以下命令获取远端状态，再核查分支差异。不要强推。

```sh
git remote set-url origin https://github.com/lichenyyy/The-Wind-and-Distant-Places.git
git fetch origin --tags
git status --short --branch
```

## 源资产与坐标

- [授权台账](../../ASSET_LICENSES.md) 与 [原始文件清单](provenance.json) 保留站点、文件、原始 MD5 和取得时间。源资产交付校验使用 SHA-256。
- UE 世界为东 +X、南 +Y、上 +Z，单位厘米。离线布局工具采用米。FBX 通过 Blender 的 X、-Z、Y 坐标导出，节点缩放 100。导入工具禁用额外轴转换并比较目标包围盒。
- Valley.r16 为 505 × 505、无文件头、小端无符号 16 位单通道。Landscape 原点 (-12600, -12600, 0)，缩放 (50, 50, 40)。8 × 8 个组件，各有 63 × 63 个四边形。海拔米数为 (样值 − 32768) / 320。ValleyMask 的 RGB 分别控制道路、城镇铺地和浅滩。
- scene.json 中 clusters 每行为位置三分量、偏航角、缩放三分量。barriers 每行为中心、半尺寸、偏航角。sites 为按拍摄顺序排列的镜头。源网格表 built.json 与 scans.json 记录表面名、边界、三角面和 Nanite 候选。切换镜头索引时要同步更新角色代码与验证脚本。

## 核验和按需重建

常规核验只读。Python 检查需要 NumPy 和 Pillow。FBX 回读在 Blender 4.3.2 的后台模式运行。以下命令均从仓库根目录执行，输出路径示例使用独立的临时目录。

```sh
python UE5/Tools/verify.py
blender -b --factory-startup --python-exit-code 1 --python UE5/Tools/check_fbx.py
blender -b --factory-startup --python-exit-code 1 --python UE5/Tools/blocking.py -- ../layout-review Grove Ridge ForestPool
```

仅在独立工作副本内重建需要修改的部分。以下生成命令会更新 SourceArt。已生成的 FBX 可能带不同的导出时间，不要为校验而重复导出。核对变更，再人工决定是否纳入主项目。

1. **第三方素材更换**　仅在源图需要恢复或更换时使用。工具依赖 curl、ImageMagick 的 convert。清单中已有文件按哈希复用，缺失文件从原站获取。变更素材时先核对许可。

```sh
python UE5/Tools/prepare_sources.py ../poly-cache
blender -b --factory-startup --python-exit-code 1 --python UE5/Tools/export_fbx.py -- ../poly-cache
```

2. **改动地形和布景**　使用 Node 及仓库锁定的 Three.js 作为离线几何工具。需要时执行 npm ci。选择空白临时目录承接几何中间文件。先生成布局，再将落花、雨、雪合并到同一批次。

```sh
node UE5/Tools/layout.mjs ../mesh-stage
python UE5/Tools/weather.py ../mesh-stage
convert ../mesh-stage/GroundMask.ppm -strip UE5/SourceArt/Textures/ValleyMask.png
blender -b --factory-startup --python-exit-code 1 --python UE5/Tools/export_fbx.py -- ../mesh-stage
```

3. **改动图集或云层**　图集脚本需要 Python Playwright、Chromium 及仓库的 esbuild。沿用已提交的天空素材时不需重算云层。

```sh
python UE5/Tools/atlases.py
convert assets/sky.webp -strip UE5/SourceArt/Textures/CloudField.png
```

4. **验收改动**　先回读模型、检查差异和来源，再对确认过的修改更新校验清单。以下使用 GNU 工具。

```sh
(cd UE5 && find SourceArt -type f ! -name SHA256SUMS -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > SourceArt/SHA256SUMS)
python UE5/Tools/verify.py
git diff --stat
```

注意区分源场景、编辑器已保存关卡和运行时结果。离线检测采用半米格网，按碰撞盒和坡度近似判断路线连通，不模拟 UE 胶囊、台阶求解或材质。
