# M2.13 上线前瘦身：资源压缩与内存

分支 `neon/m2-13-slim`（自 `main 9f710d6` 新建），不改 `core` 物理/判定/存档键/关卡数据，不重录回放快照。

## 包体大小与测试进度

| 项目 | `main` 基线 (`9f710d6`) | A 音频压缩 | B 图片量化 | C 背景懒加载 + 缓存 | D Boss 按需释放 | E 外传释放 + 告警 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 主包 | 3,674,061 B | 3,417,852 B（−256,209 B） | | | | |
| `subpkg_bgm` | 5,964,151 B | 4,473,188 B（−1,490,963 B） | | | | |
| `subpkg_boss` | 751,564 B | 751,564 B | | | | |
| `subpkg_story` | 608,159 B | 608,159 B | | | | |
| `subpkg_side1` | 1,898,941 B | 1,593,936 B（−305,005 B） | | | | |
| `subpkg_side2` | 1,564,013 B | 1,272,800 B（−291,213 B） | | | | |
| `subpkg_side3` | 1,855,212 B | 1,534,951 B（−320,261 B） | | | | |
| `npm test` | 564 / 0 | 564 / 0 | | | | |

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
