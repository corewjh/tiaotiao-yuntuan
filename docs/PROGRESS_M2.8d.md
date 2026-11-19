# M2.8d 存档点保留战绩、进度条角色头像、字标换色

## 基线与约束

- `main` 已按代理 `socks5h://127.0.0.1:10808` fast-forward 到 `d8438ad`，从此新建 `codex/m2-checkpoint`。
- 基线：234 个测试通过，主包 3,482,140 字节。
- 已核对 DEV_SPEC M2.8d 与 GAME_RULES「死亡／重生」：Hark 的新快照条文已包含在基线中，内容一致，不再修改规则文档。
- 不试玩、不开开发者工具预览、不截图；已有开发者工具 stash 原样保留，project.config.json 不提交。
- 每块依次通过 test、typecheck、build、size 后提交推送；推送走上述代理，推后执行 `git status -sb` 确认无 ahead。

## 第 1 块：完成

实现：

- 在 world 上增加仅本局持有的 `checkpointSnapshots` 与 `lastCheckpointSnapshot`。每份快照只有 `medals`、`score`、`seconds`、`extraLifeAwarded` 四项，不写本地存档。
- `collide.ts` 的 `land` 第一次真正落到 −2／−3 时记录；同一标记再次落地、整关物件重载后再次落地、从另一个标记返回时，均不覆盖首次快照。
- `world.ts` 的 `loseLife` 在有命重生时恢复当前标记对应快照；Boss 原有 fight 死亡路径把标记强制设为 −3 后，优先使用 −3 快照，没有则取最近一份；完全没有快照或回起点时仍按原版清零、300 秒、恢复奖命资格。
- 命数扣除、布局重载、连击／飘字／散落星星清空、物理和碰撞判定、重生位置与镜头、Boss 血量跨命会话规则均保留。相关新代码标记 `[本作] TODO(verify)`。

文件：

- `minigame/src/core/types.ts`
- `minigame/src/core/collide.ts`
- `minigame/src/core/world.ts`
- `tests/checkpoint.test.ts`（新增 10 个测试）
- `tests/physics.test.ts`（适配 1 条授权范围内的旧测试）
- `minigame/game.js`（构建产物）
- 本进度文件。

旧测试逐条改动及原因：

1. `tests/physics.test.ts` 原 `death reloads the checkpoint and another 50 medals can award a life again` 改为 `death restores checkpoint totals and preserves its not-yet-awarded extra life`。原用例踩旗时星星／分数为 0、时间 300，无法区分快照恢复与原版清零；现在踩旗前放入 49 星、1200 分、243 秒，重生断言改验这些踩旗值。快照中的奖命资格仍为 false，因此保留之后凑满 50 星可奖命的检查，以及旗帜、位置、布局重载和扣命检查。

验证：

- `npm test`：244 个全过，0 失败、0 跳过；本块新增 10 个全过，其他旧测试未失败。
- 新覆盖：四字段精确恢复、旗后增量丢弃、同旗与重载后不覆盖、−2／−3 独立保存、起点原重置、两种奖命资格及反复死亡不增命、连击和布局清理、位置／镜头不变、Boss −3 优先与最近快照／无快照回落、Boss 血量会话不变、结算公式沿用、无尽死亡与新局不受影响。
- `npm run typecheck`、`npm run build`、`git diff --check`：通过。
- `npm run size`：主包 3,483,100 字节，本块增加 960 字节，低于 4 MB。
- 提交：`feat: preserve checkpoint totals across respawns`（`5689147`，已推送，推后无 ahead）。

## 第 2 块：完成

- 需求方已确认无尽保持现状、不新增进度条；本块只替换关卡现有标记，不改无尽 HUD。
- 关卡标记改为 `ui_char_{world.character}`，头像 44 px，白色半径 24 px 圆底、2 px #171c44 描边，以便在天空和进度槽上辨认。
- 沿用原来的进度公式、摄像机插值和标记中心位置；无 core、data、音频或图集改动。
- 文件：`minigame/src/render/renderer.ts`、`tests/progressMarker.test.ts`（新增 3 个）、`minigame/game.js`、本进度文件。
- 新增覆盖四角色对应头像、原进度上中下位置与插值、白底与描边、世界状态不变，以及无尽 HUD 不新增进度条。
- 全量 247 个测试全部通过，0 失败、0 跳过；新增 3 个全过。新增测试最初尝试 structuredClone 包含随机函数的 world，已改为比较可序列化状态并验证通过。
- 经需求方授权，`tests/ringAssets.test.ts` 的 `campaign, Boss climbs and endless objects use the same updated centered ring frames` 仅将局部 Canvas mock 换成 `tests/helpers/canvas.ts` 的 `canvasMock()`（已有 arc/fill/stroke，无需改 helper）。所有环帧、宽度、尺寸和位置断言逐条未动。以后仅为 Canvas mock 缺方法且无需改断言的旧测试，需求方已授权直接换共享 mock，并在此记录。
- typecheck、build、diff --check 通过。
- 主包 3,483,392 字节，比第 1 块增加 292 字节，里程碑累计增加 1,252 字节，低于 4 MB。
- 提交：`feat: show active character portraits on campaign progress`（提交号由下一块补记）。

下一块：第 3 块标题字标换色，脚本仅改 ui_logo 区域并核对其他像素与帧表。
