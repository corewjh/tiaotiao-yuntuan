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

## 块 58：每排 2–3 朵云，由玩家选音（已完成）
- **多云选音生成器**：重写 `tools/levels/design_side4.ts` 并重新生成 `minigame/subpkg_side4/levels.json`：
  - 每排固定 2–3 朵云，横向分轨防重叠（2 朵轨 `[14..30] / [70..86]`，3 朵轨 `[6..16] / [48..56] / [88..98]`，云宽 24 单位，`TODO(verify)`）；同一排级数 `0..4` 互不相同，相邻两排不重复同一颜色集合。
  - 级数直接写入 `level.side4.cloudDegrees`（与 `rows` 一一对应），运行时 `musicBoxPlay.ts` 直接读取（仅无元数据合成测试关回退旧哈希）；弹簧云在模式 M 下亦按级数着色（保留 `plat_spring_0..2` 帧），终点云保留 `plat_goal`。
  - 排内小幅错落：`degreeStaggerUnits(deg)` 对高音级数（`deg >= 3`，橙/粉方向）上移 `1` 世界单位（`8` 设计像素 `≤ 8 px`，保持整数坐标以兼容 `star_reach.ts` 审计，`TODO(verify)`）。
  - 逐朵无二段跳可达性校验 `verifyEveryCloudReachable()`：用真实 `stepWorld` 物理逐朵验证「起点 → 第 1 排」「第 `r` 排每一朵 → 第 `r+1` 排至少一朵」「最后一排每一朵 → 终点」，四角色（白/粉/懒/蛋）全通。
- **三关生成与校验实测数据（`TODO(verify)`）**：

| 关卡 | 高度（约米数） | 攀爬排数 | 2 朵 / 3 朵分布 | 攀爬云总数 | 五色分布 `[蓝, 绿, 黄, 橙, 粉]`（最大偏差） | 逐朵可达校验（×4 角色） | 特殊云（消失 / 弹簧） | 星星 / 敌人 |
| --- | --- | ---: | --- | ---: | --- | --- | --- | --- |
| `401 B · 白云起音` | `799`（~80 m） | `19` 排 | `9` 排 2 朵 / `10` 排 3 朵 | `48` 朵 | `[9, 9, 10, 10, 10]`（`6.3% ≤ 20%`） | `49/49` 全通 | `0 / 0`（仅普通云） | `0 / 0` |
| `402 G · 高云逐响` | `1499`（~150 m） | `34` 排 | `17` 排 2 朵 / `17` 排 3 朵 | `85` 朵 | `[17, 17, 17, 17, 17]`（`0.0% ≤ 20%`） | `86/86` 全通 | `8 / 12` | `0 / 0` |
| `403 M · 漫云成曲` | `2287`（~229 m） | `53` 排 | `27` 排 2 朵 / `26` 排 3 朵 | `132` 朵 | `[27, 27, 26, 26, 26]`（`2.3% ≤ 20%`） | `133/133` 全通 | `14 / 14` | `0 / 0` |

- **测试**：按授权改写 `tests/side4MusicBox.test.ts` 中的旧单路线关卡断言为块 58 完整校验（三关零星零怪、2–3 朵/排、同排异色、相邻排不同色集、≤8 px 错落、五色均衡 ±20%、四角色逐朵可达、运行时读取生成器 `cloudDegrees`）。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`617/617`）、`npm run size` 全过。
  - 主包：`2,668,243 B`（`minigame/game.js = 658,530 B`，本块新增 **`+0 B`**，累计 **`+428 B / 5,120 B`**）；`subpkg_side4 = 261,087 B`。

## 块 59：心情卡（开局选调，已完成）
- **三张心情卡与档案解耦（全在 `src/music/profiles.ts` + `src/side4/moodPicker.ts`）**：
  - `MOOD_MUSIC_PROFILE` 定义三种心情（均标 `TODO(verify)`）：
    - `morning`（清晨）：C 大调五声，`116 BPM`，`C–Am–F–G`，前奏 `C5–E5–G5–A5`，收尾 `C4–E4–G4–C5`，主色 `#4daef2`，短描述「明亮轻快 · 阳光穿过薄云」。
    - `rainy`（雨天）：A 小调五声，`104 BPM`，`Am–F–C–G`，前奏 `A4–C5–E5–G5`，收尾 `A4–C5–E5–A5`，主色 `#5c7bc9`，短描述「温柔微凉 · 细雨轻敲云层」。
    - `starry`（星空）：G 大调五声，`126 BPM`，`G–Em–C–D`，前奏 `G4–B4–D5–E5`，收尾 `G4–B4–D5–G5`，主色 `#8b66d9`，短描述「清澈灵动 · 星光在云端闪烁」。
  - 关卡只决定高度与云种类；调、速度、和声、颜色级数映射、首调唱名、垫底、层根音、前奏与收尾全部由所选心情决定。
  - 进入云之歌任意一关前弹出三张心情卡（面板 `64, 146, 640×732`，三卡 `552×140` 间距 `20` 零重叠 + 底部「返回」按钮，`TODO(verify)`）；世界保持冻结（`WorldMod.isFrozen`）且隐藏暂停气泡（`WorldMod.hidePause`），选卡后立即生效并开局。
  - **零新增存档键**：上次选择写入已有键 `sideProgress.v1` 的 `side4Mood` 字段（保留 1–3 章全部字段，首次进入默认高亮「清晨」，存储不可用时退回会话内存）。
- **`customBgm` 扩展心情 id 与旧档兼容**：
  - `CustomBgmRecord` 与 `SerializedCustomBgm` 增加可选 `moodId` 字段；`CustomBgmController` 与 `deserializeCustomBgmNotes` 优先按 `moodId` 重建曲目。
  - 旧档仅有 `levelId` 无 `moodId` 时，经 `moodIdForLegacyLevel()` 兼容映射：`401 → morning`、`402 → starry`、`403 → rainy`，不报错、不清档。
- **测试**：在 `tests/side4MusicBox.test.ts` 新增块 59 完整测试（三心情档案与卡片零重叠、首进默认「清晨」冻结世界、选卡解耦 `levelId` 生效、写入已有 `sideProgress.v1` 不增新键、`customBgm` 按 `moodId` 重建及旧档 `401/402/403` 兼容映射）。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`618/618`）、`npm run size` 全过。
  - 主包：`2,669,511 B`（`minigame/game.js = 659,798 B`，本块新增 **`+1,268 B`**，累计 **`+1,696 B / 5,120 B`**）；`subpkg_side4 = 271,080 B`。

## 块 60：到顶过渡动画（已完成）
- **选用方案**：**镜头拉远 + 发光乐谱线**（`minigame/src/side4/summitTransition.ts`，全放 `subpkg_side4`）。
  - 到顶越过终点线（`world.result === "finishing"`）后，通过 `WorldMod.customTransition` 拦截主线胜利演出与 `FINISH_FRAMES` 自动结算，剥离主线 `clear` 音效。
  - 镜头平滑拉远（`SUMMIT_ZOOM_IN_SEC = 0.30 s`，`TODO(verify)`），在五条淡色乐谱线背景上按录音顺序逐朵点亮一路踩过的云，并用发光双层光束相连；每点亮一朵即按当前心情速度播放其音符，最后依次奏出当前心情 4 音前奏动机，再进入结算。
  - **时长控制（严格 `2–4 s`，`TODO(verify)`）**：`SUMMIT_MIN_DURATION_SEC = 2.05 s`，`SUMMIT_MAX_DURATION_SEC = 3.95 s`，`SUMMIT_SPEEDUP_THRESHOLD = 32`；单步基准 `profile.sixteenthSec × 0.62`（跟心情 BPM 走：星空最快、清晨次之、雨天最慢），录音 `> 32` 音按 `32 / N` 等比加速并受窗口上限约束，确保任意音数（`0..200+`）总时长均在 `2.05–3.95 s` 内。
  - **交互与表现**：动画期间隐藏 HUD 与暂停气泡，发声不受音乐/BGM/音效开关影响（同块 46）；点击屏幕任意位置调用 `skipTransition()` 立即停音并进入结算。
- **测试**：在 `tests/side4MusicBox.test.ts` 新增块 60 测试（三心情 `0..200` 音时长恒在 `2–4 s`、`>32` 音按比例加速、按心情速度排序、到顶隐藏 HUD 并绘制乐谱线、依次奏出录音与 4 音心情前奏、点击立即跳过进结算）。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`619/619`）、`npm run size` 全过。
  - 主包：`2,670,232 B`（`minigame/game.js = 660,519 B`，本块新增 **`+721 B`**，累计 **`+2,417 B / 5,120 B`**）；`subpkg_side4 = 281,236 B`。

## 块 61：结算面板与文档同步（已完成）
- **独立四按钮纯创作结算面板（`minigame/src/side4/musicBoxClearUi.ts` + `musicBoxPlay.ts`，全放 `subpkg_side4`）**：
  - `WorldMod` 新增可选标记 `customClear?: boolean`；`minigame/src/index.ts` 在 `world.sideMod?.customClear` 时跳过主线 `resultFx`、主线 `drawMenu("clear")` 与 `actionAt`，直接交由 `sideMod` 处理结算绘制与点击。
  - 居中面板 `box = { x: 61, y: 170, w: 646, h: 520 }`（`TODO(verify)`），顶部标题「`${moodName} · 已录 ${recordedCount} 音`」（`titleY = 222`），保留滚动等宽音高条（`pitchStrip = { x: 82, y: 262, w: 604, h: 120 }`、`visibleBarsPerScreen = 9`、`pitchBarAvailH = 84`、`pitchBarMinH = 21`、`pitchBarMaxH = 84`）与播放进度条（`playBar = { x: 204, y: 404, w: 360, h: 9 }`、`n / N`）。
  - 底部 2×2 严格只留四个按钮（均 `286×80`，水平间距 `32`、垂直间距 `22`，零重叠，`TODO(verify)`）：
    1. **播放成曲**（`playSongBtn = { x: 82, y: 446, w: 286, h: 80 }`：播中切「暂停播放」、暂停中切「继续播放」、播完切回「播放成曲」并可重播）。
    2. **设为 BGM**（`setBgmBtn = { x: 400, y: 446, w: 286, h: 80 }`：`设为 BGM` / `替换 BGM` / `已设为 BGM`，已有旧存档时面板内弹二次确认 `confirmYesBtn = { 126, 488, 236, 80 }` / `confirmNoBtn = { 406, 488, 236, 80 }`，提示 `SET_BGM_NOTICE_MS = 2000 ms`）。
    3. **再来一次**（`retryBtn = { x: 82, y: 548, w: 286, h: 80 }`：先通过 `saveLastCloudSongMood(activeMoodId)` 记住本局心情，再回调 `onRetry()` 重开本关并弹出默认高亮本局心情的心情卡）。
    4. **返回**（`backBtn = { x: 400, y: 548, w: 286, h: 80 }`：回调 `onExit()` 返回云之歌选关页）。
  - 零星星、零钱包胶囊、零王冠、零时间、零分数。
- **测试**：按授权更新 `tests/side4MusicBox.test.ts` 中块 29 结算按钮断言与块 37 结算面板测试为块 61 独立四按钮测试（校验零重叠、不含星星/钱包/王冠/时间、四按钮行为及「再来一次」默认高亮本局心情）。
- **文档同步**：同步 `docs/GAME_RULES.md` §18、`docs/AUDIO.md` §5、`docs/LEVELS.md` §7 与本进度文档。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`619/619`）、`npm run size` 全过。
  - 主包：`2,671,057 B`（`minigame/game.js = 661,344 B`，本块新增 **`+825 B`**，累计 **`+3,242 B / 5,120 B`**）；`subpkg_side4 = 280,937 B`。

## 体积与关键 TODO(verify) 参数汇总

| 里程碑块 | `minigame/game.js` | 主包总计 | 本块主包增量 | 累计主包增量（上限 5,120 B） | `subpkg_side4` |
| --- | ---: | ---: | ---: | ---: | ---: |
| 基线（`2d66df3`） | 658,102 B | 2,667,815 B | — | 0 B | 254,356 B |
| 块 57（去星/命/计时） | 658,530 B | 2,668,243 B | +428 B | +428 B | 256,407 B |
| 块 58（多云选音布局） | 658,530 B | 2,668,243 B | +0 B | +428 B | 261,087 B |
| 块 59（心情卡） | 659,798 B | 2,669,511 B | +1,268 B | +1,696 B | 271,080 B |
| 块 60（到顶乐谱线过渡） | 660,519 B | 2,670,232 B | +721 B | +2,417 B | 281,236 B |
| 块 61（四按钮结算面板） | 661,344 B | 2,671,057 B | +825 B | **+3,242 B**（3.17 KB） | 280,937 B |

### 全部 `TODO(verify)` 实取值
- **块 57**：复活延迟 `CLOUD_SONG_RESPAWN_DELAY_TICKS = 8`（`480 ms`）、复活无敌 `BLINK_TICKS = 50` 帧、复活镜头补齐线 `0.78`、米数换算 `10` 单位/米。
- **块 58**：2 朵横向轨 `[14..30] / [70..86]`、3 朵横向轨 `[6..16] / [48..56] / [88..98]`、高音级数（`deg >= 3`）错落 `1` 世界单位（`8` 设计像素）、五色最大偏差实测 `6.3% / 0.0% / 2.3%`（上限 `±20%`）。
- **块 59**：三心情档案 `morning (C五声 116 BPM)` / `rainy (A小调五声 104 BPM)` / `starry (G五声 126 BPM)`、心情卡面板 `{ 64, 146, 640, 732 }` 与三卡 `552×140`（间距 `20`）、存档字段 `sideProgress.v1.side4Mood`（零新键）、旧档 `customBgm` 兼容映射 `401→morning / 402→starry / 403→rainy`。
- **块 60**：拉远入场 `0.30 s`、总时长窗 `[2.05 s, 3.95 s]`、加速阈值 `32` 音、单步基准 `sixteenthSec × 0.62`。
- **块 61**：结算面板 `{ 61, 170, 646, 520 }`、四按钮 `286×80`（2×2 网格）、音高条高度 `[21 px, 84 px]`（`C4=25%` 至 `A6=100%`）、设为 BGM 提示 `2000 ms`。

### 授权范围内的旧测试改写清单（仅 `tests/side4MusicBox.test.ts`）
1. **块 27/42 三关单路线与星星数断言** → 改写为块 58 校验（三关零星零怪、每排 2–3 朵、同排异色、相邻排不重色集、错落 `≤ 8 px`、五色 `±20%`、生成器 `cloudDegrees`、四角色逐朵可达）。
2. **块 47 `medal` 剥离断言与块 50 星星音效/50 星加命测试** → 改写为块 57 校验（三关零星、无计时、无经济/无钱包/无王冠、掉落 `0.5 s` 复活保录音与消失云/起点回退、双项 HUD；继续断言主线星星、50 星加命与计时不受影响）。
3. **块 29 结算按钮（「重播」/「暂停」）与块 37 紧凑面板叠放结算卡测试** → 改写为块 61 独立四按钮纯创作结算面板测试（仅含「播放成曲」「设为 BGM」「再来一次」「返回」，无星星/钱包/王冠/时间，「再来一次」重开心情卡默认高亮本局心情）。
4. **未改动任何主线或外传 1–3 的经济、生命、计时测试。**

---

# M3.6b 第二阶段进度记录（块 62–63）

- 分支：`neon/m3-6b-phrase-mood`（基于 `main` `9c8be24`）
- 基线体积：主包 `2,671,057 B`（`minigame/game.js = 661,344 B`），`subpkg_side4 = 280,937 B`；主包预算上限 `5 KB (5,120 B)`。
- 规格中标「Hark 补」的取值均加 `TODO(verify)`，实际取值列于下。

## 块 62：乐句云与乐句卡（已完成）
- **乐句云生成与逐朵可达（`tools/levels/design_side4.ts` → `minigame/subpkg_side4/levels.json`）**：
  - 每朵乐句云为居中独占一排的实体云（`x = 52`，宽 `24` 居中于 `64`，`cloudDegrees = -1`，不计入五色统计，`TODO(verify)`），发光金色光环 + 金色染色 + `♪ / ✓` 标记（无 `strokeRect` / `setLineDash`）。
  - 数量与位置（Hark 补，`TODO(verify)`）：
    - `401 B · 白云起音`（高 `795` ≈ `80 m`）：共 `19` 排（`3` 排乐句云、`7` 排 2 朵、`9` 排 3 朵），`3` 朵乐句云位于约 `1/3`、`2/3` 与顶前一排；五色 `[8, 8, 8, 9, 8]`；四角色逐朵可达 `45/45` 全通。
    - `402 G · 高云逐响`（高 `1499` ≈ `150 m`）：共 `34` 排（`4` 排乐句云、`14` 排 2 朵、`16` 排 3 朵），`4` 朵乐句云位于约 `1/4`、`1/2`、`3/4` 与顶前一排；五色 `[16, 15, 15, 15, 15]`；四角色逐朵可达 `81/81` 全通。
    - `403 M · 漫云成曲`（高 `2287` ≈ `229 m`）：共 `53` 排（`4` 排乐句云、`25` 排 2 朵、`24` 排 3 朵），`4` 朵乐句云位于约 `1/4`、`1/2`、`3/4` 与顶前一排；五色 `[24, 25, 24, 24, 25]`；四角色逐朵可达 `127/127` 全通。
- **踩乐句云收卡与提示音（`minigame/src/music/musicBox.ts` + `minigame/src/side4/musicBoxPlay.ts`）**：
  - 踩上乐句云不录音、不加 `recordedPath`、剥离跳云音效；把上次收卡后录下的音取最后 `PHRASE_CARD_MAX_NOTES = 8` 个收成一张 `PhraseCard`（不足 8 个有几个收几个，0 个不收）；每个音记录 `degree`、`octaveLayer (0..2)`、`moodId`，整段 `recordedNotes` 照旧保留作兜底。
  - 收卡提示音复用现有样本（当前心情收尾主音高八度，`PHRASE_CAPTURE_CHIME_DB = -2 dB`、`0.28 s`、`fadeOut = 0.12 s`、`reverb = true`，Hark 补 `TODO(verify)`），零新增音频。
- **结算面板乐句卡与拖动换序（`minigame/src/side4/musicBoxClearUi.ts` + 最小可选钩子）**：
  - `WorldMod` 新增可选钩子 `touchClearMove?` / `touchClearEnd?`（纯类型 0 B）；`minigame/src/index.ts` 仅在 `active === "clear" && customClear` 时转发拖动事件。
  - 结算面板 `{ x: 48, y: 112, w: 672, h: 708 }`（`TODO(verify)`），四按钮上方 `cardArea = { x: 74, y: 386, w: 620, h: 184 }` 摆出 `3–4` 张乐句卡（`cardGap = 14`、`cardMaxW = 180`、`cardH = 168`，拖动阈值 `PHRASE_CARD_DRAG_THRESHOLD_PX = 14 px`，`TODO(verify)`）：
    - 点卡片：用该卡心情试听（`buildPhraseCardPreviewSong`，最多 8 个等长八分音符 + 主和弦伴奏，`PHRASE_PREVIEW_TAIL_SEC = 0.35 s`，`TODO(verify)`）。
    - 横向拖动卡片：实时换序并重建成曲。
    - 「播放成曲」「设为 BGM」按当前卡片顺序经 `buildSongFromPhraseCards` 拼接（首卡心情前奏 + 逐卡两遍 + 末卡心情收尾）；无卡时自动退回整段 `recordedNotes`。
- **`customBgm` 扩展卡片格式与旧档兼容**：
  - `serializeCustomBgmFromCards` 在 `customBgm` 内保留按卡片顺序展平的 `notes` 元组并附加 `cards: [{ moodId, count }, ...]`，严格 `≤ 2,048 B`（零新存档键）；`minigame/src/platform/audio.ts` 透传 `cards`；`deserializeCustomBgmCards` 与 `CustomBgmController` 按卡序与每卡心情重建，无 `cards` 的旧档沿用原有路径。
- **测试**：按授权更新 `tests/side4MusicBox.test.ts` 中块 58 的三关布局校验以兼容独占一排的乐句云，并新增块 62 端到端测试（数量/位置/可达、0/<8/>8 收卡、试听、拖动换序、成曲顺序、零卡兜底、`customBgm` 往返 ≤ 2 KB 与旧档兼容）。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`620/620`）、`npm run size` 全过。
  - 主包：`2,672,233 B`（`minigame/game.js = 662,520 B`，本块新增 **`+1,176 B`**，累计 **`+1,176 B / 5,120 B`**）；`subpkg_side4 = 312,688 B`。

## 块 63：心情云与跨心情转调（已完成）
- **心情云生成与逐朵可达（`tools/levels/design_side4.ts` → `minigame/subpkg_side4/levels.json`）**：
  - 每关在高度约 `1/2` 处加入 `1` 朵居中独占一排的**心情云**（`x = 52`、`cloudDegrees = -1`、`moodCloudRows`，与乐句云互斥；402/403 优先紧接在 `1/2` 乐句云之后使前半卡保留原心情、后半卡录制新心情，`TODO(verify)`）。
  - 最终三关实测数据（含乐句云 + 心情云，均经四角色无二段跳逐朵可达校验）：
    - `401 B · 白云起音`（高 `795` ≈ `80 m`）：19 排（`4` 独占 = `3` 乐句 + `1` 心情，`6` 排 2 朵，`9` 排 3 朵），`39` 选音云，五色 `[7, 8, 8, 8, 8]`（最大偏差 `10.3%`），`44/44` 四角色逐朵可达全通。
    - `402 G · 高云逐响`（高 `1499` ≈ `150 m`）：34 排（`5` 独占 = `4` 乐句 + `1` 心情，`14` 排 2 朵，`15` 排 3 朵），`73` 选音云（8 消失 + 12 弹簧），五色 `[14, 15, 15, 14, 15]`（最大偏差 `4.1%`），`79/79` 四角色逐朵可达全通。
    - `403 M · 漫云成曲`（高 `2287` ≈ `229 m`）：53 排（`5` 独占 = `4` 乐句 + `1` 心情，`24` 排 2 朵，`24` 排 3 朵），`120` 选音云（14 消失 + 14 弹簧），五色 `[24, 24, 24, 24, 24]`（最大偏差 `0.0%`），`126/126` 四角色逐朵可达全通。
  - 外观区分（`musicBoxPlay.ts` `drawCloud`）：蓝紫双层光晕 + 淡紫染色 `[172, 148, 255]`（触发后 `[216, 206, 248]`）+ 三心情色圆点（清晨 `#4daef2` / 雨天 `#5c7bc9` / 星空 `#8b66d9`），与金色乐句云与五色选音云明显区分（无 `strokeRect` / `setLineDash`，`TODO(verify)`）。
- **局中切换心情（`minigame/src/side4/moodPicker.ts` + `musicBoxPlay.ts`）**：
  - 踩上心情云不录音、不加 `recordedPath`、剥离跳云音效；首次触发冻结世界（`isFrozen`）并隐藏暂停按钮（`hidePause`），弹出与开局同一套三心情卡界面（`mode = "midrun"`，标题「切换此刻的心情」，默认高亮当前心情，底部「返回」按钮改为「保持」，`TODO(verify)`）。
  - 点选新心情立即切换 `activeMoodId / activeProfile`、重置节拍锚点并刷新垫底长音与 `DelayNode` 延迟（不写开局偏好存储）；点「保持」直接恢复攀爬。之后所有实时发声、唱名飘字、录音与新收乐句卡均采用新心情。
- **跨心情成曲转调与自创 BGM 逐卡切换（Hark 补，实际做法，`TODO(verify)`）**：
  - `buildSongFromPhraseCards()` 为每张卡独立选用 `MOOD_MUSIC_PROFILE[card.moodId]` 的调式、BPM 等长八分、和声循环、低音与垫底。
  - 当相邻两张卡心情不同（`cards[c].moodId !== cards[c - 1].moodId`）时，在第一遍与第二遍中均于新卡开始前插入 **1 拍**（`newProfile.beatSec` = 2 个新心情八分）的新心情主和弦开放五度长音垫底（`CHORD_VOICINGS[newProfile.chords[0]].padMidis`、`-18 dB`），然后直接以新心情 BPM 进入新卡并从该心情第 1 和弦起循环，**不做渐变速**。
  - 首卡心情决定第 1 小节前奏，末卡心情决定结尾 4 音主和弦琶音；`CustomBgmController` 读档含 `cards` 时直接调用 `buildSongFromPhraseCards()` 逐卡切调、切速并播放过渡垫音。
- **文档与测试**：同步更新 `docs/GAME_RULES.md` §18、`docs/AUDIO.md` §5、`docs/LEVELS.md` §7 与本进度文档；在 `tests/side4MusicBox.test.ts` 新增块 63 全量测试（心情云位置/可达/外观、冻结与「保持」按钮、切心情后录音与收卡归属、跨心情 1 拍主和弦过渡垫音与换序转调、多心情 `customBgm` 往返 ≤ 2 KB 与重建）。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`621/621`）、`npm run size` 全过。
  - 主包：`2,672,233 B`（`minigame/game.js = 662,520 B`，本块新增 **`+0 B`**，M3.6b 累计 **`+1,176 B / 5,120 B`**）；`subpkg_side4 = 314,936 B`。

## M3.6b 体积与关键 TODO(verify) 参数汇总

| 里程碑块 | `minigame/game.js` | 主包总计 | 本块主包增量 | 累计主包增量（上限 5,120 B） | `subpkg_side4` |
| --- | ---: | ---: | ---: | ---: | ---: |
| M3.6b 基线（`9c8be24`） | 661,344 B | 2,671,057 B | — | 0 B | 280,937 B |
| 块 62（乐句云与乐句卡） | 662,520 B | 2,672,233 B | +1,176 B | +1,176 B | 312,688 B |
| 块 63（心情云与转调） | 662,520 B | 2,672,233 B | +0 B | **+1,176 B**（1.15 KB） | 314,936 B |

### M3.6b 全部 Hark 补 / `TODO(verify)` 实取值
- **块 62（乐句云）**：居中独占一排 `SOLO_CLOUD_X = 52`、`cloudDegrees = -1`；401 放 3 朵（~1/3、~2/3、顶前一排），402/403 各放 4 朵（~1/4、~1/2、~3/4、顶前一排）；收卡上限 `PHRASE_CARD_MAX_NOTES = 8`；收卡提示音用当前心情 `endingChord[3]`、`-2 dB`、`0.28 s`、`fadeOut = 0.12 s`、`reverb = true`；发光金色染色 `[255, 218, 92]`（已收 `[255, 240, 178]`）。
- **块 62（乐句卡与结算面板）**：面板 `{ 48, 112, 672, 708 }`、卡片区 `{ 74, 386, 620, 184 }`（`cardGap = 14`、`cardMaxW = 180`、`cardH = 168`）、拖动阈值 `PHRASE_CARD_DRAG_THRESHOLD_PX = 14 px`、单卡试听尾音 `PHRASE_PREVIEW_TAIL_SEC = 0.35 s`、四按钮 `296×80`（`y = 604 / 706`）、`customBgm.cards` 每卡 `{ moodId, count }` 且总 JSON `≤ 2,048 B`。
- **块 63（心情云与转调）**：每关 1 朵居中独占一排于约 `1/2` 高度（402/403 紧接 `1/2` 乐句云之后）；蓝紫染色 `[172, 148, 255]`（触发后 `[216, 206, 248]`）+ 三色心情圆点；局中选卡标题「切换此刻的心情」+ 底部按钮「保持」；跨心情卡间插入 1 拍（`newProfile.beatSec`）新心情主和弦开放五度垫音（`-18 dB`），不做渐变速。

### M3.6b 授权范围内的旧测试改写清单（仅 `tests/side4MusicBox.test.ts`）
1. **块 58 三关布局校验（`tests/side4MusicBox.test.ts:60`）**：允许独占一排的乐句云（`phraseCloudRows`）与心情云（`moodCloudRows`）为 1 朵且 `cloudDegrees = -1`，其余选音排仍严格校验 2–3 朵同排异色、相邻选音排不重色集、错落 `≤ 8 px`、五色 `±20%`、以及含特殊云在内的全关四角色逐朵可达。
2. **其余旧测试全部零改动**（包括块 61 四按钮结算、块 43/55/59 `customBgm` 兼容、主线及外传 1–3 全部测试）。

---

# M3.6c 成曲只放一遍进度记录（块 64）

- 分支：`neon/m3-6c-single-pass`（基于 `main` `57d3a10`）
- 基线体积：主包 `2,672,233 B`（`minigame/game.js = 662,520 B`），`subpkg_side4 = 314,936 B`；主包预算上限 `+1 KB (1,024 B)`。

## 块 64：成曲改为单遍播放（已完成）
- **单遍成曲（`minigame/src/music/musicBox.ts`）**：
  - `buildMusicBoxSong()`（无卡整段录音兜底）与 `buildSongFromPhraseCards()`（乐句卡拼接）均改为严格单遍：去掉第二遍、去掉两遍间 1 拍间隔（`MUSIC_BOX_SONG_PASS_GAP_SLOTS = 0`、`passGapSec = 0`）、去掉第二遍全音三度（保留小节首音 `+3 dB` 加重与 `-6 dB` 和声）。顺序为：首卡/当前心情前奏 → 各卡（或整段录音）一遍 → 末卡/当前心情收尾琶音。
  - **跨心情过渡垫音保留**：`buildSongFromPhraseCards()` 中两张心情不同的卡之间仍插入 1 拍新心情主和弦开放五度垫音（`-18 dB`），不做渐变速。
  - **数据结构取舍（DEV_SPEC 块 64 #4）**：`passCount` 固定为 `1`（空序列为 `0`）；为保持已有导出类型兼容，保留 `pass2StartSec`、`pass1Notes[].pass2TimeSec` 与 `cardTimings[].pass2StartSec / pass2EndSec`，并一律令其等于 `endingTimeSec`。
- **作用范围核对**：
  - 结算面板「播放成曲」（`minigame/src/side4/musicBoxClearUi.ts`）：播完单遍即停、不循环；进度标签去掉「第 1/2 遍 / 第 2/2 遍」，改为「前奏 / 成曲播放 / 播放完毕」。
  - 自创 BGM（`minigame/src/side4/customBgm.ts`）：重建走单遍成曲，每轮循环只放一遍，循环机制（轮间空 1 小节）与 `customBgm` 存档格式均不变。
  - 到顶乐谱线过渡（`minigame/src/side4/summitTransition.ts`）：独立按录音路径与心情速度计算，不依赖成曲总时长，仍保持 `2.05–3.95 s`（`2–4 s`）。
  - 单卡试听（`buildPhraseCardPreviewSong`）：本就单遍，未改动。
- **文档与测试**：同步更新 `docs/GAME_RULES.md` §18、`docs/AUDIO.md` §5 与本进度文档；按授权更新 `tests/side4MusicBox.test.ts` 与 `tests/customBgm.test.ts` 中断言两遍 / `pass2` / 两遍间隔 / 第二遍和声的旧用例，并新增块 64 测试（单遍总时长公式、结算播完即停、自创 BGM 单遍循环、跨心情过渡垫音保留）。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`622/622`）、`npm run size` 全过。
  - 主包：`2,672,233 B`（`minigame/game.js = 662,520 B`，本块新增 **`+0 B`**，上限 `+1,024 B`）；`subpkg_side4 = 313,671 B`（`-1,265 B`）。

### M3.6c 授权范围内的旧测试改写清单
1. `tests/customBgm.test.ts`（块 44 后台暂停/回前台续播用例）：16 音（1 前奏小节 + 2 单遍旋律小节）由两遍时的 `padEvents.length >= 4` 改为单遍 `padEvents.length === 3`。
2. `tests/side4MusicBox.test.ts`（块 29 40 音成曲用例）：`passCount` `2 → 1`、`notes.length` `88 → 48`、`bassEvents.length` `22 → 12`、移除 pass-2 时刻断言、收尾索引 `introOffset + 40..44`。
3. `tests/side4MusicBox.test.ts`（块 34 32 音 Muse 成曲用例）：`passCount` `2 → 1`、`notes.length` `72 → 40`、`passGapSec === 0`、`pass2StartSec === endingTimeSec`、移除 pass-2 三度循环并断言零 `pass === 2` 音符、`padEvents.length` `9 → 5`。
4. `tests/side4MusicBox.test.ts`（块 61 结算面板用例）：移除 pass-2 游标与「第 2/2 遍」断言，改为校验单遍结束游标与「成曲播放」文案。
5. `tests/side4MusicBox.test.ts`（块 53 前奏用例）：pass-2 音符数断言改为 `0`。
6. `tests/side4MusicBox.test.ts`（块 56 等长八分用例）：pass-2 音符数断言改为 `0` 并移除 pass-2 间距循环（pass-1 精确 `eighthSec` 间距断言不变）。
7. `tests/side4MusicBox.test.ts`（块 63 跨心情转调用例）：单遍中 1 拍过渡垫音出现次数由 `2` 改为 `1`。

---

# M3.6d 音高与心情绑定进度记录（块 65）

- 分支：`neon/m3-6d-mood-register`（基于 `main` `1cdfffa`）
- 基线体积：主包 `2,672,233 B`（`minigame/game.js = 662,520 B`），`subpkg_side4 = 313,671 B`；主包预算上限 `+1 KB (1,024 B)`。

## 块 65：音高与心情绑定，取消按高度分层（已完成）
- **固定心情 5 音音区 `registerMidis`（`minigame/src/music/profiles.ts`，Hark 补 `TODO(verify)`）**：
  - 每种心情固定 5 个由低到高排列的音（级数 `0..4` 依次对应天蓝、薄荷绿、暖黄、橙、粉，粉最高）：
    - `rainy`（雨天，A 小调五声）：`[60, 62, 64, 67, 69]`（`C4 D4 E4 G4 A4`，偏低）。
    - `morning`（清晨，C 大调五声）：`[72, 74, 76, 79, 81]`（`C5 D5 E5 G5 A5`，居中）。
    - `starry`（星空，G 大调五声）：`[79, 81, 83, 86, 88]`（`G5 A5 B5 D6 E6`，偏高；原 `B6` 折回 `B5` 妥协作废）。
- **取消高度决定音高（`minigame/src/music/musicBox.ts` + `minigame/src/side4/musicBoxPlay.ts`）**：
  - Mode `M` 下 `resolveMusicBoxPitch()` 直接按 `midiForDegreeInMood(deg, profile, cap)` 取 `profile.registerMidis[deg]`，完全忽略 `y / startY / goalY`；弹簧云琶音去掉高度段 `apexOctave`；每到达新高行的根音拨弦、垫底、低音、和声循环、前奏与收尾保持按心情不变。
  - 实时录音与 `capturePhraseCard()` 写入固定兼容值 `FIXED_REGISTER_OCTAVE_LAYER = 1`；`buildMusicBoxSong`、`buildPhraseCardPreviewSong`、`buildSongFromPhraseCards`、`deserializeCustomBgmNotes` 与 `deserializeCustomBgmCards` 全部忽略旧八度层并映射到各卡或存档心情的 `registerMidis`（旧档读取零报错）。
  - 关卡布局、配色、云数与 `levels.json` 均未改动；不新增音频与存档键，`customBgm` 格式不变。
- **测试**：按授权改写 `tests/side4MusicBox.test.ts` 中 4 处旧高度分层/`layerMidis`/旧八度反序列化断言（块 33、块 43、块 51、块 62 `octaveLayer`），新增块 65 专项测试（三心情起点与顶部同色同音、三音区互异且符合上表、局中换心情立即切新音区、跨心情成曲每卡落在各自音区、旧档兼容）。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`623/623`）、`npm run size` 全过。
  - 主包：`2,672,233 B`（`minigame/game.js = 662,520 B`，本块新增 **`+0 B`**）；`subpkg_side4 = 313,538 B`（`-133 B`）。

---

# M3.6e 三关三种乐器、等高与五朵乐句云进度记录（块 66）

- 分支：`neon/m3-6d-mood-register`（与 M3.6d 共用分支与 draft PR #43，基于 `main 1cdfffa`）
- 基线体积（`main 1cdfffa`）：主包 `2,672,233 B`（`minigame/game.js = 662,520 B`），`subpkg_side4 = 313,671 B`；约束：主包增量 `≤ 1 KB`（仅改关卡名字串）、`subpkg_side4 ≤ 1 MB`。

## 块 66：三关三种乐器、等高、五朵乐句云、关卡名加乐器名（已完成）
- **三套乐器采样合成（`tools/audio/gen_cloud_song_samples.py`，纯 Python 标准库 + ffmpeg，mono 22.05 kHz CBR 48 kbps，`n60–n84`，`TODO(verify)`）**：
  - `401` 八音盒：`minigame/subpkg_side4/samples/`（现有 25 音保持不变）。
  - `402` 马林巴：`minigame/subpkg_side4/samples_marimba/`（新增 25 音，合计 **`65,512 B` ≤ 200 KB**，单文件最大 **`2,821 B` ≤ 6 KB**）；合成参数：基频 `1.000` + 共振管 `2.000`（`0.07`）+ 拱调第 4 倍频 `3.930`（`0.30`）+ 第 10 倍频 `9.880`（`0.10`）+ `3.5 ms` 木质敲击瞬态，起音 `1.5 ms`，时长 `0.34–0.40 s`。
  - `403` 竖琴：`minigame/subpkg_side4/samples_harp/`（新增 25 音，合计 **`147,487 B` ≤ 200 KB**，单文件最大 **`5,956 B` ≤ 6 KB**）；合成参数：1–9 次拨弦谐波叠加（`amp = 1/k^1.48`，4/8 次谐波轻度 1/4 拨点衰减）、高次谐波快衰（`tau = tau_base / (1 + 0.62*(k-1)^1.38)`、`tau_base = 0.46–0.58 s`）、`4 ms` 柔起音与余弦淡出；注：因 CBR `48 kbps = 6,000 B/s` 硬约束单文件 `≤ 6,144 B`，PCM 时长取 `0.90–0.94 s` 以严守 6 KB 上限，并结合 WebAudio 延迟/混响延展余音。
- **乐器按关路由与低音/垫底策略（`profiles.ts` / `player.ts` / `side4/index.ts` / `customBgm.ts`）**：
  - `CloudMusicPlayer` 新增 `setSampleDir(dir)` 与按目录分桶的 `buffersByDir` 解码缓存，全应用仍共用单个 `WebAudioContext` 与 `≤ 6` 路降级池，切关不重复解码。
  - `401 → subpkg_side4/samples`、`402 → subpkg_side4/samples_marimba`、`403 → subpkg_side4/samples_harp`，未知或旧档缺省 `levelId` 均回退八音盒（`samples`）；实时发声、收卡提示音、单卡试听、成曲、到顶过渡与自创 BGM 全部按关卡路由乐器，不随心情切换。
  - **低音与垫底长音策略**：采用**本关乐器样本**（由当前乐器 `n60` 向下变调），保证单关音色统一且不额外占用第二套播放器或上下文。
- **关卡名加乐器名**：
  - `401`: `B · 白云起音（八音盒）`；`402`: `G · 高云逐响（马林巴）`；`403`: `M · 漫云成曲（竖琴）`。
  - 已同步更新 `minigame/src/core/sideChapters.ts`（主包唯一改动，仅改名字串）、`minigame/src/music/profiles.ts`、关卡菜单页与独立结算面板顶部标题。
- **三关等高（`2287` ~229 m）+ 每关 5 朵乐句云 + 1 朵紧接 2/5 后的心情云（`tools/levels/design_side4.ts` → `minigame/subpkg_side4/levels.json`）**：
  - `401`：高度 `2287`，57 排（6 独占 / 23 双云 / 28 三云），130 选音云（仅普通云，0 消失 / 0 弹簧），五色 `[26,26,26,26,26]`（0.0%），乐句云 `r11(20.4%) / r22(39.5%) / r34(60.3%) / r45(79.3%) / r56(顶前)`，心情云 `r23(41.3%)`，四角色逐朵可达 `137/137` 全通。
  - `402`：高度 `2287`，52 排（6 独占 / 21 双云 / 25 三云），117 选音云（普通 86 + 消失 14 + 弹簧 17，保留 6 消失排 11.5% / 6 弹簧排 11.5% 原比例），五色 `[23,24,23,23,24]`（2.6%），乐句云 `r11(20.0%) / r23(39.9%) / r33(57.2%) / r41(81.4%) / r51(顶前)`，心情云 `r24(41.7%)`，四角色逐朵可达 `124/124` 全通。
  - `403`：高度 `2287`，53 排（6 独占 / 22 双云 / 25 三云），119 选音云（普通 91 + 消失 14 + 弹簧 14，保留 6 消失排 / 5 弹簧排原比例），五色 `[24,23,24,24,24]`（3.4%），乐句云 `r11(20.6%) / r22(39.3%) / r33(57.9%) / r41(79.8%) / r52(顶前)`，心情云 `r23(41.0%)`，四角色逐朵可达 `126/126` 全通。
- **测试**：按授权改写 5 处旧测试断言（关卡名、高度、乐句云数/位置、心情云位置、402 采样路径切换后的异步解码刷新），新增块 66 专项测试覆盖全部 5 项验收。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`624/624`）、`npm run size` 全过。
  - 主包：`2,672,317 B`（相对 `main 1cdfffa` 新增 **`+84 B`**，远低于 `+1,024 B` 上限，仅 `sideChapters.ts` 三关乐器备注字串）。
  - `subpkg_side4`：`533,171 B`（约 `520.7 KB`，远低于 `1 MB` 上限）。
