# M2.1 第二步 Boss 素材进度

基线 `b24a95f`，分支 `codex/m2-boss-art`，见 [Draft PR #4](https://github.com/corewjh/tiaotiao-yuntuan/pull/4)。以 `docs/BOSS_ANIM.md` §1–§5、`docs/BOSSES.md`、`docs/ASSETS.md` 和只读的 `data/boss_anim.json` 为准。

| 顺序 | 任务 | 状态 |
|---|---|---|
| ① | 提示词、蒲公英与咕噜试风格 | 完成。64 条逐帧提示词已登记，两组本体共 8 张透明源图，`npm test` 42/42 |
| ② | 其余六个 Boss 本体 | 待做 |
| ③ | 攻击部件、投射物、特效、召唤怪、血条与头像 | 待做 |
| ④ | Boss 素材处理与图集 | 待做 |
| ⑤ | 普通与判定框 contact sheet | 待做 |
| ⑥ | PR 体积与判定覆盖记录 | 待做 |

正在做：无。选用的模型原图在 `art/source/boss/`，基准造型与后续帧的引用关系见 `art/prompts.json` 的 `bossAssets`。

下一块：②。生成莲蓬钟、海螺、阿闷、泡泡鲸、沙漏骆驼和轰隆的 20 张本体图。每个 Boss 先选基准造型，其余帧以它为参考。
