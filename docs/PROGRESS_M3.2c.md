# M3.2c 外传统一入口 + 清理 perk_fbShield 图标帧

分支 `neon/m3-2c-side-hub`，基于 `origin/main` 的 `e00c4a1`。基线 460 项测试通过，主包 3,693,935 B（上限 3,699,055 B）。

## 第 1 块 · 清理 perk_fbShield 图标帧

- `minigame/assets/atlas_perks.json` 删除 `perk_fbShield` 帧；图集尺寸 `[492, 296]` 与其余 14 帧坐标不变。
- `minigame/assets/atlas_perks.png` 将 `x394 y198 96×96` 区域清为全透明（调色板索引 0），保持 colorType 3 调色板 PNG 与原调色板/透明度表不变（42,621 B → 40,142 B）。
- `art/prompts.json` 删除 `m210Perks.assets.perk_fbShield` 条目；全仓 `grep fbShield` 除文档与 `tests/perkPresentation.test.ts` 旧测试 filter 外无其余引用。
- 新增测试（`tests/sideHub.test.ts`）：校验 `atlas_perks.json` 与 `art/prompts.json` 均仅含当前 14 张卡且 `x394 y198 96×96` 区域全透明、保持 492×296 colorType 3。
- `npm test` 461 项通过，0 失败；`npm run typecheck`、`npm run build` 通过；主包 3,691,084 B（较基线 −2,851 B）。
