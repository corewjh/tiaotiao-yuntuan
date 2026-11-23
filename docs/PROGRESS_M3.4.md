# M3.4 外传 4「云之歌」原型进度

- 分支：`neon/m3-4-cloud-song`（基于 `main` `7cf1891`）
- 基线主包大小：`3,427,952 B`（增量上限 ≤ 5 KB，即 ≤ `3,433,072 B`）

## 块 1：章节骨架（已完成）
- `minigame/src/core/sideChapters.ts`：
  - `SideChapterDef` / `SideArtSpec` 增加通用可选字段 `devOnly?: boolean`、`boss?: boolean`、可选 `mainlineGate` / `unlockKey` / `music` / `art.atlas` / `art.requiredFrames`，并支持空 `backgrounds` 回落主包 `morning` 背景。
  - `SIDE_CHAPTER_DEFS` 新增第 4 行：`chapter: 4`、`ids: [401, 402]`、`devOnly: true`、`boss: false`、`packageName: "side4"`、`root: "subpkg_side4"`、`script: "side4.js"`、标题「外传 4 · 云之歌」、关卡名「自由谱曲」「茉莉花」、无 BGM、无独立图集。
  - 新增 `sideMusic(chapter)`、`SidePackageName`；`canEnterSide` 对无 `mainlineGate` 章节返回 `true`，`buySide` 对无 `unlockKey` 章节返回 `null`，`restoreSideProgress` 对 `devOnly` 章节默认解锁全部关卡。
- 主包通用适配（无章节号硬编码）：
  - `minigame/src/scenes/side.ts`：`SIDE_CHAPTERS` 默认只含非 `devOnly` 章节，`visibleSideChapters(showDevOnly)`、`sideHubActionAt`、`drawSideHub` 支持 `showDevOnly` 参数（默认 `false`）。
  - `minigame/src/index.ts`：向 `drawSideHub` / `sideHubActionAt` 传入 `devBuild`；`startSideLevel` 校验 `devOnly && !devBuild`，BGM 改调 `sideMusic(chapter)`。
  - `minigame/src/platform/side.ts`：`readLevels` 按 `boss !== false` 决定最后一关类型。
  - `minigame/src/platform/storage.ts`：`loadSideUnlocked` 跳过无 `unlockKey` 章节。
  - `minigame/src/platform/audio.ts`：`setMusic(null)` 停播 BGM。
  - `minigame/src/platform/diagnostics.ts`：`PackageName` 改为推导自 `SidePackageName`。
  - `minigame/src/render/artwork.ts`：`loadSide` 跳过无 `atlas` 的图集读取。
  - `tools/memory_report.ts`：跳过无图片资源的外传分包。
- 分包与代码分层：`minigame/game.json` 登记 `subpkg_side4`，新增 `minigame/subpkg_side4/{game.js,levels.json}`、`minigame/src/music/index.ts`、`minigame/src/side4/index.ts`，打包出 `subpkg_side4/side4.js`。
- 测试：
  - 按授权更新 `tests/sideRegistry.test.ts` 的 3 处断言。
  - 新增 `tests/side4Skeleton.test.ts`（6 条：通用字段、层级 import 隔离、release 隐藏/dev+trial 显示、加载失败重试、无 BGM 进入）。
- 验证：576/576 通过，typecheck / build 通过；主包 `3,429,382 B`（+1,430 B），`subpkg_side4` `1,961 B`。

## 块 2：音乐引擎（已完成）
- 采样生成脚本：`tools/audio/gen_cloud_song_samples.py`（纯 Python 标准库 + ffmpeg，零外部依赖，确定性合成），选用**八音盒（Music Box）**音色，生成 C4–C6（MIDI 60–84）共 25 个单音 MP3（单声道 22.05 kHz CBR 48 kbps）至 `minigame/subpkg_side4/samples/n60.mp3..n84.mp3`；单文件最大 `5,015 B`（≤ 6 KB），总计 `117,702 B`（≤ 200 KB）。
- 通用音乐引擎 `minigame/src/music/`（不 import `side*`，仅 type-import `core/types.ts`）：
  - `types.ts`、`theory.ts`：`dbToGain` 统一按 dB 换算增益（伴奏 `-9 dB`、加厚 `+3 dB`、跳过音 `-12 dB`）、`resolveSample`、`replaceLandingJump`。
  - `player.ts`：`CloudMusicPlayer` 首选 `wx.createWebAudioContext()`，进关异步预解码 25 个 `AudioBuffer` 常驻内存，落地时直接 `source.start(ctx.currentTime)` 零磁盘 IO 调度（预计延迟 ~10–25 ms ≤ 50 ms），支持 `playbackRate` 移调、滑音、多抽头短混响、`-9 dB` 和弦伴奏；WebAudio 不可用时自动降级到 `InnerAudioContext` 6 路池（不加伴奏）。受「音乐」开关控制，不受「音效」开关影响。
  - `scheduler.ts`：`ReplayScheduler` 基于 150 ms 前瞻窗口调度结算回放，支持淡入、跳过、重听、停止。
  - `index.ts`：统一导出与 `createWxMusicHost()`。
- 主包最小钩子：`core/types.ts`（纯类型：`WorldMod` 补结算回放与停音钩子）、`platform/side.ts`（`SideAttachContext`）、`index.ts`（传入开关查询、结算回放/停音钩子，主包增量控制在 5 KB 内）。
- 测试：新增 `tests/musicEngine.test.ts`（6 条：25 个采样体积与格式、dB 换算与 jump 替换、假 WebAudio 调度/滑音/混响/伴奏/开关、InnerAudio 6 路降级与无伴奏、ReplayScheduler 前瞻与跳过重听、`side4.attach` 落地集成）。
- 验证：582/582 通过，typecheck / build 通过；主包 `3,431,200 B`（+3,248 B），`subpkg_side4` `137,330 B`。
## 块 3：401 自由谱曲（已完成）
- 关卡数据：`tools/levels/design_side4.ts` 原样复制主线 1-1（266 行，云、敌人、星星一字未改），写入 `minigame/subpkg_side4/levels.json` 的 id 401。
- 通用和声与音高分配 `minigame/src/music/harmony.ts`：
  - C 大调 C–G–Am–F 每 320 单位循环；每带和弦音 + 五声邻音，确保和弦音占比 ≥ 60%（目标约 72%），严格限制 fa 仅在 F 带、si 仅在 G 带。
  - 三等分音区上移（C4–G5 → E4–A5 → G4–C6，优先级高于带内上行），同带同段内高度越高音越高，由关卡 id 做确定性种子（不用 `Math.random`）。
  - 终点云固定发主音 C（C6）；同云连续踩沿当前和弦琶音上行并在到顶后回原音；每 3 个和弦带加厚一次（+3 dB + 高八度弱音）。
- 通用结算回放 `minigame/src/music/replay.ts`：
  - `buildFreeReplay`：最多记录 256 个落地音，BPM 100 映射八分/四分时值、停顿压至 ≤ 2 拍、收在主音 C、超 30 秒截留最后 30 秒并开头淡入。
  - `drawReplayOverlay` / `replayActionAt`：结算面板上方云带滚动音符基础版，含「重听」「跳过」按钮。
- 401 控制器 `minigame/src/side4/freePlay.ts`：接通换带伴奏（低音落根音，-9 dB）、加厚、弹簧高八度+滑音、二段跳装饰音、存档点截断与结算回放。
- 测试：新增 `tests/side4FreePlay.test.ts`（4 条：1-1 原样复制、音高确定性/占比/fa-si/三段上移/带内单调/终点主音、同云琶音/换带根音伴奏/加厚/弹簧滑音/二段跳装饰音、回放 256 上限/BPM100/30 秒截断淡入/主音收尾/跳过重听）。
- 验证：586/586 通过，typecheck / build 通过；主包 `3,431,200 B`（+3,248 B，本块 +0 B），`subpkg_side4` `173,283 B`。
## 块 4：402 茉莉花（待做）
## 块 5：文档与 Draft PR（待做）
