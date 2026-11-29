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
