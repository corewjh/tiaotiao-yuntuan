# AGENTS.md（Codex 必读）

你在这个仓库里的任务：把网页手感原型做成微信小游戏。开始前按顺序读：

1. `docs/DEV_SPEC.md`：开发要求、技术选型、里程碑、验收标准
2. `docs/GAME_RULES.md`：玩法和数值的唯一准绳
3. `prototype/index.html`：已确认手感的参考实现
4. `docs/ASSETS.md`：素材清单，所有素材用你的图像模型生成

硬性规则：
- 数值与玩法 1:1 照搬 `docs/GAME_RULES.md`，标 [源码] 的一个数字都不许改，也不许“优化手感”。
- 规则没写或标 [待定] 的：不要猜，写 `// TODO(ask)` 并在 PR 里列出。
- 素材全部用图像模型按 `docs/ASSETS.md` 生成，不用任何外部或喜羊羊 IP 素材；不写任何付费/短信代码。
- 逻辑固定 60 ms 一帧；`src/core` 不依赖 wx/DOM，物理黄金测试必须通过（`npm test`）。
- 从 M1 开始，做完一个里程碑就停下，开 PR 等需求方试玩。
- 不要修改 `prototype/`、`data/levels.json` 和 `docs/GAME_RULES.md`；发现规则疑问在 PR 里提。
