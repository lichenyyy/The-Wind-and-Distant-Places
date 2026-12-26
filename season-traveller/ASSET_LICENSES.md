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

## 2026-12-16 · 春谷插画与动作

通过本次会话的 OpenAI 图像生成工具为该项目制作。依据[使用条款中 Content / Ownership of content](https://openai.com/policies/terms-of-use/)，在适用法律允许范围内用户拥有输出，OpenAI 转让其可能拥有的输出权利。由用户指示用于本私有项目，未输入其他游戏的角色或资产。站姿和跑姿参考本次生成的步行稿。条款不保证独创性、权利可登记性或排他性。可将本表用作公开前核对清单，未擅自为所有者选择面向第三人的开源许可证。下列文件均在 `assets/art/spring/`，使用 WebP 格式。生成编号取自会话文件名。版本库仅保存实际参加合成的处理稿。

| 文件名（不含 .webp） | 生成编号 | 处理与用途 |
|---|---|---|
| sky | 40954749-7eb6-43a6-91ef-700bb249d678 | 宽幅天空，压缩高度 |
| cloud | 59e0bf83-77ed-48ef-9723-7be08345968a | 裁切留空，慢移积云 |
| peaks | 6b6f5f18-ef0d-48b4-8dd5-02fbf241b5fe | 雪山，压缩高度，透明山脊 |
| shore | 365ceb95-b3b3-4efb-85cd-668a4c165f2d | 保留林带、拱桥和远村，另投影作水中倒影 |
| lake | 8312748a-bf63-49bd-9643-f399cdddee50 | 湖面，以低幅视差叠加独立闪光 |
| sail、rope、seat | 29b85aea-ba05-44e3-bc9d-877577798013 | 三件独立道具，按轮廓分切并清理 alpha |
| bough | 9530a3c0-eb78-4216-9588-009debe9a8ab | 侧伸的老樱，修正低透明度残留 |
| veil | ee80675d-3611-41e0-9366-bee25c9bd943 | 垂枝樱，保留花串空隙 |
| crown | 57a1c415-fcad-4433-b2d0-3c59cd55ac99 | 高冠樱，树干与林下花丛分层 |
| shops | 7271371a-e89d-4b6f-8078-ae80e7f7d961 | 街屋立面，独立定位 |
| stop | b022eb34-3959-4cd8-ac88-2596c938ce50 | 车站与站台，门廊透景 |
| verge、hydrangeas、cosmos | d7f48295-2913-4557-9408-552290bfa4d6 | 分切草岸、绣球、近景野花 |
| lane | ee430754-f56f-4cdc-b105-dee88d17f24d | 双端 340 像素平滑融合，再缩小作连续道路 |
| traveller | e23a0529-12a8-4323-b3eb-1cecf6891fba、f8f074ee-383f-4d47-9cc7-92a01941694f、82375a8d-a9da-4aee-a481-c25a17216780 | 去空边、按躯干与靴底配准，舍弃两张抬膝过高的步行帧，以另绘迈步补帧，合并 18 帧图集 |
| lantern、box | 70783ee8-dd0f-45eb-817b-ecc0482c6c3b | 重新分切铸铁路灯与花箱，替换低清占位图 |
| grove | 3ff65e01-26ae-4e8d-a186-c59ee3162991 | 压缩中景绿树林，作为街屋与车站后方遮挡 |
| blossoms | 44c35c1c-226d-4ecd-beb7-45a8211dd8f5 | 清理背景残留，取近景樱枝入镜 |
| orchard | d62480f8-eae7-46dd-a35c-a15285016820 | 非对称斜生樱，取代路口与起点镜像重复的老树 |

第二、三轮进一步清理枝冠低透明像素、柔化草簇底缘，并用 bough 的轮廓在加载时生成树荫。以上 23 份插画文件为当前运行清单。旧版目录的 18 张 WebP 留供复查与回退，不随首屏加载。界面花饰和图标为本轮内联 SVG，未嵌入字体或外部图标。文档实拍图是本游戏的渲染结果，沿用相应图层的权利状态。

## 2026-12-16 · 连续动作

- `assets/art/spring/poses.webp` 来自本项目 OpenAI 图像生成稿 `f8f074ee-383f-4d47-9cc7-92a01941694f` 的原站姿，以及以本项目旅人图集为参考生成的 `e5f6e014-e6b3-4a84-93f5-83e2dfc6f732` 的正面、背面与坐姿。分格裁切，清理低透明度残留，缩小并合并为 876×360 的 WebP。人物分层、裙褶、双腿和步态由本项目代码绘制或控制。沿用上文生成图的权利说明。旧的 `traveller.webp` 保留作历史对比，不再加载或嵌入离线包。

## 2026-12-16 · 春谷停留

| 运行资源 | 原件与用途 |
|---|---|
| `assets/art/spring/florist.webp` | 同一批项目生成稿 `e5f6e014-e6b3-4a84-93f5-83e2dfc6f732`。将店主抱花和递花两姿分格，沿靴底配准、压低近透明噪点并缩放至 432×360。 |
| `assets/art/spring/railcar.webp` | 本项目 OpenAI 图像生成稿 `6ef933ee-e7a2-4bd7-bcf3-0f05fdc2e765`，单节湖光号车厢，含乘客。保留透明通道，缩至 884×295，转 WebP。从街道可透过站房镂空处观看，在站台能看到整车。 |
| 手账、飞鸟、水鸟、涟漪、蝴蝶、芍药与动作曲线 | 本项目绘制。手账明信片由游戏图层在本机重绘。 |
| 站台铃音 | 本项目用 Web Audio 按事件合成短音和泛音，无录音样本。沿用已有的两段 CC0 音乐与环境声。 |

本节生成图片沿用前述生成输出的权利边界。无新增外部素材或第三方运行依赖。文档中的画面、影片截自本游戏，沿用相同的素材权利说明。

邮筒的移动信封、印章和投递声也由本项目代码绘制或合成。投递预览复用场景内既有图层，手账只存储地点、互动和明信片标识。新增示范影片仅含游戏画面和对比字幕，未嵌入字体或外部音轨。

临湖站台复用上述站房、列车、湖景、樱树、花草和路面原画。轨面、枕木和车底投影由本项目 Canvas 代码绘制。本次街巷、候车与步态调整未增加外部素材。

## 第一章 · 2026-12-16

本轮仓库已为公开状态，项目所有者在本次会话授权同步到现有 develop/2.5d-rebuild。以下是本项目使用 OpenAI 图像生成工具生成的原创素材，上述对输出权利、不保证排他性及未授予额外许可的说明继续适用。未添加第三方下载图片、字体或音频。游戏内素材目录为 assets/art/spring，按文件名登记生成稿。

|文件|来源编号|处理和用途|
|---|---|---|
|crew.webp|0060dd74-8b2a-400e-9b1e-2a04964f3465|参考本游戏 poses.webp，透明八格人物稿，保留原尺度压缩。运行时分切时屿的头身、袖管、四肢、鞋靴与姿势，另含老许和小满|
|echo.webp|5c42b14a-b4c9-4bd6-8fdf-42f18742d895|参考本游戏 poses.webp，童年寻枝和纸灯，透明缩至 512×768，水面倒影单独合成|
|quay.webp|ec3e2956-ce3f-44b0-be43-0934196868e2|南岸栈桥与船屋，压缩|
|square.webp|e799dc0a-2318-4715-989b-deeecd18a2d4|广场、茶座和邮局立面，压缩|
|ridge.webp|b7059a75-e2a1-4a4c-ac4c-277b1debd1a0|俯瞰湖面的远景层，压缩|
|pavilion.webp|136d166b-c04a-4382-aa2a-130c2d950e31|樱花林与旧灯亭，压缩|
|atlas.webp|96fe35c4-3cfe-4e61-bcbb-dc2665ca754c|四季湖地图无字底稿，压缩|
|local.webp|704fca6b-63b0-4ceb-b017-599c9c3d843a|春谷步行图无字底稿，压缩|

地图的路线、位置标记与文字，路牌、纸船和光影由本项目代码绘制。重逢、观景、风铃与回声的短句由 Web Audio 合成。新增实录及截图来自实际游戏。未更改旧有两首 CC0 声轨的许可。

## 0.4.0 · 车票的风

|文件或动作|来源及处理|使用状态|
|---|---|---|
|assets/audio/petals.ogg|本项目原创，102 BPM，弹拨弦泛音、拨片触弦、交替低音与扫弦，37.65 秒|春谷默认音乐，已制作并抽听混音|
|assets/audio/ripples.ogg|本项目原创，68 BPM，钢琴泛音、轻微失谐与短混响，56.48 秒|四季湖专门观景，已制作并抽听混音|
|assets/audio/stream.ogg|本项目程序生成，三段滤波噪声与水泡瞬态，22.01 秒|湖景环境，已制作并抽听混音|
|assets/audio/forest.ogg|沿用 TinyWorlds 的 CC0 林间鸟鸣，出处和副本见上|春谷环境|
|assets/audio/first-light.ogg|沿用上文许可记录，保留原件|旧曲，本版不加载或打包。没有以旧曲暂代的新场景|
|口哨、纸响、车票与卡本|本项目 Web Audio 和 Canvas 代码，口哨为滑音，纸响用短促带通噪声。人物使用既有 poses 和 crew 分层|车票、花瓣、纸页折角和灯光在运行时绘制。童年旧图 echo.webp 已从运行包移除|
|docs/views/v4-*.webp|本版浏览器实机截图，转 WebP 供查看|未用概念图替代实机|

原创音轨使用 tools/score.py 的固定乐谱和种子合成，不使用第三方乐器样本。开发者可选装 NumPy、SciPy、FFmpeg 并在游戏目录运行 python tools/score.py 重新渲染。运行游戏和构建离线文件不需要这些工具。本轮未引入外部音频或额外授权条款。另三地仅保留音乐方向，夏屿尚待确定。


## 0.4.1 · 六岁那年

`assets/art/spring/childhood.webp` 为本项目通过 OpenAI 图像生成工具制作的双人透明原画，编号 exec-bfee2be0-6b64-406e-81a3-bad9db1a6656。压缩为 WebP。独立预览在运行时按头颈、肩肘、手腕、髋膝、脚踝及衣物分层，使用已有山坡作背景。春谷主线仅使用成人角色图集，杯碟、手指、车票及其关节运动由 Canvas 绘制。

## 0.5.0 · 序章资源 · 2026-12-17

- `assets/art/spring/dawn.webp` 使用项目原有寻枝人物设定作参考，OpenAI 图像生成工具输出 fff3e4ee-2899-453e-b74f-adfddf4f9522。转为 WebP，按肩、前臂和手掌分层，供提带、比身高、抬头使用。
- `assets/art/spring/packing.webp` 使用同一工具生成手部与敞口背包，输出 f33e49d2-7b3d-440c-bed0-b8ddd41e4071。转为 WebP，运行时按轮廓与袋沿遮挡。地图、雪山和明信片插画沿用项目现有分层美术。
- 车票、卡片、手写收件人、纸页与搭扣的运动由代码绘制。汽笛与搭扣声由 Web Audio 合成，其他音轨沿用春谷及四季湖已登记资源。台词来自项目方的《今天，去往远方》。本版未引入人声录音或外部新增素材。

## 0.5.1 至 0.5.2 · 寻枝旧版中文配音 · 2026-12-17

- `assets/audio/xunzhi.mp3` 为项目方独白的普通话合成录音。使用 [Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 与 [ONNX 转换版](https://huggingface.co/onnx-community/Kokoro-82M-v1.1-zh-ONNX/tree/6cc0f0d2ebe369a68b0df87c2b65c1af8c0ac3e3)，两份模型卡均列为 Apache-2.0。模型作者说明中文训练数据由 LongMaoData 授权提供。
- 在本地将 zf_001、zf_004、zf_017 三个模型音色混合，使用 Misaki 中文转音素，按台词分别调节读法、停顿、重音与音量。合并为 24 kHz 单声道、96 kbps MP3。游戏仅分发新生成的演绎音轨，不包含原始样本、模型权重、语音库或推理依赖。未使用真人仿声或外部语音服务。
- 本版人物沿用已登记的 poses、crew、dawn 图集，在本机生成带透明边界的动作部件。

## 0.5.3 · 寻枝的旅行日记（历史配音） · 2026-12-17

- 序章的 `assets/audio/xunzhi.mp3` 已换成阿里云百炼 [Qwen-Audio-3.1-TTS-Plus](https://help.aliyun.com/zh/model-studio/qwen-audio-tts-http-api) 合成的普通话独白。使用[系统音色](https://help.aliyun.com/zh/model-studio/qwen-audio-tts-voice-list)龙安欢（longanhuan_v3.1）。台词及表演提示由项目方提供。未克隆真人声音，也未使用音色库的试听片段。服务输出的使用受项目方与百炼的服务协议约束。
- 分段合成，在本地选择录次、调整停连、对齐字幕、统一响度。口哨用同一音色生成的两段气流叠加本地合成的滑音。音轨为单声道 24 kHz、128 kbps MP3。运行时播放成品，线上与离线均无需连接百炼。

## 0.5.4 · 寻枝的旅行日记

- 使用同一个阿里云百炼 Qwen-Audio-3.1-TTS-Plus 系统音色龙安灵心（longanlingxin_v3.1）重新合成。对白、音高和语速按统一设定录制，部分片段按字幕窗口轻微调整。三声口哨使用项目中登记的气流素材与新合成哨音。发布包包含成品音频。

## 0.5.5 · 春谷同行

- 寻枝与时屿的侧面材质来自 OpenAI 图像生成稿 exec-efdf28b8-6d5f-4bc6-a3d7-1f5ae19054e5，以本游戏的原始两位主角站姿作参考。将笔触配准到原透明轮廓，保留关节的裁切区域和锚点。
- `poses.webp` 由 876 × 360 改为 1752 × 720，寻枝侧面使用新材质，其他姿态沿用原画并提高采样密度。时屿的双密度侧面放在原 `crew.webp` 图集下方，坐姿、背面和其他人物仍使用图集原分区。图集在构建素材阶段调整轮廓对比度。

## 0.5.6 · 第一视角观景

三幅第一视角景观均以游戏上一版本的实拍为参考，由 OpenAI 图像生成工具制作。源图为 1672 × 941 像素，压缩为 WebP，运行时只对视野作横移和裁切，并绘制轻微的水面光点。湖面与音乐沿用已登记的四季湖声轨。

|运行资源|生成记录|场景|
|---|---|---|
|view-lake.webp|exec-f9680763-c8c2-4514-85f8-202e3831298d|湖滨绳栏与白帆|
|view-summit.webp|exec-50daa380-32ef-4263-b0ba-1e5ac9346ef6|山坡远望四季湖|
|view-pier.webp|exec-b12bf5ef-5fb4-4bf7-ac35-01ea51f9bef1|旧码头浅滩和纸船|

## 0.5.7 · 观景扩图与侧脸

三个全景的右侧使用本项目原图作参考扩画，混合重叠区域后以 2350 × 941 的 WebP 输出。时屿侧脸以本项目成年时屿的立姿为参考，裁掉多余透明区域。纸船由原码头插画拆出，船身和水纹沿独立轨迹绘制。帆船、涟漪和飘落花瓣由项目代码绘制。

|运行资源|OpenAI 图像生成记录|
|---|---|
|view-lake.webp|exec-f6e9ca19-2ee2-4d28-bdcc-60250633107d|
|view-summit.webp|exec-81de2ec3-e01c-4d86-969e-5582f6a9f30e|
|view-pier.webp|exec-02765c7a-043a-4bd7-b8e2-7a021ee76dbc|
|view-shiyu.webp|exec-264a6bd6-8310-457f-8a48-e914a2565383|

## 0.6.0 · 四岸漫游 · 2026-12-26

以下七幅是本项目通过 OpenAI 图像生成工具按原创场景描述生成的横向插画，适用前述生成输出说明。原稿 2172 × 724，ImageMagick 以质量 89 转为 WebP，存放在 `assets/art/shores/`。画面在游戏中按 2160 × 720 合成。明信片与四处环顾复用同图的不同取景。微光、落叶、雪花、地图、路标及景物效果由项目代码绘制。复用已登记的角色、音轨与音效。没有新增第三方下载素材、字体或服务依赖。

|文件|生成记录|地点|
|---|---|---|
|ferry.webp|exec-e005c5fe-6467-417b-bd48-e9a71726aa03|风邮渡口|
|summer.webp|exec-efe800cc-dbc5-46f0-9371-ba196f391b8d|灯塔船坞|
|shoal.webp|exec-3b9cd0e8-10d8-43a2-84e0-a37eb93c2b83|流萤沙洲|
|autumn.webp|exec-89066dc2-91b3-4e84-b2af-00077e7d20fd|麦田小站|
|mill.webp|exec-2048828a-e96f-4ff8-bec0-06856c98e1c5|银杏水车坊|
|winter.webp|exec-4e66cf48-be39-4852-8b44-6b8f7c6b1200|雪夜灯街|
|peak.webp|exec-1b33aa54-93cc-4b20-bd0f-ec304441c534|云上灯塔|

## 0.6.1 · 近景与集章 · 2026-12-26

`assets/art/shores/edges.webp` 是本项目 OpenAI 图像生成工具透明原稿 exec-19da633c-e615-4b8d-bc47-4701f0b071ff 以质量 89 转换的 1254 × 1254 图集。四行依次为春花、夏苇、秋麦和积雪灌木。按行取景并用视差合成。印章、足迹与四岸纪念卡排版由项目代码绘制，纪念卡使用上节已登记的四张步道图。

## 0.6.2 · 四岸风声与步音 · 2026-12-26

步道音效由本项目 Web Audio 代码实时合成。风声与触地声共用一段新生成的三秒白噪声，分别经低频调制的带通滤波与短促包络处理。未新增录音、乐曲、样本文件或第三方音频依赖。

## 0.6.3 · 四岸居民 · 2026-12-26

`assets/art/shores/residents.webp` 来自本项目用 OpenAI 图像生成工具制作的透明原稿 exec-5cfe4597-b848-416e-8579-1b9820a53e33。用 ImageMagick 按质量 91 转为 1774 × 887 WebP，保留透明通道。依次取出检票员、夏栖、邮差、白岑的全身像。旧灯亭新挂的纸灯和灯穗由 Canvas 代码绘制。

## 0.6.4 · 四季寻鸟 · 2026-12-26

`assets/art/shores/birds.webp` 来自本项目用 OpenAI 图像生成工具制作的 1254 × 1254 透明原稿 exec-ea3fa3a2-9c49-4c75-bf4e-b463df8dd630。用 ImageMagick 转成质量 89 的 WebP。四格分别用于绣眼鸟、夜鹭、树麻雀、长尾山雀的游戏近景。插画用于游戏，不能作为物种鉴定依据。

`assets/art/shores/perches.webp` 为本项目使用 OpenAI 图像生成工具制作的 1254 × 1254 透明原稿 exec-8601f366-da7e-4575-a70e-e089836a026d，经 ImageMagick 以质量 86 转换。分别取出花枝、系船桩、麦穗木柱与积雪松枝，按摄影角度绘制前景。
