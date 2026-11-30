// M3.15 on-demand atlas loader & cache for Character 4 (阿闷) bundled in subpkg_amen.
import type { ResolvedSkinFrame, SkinFrameRect } from "../skins/meta.ts";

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

const ROOT = "subpkg_amen";
const MAX_ACTION_CACHE = 2;
const CHEER_POSES = ["land", "dbl_0", "fall_0", "dbl_2"] as const;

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

export function amenSlugFor(skinId?: string): string {
  if (skinId === "skin-amen-rainbow") return "rainbow";
  if (skinId === "skin-amen-storm") return "storm";
  if (skinId === "crown-palette") return "crown";
  return "base";
}

export function amenPortraitKeyFor(skinId?: string): string {
  if (skinId === "skin-amen-rainbow") return "skin-amen-rainbow";
  if (skinId === "skin-amen-storm") return "skin-amen-storm";
  if (skinId === "crown-palette") return "crown_4";
  return "base";
}

export function ensureAmenPortraits(): Promise<void> {
  if (portraits) return Promise.resolve();
  if (portraitsPending) return portraitsPending;
  portraitsPending = loadAtlasFile("atlas_amen_portraits").then(loaded => {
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

function evictExcess(keep?: string) {
  while (actionOrder.length > MAX_ACTION_CACHE) {
    const oldest = actionOrder.find(s => s !== keep);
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

export function ensureAmenAtlas(skinId?: string): Promise<void> {
  const jobs: Promise<void>[] = [ensureAmenPortraits()];
  const slug = amenSlugFor(skinId);
  if (!actionAtlases.has(slug)) {
    let pending = actionPending.get(slug);
    if (!pending) {
      pending = loadAtlasFile(`atlas_amen_${slug}`).then(loaded => {
        actionAtlases.set(slug, loaded);
        touchSlug(slug);
        actionPending.delete(slug);
        evictExcess(slug);
      }, () => {
        actionPending.delete(slug);
      });
      actionPending.set(slug, pending);
    }
    jobs.push(pending);
  } else {
    touchSlug(slug);
  }
  return Promise.all(jobs).then(() => undefined);
}

export function releaseUnusedAmenAtlases(keepSlug?: string) {
  for (const slug of [...actionAtlases.keys()]) {
    if (keepSlug && slug === keepSlug) continue;
    const entry = actionAtlases.get(slug);
    if (entry) entry.image.src = "";
    actionAtlases.delete(slug);
    const idx = actionOrder.indexOf(slug);
    if (idx >= 0) actionOrder.splice(idx, 1);
  }
}

function parseAmenKey(key: string): { pose: string; portrait: boolean } | null {
  if (key === "ui_char_4") return { pose: "portrait", portrait: true };
  if (key.startsWith("p4_")) return { pose: key.slice(3), portrait: false };
  const m = /^cheer_4_([0-3])$/.exec(key);
  if (m) return { pose: CHEER_POSES[Number(m[1])], portrait: false };
  return null;
}

export function resolveAmenPortrait(skinId?: string): ResolvedSkinFrame | null {
  if (!portraits) {
    void ensureAmenPortraits();
    return null;
  }
  const pKey = amenPortraitKeyFor(skinId);
  const frame = portraits.frames[pKey] ?? portraits.frames.base;
  return frame ? { image: portraits.image, frame } : null;
}

export function resolveAmenFrame(skinId: string | undefined, key: string): ResolvedSkinFrame | null {
  const parsed = parseAmenKey(key);
  if (!parsed) return null;
  if (parsed.portrait) return resolveAmenPortrait(skinId);
  const slug = amenSlugFor(skinId);
  const atlas = actionAtlases.get(slug) ?? (slug !== "base" ? actionAtlases.get("base") : undefined);
  if (!actionAtlases.has(slug)) void ensureAmenAtlas(skinId);
  if (!atlas) return null;
  touchSlug(slug);
  const frame = atlas.frames[parsed.pose];
  return frame ? { image: atlas.image, frame } : null;
}
