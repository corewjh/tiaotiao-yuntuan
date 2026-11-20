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
| B1 演出 bug（F2 F3 F4 F5+G19） | 完成 | 见下 | 265 | 3,482,075 |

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
