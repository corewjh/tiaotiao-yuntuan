// M3.11 minimal main-package loader hook for subpkg_skins.
import { loadSubpackageOnce } from "../platform/diagnostics.ts";
import type { SkinPack } from "../skins/meta.ts";

let pack: SkinPack | null = null;
export function getSkinPack() { return pack; }
export function setSkinPackForTest(p: SkinPack | null) { pack = p; }
export function preloadSkinPack() {
  return pack ? Promise.resolve(true) : loadSubpackageOnce("skins").then(ok => {
    if (ok && !pack) {
      try {
        const m = typeof require === "function" ? require("./subpkg_skins/game.js") as { createSkinPack?: () => SkinPack } : null;
        if (m && m.createSkinPack) pack = m.createSkinPack();
      } catch {}
    }
    return !!pack;
  });
}
