// M3.14 on-demand hand-illustrated skin atlas loader & LRU cache (bundled in subpkg_skins).
import type { CharacterId } from "../core/types.ts";
import { SKIN_META } from "./meta.ts";
import type { ResolvedSkinFrame, SkinFrameRect } from "./meta.ts";

interface WxAtlasHost {
  getFileSystemManager?: () => { readFileSync(path: string, encoding: string): string };
  createImage?: () => HTMLImageElement;
}

interface AtlasFile {
  image: string;
  frames: Record<string, SkinFrameRect>;
}

interface LoadedAtlas {
  image: HTMLImageElement;
  frames: Record<string, SkinFrameRect>;
}

const ROOT = "subpkg_skins";
const MAX_ACTION_CACHE = 3;

let portraits: LoadedAtlas | null = null;
let portraitsPending: Promise<void> | null = null;
const actionAtlases = new Map<string, LoadedAtlas>();
const actionPending = new Map<string, Promise<void>>();
const actionOrder: string[] = [];

function wxHost(): WxAtlasHost | null {
  return (globalThis as unknown as { wx?: WxAtlasHost }).wx ?? null;
}

function loadAtlasFile(name: string): Promise<LoadedAtlas> {
  return new Promise((resolve, reject) => {
    try {
      const host = wxHost();
      if (!host || !host.getFileSystemManager || !host.createImage) {
        reject(new Error("wx host unavailable"));
        return;
      }
      const fs = host.getFileSystemManager();
      const raw = fs.readFileSync(`${ROOT}/${name}.json`, "utf8");
      if (!raw) { reject(new Error(`empty ${name}.json`)); return; }
      const data = JSON.parse(raw) as AtlasFile;
      const img = host.createImage();
      img.onload = () => resolve({ image: img, frames: data.frames });
      img.onerror = () => reject(new Error(`image fail ${data.image}`));
      img.src = `${ROOT}/${data.image}`;
    } catch (e) {
      reject(e);
    }
  });
}

export function skinSlugFor(skinId: string | undefined, character: CharacterId = 0): string | null {
  if (!skinId) return null;
  if (skinId === "crown-palette") return `crown_${character}`;
  return SKIN_META[skinId]?.slug ?? null;
}

export function ensurePortraits(): Promise<void> {
  if (portraits) return Promise.resolve();
  if (portraitsPending) return portraitsPending;
  portraitsPending = loadAtlasFile("atlas_skin_portraits").then(loaded => {
    portraits = loaded;
    portraitsPending = null;
  }, () => {
    portraitsPending = null;
  });
  return portraitsPending;
}

function touchSlug(slug: string) {
  const idx = actionOrder.indexOf(slug);
  if (idx >= 0) actionOrder.splice(idx, 1);
  actionOrder.push(slug);
}

function evictExcess(keep?: ReadonlySet<string>) {
  while (actionOrder.length > MAX_ACTION_CACHE) {
    const oldest = actionOrder.find(s => !keep || !keep.has(s));
    if (!oldest) break;
    const idx = actionOrder.indexOf(oldest);
    if (idx >= 0) actionOrder.splice(idx, 1);
    const entry = actionAtlases.get(oldest);
    if (entry) {
      entry.image.src = "";
      actionAtlases.delete(oldest);
    }
  }
}

export function ensureSkinAtlas(skinId: string | undefined, character: CharacterId = 0): Promise<void> {
  if (character === 4) {
    const am = (globalThis as unknown as { __amenPack?: { ensureSkin(s?: string): Promise<void> } }).__amenPack;
    return am ? am.ensureSkin(skinId) : Promise.resolve();
  }
  const jobs: Promise<void>[] = [ensurePortraits()];
  const slug = skinSlugFor(skinId, character);
  if (slug && !actionAtlases.has(slug)) {
    let pending = actionPending.get(slug);
    if (!pending) {
      pending = loadAtlasFile(`atlas_skin_${slug}`).then(loaded => {
        actionAtlases.set(slug, loaded);
        touchSlug(slug);
        actionPending.delete(slug);
        evictExcess();
      }, () => {
        actionPending.delete(slug);
      });
      actionPending.set(slug, pending);
    }
    jobs.push(pending);
  } else if (slug) {
    touchSlug(slug);
  }
  return Promise.all(jobs).then(() => undefined);
}

export function releaseUnusedSkinAtlases(keepSlugs: readonly string[] = []) {
  const keep = new Set(keepSlugs);
  for (const slug of [...actionAtlases.keys()]) {
    if (keep.has(slug)) continue;
    const entry = actionAtlases.get(slug);
    if (entry) entry.image.src = "";
    actionAtlases.delete(slug);
    const idx = actionOrder.indexOf(slug);
    if (idx >= 0) actionOrder.splice(idx, 1);
  }
}

const CHEER_POSES = ["land", "dbl_0", "fall_0", "dbl_2"] as const;

function parseSpriteKey(key: string): { character: CharacterId; pose: string; portrait: boolean } | null {
  if (key === "player_inv" || key === "ui_char_locked") return null;
  if (key.startsWith("player_")) return { character: 0, pose: key.slice(7), portrait: false };
  const m = /^(?:p([1-3])_(.+)|ui_char_([0-3])|cheer_([0-3])_([0-3]))$/.exec(key);
  if (!m) return null;
  if (m[1]) return { character: Number(m[1]) as CharacterId, pose: m[2], portrait: false };
  if (m[4]) return { character: Number(m[4]) as CharacterId, pose: CHEER_POSES[Number(m[5])], portrait: false };
  return { character: Number(m[3]) as CharacterId, pose: "portrait", portrait: true };
}

export function resolveSkinFrame(skinId: string, key: string): ResolvedSkinFrame | null {
  const parsed = parseSpriteKey(key);
  if (!parsed) return null;
  if (parsed.portrait) {
    if (!portraits) {
      void ensurePortraits();
      return null;
    }
    const pKey = skinId === "crown-palette" ? `crown_${parsed.character}` : skinId;
    const frame = portraits.frames[pKey];
    return frame ? { image: portraits.image, frame } : null;
  }
  const slug = skinSlugFor(skinId, parsed.character);
  if (!slug) return null;
  const atlas = actionAtlases.get(slug);
  if (!atlas) {
    void ensureSkinAtlas(skinId, parsed.character);
    return null;
  }
  touchSlug(slug);
  const frame = atlas.frames[parsed.pose];
  return frame ? { image: atlas.image, frame } : null;
}

export function resolvePortraitFrame(skinId: string, character: CharacterId = 0): ResolvedSkinFrame | null {
  if (character === 4) {
    const am = (globalThis as unknown as { __amenPack?: { resolvePortrait(s?: string): ResolvedSkinFrame | null } }).__amenPack;
    return am ? am.resolvePortrait(skinId) : null;
  }
  if (!portraits) {
    void ensurePortraits();
    return null;
  }
  const pKey = skinId === "crown-palette" ? `crown_${character}` : skinId;
  const frame = portraits.frames[pKey];
  return frame ? { image: portraits.image, frame } : null;
}
