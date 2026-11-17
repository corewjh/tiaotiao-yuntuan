# M2.1 第二步 Boss 素材进度

基线 `b24a95f`，分支 `codex/m2-boss-art`，见 [Draft PR #4](https://github.com/corewjh/tiaotiao-yuntuan/pull/4)。以 `docs/BOSS_ANIM.md` §1–§5、`docs/BOSSES.md`、`docs/ASSETS.md` 和只读的 `data/boss_anim.json` 为准。

| 顺序 | 任务 | 状态 |
|---|---|---|
| ① | 提示词、蒲公英与咕噜试风格 | 完成。64 条逐帧提示词已登记，两组本体共 8 张透明源图，`npm test` 42/42 |
| ② | 其余六个 Boss 本体 | 完成。补齐 20 帧，共 28 张本体源图。泡泡鲸休息帧闭眼，透明度配置为 72%。`npm test` 42/42 |
| ③ | 攻击部件、投射物、特效、召唤怪、血条与头像 | 完成。36 张透明源图齐备，`npm test` 42/42 |
| ④ | Boss 素材处理与图集 | 完成。`tools/process_assets --boss` 输出 9 套图集，已核对 64 帧的画布、锚点与透明通道，`npm test` 42/42 |
| ⑤ | 普通与判定框 contact sheet | 完成。两张同版式 2536×6447 原尺寸审图包含全部 64 帧和四个攻击示例，`npm test` 42/42 |
| ⑥ | PR 体积与判定覆盖记录 | 待做 |

正在做：无。可用 `python3 tools/boss/review_assets.py`（Pillow）重出两张审图。

下一块：⑥。统计各图集体积，记录审图中看到的判定覆盖差异。

第 ③ 块的沙漏骆驼头像初稿误画成主角云团。强化身份参考和沙漏特征后复绘通过。

审图见 [原尺寸帧](../art/contact_sheet_m2.1_boss.png) 和 [判定框、锚点](../art/contact_sheet_m2.1_boss_boxes.png)。图中绿色为本体、红色为危险部位、紫色十字为原点。莲蓬钟取本体/藤蔓 14/13 和 50/49 帧，海螺取第 7 和 17 帧。海螺的手部框与对应手掌同列展示。
