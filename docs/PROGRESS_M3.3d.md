# M3.3d 外传第二次真机试玩修正

分支 `neon/m3-3d-side-fixes`，基于 `sol/m3-3c-side-tuning`（`65645c0`）与 `e84a4af`，主包基线对齐 `main` 的 `3,673,442 B`（增量上限 ≤ 5 KB，即 ≤ `3,678,562 B`）。

## 包体与测试

| 项目 | main 基线 | M3.3c 起点 | 第 1 块 | 第 2 块 | 第 3 块 | 第 4 块 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 主包 | 3,673,442 B | 3,673,818 B（+376 B） | 3,673,867 B（+425 B） | 3,673,867 B（+425 B） | 3,673,867 B（+425 B） | 3,673,867 B（+425 B） |
| 外传 1 分包 | 1,897,601 B | 1,899,236 B | 1,899,281 B | 1,898,922 B | 1,898,922 B | 1,898,922 B |
| 外传 2 分包 | 1,547,877 B | 1,551,445 B | 1,554,958 B | 1,553,769 B | 1,554,157 B | 1,554,157 B |
| 外传 3 分包 | 1,836,367 B | 1,841,390 B | 1,841,435 B | 1,840,975 B | 1,841,143 B | 1,841,270 B |
| 测试通过 / 跳过 | 524 / 0 | 548 / 0 | 549 / 0 | 548 / 0 | 551 / 0 | 551 / 0 |

## 1. 外传 2 倒坠镜头、判死余量与翻转悬停（已完成）

- **镜头**：移除 `side2/climbView.ts` 的 `stepCamera` 钩子，恢复 `main 8e4dae8` 的 `stepWorld` 镜头逻辑（倒坠时随角色上升、只升不降）。用 `8e4dae8` 的 `side-201` 快照对拍，1500/1500 帧（含 83 帧倒坠）完全逐帧一致。
- **判死**：`constants.ts` 新增 `FLIP.invertedDeathMargin = 20`（独立于 `DEATH_MARGIN`）与 `FLIP.hoverTicks = 12`；`side2/climbView.ts` 的 `isOutOfView` 在倒坠攀爬期间判死线改为 `world.camera + VIEW + FLIP.invertedDeathMargin`（坠出顶边不死，不加硬墙或云托）；`core` 不出现任何 `side2` 判断。
- **翻转悬停**：在 `side2/climbView.ts` 挂接 `onLand` / `stepBefore` / `onHurt` / `onReset`（`GravityFlip` 仅增无副作用的 `cancel()`）：碰到翻转云后速度归零，原地悬停 12 帧（不受重力与输入位移），第 13 帧恢复弹起并进入原有 6 帧切换（第 18 帧切换重力）。按 `e84a4af` 修订，204 Boss 场定时翻转不加悬停，`flipBeast.ts` 时序与全部 Boss 节奏/巡航/可躲性测试原样不动。
- **表现层提示**：`side2/render.ts` 悬停期间在角色身上画朝向新重力方向的箭头，并全屏闪一下方向色（正常重力蓝 `#48a8ff`，倒坠橙 `#ff9430`，8 帧淡出）；Boss `flipWarning` 期间同步复用了该表现提示且未改任何时序；倒坠攀爬期间底边亮 2 单位（16 设计像素）红带，角色到底边以下且未过死线时保留 M3.3c 底边小箭头。
- **201–204 路线审计**（`node tools/levels/design_side2.ts --check`）：4 关均通过，每关 100/100 可达星星、4 次翻转，倒坠段最小底边净空 21.52 单位、距死线（底边 + 20）净空 51.52 单位。
- **重录快照**：仅重录 `side-201`（`node tools/replace-replay-scenes.ts side-201`），其余 14 条及 6 个受保护场景（`main-1`、`main-3-boss`、`main-15-boss`、`endless`、`side-101`、`side-103`）逐帧一致。
- **授权改动的旧断言**：
  - `tests/flip.test.ts:46-74`：翻转云测试改为验证 12 帧悬停（位置不变、屏蔽输入）后第 13 帧起走 6 帧切换。
  - `tests/flip.test.ts:146-196`：M3.3c 倒坠镜头静止/顶边判死/撞云底镜像跟随测试，替换为恢复 `8e4dae8` 跟随镜头、弹出底边 15 不死 / 25 死、越顶边不死。
  - `tests/flipBeast.test.ts:270-275`：204 进场前爬升审计断言由 `minTopClearance >= 0` + `cameraBounces` 改回 `minBottomClearance >= 0 && minDeathClearance >= 0`（Boss 节奏/巡航测试 0 改动）。
  - `tests/side2Levels.test.ts:44-51`：201–203 爬升审计断言由 `minTopClearance >= 0` + `cameraBounces` 改回 `minBottomClearance >= 0 && minDeathClearance >= 0`。
  - `tests/fxSide2.test.ts:141-143`：复活清理特效用例的倒坠死亡触发由越顶边（`camera + 2`）改为越底边死线（`camera + VIEW + FLIP.invertedDeathMargin + 5`）。
- **验证**：`npm test`（549/549 通过）、`npm run typecheck`、`npm run build`、`npm run size` 全过。

## 2. Boss 关星星改为战前爬升获取（已完成）

- **移除 M3.3c 第 6 块**：删除 `minigame/src/sideBossStars.ts`、`tests/sideBossStars.test.ts`，移除外传 1/2/3 Boss 受击掉 5 颗星和 304 门环兽每阶段补 14 颗星的全部代码（文档将于第 4 块收尾时同步清理并标注「M3.3d 改回」）。
- **加长 104 / 204 / 304 战前爬升并补星**（均由 `tools/levels/design_side*.ts` 生成，101–103、201–203、301–303 及三个 Boss 场本身布局零改动）：

| 关卡 | 起点 y | 自动升/入口 y | 终点 y | 爬升高度（起点→自动升 / 起点→终点） | 固定路线四角色实收星星 | 战前可达星星 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 104 | 2250 | 252 | 112 | 1998 / 2138（≥ 1800） | 108 / 108 / 108 / 108 | 141（≥ 120） |
| 204 | 1675 | — | 112 | 1563（≥ 1500） | 120 / 120 / 120 / 120 | 120（≥ 120） |
| 304 | 1872 | 176 | 112 | 1696 / 1760（≥ 1500） | 120 / 120 / 120 / 120 | 120（≥ 120） |

- 304 战前段共 5 对门：2 对同高或向下（40%）、2 对跨屏向上（≤ 2）、门间 ≥ 3 朵普通云，通过 `validatePortalConstraints` 与四角色审计；`bossEntryRows` 随新行号自动重算，仍精准指向 y=112（阶段 1）和 y=106（阶段 2）三朵战场入口云。
- 204 战前段 4 次翻转、与 201–203 零共享行，最小倒坠底边净空 21.52、距死线净空 51.52。
- **重录快照**：使用 `tools/replace-replay-scenes.ts` 仅重录 `side-104-boss`、`side-104-boss-late`、`side-204-boss`、`side-204-boss-late`、`side-304-boss`、`side-304-boss-late`（因战前爬升加长与取消战内掉星/补星），6 个受保护场景逐帧一致。
- **授权改动的旧断言**：
  - 删除 `tests/sideBossStars.test.ts`（M3.3c 第 6 块已删除），新增 `tests/sideBossClimb.test.ts` 验证三关爬升高度、四角色固定路线 ≥ 70 星、可达 ≥ 120 星、以及三关普通/简单档 Boss 战中零新增星星对象。
  - `tests/flipBeast.test.ts:272`：204 进场前可达星星断言由 `100` 更新为 `120`。
- **验证**：`npm test`（548/548 通过）、`npm run typecheck`、`npm run build`、`npm run size` 全过。

## 3. 外传 2 / 外传 3 爬升关终点 5 朵云与居中终点旗（已完成）

- `tools/levels/design_side2.ts`（201–203）与 `tools/levels/design_side3.ts`（301–303）改为参照主线与外传 1 生成终点行：最高一行 `y = 128` 放 5 朵 `-5` 终点云（`x = 4, 28, 52, 76, 100`），终点旗（`type 17`）位于 `(52, 128)` 与终点云同高；重新导出 `subpkg_side2/levels.json` 与 `subpkg_side3/levels.json`（204 / 304 及 101–104 未动）。
- `minigame/src/side2/climbView.ts` 的 `stepAfter` 增加兜底：若角色在倒坠状态下越过终点线进入 `finishing`，立刻清除悬停并重置为正常重力以落到终点云上（201–203 固定路线本身在终点前已切回正常重力）。
- 新增 3 项测试：`tests/side2Levels.test.ts` 与 `tests/side3Levels.test.ts` 验证六关（201–203、301–303）最高一行均为 5 朵 `-5` 云且旗子在 `x = 52`、同 `y`；`tests/flip.test.ts` 验证倒坠越过终点线时恢复正常重力并站稳终点云。
- 旧断言改动 0 处，快照重录 0 条。
- **验证**：`npm test`（551/551 通过）、`npm run typecheck`、`npm run build`、`npm run size` 全过。

## 4. 外传 3 Boss 门环兽出口云放低与文档收尾（已完成）

- **`RING_BEAST.exitY` 核算与定值（`38 → 80`）**：
  - 含二段跳最低可命中 Boss（`patrolY = 18`，本体底沿 61 原版 px）的位置为 `104`（上收 4 = `100`），但阶段 2 固定入口云位于 `y = 106`（云高 9 单位，占 `106..115`），`exitY = 100`（占 `100..109`）会与入口云纵向重叠 3 单位（24 设计像素）。
  - 经需求方确认（方案 A），改用「仅靠出口弹出（`vy = -9`，不借二段跳）四角色均能命中 Boss」的最低点 **`84`** 上收 4 单位余量，得 **`RING_BEAST.exitY = 80`**（较原值下移 42 单位，远大于目标 ≥ 48；与阶段 2 入口云保留 17 单位净空、不重叠）。
- **测试覆盖**（`tests/ringBeast.test.ts`）：
  - 四个角色从出口云 `y = 80` 弹出（不借二段跳）均可命中 Boss 扣 10 血；从底部地面云 `112`、阶段 2 入口云 `106` 及云托 `123.6` 起跳加二段跳仍打不到 Boss；出口云 `[80, 89]` 与阶段 1/2 全部入口云不重叠。
  - 可躲性测试按新出口云高度 `y = 80` 验收：环弹预警到命中普通 51 帧 / 简单 58 帧（≥ 36），门环冲击普通 63 帧 / 简单 75 帧（≥ 36），缺口在屏内且水平可达。
- **授权改动的旧断言**：
  - `tests/ringBeast.test.ts:53-57`：原 `gapPx >= 30 && gapPx <= 40`（对应 `exitY = 38`）改为验证 `RING_BEAST.exitY === 80` 且与所有阶段入口云不重叠。
  - `tests/ringBeast.test.ts:81-96`：由单角色从 `y = 38` 弹出扩展为四角色从 `y = 80` 弹出（不用二段跳）均命中 Boss。
  - `tests/ringBeast.test.ts:221-312`：可躲性测试目标高度由 `y = 37` 改为新出口云高度 `y = 80`（`RING_BEAST.exitY`）。
- **重录快照**：仅重录 `side-304-boss` 与 `side-304-boss-late`（出口云降到 `y = 80` 后首次差异在第 294 / 187 帧）。本分支相对 `main` 共重录 9 条允许的外传场景，6 个受保护场景（`main-1`、`main-3-boss`、`main-15-boss`、`endless`、`side-101`、`side-103`）逐帧一致。
- **文档同步**：更新 `docs/DEV_SPEC.md`（M3.3c §2、§6 标注「M3.3d 改回」，M3.3d §4 写入 `exitY = 80` 取值依据）、`docs/GAME_RULES.md`（§15–§17）、`docs/LEVELS.md`（§6）。
- **验证**：`npm test`（551/551 通过）、`npm run typecheck`、`npm run build`、`npm run size`、以及 `design_side1/2/3.ts --check` 全过。
