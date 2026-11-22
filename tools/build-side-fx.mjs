// M3.2b: bundle the side-package effect modules into minigame/subpkg_side{1,2}/fx.js (CommonJS, loaded with require()).
import { build } from "esbuild";

for (const side of [1, 2]) {
  await build({
    entryPoints: [`minigame/src/fx/side${side}.ts`],
    bundle: true, format: "cjs", target: "es2019",
    outfile: `minigame/subpkg_side${side}/fx.js`,
    logLevel: "warning",
  });
}
