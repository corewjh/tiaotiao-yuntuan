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

- 第 1 块 `164cd77` 已 push。随后执行 `git fetch origin`、`git merge origin/main`，结果 `Already up to date`，已含 `278c914`；继续第 2、3 块。

## 第 2 块：简单 / 普通

- 状态：已完成。`DIFFICULTY` 集中 Boss 血量 / 等待 / 投射物速度 / 判伤框 / 阿闷补齐间隔，普通 60、简单 40。标题操控下方与暂停切换，本地键 `difficulty` 默认普通；World 保留当前生效档，下一次进关或重生才读所选档。
- 等待覆盖：蒲公英 / 骆驼 / 轰隆补齐、咕噜 / 轰隆连发和停留、莲蓬钟唤醒及 6 → 9 休息、泡泡鲸 16 → 24 与 48 → 72、横移 Boss 16 → 24、阿闷随机 32–80 → 48–120 与补齐 160 → 240。海螺按源码 `reference/src/com/xy/o.java:82–125` 与 boss3.dat，仅缩放现有无判伤收回帧的持帧等待，不改变伸出拍击帧。
- 血量：当前血量跨命保留，切简单时限制在新满血内，切普通不额外回血；HP 条按 Boss 的 `maxHp` 计算。进度、星星、角色、解锁和最高分沿用原存档。
- 文档：GAME_RULES §7 / §9、BOSSES §1 同步 [本作] / TODO(verify)；排行分档保留 TODO(ask)。
- 验证：`npm test` 首轮 **119/119**；`npm run typecheck`（构造参数问题修正后）、`npm run build`、`npm run size` 通过。主包 **3,025,471 bytes（2.89 MiB）**；未试玩、预览或截图。

## 第 3 块：触屏补偿

- 状态：待实现。玩家判伤框 ×0.8，二段跳输入缓冲 2 帧。
- 验证：待执行。

## 测试修正记录

- 第 1 块首轮 109 测试中 108 通过：新测试把向左衰减的 `-0` 与 `0` 严格比较。修正为比较绝对值，不改变物理实现；旧测试全部通过。

- 第 2 块类型检查首次发现新难度参数与 LanternOwl 构造参数顺序不兼容，统一为难度首参，保留 StormKing 继承关系。
