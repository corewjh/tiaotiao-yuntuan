# M2.1 第二步 Boss 素材进度

基线 `b24a95f`，分支 `codex/m2-boss-art`，见 [Draft PR #4](https://github.com/corewjh/tiaotiao-yuntuan/pull/4)。以 `docs/BOSS_ANIM.md` §1–§5、`docs/BOSSES.md`、`docs/ASSETS.md` 和只读的 `data/boss_anim.json` 为准。

| 顺序 | 任务 | 状态 |
|---|---|---|
| ① | 提示词、蒲公英与咕噜试风格 | 完成。64 条逐帧提示词已登记，两组本体共 8 张透明源图，`npm test` 42/42 |
| ② | 其余六个 Boss 本体 | 完成。补齐 20 帧，共 28 张本体源图。泡泡鲸休息帧闭眼，透明度配置为 72%。`npm test` 42/42 |
| ③ | 攻击部件、投射物、特效、召唤怪、血条与头像 | 待做 |
| ④ | Boss 素材处理与图集 | 待做 |
| ⑤ | 普通与判定框 contact sheet | 待做 |
| ⑥ | PR 体积与判定覆盖记录 | 待做 |

正在做：无。所有本体源图已就位，引用关系和最终画布配置见 `art/prompts.json` 的 `bossAssets`。

下一块：③。生成剩余 36 张攻击部件、弹体、撞击特效、召唤小怪、血条和头像，复用已选的本体造型参考。
