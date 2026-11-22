// M3.2b / M3.3: bundle the side-package modules into CommonJS files loaded with require().
import { build } from "esbuild";

for (const side of [1, 2]) {
  await build({
    entryPoints: [`minigame/src/fx/side${side}.ts`],
    bundle: true, format: "cjs", target: "es2019",
    outfile: `minigame/subpkg_side${side}/fx.js`,
    logLevel: "warning",
  });
}

await build({
  entryPoints: ["minigame/src/side3/index.ts"],
  bundle: true, format: "cjs", target: "es2019",
  outfile: "minigame/subpkg_side3/side3.js",
  logLevel: "warning",
});
