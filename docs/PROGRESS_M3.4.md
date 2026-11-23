# M3.4 外传 4「云之歌」原型进度

- 分支：`neon/m3-4-cloud-song`（基于 `main` `7cf1891`）
- 基线主包大小：`3,427,952 B`（增量上限 ≤ 5 KB，即 ≤ `3,433,072 B`）

## 块 1：章节骨架（已完成）
- `minigame/src/core/sideChapters.ts`：
  - `SideChapterDef` / `SideArtSpec` 增加通用可选字段 `devOnly?: boolean`、`boss?: boolean`、可选 `mainlineGate` / `unlockKey` / `music` / `art.atlas` / `art.requiredFrames`，并支持空 `backgrounds` 回落主包 `morning` 背景。
  - `SIDE_CHAPTER_DEFS` 新增第 4 行：`chapter: 4`、`ids: [401, 402]`、`devOnly: true`、`boss: false`、`packageName: "side4"`、`root: "subpkg_side4"`、`script: "side4.js"`、标题「外传 4 · 云之歌」、关卡名「自由谱曲」「茉莉花」、无 BGM、无独立图集。
  - 新增 `sideMusic(chapter)`、`SidePackageName`；`canEnterSide` 对无 `mainlineGate` 章节返回 `true`，`buySide` 对无 `unlockKey` 章节返回 `null`，`restoreSideProgress` 对 `devOnly` 章节默认解锁全部关卡。
- 主包通用适配（无章节号硬编码）：
  - `minigame/src/scenes/side.ts`：`SIDE_CHAPTERS` 默认只含非 `devOnly` 章节，`visibleSideChapters(showDevOnly)`、`sideHubActionAt`、`drawSideHub` 支持 `showDevOnly` 参数（默认 `false`）。
  - `minigame/src/index.ts`：向 `drawSideHub` / `sideHubActionAt` 传入 `devBuild`；`startSideLevel` 校验 `devOnly && !devBuild`，BGM 改调 `sideMusic(chapter)`。
  - `minigame/src/platform/side.ts`：`readLevels` 按 `boss !== false` 决定最后一关类型。
  - `minigame/src/platform/storage.ts`：`loadSideUnlocked` 跳过无 `unlockKey` 章节。
  - `minigame/src/platform/audio.ts`：`setMusic(null)` 停播 BGM。
  - `minigame/src/platform/diagnostics.ts`：`PackageName` 改为推导自 `SidePackageName`。
  - `minigame/src/render/artwork.ts`：`loadSide` 跳过无 `atlas` 的图集读取。
  - `tools/memory_report.ts`：跳过无图片资源的外传分包。
- 分包与代码分层：`minigame/game.json` 登记 `subpkg_side4`，新增 `minigame/subpkg_side4/{game.js,levels.json}`、`minigame/src/music/index.ts`、`minigame/src/side4/index.ts`，打包出 `subpkg_side4/side4.js`。
- 测试：
  - 按授权更新 `tests/sideRegistry.test.ts` 的 3 处断言。
  - 新增 `tests/side4Skeleton.test.ts`（6 条：通用字段、层级 import 隔离、release 隐藏/dev+trial 显示、加载失败重试、无 BGM 进入）。
- 验证：576/576 通过，typecheck / build 通过；主包 `3,429,382 B`（+1,430 B），`subpkg_side4` `1,961 B`。

## 块 2：音乐引擎（待做）
## 块 3：401 自由谱曲（待做）
## 块 4：402 茉莉花（待做）
## 块 5：文档与 Draft PR（待做）
