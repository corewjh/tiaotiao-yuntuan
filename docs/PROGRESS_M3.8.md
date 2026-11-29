# M3.8 Boss 出场与击败演出改版进度

分支：`neon/m3-8-boss-fx`

## 基线体积（`main` abf300a）
- `minigame/game.js`：665,645 B（650.0 KB）
- 主包总计：2,675,411 B（2.55 MiB）
- `subpkg_boss`：751,564 B
- `subpkg_side1`：442,202 B
- `subpkg_side2`：188,112 B
- `subpkg_side3`：353,756 B
- 基线测试：633 pass / 0 fail

## 块进度

### 块 72：钩子 + 去掉整屏频闪
- 新增主包极简钩子 `minigame/src/render/bossFx.ts`（`BossSpriteTransform` / `BossFx`、`getBossFx` / `setBossFx`、`loadMainBossFx`）。
- `minigame/src/render/arenaSky.ts` 移除整屏出场奶油/粉频闪、四边光芒与击败深紫/红频闪（保留空导出以兼容 `bossTraits.test.ts` 源码检查），`renderer.ts` 删除全部 `drawArenaSky` 调用。
- `minigame/src/render/boss.ts`：`drawBoss` 支持可选 `BossSpriteTransform`（未注册时完全走原路径）；`drawBossHealth` 支持可选显示比例 `ratio`（用于出场 24 帧血条注满）。
- `minigame/src/render/renderer.ts`：世界层接入 `cameraShake`（HUD 层不震），画 Boss 前后接入 `drawBack` / `drawFront` 与 `spriteTransform`。
- `minigame/src/core/boss/boss.ts`：`BossTraits` / `Boss` 新增可选字段 `displayName?: string`（0 字节运行开销）。
- `minigame/src/render/artwork.ts`：新增 `spriteMetrics(key)` 供分包读取 Boss 锚点相对几何中心与头顶高度。
- `minigame/src/index.ts`：主线 Boss 关加载后注册 `loadMainBossFx()`，外传 Boss 关注册 `sideModule.createBossFx?.()`，离关/无尽清空，每固定逻辑帧推进 `bossFx.onTick(world)` 并播放表现层音效（不改 `world` 状态）。
- 测试：`npm test` 636/636 通过（新增 3 条块 72 测试）、`npm run typecheck` 通过、`npm run build` 通过。
- 体积：`minigame/game.js` 666,408 B（较基线 +763 B / +0.75 KB，满足 ≤5 KB、目标 ≤2 KB）；主包总计 2,676,174 B（+763 B）。

### 块 73：Boss 出场演出（`minigame/src/bossFx/` → `subpkg_boss/game.js`）
- 新增 `minigame/src/bossFx/constants.ts`（全部时长/颜色/数量集中定义并标 `TODO(verify)`）、`math.ts`（纯函数缩放/暗角/柔光/血条/名牌/震屏）、`controller.ts`、`index.ts`，并在 `tools/build-side-fx.mjs` 中打包输出 `minigame/subpkg_boss/game.js`。
- 出场演出（fight 第 0–40 帧，名牌至第 52 帧；不改逻辑帧数）：
  1. 暗角：fight 第 0 帧起边缘 0.45 径向压暗，第 30–40 帧淡出（绘制外扩 28 px 避免震屏露边）。
  2. 背后柔光：以 Boss 当前中心为原点绘制 8 道暖白 `#fff2d4` 半透明（0.35）渐变光束，按 40°/s 缓转，第 0–8 帧淡入、第 28–40 帧淡出。
  3. 登场弹跳：以 Boss 真实位置为锚缩放 0 → 1.18（第 8 帧 ease-out）→ 0.92（第 12 帧）→ 1.0（第 16 帧）；闪白严格控制在单次 2 帧（弹出 Boss 为第 1–2 帧，莲蓬钟 `presentDuringClimb` 跳过 0 起缩放、改为第 0–1 帧闪白「睁眼一震」）。
  4. 冲击环：第 8 帧在 Boss 锚点扩散白色圆环（半径 0 → 屏宽 0.45、线宽 10 → 0、14 帧），撒 12 个云团粒子向两侧飘散，镜头震动 6 帧（幅度 6 递减），播 `enemy_hit`。
  5. 名牌横幅：第 6 帧起右侧滑入斜切横幅（屏幕上方 28%、深藏青 `#2B3566` 底、白描边字、左侧 `ui_boss_icon_<id>` 缺图不画），滑入 8 帧、停 30 帧、左滑出 8 帧，字号自适应保证总宽 ≤ 屏宽 0.8。
  6. 血条注满：顶部血条前 24 帧从 0 涨到当前真实血量比例（存档点续战只涨到 `session.bossHp`）；存档点续战重进 fight 同样重播。
- 测试：`npm test` 638/638 通过（新增 2 条块 73 测试）、`npm run typecheck` 通过、`npm run build` 通过。
- 体积：`minigame/game.js` 666,408 B（本块新增 0 B，累计 +763 B）；`subpkg_boss` 772,779 B（`game.js` 21,301 B）。

### 块 74：Boss 击败演出（`defeatAge` 推进不变）
- `minigame/src/bossFx/math.ts` 新增纯函数 `computeDefeatTransform` 与 `shouldTriggerBurst`，`controller.ts` 接入四段式击败演出（逻辑帧数、`ENTRY_FRAME`、`BOSS_EXIT_FRAMES`、`updateDefeat`、`defeatAge` 均零改动）：
  1. **定格一击**（`defeatAge` 0–2）：Boss 闪白 2 帧（帧 0–1，≤2 帧）；Boss 中心爆出 10 道白→金 `#ffd76a` 放射状短光线（长 0 → 屏宽 0.3，8 帧消失）；镜头震动 10 帧（幅度 10 递减）；播 `enemy_hit`。对 `deferDefeat` 的绒绒蒲公英，在 `hp === 0` 当帧即视为等效 `defeatAge = 0` 触发定格一击，无延迟。
  2. **晕眩挣扎**（`defeatAge` 3–30）：保持原受击帧，左右抖动 ±6 px（每 2 帧换向），每 6 帧闪白 1 帧（≤2 帧）；头顶 3 颗五角星 `#ffd76a` 绕椭圆轨道旋转（1 圈 / 0.6 s）。
  3. **飘升**（`defeatAge` 31 起）：按原逻辑上飘的同时，精灵左右摇摆 ±10°、缩放 1.0 → 0.85；每 3 帧在身后留一颗渐隐小星星/云团尾迹。
  4. **爆散**（三选一立即触发一次：锚点进屏幕上沿 15% 以内且已播完 0–2 帧定格一击 / `exited` / `defeatAge >= 90` 兜底；翻转世界按翻转后屏幕方向判底沿 15%）：隐藏 Boss 精灵（`alpha = 0`）、中心炸出 36 个云团+金星粒子（带重力、40 帧内淡出、同屏粒子硬上限 ≤80）、一圈金色冲击波（半径 0 → 屏宽 0.5、16 帧）、单帧白闪（`alpha = 0.45 ≤ 0.5`，严格 1 帧）、镜头震动 8 帧，播 `medal_scatter`；爆散后至结算前粒子自然落完，不额外加字。
- 测试：`npm test` 641/641 通过（新增 3 条块 74 测试）、`npm run typecheck` 通过、`npm run build` 通过。
- 体积：`minigame/game.js` 666,408 B（本块新增 0 B，累计 +763 B）；`subpkg_boss` 781,226 B（`game.js` 29,748 B）。

#### 11 个 Boss 击败时序表（实测 `stepWorld` + `BossFxController`，60 ms/帧）

| # | Boss | 击杀时 `y`（游戏单位） | 最后一击 → 爆散 | 最后一击 → `exited` | 最后一击 → 结算 | 爆散 → 结算 | 爆散触发条件 |
|---|---|---:|---:|---:|---:|---:|---|
| 1 | 绒绒蒲公英 `dandelion` | 34 | 36 帧（2.16 s） | 66 帧 | 87 帧（5.22 s） | 51 帧（3.06 s） | 上沿 15%（前 20 帧悬停后上飘至 y=19） |
| 2 | 灯笼猫头鹰「咕噜」`lantern_owl` | 32–96（方形巡航） | 13–77 帧（0.78–4.62 s） | 43–107 帧 | 64–128 帧（3.84–7.68 s） | 51 帧（3.06 s） | 上沿 15%（随击杀高度浮动） |
| 3 | 莲蓬钟 `lotus_bell` | 82（固定） | 33 帧（1.98 s） | 33 帧 | 54 帧（3.24 s） | 21 帧（1.26 s） | `exited`（固定位置不上飘） |
| 4 | 海螺不倒翁 `conch` | 86（固定） | 33 帧（1.98 s） | 33 帧 | 54 帧（3.24 s） | 21 帧（1.26 s） | `exited`（固定位置不上飘） |
| 5 | 乌云团「阿闷」`gloom_cloud` | 48 | 29 帧（1.74 s） | 59 帧 | 80 帧（4.80 s） | 51 帧（3.06 s） | 上沿 15% |
| 6 | 泡泡鲸 `bubble_whale` | 32–96（菱形巡航） | 13–77 帧（0.78–4.62 s） | 43–107 帧 | 64–128 帧（3.84–7.68 s） | 51 帧（3.06 s） | 上沿 15%（随击杀高度浮动） |
| 7 | 沙漏骆驼 `hourglass_camel` | 32 | 13 帧（0.78 s） | 43 帧 | 64 帧（3.84 s） | 51 帧（3.06 s） | 上沿 15% |
| 8 | 风暴大王「轰隆」`storm_king` | 32–96（方形巡航） | 13–77 帧（0.78–4.62 s） | 43–107 帧 | 64–128 帧（3.84–7.68 s） | 51 帧（3.06 s） | 上沿 15%（随击杀高度浮动） |
| 9 | 外传 1 · 雷雨云 `thunder_cloud` | 32 | 13 帧（0.78 s） | 43 帧 | 64 帧（3.84 s） | 51 帧（3.06 s） | 上沿 15% |
| 10 | 外传 2 · 翻云兽 `flip_beast` | 28（击败时重置正向） | 9 帧（0.54 s） | 39 帧 | 60 帧（3.60 s） | 51 帧（3.06 s） | 上沿 15% |
| 11 | 外传 3 · 门环兽 `ring_beast` | 18（巡航即在 15% 内） | 3 帧（0.18 s） | 29 帧 | 50 帧（3.00 s） | 47 帧（2.82 s） | 上沿 15%（`burstSpatialMinAge=3` 保留 0–2 帧定格一击后第 3 帧爆散，`TODO(verify)`） |

### 块 75：外传 Boss 接入、测试与文档
- 3 个外传 Boss 接入同一套 `minigame/src/bossFx/` 源码（各自外传分包独立打包导出 `createBossFx`，并在自身类上声明 `displayName`，主包和 `core/*`/`render/*`/`bossFx/*` 均零外传 Boss id 字符串）：
  - 外传 1 `minigame/src/side1/thunderCloud.ts`：`displayName = "雷雨云"`，`side1/index.ts` 导出 `createBossFx`。
  - 外传 2 `minigame/src/side2/flipBeast.ts`：`displayName = "翻云兽"`，`side2/index.ts` 导出 `createBossFx`（翻转重力下爆散上沿按翻转后屏幕方向判定，并保留 `exited` 与 `defeatAge >= 90` 兜底）。
  - 外传 3 `minigame/src/side3/ringBeast.ts`：`displayName = "门环兽"`，`side3/index.ts` 导出 `createBossFx`。
- 同步文档：
  - `docs/GAME_RULES.md` 新增 §20「Boss 演出 [本作]」（注明替代原版 `x.java:3693` 整屏频闪，逻辑帧数不变）。
  - `docs/BOSS_ANIM.md` §1「死亡」条补充指向 `docs/GAME_RULES.md` §20。
- 测试：`npm test` **643/643** 全部通过（含 10 条新增 `tests/bossFx.test.ts` 测试、全部既有回放快照与 `bossTraits.test.ts`），`npm run typecheck` 通过，`npm run build` 通过。

## 最终包体积对比（`main` abf300a → M3.8 完成）

| 包 | 基线（B） | 改动后（B） | 增量（B） |
|---|---:|---:|---:|
| 主包 `minigame/game.js` | 665,645 | 666,408 | **+763（+0.75 KB，满足 ≤5 KB / 目标 ≤2 KB）** |
| 主包总计 | 2,675,411 | 2,676,174 | **+763**（2.55 MiB ≤ 4 MB） |
| `subpkg_boss`（含 `game.js` 29,748 B） | 751,564 | 781,226 | +29,662 |
| `subpkg_side1`（含 `side1.js` 116,487 B） | 442,202 | 470,447 | +28,245 |
| `subpkg_side2`（含 `side2.js` 115,875 B） | 188,112 | 216,351 | +28,239 |
| `subpkg_side3`（含 `side3.js` 135,299 B） | 353,756 | 382,042 | +28,286 |
| `subpkg_story` | 608,159 | 608,159 | 0 |
| `subpkg_side4` | 535,681 | 535,681 | 0 |
| `subpkg_tutorial` | 26,320 | 26,320 | 0 |

## `TODO(verify)` 汇总
- 所有演出时长、颜色、缩放、粒子数量、震屏幅度与爆散阈值均集中于 `minigame/src/bossFx/constants.ts` 并标 `TODO(verify)`，试玩后可直接调参：
  - 单次闪白严格 ≤ 2 帧（出场闪白 2 帧、定格一击 2 帧、晕眩每 6 帧 1 帧、爆散白闪 1 帧且 `alpha = 0.45 ≤ 0.5`）。
  - `burstSpatialMinAge = 3`：让巡航高度已在屏幕上沿 15% 内的门环兽（`y = 18`）先完整播完 0–2 帧定格一击再于第 3 帧爆散（其余 10 个 Boss 不受影响）。

## Hark 审查修正
- `burstSpatialMinAge` 3 → 31：原值下巡航在高处的 Boss（骆驼、雷雨云、翻云兽、门环兽，以及在高处被击败的咕噜/泡泡鲸/轰隆）0.2–0.8 s 就爆散，晕眩星星（defeatAge 3–30）看不到，之后还要空等约 3 s 才结算。现在上沿条件要等晕眩播完（第 31 帧，约 1.9 s）才触发；`exited` 与 90 帧兜底不变。时序表里「上沿 15%」那几行的爆散帧数相应变为 ≥31。
- M3.8b（需求方 17:33 试玩：不要撤退）：全部 Boss 击败后原地不动，第 32 帧 `exited`（`DEFEAT_HOLD_FRAMES`），击败瞬间清空投射物；演出在第 31–32 帧原地爆散，最后一击到结算统一约 53 帧（3.2 s）。上面时序表作废。643 项测试通过。
