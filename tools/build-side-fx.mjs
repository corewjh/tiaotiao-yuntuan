// M3.2b / M3.3 / M3.3b: bundle the side-package modules into CommonJS files loaded with require().
// Gameplay scripts follow the chapter table: minigame/src/<packageName>/index.ts -> <root>/<script>.
import { build } from "esbuild";
import { SIDE_CHAPTER_DEFS } from "../minigame/src/core/sideChapters.ts";

const bundle = (entry, outfile) => build({
  entryPoints: [entry], bundle: true, format: "cjs", target: "es2019", outfile, logLevel: "warning",
});

for (const def of SIDE_CHAPTER_DEFS) {
  if (def.fxScript) await bundle(`minigame/src/fx/side${def.chapter}.ts`, `minigame/${def.root}/${def.fxScript}`);
  if (def.script) await bundle(`minigame/src/${def.packageName}/index.ts`, `minigame/${def.root}/${def.script}`);
}
