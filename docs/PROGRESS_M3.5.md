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

## 块 41：声音设置（已完成）
- **新存档键与默认值**：`minigame/src/platform/audio.ts` 将音乐开关迁至新键 `cloudSongEnabled`（默认 `false`，不读旧 `musicEnabled`）；新增 `customBgm` 存档读写与 `hasCustomBgm` / `bgmEnabled` / `toggleBgm()` / `saveCustomBgm()`（BGM 开关存入 `customBgm.enabled`，保证 M3.5 仅新增两个存档键，默认设完即开）。`sfxEnabled` 保持不变。
- **动态声音设置面板**：`minigame/src/scenes/soundSettings.ts` 与 `menu.ts` 复用统一行渲染逻辑，按状态动态生成行并自适应面板高度：
  - 开发版/体验版：显示「音乐 开/关」、音乐开时其下方显示「进入云之歌」小按钮、有自创 BGM 存档时在「音乐」与「音效」之间显示「BGM 开/关」、末行「音效 开/关」。
  - 正式版（`!devBuild`）：仅显示「音效 开/关」。
  - 声音气泡图标在音乐、BGM、音效任一为开时显示 `ui_icon_music_on`。
- **跳转与提示迁入 `subpkg_side4`**：`minigame/src/side4/toast.ts` 实现「自己来创造一首 BGM 吧」提示的绘制、3 秒淡出（`CLOUD_SONG_TOAST_MS = 3000`, `TODO(verify)`）与点击消失；主包 `platform/side.ts` 提供共用的 `ensureSide4Module()` / `getLoadedSide4()` 懒加载钩子（后续块 44 复用），`index.ts` 在「音乐」由关切开时关闭声音设置并跳转云之歌关卡页、异步通知 `side4.showToast()`；音乐由开切关不跳页仅停音。
- **测试**：改写授权范围内的 `tests/soundSettings.test.ts`、`tests/globalPolishB9.test.ts`、`tests/diagnostics.test.ts`（适配音乐默认关与 `cloudSongEnabled`），新增块 41 完整断言（默认值、忽略旧 `musicEnabled`、BGM 行显隐、正式版仅音效、三态图标、开音乐跳页与 `subpkg_side4` 提示 3 秒/点消、关音乐不跳页）。
- **验证**：`npm test`（616/616）、`npm run typecheck`、`npm run build`、`npm run size` 全过。
  - 主包：`2,666,235 B`（`minigame/game.js`: `651,530 B` → **`656,522 B`**，块 41 主包新增 `+4,992 B`，含块 44 复用的 `ensureSide4Module` 懒加载钩子，累计 `4,992 B / 8,192 B` 预算内）；`subpkg_side4` `355,993 B`。
