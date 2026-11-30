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

## 块 80：生成八个主线世界踏板皮肤图集（`subpkg_worlds`）
- **状态**：已完成
- **包体**：`subpkg_worlds` 8 套图集（PNG + JSON）合计 `192,864 B`（约 `188.3 KiB`，远低于 `400 KB` 上限），主包零新增图片
- **改动**：
  - 参照 `art/style/icon_1024.png` 用图像模型生成 8 套主题形态与材质差异化的 6 基础踏板原图（归档于 gitignored `art/source/world_plat_w1..w8.jpg`，提示词清单补录至 `art/prompts.json`）：
    1. 花海：分层粉桃色花瓣垫（带花蕊与小绿叶）
    2. 夜林：暖金星光串联桥
    3. 荷塘：带叶脉与露珠的翠绿荷叶
    4. 海滩：珠光珊瑚肋纹扇贝
    5. 云端：金边雕纹彩虹极光云
    6. 天空海：晶莹蓝紫肥皂泡泡筏
    7. 沙漠：暖赭石雕纹砂岩块
    8. 雷峰：电光脉络暗紫雷云石
  - 新增确定性后处理脚本 `tools/process_world_platforms.ts`：防误抠二维连通域拆分 + 紫边去色 + 精确上沿对齐（普通/移动/消失/尖刺/终点顶沿齐平 `y=0..2`，弹簧 `spring_0/1/2` 齐平 `anchor.y=9` 的休止/压缩/回弹帧，消失 `vanish_0..2` 渐进碎散）+ `pngquant` 量化打包，输出 `minigame/subpkg_worlds/atlas_world_{1..8}.{png,json}` 与 8×11 拼图预览 `art/world_platforms_preview.png`。
  - 登记 `subpkg_worlds` 到 `minigame/game.json`，在 `minigame/src/worldTheme/constants.ts` 集中记录 `WORLD_PLATFORMS` 常量（标 `TODO(verify)`）。
  - 新增 `tests/worldPlatformAssets.test.ts`（2 项测试，校验 8 套 × 11 帧的帧名、144×48 尺寸、锚点与 `atlas_main.json` 完全一致及分包 ≤ 400 KB）。

## 块 81：踏板换皮运行时接入
- **状态**：已完成
- **包体**：主包 `2,680,593 B`（本块 **+2,209 B**，累计 **+4,568 B** ≤ 5 KB），`subpkg_worlds` `197,363 B`（≤ 400 KB）
- **改动**：
  - 新增 `minigame/src/worldTheme/worldSkins.ts`，由 `tools/build-side-fx.mjs` 打包进 `minigame/subpkg_worlds/game.js`：单次仅解码 1 个世界的图集，切世界或离场立即清空旧图 `src = ""`。
  - 新增主包最小钩子 `minigame/src/render/worldSkin.ts` 并在 `minigame/src/render/artwork.ts`、`minigame/src/index.ts`、`minigame/src/platform/diagnostics.ts` 接入：
    - 进主线关卡时加载对应世界踏板皮肤；Boss 战场云托（`plat_normal`）自动跟随世界皮肤；未就绪或分包失败静默回退默认云。
    - 进无尽、外传 1–4（含云之歌）、选关/商店、标题页或非主线内存告警时清空皮肤，保持默认云。
    - 按块 82 补充要求，主线踏板一律用世界皮肤（不叠付费云外观 tint）。
  - 新增 `tests/worldPlatformRuntime.test.ts`（3 项测试，全量 655 项通过）。

## 块 82：商店去掉踏板云
- **状态**：已完成
- **包体**：主包 `2,680,509 B`（本块含共享分包加载抽离净变 **-84 B**，M3.10 全里程碑累计增量 **+4,484 B** ≤ 5 KB）
- **改动**：
  - `minigame/src/core/shop.ts`、`minigame/src/scenes/shop.ts`、`minigame/src/render/artwork.ts`：完整移除 `cloud` 类外观（下架「棉花糖踏板云」「晚霞踏板云」，去掉商店预览与 `plat_normal` tint），可购外观共 9 件、总价 `10,600` 星星。
  - `minigame/src/core/crownMilestones.ts`、`minigame/src/core/shop.ts`：50 顶王冠奖励由「王冠踏板云」（`crown-cloud`）改为「王冠彗星拖尾」（`crown-trail-comet`，`stars` 形状，金紫配色 `#ffd06b`、`#c9b5ff`、`#fff9c4`，标 `TODO(verify)`）。
  - `minigame/src/core/shop.ts`、`minigame/src/platform/storage.ts`、`minigame/src/index.ts`：新增幂等迁移 `migrateRemovedClouds`，读档时从 `shopOwned` 移除 `cloud-candy` / `cloud-sunset` 并按每件 `2200` 星星退回 `starWallet.balance`（不受每日上限限制、原子写回防重复退款、不新增存档键名），移除 `crown-cloud`（不退星，已满 50 王冠自动发放 `crown-trail-comet`），`loadShopEquip` 自动清理并写回旧 `cloud` 装备槽。
  - 抽离公共 `loadSubpackageOnce` 到 `minigame/src/platform/diagnostics.ts`，消除 `story` / `sfx` / `worlds` 重复分包加载包装，将主包总增量稳定压在 `5 KB` 以内。
  - 同步 `docs/GAME_RULES.md` §14 经济与王冠里程碑条目；改写授权旧测试 `tests/shop.test.ts`（断言可购件数 11→9、去除 `cloud` 单价并校验总价 `10,600`），新增 `tests/cloudRemoval.test.ts`（3 项测试，全量 **658 项测试通过**）。

## 体积与测试汇总
| 项 | 基线（`main @ 88d2575`） | 完成后 | 增量 / 限制 |
|---|---:|---:|---|
| 主包（`minigame`） | 2,676,025 B | 2,680,509 B | **+4,484 B**（≤ 5 KB） |
| `subpkg_story` | 608,159 B | 614,067 B | +5,908 B |
| `subpkg_sfx`（新） | — | 47,551 B | 4 段角色死亡音效 + `game.js` |
| `subpkg_worlds`（新） | — | 197,363 B | 8 世界踏板图集 + `game.js`（≤ 400 KB） |
| 单元测试 | 644 pass | 658 pass | +14 项新测试，0 失败 |

---

# M3.11 进度：人物配色改为人物皮肤（块 83–86）

基线（M3.10 完成后 / M3.11 开始前）：
- `minigame/game.js`：`670,651 B`（硬约束：M3.11 增量 ≤ `5,120 B`）
- 主包总计：`2,680,509 B`
- 既有测试：658 项全通过

## 块 83：数据、商店、分角色装备与选角皮肤切换
- **状态**：已完成
- **包体**：`minigame/game.js` `673,823 B`（本块 **+3,172 B** ≤ 5 KB），主包 `2,683,728 B`，新分包 `subpkg_skins` `11,667 B`
- **改动**：
  - `minigame/src/core/shop.ts`、`minigame/src/core/crownMilestones.ts`：`palette` 类改为 `skin` 类（展示名「人物皮肤」），4 款售价仍为 1500（小白团·晴空、粉粉团·葡萄、懒懒团·薄荷、蛋蛋团·桃子），72 顶王冠奖励由「王冠配色」改为「王冠皮肤」（全角色可用、保留原特技）。沿用既有 `palette-*` / `crown-palette` 商品 ID，无需迁移 `shopOwned`。
  - `shopEquip` 改为按角色独立存皮肤 `{ skins?: { [charId]: skinId }, trail?, frame? }`（不新增存档键），`restoreShopEquip` 自动将旧单一 `palette` 装备迁移到对应角色（`crown-palette` 迁至全四角色），`loadShopEquip` 自动写回迁移结果。
  - 新建分包 `subpkg_skins`（`minigame/src/skins/meta.ts`、`minigame/src/skins/index.ts` → `minigame/subpkg_skins/game.js`），承接全部皮肤元数据（≤16 字技能说明、短名、配饰 ID）、选角页皮肤条绘制与切换循环、商店卡片文案及角色说明卡文案；主包仅保留极小加载钩子 `minigame/src/render/skinPack.ts`。
  - `minigame/src/scenes/levelSelect.ts`：在角色卡下方空隙（`y=198..246`）加入皮肤切换条（显示皮肤名与 ≤16 字技能说明，左右点击切换当前角色皮肤）。
  - 授权改写旧测试：`tests/bossFx.test.ts`（基线按方案 1 更新为 `670,651 B` 并注明原 M3.8 基线）、`tests/shop.test.ts`（`palette`→`skin`）、`tests/shopApp.test.ts`（`shopEquip` 断言 `{ skins: { 0: "palette-white" } }`）；新增 `tests/skinShop.test.ts`（3 项测试，含 `670,651 B` 基线 ≤ 5,120 B 预算校验）。

## 块 84：外观 A（换色 + 头顶配饰）
- **状态**：已完成
- **包体**：`minigame/game.js` `673,979 B`（本块 **+156 B**，M3.11 累计 **+3,328 B** ≤ 5 KB），主包 `2,683,884 B`，`subpkg_skins` `19,564 B`
- **改动**：
  - `minigame/src/skins/accessories.ts`：新增集中头顶锚点表 `HEAD_ANCHORS` / `CHAR_NUDGE`（标 `TODO(verify)`），覆盖四人物全部动作帧（`rise_0..2`、`fall_0..1`、`land`、`dbl_0..2` 含倒立翻滚 `dbl_1`、`hurt`、`dead`）、头像（`ui_char_0..3`）与欢呼帧（`cheer_*`）；实现 5 款矢量 Canvas2D 配饰（晴空小风车、葡萄发夹、薄荷叶睡帽、桃子小叶片、金色小王冠），统一打包进 `subpkg_skins/game.js`。
  - `minigame/src/render/artwork.ts`：将 `spriteTint` 精简改为 `spriteSkin`，在绘制已换色人物精灵与头像后调用 `getSkinPack().drawAccessory(...)`；`subpkg_skins/game.js` 的 `drawShopSkin` 同时为商店未装备预览补画对应配饰（主包 0 增量）。
  - 新增 `tests/skinAccessories.test.ts`（4 项测试，全量 **665 项测试通过**）。

## 块 85：四个皮肤技能 + 护盾与横幅联动
- **状态**：已完成
- **包体**：`minigame/game.js` `678,044 B`（本块 **+4,065 B**，M3.11 累计 **+7,393 B** ≤ 8,192 B 专项放宽上限），主包 `2,687,949 B`，`subpkg_skins` `20,863 B`
- **改动**：
  - `minigame/src/core/constants.ts`：集中定义 `SKIN_SKILLS`（全部标 `TODO(verify)`：`glideFallScale: 0.5`、`shockwaveRiseSpeed: -10`、`shockwaveHalfW: 1.5`、`shockwaveHalfH: 1`、`sleepShieldBlinkTicks: 50`、`scatterInterval: 20`、`scatterSpeed: 6`、`scatterMaxShots: 12`、`scatterAngles: [-π/4, 0, π/4]`）。
  - `minigame/src/core/types.ts`、`world.ts`、`player.ts`、`collide.ts`、`characterPowers.ts`：
    - 开局将当前角色已装备皮肤写入 `world.player.skin`（主线/外传/无尽通用，掉命重生保留 `skin`、清空 `sleepShield`），`src/core/` 保持完全独立不依赖分包。
    - **小白团·晴空（滑翔）**：无敌期间下落速度上限减半（`FALL_CAP * 0.5`），取消三段跳恢复为 1 次二段跳。
    - **粉粉团·葡萄（落地冲击波）**：无敌期间普通起跳初速 `-10`；落到非弹簧踏板（含移动/消失/普通/刺顶）时单次击飞 `±1.5` 踏板宽 × `±1` 踏板高范围内的普通小怪与 Boss 召唤小怪，不伤 Boss 本体。
    - **懒懒团·薄荷（睡眠护盾）**：取消吸星星；无敌结束当帧（`invincible 1→0`）获得 1 层不叠加护盾，挡下一次尖刺/敌人/Boss 伤害（不挡掉出屏底），与无尽「云护盾」分开计数互不消耗。
    - **蛋蛋团·桃子（散花弹）**：取消追踪锁定；无敌期间每 20 帧向左上 45°、正上、右上 45° 齐射直线光弹（速度 6 单位/帧，同屏 ≤12，出屏消失），击飞命中敌人与 Boss 小怪、不伤 Boss 本体。
    - **王冠皮肤**与**默认皮肤**保持全部原特技；默认皮肤与回放快照逐帧一致。
  - `minigame/src/skins/accessories.ts`、`skins/index.ts`、`render/renderer.ts`：在 `subpkg_skins` 绘制薄荷叶护盾光环与左上角独立薄荷护盾徽章（与无尽云护盾颜色与图标明显区分）。
  - `minigame/src/scenes/powerHint.ts`、`render/powerHint.ts`：无敌横幅按装备皮肤显示对应短名（默认皮肤与王冠皮肤沿用原特技短名；新手引导保持原特技不改）。
  - `minigame/src/index.ts`：抽离 `selectedCharacter` 与 `equippedSkinId`，合并多处重复查装备逻辑。
  - 按方案 1 授权更新 `tests/bossFx.test.ts`、`tests/skinShop.test.ts` 的 M3.11 专属 `8,192 B` 预算上限（基线仍写死 `670,651 B`）；新增 `tests/skinSkills.test.ts`（5 项全面测试，全量 **670 项测试通过**）。

## 块 86：测试复核、文档同步与 PR 更新
- **状态**：已完成
- **改动**：
  - 同步 `docs/CHARACTERS.md`（新增「§7 皮肤与技能 [本作]（M3.11）」完整说明 4 款皮肤 + 王冠皮肤、配饰、全部 `TODO(verify)` 技能常量、存档迁移与无尽护盾区分）。
  - 同步 `docs/GAME_RULES.md`（§11b 角色与皮肤技能、§14 人物皮肤与 72 顶王冠皮肤条目）。
  - 复核全部测试覆盖：4 项皮肤技能逐帧行为、仅无敌期间生效、默认皮肤与回放快照逐帧一致（`tests/fixtures/replay_m33b.json.gz` 未触碰）、旧 `palette` 存档迁移、王冠皮肤保持原特技、选角皮肤切换、配饰头顶锚点与渲染、M3.11 `game.js` 增量校验。

## M3.11 最终体积与测试汇总
| 项 | 基线（M3.10 完成后） | 完成后 | 增量 / 限制 |
|---|---:|---:|---|
| `minigame/game.js` | 670,651 B | 678,044 B | **+7,393 B**（M3.11 专项上限 ≤ 8,192 B） |
| 主包总计（`minigame`） | 2,680,509 B | 2,687,949 B | +7,440 B（2.56 MiB / 4 MiB） |
| `subpkg_skins`（新） | — | 20,863 B | 皮肤元数据 + 选角/商店绘制 + 5 款配饰 + 睡眠护盾 HUD |
| 单元测试 | 658 pass | 670 pass | +12 项新测试（M3.10+M3.11 共 +26 项），0 失败 |

---

## 试玩反馈补充修正（2026-11-30，同分支收口）
1. **沙漠 7-1 / 7-2 小怪巡逻 & 18 处极端跨屏卡点**（commit `58a844e`）：在 `tools/levels/build_levels.py` 集成 `apply_playtest_fixes`，为 7-1（24 只）和 7-2（30 只）沙漠小怪补齐 24 单位安全巡逻区间，并在 18 处 `dx ≥ 80` 且普通单跳/默认自动二段跳均不可达的跨屏点（含天空海 6-1 `[101, 2296] → [8, 2242]`）补齐 17 块过渡云；同步刷新 `data/design/extra_stars.json` 基线哈希，既有 `extraStars` / `endless` / `replayBaseline` 零改动全过，新增 `tests/levelFixes.test.ts`。
2. **八世界踏板音效 + 无尽切世界皮肤与音效联动**（commit `a3f6582`）：`tools/audio/make_world_sfx.py` 离线合成 8 世界 × 4 类（`jump`/`spring`/`vanish`/`boost`）共 32 个踏板音效放入 `subpkg_sfx`（总计 `184,383 B`，峰值误差 ≤ 0.7 dB）；主线与无尽模式均按当前世界播放对应踏板音效，无尽模式每 450 米切世界时同步后台平滑切换踏板皮肤（加载期不闪回默认云）；新增 `tests/worldSfx.test.ts`。
3. **商店去标签 + 开发版加币按钮 + M3.12 成就规格**：去掉皮肤卡片左上角「人物皮肤」四字；商店底部栏新增开发/体验版（`showsDevTools`）专用「`+10000 币`」按钮（正式版隐藏，绕过每日上限直接落盘）；在 `docs/DEV_SPEC.md` 写入 **M3.12 成就系统** 完整立项规格（另开分支实现）。
4. **世界 5–8 存档旗不升旗 Bug 修复**：`minigame/src/core/collide.ts` 匹配存档旗的 y 偏移从写死 `=== obj.y + 1` 放宽为 `Math.abs(item.y - obj.y) <= 8`（修复 5-1/5-2/6-1/6-2/7-1/7-2/8-1/8-2 共 10 面存档旗踩踏后不升旗不响铃的问题，仍按原版 `c.java` 规则需踩到存档云触发），在 `tests/levelFixes.test.ts` 新增全 24 关存档旗踩踏校验（全量 **676 项测试通过**，`minigame/game.js` 增量 `+8,161 B ≤ 8,192 B`）。





