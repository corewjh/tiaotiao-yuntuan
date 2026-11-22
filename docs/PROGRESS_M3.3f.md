# M3.3f 外传 2、3 特效打磨

分支 `neon/m3-3d-side-fixes`（接在 `8c78197` 之后，继续更新 PR #35，保持 draft）。只改表现层（`side2/render.ts`、`side3/render.ts`、`side3/fx.ts`），全部 Canvas 绘制，不新增贴图/图片/音频，不改 core / climbView / ringBeast / portal，不改任何时序、帧数、判定和坐标。画风参照 `art/style/icon_1024.png`：圆润、明亮、白色描边 + 深蓝线。

## 包体与测试

| 项目 | M3.3e 终点（`3897876`） | 第 1 块 | 第 2 块 | 第 3 块 |
| --- | ---: | ---: | ---: | ---: |
| 主包 | 3,673,867 B | 3,673,867 B（+0） | | |
| 外传 2 分包 | 1,558,970 B | 1,560,605 B（+1,635） | | |
| 外传 3 分包 | 1,848,454 B | 1,848,454 B（+0） | | |
| 测试通过 / 失败 | 559 / 0 | 560 / 0 | | |

- 15 条回放全部逐帧一致，未重录（`tests/fixtures/replay_m33b.json.gz` 未改动）。
- 性能约束：不用 `shadowBlur`（新增测试源码检查），不用 `Math.random`，光晕全部用渐变 `fillRect`。

## 1. 外传 2 翻转提示（已完成）

- **方向箭头**（悬停 12 帧 + 204 `flipWarning` 共用）：改为圆润粗箭头 `roundArrow`——白色粗描边（17 px）→ 深蓝线（8 px）→ 亮色填充（正常蓝 `#48a8ff` / 倒坠橙 `#ff9430`）→ 白色高光条，背后一层同色径向渐变光晕。从角色身体中心向新重力方向伸出（30 → 52 px），前 4 帧按 easeOutBack 弹出（0.35 → 过冲 → 1），之后 ±4 px 轻微弹动。每次只调用一次 `fill()`。
- **全屏闪色**：由纯色整屏改为从屏幕边缘向内的径向渐变（中心透明，0.55 处 40%，边缘 100%），峰值透明度 `HOVER_FLASH_MAX = 0.24`（≤ 0.25），按 `(1 - t)²` 在 8 帧内柔和衰减。
- **倒坠底边**：2 单位红色硬条改为高 6 单位（`BOTTOM_GLOW_HEIGHT = 48 px`）的暖红光晕，自底边向上渐隐，透明度 0.32–0.62 呼吸（`bottomGlowAlpha`）。
- **出底边提示**：小三角改为同风格的圆润橙色小箭头（0.6 倍），在角色所在列底边上方轻微弹动。
- **改动的 fx 断言**（`tests/fxSide2.test.ts`，均为颜色/透明度常量断言）：
  - L12：导入 `RED_BAND_HEIGHT` → `BOTTOM_GLOW_HEIGHT`。
  - L252（新 L255–L256）：旧 `fills.some(style.startsWith("rgba(255, 148, 48,") && 全屏)` → 新：存在全屏 `fillRect`，且渐变色标中含 `"rgba(255, 148, 48,"`（闪色改为渐变，`fillStyle` 不再是字符串）。
  - L261–L262（新 L267–L268）：旧「`rgba(232, 54, 68,` 纯色条，`y = 1024 - RED_BAND_HEIGHT`、高 `RED_BAND_HEIGHT`」→ 新「`y = 1024 - BOTTOM_GLOW_HEIGHT`、高 `BOTTOM_GLOW_HEIGHT` 的渐变条，色标含 `rgba(255, 92, 76,`」。
  - 为捕获色标，该用例的 canvas mock 增加了记录 `addColorStop` 的 `createLinearGradient` / `createRadialGradient`（L245–L253）；`polyFills === 1` 等其余断言未改。
- **新增测试**：`M3.3f-1`（闪色峰值 ≤ 0.25、箭头弹出有过冲、底边光晕呼吸幅度、源码无 `shadowBlur` / `Math.random`）。
