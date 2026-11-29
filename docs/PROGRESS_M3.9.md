# M3.9 新伙伴加入改为独立过场进度

分支：`neon/m3-9-new-friend`（基于 `main` `da598c7`）

## 基线体积（`main` `da598c7`）
- `minigame/game.js`：665,645 B（650.0 KB）
- 主包总计：2,675,411 B（2.55 MiB）
- 基线测试：633 pass / 0 fail

## 块进度

### 块 76：结算面板去掉新伙伴区
- `minigame/src/scenes/menu.ts`：
  - 移除结算面板内的新伙伴头像 `ui_char_<id>`、标题条 `txt_new_friend_<id>` 与台词 `friendLine` 绘制。
  - `clearPanelHeight` 固定为 `700`（三按钮） / `668`（两按钮），不再因新伙伴或台词加高到 `765 / 726 / 805 / 782`。
  - 保留 `settlement.newFriend` 解锁、存档与 `sfx_new_friend` 判定逻辑不变。
- 授权改写的旧测试（均涉及原面板高度 `805` 或面板内绘制 `ui_char_*`/`txt_new_friend_*`/`friendLine`）：
  1. `tests/menu.test.ts`：`new friend copy and portrait...` 与 `three clear buttons fit...`
  2. `tests/resultFx.test.ts`：`new-friend copy waits for...` 两条
  3. `tests/storyScenes.test.ts`：`the friend caption appears below the portrait...`
- 测试：`npm test` 633/633 通过、`npm run typecheck` 通过、`npm run build` 通过。
- 体积：`minigame/game.js` 664,618 B（较基线 **-1,027 B**）；主包总计 2,674,384 B（-1,027 B）。

### 块 77：「新伙伴加入」独立过场（`subpkg_friend/game.js`）、测试与文档
- 新增独立分包 `subpkg_friend`（入口 `minigame/subpkg_friend/game.js`，登记于 `minigame/game.json` 与 `tools/build-side-fx.mjs`，避免与未合入的 PR #48 `subpkg_boss/game.js` 冲突）：
  - `minigame/src/friendReveal/constants.ts`：全部时长、配色、缩放与气泡参数集中管理，均标 `TODO(verify)`。
  - `minigame/src/friendReveal/math.ts`：纯函数状态机、帧序列选择（`p<id>_rise_*` → `dbl_*` → `fall_*` → `land`，缺帧自动回退最接近帧）、中文自动换行 `wrapBubbleText` 与安全可视区布局 `computeFriendRevealLayout`（保证短屏/长屏/宽屏下标题、名字、跳起顶点、落地角色、气泡与「点击继续」全部不出可视区）。
  - `minigame/src/friendReveal/render.ts`：四段动画绘制：
    1. 0–250 ms：全屏压暗 `rgba(23,28,68,0.6)` + 12 道 30°/s 缓转暖白光芒 + 中心柔光圆。
    2. 250–900 ms：12 个云团粒子鼓起散开 + 伙伴按约 2.2 倍尺寸从云团跳出（约 180 设计像素抛物线）并在 900–1020 ms 落地挤压回弹（sx 1.15 / sy 0.85），于 250 ms 播放一次 `sfx_new_friend`。
    3. 900 ms 起：伙伴 1 Hz 轻跳/浮动（8 px），上方弹出 `txt_new_friend_<id>`（0 → 1.15 → 1）与 `txt_char_name_<id>`，下方绘制带小尾巴白底深藏青对话气泡（宽 ≤ 屏宽 0.8、超长自动换行，使用 `FRIEND_LINES[level.id]`），周围 8 颗金色五角星漂浮闪烁。
    4. 底部常显呼吸闪烁的「点击继续」，弹出满 600 ms 后点击任意处淡出 250 ms 回到结算面板；300 ms 等待期、展示期与淡出期全程屏蔽结算面板按钮。
- 主包极简钩子：
  - `minigame/src/platform/friendReveal.ts`：按需加载 `subpkg_friend/game.js`，加载失败静默返回 `null`；`minigame/src/platform/diagnostics.ts` 将 `"friend"` 加入 `PackageName` 类型。
  - `minigame/src/index.ts`：主线首次过关含 `settlement.newFriend` 时预载分包；王冠全部亮起（自然或快进）后 300 ms 弹出过场；加载失败退回只播一次 `sfx_new_friend` 且结算按钮照常响应；确保 `sfx_new_friend` 全程只播一次；外传关不触发。
- 同步文档：`docs/CHARACTERS.md` §4/§5b 与 `docs/GAME_RULES.md` 角色选择与角色音效条目已更新为独立过场规则。
- 测试：`npm test` **639/639** 全部通过（含 6 条新增 `tests/friendReveal.test.ts` 测试）、`npm run typecheck` 通过、`npm run build` 通过。

## 最终包体积对比（`main` `da598c7` → M3.9 完成）

| 包 | 基线（B） | 改动后（B） | 增量（B） |
|---|---:|---:|---:|
| 主包 `minigame/game.js` | 665,645 | 668,281 | **+2,636（+2.57 KB，满足 ≤5 KB）** |
| 主包总计（含 `game.json` +49 B） | 2,675,411 | 2,678,096 | **+2,685（+2.62 KB）**（2.55 MiB ≤ 4 MB） |
| `subpkg_friend`（新分包，`game.js`） | — | 22,413 | +22,413 |
| 其他分包（`boss`/`story`/`side1–4`/`tutorial`） | 不变 | 不变 | 0 |
