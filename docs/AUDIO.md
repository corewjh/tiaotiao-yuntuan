# 《跳跳云团》音频清单

题材：天空里圆滚滚的小云团从云底一路跳回天空岛。风格明亮、软萌、轻快，像清晨的天空。音频全部原创或可商用授权，**不得模仿《喜羊羊与灰太狼》主题曲或原版游戏任何音乐、音效**。

## 1. 通用规格
- 格式：音效 `.mp3`（或 `.m4a`）单声道 44.1 kHz；BGM `.mp3` 立体声 44.1 kHz、128 kbps。
- 响度：音效峰值 ≤ −1 dBTP，彼此响度一致；BGM 约 −16 LUFS，比音效低一档，不盖住音效。
- 音效时长：大多 0.1–0.5 秒，开头不留静音（按下即响）。
- BGM：60–90 秒**无缝循环**（首尾接上听不出断点），交付时注明循环点。
- 体积：全部音效合计 ≤ 300 KB；BGM 每首 ≤ 1.5 MB（走分包）。
- 命名：小写英文加下划线，放 `minigame/audio/`；同一事件有多个变体时加 `_1`、`_2`。
- 授权：每个文件在 `audio/LICENSE.md` 记录来源、作者、授权类型；AI 生成的注明工具。

## 2. 音效
| 文件名 | 触发时机 | 听感 |
|---|---|---|
| `sfx_jump` | 落在踏板上自动起跳 | 轻软的“噗”，有弹性 |
| `sfx_double_jump` | 二段跳 | 比起跳更亮、带上扬的“咻”和一点闪光声 |
| `sfx_spring` | 踩弹簧 | 夸张的“嘣～”弹簧声 |
| `sfx_boost` | 穿过加速环 | 快速上冲的呼啸 |
| `sfx_ring_score` | 穿过得分环 | 清脆铃声 + 碎裂 |
| `sfx_medal` | 吃星星 | 短促金币“叮”，连续吃时可以升调（准备 3 个音高变体） |
| `sfx_enemy_hit` | 玩家或光弹撞飞敌人 | 有力的“砰”，带一点喜感 |
| `sfx_curse_fire` | 蛋蛋团每发出一颗光弹 | 短促上扬的魔法音 |
| `sfx_new_friend` | 结算显示「新伙伴加入」时播放一次 | 明亮的三音上行 |
| `sfx_hurt` | 受伤 | 闷响 + 晕乎乎的下滑音 |
| `sfx_medal_scatter` | 受伤散落星星 | 一串金币撒开 |
| `sfx_vanish` | 消失踏板消散 | 云雾散开的“嘶” |
| `sfx_spike` | 碰到尖刺 | 尖锐短促 |
| `sfx_inv_get` | 原光球提示音，M2.8b 改按角色播放下列音效 | 闪亮上行琶音 |
| `sfx_power_0` | 小白团吃到无敌光球 | Muse 原创三段跳特技提示 |
| `sfx_power_1` | 粉粉团吃到无敌光球 | Muse 原创超高跳特技提示 |
| `sfx_power_2` | 懒懒团吃到无敌光球 | Muse 原创吸星星特技提示 |
| `sfx_power_3` | 蛋蛋团吃到无敌光球 | Muse 原创追踪光弹特技提示 |
| `sfx_extra_life` | 奖 1 命 | 欢快的三音小号角 |
| `sfx_time_warn` | 剩余时间少于 10 秒，每秒一次 | 轻滴答，不刺耳 |
| `sfx_death` | 死亡 | 下行滑音，失落但可爱 |
| `sfx_clear` | 过关 | 2–3 秒胜利短乐句 |
| `sfx_gameover` | 游戏结束 | 2–3 秒失落短乐句 |
| `sfx_ui_tap` | 点击按钮 | 柔和的“啵” |
| `sfx_ui_back` | 返回/关闭 | 比 tap 低一点的“啵” |
| `sfx_score_tick` | 结算界面分数滚动 | 很短的“嗒”，可高速连续播放 |

## 3. BGM
**本作不再有固定配乐**（2026-11-25 M3.5 块 40 需求方定）：
- 已删除全部固定配乐 MP3：`minigame/audio/bgm_morning.mp3`、整个 `minigame/subpkg_bgm/`（`bgm_title` / `bgm_day` / `bgm_dusk` / `bgm_night` / `bgm_boss`）、`minigame/subpkg_side1/bgm_weather.mp3`、`minigame/subpkg_side2/bgm_flip.mp3` 与 `minigame/subpkg_side3/bgm_portal.mp3`。
- 标题、主线各世界、Boss、无尽、外传 1–3 与剧情均不再播放固定配乐；玩家在「云之歌」关卡中创作并设为 BGM 后，可在这些场景循环播放自创 BGM（详见 M3.5 块 43–44b）。全部音效（`minigame/audio/sfx_*.mp3`）保持不变。

## 4. 交付
音效按上表放 `minigame/audio/`；云之歌八音盒单音采样 `n60.mp3..n84.mp3` 放 `minigame/subpkg_side4/samples/`。

## 5. 「云之歌」与自创 BGM 音频（M3.5–M3.6）
「云之歌」共 3 关（`401 B · 白云起音`、`402 G · 高云逐响`、`403 M · 漫云成曲`，均用 Muse 音乐盒引擎），全部共用 `minigame/subpkg_side4/samples/n60.mp3..n84.mp3`（C4–C6 共 25 音八音盒采样，WebAudio 预解码常驻内存，零新增音频文件）：
- **三张心情卡音乐档案（M3.6 块 59，与 `levelId` 解耦，`TODO(verify)`）**：关卡只决定高度与云种类，开局三张心情卡决定调式、速度、和声、首调唱名、前奏与收尾：
  - `morning`（清晨）：C 大调五声（`C D E G A`）、`116 BPM`、`C–Am–F–G`、`delay = 0.388 s`、垫底 `C3+G3`、升层根音 `C3`、前奏 `C5–E5–G5–A5`、收尾琶音 `C4–E4–G4–C5`。
  - `rainy`（雨天）：A 小调五声（`A C D E G`）、`104 BPM`、`Am–F–C–G`、`delay = 0.433 s`、垫底 `A2+E3`、升层根音 `A3`、前奏 `A4–C5–E5–G5`、收尾琶音 `A4–C5–E5–A5`。
  - `starry`（星空）：G 大调五声（`G A B D E`）、`126 BPM`、`G–Em–C–D`、`delay = 0.357 s`、垫底 `G3+D4`、升层根音 `G3`、前奏 `G4–B4–D5–E5`、收尾琶音 `G4–B4–D5–G5`。
- **统一时钟与独立发声（M3.5b 块 46–47 / M3.6 块 57 & 60）**：全部排程使用同一 WebAudio 上下文 `source.start(when)`（禁用 `setTimeout`/`setInterval` 与 `ConvolverNode`），切后台/锁屏恢复上下文并丢弃未播排程。云之歌关内音符与到顶乐谱线过渡动画均属玩法本身，一律发声，不受 BGM 或音效开关控制；关内踩普通云、弹簧云、消失云与二段跳剥离主线 `jump / spring / double_jump / vanish` 音效，取消主线到顶 `clear` 音效，三关无星星/无生命/无死亡音效（不改主线与外传 1–3）。
- **采样与音域**：默认 Muse 模式 `M` 读取关卡生成器写入的 `cloudDegrees`（级数 `0..4`），按当前心情五声音阶映射低/中/高三层（全落在 `C4–A6` 即 MIDI `60–93`，超过 `C6` 的部分由 `n84` 按 `playbackRate` 升调至最多 `1.6818×`，低音与垫底由 `n60` 降调）。
- **关内实时发声与到顶过渡（M3.5d 块 51–52 / M3.6 块 59–60）**：按当前心情 BPM 十六分格点吸附；距最近 16 分格 `≤ 40 ms` 触发踩准奖励（`+3 dB`、延音拉长、叠当前和弦内本心情五声音阶上方最近音 `-6 dB`）；附点八分 `DelayNode`（`0.75 × 60 / BPM`、`feedback = 0.25`、`wet = -12 dB`）+ 多 tap 混响；主和弦根音+五度（`-18 dB`）长音垫底与每层新云主音（`-15 dB`）短拨弦；消失云仅发截短音符（`-6 dB`、~120 ms，无碎裂「嗒」）；弹簧云 4 音本心情五声上行琶音（`70 ms` 间隔）；连踩同云防吵（每次 `-3 dB` 下限 `-12 dB`）。到顶播放 2.05–3.95 s 镜头拉远发光乐谱线过渡，按当前心情速度逐音点亮已录音符（>32 音按比例加速）并接 4 音心情前奏动机（可点击跳过）。无 WebAudio 时关内退回 ≤ 6 路 `InnerAudioContext`（仅旋律、无伴奏与对齐）。
- **局末成曲与「设为 BGM」（M3.5d 块 52–53 / M3.5e 块 56 / M3.6 块 59 & 61）**：第 1 小节固定放当前心情 4 个四分音符前奏（配第 1 和弦低音+垫底，仅第 1 遍）；第 2 小节起等长八分音符（每音 `1 × eighthSec`，按当前心情 BPM 计算，每 8 个音换 1 小节和弦），低音（第 1 拍根音 `-9 dB` / 第 3 拍五度 `-12 dB`）、开放五度垫底（`-18 dB`）与首音加重均按小节对齐，消失云保留同音截短 `0.18 s / -3 dB` + 余音（无「嗒」）。**整曲播两遍**（间空 1 拍，第 2 遍每音叠 `-6 dB` 和声），末落本心情主和弦 4 音上行琶音（`80 ms` 错峰）+ `DelayNode` 余音（`feedback = 0.42`、`wet = -9 dB`）。单遍截断末 `104` 音（13 小节），成曲主音量 `-6.0 dB`（`TODO(verify)`）。独立四按钮结算面板「设为 BGM」连同 `levelId` 与 `moodId` 存入 `customBgm`（`≤ 2 KB`）。
- **全游戏自创 BGM 播放（M3.5 块 44 / 44b / M3.5d 块 55 / M3.5e 块 56 / M3.6 块 59）**：
  - 由 `minigame/src/side4/customBgm.ts`（打包进 `subpkg_side4/side4.js`）实现，主包仅做按需懒加载与轻量状态同步。
  - 在标题、选关、主线、Boss、无尽、外传 1–3 与剧情过场循环播放（云之歌三关与云之歌关卡页禁播）；读档优先按 `moodId` 选用对应心情档案重建，旧档无 `moodId` 时按 `levelId` 兼容映射（`401 → morning`、`402 → starry`、`403 → rainy`），v2 时值字段重建时忽略、一律按 1 个八分处理，v1 旧版 3 元组照旧兼容、不报错、不清档；主音量 `-12 dB`（`TODO(verify)`）不盖过音效。
  - 仅使用 WebAudio 排程（不用 `setTimeout`/`setInterval`/`ConvolverNode`）；切后台暂停、回前台对齐下一小节强拍续播；关闭 BGM 开关（声音设置或暂停菜单）立即停止；若宿主无 WebAudio 则不播 BGM，并在云之歌局内调试面板记一次 `BGM退` fallback。
- **重建三关与验收**：运行 `node tools/levels/design_side4.ts` 重建 `minigame/subpkg_side4/levels.json`（含四角色无二段跳逐朵可达检查与零星星校验），再跑 `npm run build && npm run typecheck && npm test && npm run size`。
