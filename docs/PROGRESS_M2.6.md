# M2.6 Boss 关难度进度

- 分支：`codex/m2-boss-difficulty`；基线：`main` / `278c914`（含第 3 块触屏补偿）。
- 按需求方授权同步修改 GAME_RULES §7、§10b 与 BOSSES §1，新增规则标 [本作] / TODO(verify)。
- 三块分别完成后运行 `npm test`、`npm run build`、`npm run size`，通过才 commit + push。
- 不试玩、不打开开发者工具、不预览、不截图；保留本地开发者工具 stash，不提交 project.config.json。
- 旧测试失败、超出 DEV_SPEC 的物理或数值变更、同一问题修两次不过时停止询问。新测试的明确错误自行修正并记在本文件。

## 第 1 块：通用修复

- 状态：已完成。闪烁穿过全部敌对接触、受伤横移上限 2（保留加速 / 衰减节奏）、仅 fight 下落或受伤云托（10 帧淡出）、关卡会话跨命保存 Boss 血量；离开或重玩创建新会话。
- 文档：GAME_RULES §6 / §7、BOSSES §1 已同步 [本作] / TODO(verify)。更新了被本次需求明确替代的旧断言（敌人忽略闪烁、Boss 重生满血、掉出战场死亡），保留其余黄金物理断言。
- 验证：`npm test` **109/109**，`npm run typecheck`、`npm run build`、`npm run size` 通过。主包 **3,021,042 bytes（2.88 MiB）**；未试玩、预览或截图。
- 工作区：共享目录被另一任务切换分支后，已将本任务的进度提交移到独立 worktree `/Users/wjh/project/tiaotiaoyuntuan-m2-boss-difficulty`；未带入其他任务改动。

## main 同步检查点

- 第 1 块 push 后执行 `git fetch origin`、`git merge origin/main`，再继续第 2、3 块。

## 第 2 块：简单 / 普通

- 状态：待实现。系数集中、Boss 难度、标题及暂停切换、本地设置，下次进关或重生生效。
- 验证：待执行。

## 第 3 块：触屏补偿

- 状态：待实现。玩家判伤框 ×0.8，二段跳输入缓冲 2 帧。
- 验证：待执行。

## 测试修正记录

- 第 1 块首轮 109 测试中 108 通过：新测试把向左衰减的 `-0` 与 `0` 严格比较。修正为比较绝对值，不改变物理实现；旧测试全部通过。
