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
- 第 1 块已提交并推送 `b492331`，下一步为结算王冠递进动画。

## 第 2 块 王冠递进

- 新增 `scenes/resultFx.ts` 和 `render/resultFx.ts`，王冠数量继续读取原有 settlement。渲染时间独立计数，每顶触发一次 `medal_1/2/3`，灰槽一直保留。
- `scenes/menu.ts` 可接入演出状态，控制快进与新伙伴提示显示顺序；`index.ts` 延后现有新伙伴音效直到演出完成，快进一次显示终值且不补播王冠音效；`platform/audio.ts` 接受明确的三种音高。
- TODO(verify) 每顶间隔 350 ms、峰值 1.3 倍、三冠闪光 450 ms、持续呼吸 ±2.5%；单次王冠星点上限 12。
- 新增 `tests/resultFx.test.ts` 检查声效顺序、渲染时间、快进、新伙伴显示时机及结算字段保持原值。
- 检查通过，198/198 测试、typecheck、build、size；主包 **3,341,657 字节**。
- 第 2 块已提交并推送 `2b912a4`，下一步为结算页胜利氛围与角色动作。

## 第 3 块 结算庆祝与角色动作

- 过关结算面板背后持续飘落 28 个低透明度星点，标题窄光带扫过。与单顶王冠的 12 个星点合计不超过 40。
- 面板下方按当前出战角色绘制现有帧，围绕身体中心转身、跳跃与落地回弹，延续 `render/victory.ts` 的动作实现。
- 修改 `render/resultFx.ts`、`render/victory.ts`、`scenes/resultFx.ts`、`scenes/menu.ts`、`index.ts`；新增 `tests/celebration.test.ts`。
- TODO(verify) 动作周期 1200 ms，角色宽 68 px，跳高缩放 0.24（26.4 px），落地缩放横 1.2 / 纵 0.82。角色脚底位于面板底边下 128 px，标题扫光周期 2600 ms / 透明度 0.22，背景星点透明度 0.38。
- 经需求方确认，补齐第 2 块新测试的 Canvas mock，抽成 `tests/helpers/canvas.ts`，第 3–5 块共用。保留原断言与条件跳过逻辑。
- 200/200 测试、typecheck、build、size 全过；主包 **3,343,639 字节**。本机有 reference 二进制，原条件跳过项也实际执行通过，所以当前 skipped 为 0。
- 第 3 块已提交并推送 `490e272`，继续第 4 块说明卡与第 5 块特技提示。

## 第 4 块 角色特技说明卡

- `scenes/characterIntro.ts` 管理 `charIntroSeen` 的四个布尔值，旧值/坏值按 false 处理。点击当前角色和未解锁角色可查看，首次切换自动显示；未解锁角色不切换出战角色。
- `render/characterIntro.ts` 用现有头像、名字、解锁字样及面板绘制说明，展示指定特技文案和「吃到无敌光球后生效」，卡外点击关闭且不透传到关卡。
- `index.ts` 接入选择和绘制，存储操作留在说明卡场景；新增 `tests/characterIntro.test.ts`，覆盖迁移、读写、锁定角色和开关/文案。
- 面板为 608×548 px，头像 112 px；静态说明卡无计时动画和动态缩放。
- 203/203 测试、typecheck、build、size 全过；主包 **3,347,177 字节**。
- 第 4 块已提交并推送 `ef40a71`，继续光球特技横幅、边缘光晕及四种角色音效。

## 第 5 块 光球特技提示

- `scenes/powerHint.ts` 从现有 `world.sounds` 的 inv_get 生成携带角色 id 的表现事件，`render/powerHint.ts` 使用现有头像、面板和文字绘制特技横幅，并给屏幕四边加各角色配色光晕。
- `index.ts` 接入事件及渲染时间，暂停/后台时横幅计时冻结，提示不截获游戏输入。横幅位于设计区 y=112–220，避开屏幕中央偏下区域；光晕持续到原有无敌计时结束。
- `platform/audio.ts` 将 inv_get 映射为 sfx_power_0..3；`docs/AUDIO.md` 补四行。音频文件及 audio/LICENSE.md 保持基线内容。
- TODO(verify) 横幅 1000 ms，滑入 180 ms，峰值 1.08 倍，退出淡出 200 ms；四边光晕宽最多 28 px、颜色透明度 0.7，最后 2000 ms 按渲染时间闪烁。
- 新增 `tests/powerHint.test.ts`，覆盖真实拾取事件的角色 id、音效路径/文件体积、暂停冻结、横幅寿命及四边绘制。
- 206/206 测试、typecheck、build、size 全过，主包 **3,350,621 字节（3.20 MiB）**，距 4,000,000 字节上限余 **649,379 字节**。原条件跳过项因本机有 reference 二进制也执行通过，skipped=0。
- 第 5 块完成。下一步为需求方真机确认以下观感。


## 交付与真机确认

- 五块代码完成，分支 `m2-victory-fx`，draft PR 目标 `main`。
- 逐块新增测试检查输入锁、结算逐字段一致、Boss/普通/无尽路由、王冠音效与快进、庆祝页限定、说明卡读写与锁定角色、光球事件/角色音效及暂停冻结。
- Canvas mock 集中在 `tests/helpers/canvas.ts`。修复时只补 mock，保留第 2 块原断言。此后新增绘制测试复用该 helper。
- 与基线 `a2a5853` 比较，core、已有美术/图集、音频与 audio/LICENSE.md、project.config.json、GAME_RULES 和 data/levels.json 均无 diff。
- 原有开发者工具 stash 保留。
- 真机 TODO(verify) 逐项确认
  - 普通关约 1.98 s / Boss 1.8 s 演出的输入锁、轻推、跳转身、白闪与点击跳过的衔接。
  - 王冠 350 ms 递进、三种音高、三冠闪光和呼吸、新伙伴出现时机。
  - 结算背景星点强度、标题扫光、当前角色在面板下方跳转的大小，长短屏均避开按钮。
  - 选关角色卡文案可读性、锁定角色的查看、卡外关闭、首次切换和重启后记录。
  - 四角色横幅的滑入/回弹与停留，落点可读性、四边光晕、最后两秒闪烁和音效音量，以及暂停/恢复。
- 完成 M2.8b 后等待需求方试玩确认。
