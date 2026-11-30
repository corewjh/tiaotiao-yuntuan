import { loadObservedSubpackage } from "./diagnostics.ts";
import { STORIES } from "../core/story.ts";
import type { StoryId } from "../core/story.ts";
import { saveStorySeen } from "./storage.ts";
import { platform } from "./wx.ts";
import type { WorldThumbHook, WorldThumbHost } from "../worldTheme/thumbnails.ts";

export const STORY_LOAD_TIMEOUT_MS = 3000;
let packageLoad: Promise<boolean> | undefined;
let worldThumbs: WorldThumbHook | null = null;

export function getWorldThumbs() { return worldThumbs; }
export function setWorldThumbs(hook: WorldThumbHook | null) { worldThumbs = hook; }
export function loadWorldThumbs(): WorldThumbHook | null {
  if (worldThumbs) return worldThumbs;
  try {
    const mod = typeof require === "function"
      ? require("./subpkg_story/game.js") as { createWorldThumbs?: (host: WorldThumbHost) => WorldThumbHook } : null;
    if (typeof mod?.createWorldThumbs === "function") {
      worldThumbs = mod.createWorldThumbs({ createImage: () => platform.createImage(), createCanvas: () => platform.createCanvas() });
    }
  } catch { /* fallback to sky */ }
  return worldThumbs;
}

export function preloadStoryPackage() {
  packageLoad ??= new Promise<boolean>(resolve => {
    if (!platform.loadSubpackage) return resolve(false);
    loadObservedSubpackage({ name: "story", success: () => resolve(true), fail: () => resolve(false) });
  }).catch(() => false).then(loaded => {
    if (!loaded) packageLoad = undefined;
    return loaded;
  });
  return packageLoad;
}

export async function loadStoryImage(id: StoryId): Promise<HTMLImageElement | null> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let expired = false;
  const deadline = new Promise<null>(resolve => {
    timeout = setTimeout(() => {
      expired = true;
      resolve(null);
    }, STORY_LOAD_TIMEOUT_MS);
  });
  const image = preloadStoryPackage().then(loaded => {
    if (!loaded || expired) return null;
    return new Promise<HTMLImageElement | null>(resolve => {
      const sprite = platform.createImage();
      sprite.onload = () => resolve(sprite);
      sprite.onerror = () => resolve(null);
      sprite.src = `subpkg_story/${STORIES[id].image}`;
    });
  }).catch(() => null);
  try {
    return await Promise.race([image, deadline]);
  } finally {
    clearTimeout(timeout);
  }
}

export async function playUnseenStories(ids: readonly StoryId[], seen: Set<StoryId>,
                                       play: (id: StoryId, image: HTMLImageElement) => Promise<void>) {
  for (const id of ids) {
    if (seen.has(id)) continue;
    const image = await loadStoryImage(id);
    if (!image) return;
    await play(id, image);
    seen.add(id);
    saveStorySeen(seen);
  }
}
