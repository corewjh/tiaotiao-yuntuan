# M3.2b 特效打磨

分支 `opus/m3-2b-fx`，基于 `origin/main` 的 `c6cbe09`。基线 427 项测试通过，主包 3,689,888 B（上限 3,695,008 B），`subpkg_side1` 1,795,523 B，`subpkg_side2` 1,454,043 B。

## 第 1 块 · 生成脚本、贴图与分包加载

- `tools/gen_fx_textures.ts` 生成外传 2 的 6 张、外传 1 的 6 张贴图（清单和大小见 `docs/ASSETS.md` §4.12）。
- 特效代码放分包：`minigame/src/fx/side{1,2}.ts` 由 `tools/build-side-fx.mjs` 打成 CommonJS 的 `subpkg_side{1,2}/fx.js`（`npm run build` 一并执行）。主包只在 `artwork.ts` 加载时 `require` 它们，并有 `fx/types.ts` 的类型和 `fx/files.ts` 的文件名清单。贴图或 `fx.js` 加载失败时 `art.fx1` / `art.fx2` 保持 undefined，不画特效，也不影响分包加载。加载不阻塞进关。
- 3 项新增测试：贴图可复现且尺寸正确、每分包增量 ≤ 150 KB、`fx.js` 是 CommonJS 且能 `create`。
- `npm test` 430 项通过，0 跳过，0 失败。`npm run typecheck`、`npm run build` 通过。主包 3,691,127 B（+1,239 B，含 esbuild 的 `__require` 垫片），外传 1 分包 1,810,504 B（+14,981 B），外传 2 分包 1,476,789 B（+22,746 B）。
