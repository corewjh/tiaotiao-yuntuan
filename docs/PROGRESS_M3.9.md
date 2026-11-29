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
