# M3.12 成就系统进度与交付记录

分支：`neon/m3-12-achievements`（基于 `main` `11c0e35`）

## 交付内容
1. **分包 `subpkg_achievements`（`minigame/src/achievements/*` → `minigame/subpkg_achievements/game.js`，36,373 B）**：
   - `types.ts`：纯类型协议（主包仅 `import type`，零运行时字节）。
   - `catalog.ts`：20 个常规成就（主线探索 / Boss 挑战 / 无尽攀登 / 收集与皮肤 / 外传趣事，每类 4 个）+ 2 个隐藏成就（未解锁遮罩为 `???`），共 22 项、总奖励 **7,050 星星币**，阈值与奖励集中标 `TODO(verify)`。
   - `engine.ts`：纯函数状态还原、老存档静默追溯补亮（不弹弹窗）、局内/结算/商店增量判定、进度条计算、单领与一键全领防重逻辑。
   - `panel.ts`：全屏独立「成就殿堂」页（与 `atlas_ui.png` 原生马卡龙色板统一：浅薰衣草紫 + 晴空冰蓝 + 暖奶白双层框 + 柔奶油金；直接坐落于游戏真实浮空岛天空背景之上、彻底隐藏底层选关页；自动贴合全面屏安全区并避开微信右上胶囊；两排大号分类页签 + 视口自适应每页 4–6 张圆角绘本大卡）。
   - `scenes/shop.ts` + `skins/index.ts`：商店面板同步扩展至全面屏同款大尺寸（`732 px` 宽、全面屏自动纵向拉伸避开胶囊、隐藏底层选关页、圆角暖奶白大商品卡）。
   - `toast.ts`：非阻塞顶部达成提示条队列（滑入/停留/淡出共约 3 s，去重排队，不冻结世界、不拦触控）。
   - `index.ts`：CJS 入口 `createAchievementPack()`，内部托管运行态追踪（零伤判定、无尽 300/1000/2000/3600 米与单局 60 颗星星实时触发）。
2. **主包极简接入（增量 `+3,658 B` ≤ `5,120 B`）**：
   - `minigame/game.json`、`tools/build-side-fx.mjs`、`minigame/src/platform/diagnostics.ts`、`minigame/src/platform/achievements.ts`：登记与按需懒加载 `subpkg_achievements`，失败静默降级。
   - `minigame/src/platform/storage.ts`：新增单个存档键 `achievements` 的读写函数。
   - `minigame/src/scenes/levelSelect.ts`：底部功能区调整为等宽四按钮（`外传` / `回首页` / `成就` / `商店`，避开微信右上胶囊并保留既有测试坐标），有待领奖励时「成就」按钮右上角挂红点。
   - `minigame/src/index.ts`：启动后台预加载与静默追溯、局内/结算/商店上报、领奖直接入 `starWallet.balance`（绕过每日 400 上限）及顶部轻弹窗绘制。
3. **测试与文档**：
   - 新增 `tests/achievements.test.ts`（6 组测试覆盖 22 项触发、防重复解锁/领奖、绕过 400/日上限、老档静默追溯、隐藏遮罩、面板交互、弹窗排队、选关红点、分包缺失降级、CJS 加载与 ≤ 5 KB 体积断言）。
   - 滚动更新 `tests/bossFx.test.ts`（L380–383）与 `tests/skinShop.test.ts`（L138–145）的主包体积基线：从已合入的 M3.11 基线 `670,651 B`（8 KB）更新为 `main` 当前基线 `678,812 B` 并恢复通用 5 KB（`5,120 B`）上限。
   - 同步 `docs/DEV_SPEC.md`（M3.12–M3.15 定稿路线图）与 `docs/GAME_RULES.md`（新增 §21 成就系统）。

## 体积与验证
- `minigame/game.js`：`683,620 B`（较 `main` `678,812 B` 增量 **`+4,808 B` ≤ `5,120 B`**）
- `minigame/subpkg_achievements/game.js`：`45,028 B`
- 主包总计：`2,693,586 B`（`2.57 MiB` / `4 MiB`）
- `npm run typecheck && npm run build && npm run size && npm test`：全部通过（682 / 682），回放快照 `tests/fixtures/replay_m33b.json.gz` 未修改且逐帧通过。
