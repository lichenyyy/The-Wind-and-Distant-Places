# 春日山谷 · 五处实拍

同一次 Codex Cloud 接续任务，在 Chromium 156 中从出生点用方向键与 Shift 连续抵达各处，待镜头停稳后用摄影模式读取游戏画布。左为本轮重新运行的 [ZIP 恢复版](https://github.com/lichenyyy/The-Wind-and-Distant-Places/commit/4feccad54592a618cfd35c03e41f7ddab1f9eb85)，右为 [本轮升级版](https://github.com/lichenyyy/The-Wind-and-Distant-Places/commit/46412b7178e8b32cdac12fab626268abda68bfa0)。各图保留 1280×720 原画幅，仅转 WebP 供仓库浏览。两次步行停点略有差异。点击图片可放大。

| 恢复版 · 4feccad | 升级版 · 46412b7 |
| --- | --- |
| **出生位置** · x 400 | **出生位置** · x 400 |
| [![旧入口](views/before-01-birth.webp)](views/before-01-birth.webp) | [![老樱与湖](views/after-01-birth.webp)](views/after-01-birth.webp) |
| **樱花道路** · x 1093 | **樱花道路** · x 1077 |
| [![旧樱花路](views/before-02-road.webp)](views/before-02-road.webp) | [![斜生樱与垂樱](views/after-02-road.webp)](views/after-02-road.webp) |
| **湖滨观景点** · x 1902 | **湖滨观景点** · x 1897 |
| [![旧湖滨](views/before-03-lake.webp)](views/before-03-lake.webp) | [![看见白帆的长椅](views/after-03-lake.webp)](views/after-03-lake.webp) |
| **街巷预留位置** · x 2732 | **湖畔街巷** · x 2726 |
| [![街巷原址](views/before-04-town.webp)](views/before-04-town.webp) | [![面包店与花店](views/after-04-town.webp)](views/after-04-town.webp) |
| **车站预留位置** · x 3502 | **乡间车站** · x 3496 |
| [![站房原址](views/before-05-station.webp)](views/before-05-station.webp) | [![站房与连廊](views/after-05-station.webp)](views/after-05-station.webp) |

## 三轮审图

1. **首轮合成**。樱树、路面与草沿分开后，湖面右侧帆船落进垂枝，路灯和花箱经放大明显发虚。屋檐后只有一线湖水，站台透景过空。
2. **重排湖岸**。调换主树朝向，挪动帆船与长椅，在屋后补入有视差的绿树林。以高分辨率道具替换旧灯、花箱，草簇根部做不规则透明过渡。复拍发现入口有两株近似镜像的老樱，远处重复轮廓明显。
3. **入口和边缘**。第二株换成向左斜生的高樱，加入前景花枝。减轻树冠外缘雾圈，调整右端雪峰覆盖，给角色落脚和建筑加接触阴影。把性能计数放入暂停界面，复拍有界面与纯画布两组。按 [测试记录](TESTS.md) 比较缓存分界线。

## 摄影与界面

![1080p 湖滨无界面导出，文档内转为 WebP](views/photo.webp)

[出生位置界面](views/hud.webp) · [暂停与声音设置](views/pause.webp)

## 尚待验收

继续重点看奔跑时帽檐与裙摆的连续性、镜头经过樱树时的疏密、草丛重用以及砖路纹理周期。1080p 在云端偶有长帧。首区保持原有长度，后续以目标电脑的观感与帧时间为准。
