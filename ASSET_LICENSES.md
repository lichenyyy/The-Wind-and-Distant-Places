# 风与远方 · 美术资源台账

## UE5 首区

本表记录已经取得且列入工程的外部美术源文件。[Poly Haven 许可](https://polyhaven.com/license)明确其资产为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。无需署名，允许商用。表内保留创作者资料。全部文件通过下载清单逐项验证。下载时间采用云端系统 UTC，准确到秒的原始链接、校验值与各分量记录见 [provenance.json](UE5/Tools/provenance.json)。此前下载的漫反射图直接复用，日期列按 UE 批次取值。

位置在 `UE5/SourceArt/Meshes` 与 `UE5/SourceArt/Textures`。表中“用途”指分配给导入工具的目标，实际 .uasset 由本地编辑器制备。FBX 来自 Blender 对 glTF 的选型、居中和坐标转换，草叶透明通道由该套纹理的 Alpha 合并。PBR 法线采用 DirectX 方向。

| 名称与原始页面 | 作者 | 许可 | 署名 | 商用 | 下载时间 UTC | 格式 | 资源前缀与用途 |
|---|---|---|---|---|---|---|---|
| [sakura_bark](https://polyhaven.com/a/sakura_bark) | Charlotte Baglioni | CC0 | 否 | 是 | 2026-12-15T11:20:12Z | JPG 漫反射、法线、粗糙度 | Bark · 樱木 |
| [wood_planks_grey](https://polyhaven.com/a/wood_planks_grey) | Rob Tuytel | CC0 | 否 | 是 | 2026-12-15T11:20:11Z | JPG 漫反射、法线、粗糙度 | Timber · 木构 |
| [clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02) | Amal Kumar | CC0 | 否 | 是 | 2026-12-15T11:20:11Z | JPG 漫反射、法线、粗糙度 | Tile · 陶瓦 |
| [roof_slates_02](https://polyhaven.com/a/roof_slates_02) | Rob Tuytel | CC0 | 否 | 是 | 2026-12-15T11:20:11Z | JPG 漫反射、法线、粗糙度 | Slate · 石板顶 |
| [cobblestone_floor_05](https://polyhaven.com/a/cobblestone_floor_05) | Rob Tuytel | CC0 | 否 | 是 | 2026-12-15T11:20:12Z | JPG 漫反射、法线、粗糙度 | Paving · 广场石路 |
| [rock_face_03](https://polyhaven.com/a/rock_face_03) | Dario Barresi、Rico Cilliers | CC0 | 否 | 是 | 2026-12-15T11:20:11Z | JPG 漫反射、法线、粗糙度 | Granite · 山岩 |
| [old_stone_wall_02](https://polyhaven.com/a/old_stone_wall_02) | Charlotte Baglioni | CC0 | 否 | 是 | 2026-12-15T11:20:11Z | JPG 漫反射、法线、粗糙度 | Stone · 墙基与石桥 |
| [gravel_road](https://polyhaven.com/a/gravel_road) | Amal Kumar | CC0 | 否 | 是 | 2026-12-15T11:20:11Z | JPG 漫反射、法线、粗糙度 | Path · 土路 |
| [dry_river_pebbles](https://polyhaven.com/a/dry_river_pebbles) | Amal Kumar | CC0 | 否 | 是 | 2026-12-15T11:20:12Z | JPG 漫反射、法线、粗糙度 | Shingle · 湖岸浅滩 |
| [white_plaster_rough_02](https://polyhaven.com/a/white_plaster_rough_02) | Rob Tuytel | CC0 | 否 | 是 | 2026-12-15T11:20:12Z | JPG 漫反射、法线、粗糙度 | Plaster · 外墙 |
| [grass_ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni | CC0 | 否 | 是 | 2026-12-15T11:20:12Z | JPG 漫反射、法线、粗糙度 | Meadow · 草原底材 |
| [boulder_01](https://polyhaven.com/a/boulder_01) | Rico Cilliers | CC0 | 否 | 是 | 2026-12-15T11:20:09Z | glTF、BIN → FBX，JPG | Boulder · 溪口崖石 |
| [rock_moss_set_01](https://polyhaven.com/a/rock_moss_set_01) | Kless Gyzen | CC0 | 否 | 是 | 2026-12-15T11:20:09Z | glTF、BIN → FBX，JPG | Moss · 湖畔苔石及林缘 |
| [flower_gazania](https://polyhaven.com/a/flower_gazania) | James Ray Cock、Jenelle van Heerden | CC0 | 否 | 是 | 2026-12-15T11:20:09Z | glTF、BIN → FBX，JPG → PNG 透明贴图 | Daisy · 花田与步道 |
| [fern_02](https://polyhaven.com/a/fern_02) | Rob Tuytel、Rico Cilliers | CC0 | 否 | 是 | 2026-12-15T11:20:09Z | glTF、BIN → FBX，JPG → PNG 透明贴图 | Fern · 林荫、湿岸 |
| [grass_medium_02](https://polyhaven.com/a/grass_medium_02) | Rico Cilliers | CC0 | 否 | 是 | 2026-12-15T11:20:09Z | glTF、BIN → FBX，JPG → PNG 透明贴图 | Grass · 草地、岸边草丛 |

## 原作、旧版和工具

- 樱花山谷布局、山地样本、屋顶与街道细部、枝叶图集、天空云层和步行设计源自本仓库 `web-before-ue5`。生成脚本与新增模型随工程保留。旧版十张缩小纹理与上表同源，见 [Web 版清单](licenses/PolyHaven.md)。旧版封面为本项目实拍。
- Three.js 和 esbuild 采用 MIT，原有文件见 licenses。Blender 是离线制作工具，未打包软件。UE5、引擎默认内容和内置插件由使用者的 Epic 安装提供，项目中不再分发引擎。
- 检索过 [Fab](https://www.fab.com/search?q=stylized%20cherry%20blossom)、[Sketchfab](https://sketchfab.com/search?q=cherry%20blossom&type=models)、[ambientCG](https://ambientcg.com/list?q=Grass) 和 [Quaternius](https://quaternius.com/packs/stylizednaturemegakit.html)。未取得 Fab 授权或购买资源。Sketchfab 候选中的 CC0 染井吉野单株超过百万面，未选。Quaternius 的免费子集与现有手绘树冠未做适配，未随包分发。地表优先复用同源纹理。未使用其他游戏资产。
