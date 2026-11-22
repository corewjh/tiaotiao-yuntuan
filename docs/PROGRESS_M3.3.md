# M3.3 外传 3「传送门」世界

分支 `neon/m3-3-portal`，基于 `origin/main` 的 `4963ee2`。基线 465 项测试通过，主包 3,693,910 B（上限 3,699,030 B，增量 ≤ 5 KB）。

## 第 1 块 · 章节骨架与分包打包

- 分包声明：`minigame/game.json` 注册 `{"name": "side3", "root": "subpkg_side3"}`；新建 `minigame/subpkg_side3/game.js` 与 `minigame/src/side3/index.ts`，`tools/build-side-fx.mjs` 用 esbuild 打成 CommonJS 的 `minigame/subpkg_side3/side3.js`。
- 章节进度与解锁：`minigame/src/core/sideProgress.ts` 扩展 `SideChapter = 1 | 2 | 3`、`SIDE3_IDS = [301, 302, 303, 304]`、`SIDE3_MAINLINE_GATE = 18`（6-3）、`canEnterSide3`/`canEnterSide`、`buySide3`/`buySide`；`minigame/src/platform/storage.ts` 新增 `side3Unlocked` 键；`minigame/src/platform/diagnostics.ts` 新增 `"side3"` 分包名；`minigame/src/platform/side1.ts` 泛化 `sideRoot` 并新增 `loadSide3Module()`（在分包加载后 `require("./subpkg_side3/side3.js")`）。
- 总览与入口：`minigame/src/scenes/side1.ts` 在 `SIDE_CHAPTERS` 加「外传 3 · 传送门」（「通关 6-3 解锁」）、关卡名「传送门 / 跨屏传送 / 移动入口 / 门环兽」；`minigame/src/index.ts` 泛化 `sideAccess` / `touchSide` / `startSideLevel`，开发版「全部解锁」覆盖外传 3，分包或 `side3.js` 加载失败走「加载失败，点此重试」。
- 旧测试授权更新：`tests/sideHub.test.ts` 第 69、72、91、102 行同步 3 章数量与空白点击区，并补充 `side3Unlocked` 校验。
- 新增测试（`tests/side3Skeleton.test.ts`，3 项）：6-3 门槛 / 3500 星购买 / 301–304 进度隔离、`game.json` 与 `side3.js` CommonJS 产物、外传 3 购买回滚/成功 + 开发版全部解锁 + 加载失败重试。
- `npm test` 468 项通过，0 失败；`npm run typecheck`、`npm run build` 通过；主包 3,695,343 B（+1,433 B），`subpkg_side3` 1,069 B。
