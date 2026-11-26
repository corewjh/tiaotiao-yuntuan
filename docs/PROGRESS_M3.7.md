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
