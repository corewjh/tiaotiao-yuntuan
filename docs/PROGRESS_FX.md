# M2.8f 进度：演出、logo、星星与全局打磨

- 分支：`opus/m2-fx-polish`，基线是 `main` 的 `915d99c`。阶段 1 报告见 `docs/FX_REVIEW.md`。
- Draft PR：[corewjh/tiaotiao-yuntuan#18](https://github.com/corewjh/tiaotiao-yuntuan/pull/18)
- 基线：261 项测试全部通过；主包 3,480,645 B；`atlas_ui.png` 514,705 B。
- 规则：按 B1 → B10 的顺序做。每块都跑 `npm test`、typecheck、build、size，全部通过后再 commit 和 push，推送走 socks5h 代理，推完用 `git status -sb` 确认不再 ahead。不试玩、不截图。开发者工具的 stash 保留不动。
- 需求方 2026-11-20 答复：
  - F1 改用 easeIn / easeOut。
  - F7 选方案 A。
  - F14、F17、F18 同意。
  - L1 删除旧的 SVG 和换色脚本，分享图用脚本重新合成。
  - 星星：允许用 `build_levels.py` 重新生成数据，也允许给工具加规则。
  - 全局：做 G4、G5、G14、G15、G22、G23，G17 只做一部分；G10、G16、G21 暂缓；G27 和 fx_glow_soft 不做。
  - 授权改写 F9、L1、S1–S4 相关的旧测试。

## 块进度

| 块 | 状态 | 提交 | 测试 | 主包字节 |
| --- | --- | --- | ---: | ---: |
| B1 演出 bug（F2 F3 F4 F5+G19） | 完成 | 927fe1d | 265 | 3,482,075 |
| B2 云幕（F1 F16） | 完成 | 9665a50 | 269 | 3,482,961 |
| B3 过场（F6 F7） | 完成 | 见下 | 272 | 3,484,970 |

## B1：演出 bug

- **F2**：在 `Victory` 上加了 `skipFrom` 字段。跳过时先记下自然云时钟的当前进度（0–1），快速云从这个进度接着升，剩余时长是 250 × (1 − skipFrom) ms。所以晚跳过时云不会掉回去，用时也不会超过不跳过时剩下的时间。早跳过（skipFrom = 0）仍是 250 ms。settlement 的跳过路径没改。
- **F3**：新增 `cheerStage`。在 200–350 ms 的蓄力段，角色从定格里的位置以 easeOutCubic 移到 (384,650)，cheer 帧宽从 132 放大到 200。132 是让可见身高等于游戏内 112 px 的宽度。
- **F4、F5、G19**：新增 `scenes/playOverlay.ts`，统一判断哪些覆盖层要画：
  - 暂停键、轮盘、四边光晕只在活动对局（scene 为 playing、而且不在过场中）时画。
  - 横幅还要求没有暂停。
  - `finishLevel` 会清掉 `powerHint`。

  这样过场的定格帧里不会拍进暂停键和轮盘，暂停时横幅不再盖在暗层上面，失败页也不会残留横幅和光晕。
- 改动文件：
  - `scenes/victory.ts`
  - `render/victory.ts`
  - `scenes/playOverlay.ts`（新增）
  - `index.ts`
  - `minigame/game.js`
  - `tests/fxPolishB1.test.ts`（新增 4 项）
- 验证：
  - 265 项测试全部通过，旧测试一条都没改。
  - typecheck、build、`git diff --check` 都通过。
  - 主包 3,482,075 B，比基线多 1,430 B。

## B2：云幕与结算首跳

- **F1**：重写 `drawCloudCurtain`。
  - **新形状**：云层主体高度等于视口，上下两条边都是云团（每排约 9–11 团，半径约 71–105，按 `noise` 固定），所以出场时扫过去的后沿也是云团，不再是直线。
  - **淡蓝边**：后面一层淡蓝 `#dcecf7` 比前层大 8 px，并向外偏 10 px，在每团云的外侧露出一圈。原来的阴影被奶白层完全包住、看不见。
  - **整屏遮挡**：前层主体只多出 24 px，所以只在进度 1 附近完全盖满屏幕。
  - **缓动**：入场改为 easeInQuad，出场（结算页）改为 easeOutCubic，按需求方的答复 1。
- **F16**：结算角色的欢呼循环提前 1200 ms 绘制（`CHEER_LEAD`）。现在 100 ms 开始下蹲，220–500 ms 起跳，和第一顶王冠同步。`resultCheerPose` 本身没改。
- **实测**（逐毫秒按公式扫描，单位 ms）：

  | 机型（视口） | 全屏奶白（原约 240） | 面板下沿露出 | 面板上沿露出 |
  | --- | ---: | ---: | ---: |
  | SE（768×1366） | 6 | 43 | 134 |
  | iPhone 13（768×1662） | 5 | 46 | 118 |
  | iPad（932×1243） | 6 | 38 | 134 |

  原来面板要到 140–195 ms 才露出，现在 220 ms 的面板弹入基本都能看见。
- **改动文件**：`render/celebration.ts`、`scenes/victory.ts`、`scenes/resultCelebration.ts`、`render/resultFx.ts`、`minigame/game.js`，新增 `tests/fxPolishB2.test.ts`（4 项）。
- **验证**：269 项全部通过，旧测试一条都没改（「交接时整屏不透明」「面板 220 / 云 300 ms 边界」「过关结算才画 cheer_2_3」仍然通过）；typecheck、build、`git diff --check` 都通过。
- 主包 3,482,961 B（本块 +886 B）。

## B3：彩纸炮与过场中段

- **F6 彩纸炮**：新增 `cannonPiece`，用线性阻力（k = 6）的解析解：
  - 每片在约 0.4 s 内冲到最高点的 85% 以上，约 0.5 s 到顶，之后以约 105–195 px/s（按视口高度缩放）的终端速度翻飞下落，左右摆动 ±18 px。原来的彩纸会一直上升到 1.6 s，像气球。
  - 炮口在开炮后 120 ms 用现有的 `fx_dust` 冒一团烟。
  - 炮位按真实视口左右边缘计算，宽屏不再缩在里面。
  - 每门炮仍是 36 片，粒子计数多算 2 团炮口烟，最多 87，不超过 120。
- **F7（方案 A，总时长 2150 ms 不变）**：`cheerPose` 在 1050 ms（过场 1250 ms）之后接一段动作：
  1. 呼吸一次（200 ms）。
  2. 下蹲 70 ms。
  3. 起跳 30 px（130 ms）。
  4. 落下（130 ms）。
  5. 落地小挤压（120 ms）。
  6. 之后持续呼吸 ±3 px。

  这样 1250–1700 ms 之间不会再一动不动。1050 ms 之前的数值完全没变，所以 `cheerPose` 的旧测试照常通过。
- **改动文件**：`render/victory.ts`、`minigame/game.js`，新增 `tests/fxPolishB3.test.ts`（3 项）。
- **验证**：272 项全部通过，旧测试一条都没改；typecheck、build、`git diff --check` 都通过。
- 主包 3,484,970 B（本块 +2,009 B）。
