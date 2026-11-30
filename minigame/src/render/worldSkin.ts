// M3.10 Block 81: Minimal main-package hook for subpkg_worlds platform skins.
import { loadObservedSubpackage } from "../platform/diagnostics.ts";
import { platform } from "../platform/wx.ts";
import type { WorldSkinHost, WorldSkinLoader } from "../worldTheme/worldSkins.ts";
import type { Artwork } from "./artwork.ts";

let pkgLoad: Promise<boolean> | undefined;
let loader: WorldSkinLoader | null = null;
let gen = 0;

export function setWorldSkinLoaderForTest(custom: WorldSkinLoader | null) { loader = custom; pkgLoad = custom ? Promise.resolve(true) : undefined; }
export function resetWorldSkinForTest() { gen++; loader?.release(); loader = null; pkgLoad = undefined; }

function ensureLoader(): Promise<WorldSkinLoader | null> {
  if (loader) return Promise.resolve(loader);
  pkgLoad ??= new Promise<boolean>(resolve => {
    if (!platform.loadSubpackage) return resolve(false);
    loadObservedSubpackage({ name: "worlds", success: () => resolve(true), fail: () => resolve(false) });
  }).catch(() => false).then(ok => {
    if (!ok) pkgLoad = undefined;
    return ok;
  });
  return pkgLoad.then(ok => {
    if (!ok) return null;
    if (loader) return loader;
    try {
      const mod = typeof require === "function"
        ? require("./subpkg_worlds/game.js") as { createWorldSkins?: (host: WorldSkinHost) => WorldSkinLoader } : null;
      if (typeof mod?.createWorldSkins === "function") {
        const fs = platform.getFileSystemManager();
        loader = mod.createWorldSkins({
          createImage: () => platform.createImage(),
          readFileSync: (path, enc) => fs.readFileSync(path, enc),
        });
      }
    } catch { /* fallback to default clouds */ }
    return loader;
  });
}

export async function activateWorldSkin(world: number, art: Artwork): Promise<boolean> {
  if (loader?.activeWorld() !== world) art.setPlatformSkin(null);
  const token = ++gen;
  const skins = await ensureLoader();
  if (!skins || token !== gen) return false;
  const map = await skins.loadWorld(world);
  if (!map || token !== gen) return false;
  art.setPlatformSkin(map);
  return true;
}

export function clearWorldSkin(art: Artwork) {
  gen++;
  art.setPlatformSkin(null);
  loader?.release();
}
