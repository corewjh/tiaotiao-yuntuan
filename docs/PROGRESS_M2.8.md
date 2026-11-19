# M2.8 上线前打磨进度

- 分支：`codex/m2-polish`；基线 main 包含 `9efd971`。
- 起始工作区干净，`project.config.json` 没有待 stash 的改动；不提交开发者工具配置。
- 不试玩、不打开开发者工具预览；物理和操作数值保持不变。

## 第 1 块：剧情跳过和横幅
- 跳过绕过 12/6 帧锁；先校验按下时间，普通点击锁保留；连播逐段跳过且照常存已看。
- 横幅台词移到图下独立 UI 面板，整体避开跳过/胶囊，四格不改；DEV_SPEC 已同步 [本作] TODO(verify)。
- `npm test`、`npm run typecheck`、`npm run build`、`npm run size` 全过。主包 **3,172,117 字节**（≤4,000,000）。
- 已覆盖第 0 帧跳过、旧按下忽略、普通 12/6 帧锁、intro→w1 逐段立即跳过/已看存档、750×1334/1624 横幅边界和文字间距。

## 第 2 块：Logo 圆润化
- 四字 SVG 字形路径和 OFL metadata 保留；圆角端点/转角、浅色加粗描边、藏青外轮廓、轻阴影；模型生成两朵小云点缀。
- 仍为 560×160，标题页绘制宽度不变。图集原位替换，所有其他帧坐标、锚点和像素逐帧核对未变。
- 对比：`art/m2.8/logo_before.png` → `art/m2.8/logo_after.png`；标题预览 `art/ui_title_preview.png`，旧预览 `art/m2.8/ui_title_before.png`。
- 提示词与生成方式：`art/prompts.json` 的 `m28LogoCloud`，内置 image_gen；可用 `tools/process_assets --ui-logo` 重打包。
- 177 个测试、typecheck、build、size 全过；主包 **3,190,222 字节**（≤4,000,000）。

## 后续
2. Logo 圆润化与 UI 图集/预览。
3. 分享图、朋友圈方图与实时纪录标题。
4. 分包/BGM 调试读数与真机清单。
5. 结算回选关与无尽种子隐藏。
6. 环素材与判定对齐、alpha 边界测试和其他物体尺寸差异记录（不改判定）。
全部完成后开 draft PR：M2.8 上线前打磨。
