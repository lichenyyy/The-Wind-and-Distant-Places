# 四季旅人 · 外部素材手动下载清单

核验日期：2026-12-16。用于春日山谷首区，不扩展地图。此清单为候选，不代表已下载或已导入。请先试听/预览，只下载合适的资源并保留原始压缩包、许可文件、作者页面截图或网页存档。

## 优先下载（音频）

| 素材名称 / 预览 | 原始下载地址或官方入口 | 作者 / 授权 | 开源仓库再分发 | 推荐存放路径（相对 season-traveller/） | 游戏用途 | 当前阻塞 |
|---|---|---|---|---|---|---|
| [Interface Sounds](https://kenney.nl/assets/interface-sounds) | [官方 ZIP 直链](https://kenney.nl/media/pages/assets/interface-sounds/fa43c1dd4d-1677589452/kenney_interface-sounds.zip) | Kenney / CC0 1.0 | 允许；建议保留作者及许可说明 | `assets/audio/ui/` | 选择简洁按钮、相机快门或交互反馈声，避免强烈电子音 | curl (6) DNS 无法解析 kenney.nl；直链已从官方页面 Download 的继续下载链接提取，未取得 ZIP |
| [Forest Ambience](https://opengameart.org/content/forest-ambience)（[镜像条目](https://lpc.opengameart.org/content/forest-ambience)） | [原始条目 Files 区](https://opengameart.org/content/forest-ambience)，选择 `Forest_Ambience.mp3`，约 716.7 KB | TinyWorlds / CC0（条目称可无缝循环） | 允许；到手复核文件及许可 | `assets/audio/ambience/forest.mp3` | 樱花路、树林和湖畔背景氛围，试听后制作平滑循环 | curl (28) DNS 超时；检索缓存有条目及文件名，但详情页/原始文件直链无法打开，不能编造 CDN 地址 |
| [First Light Particles](https://opengameart.org/node/182244) | [原始条目 Files 区](https://opengameart.org/node/182244)，选择 `first_light_particles.wav`，约 25.3 MB | Yoiyami / CC0 1.0（条目说明为钢琴/氛围） | 允许；到手复核许可与音频内容 | `assets/audio/music/first-light.ogg`（验收后转码；原始 WAV 不必入库） | 首区备选背景音乐，注意留白及循环衔接 | opengameart.org DNS 超时；详情直链不可访问，文件名来自检索结果 |

## 候选下载（美术，需风格验收，不是必需混搭）

| 素材名称 / 预览 | 原始下载地址或官方入口 | 作者 / 授权 | 开源仓库再分发 | 推荐存放路径 | 游戏用途 | 当前阻塞 |
|---|---|---|---|---|---|---|
| [Hand Painted Trees](https://opengameart.org/content/hand-painted-trees) | [原始条目 Files 区](https://opengameart.org/content/hand-painted-trees)，`bkd_tree_01.png`、`cherryblossomtexture.png` 或 `paintedtrees.zip`（约 4.8 MB） | Robert Ramsay / CC BY 4.0 | 允许修改、商业使用及再分发，必须署名、提供许可链接、说明修改，不施加额外限制 | `assets/art/third-party/robert-ramsay/` | 测试可替换的樱花冠、自然植被边缘和中景树；不匹配画风则淘汰 | DNS 超时；检索缓存有作者与许可，尚未核对下载实体、透明度和清晰度；直链未取得 |
| [Cloudy Green Hills](https://opengameart.org/content/cloudy-green-hills) | [原始条目 Files 区](https://opengameart.org/content/cloudy-green-hills)，`cloudy_mountains.zip`（约 92.6 MB；含独立 PNG 图层和 PSB）或先看 `cloudy_mountains.png`（约 5 MB） | Ahmad_KH / CC0 | 允许；建议署名，入库只选必要的压缩 PNG/WebP | `assets/art/third-party/ahmad-kh/` | 备选独立丘陵、云层及雾层；色调偏沉，仅适合测试或重新调色后使用 | DNS 超时；详情直链未取得；源文件尺寸和实际图层未实测 |

许可文本：[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。Kenney 官方许可说明：https://kenney.nl/support 。

## 暂时没有合格外部候选的原创素材缺口

以下优先继续原创生成，不应为凑数量引入像素画、画风不一致或禁止再分发的 itch.io 素材。若手动提供，需同时提供预览、来源、许可与作者信息。

- 高清独立天空/云、远山、湖面、小镇，约 1920–3072 像素宽，按层独立，避免带文字或人物；远景目前仍为一张合成远景图。
- 独立的高清完整樱花树及近景枝条，透明背景，避免白边、截断和色边；至少 3 种轮廓。
- 侧视无缝石质道路、草沿、石墙，统一光照方向和人物尺度。
- 欧式乡村车站、屋舍、围栏、路牌、桥梁，透明背景，不能只是远景中画出的建筑。
- 一致角色的完整待机、行走、奔跑、坐下动画，独立透明精灵帧，非带界面概念图。
- 实际可试听的轻风、鸟鸣、湖水及脚步声，需单独核验来源。

## 手动交接

1. 优先下载 Interface Sounds、Forest Ambience；音乐试听后决定是否采用。美术先查看预览再下载（Cloudy Green Hills 压缩包较大，不必立即下载）。
2. 将原始文件、来源 URL 和 LICENSE 放入同一个交接 ZIP，上传给我。不必手工写入 GitHub。
3. 我将检查原始文件、授权、试听/预览、压缩和场景整合。CC BY 署名在 `ASSET_LICENSES.md` 中记录，第三方不并入 MIT。只有获得授权且风格通过验收才提交。

网络诊断：执行 `curl -IL --connect-timeout 3 --max-time 5` 访问 kenney.nl、freesound.org 返回 curl (6) Could not resolve host；访问 opengameart.org、itch.io 返回 curl (28) Resolving timed out。搜索服务能够检索到部分公开索引，不能证明本容器能够获取二进制下载。未尝试绕过限制。未核实的直接文件 URL 保留为空缺，使用原作者页面及精确文件名，避免伪造链接。
