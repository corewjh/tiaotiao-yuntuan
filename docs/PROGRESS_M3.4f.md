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

## 块 28：403 实时发声规则（完成）
- 新增 `minigame/src/music/musicBox.ts`（零 core/side* 运行时依赖，所有数值标 `TODO(verify)`）：锁定 C 大调五声音阶 `C4–C6`（11 音）；实现 A（三段高度 + 横向）/ B（11 音高度线性）/ C（行号哈希音级 + 分段八度 + 调试着色）三种音高来源；实现 BPM 116 节拍吸附（关 / 32 分 ≈ 65 ms / 16 分 ≈ 129 ms，默认关 0 延迟）；实现普通云（0 dB）/ 消失云（-6 dB、~120 ms 截短淡出 + M3.4e 白噪声高通「嗒」）/ 弹簧云（4 音上行五声琶音、70 ms 间隔、≤ C6）三种云声音记号；实现防吵（连踩同云每次 `-3 dB` 下限 `-12 dB`，根音与上方五度交替且锁死五声音阶 C4–C6，换云重置）。
- 扩展 `minigame/src/music/player.ts`、`types.ts`、`scheduler.ts`：支持短音截短与淡出（`durationSec`/`fadeOutSec`，纯 WebAudio 排程）、`DelayNode` 反馈余音总线（116 BPM 附点八分 `0.388 s`、反馈 `0.25`、湿声 `-12 dB`，不用 `ConvolverNode`）以及循环降调垫底长音（`C3–G3` 开放五度、`-18 dB`）。
- 完善 `minigame/src/side4/musicBoxPlay.ts`：接入 403 实时发声、统计计数、最近 8 音记录、以及仅存内存的调试开关（含原 BGM `audio/bgm_morning.mp3` 原样 / `-12 dB` 默认 / 静音；401/402 进关自动关闭延迟和垫底避免串扰）。
- 扩展 `tests/side4MusicBox.test.ts`：覆盖三种音高来源五声范围、默认 0 延迟与 32/16 分吸附等待上限、消失云截短+白噪声点击、弹簧 4 音上行 ≤ C6、连踩递减/交替/换云重置、BGM/垫底/DelayNode 余音开关与 C 模式着色。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（608 项全过）；主包 `3,432,235 B`（相对 `3,431,458 B` 增量 `+777 B`，块 28 零主包增量），`subpkg_side4` `309,071 B`。

## 块 29：403 局末成曲（完成）
- 在 `minigame/src/music/musicBox.ts` 实现 `buildMusicBoxSong()`（所有数值标 `TODO(verify)`）：按顺序（不按原始落地时刻）将记录音排到 116 BPM 八分音符格子（每小节 8 个八分音符），和弦按 `C / Am / F / G` 循环，每小节第 1 拍低八度根音（`-9 dB`）、第 3 拍低八度五度（`-12 dB`），每小节第 1 旋律音 `+3 dB`，消失云音保留 `short` 截短标记，结尾落 C 大三和弦（`C4 E4 G4 C5`）淡出；超长序列（> 112 音，如 200+ 音）截取末 112 音并加 1 s 淡入，避免卡顿或超出排程上限。
- 扩展 `minigame/src/music/replay.ts`、`scheduler.ts`、`types.ts`：`drawReplayOverlay` 支持自定义重播按钮文案（403 使用「重播这首」，完全复用 M3.4b 按钮位置与 9 宫格样式），`ReplayScheduler` 支持结尾和弦截短淡出与消失云短音。
- 接入 `minigame/src/side4/musicBoxPlay.ts`：`onClear` 自动合成并排程播放成曲，`stepClear`/`drawClear`/`touchClear` 完整接管结算页回放与「重播这首」/「跳过」，`onReset` 支持存档点截断与重开清空。
- 扩展 `tests/side4MusicBox.test.ts`：覆盖八分音符格对齐、C-Am-F-G 循环、第 1 拍根音 / 第 3 拍五度、小节首音 +3 dB、消失云短音、结尾 C4-E4-G4-C5 淡出、200 音超长序列截断与流畅排程、以及结算页自动播放与「重播这首」复用 M3.4b 布局断言。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（609 项全过）；主包 `3,432,235 B`（相对 `3,431,458 B` 增量 `+777 B`，块 29 零主包增量），`subpkg_side4` `315,526 B`。

## 块 30：403 调试面板（完成）
- 新增 `minigame/src/side4/musicBoxPanel.ts`（全部位于 `subpkg_side4`）：实现位于左上暂停气泡下方（`x=16, y=120`，不遮挡操作区/暂停/HUD/胶囊）的可收起调试面板，默认收起为「调试 ▼」胶囊，展开后含块 28 全部 5 组开关（音高 A/B/C、吸附 关/32分/16分、BGM 原样/-12dB/静音、垫底 关/开、余音 关/开）、实时统计行（已发音数、弹簧次数、消失云次数、连踩同云最长次数）以及最近 8 个音列表（音名、高度、云类型、触发延迟 ms）。所有开关仅存内存不写存档；正式版（`showDevTools = false`）下 `draw` 与 `touch` 恒不渲染、不拦截。
- 主包最小转发钩子：`minigame/src/core/types.ts` 的 `WorldMod` 新增可选 `touchPlay?(x, y)`，`minigame/src/index.ts` 在 `active === "playing"` 分支转发至 `world.sideMod.touchPlay`（位于 `actionAt` 之后、`controls.start` 之前，不干扰暂停按钮且拦截面板内点按），增量 `+204 B`（累计 `+981 B ≤ 1 KB`）；绘制直接复用现有 `drawHud`，零改动 core 渲染器。
- 扩展 `tests/side4MusicBox.test.ts`：断言面板触发延迟与实际排程 `startTime - landTime` 一致（含 0 ms 与 16 分吸附等待）、最近 8 音截断与 4 项统计准确、5 组开关可点按且零存档写入、正式版下完全不可见且不拦截触控。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（610 项全过）；主包 `3,432,439 B`（相对 `3,431,458 B` 累计增量 `+981 B ≤ 1 KB`），`subpkg_side4` `323,723 B`。

## 块 31：文档与 PR #39 更新（完成）
- 同步更新 `docs/GAME_RULES.md` §18（402 回到 M3.4d 听感；新增 403「音乐盒」`[本作]` Demo + `TODO(verify)` 全规则）、`docs/AUDIO.md` §5 与 `docs/PROGRESS_M3.4f.md`。
- 最终核验：`npm run build`、`npm run typecheck`、`npm run size`、`npm test`（610/610 全过）；主包 `3,432,439 B`（相对 M3.4e 基线 `3,431,458 B` 增量 `+981 B ≤ 1,024 B`），`subpkg_side4` `323,723 B`；`tests/fixtures/replay_m33b.json.gz`、401/402 几何、`constants.ts` 与 core 渲染器均零改动；未新增任何音频文件。
- 更新 PR #39（保持 draft）：补充 M3.4f 块 26–31 改动摘要、主包增量字节明细、分包体积、块 28 全部开关默认值与完整改动测试清单（含授权追加的 `tests/side4Ladder.test.ts` 第 100–101 行）。

---

# M3.4g 403 按 Muse 音乐盒方案对齐 进度记录（接 `main` `bd5c4ea`）

硬约束：新增部分**主包零增量**（相对 `3,432,439 B` 保持 `+0 B`），全部放在 `subpkg_side4`。

## 块 32：查「几个音不响」与诊断计数（完成）
### 排查到的不响 / 几乎听不见原因
1. **消失云成曲截短过短且无混响（主因之一）**：M3.4f 成曲中消失云 `shortDurationSec = 0.12 s`（线性淡出从 80 ms 起）、`reverb = false`，落在 `0.259 s` 八分格内几乎听不见。已改为 `0.18 s`、`-3 dB`（小节首音仍 `+3 dB`）、开启 `reverb` 并叠加白噪声碎裂「嗒」（`TODO(verify)`）。
2. **截断成曲首拍淡入过深（新发现实锤 bug）**：`ReplayScheduler.flush()` 原用 `-18 * (1 - t / fadeInSec)` 计算淡入衰减，截断曲 `t = 0` 时首音被压到 `-18 dB`（甚至 `-21 dB`），低于 `-12 dB` 听感门限。已将淡入衰减深度收窄至 `-9 dB`（使 `-3 dB` 消失云在 `t = 0` 仍 `≥ -12 dB`，`TODO(verify)`）。
3. **预解码竞态与异常未分类（`no_sample` / `other`）**：`sharedPlayer.preload()` 为异步解码，刚进关首跳若缓冲区尚空 `pickBuffer` 返回 `null` 会静默返回 `false`；`scheduleWebVoice` 抛异常时亦未分类。已在 `CloudMusicPlayer` 中维护 `lastFailureReason`（`no_sample` / `music_off` / `fallback` / `other`）并用 `try/catch` 兜底归类。
4. **`InnerAudioContext` 兜底池吞音与伴奏丢弃（`fallback`）**：无 WebAudio 时仅 6 路声部池，连续琶音/成曲会抢占正在播放的声部（已记录 `fallbackStolenCount`），且所有伴奏/低音直接返回 `false`（归入 `fallback` 计数）。
5. **超 C4–C6 取样移调核验**：`resolveSample` 将 `< 60` 钳位至 `n60`（C4）降调、将 `> 84`（如第 6 组 C6–A6，MIDI 84–93，最高倍率 `2^(9/12) ≈ 1.68x`）钳位至 `n84`（C6）升调，在预解码完成后不会取样失败。

### 改动与验证
- `minigame/src/music/types.ts`、`player.ts`、`scheduler.ts`、`musicBox.ts`、`side4/musicBoxPlay.ts`、`side4/musicBoxPanel.ts`：新增实时与成曲 `playNote` 返回 `false` 的分类计数（无样本 / 音乐关 / fallback / 其他）并展示在调试面板；修复消失云成曲参数（`0.18 s`、`-3 dB`、带 reverb、叠加碎裂「嗒」）与淡入下限。
- 新增 `tests/side4MusicBox.test.ts` 块 32 测试：校验含普通/消失/弹簧/连踩/第 6 组 A6 的短序列与截断长序列每个旋律音均至少排程 1 个声部、增益 `≥ -12 dB`、时长 `≥ 0.18 s`，以及 4 类丢音计数归类。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（611 项全过）；主包 `3,432,439 B`（**+0 B**），`subpkg_side4` `326,794 B`。


### 块 33：403 实时玩法按 Muse 默认规则对齐（已完成）
- **五声与八度**：默认音高方案切为 `M`（Muse 云朵固定音高，`MUSIC_BOX_PENTATONIC_MUSE` 仅用 `C D E G A`，高度三等分映射 4 / 5 / 6 组，最高 `A6 = 93`；调试面板新增 `八度顶 A6 / C6` 开关与 `IV低音 F / A` 开关，原 `A / B / C` 方案与 M3.4f 开关全部保留）。
- **云朵固定音高与五色映射**：进关生成后按从下到上、从左到右给每朵云分配 5 个音级（天蓝 `C`、薄荷绿 `D`、暖黄 `E`、橙 `G`、粉 `A`），保证任意相邻云朵不重音。消失云保留对应音高与五色半透明外观并叠虚线描边；弹簧保持原样。
- **节拍吸附、踩准奖励与和声**：默认 `116 BPM` 十六分音符吸附（`~129 ms`）；距最近 16 分格 `≤ 40 ms` 判定踩准（`+3 dB`、延音与混响更长、叠加五声高三度 `-6 dB`，采用 `C→E / D→G / E→G / G→C / A→C`，永不出现 `F` 或 `B`）。
- **余音与垫底**：默认开启附点八分 `DelayNode` 回声与多 tap 混响；默认静音原 BGM 并启用低八度 `C3`（`-18 dB`）持续垫底；每爬升到更高一层云额外拨动一次短根音 `C3`（`-15 dB`）。
- **弹簧琶音**：按弹飞最高点高度对应八度生成 4 音上行五声琶音（跨八度时落到最高点所在八度，受 `A6 / C6` 上限约束）。
- 调试面板统计新增 `踩准` 计数，并更新 `tests/side4MusicBox.test.ts` 中被新默认值取代的断言及新增块 33 全覆盖用例。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（612 项全过）；主包 `3,432,439 B`（**+0 B**），`subpkg_side4` `336,316 B`。


### 块 34：局末成曲按 Muse 六步与两遍播放对齐（已完成）
- **六步成曲与两遍结构**：`buildMusicBoxSong` 按 116 BPM 八分格排音、每 8 格一小节循环 `C–Am–F–G`，每小节第 1 拍低音根音（`-9 dB`）、第 3 拍低音五度（`-12 dB`，支持 `IV低音` 开关在 `F3/C3` 与全五声 `A3/E3` 间切换）。
- **每小节开放五度长音垫底**：新增 `ReplayPadEvent` 与 `sustain` 循环支持，每小节铺低八度开放五度长音（`-18 dB`：`C3-G3` / `A2-E3` / `F` 小节改用纯五声 `A2-E3` / `G2-D3`），持续整小节并在两遍间隙处收尾不跨休止。
- **小节首音与第二遍合唱**：第一遍每小节首音 `+3 dB` 并叠上方五声三度 `-6 dB`（`D→G`、`G→C`）；两遍间空 1 拍（2 个八分格）；第二遍每个旋律音都叠加五声高三度（`-6 dB`，消失音对应 `-9 dB`）。
- **收尾主和弦与回声**：第二遍结束后落 `C4–E4–G4–C5` 慢渐弱收尾，4 声部统一送入 `0.388 s` 附点八分 `DelayNode`（`feedback=0.42`、`wet=-9 dB`，形成 2–3 次衰减，`TODO(verify)`）。
- **排程上限与响度**：单遍截断上限调整为 `104` 音（13 小节 × 2 遍 + 1 拍休止 + 收尾 ≈ `56.4 s ≤ 60 s`）；`CloudMusicPlayer` 新增 `setMasterDb`，结算成曲切至 `MUSIC_BOX_SONG_MASTER_DB = -6.0 dB`（目标对齐原 BGM 响度约 `-16 LUFS`，`TODO(verify)`），重开恢复 `-3.5 dB`。
- **测试**：改写 `tests/side4MusicBox.test.ts` 中被两遍结构取代的块 29 断言，并新增块 34 测试校验两遍结构、1 拍间隙、第二遍全音三度、每小节垫底（`F` 小节 `A–E`）、`IV低音 F/A` 切换、收尾回声、`≤ 60 s` 上限及**非低音声部零 `F/B`（pc 5/11）**约束。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（613 项全过）；主包 `3,432,439 B`（**+0 B**），`subpkg_side4` `342,620 B`。


### 块 35：403 结算双面板（成曲面板 + 种类与音高面板，已完成）
- 新增 `minigame/src/side4/musicBoxClearUi.ts`（纯 Canvas 2D、零新增图片、全部位于 `subpkg_side4`，**主包零增量**），仅在 403 结算页取代 M3.4b 回放带，401 与 402 继续走旧回放带。
- **面板一·成曲面板**：
  1. 状态行覆盖四阶段与播完文案（结算页不出现「爬升中」），播放时显示「已到达目标高度 · 已停下 · 成曲播放中」。
  2. 数据行显示已收集音数与实际停点 / 目标高度（按现有 `ENDLESS.unitsPerMeter = 10` 换算为米）。
  3. 爬升进度条（百分比，到顶 100%）。
  4. **音高条**：每个单遍旋律音一根圆角彩色竖条（Muse 五色、高度随 MIDI 在 C4–A6 单调递增、粉色最高、下方标 `G4` 等音名）；播放时当前条粗粉框 + 微放大、播过正常、未播变淡；一屏约 9 根、当前条锚定靠右 1/3 并按 `scheduler.elapsedSec` 插值平滑左移；弹簧条下方画螺旋标记，消失云条用虚线描边。
  5. **完整音序**：顺序展示全部音名并标总数，超出一屏支持上下翻页滚动。
  6. **播放进度条**：显示 `已播 / 总音数`，第二遍重置进度条并标「第 2/2 遍」，播完满格。
  7. **按钮**：「重播这首」、「停止播放」，底部「再爬一次」与「返回选关」精准对齐 `menu.ts` 的 `CLEAR_RETRY` / `back_select` 命中框并透传点击，实现主包零字节变动。
- **面板二·种类与音高面板**（位于成曲面板下方，默认折叠、点击展开/收起）：
  1. 图例：5 颗普通云统一按「颜色圆点 + 音名 + 唱名」排布；单列消失云（虚线轮廓、「踩一次就碎，同一个音，更短更轻」）与弹簧云（螺旋标记、「弹飞 + 上行琶音」）。
  2. 本局统计四项：已弹音数、踩准节拍次数（标注「叠三度和声」）、弹簧弹飞次数、踩碎消失云朵数。
  3. 旋律流水：按时间倒序展示，每条格式如「`D5，32 米处 · 踩准节拍`」，支持翻页滚动。
- **测试**：改写 `tests/side4MusicBox.test.ts` 中块 29 对 403 结算按钮命中框的旧断言，并新增块 35 完整用例（单调条高、两遍精确高亮、双面板字段与交互、401/402 回归保持旧回放带）。
- 验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test` 全过（614 项全过）；主包 `3,432,439 B`（**+0 B**），`subpkg_side4` `366,890 B`。


### 块 36：文档同步、不变量复核与 PR #39 更新（已完成）
- 同步更新 `docs/GAME_RULES.md` §18 与 `docs/AUDIO.md` §5，记录 M3.4g 块 32–35 全部 Muse 默认规则、三处矛盾点取法、六步两遍成曲、结算双面板与分类丢音诊断。
- **最终不变量与包体核查**：
  - M3.4g（块 32–36）期间主包零改动，最终主包 `3,432,439 B`（相对 M3.4f 结尾 **+0 B**；相对 M3.4e 基线 `3,431,458 B` 累计 `+981 B ≤ 1 KB`）；`subpkg_side4` `366,890 B`。
  - 401、402 玩法与结算回放带、物理/判定、`constants.ts`、存档键、`tests/fixtures/replay_m33b.json.gz` 与 `data/levels.json` 全程未改动；零新增音频/图片文件；禁用 `ConvolverNode` / `setTimeout` / `setInterval`。
  - M3.4g 仅改写 `tests/side4MusicBox.test.ts` 中被新默认值/两遍成曲/双面板取代的断言，未改其他旧测试。
- 最终验证：`npm run build`、`npm run typecheck`、`npm run size`、`npm test`（614 项全过），已更新 Draft PR #39 描述。


---

# M3.4h 403 结算面板融入结算卡、消失云外观 进度记录（接 `main` `78fe65c`）

硬约束：主包**零增量**（相对 `3,432,439 B` 保持 `+0 B`），全部放在 `subpkg_side4`。

## 块 37：成曲面板融入结算页（已完成）
- **布局融入结算卡**：移除全屏深色遮罩，面板改为紧凑尺寸 `MUSIC_BOX_CLEAR_UI.box = { x: 61, y: 2, w: 646, h: 200 }`（底边 `202 < 207`，与 `menu.ts` / `resultCelebration.ts` 结算卡顶边 `y = 207` 留 5 px 间距，零重叠，`TODO(verify)`），底板与按钮统一改用 `art.panel(..., "ui_panel" / "ui_btn_primary" / "ui_btn_secondary")` 与 `REPLAY_INK` 文字风格。
- **精简内容（经需求方同意偏离 Muse 面板定版）**：删除状态行、数据行、爬升进度条、完整音序文字与整个面板二（图例、统计、旋律流水、折叠条），结算卡下方「重玩本关」「返回选关」直接使用默认结算卡按钮，不再透传点击；调试面板统计保留。
- **仅保留三项**：
  1. 平滑左滚 Muse 音高条（`C4` 占可用高度 `25%` 即 `17 px`，`A6` 占 `100%` 即 `68 px`，按 MIDI 线性拉开，保留音名、弹簧螺旋与消失云虚线描边，`TODO(verify)`）。
  2. 细播放进度条 + `n / N`（第二遍标「第 2/2 遍」）。
  3. 「重播」（从第 1 音开始）与「暂停 / 继续」按钮：`ReplayScheduler` 新增 `pause()` / `resume()`，暂停时 `stopAll()` 并回退游标到 `elapsedSec`（不调用 `AudioContext.suspend()`，不影响全局音效），继续时重排剩余所有音符与跨拍垫底。
- **测试**：改写 `tests/side4MusicBox.test.ts` 中被取代的块 29/35 面板断言并新增块 37 断言（与结算卡不相交、统一风格、25%–100% 线性条高、暂停/继续重排剩余音、重播归零、无面板二、401/402 回归保持旧回放带）。
- 验证：`npm test`（614/614）、`npm run typecheck`、`npm run build`、`npm run size` 全过；主包 `3,432,439 B`（**+0 B**），`subpkg_side4` `356,219 B`。

## 块 38：消失云外观（已完成）
- `minigame/src/side4/musicBoxPlay.ts` 的 `drawCloud` 中移除消失云的 `strokeRect` / `setLineDash` 虚线方框；改用与 `renderer.ts` 一致的 `plat_vanish` / `plat_vanish_${VANISH_TICKS - obj.vanish}` 碎裂帧 + Muse 配色 `tint`，保留原有半透明度（`0.72` / 碎裂中 `0.35`）。
- 更新 `tests/side4MusicBox.test.ts` 块 33/38 断言：验证 `drawCloud` 不再调用 `strokeRect` 或 `setLineDash`，且完整与碎裂态依次绘制 `plat_vanish`、`plat_vanish_1`、`plat_vanish_2` 并带对应 Muse 染色。
- 验证：`npm test`（614/614）、`npm run typecheck`、`npm run build`、`npm run size` 全过；主包 `3,432,439 B`（**+0 B**），`subpkg_side4` `356,068 B`。

## 块 39：文档与 PR #39 更新（已完成）
- 同步更新 `docs/GAME_RULES.md` §18 与 `docs/PROGRESS_M3.4f.md`，并更新 Draft PR #39 描述（列出经需求方同意的与 Muse 面板定版的偏离项、包体及测试变动）。
