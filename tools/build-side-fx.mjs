// M3.2b / M3.3 / M3.3b: bundle each side chapter's module into a CommonJS file loaded with require().
// Follows the chapter table: minigame/src/<packageName>/index.ts -> minigame/<root>/<script>.
import { build } from "esbuild";
import { SIDE_CHAPTER_DEFS } from "../minigame/src/core/sideChapters.ts";

for (const def of SIDE_CHAPTER_DEFS) {
  await build({
    entryPoints: [`minigame/src/${def.packageName}/index.ts`], bundle: true, format: "cjs", target: "es2019",
    outfile: `minigame/${def.root}/${def.script}`, logLevel: "warning",
  });
}

await build({
  entryPoints: ["minigame/src/tutorial/index.ts"], bundle: true, format: "cjs", target: "es2019",
  outfile: "minigame/subpkg_tutorial/game.js", logLevel: "warning",
});

await build({
  entryPoints: ["minigame/src/bossFx/index.ts"], bundle: true, format: "cjs", target: "es2019",
  outfile: "minigame/subpkg_boss/game.js", logLevel: "warning",
});

await build({
  entryPoints: ["minigame/src/worldTheme/thumbnails.ts"], bundle: true, format: "cjs", target: "es2019",
  outfile: "minigame/subpkg_story/game.js", logLevel: "warning",
});

await build({
  entryPoints: ["minigame/src/worldTheme/worldSkins.ts"], bundle: true, format: "cjs", target: "es2019",
  outfile: "minigame/subpkg_worlds/game.js", logLevel: "warning",
});

await build({
  entryPoints: ["minigame/src/skins/index.ts"], bundle: true, format: "cjs", target: "es2019",
  outfile: "minigame/subpkg_skins/game.js", logLevel: "warning",
});

await build({
  entryPoints: ["minigame/src/achievements/index.ts"], bundle: true, format: "cjs", target: "es2019",
  outfile: "minigame/subpkg_achievements/game.js", logLevel: "warning",
});

await build({
  entryPoints: ["minigame/src/amen/index.ts"], bundle: true, format: "cjs", target: "es2019",
  outfile: "minigame/subpkg_amen/game.js", logLevel: "warning",
});
