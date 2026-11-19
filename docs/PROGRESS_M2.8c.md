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

- 提交：`feat: rebuild victory with cheers and cloud transitions`（提交号由下一块补记）。

下一块：第 4 块结算庆祝重做及各设计高度布局说明；第 5 块横幅加长及底板选择说明尚未开始。
