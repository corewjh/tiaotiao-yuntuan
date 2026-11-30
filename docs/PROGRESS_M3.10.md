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

## 块 79：四个人物各自的死亡音效
- **状态**：已完成
- **包体**：主包 `2,678,335 B`（本块 **+666 B**，累计 **+2,310 B**），新分包 `subpkg_sfx` `47,551 B`
- **改动**：
  - 新增合成脚本 `tools/audio/make_death_sfx.py`（纯 Python 标准库 + ffmpeg），复用 `minigame/subpkg_side4/samples*` 离线合成四段下行死亡乐句并对齐 `minigame/audio/sfx_death.mp3` 峰值（-9.1 dB，误差 ≤ 0.1 dB），单声道 44.1 kHz 96 kbps MP3：
    - `sfx_death_0.mp3`（小白团，八音盒 n79→n76→n72→n67，90 ms）：11,956 B，0.99 s，max -9.1 dB
    - `sfx_death_1.mp3`（粉粉团，竖琴 n81→n77→n74→n69，80 ms）：11,956 B，0.99 s，max -9.1 dB
    - `sfx_death_2.mp3`（懒懒团，马林巴 n72→n69→n65→n60，150 ms）：11,956 B，0.99 s，max -9.1 dB
    - `sfx_death_3.mp3`（蛋蛋团，马林巴 n84→n79→n76→n72 + 八音盒 n60，70 ms）：11,642 B，0.97 s，max -9.2 dB
  - 新建分包 `minigame/subpkg_sfx/`（含 `game.js` 入口与 4 个 MP3），登记到 `minigame/game.json` 与 `minigame/src/platform/diagnostics.ts`。
  - `minigame/src/platform/audio.ts` + `minigame/src/index.ts`：启动后后台 `preloadSfxPackage()`；`audio.play("death", character)` 在分包就绪后播 `subpkg_sfx/sfx_death_<character>.mp3`，否则静默回退 `audio/sfx_death.mp3`。
  - `minigame/src/worldTheme/constants.ts` 集中记录 `DEATH_SFX` 常量（标 `TODO(verify)`）。
  - 新增 `tests/deathSfx.test.ts`（2 项测试，全量 650 项通过）。

