# M2.8c 胜利演出重做与特技横幅加长

## 基线与约束

- 分支：`codex/m2-victory-redo`，从 `main` 的 `a6f200a` 新建；已执行 `git pull --ff-only origin main`。
- 基线：206 个测试通过，主包 3,350,621 字节。
- 保留开发者工具的 stash，未应用、未提交；不试玩、不开开发者工具预览、不截图。
- 不修改 core/、data/、GAME_RULES、现有图集与音频。新美术在第 2 块用内置图像模型生成。
- 每块检查通过后才 commit/push；推送使用 `socks5h://127.0.0.1:10808`，推后检查 `git status -sb` 无 ahead。

## 第 1 块：完成

已实现：

- 王冠从结算页首次显示后 300 ms 开始，按 350 ms 间隔独立点亮，与滚分并行；音效不变。
- 三个灰槽立即显示；总分行仍等原有滚分结束。
- 新伙伴提示等滚分与全部王冠动画都完成。三冠动画结束时间为 1,350 ms。
- 一次快进同时完成滚分和王冠，不再补播王冠动画/音效；下次点击才响应按钮。
- 新增检查覆盖灰槽/总分显示时机、两条时间轴共同约束、普通/Boss 结算快进后的逐字段一致性。

修改文件：

- `minigame/src/scenes/resultFx.ts`
- `minigame/src/render/resultFx.ts`
- `minigame/src/scenes/menu.ts`
- `minigame/src/index.ts`
- `minigame/game.js`（构建产物）
- `tests/resultFx.test.ts`（改并行王冠测试及需求方追加授权的新伙伴时间轴测试）
- `tests/victoryRedo.test.ts`（新增 3 个测试）
- 本进度文件。

验证：

- `npm test`：210 个全部通过（基线 206 个；新增 4 个）。
- 需求方追加确认：旧新伙伴测试的 1,050 ms 属于旧时间轴，允许同步改成 1,349 ms 不显示、1,350 ms 显示；另验证超过 1,350 ms 仍滚分时不显示、滚完才显示，以及快进立即显示。
- `npm run typecheck`、`npm run build`、`git diff --check`：通过。
- `npm run size`：主包 3,350,772 字节，比基线增加 151 字节。
- 提交：`feat: run result crowns alongside score rolling`（`b9703ca`，已推送，推后无 ahead）。

## 第 2 块：完成

- 内置 image_gen 以 `art/style/icon_1024.png` 和从现有图集提取的每个角色全部动作帧作参考，分别生成四套 2×2 欢呼动作图及绶带；小白/粉粉/懒懒/蛋蛋的轮廓、配色、蝴蝶结、睡帽、蛋壳帽分别核对。
- 新图集 19 帧：16 张 200×200 cheer 帧，脚底锚点 (100,188)、透明底无阴影；560×140 绶带；360×110 的「登顶！」「击败！」。
- 字标沿用 txt_clear 的站酷快乐体和居中字形制作方式，另加白金渐变与 #171c44 描边。原 UI 字体子集缺新字，临时使用同款 OFL 完整字体生成，不改原字体文件。
- `atlas_fx.png`：64 色调色板 PNG，105,150 字节，低于 160,000 字节上限。
- 原始模型图和素材审阅拼图在 `art/source/m2.8c/`（gitignore，不进主包）；生成提示词留在 `art/prompts_m2.8c.json`，处理脚本为 `tools/process_fx_assets.py`。这不是运行游戏的预览或截图。
- 修改/新增文件：`minigame/assets/atlas_fx.png`、`atlas_fx.json`、`minigame/src/render/artwork.ts`、`minigame/game.js`、`tests/fxAssets.test.ts`、提示词、处理脚本、本进度文件。
- 验证：213 个测试全过（本块新增 3 个）；typecheck、build、diff --check 通过。PNG 模式、帧名/尺寸/透明度/基线/矩形无重叠均已检查；六张现有图集 PNG 的 SHA-256 完全一致，现有 JSON 无修改。
- 主包 3,463,206 字节，本块增加 112,434 字节，里程碑累计增加 112,585 字节。
- 提交：`art: add original cloud celebration sprite atlas`（`1f91854`，已推送，推后无 ahead）。

## 第 3 块：完成

- 过场使用内存中的最后画面定格，不写截图文件、不试玩；前 200 ms 保留角色原帧，镜头 1,400 ms 内推近至 1.08 倍。
- 200 ms 后改用 cheer 帧欢呼、90 px 起跳、落地挤压回弹和 fx_dust；加入暖金/偏橙光芒、绶带展开、对应字标、光泽及双侧彩纸炮。
- 自然过场 1,700–2,150 ms 云团遮满视口；点击跳过走 250 ms 快速云转场，重复点击不重置计时。云转场结束信号已接到结算页，留给第 4 块实现接续移出。
- finishing 的逻辑步与跳过消费路径不改，多个跳过时点的 settlement 全字段相同；暂停时两个转场时钟冻结。
- 同屏彩纸 72 + 星光 12 + 尘雾最多 1，共最多 85 个；低于 40 FPS 持续 1 秒减半；渐变缓存，未使用 shadowBlur/filter。
- 修改/新增文件：`minigame/src/render/celebration.ts`、`render/victory.ts`、`render/renderer.ts`、`scenes/victory.ts`、`scenes/resultFx.ts`、`index.ts`、构建产物 `minigame/game.js`、`tests/victoryRedoScene.test.ts`、本进度文件。

验证与测试适配：

- 全量 219 个测试全部通过；本块新增 6 个全部通过。
- 需求方追加授权后适配 `tests/victory.test.ts`：用新 duration（2,150 ms）验证结束前 1 ms 仍未完成、终点完成；保留暂停及等待 settlement 的断言。
- 同次授权后适配 `tests/clearResultApp.test.ts`：改用共享完整 Canvas mock（支持径向渐变、圆形等新效果）；自然云转场完成后再验证第一次点击快进、第二次点击按钮及存档不变。
- typecheck、build、diff --check 通过。
- 主包 3,472,359 字节，比第 2 块增加 9,153 字节，里程碑累计增加 121,738 字节（未超 4 MB / 增量 200 KB）。

- 提交：`feat: rebuild victory with cheers and cloud transitions`（`9baa690`，已推送，推后无 ahead）。

## 第 4 块：完成

- 只在过关结算页绘制庆祝：云团接续上移 300 ms、面板 220 ms 从 0.92/alpha 0 弹入；无前置过场时仅面板弹入。
- txt_clear 放在 fx_ribbon 上，慢转暖金光芒只露在面板上沿之外，保留 2.6 s 光泽。
- 烟花在 300/800/1400 ms 的指定位置各 24 颗，带短拖尾、轻重力、900 ms 淡出；随后从 4900 ms 起每 3500 ms 一朵 16 颗小烟花，位置由本次表现层种子决定。第三冠动画结束时增加金色烟花，快进不补放。
- 40 片开场彩纸雨持续 3 s，再保持 14 片慢循环，去掉原 28 颗背景星点。所有背景粒子裁剪到面板外；冠处烟花、冠星点及光圈限在王冠行的无文字范围，避免覆盖分数和按钮。
- cheer 帧 2.4 s 循环：1.3 s 站立呼吸、120 ms 蹲、280 ms 升 70 px、200 ms 顶点、220 ms 下落、280 ms 落地回弹；角色可见高度约 120 px，脚下软椭圆阴影随高度缩小变淡。无整只旋转。
- 组合粒子实测最大 113（1400 ms），降级最大 57；持续低于 40 FPS 满 1 秒减半。暂停与后台冻结时间轴，渐变复用缓存。

角色最终位置与设计高度说明（文字说明，无截图）：

- 布局使用真实完整视口的设计坐标下沿 `view.y + view.height`，包含长屏上下扩展；以下 H 为以 (0,0) 为原点的 768×H 设计视口。
- 面板底部至少剩 220 px 时，角色放面板下方居中：x=384、脚底 y=面板底+206。最高点仍在面板底以下至少 13 px，阴影底低于视口底，分数、王冠与按钮都在面板内，互不遮挡。
- 放不下时，站王冠行右侧内沿：x=624；三按钮布局脚底 y=634（王冠 y=616），双按钮布局脚底 y=685（王冠 y=667）。数字列移至 x=430，限定宽 180 px，长数字按实测宽度缩字；角色最左约 x=545，冠处特效最右 x=520。阴影底低于提示文字及按钮上缘，按钮位置与命中区域不变。
- 面板预留最终新伙伴提示与台词高度，提示出现时角色不跳位。各分支切到面板下方的最小 H 如下；低于阈值使用王冠行右侧，从阈值到 1660 均居中放在面板下方。

| 布局 | 无新伙伴 | 新伙伴无台词 | 新伙伴带台词 |
| --- | ---: | ---: | ---: |
| 三按钮 | 1127 | 1192 | 1232 |
| 双按钮 | 1095 | 1153 | 1209 |

- 因此 1024 高全部采用右侧；1136 高无新伙伴时可放下方，其余用右侧；1280/1440/1660 高全部可放下方。新增测试逐一检查 H=1024..1660 的每一个整数高度及全部六种面板高度；入场缩放只作用面板，角色不被弹入过冲推向屏幕外。

文件与验证：

- 修改/新增：`minigame/src/scenes/resultCelebration.ts`、`scenes/resultFx.ts`、`scenes/menu.ts`、`render/resultFx.ts`、`index.ts`、构建产物 `minigame/game.js`、`tests/resultCelebrationRedo.test.ts`、本进度文件。
- 全量 226 个测试全部通过，本块新增 7 个全过。
- 需求方追加授权后适配 `tests/celebration.test.ts` 中这一个旧测试：改验 cheer_2_*、彩纸与烟花拖尾，确认旧背景星点已移除，组合粒子上限用实际统计检查 ≤120；保留仅过关结算绘制及全部按钮命中断言。
- typecheck、build、diff --check 通过。新增测试的一处 Partial Canvas mock 的可选 font 类型已自行修正。
- 主包 3,477,893 字节，本块增加 5,534 字节，里程碑累计增加 127,272 字节。
- 提交：`feat: celebrate cleared results with fireworks and cheer loops`（`8016e10`，已推送，推后无 ahead）。

## 第 5 块：完成

- 最终底板选择：使用第 2 块新画的 `fx_ribbon`，绘制为 600×140 的奶白金边绶带，头像 84 px、特技文案 43 px。
- 280 ms 入场：从 x 偏移 -700 进入，以 easeOutBack 约 6% 横向过冲并配缩放回弹；身后四个残影间隔 40 px，alpha 0.35/0.22/0.12/0.06，以及六条角色色 2–4 px、80–200 px 速度线。
- 3000 ms 停留：头像 ±4 px 轻晃、每 1200 ms 光泽、头像周围六颗星光。横幅仍在上半部，不截获输入、不暂停世界。
- 350 ms 飞出：向右 easeInCubic 加速，最后 120 ms 淡出。进入飞出时仅调度一次现有 sfx_boost，音量 0.4；音效池下次播放会恢复默认音量 1。
- 横幅可见期间再次收到现有 inv_get 事件：保留尚在进行的入场；已到位时只重置 3000 ms 停留，不重新入场。现有事件音效循环照常重播 sfx_power_N。飞出期间续时也回到停留；横幅结束后再次拾取则开始新入场。
- 布局从 y=112 起，如暂停气泡/HUD 与含过冲的包围盒重叠，则整体下移到两者下沿以下至少 18 px。无敌条保持原样；四边光晕保留颜色、28 px 边宽与最后 2 秒闪烁公式，仅复用缓存渐变，并用独立的拾取后时钟保持原闪烁相位。
- 暂停/后台时横幅、光晕时钟和低 FPS 统计都冻结。横幅最大 10 个拖尾/速度线元素或停留时 6 星光，低 FPS 减半后最多 5 个；不用 shadowBlur/filter。
- 修改/新增文件：`minigame/src/scenes/powerHint.ts`、`render/powerHint.ts`、`render/celebration.ts`、`platform/audio.ts`、`index.ts`、构建产物 `minigame/game.js`、`tests/powerHintRedo.test.ts`、本进度文件。

验证与旧测试适配：

- 全量 234 个测试全部通过，本块新增 8 个全过。
- 经需求方授权更新 `tests/powerHint.test.ts` 的 `banner elapsed time freezes on pause and warning glow flashes only in the last two seconds`：旧的 1000 ms 消失断言来自旧横幅时长，改验 1000/1500 ms alpha=1、3629 ms alpha>0、3630 ms 及之后 alpha=0。暂停冻结和最后两秒光晕闪烁的原断言保持不动。
- 同次授权更新同文件 `the upper banner expires while the four edge strips last for invincibility`：旧 1500 ms 停画断言改验 1000/1500/3629 ms 仍绘制，3630/3631/5000 ms 不再绘制。清空横幅光泽的绘制记录后，四边光晕原有的四条矩形及边宽断言保持不动。
- typecheck、build、diff --check 通过。
- 主包 3,482,140 字节，本块增加 4,247 字节，里程碑累计增加 131,519 字节，低于 4 MB 主包与 200 KB 增量上限。
- 提交：`feat: extend power banners with ribbon trails and exit cue`（`a6d4373`，已推送，推后无 ahead）。

## 交付记录

- 五块实现与检查均已完成、提交并推送；第 5 块推后已执行 `git status -sb` 确认无 ahead。
- Draft PR：[M2.8c 胜利演出重做与特技横幅加长 #15](https://github.com/corewjh/tiaotiao-yuntuan/pull/15)，目标 `main`，来源 `codex/m2-victory-redo`。GitHub 连接器返回 404 后改用本机 gh 创建；未合并、未发布。
- 提交汇总（每块均通过全量 test、typecheck、build、size）：

| 块 | 实现提交 | 测试通过数 | 主包字节数 |
| --- | --- | ---: | ---: |
| 1 | b9703ca | 210 | 3,350,772 |
| 2 | 1f91854 | 213 | 3,463,206 |
| 3 | 9baa690 | 219 | 3,472,359 |
| 4 | 8016e10 | 226 | 3,477,893 |
| 5 | a6d4373 | 234 | 3,482,140 |

- 本交付记录以单独文档提交补记 PR 与第 5 块 hash；不改变构建和测试结果。
- 主包从 3,350,621 增至 3,482,140 字节；atlas_fx PNG 为 105,150 字节。
- 未试玩、未打开开发者工具预览、未截图；开发者工具 stash 保留，未提交 project.config.json。
- 真机待确认（TODO(verify)）：四角色欢呼帧辨识度与动作衔接；镜头/暖光/绶带/云转场的时间与强度；不同屏高、刘海/胶囊区域下的角色/横幅位置和文字可读性；烟花、彩纸、王冠并行时的遮挡与低 FPS 降级；暂停/切后台的冻结与恢复；重复光球续时、power 音效与飞出 boost 0.4 音量。
