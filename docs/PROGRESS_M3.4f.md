# M3.4f 403「音乐盒」可行性 Demo + 402 回到 M3.4d 进度记录

分支：`neon/m3-4e-accompaniment`（已合并 `origin/main` `7c2fdf9`）
主包增量上限：相对 `3,431,458 B` ≤ 1 KB（上限 `3,432,482 B`）。

## 块 26：402 回到 M3.4d 的听感（完成）
- 还原 `minigame/src/music/song.ts` 的 `buildSongReplay` 与 `SONG_SKIP_THRESHOLD`（原谱 BPM 100 时值、跳过音留空拍且保留和弦伴奏与 `#9AA3B5` 灰色空心圆、跳过率 > 40% 切换「原曲回放」与「你奏出了 X/69 个音」），并同步导出至 `minigame/src/side4/index.ts`。
- 还原 `minigame/src/side4/songPlay.ts` 到 M3.4d 实时发声行为：去掉「伴奏等玩家」循环和半拍对齐，落地当帧立即排程（零延迟）、沿用 M3.4d 旋律音序 / 和弦伴奏 / `*` 小节加厚渐强（`+3 dB` + 高八度弱音）/ 弹簧 150 ms 连奏 / 跳过音空拍回放；保留 M3.4e 统一 WebAudio 上下文与 `onAudioResume()` 恢复钩子（恢复上下文并丢弃未播排程）。
- 401 保持 M3.4e 现状不动。
- 更新 `tests/side4Song.test.ts`（授权范围内）：移除被取代的 M3.4e 402「伴奏等玩家」/ 半拍对齐 / 踩拍闪烁用例，恢复 M3.4d 原谱与空拍回放用例，新增块 26 零延迟排程、全 69 音 M3.4d 音序及 `onAudioResume` 恢复断言。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（604 项全过）；主包 `3,431,458 B`（+0 B），`subpkg_side4` `275,174 B`。

## 块 27：403 关卡与入口（完成）
- 扩展 `tools/levels/design_side4.ts`：新增确定性程序化生成器 `buildLevel403()` 与 `--level 403` 选项，生成 403「音乐盒」可行性 Demo（高度 `2279`、主路径 51 朵云、仅普通/消失/弹簧云、0 敌人、满足 LEVELS.md 竖直 ≤ 68 / 弹簧后 ≤ 96 / 横向 ≤ 60、内置 4 云宽平台 + 6 连续消失云 + 5 连续弹簧三段测试场景、80/80 可达星星、四角色无二段跳通关），写入 `minigame/subpkg_side4/levels.json`，且 401/402 逐字节保持不变。
- 新增 `minigame/src/side4/musicBoxPlay.ts`（块 27 中性配色骨架）并在 `minigame/src/side4/index.ts` 按 `mode === "musicbox"` 分发，全部玩法代码在 `subpkg_side4`。
- 主包最小入口与隔离（仅入口表项、`showsDevTools` 可见性与排除进度/星星/解锁）：`minigame/src/core/sideChapters.ts` 增加 `devStages: [403]`、`isDevOnlySideStage`、`visibleSideStageIds` 并从 `restoreSideProgress` / `recordSideClear` 排除 403；`minigame/src/scenes/side.ts` 与 `minigame/src/index.ts` 在正式版隐藏 403 且结算不写进度/不入钱包，透传 `showDevTools` 给 `attach`。
- 新增 `tests/side4MusicBox.test.ts`（块 27 关卡生成、规则/场景/可达性、正式版隐藏、进度/星数隔离、默认中性配色）；按授权更新 `tests/side4Skeleton.test.ts` 与 `tests/side4Ladder.test.ts` 中外传 4 关卡列表断言。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（606 项全过）；主包 `3,432,235 B`（相对 `3,431,458 B` 增量 `+777 B`，≤ 1 KB），`subpkg_side4` `288,208 B`。
