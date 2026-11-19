# M2.8e sound split, locked card, extra stars

## 基线与工作约束

- 本地 main 已通过 `socks5h://127.0.0.1:10808` 拉取到 `c2c3ded`，随后新建 `codex/m2-polish2`。
- 拉取前工作区干净，未新增 stash；原有开发者工具 stash 保留，未 pop 或提交 project.config.json。
- 基线 251 个测试通过，主包 3,476,011 字节。
- 按四块顺序实现，每块 test、build（同时 typecheck、size）通过后才 commit/push；推后用 git status -sb 确认无 ahead。
- 不试玩、不开开发者工具预览、不截图。第 1–3 块不改 core/data；第 4 块仅对指定八关加／挪星星，其他物件、其余十六关及 endless_chunks 不变。

## 第 1 块：完成

实现：

- 保留标题音乐气泡入口，点击改为打开小面板；现有面板／按钮美术加文字绘制两个独立开关「音乐 开／关」「音效 开／关」，面板外点击仅关闭面板。
- 新增布尔本地键 sfxEnabled，缺键默认开；musicEnabled 保留原有默认与意义。两个开关互不影响，重新创建 audio 时分别读回。
- 音效关闭时停止当前音效池中正在播放的声音；audio.play 在占用／换源／计数前直接返回，统一涵盖 UI、登顶、王冠、特技与滚分。
- 两者都关时音乐气泡使用 ui_icon_music_off，其余组合用 ui_icon_music_on。

文件：

- `minigame/src/platform/audio.ts`
- `minigame/src/scenes/soundSettings.ts`（新增）
- `minigame/src/scenes/menu.ts`
- `minigame/src/index.ts`
- `tests/soundSettings.test.ts`（新增 5 个）
- `minigame/game.js`（构建产物）
- 本进度文件。

验证与旧 mock 适配：

- 全量 256 个测试全部通过，0 失败、0 跳过；新增 5 个全部通过。覆盖独立持久化／旧档缺键、关闭即停播及不占声道、BGM 与 SFX 互不影响、面板布局／命中／气泡图标，以及实际入口接线的 mock app 测试。
- 旧失败共同原因：三个文件的 getStorageSync mock 无视键名，一律返回 false；新增 sfxEnabled 后这表示已明确关闭音效，而不是旧档缺键，导致原音效文件／音量断言没有播放记录。
  1. `tests/powerHint.test.ts` 的 `orb pickup emits the existing event and the presentation carries the active character and correct power file`。
  2. `tests/powerHintRedo.test.ts` 的 `M2.8c: exit audio uses the existing boost file at 0.4 and pooled voices restore full volume for the next power`。
  3. `tests/resultFx.test.ts` 的 `crowns start 300 ms into score roll and emit one ascending pitch per crown at render-time intervals`。
- 经需求方明确授权，以上三个文件仅把存储 mock 改为：sfxEnabled 返回 undefined（缺键，默认开），其余所有键照旧返回 false；全部音效文件／音量／时机断言未改。不能扩大为所有非 musicEnabled 的键都返回 undefined。
- typecheck、build、diff --check 通过；主包 3,478,271 字节，比基线增加 2,260 字节。
- 提交：`feat: split music and sound effect settings`（`fd5ec23`，已推送，推后无 ahead）。

## 第 2 块：完成

- 删除标题 drawDiagnostics 调用、scenes/diagnostics.ts、audio.musicDebug 及其播放状态回调／字段。
- 移除分包耗时／进度／状态显示的数据收集及文字格式化；保留共享加载入口 loadObservedSubpackage、请求参数及成功／失败回调。调用方的缓存、重试、失败静音逻辑不变。
- DEVICE_TEST_BGM.md 改为纯听感清单：八个世界、Boss 切歌、回标题、后台恢复、两个开关及网络失败／恢复；不再要求读数或下载时间。
- 文件：minigame/src/index.ts、platform/audio.ts、platform/diagnostics.ts、删除 scenes/diagnostics.ts、tests/diagnostics.test.ts、docs/DEVICE_TEST_BGM.md、minigame/game.js、本进度。

按规格删除／改写的调试测试：

1. 删除 `readings are enabled only for develop and trial, including on a real device`：显示开关与 UI 均已删除。
2. 删除 `title diagnostics sit within the design area clear of buttons, logo and corner controls`：调试面板已不存在。
3. 原 `subpackage readings expose waiting, progress, elapsed success, failure and retry` 改验实际请求的失败／成功回调及重试，不再断言百分比／耗时／读数。
4. `the optional progress API is not required for successful package loading` 保留成功回调验证，去掉只供显示的 packageStatus 断言。
5. 原 BGM 观察用例去掉 musicDebug 断言，保留标题等待、主包 morning 立即播放、过期加载不抢曲、失败重试、night 曲目、后台暂停和音乐关闭的真实音频状态检查。

- 全量 254 个测试全过（移除 2 个只服务显示的测试），0 失败、0 跳过；typecheck、build、diff --check 通过。
- 主包 3,474,605 字节，比第 1 块减少 3,666 字节，比基线减少 1,406 字节。
- 提交：`chore: remove title diagnostics and retain package loading`（`8807fbb`，已推送，推后无 ahead）。

## 第 3 块：完成

- 未解锁说明卡只显示 ui_char_locked（原位置，112 px）、名字位置「？？？」、对应解锁条件和底部「点卡片外关闭」。不画实际角色头像／名字／特技／激活说明。
- characterIntroTap 仅在按已解锁处理时记录 seen；未解锁点击不切角色、不写 charIntroSeen。之后首次解锁选择会正常显示完整卡并记录，后续切换按既有 seen 规则处理。
- 开发版全部解锁原有 available 分支仍按已解锁处理；已解锁完整卡的文案／位置不变。无 core/data 改动。
- 文件：scenes/characterIntro.ts、render/characterIntro.ts、tests/characterIntro.test.ts、minigame/game.js、本进度。

按规格适配的两条旧测试：

1. `locked portraits open the skill card without switching or changing unlocks` 保留不切角色／解锁与关闭规则断言，增加 seen 数组不变、存储键未写入的断言。
2. `the card shows the portrait, exact skill copy, activation line and locked requirement` 改为 `the card hides locked identity and powers, while unlocked cards keep their full copy`：完整卡对四角色继续验证实际头像／名字／激活文案；未解锁三角色改验仅剪影／解锁条件／问号／关闭提示，杜绝特技泄露。

- 新增 1 个测试覆盖锁定预览不记录、解锁／开发解锁后首次完整卡、存储读回与后续切换。
- 全量 255 个测试全过，0 失败、0 跳过；typecheck、build、diff --check 通过。
- 主包 3,474,763 字节，比第 2 块增加 158 字节，比基线减少 1,248 字节。
- 提交：`fix: hide locked character details without recording intro`（`cc02879`，已推送，推后无 ahead）。

## 第 4 块：完成

实现与审计口径：

- 先实现 tools/levels/star_reach.ts，再进行原关审计和星星设计。直接复用 core 的 stepPlayer、playerBox、playerDamageBox、objectBox 及 JUMP／GRAVITY／WALK／RUN／滑行常量；枚举所有二段跳时机，位集传播整数 x、滑行速度和逻辑 tick 奇偶，区分普通、二段、弹簧、加速触达。
- 此为原坐标静态几何审计，不使用光球、无敌第三跳或角色特技；不计敌人伤害、移动与消隐时序，不宣称单条无伤路线可以一次收齐所有星星。八关原星均在此模型下可达，所以原星未移动、未删除；不可达坐标如表所示均为空。
- 新增 tools/levels/design_extra_stars.ts 生成 data/design/extra_stars.json，逐关记录 add／move／boost columns，以及全部关卡、非星星序列和无尽切片的原始指纹。反复生成时先剥离旧叠加，结果可复现。
- 每环正上方新增竖列 6–8 颗，全部有 boost 模式触达记录。竖向参考同世界自动上升路的间隔 12，优先用两倍间隔，狭窄空隙允许按整数微调并保留最小参考间距；不超过加速跳 190 的高度。横向仍在环的投影内，避开踏板、敌人的整个巡逻矩形和现有星星。得分环不作为实心障碍。
- 环列后仍不足 100 的关卡，在可达普通踏板之间补 45 颗，优先存档点之后，并包含相对踏板 72 单位的二段跳高度候选。总计新增 330 颗，无移动或删除。
- build_levels.py 从原版二进制完整重建后合并 extra_stars；无 reference 时自动在现有 levels24.json 上幂等叠加，也支持 --overlay-only。本地实际使用 reference/unpacked/nokia_n73 的原版二进制完整重建。
- 原始 24 关的全部非星星物件逐条保持；另 16 关的规范化原始对象子串逐字节指纹一致，endless_chunks.json 字节指纹一致。Boss approach 重建也保持原字节。
- 同步在 GAME_RULES §11 加 [本作] 说明，在 LEVELS.md 补星星数量、生成命令与静态审计口径。原物理和其余源码规则未改。

每关审计（总数／静态可达数）：

| id | 世界 | 原总数 | 原可达数 | 原不可达坐标 | 新增 | 移动 | 现总数 | 现可达数 | 现不可达坐标 | 各加速环新增列数 |
| --- | --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | --- | --- |
| 1 | 花海 | 100 | 100 | [] | 8 | 0 | 108 | 108 | [] | 8 |
| 4 | 夜林 | 69 | 69 | [] | 31 | 0 | 100 | 100 | [] | 8/8/8 |
| 7 | 荷塘 | 64 | 64 | [] | 36 | 0 | 100 | 100 | [] | 8/8 |
| 10 | 海滩 | 70 | 70 | [] | 30 | 0 | 100 | 100 | [] | 6/7 |
| 13 | 云端 | 79 | 79 | [] | 48 | 0 | 127 | 127 | [] | 8/8/8/8/8/8 |
| 16 | 天空海 | 79 | 79 | [] | 72 | 0 | 151 | 151 | [] | 8/8/8/8/8/8/8/8/8 |
| 19 | 沙漠 | 59 | 59 | [] | 41 | 0 | 100 | 100 | [] | 8/8/8/8/8 |
| 22 | 雷峰 | 100 | 100 | [] | 64 | 0 | 164 | 164 | [] | 8/8/8/8/8/8/8/8 |

文件与验证：

- 文件：tools/levels/star_reach.ts、design_extra_stars.ts、build_levels.py；data/design/extra_stars.json、data/levels24.json；docs/GAME_RULES.md、LEVELS.md、本进度；tests/extraStars.test.ts、tests/endless.test.ts；minigame/game.js 构建产物。第 4 块没有改 minigame/src 的 core／表现层源代码，没改其他物件、音频或图集。
- 新增 6 个测试全过：黄金跳高 54/104/190 与二段总高 74；全滑行速度、两种奇偶和边界的位集横移逐项对照实际 core；加速限定触达与孤立不可达玩具关；八关可达 ≥100／非星星与另 16 关字节不变／无尽字节不变；每环竖列与避障；Python 构建器在有 reference 和 overlay-only 两种路径下的字节复现。
- 已实际重跑设计器并比较 extra_stars.json 字节一致，再 overlay-only 重建 levels24.json 字节一致。完整 reference 重建亦经新测试验证。
- 全量 261 个测试全部通过，0 失败、0 跳过。
- 经需求方明确授权，tests/endless.test.ts 的 `rebuilding levels24 preserves the 24 levels and the eight Boss approaches byte for byte` 仅增加一行：向临时 data/design 复制 extra_stars.json。原临时项目缺少新增输入配置，重建的八关没有叠加星星，因此曾导致字节对比失败；补齐输入后原字节对比和其他全部断言逐条未改，重建测试通过。
- typecheck、build、diff --check 通过；主包 3,480,645 字节，比第 3 块增加 5,882 字节，比基线增加 4,634 字节，低于 4 MB。
- 提交：`feat: add reachable stars to eight climbing stages`（`2bca9c0`，已推送，推后无 ahead）。

## 交付记录

- 四块实现与检查均已完成、提交并推送；第 4 块推后 git status -sb 已确认无 ahead。
- Draft PR：[M2.8e sound split, locked card, extra stars #17](https://github.com/corewjh/tiaotiao-yuntuan/pull/17)，目标 main，来源 codex/m2-polish2。使用本机 gh 创建，未合并、未发布。

| 块 | 实现提交 | 测试通过数 | 主包字节数 |
| --- | --- | ---: | ---: |
| 1 | fd5ec23 | 256 | 3,478,271 |
| 2 | 8807fbb | 254 | 3,474,605 |
| 3 | cc02879 | 255 | 3,474,763 |
| 4 | 2bca9c0 | 261 | 3,480,645 |

- 本交付记录以独立文档提交补记第 4 块 hash 和 PR，不改变实现／构建／测试结果。
- 基线主包 3,476,011 字节，最终 3,480,645 字节，净增加 4,634 字节，低于 4 MB。
- 真机待确认：两个声音开关独立保存／停播、所有 UI 和战斗音效受控；八世界 BGM 与 Boss／标题／后台切换听感；未解锁剪影与解锁后首次完整卡；各加速环竖列和存档点之后新增星星的收集体验、动态敌人与移动／消失踏板时序下的实际路线。
- 不试玩、不开开发者工具预览、不截图；开发者工具 stash 保留，project.config.json 不提交。
