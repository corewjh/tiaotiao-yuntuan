# M3.5「云之歌」改版进度记录

分支：`neon/m3-4e-accompaniment`（已合入 `origin/main` `78fe65c`，接在 M3.4h `3b2f3f2` 之后）
主包预算：删除部分不计，M3.5 新增主包代码总量 `≤ 8,192 B`（需求方已确认按未压缩 `minigame/game.js` 放宽至 8 KB；块 40 删除后 `minigame/game.js = 651,530 B` 作为新增追踪基线）。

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

## 块 42：云之歌入口与关卡（已完成）
- **外传列表移除外传 4**：`minigame/src/scenes/side.ts` 的 `visibleSideChapters` 恒返回外传 1–3（开发版与体验版也不显示外传 4），云之歌仅由声音设置进入；关卡页沿用外传样式，标题改为「云之歌」，返回按钮回首页。
- **清理旧 401/402 代码与资源**：删除 `tools/songs/moli.song.json`、`minigame/subpkg_side4/song_moli.json`、`minigame/src/side4/ladderPlay.ts`、`songPlay.ts`、`beatVisuals.ts`、`minigame/src/music/ladder.ts`、`song.ts`、`accompaniment.ts` 及对应旧测试 `tests/side4Ladder.test.ts`、`tests/side4Song.test.ts`、`tests/side4ReplayUi.test.ts`；将复用工具迁入 `harmony.ts`、`musicBox.ts`、`musicBoxPlay.ts`。
- **新三关生成与校验（全部跑过 `verifyNoDoubleJumpRoute` 四角色全通与 `auditLevel` 全星可达）**：
  - `401 B · 白云起音`：高度 `813`（~81 m），**仅普通云** `28` 朵（主路径 `20`、宽平台 `4`、消失 `0`、弹簧 `0`），`0` 敌人，星星 `50 / 50` 全可达，`TODO(verify)`。
  - `402 G · 高云逐响`：高度 `1496`（~150 m），普通 + 消失 + 弹簧共 `41` 朵（主路径 `33`、宽平台 `4`、消失 `4`、弹簧 `4`），`0` 敌人，星星 `65 / 65` 全可达，`TODO(verify)`。
  - `403 M · 漫云成曲`：高度 `2279`（227 m，逐字节未改），三种云共 `59` 朵（主路径 `51`、宽平台 `4`、消失 `6`、弹簧 `5`），`0` 敌人，星星 `80 / 80` 全可达。
- **三关统一玩法与存档**：三关均运行 M3.4g/h 音乐盒引擎与紧凑结算面板，开发版/体验版全部直接开放；`restoreSideProgress(..., 4)` 在无 `side4Rev: 2` 标记时清除旧 401/402 成绩，保存新成绩时写入同一 `sideProgress.v1` 键（不新增存档键）。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（598/598）、`npm run size` 全过。
  - 主包：`2,666,534 B`（`minigame/game.js`: `656,522 B` → **`656,821 B`**，块 42 主包新增 `+299 B`，累计 `5,291 B / 8,192 B`）；`subpkg_side4`：`355,993 B` → **`226,852 B`**（−129,141 B）。

## 块 43：结算面板「设为 BGM」（已完成）
- **按钮与二次确认（全在 `subpkg_side4`）**：`minigame/src/side4/musicBoxClearUi.ts` 在成曲面板底部并排放置三枚统一风格按钮（「重播」「暂停 / 继续」「设为 BGM」`ui_btn_secondary`），不遮挡结算卡。无存档时显示「设为 BGM」，点击直接保存并自动开启 BGM 开关、按钮变为「已设为 BGM」并在进度行弹出 2 秒短提示「已设为游戏 BGM」（`SET_BGM_NOTICE_MS = 2000`, `TODO(verify)`）；已有存档时显示「替换 BGM」，首次点击弹出面板内二次确认「替换当前 BGM？」（确认替换 / 取消）。
- **紧凑序列化与上限**：`minigame/src/music/musicBox.ts` 新增 `serializeCustomBgm` 与 `deserializeCustomBgmNotes`（三元组 `[midi, kind, onBeat]` + `levelId` + `savedAt`，截取末 `104` 音并强校验 JSON `≤ 2048 B`，`CUSTOM_BGM_MAX_BYTES = 2048`, `TODO(verify)`），复用块 41 的 `customBgm` 键（不新增额外存档键）。
- **主包最小桥接**：`minigame/src/platform/side.ts` 与 `index.ts` 仅透传 `hasCustomBgm` / `onSaveCustomBgm` 回调。
- **测试**：在 `tests/side4MusicBox.test.ts` 新增块 43 断言（录制序列还原一致、200 音截取末 104 音且 `≤ 2 KB`、紧上限再裁剪、首次保存自动开 BGM 开关、已有 BGM 时取消不覆盖、确认后覆盖并重开 BGM 开关）。
- **验证**：`npm test`（599/599）、`npm run typecheck`、`npm run build`、`npm run size` 全过。
  - 主包：`2,666,678 B`（`minigame/game.js`: `656,821 B` → **`656,965 B`**，块 43 主包新增 **`+144 B`**，累计 `5,435 B / 8,192 B`）；`subpkg_side4` `231,799 B`。

## 块 44：播放自创 BGM（已完成）
- **自创 BGM 播放引擎（全在 `subpkg_side4`）**：新增 `minigame/src/side4/customBgm.ts` 与 `ReplayScheduler.seekTo()`：
  - 使用 `deserializeCustomBgmNotes` + `buildMusicBoxSong`（两遍结构、C–Am–F–G 低音与开放五度垫底）重建成曲；每两遍循环之间空 1 完整小节（`CUSTOM_BGM_LOOP_GAP_BARS = 1`，`CUSTOM_BGM_BAR_SEC = 8 * MUSIC_BOX_EIGHTH_SEC ≈ 2.07 s`，`TODO(verify)`），循环边界无重叠、无漏音。
  - 主音量 `CUSTOM_BGM_MASTER_DB = -12` dB（`TODO(verify)`），启用 DelayNode 余音（无 `ConvolverNode`），全程不用 `setTimeout` / `setInterval`。
  - 仅使用 WebAudio 排程；在 `InnerAudioContext` 回退模式下不播 BGM，并记录 `customBgmFallbackCount` 展示于 `MusicBoxDebugPanel` 调试面板与快照。
  - 切后台暂停、回前台调用 `resumeContext()` 并对齐至下一小节强拍续播；BGM 开关关闭或进入云之歌立即停播；与 `cloudSongEnabled` 音乐开关互相独立。
- **主包最小钩子**：`minigame/src/platform/audio.ts` 新增 `isCustomBgmScene()` 判定（覆盖标题、选关、主线、Boss、无尽、外传 1–3 与剧情过场；排除云之歌三关、云之歌关卡页、`loading`、`error`）；`minigame/src/platform/side.ts` 在 `loadSideModule(4)` 同步缓存 `side4Cache`；`minigame/src/index.ts` 通过 `syncCustomBgm()` 复用 `ensureSide4Module()` 异步懒加载 `subpkg_side4`（未加载完静默不阻塞进关），并接入帧循环、`toggleBgm`、`pauseGame`、`resume`、`onHide`、`onShow`、`onAudioInterruptionEnd`。
- **测试**：新增 `tests/customBgm.test.ts`（6 项：全场景白/黑名单、有/无存档与开关启停及 `-12 dB` 主音量、两遍+空一小节跨 2+ 轮循环无重叠无漏音、切后台暂停与回前台下一小节续播、InnerAudio 回退禁播并在调试面板记 fallback、`side4` 独立播放与无定时器/无 ConvolverNode 静态检查）。
- **验证**：`npm test`（605/605）、`npm run typecheck`、`npm run build`、`npm run size` 全过。
  - 主包：`2,667,755 B`（`minigame/game.js`: `656,965 B` → **`658,042 B`**，块 44 主包新增 **`+1,077 B`**，累计 `6,512 B / 8,192 B`，余量 `1,680 B`）；`subpkg_side4` `240,980 B`。

## 块 44b：暂停菜单的 BGM 开关（已完成）
- **复用行渲染与双布局适配**：`minigame/src/scenes/menu.ts` 将 `drawAutoJumpSetting` 抽成共用 `drawToggleRow()`，在暂停菜单现有选项下方新增「BGM 开 / 关」行（`ui_btn_primary` / `ui_btn_secondary`），同时覆盖普通暂停与无尽暂停（`ENDLESS_PAUSE_BUTTONS`），以及外传 1–3（含外传 Boss，全部共用 `scenes/menu.ts` 暂停菜单）：
  - 普通暂停：放在难度行下方 `y = 735`，退出按钮整体下移 `PAUSE_BGM_EXIT_SHIFT = 92`（`retry = 827`、`title = 941`，面板底 `1012 ≤ 1024`，`TODO(verify)`），无任何重叠。
  - 无尽暂停：放在自动跳行下方 `y = 620`，复用普通暂停退出位置（`retry = 735`、`title = 849`，面板底 `926`），无任何重叠。
  - 未显示 BGM 行时，原有坐标逐像素不变。
- **显示条件与状态同步**：`minigame/src/index.ts` 仅在 `audio.hasCustomBgm && sideLevel?.chapter !== 4` 时显示暂停菜单 BGM 行（只要设过 BGM 即使关着也显示，方便再打开；云之歌三关与无 BGM 存档时不显示，`TODO(verify)`）。点击走同一 `toggleBgm` 写入 `customBgm.enabled` 与声音设置同步；暂停期间 BGM 保持停止，点「继续」后按新开关状态播或不播。
- **测试**：在 `tests/customBgm.test.ts` 新增 3 项块 44b 断言（主线/Boss/无尽/外传 1–3 及外传 Boss 全部显示且开/关皆可点、无 BGM 与云之歌 401/402/403 不显示、`drag/wheel × 普通/无尽` 四组合几何与命中零重叠且不越 `1024`、暂停切换写入同一存档键并在继续后生效）。
- **验证**：`npm test`（608/608）、`npm run typecheck`、`npm run build`、`npm run size` 全过。
  - 主包：`2,668,930 B`（`minigame/game.js`: `658,042 B` → **`659,217 B`**，块 44b 主包新增 **`+1,175 B`**，M3.5 累计新增 **`7,687 B / 8,192 B`**，余量 `505 B`）；`subpkg_side4` `240,980 B`。

## 块 45：文档同步与 PR 汇总（已完成）
- **同步文档**：`docs/GAME_RULES.md` §18、`docs/AUDIO.md` §§3–5、`docs/ASSETS.md` §4.15、`docs/LEVELS.md` §7、`docs/PROGRESS_M3.5.md`，并更新 Draft PR #39 描述（保持 draft）。
- **按块主包新增字节汇总（未压缩 `minigame/game.js`，基线为块 40 删固定配乐后 `651,530 B`，预算 `≤ 8,192 B`）**：

| 阶段 / 块 | `minigame/game.js` | 本块新增字节 | M3.5 累计新增 | 主包总大小 |
| --- | ---: | ---: | ---: | ---: |
| 块 40 前（M3.4h `3b2f3f2`，含 `bgm_morning.mp3`） | `654,013 B` | — | — | `3,432,439 B` |
| 块 40 删固定配乐后（基线） | `651,530 B` | `0 B`（净删 `-2,483 B`） | `0 B` | `2,661,243 B` |
| 块 41：声音设置与懒加载钩子 | `656,522 B` | `+4,992 B` | `4,992 B` | `2,666,235 B` |
| 块 42：云之歌入口与三关 | `656,821 B` | `+299 B` | `5,291 B` | `2,666,534 B` |
| 块 43：结算面板「设为 BGM」桥接 | `656,965 B` | `+144 B` | `5,435 B` | `2,666,678 B` |
| 块 44：自创 BGM 场景判定与播放钩子 | `658,042 B` | `+1,077 B` | `6,512 B` | `2,667,755 B` |
| 块 44b：暂停菜单 BGM 开关 | `659,217 B` | `+1,175 B` | `7,687 B` | `2,668,930 B` |
| 块 45：文档与 PR | `659,217 B` | `0 B` | **`7,687 B / 8,192 B`** | **`2,668,930 B`** |

- **包体积前后对比（`3b2f3f2` → 最终）**：
  - 主包：`3,432,439 B` → **`2,668,930 B`**（`-763,509 B`）
  - `subpkg_bgm`：`4,473,188 B` → **已删除（`0 B`）**
  - `subpkg_boss`：`751,564 B` → `751,564 B`（`0 B`）
  - `subpkg_story`：`608,159 B` → `608,159 B`（`0 B`）
  - `subpkg_side1`：`1,357,263 B` → **`442,202 B`**（`-915,061 B`）
  - `subpkg_side2`：`1,061,795 B` → **`188,112 B`**（`-873,683 B`）
  - `subpkg_side3`：`1,314,583 B` → **`353,756 B`**（`-960,827 B`）
  - `subpkg_side4`：`356,068 B` → **`240,980 B`**（`-115,088 B`）
- **新增存档键（仅 2 个）**：`cloudSongEnabled`（默认 `false`）、`customBgm`（`{ enabled, levelId, savedAt, notes }`，`≤ 2 KB`）。
- **验证**：`npm test`（608/608）、`npm run typecheck`、`npm run build`、`npm run size` 全过。

---

# M3.5b 云之歌真机修正进度记录（基于 `origin/main` `be9ef56`）

## 块 46：云之歌音符不受开关控制 & 修复真机无音符 bug（已完成）
- **定位并修复的三条原因**：
  1. **直接触发真机现象的主因（每帧误杀共用 player）**：设为 BGM 并播过一次后，`sharedCustomBgm` 已创建且与云之歌共用 `sharedPlayer`。重进云之歌后，`index.ts` 的 `frame()` 每帧调用 `syncCustomBgm({ active: false, paused: false, record })`，无论 BGM 开关开或关，都会无条件调用 `CustomBgmController.stop()` → `ReplayScheduler.stop()` → `sharedPlayer.stopAll()`，每 16 ms 掐死云之歌刚排程的音符、垫底与成曲重播。
     - **修法**：在 `ReplayScheduler.stop()` 加守卫（仅 `playing || paused` 时才调 `player.stopAll()`），并使 `CustomBgmController.stop()` 严格幂等。
  2. **规则主因（音符受 `cloudSongEnabled` 门控）**：去掉 `side4/index.ts` 的 `musicEnabledFn` 与 `musicBoxPlay.ts` 的 `isMusicEnabled()` 门控；云之歌三关所有音符、垫底、余音与成曲重播不再读 `cloudSongEnabled` / BGM / 音效开关，`replaceLandingJump` 始终替换（`TODO(verify)`）。
  3. **次要原因（共用 player 残留 `-12 dB`）**：在 `side4/index.ts` `attach()` 与 `createMusicBoxPlayMod()` 初始化时显式停掉 `sharedCustomBgm`、清 `customBgmGate` 并重置 `player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB)`、余音与垫底。
- **测试**：
  - 新增 `tests/customBgm.test.ts` 块 46 真机回归测试（模拟 403 → 设为 BGM → 关/开 BGM → 进主线退出 → 重进 401/402/403，校验主音量恢复 `MUSIC_BOX_LIVE_MASTER_DB`、下一帧 `syncCustomBgm` 不掐死云之歌实时音符也不打断成曲重播、旧 `cloudSongEnabled=false` 与全关状态正常发声、`stop()` 幂等）。
  - 按授权改写 `tests/musicEngine.test.ts` 中「音乐关时云之歌静音且保留 jump」断言。
- **验证**：`npm test`（609/609）、`npm run typecheck`、`npm run build`、`npm run size` 全过。
  - 主包：`2,668,930 B`（`minigame/game.js`: `659,217 B`，块 46 主包新增 **`+0 B`**，累计 `7,687 B / 8,192 B`）；`subpkg_side4` 仅更新分包。

## 块 47：云之歌踩云不用主线音效 & 去掉消失云「嗒」（已完成）
- **剥离踩云/跳跃主线音效（全在 `subpkg_side4`）**：`minigame/src/side4/musicBoxPlay.ts` 新增 `stripCloudSfx()`，在 `onLand` 与 `stepAfter` 移除 `world.sounds` 中的 `jump`、`spring`、`double_jump`、`vanish`，保留 `medal`、`hurt`、`clear`、`gameover` 等非踩云音效（`TODO(verify)`）；保留弹簧云 4 音上行五声琶音（`TODO(verify)`）。主线与外传 1–3 音效零改动。
- **去掉消失云碎裂「嗒」**：移除 `musicBoxPlay.ts` 局内踩消失云的 `player.playClick()` 与 `musicBox.ts` `buildMusicBoxSong()` 局末成曲（及自创 BGM）中的消失云 `click: true`，消失云仅保留同音截短（局内 `0.12 s / -6 dB`，成曲 `0.18 s / -3 dB` + 余音）。
- **测试**：按授权改写 `tests/side4MusicBox.test.ts` 中 3 处消失云「嗒」与高通滤波断言；新增块 47 测试覆盖云之歌三类云与二段跳剥离、非踩云音效保留及主线音效不变。
- **验证**：`npm test`（610/610）、`npm run typecheck`、`npm run build`、`npm run size` 全过，主包 `+0 B`。

## 块 47b：踩云飘字（已完成）
- **照搬旧 402 唱名飘字（全在 `subpkg_side4`）**：`minigame/src/side4/musicBoxPlay.ts` 新增 `SolfegePopup` 与 `drawFront`：
  - 普通云、消失云、弹簧云踩中发声时在云中心上方 `(x + 12, y - 4)` 飘出小写五声唱名（`do / re / mi / sol / la`），弹簧 4 音琶音仅飘第一音，踩准三度仅飘主音（`TODO(verify)`）。
  - 寿命 `POPUP_LIFE_TICKS = 22` tick，期间上升 `44 px`、透明度 `1 - t²`，字体 `bold 28px sans-serif`，先画 `#171c44` 偏移 `(2, 2)` 阴影，字色使用该音的 Muse 配色；`onReset` 清空。
- **测试**：`tests/side4MusicBox.test.ts` 新增块 47b 断言（三类云飘字与唱名/配色匹配、弹簧仅首音、踩准不另飘三度、`drawFront` 阴影与字体校验、22 tick 清除、重置清空）。
- **验证**：`npm test`（611/611）、`npm run typecheck`、`npm run build`、`npm run size` 全过，主包 `+0 B`。

## 块 48：声音设置改版（已完成）
- **「音乐」行改为「进入云之歌」**：`minigame/src/scenes/soundSettings.ts` 改为开发/体验版固定三行（「进入云之歌」`ui_btn_primary`、「BGM 开/关」、「音效 开/关」，面板高度固定 `472 px` 零重叠，正式版仍只显示「音效」一行，`TODO(verify)`）。
- **不再读写 `cloudSongEnabled`**：`minigame/src/platform/audio.ts` 移除 `cloudSongEnabled` 读写与 `toggleMusic()`（保留旧存档不删、不再使用）；左上/右上声音气泡图标 `soundBubbleIcon(bgm, sfx)` 仅看 BGM 与音效任一开启。
- **「BGM」行始终显示**：已设过 BGM 时正常开关并同步 `customBgm.enabled`；未设过 BGM 时显示「BGM 关」，点击不改存档、不跳页，在面板底部弹 2 秒短提示「去云之歌创作吧！」（`BGM_EMPTY_NOTICE_MS = 2000`，帧循环倒计时、无 `setTimeout`，`TODO(verify)`）；暂停菜单 BGM 开关（块 44b）保持只在设过 BGM 时显示。
- **测试**：按授权改写 `tests/soundSettings.test.ts`、`tests/diagnostics.test.ts`、`tests/globalPolishB9.test.ts`、`tests/side4Skeleton.test.ts`，覆盖三行零重叠布局、「进入云之歌」跳页与提示、无 BGM 点 BGM 弹提示且不改存档、有 BGM 正常切换、正式版仅显示「音效」与二态气泡图标。
- **验证**：`npm test`（611/611）、`npm run typecheck`、`npm run build`、`npm run size` 全过。
  - 主包：`2,667,815 B`（`minigame/game.js`: `659,217 B` → **`658,102 B`**，块 48 主包净减少 **`-1,115 B`**，M3.5 + M3.5b 累计新增 **`6,572 B / 8,192 B`**，余量 `1,620 B`）。

## 块 49：M3.5b 文档与 PR 同步（已完成）
- 同步 `docs/GAME_RULES.md` §18、`docs/AUDIO.md` §5、`docs/ASSETS.md` §4.15 与本进度记录，更新 Draft PR #39（保持 draft）。
- **M3.5 + M3.5b 最终主包累计新增**：`658,102 - 651,530 =` **`6,572 B / 8,192 B`**（余量 `1,620 B`）；主包总大小 `2,667,815 B`（2.54 MiB）；`subpkg_side4` `242,131 B`。
- **最终验证**：`npm run build`、`npm run typecheck`、`npm test`（611/611）、`npm run size` 全绿。

---

# M3.5c 云之歌：吃星星无拾取音、不加命（基于 `origin/main` `515db84`）

## 块 50：云之歌吃星静音与取消 50 星加命（已完成）
- **仅改 `subpkg_side4`（主包 `+0 B`）**：
  - `minigame/src/side4/musicBoxPlay.ts` 的 `stripCloudSfx()` 追加剔除 `"medal"`，云之歌吃星无拾取音，星星外观、判定、计数、结算、钱包与王冠规则完全不变。
  - 在 `createMusicBoxPlayMod()` 初始化与 `onReset()` 中将 `world.extraLifeAwarded = true`，使「集满 50 颗加一命」在云之歌不生效（不加命、无 `extra_life` 音效与闪光），不改动 `core/` 与 `constants.ts`。
- **测试**：在 `tests/side4MusicBox.test.ts` 新增块 50 断言（云之歌吃星无 `medal`、满 50 颗 `lives` 不变且无 `extra_life` / 闪光、`onReset` 后仍保持、主线吃星与加命不变）。
- **文档**：同步 `docs/GAME_RULES.md` §18 与本节。
- **验证**：`npm test`（612/612）、`npm run typecheck`、`npm run build`、`npm run size` 全过；主包 `minigame/game.js = 658,102 B`（`+0 B`）。

---

# M3.5d 三关成曲各有「身份」（基于 `origin/main` `515db84`）

## 块 51：每关音乐档案 `LEVEL_MUSIC_PROFILE`（已完成）
- **新增档案表（全在 `src/music/profiles.ts` → `subpkg_side4`，主包 `+0 B`）**：
  - `401 B · 白云起音`：C 大调五声（`C D E G A`）、`116 BPM`、`C–Am–F–G`、首调 `C=do`、附点八分延迟 `0.3879 s`；三层音域（`TODO(verify)`）：低层 `C4–A4`（`60–69`）、中层 `C5–A5`（`72–81`）、高层 `C6–A6`（`84–93`）。
  - `402 G · 高云逐响`：G 大调五声（`G A B D E`）、`126 BPM`、`G–Em–C–D`、首调 `G=do`、附点八分延迟 `0.3571 s`；三层音域（`TODO(verify)`）：低层 `D4–B4`（`62–71`）、中层 `D5–B5`（`74–83`）、高层 `B5–A6`（`83–93`，其中 `B6=95` 降八度至 `B5=83` 确保全部落于 `C4–A6`）。
  - `403 M · 漫云成曲`：A 小调五声（`A C D E G`）、`104 BPM`、`Am–F–C–G`、首调 `C=do`（故 `A` 飘字显示 `la`，`TODO(verify)`）、附点八分延迟 `0.4327 s`；三层音域（`TODO(verify)`）：低层 `C4–A4`（`60–69`）、中层 `C5–A5`（`72–81`）、高层 `C6–A6`（`84–93`）。
- **颜色按级数与全局速度联动**：`museColorForMidi(midi, profile)` 按级数 `0..4`（蓝/绿/黄/橙/粉）着色；节拍吸附、踩准网格、DelayNode 附点八分延迟、飘字唱名与成曲 BPM 均读取本关档案。
- **测试**：按授权改写 `tests/side4MusicBox.test.ts` 中 4 处硬编码 116 BPM / 固定 C 调唱名断言，新增块 51 档案与三层音域/色级/首调唱名校验。
- **验证**：`npm test`（613/613）、`npm run typecheck`、`npm run build`、`npm run size` 全过；主包 `+0 B`。

## 块 52：和声相关全部跟调（Hark 补，已完成）
- **全部跟调实际取值（均标 `TODO(verify)`，主包 `+0 B`）**：
  - **垫底长音（主和弦根音 + 五度）**：401 `C3+G3`（`48, 55`）、402 `G3+D4`（`55, 62`）、403 `A2+E3`（`45, 52`）。
  - **每升一层补主音根音**：401 `C3`（`48`）、402 `G3`（`55`）、403 `A3`（`57`）。
  - **成曲低音与垫底**：按各小节和弦查 `CHORD_VOICINGS`（第 1 拍根音、第 3 拍五度；垫底均为纯五声开放五度，如 `Em = E3+B3`、`D = D3+A3`）。
  - **踩准 / 成曲叠加和声**：`resolveProfileHarmony()` 优先取「当前和弦内、在本关五声内、严格高于主音的最近音」，无则取本关五声向上第二音（顶区回绕保持在 `scalePool` 内），绝不出本关五声以外的音。
  - **调试面板「IV 低音 F/A」**：仅对含 F 和弦的 401 / 403 生效；402 置灰显示「本关无 F 和弦（不适用）」并禁点。
  - **收尾主和弦琶音 + 回声**：401 `C4–E4–G4–C5`、402 `G4–B4–D5–G5`、403 `A4–C5–E5–A5`，按 `MUSIC_BOX_ENDING_ARP_STAGGER_SEC = 0.08 s`（`TODO(verify)`）依次琶音送入本关附点八分 DelayNode。
- **测试**：按授权改写 `tests/side4MusicBox.test.ts` 中 403 固定收尾 `C–E–G–C`、固定 `C3` 根音与固定音名三度表断言；新增块 52 断言覆盖三关垫底/根音/和声/收尾琶音及 402 IV 低音禁用。
- **验证**：`npm test`（614/614）、`npm run typecheck`、`npm run build`、`npm run size` 全过；主包 `+0 B`。

### 块 53：成曲开头的固定前奏（已完成）
- `minigame/src/music/musicBox.ts`：
  - `BuiltMusicBoxSong` 新增 `introDurationSec`（`8 × eighthSec`，`TODO(verify)`）与 `introNoteCount`（`4`）。
  - 第 1 小节固定输出本关 4 个四分音符前奏动机（401 `C5-E5-G5-A5`、402 `G4-B4-D5-E5`、403 `A4-C5-E5-G5`，第 1 拍加重 `+3 dB`，`TODO(verify)`），配本关第 1 个和弦的低音根音/五度与全小节持续五度垫底。
  - 第 2 小节（`t = introDurationSec`）开始玩家录制旋律，和声从 `profile.chords[0]` 重新开始；第 2 遍跳过前奏（Hark 补，`TODO(verify)`）；开局进关不播放前奏。
- `minigame/src/side4/musicBoxClearUi.ts`：`MusicBoxPlaybackCursor` 新增 `inIntro` 字段；前奏期显示 `前奏 · 第 1/2 遍`、`0 / N`，音高条停在首音位置待滚动。
- **验证**：`npm test`（615/615）、`npm run typecheck`、`npm run build`、`npm run size` 全过；主包 `+0 B`。

### 块 54：成曲节奏按真实落地间隔（已完成）
- `minigame/src/music/musicBox.ts`：
  - 新增 `quantizeLandingDurations()`（Hark 补，`TODO(verify)`）：相邻落地间隔 `dtSec` 按本关 BPM 的 `eighthSec` 四舍五入并限制在 `1..4` 个八分（八分/四分/附点四分/二分），末音固定取 `2` 个八分（四分音符）。支持从已保存的 `durationSlots` 直接恢复。
  - 和弦、低音根音/五度、垫底与小节首音加重 `+3 dB` 全部改为按**小节时间（每 8 个八分）**对齐切换，不再按“每 8 个音”切换。
  - 音数上限仍为 `104`，新增单遍最长 `32` 小节（`256` 个八分，`TODO(verify)`），超出时从头部截掉最早音符保留末尾片段。
- `minigame/src/side4/musicBoxClearUi.ts`：
  - `resolveMusicBoxPlaybackCursor()` 按每音真实起止时长定位 `activeIndex`、`playedCount (n/N)` 与连续八分槽位 `continuousSlot`。
  - 音高条宽度与水平间距按 `durationSlots (1..4)` 等比展开，适配不等长时值。
- **验证**：`npm test`（616/616）、`npm run typecheck`、`npm run build`、`npm run size` 全过；主包 `+0 B`。

### 块 55：自创 BGM 跟关卡身份走，文档与测试（已完成）
- `minigame/src/platform/audio.ts`：仅扩展 TypeScript 类型 `CustomBgmNoteTuple` 支持 v1 3 元组与 v2 4 元组（编译剥离，主包 JS `+0 B`）。
- `minigame/src/music/musicBox.ts`：
  - `serializeCustomBgm()` 按 `levelId` 档案量化时值（1–4 八分、末音 2 八分），依次执行 `≤ 104` 音、`≤ 32` 小节（256 八分）与 `≤ 2048 B` 尾部截取，输出四元组 `[midi, kind, onBeat, durationSlots]`。
  - `deserializeCustomBgmNotes()` 兼容 v2 四元组与旧版 v1 三元组（缺失第 4 项时一律按 `1` 八分处理，不报错、不清档，Hark 补，`TODO(verify)`）。
- `minigame/src/side4/customBgm.ts`：读档按 `record.levelId` 取 `getLevelMusicProfile()`，成曲的调、BPM、和声、前奏、收尾、`DelayNode` 延迟与每两遍间的 1 小节空白全随该关档案重建。
- **M3.5d 全部「Hark 补」条目与实际取值汇总（均 `TODO(verify)`）**：
  1. **三关低/中/高三层实际音域**（全在 `C4=60 .. A6=93` 内，样本 C4–C6 + 升调上限 A6）：
     - `401`（C 大调五声 `C D E G A`）：低层 `C4–A4 (60,62,64,67,69)`，中层 `C5–A5 (72,74,76,79,81)`，高层 `C6–A6 (84,86,88,91,93)`。
     - `402`（G 大调五声 `G A B D E`）：低层 `D4–B4 (67,69,71,62,64)`，中层 `D5–B5 (79,81,83,74,76)`，高层 `B5–A6 (91,93,83,86,88)`（原 `B6=95` 超 `A6` 上限，折回 `B5=83`）。
     - `403`（A 小调五声 `A C D E G`）：低层 `C4–A4 (69,60,62,64,67)`，中层 `C5–A5 (81,72,74,76,79)`，高层 `C6–A6 (93,84,86,88,91)`。
  2. **首调唱名**：401/403 以 `C = do`（403 的 `A` 显示 `la`），402 以 `G = do`（`G=do, A=re, B=mi, D=sol, E=la`）。
  3. **BPM 与延迟**：401 `116 BPM`（16 分 `0.1293 s` / 附点 8 分延迟 `0.3879 s`）、402 `126 BPM`（`0.1190 s` / `0.3571 s`）、403 `104 BPM`（`0.1442 s` / `0.4327 s`）。
  4. **垫底长音与升层根音**：401 垫底 `C3+G3 (48,55)` / 升层 `C3 (48)`；402 垫底 `G3+D4 (55,62)` / 升层 `G3 (55)`；403 垫底 `A2+E3 (45,52)` / 升层 `A3 (57)`。
  5. **和弦低音/垫底配置**：`C`（根 `48`/五 `55`，垫 `[48,55]`）、`Am`（`57/52`，`[45,52]`）、`F`（`53/48` 或 IV=A 时 `57/52`，垫 `[45,52]`）、`G`（`55/50`，`[43,50]`）、`Em`（`52/59`，`[52,59]`）、`D`（`50/57`，`[50,57]` 避 F#）。
  6. **踩准/成曲和声规则**：取当前和弦内、本关五声音阶里比主音高的最近一音；若无则取本关五声向上第 2 音；402 调试面板 `IV低音` 置灰不可用。
  7. **收尾琶音**：4 音上行琶音错峰 `80 ms` + `DelayNode` 回声（401 `[60,64,67,72]`、402 `[67,71,74,79]`、403 `[69,72,76,81]`）。
  8. **固定前奏**：第 1 小节 4 个四分音符（401 `[72,76,79,81]`、402 `[67,71,74,76]`、403 `[69,72,76,79]`），第 1 拍加重 `+3 dB`，仅第 1 遍播放一次，第 2 遍跳过；开局不播。
  9. **节奏量化与上限**：相邻落地间隔 `round(dt / eighthSec)` 钳位 `[1, 4]` 八分，末音固定 `2` 八分；单遍上限 `104` 音且 `≤ 32` 小节（`256` 八分），超出截头部保留尾部。
  10. **旧版 v1 `customBgm` 兼容**：缺失第 4 项时值时一律按 `1` 八分处理，仍按 `levelId` 选档案，不报错、不清档。
- **文档同步**：已更新 `docs/GAME_RULES.md` §18、`docs/AUDIO.md` §5、`docs/ASSETS.md` §4.15 与 `docs/PROGRESS_M3.5.md`。
- **最终验收**：`npm test`（617/617）、`npm run typecheck`、`npm run build`、`npm run size` 全过；主包 `minigame/game.js = 658,102 B`（M3.5c + M3.5d 累计新增 **0 B**），`subpkg_side4 = 256,011 B`（`side4.js = 132,758 B`）。

---

## M3.5e 块 56：成曲节奏改回等长八分（2026-11-26，基于 `origin/main` `b327854`）

### 改动说明
- 仅撤回块 54 的落地间隔量化节奏；完整保留块 51–53、55 的分调、分速（401 `116` / 402 `126` / 403 `104` BPM）、分和声、级数配色、首调唱名、第一小节固定前奏（仅第一遍）、按关重建自创 BGM、收尾主和弦琶音与垫底长音。
- `minigame/src/music/musicBox.ts`：
  - `buildMusicBoxSong()` 从第 2 小节起恢复等长八分（`slotOffset = i`、`durationSlots = 1`、`durationSec = profile.eighthSec`，每 8 个音换 1 小节和弦，截末 `104` 音 = 13 小节）。
  - `serializeCustomBgm()` 保留末 ≤104 音（`≤ 2 KB`）；`deserializeCustomBgmNotes()` 重建时忽略 v2 第 4 项时值字段、一律按 `1` 个八分处理，v1 3 元组存档照旧兼容、不报错、不清档，不新增存档键。
- `minigame/src/side4/musicBoxClearUi.ts`：音高条恢复等宽（`baseBarW = 40`）并与等长八分游标同步。
- **测试**：改写块 54 量化/32 小节/按时间换和弦断言及块 53 授权的 Chunk 29/34 时间断言；在 `tests/side4MusicBox.test.ts` 与 `tests/customBgm.test.ts` 新增断言「每关（401/402/403）成曲从第 2 小节起相邻两音间隔严格等于本关 `eighthSec`」以及「v2 非 1 时值存档重建时忽略时值一律按 1 八分处理」。
- **文档同步**：已更新 `docs/GAME_RULES.md` §18、`docs/AUDIO.md` §5、`docs/ASSETS.md` §4.15 与本进度文档。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（617/617）、`npm run size` 全过；主包 `minigame/game.js = 658,102 B`（新增 **0 B**），`subpkg_side4 = 254,356 B`（`side4.js = 131,103 B`）。
