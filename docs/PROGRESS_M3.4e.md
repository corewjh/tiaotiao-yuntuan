# M3.4e 伴奏打底 进度记录

分支：`neon/m3-4e-accompaniment`（基于 `main` `7a8cf41`）
主包增量上限：相对 `3,431,200 B` ≤ 1 KB（上限 `3,432,224 B`）。

## 块 21：统一时钟与节拍网格（完成）
- 新增 `minigame/src/music/clock.ts`：实现 `BeatGridClock`（BPM 100，半拍 `0.3 s`；首次落地以 `currentTime` 建第 1 拍网格；`≤ 60 ms` 立即发音，否则对齐下一半拍；同格最多 1 旋律音、最多顺延 2 格、超出丢弃；弹簧连奏起点对齐不受同格上限限制；`handleAudioResume` 恢复上下文、丢弃未播排程并挂起网格待下次落地重建）。
- 扩展 `minigame/src/music/player.ts` 与 `types.ts`：支持绝对时间戳 `whenSec` 排程、按时间戳追踪未播声部并提供 `discardPending()` / `resumeContext()`、代码现场合成 ~10 ms 白噪声高通（3 kHz, `-24 dB`）「嗒」声（不支持 `createBuffer` / `createBiquadFilter` 时静默跳过）、以及实录回调 `setRecorder`（不录「嗒」）。
- 主包 `minigame/src/index.ts` 与 `minigame/src/core/types.ts` 接入可选钩子 `onAudioResume?()`（仅在 `onShow` 和 `resume` 转发）。
- 新增 3 组单元测试于 `tests/musicEngine.test.ts`（对齐规则与边界、合成「嗒」与切后台恢复及无滤波/InnerAudio 兜底、禁止 `setTimeout`/`setInterval` 静态检查）。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（603 项全过）；主包 `3,431,458 B`（+258 B），`subpkg_side4` `275,934 B`。
