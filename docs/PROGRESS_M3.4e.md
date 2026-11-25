# M3.4e 伴奏打底 进度记录

分支：`neon/m3-4e-accompaniment`（基于 `main` `7a8cf41`）
主包增量上限：相对 `3,431,200 B` ≤ 1 KB（上限 `3,432,224 B`）。

## 块 21：统一时钟与节拍网格（完成）
- 新增 `minigame/src/music/clock.ts`：实现 `BeatGridClock`（BPM 100，半拍 `0.3 s`；首次落地以 `currentTime` 建第 1 拍网格；`≤ 60 ms` 立即发音，否则对齐下一半拍；同格最多 1 旋律音、最多顺延 2 格、超出丢弃；弹簧连奏起点对齐不受同格上限限制；`handleAudioResume` 恢复上下文、丢弃未播排程并挂起网格待下次落地重建）。
- 扩展 `minigame/src/music/player.ts` 与 `types.ts`：支持绝对时间戳 `whenSec` 排程、按时间戳追踪未播声部并提供 `discardPending()` / `resumeContext()`、代码现场合成 ~10 ms 白噪声高通（3 kHz, `-24 dB`）「嗒」声（不支持 `createBuffer` / `createBiquadFilter` 时静默跳过）、以及实录回调 `setRecorder`（不录「嗒」）。
- 主包 `minigame/src/index.ts` 与 `minigame/src/core/types.ts` 接入可选钩子 `onAudioResume?()`（仅在 `onShow` 和 `resume` 转发）。
- 新增 3 组单元测试于 `tests/musicEngine.test.ts`（对齐规则与边界、合成「嗒」与切后台恢复及无滤波/InnerAudio 兜底、禁止 `setTimeout`/`setInterval` 静态检查）。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（603 项全过）；主包 `3,431,458 B`（+258 B），`subpkg_side4` `275,934 B`。

## 块 22：402《茉莉花》伴奏等玩家（完成）
- 新增 `minigame/src/music/accompaniment.ts`：实现共享八音盒实时伴奏器 `LiveAccompaniment`（每小节 4 拍，单和弦为「根音 -9 dB → 三音 -12 dB → 五音 -12 dB → 三音 -12 dB」，双和弦各占半小节，WebAudio 150 ms lookahead 排程，支持换和弦时取消未播旧伴奏声部并从第 1 拍重起，支持 1 小节收尾和稳拍和弦循环）。
- 扩展 `minigame/src/music/player.ts`：`cancelAccompanimentFrom(fromSec)` 精确取消旧小节预排伴奏声部而不干扰旋律。
- 更新 `minigame/src/side4/songPlay.ts`：主路径落地接入 `BeatGridClock` 对齐与立即「嗒」声；「伴奏等玩家」按实际发声旋律所在小节切换并在本小节循环；跳过音不留空拍；弹簧飞过自对齐后第一个网格点起按 150 ms 连奏、不受同格 1 音上限限制并按最后一个飞过音的小节换和弦；终点在主和弦 `F` 上再走 1 小节（4 拍）收住；InnerAudio 兜底保持无伴奏无对齐立即发声。
- 更新 `tests/side4Song.test.ts`：调整旧进展用例适应实时节拍网格时钟，新增快/慢/忽快忽慢三位玩家、慢玩家循环、跳过不留空拍、弹簧 150 ms 与终点收尾 4 拍断言。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（604 项全过）；主包 `3,431,458 B`（+258 B），`subpkg_side4` `289,431 B`。

## 块 23：401 槽位序列与稳定伴奏（完成）
- 重写 `minigame/src/music/ladder.ts`：改为 16 槽循环序列（`0 1 2 3 | 2 3 4 5 | 4 5 6 5 | 4 3 2 1`）+ 4 小节 `C–Am–F–G` 稳定伴奏，音高按发声时刻当前和弦在 `[C4, C6]` 内的排序和弦音取第 `r` 音（超出取最高音）；第 2 轮起（第 17 个槽位）旋律加高八度弱音（`OCTAVE_DOUBLE_DB`，超 C6 不加）；每 16 槽一轮渐强（0–1 轮 `-9/-12 dB`，2 轮起及终点 `-6/-9 dB`）；终点取当前和弦 ≤ C6 的最高根音加厚并走 1 小节收尾。彻底删除 M3.4c/M3.4d 的乐句 A/B/C、轮换、收尾、经过音和个人节奏量化死代码。
- 在 `minigame/src/music/replay.ts` 新增 `buildRecordedReplay` 供 401 实录回放使用，并同步更新 `minigame/src/side4/ladderPlay.ts`（每次落地严格推进 1 槽、无关层号；`levels.json` 几何与 `layerColors` 保持原样只作视觉用）与离线工具 `tools/levels/design_side4.ts` 的无害引用。
- 更新 `tests/side4Ladder.test.ts`：覆盖 16 槽音高合法性、和弦超限截断、落地次数推进、第 2 轮高八度、16 槽渐强、终点最高根音 + 1 小节收尾、150 ms 弹簧连奏和视觉着色。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（602 项全过）；主包 `3,431,458 B`（+258 B），`subpkg_side4` `276,365 B`。

## 块 24：云随拍子呼吸与踩拍反馈（完成）
- 新增 `minigame/src/side4/beatVisuals.ts`：在 `side4` 绘制钩子内实现每拍 `±3%` 云朵缩放呼吸（零改动 core 渲染器、零新增着色缓存），以及踩准反馈（距最近整拍 `≤ 150 ms` 加高八度弱音 `OCTAVE_DOUBLE_DB` 且超 C6 不加、被踩云闪白光 `150 ms`）；完全不碰分数、星星、连击、存档与经济，踩偏无惩罚。
- 接入 `minigame/src/side4/ladderPlay.ts`（401）与 `minigame/src/side4/songPlay.ts`（402）及 `cloudHighlight` 钩子。
- 新增测试于 `tests/side4Ladder.test.ts` 与 `tests/side4Song.test.ts`：断言 `±150 ms` 边界（含 `150 ms` 命中 / `151 ms` 未命中）、`±3%` 呼吸缩放、高八度弱音（含超 C6 省略）、150 ms 白光闪烁、分数/星星/连击不变。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（604 项全过）；主包 `3,431,458 B`（+258 B），`subpkg_side4` `279,879 B`。

## 块 25：实录回放、文档与 Draft PR（完成）
- `minigame/src/side4/songPlay.ts` 与 `ladderPlay.ts` 均切换为 `buildRecordedReplay` 实录回放：通过 `player.setRecorder` 记录本局实际排程发出的旋律与伴奏（精确时刻与音量，取消旧伴奏时同步裁除，不录「嗒」），结算时断开录制并原样重放最后 30 秒且加淡入（402 副标题保留「你奏出了 X/69 个音」）。移除已被取代的 `buildSongReplay` / `SONG_SKIP_THRESHOLD`。
- 更新 `tests/side4Song.test.ts` 与 `tests/musicEngine.test.ts`：删除被取代的 2 条 M3.4/M3.4c 402 原谱空拍回放测试，新增实录回放（含 30 秒截断淡入、伴奏同步、不录「嗒」、回放期间不二次录制）测试。
- 同步更新 `docs/GAME_RULES.md` §18、`docs/AUDIO.md` §5、`docs/ASSETS.md` §4.15 与 `docs/PROGRESS_M3.4e.md`。
- 最终验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（604 项全过）；主包 `3,431,458 B`（相对 `3,431,200 B` 增量 `+258 B`，≤ 1 KB），`subpkg_side4` `279,322 B`，`levels.json` 与 `replay_m33b.json.gz` 零改动。
