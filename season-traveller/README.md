# 风与远方 · 四季旅人（春日山谷美术集成验证）

这是原 UE5 项目的独立 2.5D WIP，当前仅供首区验证，非完整游戏。无运行时依赖、无需 API Key。正式美术和车站仍未完成。

## Windows 启动
解压保留 `assets/art/` 与 `index.html` 的相对位置，双击 `index.html` 用 Edge/Chrome 打开；若本地文件权限限制存档或载入，使用 Python 3：在当前目录打开 PowerShell，执行 `python -m http.server 8000`，浏览器访问 http://localhost:8000/ 。该本地启动方式未在当前受限容器中完成 HTTP 验证。

操作：A/D 或左右方向键移动，Shift 奔跑，E 记录附近地点，P 摄影模式，空格导出 PNG，Esc 暂停/退出摄影；暂停内切换 720p/1080p 与返回起点。

测试：安装 Python Playwright（`pip install playwright` 和 `playwright install chromium`），执行 `python tests/check.py`。可使用 `CHROMIUM_PATH` 指定 Chromium。`WIND_OFFLINE=1` 直接测试 file 协议，浏览器可能限制存档或 PNG 导出；详见 PROGRESS.md。

外部素材：ASSET_DOWNLOAD_LIST.md。生成素材来源与公开许可待办：ASSET_LICENSES.md。美术规范：docs/ART_DIRECTION.md。不得将概念图当实机截图，不得在首区验收前扩图。
