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
