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

## 第 3 块：分享图和即时文案
- 好友图：`art/share_500x400.jpg` / `minigame/assets/share.jpg`，500×400，**64,384 字节**（≤128KB）。
- 朋友圈图：`art/share_timeline_400x400.jpg` / `minigame/assets/share_timeline.jpg`，400×400，**56,995 字节**（≤96KB）；imageUrl / imagePreviewUrl 都使用方图。
- 新插画由内置 image_gen 生成，精确叠入新版 logo；只含「跳跳云团」文字；源图和提示词已保存，已自行查看生成文件。旧图：`art/m2.8/share_before.jpg`。
- 每次分享时重新读并校验 endlessBest；height 已是结算页米数，不再次除 10；无纪录/坏值回退原标题。
- 179 个测试、typecheck、build、size 全过；主包 **3,269,169 字节**。

## 第 4 块：BGM 分包实测准备
- develop / trial 标题页左上角显示 bgm/boss/story 等待、加载中（可用时含百分比）、成功用时、失败；显示请求/当前 BGM 和播放状态；release/未知环境不显示。
- 仅状态上报，沿用现有加载缓存、失败重试和切歌流程；title 仍在 subpkg_bgm；audio.ts 原 TODO(verify) 保留。
- 真机清单：`docs/DEVICE_TEST_BGM.md`，逐项预留结果 / 机型 / 网络及首次静音、下载耗时填写位。本次未真机测。
- 如果实测发现首次标题页静音太久，可选方案是「分包未就绪时标题页先放主包的 bgm_morning」。先不实现。
- 新测试缺少存储 mock，补齐一次后通过；旧测试无失败。184 个测试、typecheck、build、size 全过；主包 **3,273,123 字节**。

## 第 5 块：结算回选关 / 隐藏无尽种子
- 有下一关：主按钮「下一关」居中上排，次按钮「重玩 / 回选关」下排；分数、王冠和新伙伴含剧情台词整体让位，750×1334/1624 安全区边界和不重叠测试通过。
- 无下一关 / 终关门槛保持两个按钮；滚分中三按钮均只快进。回选关显式保留当前世界页。
- 自动化应用路由测试确认：显示结算时已保存通关/解锁；滚分时回选关只快进，第二次返回当前世界且记录不丢。沿用 select → openLevelSelect 的结局剧情检查，已有 ending 触发/已看测试保持通过。
- 无尽结算、HUD、暂停不再显示种子；seed 字段、拼接和新种子逻辑保留，收紧结算底板留白。
- 新布局测试发现一处新伙伴文字旧坐标，修正一次后通过；旧测试无失败。186 个测试、typecheck、build、size 全过；主包 **3,273,658 字节**。

## 待完成
6. 环素材与判定对齐、alpha 边界测试和其他物体尺寸差异记录（不改判定）。
全部完成后开 draft PR：M2.8 上线前打磨。
