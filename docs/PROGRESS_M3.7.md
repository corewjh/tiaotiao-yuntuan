# M3.7 新手引导进度记录（块 67–69）

- 分支：`neon/m3-7-tutorial`（基于 `main e529b31`，独立 draft PR，与 PR #43 互不依赖）
- 基线体积（`main e529b31`）：主包 `2,672,233 B`（上限增量 `≤ +3 KB / +3,072 B`）
- 约束：所有提示逻辑、文案与绘制放新分包 `subpkg_tutorial`；仅新增存档键 `tutorialSeen`；零新图片、零新音频；不改 `sideChapters.ts`；不改物理、判定、关卡数据、计分与王冠规则；不改旧测试。

---

## 块 67：提示框架（已完成）
- **新分包 `subpkg_tutorial`**：
  - 在 `minigame/game.json` 登记 `{"name": "tutorial", "root": "subpkg_tutorial"}`，在 `tools/build-side-fx.mjs` 打包 `minigame/src/tutorial/index.ts → minigame/subpkg_tutorial/tutorial.js`（CommonJS / es2019）。
  - 主包薄胶水 `minigame/src/platform/tutorial.ts` 仅保留 `tutorialSeen` 读写与 `ensureTutorialModule()` 懒加载；分包加载失败时静默返回 `null`，游戏照常运行。
- **存档与老玩家兼容（`tutorialSeen`）**：
  - 存档值格式为 `{ [提示id]: true, skipped?: true }`。
  - 若 `tutorialSeen` 键不存在且主线存档已通关任一关，主线提示自动视为已看过（外传与云之歌提示仍会在首次进入时各弹一次）；点击「重看新手提示」会显式写入 `{}`，老玩家也可再次查看全部提示。
- **样式、排程与跳过（`minigame/src/tutorial/manager.ts` + `render.ts`，全部数值 `TODO(verify)`）**：
  - 沿用 `powerHint` 横幅视觉（复用现有 `fx_ribbon` / 暖色圆角底板 + 纯 Canvas 绘制手势/箭头/星星/旗帜图标，零新增图片），放在屏幕上方三分之一（`y = 276`，宽 `640`、高 `102`，与 HUD 及 `powerHint` 无重叠）。
  - 不冻结世界、不减速；同一时刻只显示 1 条，其余排队且间隔 `≥ 1 s`（`queueGapMs = 1000`）；每条最长显示 `4 s`（`maxDurationMs = 4000`），条件达成提前淡出（`fadeOutMs = 260`）；出现时低音量（`0.35`）复用 `ui_tap`。
  - 横幅右侧「跳过」按钮在 `onTouchStart` 中先于 `controls.start` 拦截触摸，拖动/轮盘下点击跳过不产生移动或二段跳；主线跳过写入 `skipped: true` 屏蔽后续主线提示，外传跳过仅跳过当前条。
- **标题页「操控」面板**：新增「重看新手提示」按钮（`minigame/src/scenes/menu.ts`），点击清空 `tutorialSeen` 并显示「下次进入 1-1 时重新提示」。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`627/627`，未改任何旧测试）、`npm run size` 全过。
  - 主包：`2,675,291 B`（相对基线 `main e529b31` `2,672,233 B` 新增 **`+3,058 B` ≤ 3 KB / `3,072 B`**）。
  - `subpkg_tutorial`：`16,069 B`。

---

## 块 68：主线提示（已完成）
- **7 条主线提示触发与提前消失（`minigame/src/tutorial/copy.ts` + `manager.ts`，全部位于 `subpkg_tutorial`，主包新增 `+0 B`）**：
  - `move` / `djump` 仅在主线主动触发（无尽与 Boss 关不主动弹）；`star` / `spring` / `ring` / `enemy` / `checkpoint` 在首次遇见到屏内物件/经过存档点时触发（无尽与 Boss 关若此前未看过照常弹一次）；无敌光球已有 `powerHint` 不重复弹。
  - **规则核对（`GAME_RULES.md` §6 & §10）**：
    - 核对 `GAME_RULES.md` §6（敌人）：上升中身体重叠敌人 → 撞飞敌人得分；下落中脚落敌人顶部 → **玩家受伤**（不可从上面踩）。因此 `enemy` 文案定为「**上升撞飞敌人，下落别踩到**」（12 字，准确反映玩法）。
    - 核对 `GAME_RULES.md` §10（操作）：拖动开启 `autoDoubleJump` 时手指上推自动触发二段跳，关闭时需点一下；轮盘统一往上推。
    - 经济开放判断与主包 `skipEconomy` 一致：主线/无尽/外传 1–3 为开（「吃星星，攒星星币」），未开放时改为「吃星星，拿高分」。

### 主线提示最终文案表（供需求方审，均 ≤ 16 字，`TODO(verify)`）
| id | 触发条件 | 拖动方案文案 | 轮盘方案文案 | 提前消失条件 |
|---|---|---|---|---|
| `move` | 1-1 开局 0.5 s | 按住屏幕左右拖动（8字） | 左右推轮盘移动（7字） | 玩家横移累计 ≥ 16 单位 |
| `djump` | 第 2 次落地起跳后首次进入二段跳窗口 | 自动二段跳开：手指上推，自动二段跳（10字）；关：跳到高处点一下，再跳一次（12字） | 往上推轮盘，再跳一次（10字） | 完成一次二段跳 |
| `star` | 第一颗星星进入屏幕 | 经济开放：吃星星，攒星星币（8字）；否则：吃星星，拿高分（7字） | 同左 | 吃到一颗星星 |
| `spring` | 第一个弹簧云进入屏幕 | 踩弹簧云，跳得更高（9字） | 同左 | 踩到一次弹簧 |
| `ring` | 第一个加速环进入屏幕 | 往上穿过光环，加速冲（10字） | 同左 | 穿过一次加速环 |
| `enemy` | 第一只敌人进入屏幕 | 上升撞飞敌人，下落别踩到（12字，据 §6） | 同左 | 4 s 自动淡出 |
| `checkpoint` | 第一次经过存档点 | 掉下去会从这里重来（9字） | 同左 | 4 s 自动淡出 |

- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`628/628`，回放测试覆盖全部 14 个 `SCENARIOS` 逐帧比对，未改任何旧测试）、`npm run size` 全过。
  - 主包：`2,675,291 B`（本块新增 **`+0 B`**，累计 `+3,058 B ≤ 3 KB`）；`subpkg_tutorial`：`25,388 B`。

---

## 块 69：外传与云之歌首次进入提示（已完成）
- **4 条外传 / 云之歌首次进入提示（`minigame/src/tutorial/copy.ts` + `manager.ts`，全部位于 `subpkg_tutorial`，未改 `sideChapters.ts`，主包新增 `+0 B`）**：
  - 外传 1–3 与云之歌首次进入开局 `0.5 s`（`500 ms`）时弹出对应一条；云之歌在开局心情卡弹窗开启期间世界处于冻结（`isWorldFrozen = true`），提示计时暂停，关闭心情卡后再经 `0.5 s` 弹出。
  - 外传 2 关内已有提示牌「踩上去，世界就倒过来」，横幅文案改为提醒倒坠撞云底弹跳与过关需翻回正常重力，避免重复。
  - 点击「跳过」仅跳过当前这一条（不写 `skipped: true`，不影响其余外传与云之歌提示）。

### 外传与云之歌最终文案表（供需求方审，均 ≤ 16 字，`TODO(verify)`）
| id | 触发条件 | 最终文案 | 字数 | 规则依据 |
|---|---|---|---|---|
| `side1` | 首次进入外传 1（天气）开局 0.5 s | 雨沉日化风推云，雷击变弹簧 | 12 字 | `GAME_RULES.md` §15 |
| `side2` | 首次进入外传 2（重力翻转）开局 0.5 s | 倒坠撞云底弹跳，过关需翻回 | 12 字 | `GAME_RULES.md` §16（避开提示牌重复） |
| `side3` | 首次进入外传 3（传送门）开局 0.5 s | 落上漩涡云，从同色出口弹出 | 12 字 | `GAME_RULES.md` §17 |
| `side4` | 首次进入云之歌且心情卡关闭后 0.5 s | 选颜色弹音，踩发光云收乐句 | 12 字 | `DEV_SPEC.md` M3.7 块 69 / `GAME_RULES.md` §18 |

- **文档与测试**：同步新增 `docs/GAME_RULES.md` §19；在 `tests/tutorial.test.ts` 新增块 69 测试（4 条文案长度与去重、0.5 s 延迟、老玩家/主线跳过后仍可见、外传跳过互不影响、云之歌等心情卡关闭后 0.5 s 弹出）。
- **验证**：`npm run build`、`npm run typecheck`、`npm test`（`629/629`，未改任何旧测试）、`npm run size` 全过。
  - 主包：`2,675,291 B`（本块新增 **`+0 B`**，相对 `main e529b31` 累计新增 **`+3,058 B` ≤ 3 KB / `3,072 B`**）。
  - `subpkg_tutorial`：`26,320 B`。
  - 未改动 `minigame/src/core/`、`minigame/src/core/sideChapters.ts`、关卡数据、物理、判定与计分规则。
