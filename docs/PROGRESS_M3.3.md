# M3.3 外传 3「传送门」世界

分支 `neon/m3-3-portal`，基于 `origin/main` 的 `4963ee2`。基线 465 项测试通过，主包 3,693,910 B（上限 3,699,030 B，增量 ≤ 5 KB）。

## 第 1 块 · 章节骨架与分包打包

- 分包声明：`minigame/game.json` 注册 `{"name": "side3", "root": "subpkg_side3"}`；新建 `minigame/subpkg_side3/game.js` 与 `minigame/src/side3/index.ts`，`tools/build-side-fx.mjs` 用 esbuild 打成 CommonJS 的 `minigame/subpkg_side3/side3.js`。
- 章节进度与解锁：`minigame/src/core/sideProgress.ts` 扩展 `SideChapter = 1 | 2 | 3`、`SIDE3_IDS = [301, 302, 303, 304]`、`SIDE3_MAINLINE_GATE = 18`（6-3）、`canEnterSide3`/`canEnterSide`、`buySide3`/`buySide`；`minigame/src/platform/storage.ts` 新增 `side3Unlocked` 键；`minigame/src/platform/diagnostics.ts` 新增 `"side3"` 分包名；`minigame/src/platform/side1.ts` 泛化 `sideRoot` 并新增 `loadSide3Module()`（在分包加载后 `require("./subpkg_side3/side3.js")`）。
- 总览与入口：`minigame/src/scenes/side1.ts` 在 `SIDE_CHAPTERS` 加「外传 3 · 传送门」（「通关 6-3 解锁」）、关卡名「传送门 / 跨屏传送 / 移动入口 / 门环兽」；`minigame/src/index.ts` 泛化 `sideAccess` / `touchSide` / `startSideLevel`，开发版「全部解锁」覆盖外传 3，分包或 `side3.js` 加载失败走「加载失败，点此重试」。
- 旧测试授权更新：`tests/sideHub.test.ts` 第 69、72、91、102 行同步 3 章数量与空白点击区，并补充 `side3Unlocked` 校验。
- 新增测试（`tests/side3Skeleton.test.ts`，3 项）：6-3 门槛 / 3500 星购买 / 301–304 进度隔离、`game.json` 与 `side3.js` CommonJS 产物、外传 3 购买回滚/成功 + 开发版全部解锁 + 加载失败重试。
- `npm test` 468 项通过，0 失败；`npm run typecheck`、`npm run build` 通过；主包 3,695,343 B（+1,433 B），`subpkg_side3` 1,069 B。

## 第 2 块 · 传送门机制与最小 core 扩展点

- 主包最小扩展点：`minigame/src/core/types.ts` 新增 `WorldMod` 接口与 `World.sideMod`；`collide.ts` 在 `land`/`hurt` 预留 `onLand`/`onHurt` 回调；`world.ts` 在 `loseLife`/`stepWorld` 预留 `onReset`/`stepBefore`/`stepCamera`/`stepAfter` 回调；`boss/arena.ts` 允许 `createArena` 接收自定义 Boss 构造器。主线、外传 1、外传 2 逻辑与判定完全不变。
- 分包玩法代码：`minigame/src/side3/portal.ts` 实现 `PORTAL` 常量与 `PortalController`（打包进 `subpkg_side3/side3.js`，主包不留常量与机制代码）：
  - 入口云顶正常弹起，3 帧后传送到同色出口云顶，以 `-9` 弹出、保留水平速度、刷新二段跳、触发 6 帧全屏闪色。
  - 同对门冷却 20 帧；踩出口只正常弹起；从下往上穿过不触发；受伤闪烁与无敌期间仍可传送；传送 3 帧内受伤取消传送。
  - 跨屏传送时镜头在 3 帧内切至出口位于屏幕下 1/3 处（`2/3` 屏高），只升不降。
  - 移动入口按 `PATROL_SPEED = 1` 在范围内往返（周期 `2 * range / speed`），位置由 `tick` 确定性算出，出口固定。
- 新增测试（`tests/portal.test.ts`，5 项）：3 帧后传送与保速/刷新二段跳、20 帧冷却与单向/踩出口不触发、闪烁/无敌可传送与受伤取消、跨屏 3 帧切镜头且只升不降、移动入口周期与出口固定。
- `npm test` 473 项通过，0 失败；`npm run typecheck`、`npm run build` 通过；主包 3,696,194 B（+2,284 B），`subpkg_side3` 10,712 B。

## 第 3 块 · 关卡设计器、3 关数据、可达检查、补星与基础表现

- 离线设计器：`tools/levels/design_side3.ts` 生成 `minigame/subpkg_side3/levels.json`（301–303 攀爬关 + 304 Boss 场初版布局），调用现有 `designLevelStars` / `applyOverlay` 补星并用真实定步长 `stepWorld + PortalController` 做可达与底边安全距离审核（`--check` 复验通过）：
  - 301（3-1）：基础传送门 + 普通云，5 对门，前 2 对出口在屏内，提示牌「踩漩涡，从同色的云出来」，可达星星 100/100，最小底边余量 19.80。
  - 302（3-2）：加入跨屏传送（1.1–1.25 屏，含只能靠跨屏传送通过的断层）+ 弹簧云 + 消失云，5 对门，可达星星 100/100，最小底边余量 19.80。
  - 303（3-3）：加入移动入口 + 刺云 + 小怪，出口安全区无危险，5 对门，可达星星 100/100，最小底边余量 19.80。
- 基础表现：`minigame/src/side3/render.ts` 实现慢转入口漩涡、出口同色标记、屏内虚线、屏外顶边箭头、移动入口淡残影、6 帧全屏闪色（透明度 ≤ 0.2）与 3-1 提示牌；主包仅在 `renderer.ts` 预留 `drawBehind` / `drawFront` 两行钩子，全由 `tick + alpha` 决定，不用 `Math.random`。
- 新增测试（`tests/side3Levels.test.ts`，2 项）：校验 301–304 结构与所有传送门约束/星星数/3-2 跨屏必经段/3-3 移动入口与危险隔离；校验基础表现确定性、闪光上限 ≤ 0.2、提示牌与虚线绘制。
- `npm test` 475 项通过，0 失败；`npm run typecheck`、`npm run build` 通过；主包 3,696,626 B（+2,716 B），`subpkg_side3` 24,110 B。
