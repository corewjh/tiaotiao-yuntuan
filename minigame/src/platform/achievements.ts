import { loadSubpackageOnce } from "./diagnostics.ts";
import type { AchievementPack } from "../achievements/types.ts";

let pack: AchievementPack | null = null;
export const getAchievementPack = () => pack;
export const setAchievementPackForTest = (p: AchievementPack | null) => { pack = p; };
export function preloadAchievementPack() {
  return pack ? Promise.resolve(true) : loadSubpackageOnce("achievements").then(ok => {
    if (ok && !pack && typeof require === "function") {
      try {
        const m = require("./subpkg_achievements/game.js") as { createAchievementPack?: () => AchievementPack };
        if (m && m.createAchievementPack) pack = m.createAchievementPack();
      } catch {}
    }
    return !!pack;
  });
}
