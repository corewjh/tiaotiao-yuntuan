import { loadSubpackageOnce, resetSubpackageCache } from "../platform/diagnostics.ts";
import { platform } from "../platform/wx.ts";
import type { PlatformFrame, PlatformSkinMap, WorldSkinHost, WorldSkinLoader } from "../worldTheme/worldSkins.ts";
import type { Artwork } from "./artwork.ts";

let loader: WorldSkinLoader | null = null;
let sideImg: HTMLImageElement | null = null;
let gen = 0;

function dropSideImg() { if (sideImg) { sideImg.src = ""; sideImg = null; } }
export function setWorldSkinLoaderForTest(custom: WorldSkinLoader | null) { loader = custom; }
export function resetWorldSkinForTest() { gen++; dropSideImg(); if (loader) loader.release(); loader = null; resetSubpackageCache("worlds"); }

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
  dropSideImg();
  if (!keep && loader && loader.activeWorld() !== world) art.setPlatformSkin(null);
  const token = ++gen;
  return ensureLoader().then(s => !s || token !== gen ? null : s.loadWorld(world)).then(map => {
    if (!map || token !== gen) return false;
    art.setPlatformSkin(map);
    return true;
  });
}

export function activateSideSkin(chapter: number, art: Artwork): Promise<boolean> {
  art.setPlatformSkin(null);
  dropSideImg();
  if (loader) loader.release();
  const token = ++gen;
  return Promise.resolve().then(async () => {
    try {
      const root = `subpkg_side${chapter}`;
      const raw = platform.getFileSystemManager().readFileSync(`${root}/atlas_side${chapter}_skin.json`, "utf8");
      const atlas = JSON.parse(raw) as { image?: string; frames?: Record<string, PlatformFrame> };
      if (!atlas.image || !atlas.frames) return false;
      const img = await new Promise<HTMLImageElement | null>(done => {
        const sp = platform.createImage();
        sp.onload = () => done(sp);
        sp.onerror = () => done(null);
        sp.src = `${root}/${atlas.image}`;
      });
      if (!img) return false;
      if (token !== gen) { img.src = ""; return false; }
      const map: PlatformSkinMap = new Map();
      for (const k in atlas.frames) if (k.startsWith("plat_")) map.set(k, { image: img, frame: atlas.frames[k] });
      const f = atlas.frames;
      if (f.enemy_0 && f.enemy_1 && f.enemy_hit) {
        for (let t = 10; t <= 16; t++) {
          map.set(`enemy${t}_0`, { image: img, frame: f.enemy_0 });
          map.set(`enemy${t}_1`, { image: img, frame: f.enemy_1 });
          map.set(`enemy${t}_hit`, { image: img, frame: f.enemy_hit });
        }
      }
      sideImg = img;
      art.setPlatformSkin(map);
      return true;
    } catch { return false; }
  });
}

export function clearWorldSkin(art: Artwork) {
  gen++;
  dropSideImg();
  art.setPlatformSkin(null);
  if (loader) loader.release();
}
