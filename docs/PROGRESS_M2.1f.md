# M2.1f 试玩反馈修正

基线 `20f6573`，继续 [Draft PR #5](https://github.com/corewjh/tiaotiao-yuntuan/pull/5) 的 `codex/m2-bosses`。

## ① 莲蓬钟抽打间歇

- 每次抽打后休息 6 帧，继续标记 `TODO(verify)`。原动作首尾各 2 帧无判伤，两次有效判伤之间合计 10 帧。
- 测试覆盖整轮出招顺序、6 帧休息、本体受击和恢复。`npm test` 80/80，`npm run build` 通过。

## ② 阿闷的小雷云

- 召唤与巡逻端点 x 为 24/64/104，间距 40。召唤物碰撞框以中心缩至 85%，两项均标记 `TODO(verify)`。y=74、160 帧补位和普通关类型 14 沿用原规则。
- 测试覆盖召唤点、巡逻端点、补位和水平、竖直边缘判伤。`npm test` 80/80，`npm run build` 通过。
