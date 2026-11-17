# AGENTS.md（Codex 必读）

你在这个仓库里的任务：把网页手感原型做成微信小游戏。开始前按顺序读：

1. `docs/DEV_SPEC.md`：开发要求、技术选型、里程碑、验收标准
2. `docs/GAME_RULES.md`：玩法和数值的唯一准绳
3. `prototype/index.html`：已确认手感的参考实现
4. `docs/PROTOTYPE_DIFFS.md`：原型和原版的全部差异
5. `docs/ASSETS.md`：素材清单，所有素材用你的图像模型生成

硬性规则：
- 数值与玩法 1:1 照搬 `docs/GAME_RULES.md`，标 [源码] 的一个数字都不许改，也不许“优化手感”。
- 规则没写或标 [待定] 的：先到 `reference/src`（原版反编译源码，需求方另给，不入库）找原版实现，按原版做并注明文件 + 行号；找不到再写 `// TODO(ask)` 并在 PR 里列出，不要猜。
- `reference/` 只用来核对玩法和数值，禁止把原版图片、音效、文字放进游戏。原版类名混淆：q.java 玩家，c.java 物件，x.java 主循环。
- 素材全部用图像模型按 `docs/ASSETS.md` 生成，不用任何外部或喜羊羊 IP 素材；不写任何付费/短信代码。
- 逻辑固定 60 ms 一帧；`src/core` 不依赖 wx/DOM，物理黄金测试必须通过（`npm test`）。
- `npm test` 用 Node 原生跑 .ts（只剥类型）：不能用构造器参数属性（`constructor(private x)`）、`enum`、`namespace`、带值的 `import =`，改成普通字段赋值 / 常量对象。
- 从 M1 开始，做完一个里程碑就停下，开 PR 等需求方试玩。
- 不要修改 `prototype/`、`data/levels.json` 和 `docs/GAME_RULES.md`；发现规则疑问在 PR 里提。
