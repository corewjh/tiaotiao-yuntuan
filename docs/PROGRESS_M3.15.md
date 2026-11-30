# M3.15 进度记录：彩蛋第 5 角色「阿闷」全套

## 交付内容

1. **独立分包 `subpkg_amen`（`232,801 B`）**：
   - `minigame/game.json` 注册 `amen` (`subpkg_amen`)；`tools/build-side-fx.mjs` 打包 `minigame/src/amen/index.ts` → `minigame/subpkg_amen/game.js`。
   - 用图像模型按 `art/style/icon_1024.png` 与 `story_end.jpg` 画风精绘 4 套完整 4×3 图集（每套 11 帧 `96×112` 脚底锚点 `(48, 112)` + `96×96` 居中头像），经 `tools/process_m315_amen.ts` 抠图压缩打包（总 PNG 仅 `203.2 KB`）：
     - `atlas_amen_base.{png,json}`：阿闷本体（暖雾灰小云团 + 冠顶金色小电卷）
     - `atlas_amen_rainbow.{png,json}`：阿闷 · 晴后彩虹（雨滴透明小雨衣 + 彩虹光环发箍）
     - `atlas_amen_storm.{png,json}`：阿闷 · 雷雨小霸王（双闪电金角发带 + 金边小披风）
     - `atlas_amen_crown.{png,json}`：阿闷 · 72 顶王冠礼服（红宝石金冠 + 金边雪白礼服披风）
     - `atlas_amen_portraits.{png,json}`：4 套头像合图（`base` / `skin-amen-rainbow` / `skin-amen-storm` / `crown_4`）
   - 预览复检图：`art/m315_amen_preview.png`，来源提示词登记于 `art/prompts.json` (`m315Amen`)。

2. **无剧透彩蛋解锁与专属加入演出**：
   - 未解锁前：选关页保持原 4 角色位（原布局像素不动），商店隐藏阿闷 2 套皮肤（`visibleCosmetics(false)` 保持 17 件 / 3 页），且 `buyCharacter` 禁止用星星提前购买阿闷。
   - 首次通关 `8-3` 看完结局四格漫画后自动解锁阿闷、保存角色进度、触发「第五朵云」成就并弹出 `subpkg_amen` 承载的「隐藏伙伴加入：阿闷！」全屏彩蛋演出，随后选关页平滑展开为 5 个角色位（对齐 `SKIN_BAR` 宽度 `644 px`），商店同步上架阿闷双套精绘皮肤。
   - 老档补发：已通关 `8-3`（`progress[24].cleared === true`）但尚未解锁阿闷的存档进入选关页时，自动触发同一套彩蛋演出并持久化解锁。
   - 开发版「全部解锁 开」支持直接预览第 5 位阿闷与两套商店皮肤（不写存档）。

3. **阿闷本体原特技与两套双段皮肤技能（全部零 Boss 本体增伤，数值标 `TODO(verify)` 集中于 `AMEN_SKILLS`）**：
   - **本体 & 72 王冠礼服「小雷阵雨」**：无敌期间头顶浮现迷你小雷云，每隔 `12` 帧向身周/下方（`rainRx = 38`, `[-16, 58]`）最近小怪或 Boss 召唤怪劈落小电光击飞（附 `amen_bolt` 闪电特效，不伤 Boss）。
   - **第 1 套「阿闷 · 晴后彩虹」（1500 星星）**：平时受击无敌闪烁延长 `+20` 帧（带柔和彩虹护晕）+ 落地踩云绽放落点彩虹微光；无敌期间每 `18` 帧展开半径 `34` 的七彩彩虹光幕弹飞周围小怪（不伤 Boss）。
   - **第 2 套「阿闷 · 雷雨小霸王」（1800 星星）**：平时二段跳脚底迸出电弧震飞正下方贴身小怪（不伤 Boss）；无敌期间每 `22` 帧精准劈落垂直闪电击飞屏内小怪（同屏至多 `2` 道，不伤 Boss）。
   - 登顶欢呼 / 击败 Boss / 结算动画（`cheer_4_0..3`）与选关/商店/无尽/HUD 头像均自动匹配当前所选阿闷外观（本体、两套皮肤、王冠礼服）。

4. **专属音效与 2 个隐藏成就联动**：
   - `tools/audio/make_amen_sfx.py` 离线合成并峰值对齐（`±0.0 dB`）：
     - `minigame/subpkg_sfx/sfx_death_4.mp3`（委屈闷雷咕噜 + 轻柔雨滴下落，`-9.1 dB`，`11,956 B`）
     - `minigame/subpkg_sfx/sfx_power_4.mp3`（清脆小雷鼓 + 水珠轻响，`-7.0 dB`，`11,015 B`）
   - `minigame/src/platform/audio.ts` 自动路由角色 4 死亡与无敌音效至 `subpkg_sfx`（未加载时平滑降级到主包默认音）。
   - `minigame/src/achievements/` 追加 2 个隐藏成就（总计 24 个 / 7,750 星星）：
     - `hidden_amen_join`「第五朵云」：迎接阿闷加入（+300 星星）
     - `hidden_amen_vs_thunder`「父子切磋」：用阿闷击败外传 1 雷雨云（+400 星星）

## 校验结果

- `npm run typecheck`：PASS
- `npm run build`：PASS
- `npm run size`：主包 `2,705,823 B`（`2.58 MiB` ≤ `4 MB`）；`subpkg_amen` = `232,801 B`（≤ `2 MB`）
- `minigame/game.js` 增量：相比 M3.14 后基线 `691,018 B` 增加 **`+4,794 B`**（`695,812 B`，严格 `≤ 5,120 B`）
- `npm test`：**696 / 696 PASS**（含新增 `tests/m315Amen.test.ts` 与未改动的回放黄金快照 `replay_m33b.json.gz`）
