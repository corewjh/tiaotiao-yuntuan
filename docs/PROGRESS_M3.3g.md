# M3.3g 翻云兽提速

分支 `neon/m3-3d-side-fixes`（接在 M3.3f 第 3 块 `b7a2a5b` 之后，继续更新 PR #35，保持 draft）。主包基线对齐 `main 8e4dae8` 的 `3,673,442 B`（累计增量上限 ≤ 5 KB）。

## 包体与测试

| 项目 | `main` 基线 (`8e4dae8`) | M3.3f 终点 (`b7a2a5b`) | **M3.3g** | 相对 `main` 变化 |
| --- | ---: | ---: | ---: | ---: |
| 主包 | 3,673,442 B | 3,673,867 B | **3,673,888 B** | **+446 B**（上限 ≤ 5 KB） |
| 外传 1 分包 | 1,897,601 B | 1,898,922 B | **1,898,941 B** | +1,340 B |
| 外传 2 分包 | 1,547,877 B | 1,563,770 B | **1,564,013 B** | +16,136 B |
| 外传 3 分包 | 1,836,367 B | 1,855,193 B | **1,855,212 B** | +18,845 B |
| 测试通过 / 失败 | 524 / 0 | 562 / 0 | **563 / 0** | +39 项 |

## 改动摘要

- **常数（`minigame/src/core/constants.ts`）**：
  - 新增 `FLIP.boss.firstFlip = 64`（简单档 `wait(64) = 96`）。
  - `FLIP.boss.flipIntervals` 由 `[240, 180, 150]` 改为 `[180, 180, 150]`（简单档 `270 / 270 / 225`）。
  - `patrolY`、`flipWarning`（40）、`shotInterval`（90）、`shotSpacing`（15）、`grace`（30）及阶段 3 `pulse` 全部不变。
- **翻云兽相位平移（`minigame/src/side2/flipBeast.ts`）**：
  - 新增 `flipShift = flipInterval - this.wait(RULE.firstFlip)`，`flipWarning`、`flip.toggle()` 判定与 `invertedAge` 统一基于 `shifted = phaseTicks + flipShift` 计算，保证：
    - 每阶段 30 帧 grace 期间 `flipWarning = false`，grace 结束后第 `wait(64)` 帧（普通 64 / 简单 96）首次翻转，此后每 `wait(flipIntervals[phase])` 帧翻转一次；
    - 每次翻转前均有完整 40 帧 `flipWarning`（首次在普通第 24–63 帧 / 简单第 56–95 帧）；
    - 倒坠巡航下移 30 帧至 `y = 92.8` 及翻回前 30 帧回升至 `y = 28` 与新相位严丝合缝。
  - 发弹与阶段 3 重力脉冲继续使用未平移的 `phaseTicks`，时序完全不变。
- **授权改动的旧断言**：
  - `tests/flipBeast.test.ts:33-40`：`midPatrol()` 等到首次正常重力巡航经过 `(64, 28)` 且 `direction === 1`（原 150 帧内第 87 帧已处于首次 64 帧翻转后的倒坠中）。
  - `tests/flipBeast.test.ts:86-108`：阶段翻转表由 `240/180/150` 更新为 `firstFlip = 64` + `180/180/150` 及平移后的 `flipWarning` / `direction` 断言（发弹序列不变）。
  - `tests/flipBeast.test.ts:110-137`：倒坠巡航 30 帧下移/回升测试按 `firstFlip = wait(64)` 起算周期。
  - `tests/flipBeast.test.ts:232-242`：简单档缩放测试由第 360 帧首次翻转更新为第 96 帧首次翻转、第 366 帧翻回正常，并校验对应 40 帧 `flipWarning`（发弹仍为第 135 帧）。
  - `tests/sideBossClimb.test.ts:90-103`：204 零掉星用例不再强行覆盖 `player.flip.direction = -1`，改为顺应当前重力方向进攻并在撞上定时翻转帧时顺延下一帧重试。
- **新增测试**：`tests/flipBeast.test.ts` 新增 `M3.3g` 用例，覆盖全阶段全难度多轮翻转均保足 40 帧预警（grace 期间无预警），以及云弹在普通/简单两档下的水平躲避飞行余量。
- **重录快照**：仅重录授权的 `side-204-boss`（第 89 帧首次翻转提前至第 64 帧）与 `side-204-boss-late`（第 119 帧）；6 个受保护场景（`main-1`、`main-3-boss`、`main-15-boss`、`endless`、`side-101`、`side-103`）及其他所有场景逐帧一致。
- **文档同步**：同步更新 `docs/GAME_RULES.md` §16。
- **验证**：`npm test`（563/563 通过）、`npm run typecheck`、`npm run build`、`npm run size` 全过。
