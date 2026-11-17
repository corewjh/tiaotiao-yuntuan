# M2.4 四个角色

基线 `c152e2d`，分支 `codex/m2-characters`，角色设定见 [CHARACTERS.md](CHARACTERS.md)。

## ① 设定图

- 用内置图像模型，参考 `art/style/icon_1024.png` 及小白团现有的上升、下落、受伤帧生成初稿。提示词保存在 `art/prompts.json` 的 `characterConcepts`。
- [四人正面对比](../art/characters/lineup.png) 从左到右为小白团、粉粉团、懒懒团、蛋蛋团，共用体型比例与脚底基线。
- [三人动作小样](../art/characters/poses.png) 从上到下为粉粉团、懒懒团、蛋蛋团，从左到右为 `rise`、`fall`、`hurt`。
- 合入 `origin/main` 的 `ad8d54b`，确认 `minigame/audio/sfx_curse_fire.mp3`、`minigame/audio/sfx_new_friend.mp3` 和 `CHARACTERS.md` §5b 与 `main` 一致。
- 合并前后 `npm test` 均为 88/88，`npm run build` 通过。合并后 `npm run size` 主包 2,824,299 字节（2.69 MiB），BGM 分包 5,964,151 字节，Boss 分包 751,564 字节。
- 小白团、粉粉团、懒懒团已定稿。按反馈只修蛋蛋团的正面、`rise`、`fall` 三处表情，换成一只圆亮大眼、另一只眨眼、张嘴露舌笑。内置图像模型生成五官，合回原图的局部面部区域。像素比对确认其他角色、蛋蛋团的蛋壳帽和身体、`hurt` 格保持原样。
- 表情修订提示词见 `art/prompts.json` 的 `characterConcepts.eggFaceRevision`。修订后 `npm test` 88/88、`npm run build` 通过，包体与上次一致。
- 需求方以 `9e5b28c` 定稿。开始②前合入 `origin/main` 的 `00880e2`，⑤ 按更新后的 §5b 直接使用库内音效。

## ② 动作帧与图集

- 内置图像模型按定稿生成三套角色动作和共用图标。逐格参照小白团的动作，蛋蛋团落地帧另修为挤扁身体时仍露圆眼、眨眼笑，受伤帧用螺旋眼。
- `atlas_chars` 含 33 个动作、5 个头像或剪影、2 个光弹帧，主包启动时加载。[逐帧图](../art/characters/contact_sheet.png) 按同名动作对齐。
- 图集验证首次将量化后的最高 alpha 误限定为 255。改为允许调色板量化的近不透明像素，继续检查透明背景、足部基线和锚点。40 帧全部通过。
- `npm test` 88/88，`npm run build` 通过。主包 2,976,719 字节，BGM 分包 5,964,151 字节，Boss 分包 751,564 字节。

### ② 光弹返修

- 动作帧与头像经需求方确认。内置图像模型重出白芯、粉紫光晕、小十字闪光的两帧光弹，光晕分别约 17/22 px，闪光角度相差 45°。保留 24×24 和中心锚点，逐帧图展示深浅两种底色。
- 仅替换图集的两个光弹区域，逐像素核对其余 38 帧。为保留原像素与光晕透明度，返修图集改存 RGBA PNG。`npm test` 88/88，`npm run build` 通过，主包 3,279,102 字节。

## ③ 角色特技

- 无敌第三跳仅小白团可用，粉粉团无敌时在普通起跳状态使用 −11。无敌时懒懒团按参考机范围与步长吸星星，沿用原有拾取判定。
- 蛋蛋团无敌时对可见的普通敌人及 Boss 小怪各锁定一次，光弹以 4 为主轴步长追踪，可在无敌到期后继续飞。命中使用现有撞飞流程和音效，按本作规则不加连击分。重生清除光弹并重置锁定。
- 测试覆盖四角色起跳与空中跳、吸星星的步长及边界、光弹锁定及步长、撞飞、Boss 小怪和重生。`npm test` 96/96，`npm run build`、`npm run typecheck` 通过。
