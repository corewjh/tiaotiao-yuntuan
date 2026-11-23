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
