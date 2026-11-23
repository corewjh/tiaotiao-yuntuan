# M2.13 上线前瘦身：资源压缩与内存

分支 `neon/m2-13-slim`（自 `main 9f710d6` 新建），不改 `core` 物理/判定/存档键/关卡数据，不重录回放快照。

## 包体大小与测试进度

| 项目 | `main` 基线 (`9f710d6`) | A 音频压缩 | B 图片量化 | C 背景懒加载 + 缓存 | D Boss 按需释放 | E 外传释放 + 告警 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 主包 | 3,674,061 B | 3,417,852 B（−256,209 B） | 3,417,852 B | 3,421,793 B | 3,424,151 B | **3,427,952 B（−246,109 B）** |
| `subpkg_bgm` | 5,964,151 B | 4,473,188 B（−1,490,963 B） | 4,473,188 B | 4,473,188 B | 4,473,188 B | **4,473,188 B（−1,490,963 B）** |
| `subpkg_boss` | 751,564 B | 751,564 B | 751,564 B | 751,564 B | 751,564 B | **751,564 B** |
| `subpkg_story` | 608,159 B | 608,159 B | 608,159 B | 608,159 B | 608,159 B | **608,159 B** |
| `subpkg_side1` | 1,898,941 B | 1,593,936 B（−305,005 B） | 1,357,199 B（−236,737 B） | 1,357,199 B | 1,357,199 B | **1,357,263 B（−541,678 B）** |
| `subpkg_side2` | 1,564,013 B | 1,272,800 B（−291,213 B） | 1,061,731 B（−211,069 B） | 1,061,731 B | 1,061,731 B | **1,061,795 B（−502,218 B）** |
| `subpkg_side3` | 1,855,212 B | 1,534,951 B（−320,261 B） | 1,314,519 B（−220,432 B） | 1,314,519 B | 1,314,519 B | **1,314,583 B（−540,629 B）** |
| `npm test` | 564 / 0 | 564 / 0 | 564 / 0 | 566 / 0 | 567 / 0 | **570 / 0** |

## A. 音频压缩（已完成）

- 脚本：`tools/audio/compress_bgm.sh`（基于 `ffmpeg` / `libmp3lame`，MP3 CBR 96 kbps、44.1 kHz、立体声，可重复执行；校验码率/采样率/声道与时长偏差 ≤ 30 ms 后原子覆盖）。
- 实测仓库内共 9 首 BGM（SFX 不动）；全部 9 首解码后 PCM 帧数与原文件完全一致（`diff = +0` 采样，时长差 `0.000 ms`，头尾静音 0 采样，循环接缝平滑无爆音）：

| 文件 | 压缩前 (B) | 压缩后 (B) | 变化 (B) | 时长差 (ms) |
| --- | ---: | ---: | ---: | ---: |
| `minigame/audio/bgm_morning.mp3` | 1,024,879 | 768,670 | −256,209 | 0.000 |
| `minigame/subpkg_bgm/bgm_boss.mp3` | 1,098,022 | 823,528 | −274,494 | 0.000 |
| `minigame/subpkg_bgm/bgm_day.mp3` | 1,164,896 | 873,683 | −291,213 | 0.000 |
| `minigame/subpkg_bgm/bgm_dusk.mp3` | 1,138,982 | 854,248 | −284,734 | 0.000 |
| `minigame/subpkg_bgm/bgm_night.mp3` | 1,281,088 | 960,827 | −320,261 | 0.000 |
| `minigame/subpkg_bgm/bgm_title.mp3` | 1,281,088 | 960,827 | −320,261 | 0.000 |
| `minigame/subpkg_side1/bgm_weather.mp3` | 1,220,066 | 915,061 | −305,005 | 0.000 |
| `minigame/subpkg_side2/bgm_flip.mp3` | 1,164,896 | 873,683 | −291,213 | 0.000 |
| `minigame/subpkg_side3/bgm_portal.mp3` | 1,281,088 | 960,827 | −320,261 | 0.000 |
| **合计** | **10,655,005** | **7,991,354** | **−2,663,651** | — |

- 验证：`npm run build`、`npm run size`、`npm run typecheck`、`npm test`（564/564 通过）。待合并前需求方真机复听音质。

## B. 图片量化（已完成）

- 脚本：`tools/art/quantize_atlas.py`（依赖 Pillow 11.3.0，使用临时 `/tmp/m213` venv，不入库；对全透明像素清零不可见 RGB 后执行 `FASTOCTREE` 256 色保留 alpha 量化，仅当 RGBA 平均绝对误差 ≤ 1.5、单通道误差 > 24 像素占比 ≤ 0.5% 且体积更小时替换；不改尺寸与图集 JSON 坐标）。
- 盘点：20 张图集中 16 张原已为 8-bit 调色板 PNG；仅 4 张为 RGBA PNG，其中 `minigame/assets/atlas_ui.png`（被 `tests/fxAssets.test.ts` 与 `tests/logoTypeset.test.ts` 锁死 `colorType === 6` 及逐像素 SHA-256）和 `minigame/subpkg_side3/fx3_*.png`（被 `tests/side3Fx.test.ts` 逐像素锁定）按需求方确认保持原样，不动任何旧测试。
- 3 张外传 Boss 图集全部通过阈值并替换：

| 文件 | 压缩前 (B) | 压缩后 (B) | 变化 (B) | RGBA MAE | >24 像素占比 | 状态 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `minigame/subpkg_side1/atlas_boss_thunder_cloud.png` | 283,024 | 46,287 | −236,737 | 0.844 | 0.084% | 已替换（FASTOCTREE/none） |
| `minigame/subpkg_side2/atlas_boss_flip_beast.png` | 250,090 | 39,021 | −211,069 | 1.082 | 0.048% | 已替换（FASTOCTREE/none） |
| `minigame/subpkg_side3/atlas_boss_ring_beast.png` | 266,646 | 46,214 | −220,432 | 0.741 | 0.227% | 已替换（FASTOCTREE/none） |
| `minigame/assets/atlas_ui.png` | 527,108 | 527,108 | 0 | — | — | 未处理（被 `fxAssets`/`logoTypeset` 锁定） |
| `minigame/subpkg_side3/fx3_*.png` | — | — | 0 | — | — | 未处理（被 `side3Fx` 逐像素锁定） |
| **3 张外传 Boss 合计** | **799,760** | **131,522** | **−668,238** | — | — | — |

- 验证：`npm run build`、`npm run size`、`npm run typecheck`、`npm test`（564/564 通过，旧测试 0 改动）。

## C. 天空背景懒加载 + 着色缓存上限（已完成）

- **天空背景懒加载（`minigame/src/render/artwork.ts` + `index.ts`）**：
  - 启动 `Artwork.load()` 只加载 `title` 与 `morning` 两张背景（由 9 张 27.00 MiB 降至 2 张 6.00 MiB，启动图片解码峰值直降 **21.00 MiB** 至 **45.48 MiB ≤ 46 MiB**）。
  - 新增 `loadTone(tone, timeout)`：进入主线关卡时若目标 `tone` 未常驻则走现有 `loading` 遮罩按需加载，失败进入既有 `error` + 重试流程；已常驻时同步刷新 LRU 顺序不产生多余微任务。最多常驻 `MAX_TONE_BACKGROUNDS = 2` 张非 `title` 天空背景，超出时按 LRU 删除 `backgrounds` Map 引用并置空 `image.src = ""`。
  - 选关翻页与无尽切换世界时同步触发 `loadTone`，未解码前 `background()` 兜底绘制已常驻背景，避免黑屏或空引用。
- **着色缓存 LRU 上限（`minigame/src/render/artwork.ts` + `index.ts`）**：
  - `highlights` / `grays` / `colors` 三个 Map 各自上限 `TINT_CACHE_LIMIT = 64` 项，命中刷新 LRU，超出淘汰最久未用并将离屏 canvas 尺寸归零。
  - 进关（主线/外传/无尽）、回选关与回标题页时调用 `clearTintCaches()` 清空。
- **测试**：新增 `tests/artworkMemory.test.ts`（`M2.13-C` 覆盖启动仅加载 `title+morning`、2 张 `tone` LRU 淘汰且 `image.src` 置空、64 项着色缓存上限与切场景清空）。
- **验证**：`npm run build`、`npm run size`、`npm run typecheck`、`npm test`（566/566 通过，旧测试 0 改动）。

## D. Boss 图集按需加载与释放（已完成）

- **`minigame/src/render/artwork.ts`**：
  - 拆分分包下载 `preloadBossPackage()` 与图片解码 `loadBoss(id)`：选关页翻页（`index.ts`）改为只调 `preloadBossPackage()` 下载 `subpkg_boss` 文件，不解码任何 Boss 图片（避免选关页白白占用 15.79 MiB）。
  - `loadBoss(id)` 仅解码 `atlas_boss_shared`（常驻 1.00 MiB）与当前关对应的单张 Boss 图集（0.44–5.24 MiB）。
  - 新增 `releaseBoss(id)` / `releaseAllBosses(keep?)`：从 `frames` Map 移除该 Boss 的全部帧引用并将 `image.src = ""`，保留 `shared`。
- **`minigame/src/index.ts`**：进下一关（普通关或另一个 Boss）、回选关、回标题、进无尽与进外传时自动调用 `art.releaseAllBosses(keep)` 释放先前 Boss 图集；同关重开复用已解码图集。
- **测试**：`tests/artworkMemory.test.ts` 新增 `M2.13-D`，验证 `preloadBossPackage()` 0 解码、`loadBoss("dandelion")` 仅解码 `dandelion + shared`、`releaseAllBosses()` 清帧与 `src = ""` 且保留 `shared`、切换 `conch` 不重复解码 `shared`。
- **验证**：`npm run build`、`npm run size`、`npm run typecheck`、`npm test`（567/567 通过，旧测试 0 改动）。

## E. 外传资源释放 + 内存告警 + 解码内存统计（已完成）

- **`SideModule.dispose?()`**：在 `minigame/src/platform/side.ts` 为 `SideModule` 增加可选 `dispose?(): void`，三个外传模块（`side1/index.ts`、`side2/index.ts`、`side3/index.ts`）均实现 `dispose()` 清空模块持有的 `fx` 引用。
- **外传释放（`minigame/src/render/artwork.ts` + `index.ts`）**：
  - `loadSide` 记录每章加载的图集帧与图片、背景、`windImages`、模块与 `fxImages`；新增 `releaseSide(chapter)` / `releaseAllSides(keep?)`，删除 `frames`/`backgrounds`/`sideLoads` 引用、清空 `windImages`、调用 `mod.dispose?.()` 并将所有对应 `image.src = ""`（异步加载中的 `fxImages` 若在释放后到达也会立即置空并丢弃）。
  - 离开外传（从外传菜单返回外传总览、返回主线选关/标题、切去另一外传、进主线或无尽）时立即释放，再次进入重新加载。
- **内存告警（`index.ts` `onMemoryWarning` + `Artwork.handleMemoryWarning`）**：保留 `console.warn("内存告警", result?.level)` 日志，同时清空三个着色缓存，并释放当前场景未使用的天空背景、Boss 与外传图集。
- **图片解码内存统计（`tools/memory_report.ts`）**：

| 场景 | 解码内存（RGBA `W×H×4`） | 备注 |
| --- | ---: | --- |
| 启动（8 张主包图集 + `title` + `morning`） | **45.48 MiB**（47,690,624 B） | ≤ 46 MiB 目标（原 66.48 MiB，−21.00 MiB） |
| 其中视差图集（`atlas_parallax` + `atlas_parallax_m2`，各 1536×2048） | 24.00 MiB（25,165,824 B） | 本里程碑不缩小，单独报告 |
| 普通关峰值（启动 + 第 2 张 `tone`） | **48.48 MiB**（50,836,352 B） | 最多常驻 2 张非 `title` 天空 |
| Boss 关峰值（普通关 + `shared` + 单张 Boss） | **49.92–54.72 MiB**（52.34–57.37 MB） | 最小 `storm_king` 0.44 MiB，最大 `conch` 5.24 MiB（原 15.79 MiB 全预载） |
| 外传 1（天气） | +11.45 MiB → **56.93 MiB**（59,699,448 B） | 离开即全部释放 |
| 外传 2（重力翻转） | +4.32 MiB → **49.81 MiB**（52,224,512 B） | 离开即全部释放 |
| 外传 3（传送门） | +4.96 MiB → **50.44 MiB**（52,891,264 B） | 离开即全部释放 |

- **测试**：`tests/artworkMemory.test.ts` 新增 `M2.13-E` 3 项测试，验证外传离开释放 + `dispose()` + 重进重载、`handleMemoryWarning` 清理、以及 `computeMemoryReport()` 启动 ≤ 46 MiB 断言。
- **验证**：`npm run build`、`npm run size`、`npm run typecheck`、`npm test`（**570 / 570** 通过，旧测试 0 改动，回放快照 0 改动）。
