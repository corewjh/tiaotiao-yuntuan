# M2.4 四个角色

基线 `c152e2d`，分支 `codex/m2-characters`，角色设定见 [CHARACTERS.md](CHARACTERS.md)。

## ① 设定图

- 用内置图像模型，参考 `art/style/icon_1024.png` 及小白团现有的上升、下落、受伤帧生成初稿。提示词保存在 `art/prompts.json` 的 `characterConcepts`。
- [四人正面对比](../art/characters/lineup.png) 从左到右为小白团、粉粉团、懒懒团、蛋蛋团，共用体型比例与脚底基线。
- [三人动作小样](../art/characters/poses.png) 从上到下为粉粉团、懒懒团、蛋蛋团，从左到右为 `rise`、`fall`、`hurt`。
- 合入 `origin/main` 的 `ad8d54b`，确认 `minigame/audio/sfx_curse_fire.mp3`、`minigame/audio/sfx_new_friend.mp3` 和 `CHARACTERS.md` §5b 与 `main` 一致。⑤ 接入时直接使用这两个文件，保留缺失回落逻辑。
- 合并前后 `npm test` 均为 88/88，`npm run build` 通过。合并后 `npm run size` 主包 2,824,299 字节（2.69 MiB），BGM 分包 5,964,151 字节，Boss 分包 751,564 字节。
- 设定图留在 `art/characters/`，等待需求方定稿。②–⑤ 尚待开始。
