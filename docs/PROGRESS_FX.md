# M2.8f 进度：演出、logo、星星与全局打磨

- 分支：`opus/m2-fx-polish`，基线是 `main` 的 `915d99c`。阶段 1 报告见 `docs/FX_REVIEW.md`。
- Draft PR：[corewjh/tiaotiao-yuntuan#18](https://github.com/corewjh/tiaotiao-yuntuan/pull/18)
- 基线：261 项测试全部通过；主包 3,480,645 B；`atlas_ui.png` 514,705 B。
- 规则：按 B1 → B10 的顺序做。每块都跑 `npm test`、typecheck、build、size，全部通过后再 commit 和 push，推送走 socks5h 代理，推完用 `git status -sb` 确认不再 ahead。不试玩、不截图。开发者工具的 stash 保留不动。
- 需求方 2026-11-20 答复：
  - F1 改用 easeIn / easeOut。
  - F7 选方案 A。
  - F14、F17、F18 同意。
  - L1 删除旧的 SVG 和换色脚本，分享图用脚本重新合成。
  - 星星：允许用 `build_levels.py` 重新生成数据，也允许给工具加规则。
  - 全局：做 G4、G5、G14、G15、G22、G23，G17 只做一部分；G10、G16、G21 暂缓；G27 和 fx_glow_soft 不做。
  - 授权改写 F9、L1、S1–S4 相关的旧测试。

## 块进度

| 块 | 状态 | 提交 | 测试 | 主包字节 |
| --- | --- | --- | ---: | ---: |
| B1 演出 bug（F2 F3 F4 F5+G19） | 完成 | 927fe1d | 265 | 3,482,075 |
| B2 云幕（F1 F16） | 完成 | 9665a50 | 269 | 3,482,961 |
| B3 过场（F6 F7） | 完成 | dd39b31 | 272 | 3,484,970 |
| B4 结算（F8 F11 F12 F13 F15 F17） | 完成 | dff4f63 | 278 | 3,489,933 |
| B5 入场（F14 F18） | 完成 | 1011af2 | 282 | 3,495,476 |
| B5b G4 结果页点击冷却 | 完成 | b525737 | 282 | 3,495,680 |
| B6 横幅（F9 F10 F19） | 完成 | 6f92b6c | 285 | 3,497,149 |
| B7 logo 与分享图（L1） | 完成 | bfef402 | 284 | 3,488,099 |
| B8 星星（S1–S4） | 完成 | 7933aae | 286 | 3,487,336 |
| B9 全局（表现层） | 完成，G25 只做一半 | 16490d4 | 292 | 3,491,767 |
| B10 全局（批准项）+ F20 | 完成 | 见下 | 294 | 3,493,318 |

## B1：演出 bug

- **F2**：在 `Victory` 上加了 `skipFrom` 字段。跳过时先记下自然云时钟的当前进度（0–1），快速云从这个进度接着升，剩余时长是 250 × (1 − skipFrom) ms。所以晚跳过时云不会掉回去，用时也不会超过不跳过时剩下的时间。早跳过（skipFrom = 0）仍是 250 ms。settlement 的跳过路径没改。
- **F3**：新增 `cheerStage`。在 200–350 ms 的蓄力段，角色从定格里的位置以 easeOutCubic 移到 (384,650)，cheer 帧宽从 132 放大到 200。132 是让可见身高等于游戏内 112 px 的宽度。
- **F4、F5、G19**：新增 `scenes/playOverlay.ts`，统一判断哪些覆盖层要画：
  - 暂停键、轮盘、四边光晕只在活动对局（scene 为 playing、而且不在过场中）时画。
  - 横幅还要求没有暂停。
  - `finishLevel` 会清掉 `powerHint`。

  这样过场的定格帧里不会拍进暂停键和轮盘，暂停时横幅不再盖在暗层上面，失败页也不会残留横幅和光晕。
- 改动文件：
  - `scenes/victory.ts`
  - `render/victory.ts`
  - `scenes/playOverlay.ts`（新增）
  - `index.ts`
  - `minigame/game.js`
  - `tests/fxPolishB1.test.ts`（新增 4 项）
- 验证：
  - 265 项测试全部通过，旧测试一条都没改。
  - typecheck、build、`git diff --check` 都通过。
  - 主包 3,482,075 B，比基线多 1,430 B。

## B2：云幕与结算首跳

- **F1**：重写 `drawCloudCurtain`。
  - **新形状**：云层主体高度等于视口，上下两条边都是云团（每排约 9–11 团，半径约 71–105，按 `noise` 固定），所以出场时扫过去的后沿也是云团，不再是直线。
  - **淡蓝边**：后面一层淡蓝 `#dcecf7` 比前层大 8 px，并向外偏 10 px，在每团云的外侧露出一圈。原来的阴影被奶白层完全包住、看不见。
  - **整屏遮挡**：前层主体只多出 24 px，所以只在进度 1 附近完全盖满屏幕。
  - **缓动**：入场改为 easeInQuad，出场（结算页）改为 easeOutCubic，按需求方的答复 1。
- **F16**：结算角色的欢呼循环提前 1200 ms 绘制（`CHEER_LEAD`）。现在 100 ms 开始下蹲，220–500 ms 起跳，和第一顶王冠同步。`resultCheerPose` 本身没改。
- **实测**（逐毫秒按公式扫描，单位 ms）：

  | 机型（视口） | 全屏奶白（原约 240） | 面板下沿露出 | 面板上沿露出 |
  | --- | ---: | ---: | ---: |
  | SE（768×1366） | 6 | 43 | 134 |
  | iPhone 13（768×1662） | 5 | 46 | 118 |
  | iPad（932×1243） | 6 | 38 | 134 |

  原来面板要到 140–195 ms 才露出，现在 220 ms 的面板弹入基本都能看见。
- **改动文件**：`render/celebration.ts`、`scenes/victory.ts`、`scenes/resultCelebration.ts`、`render/resultFx.ts`、`minigame/game.js`，新增 `tests/fxPolishB2.test.ts`（4 项）。
- **验证**：269 项全部通过，旧测试一条都没改（「交接时整屏不透明」「面板 220 / 云 300 ms 边界」「过关结算才画 cheer_2_3」仍然通过）；typecheck、build、`git diff --check` 都通过。
- 主包 3,482,961 B（本块 +886 B）。

## B3：彩纸炮与过场中段

- **F6 彩纸炮**：新增 `cannonPiece`，用线性阻力（k = 6）的解析解：
  - 每片在约 0.4 s 内冲到最高点的 85% 以上，约 0.5 s 到顶，之后以约 105–195 px/s（按视口高度缩放）的终端速度翻飞下落，左右摆动 ±18 px。原来的彩纸会一直上升到 1.6 s，像气球。
  - 炮口在开炮后 120 ms 用现有的 `fx_dust` 冒一团烟。
  - 炮位按真实视口左右边缘计算，宽屏不再缩在里面。
  - 每门炮仍是 36 片，粒子计数多算 2 团炮口烟，最多 87，不超过 120。
- **F7（方案 A，总时长 2150 ms 不变）**：`cheerPose` 在 1050 ms（过场 1250 ms）之后接一段动作：
  1. 呼吸一次（200 ms）。
  2. 下蹲 70 ms。
  3. 起跳 30 px（130 ms）。
  4. 落下（130 ms）。
  5. 落地小挤压（120 ms）。
  6. 之后持续呼吸 ±3 px。

  这样 1250–1700 ms 之间不会再一动不动。1050 ms 之前的数值完全没变，所以 `cheerPose` 的旧测试照常通过。
- **改动文件**：`render/victory.ts`、`minigame/game.js`，新增 `tests/fxPolishB3.test.ts`（3 项）。
- **验证**：272 项全部通过，旧测试一条都没改；typecheck、build、`git diff --check` 都通过。
- 主包 3,484,970 B（本块 +2,009 B）。

## B4：结算页

- **F8 王冠**：
  - 缩放改为 easeOutBack（overshoot 3.4）：约 170 ms 时达到峰值 1.30，350 ms 时正好是 1。同时从上方 28 px 落下，在前 175 ms 内用 easeOutCubic 落位。
  - 光圈改用缓存的径向渐变扁椭圆，取代原来被裁切的 `player_inv` 精灵。
  - 12 颗星点改为扁椭圆飞散，靠近裁切带边缘 12 px 内渐隐。
  - 总分出现前，特效带放宽到 [y−80, y+60]，即三按钮布局下的 536–676；它下沿以下是时间奖励行（底约 503），上沿以上是按钮（顶 684），两者都不碰。总分出现后，特效带回到原来的 ±30。
  - 三冠闪光也改用柔光椭圆。
- **F17**：三冠在快进后也会呼吸（呼吸条件允许 `fx.skipped`）。
- **F11 彩纸雨**：每片有自己的离场时间（2.4–3.0 s，所以速度各不相同）和摆动周期、幅度。3000 ms 时开场的 40 片都已离开屏幕底，循环的 14 片在 600 ms 内从 0 淡入到 0.4，不再有位置和透明度的跳变。每个时刻的片数公式没改。
- **F12 烟花**：
  - 起爆时有 100 ms 的颜色柔光。
  - 火花 alpha 改为 0.85 × (1 − life^2.2)，半径在末段缩到一半。
  - 每朵烟花合并成 1 次 stroke 和 1 次 fill。
  - 起爆光计入粒子数，组合上限测试仍是 ≤120，降级时 ≤60。
- **F13 滚分**：
  - 正在滚动的星星奖励和时间奖励用琥珀色 `#b8600f`，并有 ±3.5% 的轻微脉动（按渲染时间）。
  - 滚完时总分行从 1.3 用 easeOutBack 在 240 ms 内弹回 1，再扫过一道 420 ms 的光泽；提示行在 200 ms 内淡入。
  - 弹入以 `ResultFx.rolledAt` 计时，这是表现层字段。快进时记为 `SKIPPED_AT`，直接显示终态。
  - 总分行出现的时机和数值都没变。
- **F15 新伙伴**：头像按 0 → 1.15 → 1 弹出，文字在 250 ms 内淡入，以 `ResultFx.friendAt` 计时。出现时机没变，快进时直接显示。
- **改动文件**：`scenes/resultFx.ts`、`scenes/resultCelebration.ts`、`scenes/menu.ts`、`render/resultFx.ts`、`minigame/game.js`，新增 `tests/fxPolishB4.test.ts`（6 项）。
- **验证**：278 项全部通过，旧测试一条都没改。中途 `tests/menu.test.ts` 的 7 项曾失败（它的 mock ctx 没有 save 方法），改为只有动画进行中才调用 save/translate 之后就恢复通过，测试文件本身没改。typecheck、build、`git diff --check` 都通过。
- **主包**：3,489,933 B（本块 +4,963 B）。

## B5：按钮与场景入场

- **F14**：结算页按钮在面板弹入之后入场：从 220 ms 起每个按钮错开 60 ms，用 200 ms easeOutBack 从下方 24 px 弹入。滚分和亮冠期间按钮 alpha 为 0.6；可以响应的那一刻回到 1，并在 200 ms 内轻弹到 1.06（以 `ResultFx.readyAt` 计时）。快进后直接显示终态。命中区没变。
- **F18**（新增 `scenes/entrance.ts`，入场都不超过 240 ms，不挡输入，任意点击都会让入场立刻到终态）：
  - **选关**：标题从 −40 px 回弹，三张关卡卡片错开 40 ms 上浮淡入（各 160 ms），角色头像从 0.85 回弹到 1。
  - **翻页**：200 ms 横滑 80 px，透明度从 0.4 到 1。
  - **标题页**：logo 从 0.86 回弹到 1。
  - **失败页、无尽结算**：面板 220 ms 弹入，暗层同步淡入。
  - **选关进关卡**：保持硬切。
  - 这些都只改绘制；`selectActionAt`、`actionAt` 的命中区没变。为了能整体平移，选关的关卡卡片绘制抽成了 `drawLevelCard`。
- **G4 暂停，需要确认**：400 ms 结果页点击冷却接上之后，表外旧测试 `tests/endlessScenes.test.ts`「the app starts an unlocked run with the selected character and retries its result with a new seed」失败了。这个测试在无尽结算出现的同一帧就点「再来一局」（`click(241, 694)`），正好被冷却挡掉。按规则我没有改这个测试，已经把冷却的接线撤掉；判定函数 `resultTapBlocked` 和它的单元测试保留，等你决定。
- **改动文件**：`scenes/entrance.ts`（新增）、`scenes/menu.ts`、`scenes/levelSelect.ts`、`scenes/resultFx.ts`、`index.ts`、`minigame/game.js`，新增 `tests/fxPolishB5.test.ts`（4 项）。
- **验证**：282 项全部通过，旧测试一条都没改；typecheck、build、`git diff --check` 都通过。
- 主包 3,495,476 B（本块 +5,543 B）。

## B5b：G4 结果页点击冷却（需求方 2026-11-20 授权改写测试）

- 在 `index.ts` 的 touchstart 里重新接上 `resultTapBlocked`：失败页和无尽结算出现后 400 ms 内（按渲染时间，不能跳过）的点击都忽略，防止掉落时连点二段跳点中「重玩 / 回选关 / 再来一局」。别的场景不受影响。
- **改写的旧测试**：`tests/endlessScenes.test.ts`「the app starts an unlocked run with the selected character and retries its result with a new seed」。
  - 原来：无尽结算一出现，就立刻 `click(241, 694)`（再来一局）；第二局结束后，立刻 `click(527, 694)`（回选关）。
  - 现在：两次点击之前都先 `settle()`，跑 7 帧（420 ms），再点同样的坐标。后面的断言（重开时使用的角色和新种子、存档不变、回到选关后出现「无尽」）一条都没改。
- **验证**：282 项全部通过；typecheck、build、`git diff --check` 都通过。
- 主包 3,495,680 B（+204 B）。

## B6：无敌横幅

- **F9**：新增 `bannerMotion`。残影取横幅 24/48/72/96 ms 前的真实位置，alpha 和速度线长度都乘以速度系数（速度 ≥ 1.2 px/ms 时系数为 1）。所以：
  - 入场快到位时，残影会收拢、变淡。
  - 回弹往回走时，残影跟到右侧。
  - 飞出刚开始时没有残影，加速后才长出来。
  - 不会再在阶段边界一帧出现或消失。
- **F10**：停留期间的光泽改为 450 ms 扫过一次，再静止 750 ms，周期仍是 1.2 s。
- **F19**：新增 `bannerTravel(box, view)`，起点和终点按真实视口算，宽屏也从完全看不见的地方进出。768 宽的手机保持原来的 −700 / 900，不变。`index.ts` 把设计坐标下的视口传给 `drawPowerBanner`。
- **改写的旧测试**（属于第 6 节已授权的 F9）：`tests/powerHintRedo.test.ts`「M2.8c: ribbon motion draws four fading ghosts and six colored speed lines, while hold draws six stars」。
  - 原断言：在 140 / 1000 / 3300 ms 三个时刻，移动中有 5 张绶带、alpha 依次为 [0.06, 0.12, 0.22, 0.35, 1]，有 6 条速度线，没有星光；停留时有 1 张绶带和 6 颗星光。
  - 新断言：采样时刻改为 140 / 1000 / 3500 ms，其余原断言不变。3300 ms 时飞出才开始 20 ms，速度接近 0，按新行为不该有残影。另外加了两条：3290 ms 和 279 ms（接近静止）时所有残影 alpha < 0.1。
- **改动文件**：`scenes/powerHint.ts`、`render/powerHint.ts`、`index.ts`、`minigame/game.js`、`tests/powerHintRedo.test.ts`（上面这一条），新增 `tests/fxPolishB6.test.ts`（3 项）。
- **验证**：285 项全部通过；typecheck、build、`git diff --check` 都通过。
- 主包 3,497,149 B（本块 +1,469 B）。

## B7：logo 重新排字与分享图

- 新增 `tools/fonts/`：
  - `ZCOOLKuaiLe-Regular.ttf` 和 `OFL.txt`，取自 Google Fonts 的 `ofl/zcoolkuaile`，sha256 记在 README 和脚本里。
  - `render_logo.py`、`requirements.txt`（Pillow 11.3.0）、`README.md`。
  - `--check` 可以验证已提交的文件与重新渲染的结果一致，本块已经跑过并通过。字体不进 `minigame/`。
- **排字**：
  - 用真实字形，不再用折线化的 SVG 路径。字号 127 px，四个字不旋转，基线对齐，只有 ±1 px 错落。
  - 配色和层次沿用原来的：深靛外描边加投影 → 奶白 keyline → #64759e 细边 → #FFE27A→#FF9F43 面渐变加高光。
  - 字里的封闭空心保持深靛色，keyline 只描外圈，所以「团」里的「才」和「跳」的口部都能看清。面层做了 1.2 px 的圆角处理。
  - 两朵小云用 `art/m2.8/logo_cloud.png`，放在原来的位置。
- **atlas_ui**：只换了 `ui_logo` 那个矩形（560×160，锚点不变），帧表和矩形外的像素逐字节不变。文件从 514,705 B 变成 516,016 B（+1,311 B）。
- **分享图**：尺寸不变（500×400 和 400×400），logo 的位置和缩放与旧图一致。底图是生成旧图时用的干净底图 `art/m2.8/share_background.png`，400×400 那张取 x 50–450，这是比对后确认的，平均差异约 1.2/255。logo 以外的像素和旧 JPEG 只差压缩噪声：平均每通道约 1/255，个别边缘点最多差 50。
  - 质量 92 时，`share.jpg` 从 64,384 变成 58,598 B，`share_timeline.jpg` 从 56,995 变成 52,420 B，都在预算内。
  - `art/share_*.jpg` 与安装的副本逐字节相同，`sharing.test.ts` 通过。
- **删除**：`art/ui_logo.svg`、`tools/recolor_ui_logo.py`（按需求方答复 6），以及只给旧换色测试用的 `tests/fixtures/ui_logo_m28d_face.png`。`docs/ASSETS.md` 里的字标说明已经更新。
- **改写的旧测试**（属于第 6 节已授权的 L1）：
  - `tests/assets.test.ts`「rounded logo retains the four exact OFL glyphs and license metadata」
    - 原断言：SVG 里有标题和 OFL 声明，四个 glyph path 的哈希等于 `a9092709…`，`<use>` 的顺序是 8df3、8df3、4e91、56e2。
    - 新断言：脚本里的 TEXT 是「跳跳云团」、FONT_SHA256 等于实际字体文件的哈希，`OFL.txt` 含 OFL 1.1 声明，`art/ui_logo.svg` 已删除，`minigame/` 下没有任何字体文件。
  - `tests/logoRecolor.test.ts`（4 项）改名为 `tests/logoTypeset.test.ts`（3 项）。
    - 原断言：logo 外的 RGBA 哈希和帧表哈希不变；RGBA 模式、尺寸、alpha 哈希不变，增量 ≤30 KB；只有浅色字面像素变化，深靛、白色 keyline 和云都保持原像素；四个字有金到橙的渐变和顶部高光。
    - 新断言：logo 外的 RGBA 哈希和帧表哈希不变（同一份 fixture）；RGBA 模式和尺寸不变，比 514,705 B 增加不超过 10 KB；logo 已经换掉（超过 10,000 个像素变化）；面层上金下橙（顶部 G 通道平均值比底部高 40 以上）；有深靛外描边；四个字的底边相差不超过 5 px，说明字没有旋转。
    - 原来的 alpha 哈希和「只改字面」两条断言随重新排字不再成立，所以删掉了。
- **验证**：284 项全部通过（logo 测试从 4 项变成 3 项）；typecheck、build、`git diff --check` 都通过。
- 主包 3,488,099 B（本块 −9,050 B，因为分享图 JPEG 变小了）。

## B8：星星可达性规则与 8 个补星关重新生成

- **`tools/levels/star_reach.ts`**：
  - **镜头模型**（默认开启，`--geometry` 恢复 M2.8e 的纯几何口径）：镜头只上不下，按 world.ts 的 `min(camera, feet − VIEW·CAMERA_LINE)` 跟随，不会高过 cameraTop。物件按 objects.ts 的 `advanceObject` 规则回收；玩家掉到镜头 + VIEW + DEATH_MARGIN 以下即死。每次起跳都从该位置允许的最乐观镜头开始，所以审计判为不可达的星星确实吃不到。
  - **新增 `straightBoostHeights()`**：算出竖直穿过加速环时能吃到星星的高度集合，吃不到的就是死区，结果是比环顶高 0–6、24、25、43。新测试用真实 core（`createWorld` / `stepWorld`）对 4、24、25、43、9、12、30、60、120 这几个高度逐一模拟，结果全部吻合。
  - 加镜头约束后跑旧数据，得到 19 关 98/100、22 关 163/164，和阶段 1 子任务的结论一致。
- **`tools/levels/design_extra_stars.ts`**（overlay version 改为 2）：
  1. 竖列星星只放在 `straightBoostHeights` 里的高度。
  2. 所有审计都用镜头模型，每关可达数必须 ≥100，且没有吃不到的星星。
  3. 高度差 ≤24（`PAIR_BAND`）的并排环里，竖列最长的那个保留 5–8 颗，其余环只留最低的 2 颗（`PAIR_KEEP`）。原版吃不到的星星按 M2.8e 的规则挪走，不删。
  - CLI 会先把 levels24 还原成没有叠加的底稿，再写新的 `extra_stars.json`；接着运行 `python3 tools/levels/build_levels.py --overlay-only` 合并（`build_levels.py` 没改）。
- **可复现**：设计器和构建器再跑一遍，`extra_stars.json` 和 `levels24.json` 都逐字节相同，所有数据都由工具生成，没有手改。
- **结果**（镜头模型下，可达 = 总数，没有吃不到的星）：

  | id | 原来 | 现在 | 竖列（环 x@y：颗数） |
  | --- | ---: | ---: | --- |
  | 1 | 108 | 108 | 44@1487:8 |
  | 4 | 100 | 100 | 3 列 × 8 |
  | 7 | 100 | 100 | 2 列 × 8 |
  | 10 | 100 | 100 | 6、7 |
  | 13 | 127 | 121 | 70@2132:8 / 35@2132:2，另 4 列 × 8 |
  | 16 | 151 | 127 | 三对并排环，各留 8 / 2；另有 2@589:8 |
  | 19 | 100（镜头下 98） | 100 | 0@2317:8 / 34@2317:2，26@1846:8 / 60@1846:2，2@307:8 |
  | 22 | 164（镜头下 163） | 152 | 58@2554:8 / 18@2554:2，91@2342:8 / 0@2342:2，另 4 列 × 8；原版星 (32,990) 移到 (26,1064) |

- **对照阶段 1 的可疑星**：
  - 第 3 节表里所有死区星和高等级星都已经不在了，只剩 16 关的 47,374——它现在是并排环里副环保留的 2 颗之一，可以吃到，但和主环互斥，属于需求方接受的「留 2–5 颗」。
  - 坐标和报告里的建议不完全一样（例如 22 关的原版星移到 (26,1064)，而不是 (32,994)），因为现在由设计器按规则统一选点，不是逐颗手改。
  - 13 关有一对同高环（35@2132、70@2132），阶段 1 没列出，这次也按并排环规则处理了。
- **levels24.json 的 diff 核对**（脚本解析加逐关重新编码）：
  - 文件头字段相同；其他 16 关用 `json.dumps(ensure_ascii=False, separators=(',',':'))` 重新编码后与原文件逐字节相同。新旧文件本身也都等于这种编码，所以没变的关卡在文件里逐字节不变。
  - 8 个补星关的非星星行（顺序和内容）、关卡元数据完全相同。
  - 只有星星行变了：1、10 关不变；4 关 1 删 1 增；7 关 3 删 3 增；13 关 19 删 13 增；16 关 24 删 0 增；19 关 30 删 30 增；22 关 13 删 1 增。
  - `endless_chunks.json` 没动。
  - 文件 78,416 → 77,821 B。
- **改写的旧测试**（属于第 6 节已授权的 S1–S4）：`tests/extraStars.test.ts`「M2.8e: every boost has a reachable vertical column…」。
  - 原断言：每列 5–8 颗。
  - 新断言：每列 5–8 颗，或者正好 `PAIR_KEEP`（2）颗且同组里有 ≥5 颗的伙伴环。另外加了一条：竖列星星都不在死区。原测试的其余断言（同一 x、在环上方 ≤190、boost 模式可达、不与踏板和巡逻范围重叠）不变。这个测试里的 `auditLevel` 现在默认走镜头模型。
- **文档**：`docs/LEVELS.md` 更新了 13、16、22 关的星星数，并加了 M2.8f 规则说明；`docs/GAME_RULES.md` 的 M2.8e 星星条目后追加了 M2.8f 规则，标 [本作] TODO(verify)。
- **新增测试** `tests/starRulesM28f.test.ts`（2 项）：一项检查死区与真实 core 一致；另一项检查镜头口径不会比纯几何口径更宽松，并且 8 关都 ≥100、没有吃不到的星。
- **验证**：286 项全部通过；typecheck、build、`git diff --check` 都通过。主包 3,487,336 B（关卡数据打进了 game.js，本块 −763 B）。

## B9：全局修复（表现层）

- **G1**：Boss 分包加载失败的错误页，在「重试」下方加了「回选关」（y 740）。加载超过 15 s 时，加载页也会出现「回选关」。新增 `loadToken`：离开加载（打开选关）后，晚到的分包或剧情结束都不会再把关卡启动起来。
- **G2**：`fitCanvas` 用胶囊按钮的矩形算出 HUD 右侧那一格（计时 / 无尽高度）要不要下移。重叠时整格移到胶囊下方，并画一块半透明白底。无敌横幅的布局会让开下移后的 HUD。`drawWorld` 加了可选参数 `hudRightY`。
- **G3**：标题页三颗气泡改为同一行（取各自避开胶囊后的最大 y）。被推下来时，难度胶囊改放在同一行的左侧（x 在 74–366），不再压到字标；没被推时位置不变。
- **G6**：文案改为「结算时持有 50 颗星星可获 2 顶王冠」。
- **G7**：本次启动还没进过关卡时，打开选关会翻到「最远已过关卡的下一关」所在的世界；一关都没过就是第 1 页。没有用「最高已解锁」，因为旧测试 `clearResultApp` 的存档只有解锁标记、没有过关记录，用它会让测试翻错页。
- **G8**：点未解锁的关卡（最终关除外，它有自己的门槛面板），会显示「通过 X-Y 解锁」提示条，字段是 `Selection.lockedLevelHint`（可选）。
- **G9**：贴图还没加载完时，加载页用文字「加载中…」兜底。
- **G11**：最终关门槛面板和角色说明卡的压暗层改为铺满整个视口。
- **G12**：操控面板内部的空白处点了不再关闭，只有点面板外才关，和声音面板一致。
- **G13**：「难度：简单 / 普通」和暂停页「操控：拖动 ⇄ 轮盘」在选中项下方加了橙色圆点。
- **G18**：无尽结算没刷新纪录时显示「本局未刷新纪录 · 最佳 N 分 / M 米」。
- **G20**：无尽模式的暂停面板缩短 95 px，「重新开始 / 回首页」两个按钮相应上移；普通关的位置和命中区不变。
- **G24**：删除了锁定角色提示条的死代码（绘制和赋值）。`lockedCharacterHint` 字段保留不用，因为旧测试的对象字面量里还有这个字段。
- **G25 只做了一半**：操控面板下方加了「点面板外关闭」提示。剧情列表「加载失败」的文案没改，因为表外旧测试 `tests/storyScenes.test.ts` 精确断言了「加载失败」这几个字。
- **G26**：音乐和音效开关的存储读写都包了 try/catch，存储键不变。
- **过程中**：三个表外旧测试一度失败，都是改实现解决的，测试文件一条没改：
  - `menu.test.ts` 和 `bossDifficulty.test.ts`：它们的 mock ctx 没有 `fillRect`，所以选中标记改用文字圆点「●」。
  - `clearResultApp.test.ts`：起因是 G7 最初用「最高已解锁」，改成按过关记录后通过。
- **改动文件**：`index.ts`、`scenes/menu.ts`、`scenes/levelSelect.ts`、`scenes/endlessResult.ts`、`render/renderer.ts`、`render/characterIntro.ts`、`platform/audio.ts`、`minigame/game.js`，新增 `tests/globalPolishB9.test.ts`（6 项）。
- **验证**：292 项全部通过；typecheck、build、`git diff --check` 都通过。G2、G3 的实际位置要在真机上（16:9 机型和胶囊）确认。
- 主包 3,491,767 B（本块 +4,431 B）。

## B10：已批准的全局项与 F20

- **G5**：拖动方案在整个窗口里都能开始拖动，长屏底部和平板两侧不再有点了没反应的区域。拖动用的是相对位移，灵敏度不变。轮盘方案仍然只认设计区下方 136 px 那条。
- **G14**：暂停气泡的点击半径放大到 1.4 倍（`PAUSE_TOUCH_SCALE`），画出来的大小不变。
- **G15**：注册 `wx.onAudioInterruptionBegin`（停音效）和 `onAudioInterruptionEnd`（在前台时续播 BGM），API 不存在时跳过。
- **G17**（只做批准的部分）：
  - 选关页的 Boss 图集预热，改成至少有一个 X-3 关解锁后才做。
  - 注册 `wx.onMemoryWarning`，只打日志。
  - 天空图懒加载没做。
- **G22**：主包素材加载失败时，显示「加载失败，请重试」和重试按钮，点了重新跑 `art.load()`。新增的 app 级测试发现了一个真 bug：图集没加载时，重试按钮要画的贴图不存在，渲染会抛错。已改成没有贴图时画纯色按钮加文字「重试」。主包失败时不显示「回选关」。为此把 `actionAt` / `drawLoading` 的最后一个参数改名为 `canLeaveLoad`，并同步了我在 B9 写的测试。
- **G23**：选关页的最高分改用 `String()`，不再带千分位，和 HUD、结算页一致。
- **F20**：过场定格改为复用同一张离屏画布，只在尺寸变化时重设大小，每次清空后再拷贝，不再每次过场新建一张全屏画布。
  - 没做：烟花「每帧只算一次」和彩纸改 setTransform。原因是彩纸要先读出当前变换才能改，而测试的 mock 没有 `getTransform`，收益又小，这两项留在报告里。
- **改动文件**：`index.ts`、`platform/wx.ts`（补充可选 API 的类型）、`scenes/menu.ts`、`scenes/levelSelect.ts`、`minigame/game.js`。新增测试 `tests/globalPolishB10.test.ts`（1 项）和 `tests/mainLoadRetry.test.ts`（1 项，需要单独的文件，因为 index 和 wx 平台模块要用这个测试自己的 mock 首次加载）。
- **验证**：294 项全部通过；typecheck、build、`git diff --check` 都通过。
- 主包 3,493,318 B（本块 +1,551 B；整个 M2.8f 比基线 3,480,645 B 多 12,673 B）。

## 收尾

- B1–B10 全部完成并推送，草稿 PR #18。
- 暂缓、没做：G10、G16、G21（需求方答复 8）；G27、fx_glow_soft（不做）；G25 里剧情列表那句文案（表外旧测试锁定了原文）；F20 里的烟花和彩纸两项细化。
- 真机待确认（TODO(verify)）：
  - 云幕和彩纸炮的观感；结算页各个动画同时进行时有没有遮挡。
  - 横幅残影；logo 在标题页的效果。
  - 16:9 机型上胶囊和 HUD、标题气泡的避让。
  - 星星新布局的实际手感，尤其是 13、16、22 关的并排环。
