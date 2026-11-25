# M3.5「云之歌」改版进度记录

分支：`neon/m3-4e-accompaniment`（已合入 `origin/main` `78fe65c`，接在 M3.4h `3b2f3f2` 之后）
主包预算：删除部分不计，M3.5 新增主包代码总量 `≤ 2,048 B`（块 40 删除后 `minigame/game.js = 651,530 B` 作为新增追踪基线）。

## 块 40：去掉全部配乐（已完成）
- **删除音频与分包文件（共 7,991,429 B）**：
  - 主包 `minigame/audio/bgm_morning.mp3`（`768,670 B`）
  - 整包 `minigame/subpkg_bgm/`（`bgm_boss.mp3` `823,528 B`、`bgm_day.mp3` `873,683 B`、`bgm_dusk.mp3` `854,248 B`、`bgm_night.mp3` `960,827 B`、`bgm_title.mp3` `960,827 B`、`game.js` `75 B`，合计 `4,473,188 B`）
  - `minigame/subpkg_side1/bgm_weather.mp3`（`915,061 B`）
  - `minigame/subpkg_side2/bgm_flip.mp3`（`873,683 B`）
  - `minigame/subpkg_side3/bgm_portal.mp3`（`960,827 B`）
- **代码与配置清理**：
  - `minigame/game.json` 移除 `subpkg_bgm`；`minigame/src/platform/diagnostics.ts` 移除 `"bgm"` 分包名；`minigame/src/core/sideChapters.ts` 移除 `music` 字段、`SideMusic` 与 `sideMusic()`。
  - `minigame/src/platform/audio.ts` 移除 `musicForWorld`、`setMusic`、`loadBgmPackage` 与固定 BGM `InnerAudioContext`，音效池（8 路）与所有 `sfx_*.mp3` 原样保留。
  - `minigame/src/index.ts` 移除所有固定配乐切歌调用（标题、主线世界、Boss、无尽、外传 1–3）；核查无任何非音乐逻辑依赖 BGM 时序。
  - `minigame/src/side4/musicBoxPlay.ts` 移除对 `audio/bgm_morning.mp3` 的引用与播放器创建。
  - 同步 `docs/AUDIO.md`（写明「本作不再有固定配乐」）与 `docs/ASSETS.md`。
- **测试**：新增 `tests/noFixedBgm.test.ts`（校验全工程无 `bgm_*.mp3` 文件与源码引用、无 `subpkg_bgm`、全部 27 个音效文件完整）；按授权更新 `tests/diagnostics.test.ts`、`tests/endlessRun.test.ts`、`tests/side1App.test.ts`、`tests/side2App.test.ts`、`tests/side3App.test.ts`、`tests/sideRegistry.test.ts`、`tests/side4Skeleton.test.ts`、`tests/side4MusicBox.test.ts`、`tests/soundSettings.test.ts` 中断言固定 BGM 曲目或 `subpkg_bgm` 的条目。
- **验证**：`npm test`（616/616）、`npm run typecheck`、`npm run build`、`npm run size` 全过。
  - 主包：`3,432,439 B` → **`2,661,243 B`**（`minigame/game.js`: `654,013 B` → **`651,530 B`**，块 40 新增主包代码 `0 B`）
  - 分包：`subpkg_bgm` 已删；`subpkg_side1` `442,202 B`；`subpkg_side2` `188,112 B`；`subpkg_side3` `353,756 B`；`subpkg_side4` `354,568 B`。
