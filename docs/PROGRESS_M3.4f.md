# M3.4f 403「音乐盒」可行性 Demo + 402 回到 M3.4d 进度记录

分支：`neon/m3-4e-accompaniment`（已合并 `origin/main` `7c2fdf9`）
主包增量上限：相对 `3,431,458 B` ≤ 1 KB（上限 `3,432,482 B`）。

## 块 26：402 回到 M3.4d 的听感（完成）
- 还原 `minigame/src/music/song.ts` 的 `buildSongReplay` 与 `SONG_SKIP_THRESHOLD`（原谱 BPM 100 时值、跳过音留空拍且保留和弦伴奏与 `#9AA3B5` 灰色空心圆、跳过率 > 40% 切换「原曲回放」与「你奏出了 X/69 个音」），并同步导出至 `minigame/src/side4/index.ts`。
- 还原 `minigame/src/side4/songPlay.ts` 到 M3.4d 实时发声行为：去掉「伴奏等玩家」循环和半拍对齐，落地当帧立即排程（零延迟）、沿用 M3.4d 旋律音序 / 和弦伴奏 / `*` 小节加厚渐强（`+3 dB` + 高八度弱音）/ 弹簧 150 ms 连奏 / 跳过音空拍回放；保留 M3.4e 统一 WebAudio 上下文与 `onAudioResume()` 恢复钩子（恢复上下文并丢弃未播排程）。
- 401 保持 M3.4e 现状不动。
- 更新 `tests/side4Song.test.ts`（授权范围内）：移除被取代的 M3.4e 402「伴奏等玩家」/ 半拍对齐 / 踩拍闪烁用例，恢复 M3.4d 原谱与空拍回放用例，新增块 26 零延迟排程、全 69 音 M3.4d 音序及 `onAudioResume` 恢复断言。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（604 项全过）；主包 `3,431,458 B`（+0 B），`subpkg_side4` `275,174 B`。
