# 《跳跳云团》微信小游戏开发要求（给 Codex）

## 0. 一句话
把 `prototype/index.html` 里已确认手感的玩法，按 `docs/GAME_RULES.md` 的规则，做成可在微信开发者工具里运行的微信小游戏工程。

## 1. 最重要的约束
1. **数值和玩法 1:1 照搬原版**。`docs/GAME_RULES.md` 是唯一准绳，标 [源码] 的条目一个数字都不能改，也不能“优化手感”。
2. 规则里没写、或标 [待定] 的地方：**不要自己发挥**。先到 `reference/src` 找原版实现，找到就按原版做并注明依据（文件 + 行号）；找不到或看不懂在代码里写 `// TODO(ask): …`，并汇总到 PR 描述里让需求方决定。
3. 标 [原型] 的条目先按原型的值实现，并加 `// TODO(verify)`。
4. 原型和 GAME_RULES.md 冲突时，以 GAME_RULES.md 为准（已知冲突见第 6 节）。
5. 不得使用《喜羊羊与灰太狼》的任何美术、角色名、音效（IP 属原动力）。用原创题材“云团子”；M1–M2 用几何占位，M3 按 `docs/ASSETS.md` 用图像模型生成全部素材。
6. 不做任何付费/短信相关代码。

## 2. 技术选型
- 平台：微信小游戏（原生 Canvas 2D，`wx.createCanvas()`），**不用游戏引擎**（逻辑简单，引擎反而影响定步长一致性）。
- 语言：TypeScript，用 esbuild 打包成单个 `game.js`，ES Module 组织。
- 逻辑与渲染彻底分离：
  - `src/core/` 纯逻辑，无任何 `wx` / DOM 依赖，可在 Node 里跑。
  - `src/render/` 只读逻辑状态画图。
  - `src/input/` 把触屏/键盘转成每帧的输入快照 `{ heldL, heldR, pressL, pressR, pressJump: 'L'|'M'|'R'|null }`。
  - `src/platform/` 封装 wx API（触摸、生命周期、存储、音频）。
- 主循环：`requestAnimationFrame` 累加真实时间，按 **60 ms 定步长**推进逻辑（单帧最多补 5 步防卡死），渲染用插值。
- 关卡数据：`data/levels24.json`（24 关，结构见 `docs/LEVELS.md`），原样使用。
- 主包 ≤ 4 MB；以后的关卡和美术走分包。
- AppID：`wxab026ea34cb20a55`（个人主体小游戏），写进 `minigame/project.config.json` 的 `appid`，`compileType` 为 `game`，不使用云开发。需求方用微信开发者工具「导入项目」选 `minigame/` 目录。

## 3. 建议目录
```
minigame/
  game.js            入口
  game.json          竖屏、不显示状态栏
  project.config.json
  src/
    core/            world.ts player.ts objects.ts collide.ts score.ts constants.ts
    render/          renderer.ts camera.ts hud.ts effects.ts
    input/           joystick.ts keyboard.ts (仅开发者工具)
    platform/        wx.ts storage.ts audio.ts
    scenes/          title.ts levelSelect.ts play.ts result.ts pause.ts
  assets/            图集与背景（M3 已入库）
  audio/             音效与 bgm_morning（其余 BGM 在分包）
tests/               Node 单元测试
```
所有数值集中在 `src/core/constants.ts`，每个常量注释对应 GAME_RULES.md 的章节号。

## 4. 里程碑与验收

### M1 核心移植（先做这个，做完停下来给需求方试）
- 把 GAME_RULES.md 第 1–7、9、10 节全部实现，4 关可玩。
- 触屏浮动摇杆按第 10 节实现，阈值做成常量。
- **黄金数值测试**（`tests/physics.test.ts`，Node 跑，不依赖渲染），必须全部通过：
  - 普通跳从起跳到最高点升高 54；弹簧 104；加速环 190。
  - 二段跳在 vy > −5 时触发，总升高 20；无敌第三跳 33；vy ≤ −5 时按键无效；按住不放不会重复触发。
  - 受伤弹起 15；受伤中不能二段跳。
  - 横移：按下第 1 帧 vx = 2，第 2 帧起 4；松手后在偶数全局帧每次衰减 1。
  - 0 勋章受伤直接死亡；死亡弹起 vy = −13。
  - 得分环同一个只给一次分；加速环第一次给分、第二次只加速。
  - 下落时侧面碰敌人不受伤；脚落在敌人顶部 8 单位内受伤；上升碰敌人撞飞。
  - 过关：脚 y < 顶部 −5 行的 y 才过关，头碰到不算。
- 同时完成 PROTOTYPE_DIFFS.md 的 A 类（全部按原版改）和 B 类（对照 reference/src 核实后按原版实现）。
- 验收：微信开发者工具真机预览能玩通第 1 关；和 `prototype/index.html` 同样操作下手感一致（需求方试玩确认）。

#### M1 试玩版补充（2026-11-16，需求方定）
M3 素材和音频已提前入库，M1 直接用正式素材，不再用几何占位：
- 美术：`minigame/assets/` 的图集（atlas_main / atlas_enemies / atlas_parallax / atlas_ui，格式见各 JSON 的 rect + anchor）和背景图。第 0/2/4/6 关依次用 morning / day / dusk / night 背景，视差云层同名对应。碰撞盒仍按 GAME_RULES.md，不随图片大小改变。
- 音频：`minigame/audio/` 按 `docs/AUDIO.md` 的触发时机接入全部音效；4 关都先用 `bgm_morning.mp3` 循环（`InnerAudioContext`，loop），标题页用同一首。其余 5 首 BGM 移到分包目录（如 `minigame/subpkg_bgm/`，在 game.json 声明 subpackages），M1 不加载。音效用预创建的 InnerAudioContext 池，避免连续触发时卡顿或吞音。
- 为了能试 4 关，M1 额外做最简流程：标题页（ui_title_bg + ui_logo + 开始按钮）→ 选关页（4 个按钮，全部解锁）→ 游戏 → 过关/死亡后提示并可「重来」「回选关」；HUD 显示勋章数、命数、剩余时间。暂停、存档、正式结算公式仍留到 M2。
- 主包 ≤ 4 MB，PR 里写明实测主包体积。
- 开发者工具里保留键盘操作（仅开发版）方便调试。

#### M1.1 试玩反馈修正（2026-11-16，需求方定）
需求方真机试玩 M1 后的修正，规则以 GAME_RULES.md 为准（本次已更新），做完仍停在 M1.1：
- 踏板下陷：GAME_RULES §3「踏板下陷」。
- 弹簧：GAME_RULES §5 类型 3，换成 3 帧整块弹跳板（新素材 `plat_spring_0..2`，见 ASSETS.md），删掉旧的 `plat_spring` / `plat_spring_pressed`。
- 过关：GAME_RULES §9 过关阶段（停表、继续物理、落地站住、第 33 帧进结算）。
- HUD：GAME_RULES §9b，实时积分放在时间左侧、右侧高度进度条、顶部无敌计时条、奖命「奖励生命」闪烁提示。
- 结算页：显示过程分、勋章 ×100、时间奖励和总分，按 GAME_RULES §8「结算动画」滚分，并显示本关是否完成收集（≥ 50 勋章）；仍保留「重来」「回选关」。M1.1 选关依旧 4 关全开，解锁和最终关门槛留到 M2 存档时做。
- 音乐开关：标题页右上角一个图标按钮（`ui_icon_music_on` / `ui_icon_music_off`），点一下关闭、再点打开。**只控制 BGM，音效不受影响**。开关状态用 `wx.setStorageSync` 记住，游戏内也生效。
- 新素材按 ASSETS.md 4.2 / 4.7 生成，风格跟 `art/style/icon_1024.png` 统一，先更新 `art/contact_sheet.png`。
- 黄金数值测试全过，并补测试：过关阶段停表且落地站住、第 33 帧进结算、结算公式、奖命只一次。PR 写主包实测体积（≤ 4 MB）。

### M2 完整单局
- 第 8 节计分全部实现（含 50 勋章每关奖 1 命、结算公式、按逻辑帧计时）。
- 标题、选关、暂停（切后台自动暂停）、结算界面；本地存档每关最高分（`wx.setStorageSync`）。
- 处理好 `wx.onShow/onHide`、横竖屏锁定、刘海屏安全区。
- C3 已由需求方完成：24 关数据见 `data/levels24.json` 与 `docs/LEVELS.md`。
- C4：状态 13 自动上升、类型 6 事件物件按原版实现。
- C6：菜单、暂停、存档、解锁流程按原版。
- C5：调试秘技只放开发版开关。

### M2b 角色与 Boss
- C1：各角色特技按原版机制和数值实现（如高跳 −11、吸勋章），角色名字和外形原创。
- C2：8 个 Boss 关按原版行为实现（参考 s/r/p/o/m/w/v/u 等类），含 Boss 撞开 E = 8 锁加速。
- 每个角色、每个 Boss 都在 GAME_RULES.md 补一节，标 [源码] 并写依据；这一步改规则文件前先在 PR 里给需求方看。

### M3 原创素材（用图像模型生成）
- 所有素材由 Codex 的图像生成模型产出，清单、尺寸、风格、命名、后处理流程全部按 `docs/ASSETS.md`。
- 先出 `art/contact_sheet.png` 给需求方审核，通过后再接入图集；审核前游戏里继续用几何占位。
- 渲染层按帧名取图，换图不改逻辑；碰撞盒不随美术改变，仍按 GAME_RULES.md。
- 音效：按 `docs/AUDIO.md` 的文件名留接口，音频资源由需求方另外提供。

### M4（需求方确认后再做）
- 无尽模式、好友排行（开放数据域）、激励视频复活等，需求另给。

## 5. 不要做的事
- 不要把逻辑改成按真实时间（dt）积分；不要改成 60 帧逻辑再缩放数值。
- 不要加原版没有的辅助：土狼时间、跳跃缓冲、自动吸附、可变跳高等。
- 不要加“星级”等新系统（原型里有，是临时 UI，正式版不要）。
- 不要手改 `data/levels24.json`；关卡只能由 `tools/levels/build_levels.py` 生成（原版关原样提取，Boss 关前段由需求方的设计脚本生成）。

## 6. 原型与原版的差异
全部列在 `docs/PROTOTYPE_DIFFS.md`：A 类必须按原版改；B 类先对照 `reference/src` 核实原版做法再实现，PR 里写明依据；C 类按里程碑 M2、M2b 按原版实现；D 类保持原型做法。

## 7. 参考资料
- `docs/GAME_RULES.md`：规则与数值（准绳）
- `docs/PROTOTYPE_DIFFS.md`：原型与原版的全部差异
- `reference/`（不入库，需求方另给）：原版 game.jar、解包资源、CFR 反编译源码。只用于核对玩法与数值，**禁止**把其中任何图片、音效、文字放进游戏
- `prototype/index.html`：已确认手感的网页原型，浏览器直接打开可玩，右侧/下方有调参面板
- `docs/ASSETS.md`：素材清单与生成流程
- `docs/AUDIT.md`：原型对照源码的修正记录
- `docs/REVERSE_REPORT.md`：原版逆向拆解报告
- `docs/wechat-remake-design-v0.1.md`：早期产品方案（部分已过时）
- `data/stats.csv`：原版 16 关物件统计（难度曲线参考）

## 8. 交付方式
- 每个里程碑一个 PR，PR 描述列出：完成项、测试结果、所有 `TODO(ask)` / `TODO(verify)`。
- 不确定的地方宁可停下来问，也不要猜。

## M1.2 标题页改版与结算快进（2026-11-16 需求方试玩反馈）

参考效果图：`art/mock/title_v1.png`（Hark 用现有素材拼的示意，位置和比例照它，细节可优化）。

### 标题页
- 去掉「左右移动 · 上推二段跳」和开发版键盘两行纯文字（开发版键盘说明改到控制台打印即可）。
- 自上而下：`ui_logo`（约 y 215，轻微上下浮动）→ 主角站在一朵 `plat_normal` 上做原地弹跳循环（用 player_rise/fall 帧，周围 3 枚 `medal` 慢慢旋转、2 颗 `fx_star` 闪烁）→「开始游戏」大按钮（约 y 640，宽约 330）→ 底部玩法卡片。
- 玩法卡片：圆角半透明白底、深藏青描边，分三栏，栏间细分隔线：
  1. 摇杆 + 左右箭头：「左右推 / 移动」
  2. 摇杆旋钮上移 + 上箭头：「往上推 / 二段跳」
  3. 两枚勋章：「集满50枚 / 奖励生命」
  图标用现有 `ui_joy_base / ui_joy_knob / ui_joy_dir_* / medal_*`，不新画。
- 音乐开关放进直径约 84 的白色圆形气泡里（描边同上），避开微信右上角胶囊按钮的区域（用 `wx.getMenuButtonBoundingClientRect` 算位置）。
- 文字字体：标题页、玩法卡片、结算页的固定文字统一用站酷快乐体（与 `ui_logo` 同字体，OFL）。做法二选一：把这些固定文字预渲染成图片进 `atlas_ui`；或用 pyftsubset 只保留用到的字做子集后 `wx.loadFont`（子集须 < 100KB）。HUD 里的动态数字保持现状。

### 全屏背景
- 设计区 768×1024 保持不变，但长屏手机上下多出的区域不能是纯色：标题页、选关、结算用背景图按 cover 方式铺满整个屏幕；游戏内天空背景同样向上下延伸铺满。

### 结算快进
- 结算滚分进行中，点击屏幕任意位置（按钮以外）立即把勋章奖励、时间奖励滚到终值并显示总分；只响一声滚分音。
- 滚分已结束时，点空白处无反应；按钮行为不变。
- 补测试：滚分中触发快进后 shownMedals/shownTimeBonus 等于终值、下一帧不再出 score_roll。

### 暂停（M1.2 追加）
- 游戏内左上角加暂停按钮：`ui_icon_pause` 放进与音乐开关同款的白色圆形气泡，HUD 三项整体右移给它让位；不能和微信胶囊按钮重叠。
- 点暂停：逻辑帧停止（计时、物理、动画都停），音效停，BGM 继续；画面压暗，中间面板「已暂停」，三个按钮：继续 / 重玩本关（命、勋章、分、计时全部重置，从起点开始）/ 回首页。
- 小游戏切到后台（`wx.onHide`）时自动进入暂停，回来停在暂停面板，不自动继续。
- 摇杆在暂停时松开复位，继续后要重新按下才生效。

### 重生修正（M1.2 追加）
- `loseLife` 时把 `extraLifeAwarded` 置回 false（见 GAME_RULES §7 重生、§8 奖命：每条命一次）。补测试：50 枚奖命 → 死亡重生 → 再攒 50 枚，再奖 1 命。

### 存档旗（M1.2 追加）
- 实现类型 6 存档旗（GAME_RULES §5 表格）：4 关的存档踏板旁都有。素材新增 `obj_flag`：旗杆 + 旗面，三组动画（半腰飘 3 帧 / 升旗 4 帧 / 杆顶飘 3 帧），风格跟现有素材一致，用旗面画勋章星形；先出进 `art/contact_sheet.png` 给用户审。
- 踩到存档踏板时播一次 `sfx_medal`（原版无专门音效，TODO(ask) 用户试听后定）。

### 自动上升试验关（M1.2 追加，用户要求先试效果）
- 实现状态 13 自动上升（GAME_RULES §7「自动上升」）。
- 新增 `data/trial_rise_level0.json`：原版第 0 关下半 + 原版 Boss 关顶段（−3 旗、−4 行、勋章路径）。M1 期间用它替换第 1 关的数据；其余 3 关不变。正式 24 关设计时再删。
- 补测试：越过 −4 行进入上升；上升中每帧 y −5、可横移、能吃勋章；落到终点行才结算。

### 分享（M1.3）
- 启动时调用 `wx.showShareMenu({ withShareTicket: false, menus: ['shareAppMessage', 'shareTimeline'] })`，让右上角「…」菜单里的「转发给朋友」「分享到朋友圈」可用。
- `wx.onShareAppMessage` 与 `wx.onShareTimeline` 返回标题「跳跳云团：你能跳多高？」和分享图。分享图用 `art/share_500x400.jpg` 复制到 `minigame/assets/share.jpg`（主包，约 5:4）。
- 结算页暂不加主动分享按钮。
- 注意：体验版分享出去的卡片，只有体验成员能打开。

## M2.1 24 关（2026-11-16，需求方定；M1.3 分享一并做）

依据：`docs/LEVELS.md`（结构、数据、解锁）、`docs/BOSSES.md`、`docs/ASSETS.md` 4.6 / 4.9。

### 第一步：24 关可玩（做完先停，给需求方试玩）
- 接入 `data/levels24.json`，删除 `data/levels.json` 和 `data/trial_rise_level0.json` 及相关代码。关卡总数、地图高度、进度条、镜头上限都按每关数据算，不写死 4 关或 y=92。
- 世界第 2 关：自动上升落到 −5 行后照常过关（不出 Boss）。
- 世界第 3 关（Boss 关）这一步先不做 Boss：越过 −5 行时按普通过关处理，代码里留 `TODO(boss)`；其余（−3 存档、−4 自动上升）照常。
- 选关页改为 8 个世界：每页一个世界（世界名 + 背景缩略），3 个关卡按钮（第 3 个用 Boss 标识），左右切页。显示锁、是否过关、是否收集完成、最高分。
- 解锁与存档按 `docs/LEVELS.md` 第 4 节；第 24 关未满足条件时点它，提示还差哪几关没收集完成。开发版保留「全部解锁」开关。
- 背景：世界 5–8 的 4 套新背景 + 视差层按 ASSETS.md 4.6 生成；世界 1–4 沿用现有 4 套（花海 morning、夜林 night、荷塘 day、海滩 dusk）。BGM（都已在仓库）：标题与选关 `bgm_title`；世界 1–4 攀爬关用与背景同名的 `bgm_morning / bgm_night / bgm_day / bgm_dusk`；世界 5–8 攀爬关依次复用 morning / day / dusk / night；Boss 关前段用本世界曲目，进入 Boss 战换 `bgm_boss`（第二步）。分包 BGM 进关前加载，加载失败就不放 BGM、不阻塞游戏。
- 新背景若让主包超 4 MB，世界 5–8 的背景放分包，进关前加载。
- 分享：按本文件「分享（M1.3）」。
- 测试：levels24.json 共 24 关、每关有且只有一块 −1、每关勋章 ≥ 50；解锁规则（过关开下一关、≥ 50 记完成、第 24 关门槛）；第 2 关自动上升落地过关。

### 第二步：8 个 Boss（第一步试玩通过后再做）
- 按 `docs/BOSSES.md` 实现 8 个 Boss，先解析 `boss*.dat` 写 `docs/BOSS_ANIM.md`，再按 ASSETS.md 4.9 出素材，先出 contact sheet 给需求方审。
- Boss 撞开（E = 8）、受击无敌、击败 +10000、Boss 战中死亡回 −3 重来。
- 每个 Boss 加至少一个测试：机制关键数值（巡航点 / 召唤间隔 / 血量 80、8 次命中击败）。

## M2.2 操控二选一（2026-11-16 需求方定；M2.1 第一步交付后再做）
规则见 GAME_RULES §10「触屏 A：轮盘」「触屏 B：拖动」。

- `input/` 下新增 `drag.ts`，与 `joystick.ts` 并列；`Controller` 按当前方案只启用其中一个，输出同一个 `InputSnapshot`，`core/` 物理代码不改。拖动方案的转向需要角色 x 与 vx，由 play 场景每帧传给 controller。
- 存档 `controlScheme`（`wx.setStorageSync`），默认 `"drag"`；读不到或值不认识时用 `"drag"`。
- **设置入口两处**：
  - 标题页：音乐气泡旁再加一个同样的白色圆气泡「操控」，点开一个小面板，两个大选项「拖动（单手）」「轮盘」，当前项高亮，点空白关闭。同样避开微信胶囊。
  - 暂停面板：在「继续 / 重玩本关 / 回首页」之间加一行「操控：拖动 ⇄ 轮盘」，点一下切换并立即保存。
  - 切换后手指状态清空，要重新按下才生效。
- **标题页玩法卡片**跟着方案变：拖动 =「左右滑 / 移动」「点一下 / 二段跳」；轮盘 = 现在的两张。图标沿用现有素材，不新画。
- 拖动方案下，下方 136 区不画轮盘底座；轮盘方案维持现状。
- **测试**（`tests/`，Node 跑）：
  - 目标在角色左 40：持续转向后角色停下，|角色 x − 目标| ≤ 3，且过程中不来回换向。
  - 点击（<180ms、<8 像素）触发一次二段跳；方向随当时按住的左/右/无为 L/R/M；点击不改目标。
  - 拖动超过 8 像素不触发跳；目标夹在 0/128 后反向拖动立即减小目标。
  - 抬手后目标保留，角色继续移动到位。
  - 切换方案、重生后手指与目标清空。
- 交付照旧：只跑一次 `npm test` 与构建，PR 写主包体积。

