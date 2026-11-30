# M3.10 进度：世界差异化（块 78–82）

基线（`main @ 88d2575`）：
- 主包：`2,676,025 B`（2.55 MiB）
- `subpkg_story`：`608,159 B`
- 现有测试：644 项全通过

## 块 78：选关缩略图用世界横幅插画
- **状态**：已完成
- **包体**：主包 `2,677,669 B`（增量 **+1,644 B**），`subpkg_story` `614,067 B`（+5,908 B）
- **改动**：
  - 新增 `minigame/src/worldTheme/constants.ts`：集中管理 M3.10 表现层常量（均标 `TODO(verify)`），块 78 含 `WORLD_THUMBNAIL`（`sourceWidth=750`、`sourceHeight=420`、`artHeightRatio=314/420` 避开底部浅蓝字幕带、`bannerOffsets=[0,-20,-18,-8,-10,10,-25,-15]`、`lockedDimAlpha=0.45`、`maxCachedBanners=3`、`maxGrayCache=8`）。
  - 新增 `minigame/src/worldTheme/thumbnails.ts`，由 `tools/build-side-fx.mjs` 打包进已有分包 `minigame/subpkg_story/game.js`：复用 `subpkg_story/story_w1–w8.jpg` 等比裁中间横条，未解锁世界绘制灰度离屏缓存 + 45% 深色蒙版，离场与内存告警时释放。
  - 主包 `minigame/src/platform/story.ts`、`minigame/src/scenes/levelSelect.ts`、`minigame/src/index.ts` 仅加最小钩子：进选关/切页时预载 `subpkg_story` 并加载当前世界横幅；未就绪或加载失败时画原天空+云层；底栏名字条、页码、描边和左右箭头不变。
  - 新增 `tests/worldThumbnails.test.ts`（4 项测试，全量 648 项通过）。
