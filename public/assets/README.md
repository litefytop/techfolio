# public/assets · 资产清单占位

骨架阶段为空目录占位。正式资产按蓝图 04.5 管线生产并登记：

| 目录 | 内容 | 预算 |
| --- | --- | --- |
| `glb/` | 关键道具低模 GLB（清单见蓝图 04.5.1） | 单文件 ≤3MB，总量 ≤8MB |
| `video/` | 四段录屏 mp4（ops-web / LIS / PACS / Litefy 轮播）+ 480p 版 | 单段 ≤5MB |
| `poster/` | 各视频首帧 WebP | 单张 ≤512KB |
| `textures/` | 海报 / 观片灯箱 DICOM 脱敏影像（WebP/KTX2） | 总量 ≤2MB |
| `svg/` | 浮层架构图 | — |

约束：单文件 ≤25MB（Cloudflare Pages 硬上限）；所有资产登记来源与许可证（CC0 / 自建）。
