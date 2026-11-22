# M3.2c 外传统一入口 + 清理 perk_fbShield 图标帧

分支 `neon/m3-2c-side-hub`，基于 `origin/main` 的 `e00c4a1`。基线 460 项测试通过，主包 3,693,935 B（上限 3,699,055 B）。

## 第 1 块 · 清理 perk_fbShield 图标帧

- `minigame/assets/atlas_perks.json` 删除 `perk_fbShield` 帧；图集尺寸 `[492, 296]` 与其余 14 帧坐标不变。
- `minigame/assets/atlas_perks.png` 将 `x394 y198 96×96` 区域清为全透明（调色板索引 0），保持 colorType 3 调色板 PNG 与原调色板/透明度表不变（42,621 B → 40,142 B）。
- `art/prompts.json` 删除 `m210Perks.assets.perk_fbShield` 条目；全仓 `grep fbShield` 除文档与 `tests/perkPresentation.test.ts` 旧测试 filter 外无其余引用。
- 新增测试（`tests/sideHub.test.ts`）：校验 `atlas_perks.json` 与 `art/prompts.json` 均仅含当前 14 张卡且 `x394 y198 96×96` 区域全透明、保持 492×296 colorType 3。
- `npm test` 461 项通过，0 失败；`npm run typecheck`、`npm run build` 通过；主包 3,691,084 B（较基线 −2,851 B）。

## 第 2 块 · 外传统一入口与外传总览页

- 选关页（`minigame/src/scenes/levelSelect.ts`）：保留原 `SIDE1` 位置与大小（`x62 y798 174×82`）的唯一「外传」按钮（动作 `"side"`）；删除原「外传 2」按钮与点击区（`y894` 左侧留空，开发版「全部解锁」位置不变）。
- 外传总览页（`minigame/src/scenes/side1.ts`）：新增 `SIDE_CHAPTERS` 章节数组驱动的 `drawSideHub` / `sideHubActionAt`，沿用半透明遮罩 + `art.panel` 风格，标题「外传」，依次展示「外传 1 · 天气」「外传 2 · 重力翻转」（不含外传 3），已解锁显示「已通 x/4」与 `ui_crown_on` 皇冠总数，未解锁显示 `ui_lock` 与原解锁条件（「通关 2-3 解锁」「通关 4-3 解锁」），底部按钮「返回选关」。
- 章节页与路由（`minigame/src/scenes/side1.ts`、`minigame/src/index.ts`）：新增 `sideHub` 状态；选关点「外传」进入总览，点卡片进原章节页（布局、选关、购买不变）；章节页底部按钮改为「返回外传」，点击回到总览；从外传关卡结算/退出回来仍回到原章节页；进入播 `ui_tap`，返回播 `ui_back`。
- 新增测试：
  - `tests/sideHub.test.ts`：选关页仅保留单个外传入口且原 SIDE2 区域无响应；总览由 `SIDE_CHAPTERS` 驱动、点击路由及未解锁/已解锁渲染；章节页底部为「返回外传」。
  - `tests/sideHubApp.test.ts`：端到端验证 选关 → 总览 → 外传 2 章节 → 返回总览 → 返回选关 及 `ui_tap`/`ui_back` 音效与原 SIDE2 区域无反应。
- 授权修改的旧测试（仅插入总览页对应章节卡片点击，断言未改）：
  - `tests/side1App.test.ts` 第 103 行后补 `click(384, 333)`（总览点击外传 1）。
  - `tests/side2App.test.ts` 第 126 行 `click(144, 920)` 改为 `click(140, 838)` 并补 `click(384, 449)`（总览点击外传 2）。
  - `tests/side1BossPresentation.test.ts` 第 81 行后补 `click(384, 333)`（总览点击外传 1）。
- `npm test` 464 项通过，0 失败；`npm run typecheck`、`npm run build` 通过；主包 3,693,357 B（较 main 基线 3,693,935 B 减少 578 B，远低于上限 3,699,055 B）。
