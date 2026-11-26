# M3.6f 进度记录（块 70–71：每句一选心情 + 到顶过渡放慢）

基准提交：`main` `3132044`  
工作分支：`neon/m3-6f-phrase-moods`  
主包基准体积（`3132044`）：`2,675,371 B`（`subpkg_side4` 基准：`533,171 B`）

---

## 块 70：每朵乐句云后选下一句的心情（取代心情云）

- **状态**：已完成并验证
- **改动摘要**：
  - `tools/levels/design_side4.ts` & `minigame/subpkg_side4/levels.json`：移除心情云类型与 `moodCloudRows` 元数据，保留 5 朵居中独占乐句云于原位（401: `[1948, 1512, 1037, 602, 166]`，402: `[1958, 1502, 1106, 553, 166]`，403: `[1943, 1516, 1091, 590, 166]`），三关统一高度 `2287`（~229 m），四角色无二段跳逐朵可达全通：
    - 401：57 排（独占 5 / 2 朵 24 / 3 朵 28），132 选音云 + 5 乐句云，五色 `[26, 26, 27, 26, 27]`（最大偏差 2.3%），逐朵可达 138/138。
    - 402：52 排（独占 5 / 2 朵 22 / 3 朵 25），119 选音云（普通 88 / 消失 14 / 弹簧 17）+ 5 乐句云，五色 `[24, 24, 23, 24, 24]`（最大偏差 3.4%），逐朵可达 125/125。
    - 403：53 排（独占 5 / 2 朵 23 / 3 朵 25），121 选音云（普通 93 / 消失 14 / 弹簧 14）+ 5 乐句云，五色 `[25, 24, 24, 24, 24]`（最大偏差 3.3%），逐朵可达 127/127。
  - `minigame/src/side4/musicBoxPlay.ts`：
    - 移除心情云落地逻辑与渲染代码。
    - 开局心情记录到 `openingMoodId` 并写入 `side4Mood`；「再来一次」（`retryStage`）写回 `openingMoodId`（第 1 句开局心情），关内切换不覆盖 `side4Mood`。
    - 踩到第 1–4 朵乐句云时：先照旧收卡（有音才收、播提示音），再于首次踩到时冻结世界并弹出心情卡（`openMidRun`，默认高亮当前心情、底部按钮「保持」），所选心情用于下一句；第 5 朵（顶前一排）只收卡、不弹心情卡。
    - 0 音句踩第 1–4 朵时不收空卡但照常弹心情卡；掉落复活不重置已触发集合，重踩同一朵不重复收卡也不重复弹卡。
  - 同步 `docs/GAME_RULES.md` §18 与 `docs/LEVELS.md` §7。
- **测试**：
  - 授权改写（心情云相关）：`tests/side4MusicBox.test.ts` 中 Chunk 63（由踩心情云改为踩第 1 朵乐句云触发中途选心情，断言 0 心情云）、Chunk 65（改为踩第 1 朵乐句云切到星空音区）、Chunk 66（断言 0 心情云、保留 5 乐句云）。
  - 新增：`M3.6f Chunk 70` 完整测试（0 心情云、5 次心情选择逐句生效、第 5 朵不弹卡、掉落复活不重复收/弹卡、0 音句仍弹卡且不重复、`retryStage` 保留第 1 句开局心情到 `side4Mood`）。
- **验证**：
  - `npm run build`：通过（`minigame/game.js 650.0kb`）
  - `npm run typecheck`：通过
  - `npm test`：632/632 全通过
  - `npm run size`：主包 `2,675,371 B`（`+0 B`），`subpkg_side4` `532,085 B`（`-1,086 B`）

---

## 块 71：到顶过渡放慢，常显「点击跳过」

- **状态**：已完成并验证
- **改动摘要**：
  - `minigame/src/music/musicBox.ts` & `minigame/src/side4/musicBoxPlay.ts`：为 `MusicBoxRecordedNote` 与 `PhraseCardNote` 增加仅运行时使用的可选 `cloudX / cloudY` 字段（不写入 `customBgm` 存档），在踩云录音和收卡时记录对应云坐标，并在登顶时将 `phraseCards`、`recordedNotes` 与 `activeProfile` 传给 `transition.start(...)`。
  - `minigame/src/side4/summitTransition.ts` & `minigame/src/side4/index.ts`：
    - 移除 `2.05–3.95 s` 总时长压缩（`SUMMIT_MIN_DURATION_SEC` / `SUMMIT_MAX_DURATION_SEC`）与 `> 32` 音加速（`SUMMIT_SPEEDUP_THRESHOLD`）。
    - 新增 `buildSummitTransitionSchedule`：有乐句卡时仅按收卡顺序回放卡内的音，每张卡使用各自心情的等长八分速度（`eighthSec`）与音区（`registerMidis`），相邻两张卡心情不同时空 `1` 拍新心情拍长（`beatSec`，纯静音不加垫音），结尾奏最后一张卡心情的 4 音前奏动机（`introStepSec = eighthSec`，`SUMMIT_INTRO_TAIL_SEC = 0.30`，`TODO(verify)`；5 张满清晨卡自然总长 `11.72 s`，5 张满星空卡 `10.84 s`）。
    - 没有任何卡时，回退回放 `recordedNotes` 最后 `16` 个音（`SUMMIT_FALLBACK_MAX_NOTES = 16`），以当前心情等长八分速度播放并接当前心情前奏动机。
    - 保留 `0.30 s` 镜头拉远、5 条乐谱线（`y = 220..780`）、隐藏 HUD 与暂停按钮；屏幕下方（`y = 980`，距底部乐谱线 200 px）常显半透明小字「点击跳过」（4 字 ≤ 6 字，`rgba(255, 255, 255, 0.72)`，`TODO(verify)`）；点击任意位置经 `skip` 立即 `player.stopAll()` 停声并进入结算。
  - 同步 `docs/GAME_RULES.md` §18。
- **测试**：
  - 授权改写（过渡时长上限与 >32 音加速相关）：`tests/side4MusicBox.test.ts` 中 `M3.6 Chunk 60`（移除 `2–4 s` 夹紧和 `> 32` 加速断言，改为断言等长八分不加速、自然总长与「点击跳过」文案）。
  - 新增：`M3.6f Chunk 71` 完整测试（5 张满卡约 10–12 s、跨心情卡各用自己速度/音区且跨心情空 1 拍零垫音、结尾放最后一张卡心情前奏、仅播卡内音而非全录音、0 卡回退最后 16 音、跳过立即停声、`y > 780` 首帧常显「点击跳过」）。
- **验证**：
  - `npm run build`：通过（`minigame/game.js 650.0kb`）
  - `npm run typecheck`：通过
  - `npm test`：633/633 全通过
  - `npm run size`：主包 `2,675,371 B`（**`+0 B`**，上限 ≤1 KB），`subpkg_side4` `535,524 B`（`+2,353 B`）
