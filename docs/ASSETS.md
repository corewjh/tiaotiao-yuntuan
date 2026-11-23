# 美术与素材清单（由 Codex 用图像模型生成）

所有游戏素材都由 Codex 的图像生成模型产出，不使用任何外部素材，也不使用、不模仿《喜羊羊与灰太狼》的角色和画风。
本文件规定：要做哪些素材、尺寸、风格、命名、生成与后处理流程。

## 1. 原则
1. **碰撞不跟美术走**：碰撞盒只按 `docs/GAME_RULES.md`，素材可以比碰撞盒大，但不能改判定。
2. **风格统一**：所有素材共用第 3 节的风格前缀，同一类素材在同一批次生成，生成后并排检查色调、描边、光照方向是否一致，不一致的重做。
3. **可识别优先**：手机小屏上一眼分清“能踩的踏板 / 会扎人的刺 / 弹簧 / 敌人 / 可吃的东西”，颜色和轮廓要明显区分。
4. **透明背景**：模型支持透明背景就直接输出透明 PNG；不支持就用纯色 `#FF00FF` 背景生成，再用脚本抠图。
5. **原始生成图不进主包**：原图放 `art/source/`（可 gitignore 大文件或用 Git LFS），处理后的图集放 `minigame/assets/`。
6. 主包 ≤ 4 MB：图集用 PNG 量化压缩（如 pngquant），背景图用 JPG 或分包加载。

## 2. 尺寸换算
- 逻辑视野 128 × 128 单位，可视区固定 3:4。按设计宽 768 px：
  - **x 方向 1 单位 = 6 px**，**y 方向 1 单位 = 8 px**（原版 x/y 非等比，见 GAME_RULES 第 1 节）。
- 素材按“设计宽 768 px”的屏幕像素出图，生成时可出 2 倍再缩小，保证清晰。

| 物件 | 逻辑尺寸（宽×高，单位） | 设计尺寸（px） |
|---|---|---|
| 玩家碰撞盒 | 12 × 12 | 72 × 96（素材可到 约 96 × 112，脚底对齐） |
| 踏板 | 24 × 6 | 144 × 48 |
| 星星 | 8 × 8 | 48 × 64 |
| 敌人 | 12 × 10 | 72 × 80（素材可略大） |
| 加速环 / 得分环 | 24 宽 | 144 × 约 56 |
| 无敌光球 | 10 × 10 | 60 × 80 |

> 注意 y 方向比 x 方向“高” 1.33 倍：生成时按设计尺寸的像素比例出图，**不要**生成正方形再拉伸。

## 3. 风格指南
- **风格基准图**：`art/style/icon_1024.png`（已用作微信小程序头像，需求方已定）。主角云团子的造型、配色、描边粗细和颜色（深藏青）、高光和腮红、天空渐变背景，全部以这张图为准。每次生成素材都把它作为参考图传给图像模型；生成后和它并排对比，不像的重做。
- 题材：天空里的“云团子”，四只圆滚滚的小云团从云底一路跳回天空岛。
- 画风：明亮、软萌、扁平 + 轻微体积感的 2D 卡通，粗一点的深色描边（约 3 px），统一左上光源，色彩饱和但不刺眼。
- 背景偏浅、偏低对比；前景可交互物件高对比，保证可读性。
- **统一风格前缀**（每条提示词开头都加）：
  `Cute 2D casual mobile game asset, soft rounded shapes, flat colors with subtle shading, thick dark outline, top-left lighting, bright pastel sky palette, clean silhouette, no text, no watermark, centered, transparent background`
- 禁止：文字、水印、Logo、任何现有 IP 角色（羊、狼等的卡通形象），真实照片质感。

## 4. 素材清单

### 4.1 主角：云团子（默认角色，MVP 只做 1 个）
白色软云团，大眼睛，小手小脚，脸颊淡粉，造型必须和 `art/style/icon_1024.png` 里的角色一致。每个状态单独出图，所有帧画布大小一致、脚底基线对齐。

| 文件名 | 状态 | 帧数 | 说明 |
|---|---|---|---|
| `player_rise_0..1` | 上升 | 2 | 蜷成一团的球形（原版上升时蜷身撞敌） |
| `player_fall_0..1` | 下落 | 2 | 张开手脚，表情专注 |
| `player_land` | 落地瞬间 | 1 | 被压扁的一帧 |
| `player_dbl_0..2` | 二段跳 | 3 | 空中翻转，带小星星 |
| `player_hurt` | 受伤 | 1 | 头晕眼冒圈圈 |
| `player_dead` | 死亡 | 1 | X 眼，飞起 |
| `player_inv` | 无敌外光 | 1 | 半透明彩虹光晕，叠加在角色上 |

另外三只角色（粉粉团、懒懒团、蛋蛋团）的外形、帧名和头像/光弹素材见 `docs/CHARACTERS.md` §5（M2.4）。动作帧与上表同规格，前缀 `p1_`/`p2_`/`p3_`，放 `atlas_chars`。

`atlas_chars` 含 33 个 96×112 动作帧，脚底锚点均为 `(48,112)`。同图集还有 96×96 的 `ui_char_0..3` / `ui_char_locked`，以及两张 24×24、中心锚点的 `fx_curse_0..1`。光弹为白芯、粉紫光晕和小十字闪光，两帧光晕大小与闪光角度不同。逐帧原图放 `art/source/` 后，运行 `tools/process_assets --characters` 打包并生成 `art/characters/contact_sheet.png`。

### 4.2 踏板（类型 0–3）
| 文件名 | 类型 | 说明 |
|---|---|---|
| `plat_normal` | 0 | 蓬松白云块，顶面平，能明显看出“可以站” |
| `plat_move` | 0（param>0） | 同上但带浅蓝色，表示会动 |
| `plat_vanish` + `plat_vanish_0..2` | 1 | 灰白、有裂纹的薄云；3 帧消散动画 |
| `plat_spike` | 2 | 顶面正常云块，**底部一排明显的尖刺**（深紫/深灰） |
| `plat_spring_0..2` | 3 | **整块弹跳板**，与 `plat_normal` 同宽同高（碰撞仍 46×18 原版像素），一眼看出“会弹”：原创造型（如果冻云鼓、弹力云垫），不要画成原版的红色蹦床。3 帧：0 平常、1 压下（整体压扁约 25%）、2 弹起（向上鼓起）。旧的 `plat_spring` / `plat_spring_pressed`（云上小弹簧）作废 |
| `plat_goal` | 0（param=−5） | 顶部终点行的金边云 |

### 4.3 环与道具
| 文件名 | 说明 |
|---|---|
| `ring_boost` | 加速环：橙红色扁椭圆，带原宽向上箭头；可见 210×64，画布 214×68、中心锚点，绘制宽与判定对齐 [本作] |
| `ring_score` + `ring_score_break_0..2` | 得分环：金色扁椭圆；可见 222×64，画布 226×68、中心锚点；3 帧碎裂（裂纹→两段→6 块）。原判定不动，`tools/process_assets --rings` 原位保留其他帧 |
| `medal_0..2` | 星星：小星形金币，3 帧旋转 |
| `orb_inv` | 无敌光球：彩虹光球 |
| `flag_goal` | 终点旗（纯装饰） |

`atlas_main.png` 为带透明表的 P 模式 PNG，512×1220，**102,088 字节**（≤128 KiB）。
`tools/process_assets --rings` 使用 `tests/fixtures/atlas_main_m28_palette.png` 中的 main 调色板和透明表，
逐字节保留 45 个旧帧的索引，五个环帧按预乘 alpha 的 RGBA 最近色映射，无抖动。
50 个帧名、顺序、rect 和 anchor 均由 `tests/fixtures/atlas_main_m28.json` 固定。

### 4.4 敌人（类型 10–16，7 种）
每种 2 帧待机 + 1 帧被撞飞（`enemy10_0`、`enemy10_1`、`enemy10_hit` …）。天空题材原创小怪，轮廓和颜色各不相同，且都要和踏板、主角明显区分：
10 雷雨小乌云、11 冰雹球、12 风车虫、13 闪电水母、14 气球蝙蝠、15 迷雾幽灵、16 尖嘴乌鸦。

### 4.5 特效
`fx_coin`（散落星星，可复用 medal_0）、`fx_star_0..2`（二段跳星星）、`fx_spark`（撞飞敌人）、`fx_dust`（落地云雾）、`fx_score_bg`（得分飘字底，可选）。

### 4.6 背景（每个世界 1 套，共 8 套）
- 竖向可无缝拼接的天空背景，设计尺寸 768 × 1024，上下边缘可衔接；2–3 层视差（远景天空 / 中景云山 / 近景薄云）。
- 已有 4 套：清晨 morning（世界 1 花海）、星夜 night（世界 2 夜林）、白天 day（世界 3 荷塘）、黄昏 dusk（世界 4 海滩）。
- 新做 4 套（命名 `bg_<名>_sky.jpg` + 视差层进 atlas_parallax 或单独图集），都还是“天空里”，只是远景换题材：
  - `cloudtop` 世界 5 云端：高空银白云顶，淡淡极光，空气稀薄的冷色
  - `skysea` 世界 6 天空海：一片在天上翻涌的深蓝云海，远处有鲸鱼形状的云
  - `desert` 世界 7 沙漠：暖橙沙色天空，下方远景是沙丘和热浪，云带金边
  - `storm` 世界 8 雷峰：暗紫雷云、远处闪电和尖顶云峰，最终关的压迫感，但前景物件仍要看得清
- 越往上越接近天空岛，最高处可出现天空岛轮廓。

### 4.9 Boss（M2.1 第二步）
每个 Boss 的动作和帧数按 `docs/BOSS_ANIM.md`（从原版 .dat 解析，数据 `data/boss_anim.json`）出，**具体要画哪些帧、画布多大见 BOSS_ANIM §2、§5**；外形按 `docs/BOSSES.md`，绝不参考原版图。受击闪烁由代码做，不画变色帧。
| 文件名前缀 | 内容 |
|---|---|
| `boss_<id>_*` | 本体各动作帧（待机 / 移动 / 攻击 / 受击 / 被击败），约 2–3 倍玩家大小 |
| `boss_<id>_shot_*` | 投射物（有的 Boss） |
| `boss_<id>_minion_*` | 召唤小怪外形（蒲公英、阿闷、沙漏骆驼、轰隆 4 个），2 帧待机 + 1 帧被撞飞，判定框沿用对应敌人类型 |
| `ui_boss_hp` | Boss 血条：原版有（底部居中，受击闪烁），本作放顶部；底框 + 填充条 + 小图标 |
id：dandelion、lantern_owl、lotus_bell、conch、gloom_cloud、bubble_whale、hourglass_camel、storm_king。
选关页 Boss 按钮用对应 Boss 头像小图 `ui_boss_icon_<id>`。

### 4.7 UI
| 文件名 | 说明 |
|---|---|
| `ui_logo` | 《跳跳云团》标题字标（**这是唯一允许有文字的素材**，文字由代码或单独出字标图，确认无错字） |
| `ui_title_bg` | 标题页背景 |
| `ui_btn_*` | 按钮底图（主按钮/次按钮，可九宫格） |
| `ui_panel` | 结算/暂停面板（九宫格） |
| `ui_icon_medal` `ui_icon_life` `ui_icon_time` `ui_icon_pause` | HUD 图标 |
| `ui_joy_base` `ui_joy_knob` `ui_joy_dir` | 摇杆底盘、摇杆头、左/中/右二段跳方向提示 |
| `ui_lock` `ui_star` | 选关页锁和标记（如需要） |
| `ui_crown_on` `ui_crown_off` | 结算和选关共用的王冠位。亮态金黄，暗态灰蓝。透明背景，64 × 48 px，中心锚点，收入 `atlas_ui`。风格参照 `art/style/icon_1024.png` |
| `txt_next_level` `txt_try_again` | 结算按钮「下一关」与失败提示「再来一次？」。同 `txt_retry`，以 34 px 站酷快乐体预渲染，收入 `atlas_ui` |
| `txt_char_name_0..3` `txt_char_unlock_1..3` `txt_new_friend_1..3` | 角色名、解锁关卡提示和结算新伙伴提示，使用站酷快乐体预渲染，收入 `atlas_ui` |
| `ui_icon_music_on` `ui_icon_music_off` | 音乐开关：音符/喇叭图标；关闭态在同一图标上加斜杠禁止标志。与其他 HUD 图标同尺寸同风格 |
| `ui_progress_track` `ui_progress_fill` `ui_progress_marker` | 右侧高度进度条：竖向细槽（约半屏高）、填充、小云团子头像标记 |
| `ui_inv_track` `ui_inv_fill` | 顶部无敌计时条：横向槽和填充（彩虹/星光感，与光球呼应） |

M2.10 的 15 张无尽卡牌图标使用 `perk_<id>`，原图按 `art/prompts.json` 的 `m210Perks` 生成并放在 `art/source/`。运行 `tools/process_assets --perks` 生成 `atlas_perks` 和 `art/perks/contact_sheet.png`。单帧为 96 × 96，中心锚点，图集采用带透明度的索引 PNG。

### 4.8 发布用图
- 小游戏图标：直接用 `art/style/icon_1024.png` 缩放（已有 144 版 `icon_144.png`），不要重新生成
- 分享图 `art/share_500x400.jpg` / `minigame/assets/share.jpg`：500×400（5:4），≤128KB；小白团跳跃、云层、新版「跳跳云团」logo，关键内容留在中央安全区，除 logo 不加文字。
- 朋友圈 `art/share_timeline_400x400.jpg` / `minigame/assets/share_timeline.jpg`：400×400（1:1），≤96KB；使用同一插画中央裁切和新版 logo，供 imageUrl / imagePreviewUrl。
- M2.8f 起字标由 `tools/fonts/render_logo.py` 用站酷快乐体（OFL，字体放在 `tools/fonts/`，不进包）重新排字，旧的 `art/ui_logo.svg` 与换色脚本已删除；小云点缀沿用 `art/m2.8/logo_cloud.png`。分享图的 logo 由同一脚本合成。分享插画由内置 image_gen 生成，精确叠入原字标，提示词见 `art/prompts.json`，构图源见 `art/m2.8/share_background.png`。

### 4.10 外传 1「天气」（M3.1）

外传背景、薄云、雷雨云和投射物由内置 ImageGen 参考 `art/style/icon_1024.png` 生成。雷雨云与两种弹另参考项目内阿闷及主线 Boss 弹，提示词见 `art/prompts.json` 的 `m31Weather`。打包用 `tools/process_side1_art.py` 的 `thin`、`boss`、`skies` 命令。雨、烈日、风雷各有一张背景，Boss 共用风雷背景。雨丝、阳光、热浪、风线、闪电与云变色由 Canvas 绘制。

以下运行时文件全部位于 `minigame/subpkg_side1/`。

| 文件 | 规格 | 大小（字节） |
|---|---|---:|
| `bg_weather_sky.jpg` | 768 × 1024 蓝灰雨云天空 | 48,969 |
| `bg_weather_sun.jpg` | 768 × 1024 暖金烈日天空 | 29,853 |
| `bg_weather_storm.jpg` | 768 × 1024 紫灰风雷天空，风雷和 Boss 关共用 | 44,416 |
| `atlas_boss_thunder_cloud.png` | 828 × 420，雷雨云三个动作、雨滴弹、小旋风及复用的主线血条 | 234,775 |
| `atlas_boss_thunder_cloud.json` | 八帧矩形与锚点 | 1,629 |
| `bgm_weather.mp3` | Muse 原创合成 76.2 秒循环，立体声 44.1 kHz、128 kbps（2026-11-21 替换） | 1,220,066 |
| `plat_thin.png` | 144 × 56，薄云及透明云絮 | 8,161 |

试玩版薄云由内置 ImageGen 参考 `art/style/icon_1024.png` 生成。提示词见 `m31Weather.playtestThinCloud`。红边由 Canvas 在进入消融倒计时时绘制。

## 5. 生成与后处理流程（Codex 执行）
1. 在 `art/prompts.json` 里为每个素材写一条提示词（风格前缀 + 具体描述 + 尺寸），提示词入库，方便重生成。
2. 批量生成到 `art/source/<文件名>.png`。同一角色/同一类物件尽量在一次对话或用同一参考图生成，保证一致性。
3. 写脚本 `tools/process_assets`（Node 或 Python）：抠图（如用 `#FF00FF` 背景）→ 裁边 → 缩放到第 2 节设计尺寸 → 对齐脚底/中心锚点 → 打成图集 `minigame/assets/atlas_*.png` + `atlas_*.json`（帧名、矩形、锚点）。
4. 生成一张 `art/contact_sheet.png` 把所有素材按实际游戏尺寸摆在一起，供需求方一次性审核。
5. 需求方审核通过前，游戏里继续用几何占位；渲染层通过帧名取图，换图不改逻辑代码。

## 6. 验收
- 清单里每个文件都有，命名一致，图集 JSON 能被渲染层正确读取。
- 在真机 3:4 可视区里：踏板、刺、弹簧、敌人、星星一眼可分；角色各状态脚底不跳动。
- 没有文字（Logo 除外）、水印、现有 IP 形象。
- 主包体积 ≤ 4 MB。

### M3.1 第二次试玩 · 阵风（ImageGen，subpkg_side1）

- `wind_near.png` · 560 × 130 px · 73,639 B
- `wind_far.png` · 480 × 114 px · 59,087 B
- `wind_tuft.png` · 52 × 32 px · 3,123 B
- `wind_leaf_mint.png` · 46 × 37 px · 2,823 B
- `wind_leaf_gold.png` · 40 × 28 px · 2,462 B

### M3.1 第二次试玩 · 追身落雷

`subpkg_side1/atlas_boss_thunder_cloud.png` 收录 `side_bolt_0`、`side_bolt_1`、`side_bolt_2`，分别逐像素复制自 `subpkg_boss/atlas_boss_shared.png` 的 `boss_shot_lightning_0..2`。每帧 138 × 138 px，锚点 (69, 69)。合图 828 × 562 px、283,024 B（增加 48,249 B）；图集 JSON 2,176 B。

逐帧 RGBA 已与源图比对。单帧裁出后以优化 PNG 编码的参考大小为 `side_bolt_0` 13,822 B、`side_bolt_1` 17,555 B、`side_bolt_2` 15,417 B。发布包只存合图；PNG 与 JSON 共增加 48,796 B。

### 4.11 外传 2「重力翻转」（M3.2）

天空云海、翻转云、翻云兽和云弹由内置 ImageGen 参照 `art/style/icon_1024.png` 生成。提示词和原图文件名记录于 `art/prompts.json` 的 `m32Flip`，打包脚本为 `tools/process_side2_art.py`。翻转云箭头朝当前重力方向，倒坠时云、角色和背景用 Canvas 镜像，背景叠加浅靛色。

| `minigame/subpkg_side2/` 文件 | 规格 | 大小 |
|---|---|---:|
| `bg_flip_sky.jpg` | 768 × 1024，天空云海 | 29,645 B |
| `atlas_boss_flip_beast.png` | 720 × 410，翻云兽三个动作、云弹、翻转云和复用的血条 | 250,090 B |
| `atlas_boss_flip_beast.json` | 八个矩形和锚点 | 786 B |
| `bgm_flip.mp3` | Muse 原创合成 72.8 秒循环，立体声 44.1 kHz、128 kbps（2026-11-21 替换） | 1,164,896 B |

`plat_flip` 以 144 × 48 的帧收录于图集。云弹帧为 128 × 108，三个 Boss 姿态分别为 236 × 224。血条像素和锚点复制自 `atlas_boss_shared`，运行时由外传 2 分包读取。

### 4.12 外传特效贴图（M3.2b，脚本生成）

特效贴图由 `node tools/gen_fx_textures.ts` 离线生成（纯代码渲染，无随机数、不用 ImageGen），色板取自 `art/style/icon_1024.png` 的深藏青与浅靛色，形状柔和圆润。重跑脚本得到逐字节相同的 PNG（`tests/fxSideAssets.test.ts` 校验）。贴图随各自分包的 `fx.js` 加载（由 `tools/build-side-fx.mjs` 从 `minigame/src/fx/` 打包），加载失败时不画特效。M3.3b 起 `fx.js` 并入各分包的 `side1.js` / `side2.js`（模块的 `create(images)`），贴图与加载失败时的处理不变。

| `minigame/subpkg_side2/` 文件 | 尺寸 | 大小 |
|---|---|---:|
| `fx_flip_ring.png`（翻转波纹） | 160 × 160 | 12,687 B |
| `fx_flip_mote.png`（光点） | 32 × 32 | 597 B |
| `fx_flip_streak.png`（气流线） | 12 × 96 | 1,184 B |
| `fx_flip_edge.png`（上下边缘光带） | 8 × 128 | 421 B |
| `fx_flip_chevron.png`（翻转云箭头） | 96 × 48 | 1,332 B |
| `fx_flip_glow.png`（翻转云亮光） | 192 × 96 | 5,508 B |
| 贴图小计 | | 21,729 B |

| `minigame/subpkg_side1/` 文件 | 尺寸 | 大小 |
|---|---|---:|
| `fx1_rain_far.png`（远层雨丝） | 8 × 64 | 604 B |
| `fx1_rain_near.png`（近层雨丝） | 12 × 96 | 1,185 B |
| `fx1_splash.png`（水花） | 64 × 32 | 1,063 B |
| `fx1_glow_warm.png`（暖色微光） | 128 × 128 | 5,432 B |
| `fx1_glow_cool.png`（电光余光） | 128 × 128 | 5,430 B |
| `fx1_spark.png`（四角火花） | 32 × 32 | 250 B |
| 贴图小计 | | 13,964 B |

`fx.js`（`npm run build` 生成）：`subpkg_side1/fx.js` 16,224 B，`subpkg_side2/fx.js` 14,629 B。每个分包增量（贴图加 `fx.js`）：外传 1 共 30,188 B，外传 2 共 36,358 B，均 ≤ 150 KB。

M3.3b：两个 `fx.js` 删除，代码并入玩法模块 `subpkg_side1/side1.js`（88,114 B，含天气机制、雷雨云、天气绘制与特效）和 `subpkg_side2/side2.js`（72,105 B，含翻云兽、翻转提示与特效），均由 `npm run build` 按章节表生成。


### 4.13 M3.3 外传 3「传送门」分包素材（`subpkg_side3`）

全部放进 `minigame/subpkg_side3/`，不进主包；Boss「门环兽」4 姿态（`art/source/side3_ring_beast.png`）与星光云海背景（`art/source/side3_portal_sky.png`）由 Nano Banana 生成（提示词见 `art/prompts.json` `m33Portal`），由 `tools/process_side3_art.ts` 去底、缩放并打包；环弹 `boss_shot_ring_0` 由脚本离线绘制，血条复用主线 Boss 血条帧复制进本分包，不加载 `subpkg_boss` / `side1` / `side2`。传送门漩涡、出口标记、虚线、跨屏箭头、残影与闪光由 `subpkg_side3/side3.js` Canvas 绘制（M3.3b 起改用下方 4.14 的贴图，贴图加载失败时仍用 Canvas 画法）。

| 文件 | 尺寸 | 大小 | 说明 |
|---|---|---|---|
| `atlas_boss_ring_beast.png` | 960×410 | 266,646 B | 门环兽 4 姿态（idle / attack / hurt / defeat，各 236×224）、环弹 `boss_shot_ring_0`（72×72）、Boss 血条 3 帧 |
| `atlas_boss_ring_beast.json` | — | 793 B | 图集帧表（8 帧） |
| `bg_portal_sky.jpg` | 768×1024 | 95,963 B | 偏紫青星光云海背景（JPEG quality 86） |
| `bgm_portal.mp3` | — | 1,281,088 B | Muse 原创合成 80.0 秒循环，立体声 44.1 kHz、128 kbps（2026-11-22 替换临时复用的 bgm_dusk） |
| `levels.json` | — | 7,791 B | 外传 3 共 4 关数据（301–304） |
| `side3.js` | — | 79,097 B（M3.3b 后 91,013 B） | 外传 3 玩法、Boss 与表现模块（CommonJS，`npm run build` 生成） |
| `game.js` | — | 96 B | 分包入口 |

### 4.14 M3.3b 外传 3 特效贴图（脚本生成，`subpkg_side3`）

由 `node tools/gen_side3_fx.ts` 离线生成（纯代码着色，无随机数、不用 ImageGen）。色调取 `art/style/icon_1024.png` 与 `bg_portal_sky.jpg`：柔和圆润的粉彩光、白色核心、深藏青阴影；三种门色同 `PORTAL.colors`（0 青 `#3de0d4`、1 粉 `#ff77c8`、2 黄 `#ffd447`）。四边 alpha ≈ 0（`tests/side3Fx.test.ts` 校验无可见边缘，并与脚本逐像素比对）。随 `side3.js` 的 `create(images)` 加载，失败时退回 Canvas 画法。

| 文件 | 尺寸 | 大小 | 用途 |
|---|---|---:|---|
| `fx3_swirl_0/1/2.png` | 128 × 128 | 20,181 / 20,007 / 20,268 B | 入口漩涡（两层反向旋转）、门影虚影、移动入口残影 |
| `fx3_halo_0/1/2.png` | 96 × 96 | 3,398 / 3,392 / 3,414 B | 漩涡光晕、出口光晕、移动轨道、跨屏箭头底光、环弹光晕 |
| `fx3_ring_0/1/2.png` | 96 × 96 | 4,386 / 4,408 / 4,436 B | 出口徽章、入口收缩环、出口爆开环、门影出口环、冲击预警环、换阶段环 |
| `fx3_arrow_0/1/2.png` | 48 × 48 | 1,682 / 1,671 / 1,672 B | 跨屏箭头 |
| `fx3_mote.png` | 24 × 24 | 493 B | 吸入光点、连线光点、漩涡核心、环弹尾随点 |
| `fx3_spark.png` | 32 × 32 | 224 B | 出口上升星星、爆开星星、冲击缺口标记、换阶段星星 |
| `fx3_streak.png` | 16 × 64 | 1,116 B | 传送后的短拖尾 |
| `fx3_shadow.png` | 128 × 48 | 2,229 B | 门环兽门影预告 |
| 合计 | | 92,977 B | 分包增量（贴图 + side3.js 增长 11,916 B）104,893 B ≤ 150 KB |

### 4.15 M3.4 / M3.4b / M3.4c / M3.4d / M3.4e 外传 4「云之歌」分包资源（`subpkg_side4`）

本原型不出新图（背景复用主包 `morning`，彩色云用主包 `plat_normal` 实时着色并由 `side4` 钩子叠加每拍 `±3%` 呼吸缩放与踩准 `150 ms` 白光高亮，回放面板复用主包 `ui_panel`/`ui_btn_primary`/`ui_btn_secondary`，图标、圆角音符条带与唱名气泡由 Canvas 绘制）。音频采样由 `python3 tools/audio/gen_cloud_song_samples.py`（纯 Python 标准库 + ffmpeg）离线确定性合成，选用**八音盒（Music Box）**音色，单声道 22.05 kHz CBR 48 kbps MP3，覆盖 C4–C6 全部 25 个半音，单文件 ≤ 6 KB，采样合计 ≤ 200 KB（M3.4e 实时伴奏、落地「嗒」白噪声均复用既有采样或运行时代码合成，零新增音频文件）。

| 文件 | 规格 | 大小 | 说明 |
|---|---|---:|---|
| `samples/n60.mp3` – `samples/n64.mp3` | C4–E4（5 音），22.05 kHz 单声道 48 kbps | 各 5,015 B | 低音区 5 个半音 |
| `samples/n65.mp3` – `samples/n69.mp3` | F4–A4（5 音），22.05 kHz 单声道 48 kbps | 各 4,859 B | 中低音区 5 个半音 |
| `samples/n70.mp3` – `samples/n74.mp3` | Bb4–D5（5 音），22.05 kHz 单声道 48 kbps | 各 4,702 B | 中音区 5 个半音 |
| `samples/n75.mp3` – `samples/n80.mp3` | Eb5–Ab5（6 音），22.05 kHz 单声道 48 kbps | 各 4,545 B | 中高音区 6 个半音 |
| `samples/n81.mp3` – `samples/n84.mp3` | A5–C6（4 音），22.05 kHz 单声道 48 kbps | 各 4,388 B | 高音区 4 个半音 |
| 采样小计（25 音） | C4–C6 全半音 | 117,702 B | 单音最大 5,015 B ≤ 6 KB；总计 ≤ 200 KB |
| `side4.js` | CommonJS（含 `src/music/` + `src/side4/`） | 87,391 B | 统一节拍网格音乐引擎 + 401 槽位序列 / 402 茉莉花伴奏等玩家 + 实录回放（`npm run build` 生成） |
| `levels.json` | JSON | 55,598 B | 401（1-1 复制 + 52 层视觉 `layerColors`）与 402（《茉莉花》地形），M3.4e 几何未动 |
| `song_moli.json` | JSON | 18,580 B | 《茉莉花》1=F 69 音与 14 小节和声曲谱（运行时按 `side4.song` 动态加载） |
| `game.js` | JS | 51 B | 分包入口 |
| `subpkg_side4` 合计 | — | 279,322 B | 全部进分包，新增图片与音频解码占用 0 B |
