# M2.8b 胜利演出与特技提示

- 分支 `m2-victory-fx`，基线 `a2a5853`，已包含 `9582f27`。
- 五块依次交付，每块检查后单独提交并推送。

## 第 1 块 登顶过场

- 使用现有 `world.sounds` 的 `clear` 事件，普通关进入 finishing 时开始，Boss 在原有退出帧结束后开始，无尽不触发。
- `scenes/victory.ts` 管理渲染时间、跳过和完成条件，`scenes/play.ts` 通过空输入锁定演出期间的操控。跳过仍执行原有 finishing 路径，结算逐字段一致。
- `render/victory.ts` 使用现有角色、终点云、星星和金币帧完成转身、跳起及回弹，镜头轻推和末尾白闪。
- 表现参数均标 TODO(verify)。目标演出 1800 ms，普通关等待原有 33 tick 的 finishing 完成，通常总长约 1980 ms；白闪 250 ms；推近 1.1 倍；落地横向 1.2、纵向 0.82；标题弹出峰值 1.2 倍；28 个粒子。
- 修改 `index.ts`、`scenes/play.ts`、`scenes/menu.ts`，新增 `scenes/victory.ts`、`render/victory.ts`、`tests/victory.test.ts`。
- 检查通过，195/195 测试、typecheck、build、size；主包 **3,337,675 字节**。
- 第 1 块完成，下一步为结算王冠递进动画。
