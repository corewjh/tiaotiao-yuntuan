# 跳跳云团

微信小游戏：纵向自动弹跳闯关。玩法与数值 1:1 复刻 SEGA 2011 年 J2ME《喜羊羊大跳跃》，题材与美术全部原创（云团子）。

## 当前状态（2026-11-15）
- ✅ 网页手感原型已确认：`prototype/index.html`（浏览器直接打开；键盘或下方浮动摇杆操作，带调参面板）
- ✅ 规则与数值已对照原版源码整理：`docs/GAME_RULES.md`
- ⏳ 微信小游戏正式工程：交给 Codex，要求见 `docs/DEV_SPEC.md` 和 `AGENTS.md`

## 目录
| 路径 | 内容 |
|---|---|
| `AGENTS.md` | Codex 必读的硬性规则 |
| `docs/DEV_SPEC.md` | 开发要求、里程碑、验收标准 |
| `docs/GAME_RULES.md` | 玩法和数值唯一准绳 |
| `docs/PROTOTYPE_DIFFS.md` | 原型与原版的全部差异 |
| `docs/ASSETS.md` | 素材清单与图像模型生成流程 |
| `docs/AUDIT.md` | 原型对照源码的修正记录 |
| `docs/REVERSE_REPORT.md` | 原版逆向拆解报告 |
| `docs/wechat-remake-design-v0.1.md` | 早期产品方案（部分已过时） |
| `prototype/` | 网页手感原型（`index.html` + 样式脚本，关卡数据已内嵌） |
| `data/levels24.json` | 8 个世界、24 关及每关的物件数据 `[x, y, type, param]` |
| `data/stats.csv` | 原版 16 关物件统计 |

## 原型操作
- 键盘：A/D 或 ←/→ 移动；Q/W/E 或 1/2/3 左/中/右二段跳；Space/↑ 中跳
- 触屏：可视区下方浮动摇杆，左右推移动，上推（按角度分左/中/右）二段跳

## 说明
原版 jar 包与反编译源码因版权原因不入库；开发时放在本地 `reference/` 目录（已 gitignore）供核对。
