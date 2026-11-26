# M3.6「云之歌」纯创作第一阶段进度记录（块 57–61）

- 分支：`neon/m3-6-cloud-song-create`（基于 `main` `2d66df3`）
- 基线体积：主包 `2,667,815 B`（`minigame/game.js = 658,102 B`），`subpkg_side4 = 254,356 B`；主包预算上限 `5 KB (5,120 B)`。
- 全部设计参数均标 `TODO(verify)`，实取值记录于下。

## 块 57：去掉星星、生命、计时（已完成）
- **三关零星星**：`tools/levels/design_side4.ts` 移除星币生成，重新生成 `minigame/subpkg_side4/levels.json`（401 / 402 / 403 均为 `0` 颗星星，四角色单跳可达与终点可达校验全过）。
- **无经济 / 无王冠 / 无 50 星加命**：
  - `WorldMod` 新增可选钩子：`noTimer?`、`noEconomy?`、`onFallOut?`、`drawCustomHud?`（纯类型零体积；`core/world.ts`、`render/renderer.ts`、`index.ts`、`scenes/side.ts` 仅加最小可选分支）。
  - 云之歌 `finishLevel()` 跳过 `recordSideClear` / `saveSideProgress` / `depositStars`（不计星、不进钱包、不算每日上限、不给王冠）；`drawSideMenu` 在第 4 章隐藏王冠与分数；保留 `world.extraLifeAwarded = true`，移除块 50 的 `medal` 音效剥离。
- **无生命与踩云复活**：
  - 掉出画面后由 `onFallOut()` 拦截，不扣命、不触发 `gameover`、不放 `death` 音效。
  - 延迟 `CLOUD_SONG_RESPAWN_DELAY_TICKS = 8` tick（`480 ms ≈ 0.5 s`，`TODO(verify)`）后，在上一朵踩过的云上复活，给 `CLOUD_SONG_RESPAWN_BLINK_TICKS = BLINK_TICKS = 50` 帧闪烁无敌（沿用主线复活值，`TODO(verify)`），镜头向下补齐至 `CLOUD_SONG_RESPAWN_CAMERA_LINE = 0.78`（`TODO(verify)`）。
  - 保留全部已录音符，复活直接起跳不触发 `onLand`、不算新音。
  - 若上一朵是已消失的消失云（`vanish > 0 || consumed`），按落点历史回退到再前一朵还在的云；若一朵都没有，回退到起点云并恢复上方永久云。
- **无计时与简化 HUD**：
  - `noTimer: true` 禁止 `world.seconds` 倒计时与 `time_warn` / 超时死亡。
  - `drawCustomHud()` 仅显示两项：高度进度（`当前米数 / 总米数 米` + 细进度条，按 `CLOUD_SONG_UNITS_PER_METER = 10` 换算，`TODO(verify)`）与已录音数（`已录 N 音`），暂停按钮照旧，不显示星星、生命、时间、分数。
- **测试**：改写授权范围内的块 50 测试与块 47 `medal` 断言，覆盖三关零星星、无计时、无经济、掉落 0.5 秒复活保留录音、消失云回退及起点回退、简化双项 HUD，以及主线星星/加命/计时不受影响。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`617/617`）、`npm run size` 全过。
  - 主包：`2,668,243 B`（`minigame/game.js = 658,530 B`，本块新增 **`+428 B`**，累计 **`+428 B / 5,120 B`**）；`subpkg_side4 = 256,407 B`。
