// M3.12 minimal main-package loader hook for subpkg_achievements.
import { loadSubpackageOnce } from "./diagnostics.ts";
import type { AchievementPack } from "../achievements/types.ts";

let pack: AchievementPack | null = null;
export function getAchievementPack() { return pack; }
export function setAchievementPackForTest(p: AchievementPack | null) { pack = p; }
export function preloadAchievementPack() {
  return pack ? Promise.resolve(true) : loadSubpackageOnce("achievements").then(ok => {
    if (ok && !pack) {
      try {
        const m = typeof require === "function"
          ? require("./subpkg_achievements/game.js") as { createAchievementPack?: () => AchievementPack }
          : null;
        if (m && m.createAchievementPack) pack = m.createAchievementPack();
      } catch {}
    }
    return !!pack;
  });
}
