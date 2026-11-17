# M2.1e 试玩反馈修正

基线 `5082de2`，继续 [Draft PR #5](https://github.com/corewjh/tiaotiao-yuntuan/pull/5) 的 `codex/m2-bosses`。

## ① 攻击部位仅在出招时判伤

- 绘制读取原始部位框，碰撞读取出招框。本体判定沿用原规则。海螺收回的手和莲蓬钟受击时停住的藤蔓照画。
- 新测试首次错误地尝试用 `attack_b` 播到第 21 帧。数据有该帧，现行动作没有引用它。测试改为检查可达的第 3、11、27 帧和伸出的第 4 帧，代码仍过滤第 21 帧。
- `npm test` 74/74，`npm run build` 和 `npm run typecheck` 通过。
