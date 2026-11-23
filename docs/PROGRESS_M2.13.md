# M2.13 上线前瘦身：资源压缩与内存

分支 `neon/m2-13-slim`（自 `main 9f710d6` 新建），不改 `core` 物理/判定/存档键/关卡数据，不重录回放快照。

## 包体大小与测试进度

| 项目 | `main` 基线 (`9f710d6`) | A 音频压缩 | B 图片量化 | C 背景懒加载 + 缓存 | D Boss 按需释放 | E 外传释放 + 告警 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 主包 | 3,674,061 B | 3,417,852 B（−256,209 B） | 3,417,852 B | 3,421,793 B | 3,424,151 B | |
| `subpkg_bgm` | 5,964,151 B | 4,473,188 B（−1,490,963 B） | 4,473,188 B | 4,473,188 B | 4,473,188 B | |
| `subpkg_boss` | 751,564 B | 751,564 B | 751,564 B | 751,564 B | 751,564 B | |
| `subpkg_story` | 608,159 B | 608,159 B | 608,159 B | 608,159 B | 608,159 B | |
| `subpkg_side1` | 1,898,941 B | 1,593,936 B（−305,005 B） | 1,357,199 B（−236,737 B） | 1,357,199 B | 1,357,199 B | |
| `subpkg_side2` | 1,564,013 B | 1,272,800 B（−291,213 B） | 1,061,731 B（−211,069 B） | 1,061,731 B | 1,061,731 B | |
| `subpkg_side3` | 1,855,212 B | 1,534,951 B（−320,261 B） | 1,314,519 B（−220,432 B） | 1,314,519 B | 1,314,519 B | |
| `npm test` | 564 / 0 | 564 / 0 | 564 / 0 | 566 / 0 | 567 / 0 | |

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
