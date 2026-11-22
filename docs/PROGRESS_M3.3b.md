# M3.3b 外传统一重构 + 外传 3 特效 进度

分支 `opus/m3-3b-side-refactor`（从 main 672ed7e 拉出）。PR draft，不合并、不改 main。

## 基线（main 672ed7e）

| 项 | 值 |
| --- | --- |
| npm test | 480 项全过（本机 0 跳过） |
| 主包 | 3,698,707 B |
| subpkg_side1 | 1,825,711 B |
| subpkg_side2 | 1,490,401 B |
| subpkg_side3 | 1,731,474 B |

## A 回放基准（已完成）

- `tests/helpers/replay.ts`：15 个场景，每个固定世界种子 + 固定输入序列（输入只由场景种子生成，与游戏状态无关），跑 1500 帧，逐帧记录角色 x/y/vx/vy、镜头、星星、Boss 血量与坐标、角色状态、命数、分数、结果、Boss 战阶段、重力方向。
  - 主线：第 1 关；第 3 关 Boss（蒲公英）；第 15 关 Boss（gloom_cloud，HorizontalBoss 底类，与外传 Boss 同底）。
  - 无尽：种子 20261122，运行时生成 + 升档卡（自动选第一张）。
  - 外传 1：101 雨；103 风雷（从第一个存档点起跳，覆盖雷）；104 Boss 雷雨云；104 Boss 晚阶段（Boss 血量 20 起，覆盖雷阶段）。
  - 外传 2：201（落在第一朵翻转云上）；204 Boss 翻云兽；204 晚阶段。
  - 外传 3：301（落在第一对门的入口上，覆盖传送与跨屏镜头）；303（落在移动入口上）；304 Boss 门环兽；304 晚阶段（阶段 3：移动入口、门环冲击）。
  - Boss 场景开局把角色放到终点线上方，走正常的入场 → 战斗流程；爬升场景命数设 30，覆盖掉命重建。
- `tools/record-replay.ts`：一次性录制脚本，快照已存在时拒绝覆盖。
- `tests/fixtures/replay_m33b.json.gz`：快照（139,519 B，原始 JSON 1.52 MB）。**之后各块只许对齐，不许重新生成。**
- `tests/replayBaseline.test.ts`：16 项（1 项结构 + 15 个场景逐帧比对，报告第一处不一致的帧号和字段）。
- 灵敏度自检：临时把 `PORTAL.delayTicks` 3→4，外传 3 的 4 个场景立即报错；改回后全过。

检查：npm test 496 项全过；typecheck、build、size 通过；主包 3,698,707 B（未变）。

## B 章节注册表与改名（已完成）

- 新增 `core/sideChapters.ts`：唯一的章节表 `SIDE_CHAPTER_DEFS`，每行写关卡 id、主线门槛、存档解锁键、分包名与根目录、玩法脚本（`script`，没有 = 仍打在主包）、特效脚本、总览标题 / 章节页标题、未解锁文案、提示牌文案、关卡名、章节页标签位置、BGM、背景图（按关卡顺序，兼作天空图和剧情横幅图）、Boss 图集与必需帧、散图、风贴图、特效贴图。通用函数 `sideChapter`、`sideStageIds`、`sideChapterForLevel`、`canEnterSide`、`buySide`、`sideSky`、`bySideChapter`、`restoreSideProgress`、`recordSideClear`、`nextSideLevel`。
- 读表的地方：总览 / 章节页（`scenes/side.ts`）、进度与购买（`buySide` 写 `{ [unlockKey]: true }`）、存档（`storage.ts` 的解锁键、购买保存）、开发版全部解锁（`index.ts` 原本就按章节通用）、音频（`audio.ts` 按 `music` 找分包目录）、美术（`Artwork.loadSide(chapter)` 一个函数加载图集、背景、散图、风贴图、特效）、构建（`tools/build-side-fx.mjs` 按表打包 `script` / `fxScript`）。
- 统一模块形状 `SideModule { version, bossClass(level), attach(world, level) }`，`platform/side.ts` 的 `loadSideModule(chapter)` 一个入口：表里有 `script` 的走 `require("./<root>/<script>")`，失败抛错 → 「加载失败，点此重试」；外传 1、2 暂时是主包内的 `src/side1/index.ts`、`src/side2/index.ts`（形状相同，见 D 块说明）。`index.ts` 的 `startSideLevel` 不再按章节分支：`createWorld(rows, …, mod.bossClass(level))` + `mod.attach(world, level)`。外传 1 的 `attach` 装天气、外传 2 的装 `GravityFlip`，与原 `createWorld(…, weather)` / `createFlipWorld` 等价（回放快照逐帧一致）。
- 改名：`platform/side1.ts` → `platform/side.ts`，`scenes/side1.ts` → `scenes/side.ts`，`core/sideProgress.ts` → `core/sideChapters.ts`。旧路径保留只做 re-export 的薄文件（主入口不引用，不进主包）；旧测试用到的 `buySide1/2/3`、`canEnterSide1/2/3`、`SIDE1_IDS` 等放进 `core/sideLegacy.ts`，只由薄文件 re-export。`Artwork.loadSide1` 留一行别名给旧测试。
- 清理：`createWorld` / `Side3Module` 的内联 `import()` 类型改成 `arena.ts` 的 `BossClass`；删 `loadSide1/2/3` 三份重复加载、`SIDE1/2/3_ROOT`、`sideRoot` 三元链、`weatherSky`、`audio.ts` 的三元链、`storage.ts` 的三个解锁键常量。
- 顺带修一个表现 bug（不涉及手感）：原来 `flipHint: sideLevel?.hint` 对 301 也会画外传 2 的提示牌「踩上去，世界就倒过来」，和外传 3 自己画的「踩漩涡，从同色的云出来」叠在一起。现在提示牌文案来自表里的 `hintText`，外传 3 没有这一项，只画它自己的提示。
- 新测试 `tests/sideRegistry.test.ts`（6 项）：表的 id 不重叠、分包 / BGM / 背景 / 必需帧都存在；门槛、购买按表；天空图按关卡；主包内模块与 side3.js 形状相同；外传 1/2 的 `attach` 等价于旧建世界方式；章节页标题与标签位置按表。

检查：npm test 502 项全过（含回放 16 项逐帧一致）；typecheck、build 通过；主包 3,698,412 B（−295 B）；三个分包大小不变（side3.js、fx.js 字节不变）。

## C 去掉 core 里的 Boss 名特判（已完成）

- `Boss` 新增可选特性（`BossTraits`，缺省即关闭；用 `declare` 声明，主包不为每个 Boss 多生成赋值）：
  - `fightCameraTop` 战斗开始时镜头归顶（翻云兽、门环兽）；`consumesGoal` 战斗开始时消耗终点标记云（翻云兽、门环兽）；
  - `ceilingRescue` 重力翻转战场：倒坠顶边弹回、战斗中掉出底边一律接住（翻云兽）；
  - `ownsWeather` Boss 自己管天气，掉命时清掉关卡天气而不是重建（雷雨云）；
  - 表现：`hudPrefix` 血条贴图前缀、`framesByAction` 本体帧名 = 动作名、`arenaFocus` 入场光束焦点。
- `world.ts` 三处 `boss.id === "thunder_cloud" / "flip_beast" / "ring_beast"` 改读上面的特性；`horizontalBoss.ts` 的 id 联合类型改为 `BossId`；`render/boss.ts` 的帧名 / 血条前缀、`render/arenaSky.ts` 的焦点表不再列外传 Boss。
- 帧表：`animation.ts` 删掉三张外传帧表，改由 Boss 自己的模块声明并 `registerBossPoses(id, poses)`（雷雨云在 `thunderCloud.ts`、翻云兽在 `flipBeast.ts`、门环兽在 `side3/ringBeast.ts`，随 side3.js 进分包）。`BossId` = 主线 id ∪ 任意字符串。
- `arena.ts`：`Partial` 表 + `TYPES[id]!` 改为主线 8 个 Boss 的完整表 + `registerBossType(id, class)`（外传 Boss 自己注册，旧测试按字符串 id 建世界照常可用）；找不到时抛错，不再用非空断言。
- 新测试 `tests/bossTraits.test.ts`（3 项）：core 与渲染文件不再出现外传 Boss 名；三只外传 Boss 的特性与帧表；一只测试用的「外传 4 Boss」只靠声明特性 + 注册就得到镜头归顶和消耗终点，不改 core。

检查：npm test 505 项全过（回放 15 场景逐帧一致）；typecheck、build 通过；主包 3,698,589 B（−118 B，相对基线）；subpkg_side3 1,731,195 B（−279 B，side3.js 不再带 Boss 帧表以外的冗余）。

## D 外传 1、2 玩法挪进分包（已完成，需求方 19:50 授权改 4 个旧测试）

挪进分包的模块（源码在 `minigame/src/side1|side2/`，`npm run build` 按章节表打成 CommonJS）：

| 分包产物 | 内容 |
| --- | --- |
| `subpkg_side1/side1.js`（88,114 B） | `side1/weather.ts`（原 core/weather.ts，三种天气机制）、`side1/thunderCloud.ts`（原 core/boss/thunderCloud.ts，雷雨云 + 帧表）、`side1/render.ts`（原 render/weather.ts 的雨/烈日/风/雷与云变色绘制，加上原 render/boss.ts 里雷雨云的追身落雷预警和雨滴预警）、`side1/wind.ts`（原 render/wind.ts）、`fx/side1.ts`（原 fx.js 特效）、`side1/index.ts`（模块入口） |
| `subpkg_side2/side2.js`（72,105 B） | `side2/flipBeast.ts`（原 core/boss/flipBeast.ts，翻云兽 + 帧表）、`side2/render.ts`（原 renderer.ts 里的「重力即将翻转 / 重力脉冲 / 重力 ×2」提示和倒坠天空淡入）、`fx/side2.ts`（原 fx.js 特效）、`side2/index.ts` |

- `fx.js` 合并进 `side1.js` / `side2.js`，删除两个 `fx.js`；特效贴图仍可选：`Artwork.loadSide(chapter, timeout, module)` 加载完贴图后调模块的 `create(images)`，失败只是不画特效。
- 三个外传现在完全同一套：章节表 `script` 字段 → `loadSideModule` → `require("./subpkg_sideN/sideN.js")`，失败走「加载失败，点此重试」；模块都导出 `version / bossClass / attach / create?`。
- 渲染接入：`WorldMod` 增加表现钩子（`drawSky / drawBackdrop / drawCloud / cloudHighlight / drawBeforeBoss / drawAfterBoss / drawOverlay / drawFront(…, playerX, playerY) / drawHud`），`renderer.ts` 在原来调用 `drawWeather`、`art.fx1/fx2`、`FlipBeast` 提示的同一位置调用它们，绘制顺序不变。外传 1、2 的 `attach` 各自装上钩子。
- core 仍需的扩展点（很小）：`core/weatherHook.ts`（`createWorld(…, weatherOptions)` 通过注册的工厂建天气，旧测试照常可用；游戏里由 side1.js 的 `attach` 直接装天气）、`Weather.restart()`（掉命重建天气，代替 core 里的 `new Weather`）、`core/boss/registry.ts`（外传 Boss 按字符串 id 注册，单独成文件，免得分包把主线 8 个 Boss 打进去）。
- 留在主包的：`core/flip.ts`（GravityFlip）——它是角色物理（`player.ts` 的重力方向）和碰撞判定（`collide.ts` 镜像几何、`boss.ts` 倒坠受击框、`world.ts` 天花板接住）的一部分，挪出去就得改 core 的物理或判定顺序；`constants.ts` 的 `WEATHER`、`FLIP` 常量（旧测试从这里读）；core 里按实例调用天气的三处（`advanceObject` 的雨沉基准、`land` 里的 `weather.land`、`stepWorld` 的 `weather.step`），只调方法、不含实现。
- 旧路径保留只做 re-export 的薄文件：`core/weather.ts`、`core/boss/thunderCloud.ts`、`core/boss/flipBeast.ts`、`render/weather.ts`、`render/wind.ts`（主入口不引用）。

授权修改的 4 个旧测试（只改模拟环境，断言数量与期望值一条未动）：

| 文件 | 改动 |
| --- | --- |
| `tests/side1App.test.ts` | 第 49–55 行新增：照 side3App 读入 `subpkg_side1/side1.js` 打包产物，定义全局 `require` 模拟（只认 `./subpkg_side1/side1.js`）；第 164–165 行 finally 里恢复原 `require` |
| `tests/side2App.test.ts` | 第 73–79 行新增同样的 `require` 模拟（`./subpkg_side2/side2.js`）；第 184–185 行 finally 恢复 |
| `tests/side1BossPresentation.test.ts` | 第 38–44 行新增 `require` 模拟（`./subpkg_side1/side1.js`）；第 45–47 行 mock 对象由主包 `ThunderCloud.prototype` 换成分包模块导出的 `ThunderCloud.prototype`（原第 38–39 行两行改为这三行）；第 108–109 行 finally 恢复 |
| `tests/fxSideAssets.test.ts` | 第 22 行、第 41 行：文件名 `fx.js` → `side${side}.js` |

新测试 `tests/sidePackages.test.ts`（12 项）：game.js 不再含 Weather / PhaseWeather / ThunderCloud / FlipBeast 的实现与其绘制（而 side1.js / side2.js 含有）；用**打包后的** side1.js / side2.js / side3.js 重跑 11 个外传回放场景，与快照逐帧一致（覆盖分包里各自那份 core 拷贝）。

大小（D 块前 → 后）：主包 3,698,589 → **3,673,026 B（−25,563 B；相对基线 −25,681 B）**；subpkg_side1 1,825,711 → 1,897,601 B（+71,890 B：side1.js 88,114 B 代替 fx.js 16,224 B）；subpkg_side2 1,490,401 → 1,547,877 B（+57,476 B：side2.js 72,105 B 代替 fx.js 14,629 B）；subpkg_side3 不变 1,731,195 B。

检查：npm test 517 项全过（快照未重新生成，15 场景逐帧一致）；typecheck、build、size 通过。
