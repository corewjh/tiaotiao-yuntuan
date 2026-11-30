import { loadSubpackageOnce, resetSubpackageCache } from "../platform/diagnostics.ts";
import { platform } from "../platform/wx.ts";
import type { WorldSkinHost, WorldSkinLoader } from "../worldTheme/worldSkins.ts";
import type { Artwork } from "./artwork.ts";

let loader: WorldSkinLoader | null = null;
let gen = 0;

export function setWorldSkinLoaderForTest(custom: WorldSkinLoader | null) { loader = custom; }
export function resetWorldSkinForTest() { gen++; if (loader) loader.release(); loader = null; resetSubpackageCache("worlds"); }

function ensureLoader(): Promise<WorldSkinLoader | null> {
  if (loader) return Promise.resolve(loader);
  return loadSubpackageOnce("worlds").then(ok => {
    if (ok && !loader) {
      try {
        const m = typeof require === "function" ? require("./subpkg_worlds/game.js") as { createWorldSkins?: (h: WorldSkinHost) => WorldSkinLoader } : null;
        if (m && m.createWorldSkins) {
          const fs = platform.getFileSystemManager();
          loader = m.createWorldSkins({ createImage: () => platform.createImage(), readFileSync: (p, e) => fs.readFileSync(p, e) });
        }
      } catch {}
    }
    return loader;
  });
}

export function activateWorldSkin(world: number, art: Artwork, keep = false): Promise<boolean> {
  if (!keep && loader && loader.activeWorld() !== world) art.setPlatformSkin(null);
  const token = ++gen;
  return ensureLoader().then(s => !s || token !== gen ? null : s.loadWorld(world)).then(map => {
    if (!map || token !== gen) return false;
    art.setPlatformSkin(map);
    return true;
  });
}

export function clearWorldSkin(art: Artwork) {
  gen++;
  art.setPlatformSkin(null);
  if (loader) loader.release();
}
