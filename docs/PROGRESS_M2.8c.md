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
- 提交：`feat: run result crowns alongside score rolling`（提交号由下一块进度补记）。

下一块：第 2 块 atlas_fx 新美术。第 2–5 块尚未开始。
