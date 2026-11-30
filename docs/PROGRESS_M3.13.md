# M3.13 世界/外传主题小怪 + 外传 1–3 视听升级交付记录

分支：`neon/m3-13-enemies-sides`（基于 `main` `97fad4f`）

## 交付内容
1. **11 套主题小怪精绘与切图打包（`tools/process_m313_art.ts`）**：
   - 主线 8 世界（`minigame/subpkg_worlds/atlas_enemy_w{1..8}.{png,json}`，共 60.9 KB；`subpkg_worlds` 总计 259.6 KB ≤ 400 KB）：
     - W1 花海：花粉小蜜蜂 / W2 夜林：夜光小蘑菇蝠 / W3 荷塘：鼓腮小青蛙 / W4 海滩：珊瑚小寄居蟹
     - W5 云端：风铃小云灵 / W6 天空海：透亮小水母 / W7 沙漠：小刺仙人掌 / W8 雷峰：紫电小雷球（不再与 W2 撞怪）
   - 外传 1–3（与专属踏板合并打包至 `minigame/subpkg_side{1..3}/atlas_side{1..3}_skin.{png,json}`）：
     - 外传 1 天气：气象小雷雨精灵 / 外传 2 重力翻转：双面磁极小怪 / 外传 3 传送门：光环旋涡小灵
   - 每套均严格为 `72×80`、锚点 `(36, 40)` 的 `_0`/`_1`/`_hit` 三帧，预览总览见 `art/m313_enemies_preview.png`。Boss 召唤怪 `boss_<id>_minion_*` 保持原专属外形。
2. **外传 1–3 专属踏板皮肤（各 11 帧 `144×48`，锚点完全对齐 `atlas_main`）**：
   - 外传 1：气象云踏板（保留烈日 `plat_thin` 与雷劈金染）；
   - 外传 2：上下对称磁浮晶云（正倒两面均稳固，保留 `plat_flip`）；
   - 外传 3：星环云石踏板（与传送门特效统一）。
   - 预览总览见 `art/m313_side_platforms_preview.png`。
3. **外传 1–3 纯物理拟真音效（`tools/audio/make_side_sfx.py` → `minigame/subpkg_sfx/`，共 19 个 mp3）**：
   - 12 个踏板音效：`sfx_s{1..3}_{jump,spring,vanish,boost}.mp3`（沿用荷塘/天空海的纯物理拟真质感，峰值与默认音效对齐）。
   - 7 个核心机制反馈音：外传 1 `s1_wind` / `s1_melt` / `s1_zap`、外传 2 `s2_flip_up` / `s2_flip_down`、外传 3 `s3_portal_in` / `s3_portal_out`（均在各自外传分包 `stepAfter` 内纯观察触发，不改任何物理逻辑）。
4. **运行时接入**：
   - `minigame/src/worldTheme/worldSkins.ts`：加载世界踏板时同步加载对应 `atlas_enemy_w{1..8}`，映射全部 `enemy10..16` 帧（主线 8 世界 + 无尽模式 450 m 切世界均自动切换），切换/退出时清空旧图 `.src` 释放内存。
   - `minigame/src/render/worldSkin.ts` + `index.ts`：新增 `activateSideSkin(chapter, art)`，进外传 1–3 直接从对应外传分包加载踏板+小怪合图，退出/内存告警自动释放。
   - `minigame/src/platform/audio.ts`：支持 `world = 101..103` 路由外传 1–3 踏板音效，新增 `playFx(key, vol)` 播放机制反馈音（分包未就绪静默降级）。

## 体积与验证
- `minigame/game.js`：`686,099 B`（较 `main` `683,870 B` 增量 **`+2,229 B` ≤ `5,120 B`**）
- `subpkg_worlds`：`259,587 B`（≤ `400 KB`）；`subpkg_sfx`：`248,540 B`；`subpkg_side1/2/3`：`496 / 241 / 411 KB`
- `npm run typecheck && npm run build && npm run size && npm test`：全通过（新增 `tests/m313EnemiesSides.test.ts` 3 组测试；回放快照 `tests/fixtures/replay_m33b.json.gz` 未修改且逐帧通过）。
