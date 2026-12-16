# 美术资源来源（仅限私有开发分支，WIP）

2026-12-16 使用 OpenAI 图像生成工具原创生成三张候选图。实际导入的是裁切/透明化/压缩后的 WebP，而非概念图或伪造的实机截图。未下载或导入第三方素材；外部候选另见 `ASSET_DOWNLOAD_LIST.md`。

| 文件 | 来源与修改 | 用途 |
|---|---|---|
| `assets/art/valley.webp` | 生成图 e552ccc0-2997-495f-ab67-cfaa030af352；RGB、WebP 压缩 | 合成天空/山体/湖面/远镇背景，缓慢平移 |
| `assets/art/bank.webp` | 同一生成图底部草甸采样、镜像、压缩 | 湖岸草沿层 |
| `assets/art/path.webp`, `wall.webp` | 生成图 b2417341-dd2e-4429-912b-8423f0c25eef 中无 UI、人物的局部纹理；裁切、镜像、压缩 | 道路与石墙独立纹理 |
| `assets/art/cherry.webp`, `grass.webp`, `shrub.webp`, `flowers.webp`, `hydrangea.webp`, `bench.webp`, `lamp.webp`, `planter.webp`, `idle.webp`, `walk-0.webp` 至 `walk-4.webp` | 生成图 d7e5506d-1381-48dc-aa8b-77be52a8051a 下方独立资源展示区，裁切、背景分离、边缘去色及 WebP 压缩 | 前中景植物、道具、旅行者动画 |

生成日期：2026-12-16。没有使用商业游戏原始资产或第三方下载图。生成图原始合成展示页不进入运行目录，避免将 UI/概念角色烘焙进最终场景。

**许可状态**：本批生成资源只作为当前私有开发分支的内部 WIP。生成内容不自动等于著作权可保护作品或 CC0 素材；公开仓库或 GitHub Pages 发布前需由项目所有者依据实际权利及适用服务条款确认生成资源的公开许可。未声明为 MIT 或 CC0；不将第三方资源并入代码许可。未来第三方资源应逐项登记实际下载 URL、作者、许可、署名、修改、使用位置及许可副本。

## 2026-12-16 · 新增两首第三方声音

依据各作者在 OpenGameArt 的条目及 [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)（[许可原文副本](licenses/CC0-1.0.txt)），两者均可复制、修改、商用及公开再分发，无强制署名。保留原作者信息。这不改变其他素材或代码的许可。已实取原件、检查格式、试听片段，FFmpeg 转为 48 kHz 立体声 Ogg Opus，移除容器标签。仅提交游戏使用的音频，原件可按链接与摘要复核。

| 项目路径及使用点 | 原作者及来源 | 处理和原文件 SHA-256 |
|---|---|---|
| `assets/audio/forest.ogg` 山谷环境 | TinyWorlds（MP3 标签为 Rick Hoppmann） · [Forest Ambience](https://opengameart.org/content/forest-ambience) · [MP3](https://opengameart.org/sites/default/files/Forest_Ambience.mp3) | 44.74 秒，原峰值 −28.2 dB，增益 24 dB，淡入 0.1 秒、淡出 0.25 秒，80 kb/s 目标。原件 `9850aa1d0d5d66bd9c5daf8bb77c6d852e01f2f4de22f283bd5621e8bed13b75` |
| `assets/audio/first-light.ogg` 背景音乐 | Music by Yoiyami (CC0) · [First Light Particles](https://opengameart.org/node/182244) · [WAV](https://opengameart.org/sites/default/files/first_light_particles_0.wav) | 131.72 秒，淡入 1.5 秒、淡出 5.6 秒，88 kb/s 目标。原件 `f0538a1a67450cc1d5e305fad5bc0d5d422ad809f720d695ab356e55fbe40fc5` |
