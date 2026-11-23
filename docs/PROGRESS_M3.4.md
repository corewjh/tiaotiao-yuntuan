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
## 块 4：402 茉莉花（已完成）
- 曲谱数据：`minigame/subpkg_side4/song_moli.json`（由 `tools/levels/design_side4.ts` 生成），严格按 M3.4 §3 录入江苏民歌《茉莉花》1=F、4/4、14 小节、69 音（实际音域 C4–F5，末音 C4），含全部半小节和弦序列与 4 个加厚小节（2*、10*、13*、14*）。
- 402 关卡地形（`tools/levels/design_side4.ts` 生成写入 `minigame/subpkg_side4/levels.json`）：
  - 主路径 69 朵云（相邻竖直间距 30–38，均值 34.16，总高 2357），设 `-2`（第 23 音）与 `-3`（第 46 音）两个存档点，终点 5 朵 `-5` 云 + x=52 旗子。
  - 非主路径云 12 朵（占主路径 17.4% ≤ 20%），含 7 朵弹簧（仅放非主路径，每 9 朵主路径云配 1 个）与 5 朵中性普通云；4 只主线巡逻小怪（均在起步一屏之上、不挡主路径）。
  - 经四角色无二段跳物理模拟验证全通（无受伤、不出镜头底边）；经 `designLevelStars` 补星并 `auditLevel` 复核，可达星星 `100/100`（≥ 100，0 不可达）。
- 通用曲谱/配色与 402 控制器：
  - `minigame/src/music/song.ts`：五声配色（do 红、re 橙、mi 黄、sol 青、la 蓝，同音高八度明度更高）、非主路径避让和弦音（C4–C5、避开旋律 ±2 半音）、402 原曲时值回放构建（BPM 100，踩中 0 dB+短混响，跳过 -12 dB 无混响，跳过率 > 40% 显示「原曲回放」与「你踩了 X/69 个音」，否则「你的演奏」）。
  - `minigame/src/side4/songPlay.ts` & `index.ts`：推进/跳过/原地或回退只响和弦单音/非主路径 -9 dB 避让音、云上平时不显示唱名而踩中弹出唱名、失命回存档点截断进度与记录、结算页云带滚动回放（含跳过/重听）。
- 测试：新增 `tests/side4Song.test.ts`（4 条：曲谱 69 音/音域/和弦核对、402 布局间距/占比/弹簧/小怪/四角色无二段跳可达/100 颗可达星、推进/跳过/回退/避让/加厚/存档点截断/配色与唱名、402 回放时值与 40% 跳过率阈值）。
- 验证：590/590 通过，typecheck / build 通过；主包 `3,431,200 B`（+3,248 B，本块 +0 B），`subpkg_side4` `235,852 B`。
## 块 5：文档与 Draft PR（已完成）
- `docs/GAME_RULES.md`：新增 §18「外传 4『云之歌』原型 [本作]」，简述 401/402、音频底层与回放规则并指向 `DEV_SPEC` M3.4。
- `docs/ASSETS.md`：新增 §4.15，记录 `subpkg_side4` 25 个八音盒采样（单文件 4,388–5,015 B，小计 117,702 B）及分包脚本/数据精确体积（合计 `235,852 B`）。
- 最终验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（590/590，含回放快照 `tests/fixtures/replay_m33b.json.gz` 零改动全过）；主包 `3,431,200 B`（相对基线 `3,427,952 B` 增量 `+3,248 B` ≤ 5 KB），`subpkg_side4` `235,852 B`。
- 已创建 Draft PR：「M3.4 外传 4 云之歌原型」。

## 块 6：M3.4b 曲谱文件化（已完成）
- 新增曲谱源文件 `tools/songs/moli.song.json`（含 `slug`/`title`/`levelId`/`key`/`tonicMidi`/`bpm`/`timeSignature`/`melody`/`chords`/`thickenedBars`/`allowClash: ["11:2"]`）。
- 通用设计器 `tools/levels/design_side4.ts`：支持 `--song <slug>` 与全量构建；解析简谱字符串并严格校验拍数、C4–C6 音域、通用和弦解析（`parseChordVoicing`）及整拍小二度碰撞（`allowClash` 白名单）。
- 运行时去硬编码：`minigame/src/side4/songPlay.ts` 与 `index.ts` 按关卡 `side4.song` 字段动态读取 `subpkg_side4/<song>.json`（不再内嵌 `song_moli.json`，`subpkg_side4` 反向缩小约 15 KB）。
- `docs/AUDIO.md` 新增 §5「加一首歌」四步流程。
- 测试：新增 2 条回归与校验测试（锁定重跑 `moli.song.json` 后 `song_moli.json` 与 402 逐字节一致、校验器四类报错、动态加载非 moli 曲谱）。
- 验证：592/592 通过，typecheck / build 通过；主包 `3,431,200 B`（+0 B），`subpkg_side4` `220,975 B`。

## 块 7：402 弹簧飞过连奏（已完成）
- `minigame/src/side4/songPlay.ts`：
  - 踩非主路径弹簧进入「飞过」状态，持续到下次落地或 `vy >= 0`；每帧（复用既有 `WorldMod.stepAfter`，不改物理）顺序检测主路径 `progress + 1` 云顶是否已低于角色脚底（`p.y < cloud.y`），连续推进并记为「飞过」，同帧越过多个音按 70 ms 间隔排开，和弦变更照常换伴奏。
  - 落地到刚飞过的最后一朵（`j === progress`）不再重复发音；`j > progress` 正常推进并记跳过；`j < progress` 仅响和弦音。
  - 失命回存档点同步截断 `flown` 记录。
- `minigame/src/music/song.ts`：「飞过」计入已奏出（0 dB + 短混响），高跳过率副标题改为「你奏出了 X/69 个音」。
- 402 全部 7 个弹簧实测飞过音数（从其下方锚云起跳踩弹簧至最高点）：
  1. 弹簧 #1（y=2270，锚点 #7）：飞过 **2 音**（#8 C5、#9 C5）
  2. 弹簧 #2（y=1953，锚点 #16）：飞过 **3 音**（#17 F5、#18 D5、#19 C5）
  3. 弹簧 #3（y=1637，锚点 #25）：飞过 **3 音**（#26 A4、#27 C5、#28 D5）
  4. 弹簧 #4（y=1340，锚点 #34）：飞过 **2 音**（#35 C5、#36 A4）
  5. 弹簧 #5（y=1023，锚点 #43）：飞过 **3 音**（#44 F4、#45 A4、#46 G4）
  6. 弹簧 #6（y=731，锚点 #52）：飞过 **3 音**（#53 A4、#54 C5、#55 G4）
  7. 弹簧 #7（y=429，锚点 #61）：飞过 **3 音**（#62 F4、#63 G4、#64 A4）
- 测试：`tests/side4Song.test.ts` 新增弹簧飞过顺序、70 ms 同帧间隔、落地不重复发音、回放 0 dB + 短混响与文案校验及 7 弹簧全测。
- 验证：593/593 通过，typecheck / build 通过；主包 `3,431,200 B`（+0 B），`subpkg_side4` `223,629 B`。
## 块 8：401 相对音高与和弦区配色（已完成）
- `minigame/src/music/harmony.ts`：
  - 移除预分配与关卡 id 种子，改为完全确定性的 `RelativeFreePitcher` 状态机（零 `Math.random`）：首音取第 1 带最接近 E4 的和弦音；同带内按 `dy = lastY - y` 分 4 档（`<12` 按左右方向 1 步、`12..49` 1 步、`50..99` 2 步、`>=100` 3 步），邻音仅作经过音且下一音必回和弦音、2 步及以上必落和弦音、同带相邻差 ≤ 7 半音；换带取新和弦最近和弦音（等距取高）；换段低于下限升八度、越界反向折返；同云连踩沿和弦琶音上行；终点取不低于 C5 的最近主音 C。
  - 新增低饱和和弦区配色 `FREE_CHORD_COLORS`（C 暖白、G 浅蓝、Am 浅紫、F 浅绿；加厚带亮度约 +10%）。
- `minigame/src/side4/freePlay.ts`：接入 `RelativeFreePitcher`、存档点状态快照恢复、普通云按和弦区着色（尖刺/消失/弹簧/移动/终点云保留原样）与落地弹出唱名。
- 测试：`tests/side4FreePlay.test.ts` 新增 1,000 条固定种子随机落地序列验证（音区、和弦音 ≥ 70%、同带 ≤ 7 半音、邻音后必和弦音、fa/si、确定性），以及换带/越界/换段/终点/配色测试。
- 验证：594/594 通过，typecheck / build 通过；主包 `3,431,200 B`（+0 B），`subpkg_side4` `230,264 B`。
## 块 9：新关 403 音阶天梯（已完成）
- 章节表：`minigame/src/core/sideChapters.ts` 第 4 行更新为 `ids: [401, 402, 403]`、`stageNames: ["自由谱曲", "茉莉花", "音阶天梯"]`（保持 `devOnly: true, boss: false`，主包仅增 +33 B）。
- 离线分层与关卡生成：`tools/levels/design_side4.ts` 原样复制主线 1-1 至 403（云、敌人、星星与 401 完全一致），新增 `assignCloudLayers` 将全部 139 朵可落脚云按 y 从下往上（相邻 ≤ 12 合并）离线分为 **52 层**（0–50 攀爬层 + 51 终点层），每朵云的 `layer` 写入 `levels.json` 的 `side4.clouds`（运行时不再分层）。
- 通用音阶天梯引擎 `minigame/src/music/ladder.ts`（不 import `core`/`side*`）：
  - C 大调层号 `mod 12` 映射 `1 2 3 4 5 6 7 1' 2' 3' 4' 5'`；三段上移（底段 C4 起、中段 E4 起、顶段 G4 起，超出 C6 自动降八度）。
  - 自动配和弦（当前和弦包含则不变，否则 `1→C / 2→G / 3→Am / 4→F / 5→C / 6→F / 7→G`，低音落根音 -9 dB），保证每个落地音必为当前和弦的和弦音。
  - 循环点（从 5' 往上进入 1 的新循环）强制换 C 并加厚（+3 dB + 高八度弱音）；普通层不加厚；终点发主音 C、和弦 C 并加厚。
  - 二段跳经过音（两音非相邻非相同时，落地前插 1 个十六分音符经过音）；7 音级配色（沿用 402 五色，新增 4 绿、7 紫，高八度更亮）。
- 403 控制器 `minigame/src/side4/ladderPlay.ts` & `index.ts`：接通同层重复发同音（不走琶音）、连跳（≤ 10 帧连续 3 次以上记八分音符）、弹簧按层飞过连奏（70 ms 间隔、落地不重复）、功能性云不着色、落地弹出唱名、存档点回退与 BPM 100 结算回放。
- 测试：更新 `tests/side4Skeleton.test.ts` 的 401–403 断言；新增 `tests/side4Ladder.test.ts`（7 条覆盖分层、循环、三段、自动和弦、循环加厚、经过音、连跳八分、同层重复、弹簧连奏、终点、7 色与功能云不着色）。
- 验证：601/601 通过，typecheck / build 通过；主包 `3,431,233 B`（+3,281 B，本块 +33 B），`subpkg_side4` `279,682 B`。
## 块 10：回放面板与按钮（已完成）
- `minigame/src/music/replay.ts`：
  - 外框改用游戏既有 9 宫格 `art.panel(..., "ui_panel")`（`x=61, y=8, w=646, h=190`，底部 `198 < 207`，与结算面板留 9 px 间距）。
  - 「重听」使用 `ui_btn_primary`、「跳过」使用 `ui_btn_secondary`，字体与描边沿用选关页 `drawButton` 的 `text()` 风格；按钮尺寸 `160×64`（≥ 150×64），按钮间距 `32`（≥ 24）。
  - 文字前用 Canvas 路径绘制小图标：「重听」循环箭头、「跳过」双三角。
  - 回放播完后隐藏「跳过」，「重听」在同行水平居中（`y=122, h=64` 不变，无布局跳动），命中区与绘制完全一致。
  - 音符条带改为圆角（`r=14`），音符按对应音级着色，当前音放大（`r=11`）并加白色描边。
- `minigame/src/side4/{freePlay,songPlay,ladderPlay}.ts`：将主包已传入的 `art` 透传给 `drawReplayOverlay`（主包零改动，+0 B），并为 401 回放音符补上音级颜色与唱名。
- 测试：更新 `tests/side4FreePlay.test.ts` 的居中重听点击位置；新增 `tests/side4ReplayUi.test.ts`（2 条：验证 `ui_panel` / `ui_btn_primary` / `ui_btn_secondary`、按钮尺寸与间距、图标路径、播完居中、圆角条带与白描边当前音，以及 375×667 和 414×896（含安全区）下与结算面板星星/分数/按钮零相交）。
- 验证：603/603 通过，typecheck / build 通过；主包 `3,431,233 B`（+3,281 B，本块 +0 B），`subpkg_side4` `283,082 B`。
## 块 11：文档与更新 PR #38（已完成）
- `docs/GAME_RULES.md` §18 同步更新 M3.4b 全部规则（3 关 401/402/403、401 相对音高与和弦区着色、402 曲谱文件化与弹簧飞过连奏、403 音阶天梯 52 层离线分层与自动配和弦、三关共用回放面板）。
- `docs/ASSETS.md` §4.15 更新 `subpkg_side4` 最终明细与总计（`283,082 B`，新增图片解码内存 `0 B`）。
- 最终验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（603/603，回放快照 `tests/fixtures/replay_m33b.json.gz` 零改动）；M3.4 + M3.4b 合计主包 `3,431,233 B`（相对基线 `3,427,952 B` 净增 `+3,281 B` ≤ 5 KB），`subpkg_side4` `283,082 B`。
- 已更新 Draft PR #38 描述（补充 402 7 个弹簧各自飞过音数、1-1 离线分层 52 层、主包与分包最新统计及 M3.4b 改动说明），保持 draft 状态。

## 块 12：M3.4c 402 跳过音改为空拍（已完成）
- `minigame/src/music/{types,theory,song,scheduler,replay}.ts`：
  - 删除 `SKIPPED_REPLAY_DB`，`ReplayNote` 新增 `rest?: boolean`。
  - `buildSongReplay` 将跳过音标记为 `rest: true, hit: false`（原谱时值与 `totalSec` 不变），`ReplayScheduler.flush` 对空拍不发旋律音但照常播和弦伴奏。
  - `drawReplayOverlay` 将跳过音绘为灰色空心圆（`#9AA3B5`，描边 `2 px`，无填充），已奏出（含弹簧飞过）音保持原色实心圆；跳过率 > 40% 副标题「你奏出了 X/69 个音」保留。
- 测试：`tests/side4Song.test.ts` 更新回放断言，新增跳过第 5、6、20 音测试（零旋律发音、伴奏照常、总长不变、灰色空心圆绘制）。
- 验证：604/604 通过，typecheck / build / size 全过；主包 `3,431,233 B`（+3,281 B，本块 +0 B）。
## 块 13：删掉 401 自由谱曲，403 音阶天梯改为 401（已完成）
- 章节表：`minigame/src/core/sideChapters.ts` 第 4 行改为 `ids: [401, 402]`、`stageNames: ["音阶天梯", "茉莉花"]`（仍为 `devOnly: true, boss: false`，主包反而减少 33 B 回到 `3,431,200 B`）。
- 关卡与设计器：`tools/levels/design_side4.ts` 改为直接生成 401（音阶天梯，复制 1-1，52 层离线分层）与 402（《茉莉花》），`minigame/subpkg_side4/levels.json` 仅保留 `[401, 402]` 并删除 403。
- 清理自由谱曲代码：删除 `minigame/src/side4/freePlay.ts` 与 `tests/side4FreePlay.test.ts`；精简 `minigame/src/music/harmony.ts`（删除 `RelativeFreePitcher`、`FREE_CHORD_COLORS` 等仅自由谱曲代码）；`minigame/src/side4/index.ts` 默认将非曲谱关分派到 `createLadderPlayMod`。
- 存档与测试：更新 `tests/side4Skeleton.test.ts`（断言 `[401, 402]`、`1 · 音阶天梯`、`2 · 茉莉花`，并验证旧存档残留 403 键会被静默忽略）、`tests/musicEngine.test.ts` 与 `tests/side4Ladder.test.ts`（迁入 1-1 原样复制与回放截断/按钮测试）。
- 验证：600/600 通过，typecheck / build / size 全过；主包 `3,431,200 B`（+3,248 B，本块 -33 B），`subpkg_side4` `247,070 B`。
## 块 14：天梯模进乐句与层对和弦（已完成）
- `minigame/src/music/ladder.ts` & `harmony.ts`：
  - 取消三段上移，每 12 层一轮全部从 C4 开始，偶数轮（0/2/4）用乐句 A（三度模进 `1 3 2 4 3 5 4 6 5 7 6 1'`，C4–C5），奇数轮（1/3）用乐句 B（琶音上行 `1 5 3 6 4 1' 5 2' 6 3' 4' 5'`，C4–G5），全部在 C4–C6 采样范围内。
  - 和弦按层对 `(0,1)..(10,11)` 固定：A = `C、G7、C、F、G、Am`，B = `C、Am、F、G、Am、G7`，取消旧的自动查表规则；两张表 24 个槽位逐个验证均为所属和弦的和弦音。
  - 落到任意层（跳层/下跳/同层重复）直接用该层音高与该层和弦；循环点（槽位 0 上升）强制换 C 并加厚，终点固定发 `1'`（C5 = 72）、和弦 C 并加厚；换和弦时低音落根音 `-9 dB`。
  - 二段跳经过音改为仅当两落地音相差纯四度（≥ 5 半音）时插入 1 个 C 大调音阶邻音十六分经过音。
- 离线配色：`tools/levels/design_side4.ts` 将每层旋律音对应七色离线写入 `levels.json` 的 `side4.layerColors` 与 `side4.clouds[].color`，功能性云不着色。
- 测试：`tests/side4Ladder.test.ts` 逐个断言 A/B 两张表 24 个音均在 C4–C6 且均为所属和弦音、跳层/下跳/同层重复、循环点与终点 `1'`、≥ 5 半音经过音阈值与离线配色。
- 验证：599/599 通过，typecheck / build / size 全过；主包 `3,431,200 B`（+3,248 B，本块 +0 B），`subpkg_side4` `255,130 B`。
## 块 15：天梯回放固定拍对齐与低音伴奏（已完成）
- `minigame/src/music/{types,scheduler,replay,ladder}.ts` & `minigame/src/side4/ladderPlay.ts`：
  - 新增 `buildLadderReplay` 替换旧的真实间隔映射：普通落地 1 拍、连跳（≤ 10 帧连续 3 次及以上）与弹簧飞过 0.5 拍、经过音 0.25 拍从前音时值槽扣出（保持拍点对齐）、每轮末音（槽位 11 / 进下一轮前末音 / 终点）延长至 2 拍。
  - 同一层连续重复落地最多保留 2 个，超出删掉；往下跳的音完整保留。
  - 新增 2 拍周期低音伴奏轨道 `bassEvents`：第 1 拍弹当前和弦根音（-9 dB）、第 2 拍弹五音（-12 dB），复用现有八音盒采样、零新增音频文件；`ReplayScheduler` 统一前瞻调度并支持超过 30 秒截取最后 30 秒与 1.5 秒淡入。
- 测试：`tests/side4Ladder.test.ts` 新增固定拍量化测试（忽长忽短真实间隔仅产出 `{0.25, 0.5, 1, 2}` 拍、同层连踩 5 次保留 2 个、下跳保留、每 2 拍根音 -9 dB / 五音 -12 dB 对齐调度、30 秒截断淡入与按钮交互）。
- 验证：599/599 通过，typecheck / build / size 全过；主包 `3,431,200 B`（+3,248 B，本块 +0 B），`subpkg_side4` `258,896 B`。
## 块 16：文档与更新 PR #38（已完成）
- 同步更新 `docs/GAME_RULES.md` §18、`docs/AUDIO.md` §5、`docs/ASSETS.md` §4.15 与 `docs/PROGRESS_M3.4.md`。
- 最终验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（599/599，回放快照 `tests/fixtures/replay_m33b.json.gz` 零改动，未提交 `project.config.json`）；M3.4 + M3.4b + M3.4c 合计主包 `3,431,200 B`（相对基线 `3,427,952 B` 净增 `+3,248 B` ≤ 5 KB，余 `1,872 B`），`subpkg_side4` `258,896 B`。
- 已更新 Draft PR #38 描述（补充 M3.4c 全部改动、新增/修改/删除的 PR 测试清单、主包与分包最新大小），保持 draft 状态。

## 块 17：M3.4d 乐句 C、A→C→B→C 轮换与 C6 收尾（已完成）
- `minigame/src/music/ladder.ts`：
  - 新增回落型乐句 C（`1' 6 | 5 3 | 4 2 | 3 1 | 2 7 | 1 3`，层对和弦 `Am、C、G7、C、G、C`），A/B 保持不变，36 个槽位全部在 C4–C6 采样范围内且均为所属和弦的和弦音。
  - 轮换顺序改为 `A → C → B → C`（第 0 轮 A、第 1 轮 C、第 2 轮 B、第 3 轮 C）。
  - 1-1 实际 51 攀爬层 + 1 终点层无冲突：最后 3 攀爬层（48/49/50）固定发 `1' 3' 5'`（C5/E5/G5，和弦 C），终点层（51）固定发 `1''`（C6=84，和弦 C，加厚，回放 2 拍）；非 51 攀爬层亦按最后 3 层 + 终点自适应。
  - 循环点（每轮槽位 0）废除强制换 C，改按各变体首个和弦（C 变体为 `Am`）并保持加厚。
- `tools/levels/design_side4.ts`：重算并写入 401 离线 `layerColors` 与 `clouds[].color`。
- 测试：`tests/side4Ladder.test.ts` 逐个断言 A/B/C 共 36 槽位和弦音、4 处换轮接缝（A→C `C5→C5`、C→B `E4→C4`、B→C `G5→C5`、第 3 轮 C→收尾 `E4→C5`）、C 变体循环点用 `Am` 加厚、最后 3 层 `1' 3' 5'` 与终点 `C6`。
- 验证：599/599 通过，typecheck / build / size 全过；主包 `3,431,200 B`（+3,248 B，本块 +0 B），`subpkg_side4` `260,592 B`。
## 块 18：回放按个人节奏量化、装饰音与下掉衰减（已完成）
- `minigame/src/music/ladder.ts` & `minigame/src/side4/ladderPlay.ts`：
  - 按本局所有普通落地间隔（排除连跳、经过音、弹簧飞过）的中位数 `m` 量化普通落地时值：`< 0.75m` 记 `1/2` 拍、`< 1.5m` 记 `1` 拍、其余 `2` 拍；连跳/弹簧飞过仍 `1/2` 拍，经过音 `1/4` 拍从前音扣出，终点 `2` 拍；不补齐整小节，每轮末音后加 `1` 拍休止呼吸（取代旧的每轮末音 2 拍）。
  - 同层反复跳（取代最多保留 2 个）：前 2 下正常、第 3–6 下为 `1/4` 拍 `-6 dB` 装饰音、第 7 下起回放不发声（现场照常）。
  - 连续往下掉：第 1 次正常、第 2–3 次 `-6 dB / 1/2` 拍、第 4 次起 `-9 dB / 1/4` 拍，一旦往上落地即恢复正常（现场不衰减）。
  - 2 拍低音伴奏与 BPM 100 / 30 秒截断淡入随新时间线工作。
- 测试：`tests/side4Ladder.test.ts` 验证快/慢/忽快忽慢三位玩家产出不同时值分布且仅含 `{0.25, 0.5, 1, 2}` 拍与 1 拍呼吸、同层 8 次产出 2 正常 + 4 装饰 + 2 不发声、连续下掉 5 次衰减与上跳恢复、终点 2 拍与低音伴奏对齐。
- 验证：599/599 通过，typecheck / build / size 全过；主包 `3,431,200 B`（+3,248 B，本块 +0 B），`subpkg_side4` `264,072 B`。
## 块 19：弹簧 150 ms 连奏与渐强（已完成）
- `minigame/src/side4/songPlay.ts` & `ladderPlay.ts`：`SPRING_FLYOVER_STAGGER_SEC` 从 `0.07` 统一改为 `0.15`（150 ms = 十六分音符），401 天梯与 402 茉莉花同步生效。
- `minigame/src/music/{types,scheduler,ladder}.ts`：
  - 第 2、3 轮（乐句 B 与第二个 C）每个旋律音叠加一层高八度弱音（`OCTAVE_DOUBLE_DB`），`midi + 12 > 84`（超过 C6）的不加（现场与回放一致）。
  - 伴奏音量逐轮渐强：第 0、1 轮根音 `-9 dB` / 五音 `-12 dB`；第 2、3 轮及收尾/终点根音 `-6 dB` / 五音 `-9 dB`（现场和弦伴奏与回放 2 拍低音伴奏同步渐强）。
- 测试：更新 `tests/side4Song.test.ts` 的 150 ms 弹簧间隔断言；`tests/side4Ladder.test.ts` 新增块 19 专项测试（150 ms 同帧间隔、第 2/3 轮高八度叠加及超 C6 剔除、逐轮伴奏渐强）。
- 验证：600/600 通过，typecheck / build / size 全过；主包 `3,431,200 B`（+3,248 B，本块 +0 B），`subpkg_side4` `265,618 B`。
## 块 20：文档与更新 PR #38（已完成）
- 同步更新 `docs/GAME_RULES.md` §18、`docs/AUDIO.md` §5、`docs/ASSETS.md` §4.15 与 `docs/PROGRESS_M3.4.md`。
- 最终验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（600/600，回放快照 `tests/fixtures/replay_m33b.json.gz` 零改动，未提交 `project.config.json`）；M3.4 + M3.4b + M3.4c + M3.4d 合计主包 `3,431,200 B`（相对基线 `3,427,952 B` 净增 `+3,248 B` ≤ 5 KB，余 `1,872 B`），`subpkg_side4` `265,618 B`。
- 已更新 Draft PR #38 描述（补充 M3.4d 全部改动、测试变动清单与最新包体统计），保持 draft 状态。
