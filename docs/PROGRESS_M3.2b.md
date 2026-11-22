# M3.2b 特效打磨

分支 `opus/m3-2b-fx`，基于 `origin/main` 的 `c6cbe09`。基线 427 项测试通过，主包 3,689,888 B（上限 3,695,008 B），`subpkg_side1` 1,795,523 B，`subpkg_side2` 1,454,043 B。

## 第 1 块 · 生成脚本、贴图与分包加载

- `tools/gen_fx_textures.ts` 生成外传 2 的 6 张、外传 1 的 6 张贴图（清单和大小见 `docs/ASSETS.md` §4.12）。
- 特效代码放分包：`minigame/src/fx/side{1,2}.ts` 由 `tools/build-side-fx.mjs` 打成 CommonJS 的 `subpkg_side{1,2}/fx.js`（`npm run build` 一并执行）。主包只在 `artwork.ts` 加载时 `require` 它们，并有 `fx/types.ts` 的类型和 `fx/files.ts` 的文件名清单。贴图或 `fx.js` 加载失败时 `art.fx1` / `art.fx2` 保持 undefined，不画特效，也不影响分包加载。加载不阻塞进关。
- 3 项新增测试：贴图可复现且尺寸正确、每分包增量 ≤ 150 KB、`fx.js` 是 CommonJS 且能 `create`。
- `npm test` 430 项通过，0 跳过，0 失败。`npm run typecheck`、`npm run build` 通过。主包 3,691,127 B（+1,239 B，含 esbuild 的 `__require` 垫片），外传 1 分包 1,810,504 B（+14,981 B），外传 2 分包 1,476,789 B（+22,746 B）。

## 第 2 块 · 外传 2 特效（§2）

- 代码在 `minigame/src/fx/side2.ts`（打包成 `subpkg_side2/fx.js`）。主包只加三个钩子：`drawSky` 里用 `art.fx2.sky` 取代硬切的靛色叠层（没有 fx2 时仍是旧画法），`drawWorld` 里 `art.fx2.behind`（翻转云、气流）和 `art.fx2.front`（预警光带、速度线、波纹、闪白）。
- 状态 `FlipFxState` 只读世界，不改 core：用 `switchAt`（只读）精确得到触发 tick 和切换 tick（即使晚几 tick 才被观察到）；`world.player` / `world.objects` 换了对象（复活重建）、tick 倒退、Boss 阶段变化（重力重置）时立即清空，不放波纹和闪白。
- 效果与参数（均 TODO(verify)，见 `FX2`）：翻转后 20 帧靛色波纹（半径 24 → 354、透明度 0.72 渐隐）加一次 6 帧闪白（≤ 0.15）；倒坠叠层 12 帧平滑渐变；倒坠时 10 个光点 + 6 条气流线朝重力方向飘，速度随竖直速度增加，正常重力不画；翻转云箭头呼吸，触发后云身亮 10 帧，切换时箭头 8 帧翻转；Boss 预警 40 帧上下边缘靛色光带闪 2 次，气流线反向；重力 ×2 脉冲时 6 条速度线压向重力方向。
- 每帧 drawImage 上限 `FX2_MAX_DRAWS` = 33（≤ 40）。位置只来自 tick（含速度累积的 drift）和确定性哈希，没有 Math.random，每帧不分配对象。
- 12 项新增测试：叠层渐变、波纹和闪白曲线、箭头翻转、预警闪两次、气流方向与速度、触发和切换的精确日期、重复调用幂等、复活清理、Boss 阶段重置、drawImage 上限、确定性且不用 Math.random、非翻转世界不画。
- `npm test` 442 项通过，0 跳过，0 失败。`npm run typecheck`、`npm run build` 通过。主包 3,691,358 B（+1,470 B），外传 2 分包 1,490,233 B（+36,190 B，贴图 21,729 B + `fx.js` 14,461 B）。
