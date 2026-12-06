// M3.2b / M3.3 / M3.3b: bundle each side chapter's module into a CommonJS file loaded with require().
// Follows the chapter table: minigame/src/<packageName>/index.ts -> minigame/<root>/<script>.
import { build } from "esbuild";
import { SIDE_CHAPTER_DEFS } from "../minigame/src/core/sideChapters.ts";

const release = process.argv.includes("--release");
const shared = {
  bundle: true, format: "cjs", target: "es2019", minify: release,
  define: { __RELEASE_BUILD__: release ? "true" : "false" }, logLevel: "warning",
};

for (const def of SIDE_CHAPTER_DEFS) {
  await build({
    ...shared, entryPoints: [`minigame/src/${def.packageName}/index.ts`],
    outfile: `minigame/${def.root}/${def.script}`,
  });
}

for (const [entry, outfile] of [
  ["minigame/src/tutorial/index.ts", "minigame/subpkg_tutorial/game.js"],
  ["minigame/src/bossFx/index.ts", "minigame/subpkg_boss/game.js"],
  ["minigame/src/worldTheme/thumbnails.ts", "minigame/subpkg_story/game.js"],
  ["minigame/src/worldTheme/worldSkins.ts", "minigame/subpkg_worlds/game.js"],
  ["minigame/src/skins/index.ts", "minigame/subpkg_skins/game.js"],
  ["minigame/src/achievements/index.ts", "minigame/subpkg_achievements/game.js"],
  ["minigame/src/amen/index.ts", "minigame/subpkg_amen/game.js"],
]) {
  await build({ ...shared, entryPoints: [entry], outfile });
}
