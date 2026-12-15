# 风与远方 · 樱花山谷

**当前为 UE 5.5 的 C++ 源工程，尚未在 Unreal Editor 中编译、导入或运行。** 关卡和材质由首次启动脚本在本机生成。现在直接双击 `.uproject` 可能只会进入空白 Entry 地图。请先从仓库根目录运行下面的脚本。

[查看 10 帧 Blender 布景检查](Review/README.md) · [资源与授权](../ASSET_LICENSES.md) · [项目进度](../PROGRESS.md) · [源场景维护](Tools/README.md)

## 本机准备

| 项目 | 本阶段目标 |
|---|---|
| 引擎 | Windows 10/11 64 位，Unreal Engine 5.5.x，带 Windows 平台、编辑器、引擎默认内容及内置插件 |
| 编译环境 | Visual Studio 2022 17.8 或以上，建议 17.10，选择“使用 C++ 的游戏开发”、MSVC v143、Windows 10/11 SDK |
| 图形 | 建议使用支持 DirectX 12 Agility SDK、SM6 和 64 位原子操作的现代显卡，更新驱动，建议 8 GB 或更多显存 |
| 内存和硬盘 | 建议 32 GB 内存，SSD，另给引擎、着色器和派生缓存留足空间。实际占用取决于本地安装选项 |
| 插件 | Python Editor Script、Editor Scripting Utilities、Niagara、PCG 和 Water 已写入项目描述。首次导入使用引擎随附的 Python |

云端 Linux 环境未找到 UnrealEditor、UnrealBuildTool、可用显卡设备或 Vulkan ICD。CPU 为 AMD EPYC 9V74，3 个可见逻辑核，配额 2 核，内存上限 8 GiB，开始迁移时剩余约 7.3 GiB 磁盘。未下载安装引擎，未修改系统环境。以上本机配置是建议，未在该配置测得帧率。

## 第一次启动

建议在本机的短路径下使用原仓库，例如 `D:\Games\WindValley`。保留整个目录树。关闭此项目的其他编辑器进程，先检视 `git status --short --branch` 和 [进度](../PROGRESS.md)。在仓库根目录打开 PowerShell。

```powershell
powershell.exe -NoProfile -File .\UE5\Launch.ps1 -Mode Editor
```

默认引擎目录为 `C:\Program Files\Epic Games\UE_5.5`。自定义安装可选用以下形式，将引号中的路径改为引擎根目录。

```powershell
powershell.exe -NoProfile -File .\UE5\Launch.ps1 -EngineRoot 'D:\Epic\UE_5.5' -Mode Editor
```

脚本检查引擎版本及源资产，调用引擎的 Build.bat 编译 Win64 Development Editor。若地图尚不存在，则在独立编辑器进程中执行 Python 导入、材质建图和关卡组装。首次编译着色器可能耗时较长。首建不需要安装 Node、Blender 或系统 Python，也不再访问外部美术站点。

| 模式 | 用途 |
|---|---|
| `-Mode Prepare` | 只准备编辑器目标、资产和地图，便于分步排障 |
| `-Mode Editor` | 准备完毕后打开指定关卡。检查场景后在编辑器中使用 Play |
| `-Mode Play` | 使用本机引擎的独立游戏窗口试走，默认中档。仍然需要完整编辑器安装 |
| `-Mode Survey` | 请求 1920 × 1080 窗口，依次取景、记录帧时间并退出。建议先运行 Play 并等着色器编译完成 |

```powershell
powershell.exe -NoProfile -File .\UE5\Launch.ps1 -Mode Play -Quality Medium
powershell.exe -NoProfile -File .\UE5\Launch.ps1 -Mode Survey -Quality High
```

### 确认首建结果和保护修改

1. 查看 `UE5/Saved/Logs/` 与 `UE5/Saved/ValleyBuild/import.json`。首次成功应有 `VALLEY_IMPORT_OK`，地图为 `UE5/Content/Blossoms/ValleyOfBlossoms.umap`。对照 47 个网格、47 张纹理、18175 个实例和 10 台摄影机。查看报告中 pcg.trimmed 以及可能的 warning。
2. 在编辑器确认没有材质编译、资源、碰撞或比例错误。保存 Content，检查 Git 变动，将生成的 .umap、.uasset 和验收记录纳入新提交。Saved 为本机数据，需要保存的实机截图和 CSV 应另存到工程内带日期的验收目录。
3. 再次运行会复用现有地图。修改 SourceArt 或脚本不会自动更新已建地图。需要更新时先提交当前内容，在副本中验证有针对性的重导入。保留手工调整的原件。
4. 编译失败时从 UBT 的第一条具体错误排查。导入失败时搜索 `VALLEY_IMPORT_FAILED`、`LogMaterial` 和 `LogShaderCompilers`。若报告轴向或尺寸不匹配，核实 5.5 的传统 FBX 导入器及原始包围盒。若上次未完成但已留存部分包，请先检查这些包。不要删除整个 Content 或直接覆盖同名文件。若版本库已有地图，首次导入报告可以只存在于创建它的电脑上。

## 漫步和摄影

本版沿用旧版的第一人称设计，从钟楼前的广场出发。先沿南侧街巷去樱花坡，东行下坡至湖岸栈桥，再沿南侧上坡路到望雪岭。东岸石桥旁的林地藏着一处小潭。地形和阻挡数据已经独立检查，UE 角色胶囊实走尚待验证。

| 操作 | 按键 |
|---|---|
| 移动、转向、奔跑 | WASD、鼠标、左 Shift |
| 坐下与离开 | 靠近长椅按 F |
| 自由摄影与返回原位 | P，摄影时 WASD 飞行、E 升、Q 降，滚轮改变视角 |
| 存图 | 回车，默认写入 `UE5/Saved/Screenshots` 下的平台目录 |
| 固定摄影视角 | F1 樱花坡、F2 林道、F3 湖边、F4 山顶、F5 水潭、F6 屋顶。若编辑器占用快捷键请使用 Play 独立窗口 |
| 时刻与自动流逝 | T 切换清晨、正午、黄昏、夜间，Y 暂停或继续，摄影模式暂停自然流逝 |
| 天气 | B 依次切换晴、阴、雨、雪、雾 |
| 画质 | 主键盘 1、2、3 对应低、中、高 |

## 性能与实机验收

| 档位 | 目标渲染比例 | 全局光照和反射 | 阴影与雾 |
|---|---|---|---|
| Low | 67% | 关闭 Lumen，低档屏幕空间反射 | 传统阴影，关闭体积雾 |
| Medium | 83% | 软件光追 Lumen 间接光，屏幕空间反射 | 虚拟阴影，中等体积雾 |
| High | 100% | Lumen 间接光及反射 | 虚拟阴影，细体积雾 |

三档是配置目标，透明水面单独使用屏幕空间反射。TSR、渲染比例、Lumen、VSM 和雾的实际生效情况需要在运行时检查。低档仍要求支持项目指定的 DX12 和 SM6。

每次 Survey 单独写入 `UE5/Saved/Surveys/<UTC时间>/`。首机位预热约 14 秒，之后每处约 5 秒，各采样约 6 秒。输出 PNG 与 `frames.csv`，含实测视口大小、时刻、采样帧数、平均 FPS、帧时间第 95 百分位数和实际伸缩档位。0、1、2 依次为低、中、高，-1 表示自定义混合档。帧时间取运行时 Tick 间隔，包含 CPU 和等待时间，不能据此单独推算 GPU 时间。

- 00 至 09 依次为出生、樱花坡、林中、湖边、广场、山顶、俯瞰、隐藏水潭、桥下和镇上屋顶，统一上午 9 时 30 分。
- 10 至 13 依次为林间清晨、正午湖泊、黄昏山顶、夜间广场。
- 第一轮记录电脑配置、驱动、引擎小版本，检查黑帧、缺材质、明暗、透明树冠、湖岸、远山和桥脚。脚本会检查帧数、PNG 头、重复图和分辨率，仍需人工看图。
- 第二轮沿实走路线检查角色穿插、镜头抖动、视线和渲染卡顿。用 `stat unit`、`stat gpu`、`stat streaming` 区分 CPU、GPU 与纹理瓶颈。修正后以相同画质和分辨率再跑巡检。
- 第三轮比较相同机位的变化，复查四个时段和雨雪，分档测量是否稳定。将测试机配置、问题与改动写入 PROGRESS.md。不要把非 1080p 数据标注为 1080p。

## 完成边界

- **已经保存**　独立工程、运行时与编辑器 C++ 模块、关卡生成脚本、地形高度场、地表蒙版、材质图配方、可追溯美术源资产和检查图。PCG 点数据用于路缘高度处理，其他植被以离线规则生成并写入分层实例。岩壁、部分房屋和岩石选择性请求 Nanite。小地图采用单关卡。
- **需要本机执行**　UHT、UBT 和着色器编译，导入并保存引擎包，验证角色及摄影、时间天气、碰撞、材质、光照和帧率。尚无 UE 实景截图、实测 FPS 或发行版。当前实现采用 C++ 与编辑器脚本，不依赖未提供的蓝图。
- **仍需后续制作**　第三人称角色与动画、独立 Niagara 系统和水雾、正式 Water Body 水体、可视化 PCG Graph、环境音与钟声、鸟群、HLOD 与精细性能调优。现阶段水面使用自定义网格和材质，雨雪与落花用动态网格并预留 Niagara 接口。未扩建其他区域。
