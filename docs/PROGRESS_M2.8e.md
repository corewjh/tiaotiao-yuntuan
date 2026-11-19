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
- 提交：`fix: hide locked character details without recording intro`（提交号后续补记）。

下一块：第 4 块先实现 star_reach 可达性工具，审计八关，再经 extra_stars.json 和关卡构建器加／挪星星；其他物件、十六关和 endless_chunks 逐字节保留。
