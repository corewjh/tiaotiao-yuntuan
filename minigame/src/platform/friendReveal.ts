// M3.9 Block 77: Minimal main-package loader & contract for subpkg_friend/game.js.
import type { CharacterId } from "../core/types.ts";
import type { Artwork } from "../render/artwork.ts";
import type { FxViewport } from "../render/celebration.ts";
import { loadObservedSubpackage } from "./diagnostics.ts";

export const FRIEND_REVEAL_DELAY_MS = 300; // TODO(verify): wait 300 ms after crowns finish before opening cutscene.

export interface FriendRevealModule {
  readonly version: number;
  create(character: CharacterId, line?: string): unknown;
  advance(state: unknown, elapsedMs: number, paused?: boolean): { readonly sound: "new_friend" | null; readonly done: boolean };
  handleTap(state: unknown): boolean;
  draw(ctx: CanvasRenderingContext2D, art: Artwork, state: unknown, view: FxViewport): void;
}

let cache: FriendRevealModule | null = null;
let pending: Promise<FriendRevealModule | null> | null = null;
let settled = false;

export function resetFriendRevealLoaderCache() {
  cache = null;
  pending = null;
  settled = false;
}

export function getLoadedFriendReveal(): FriendRevealModule | null {
  return cache;
}

export function isFriendRevealSettled(): boolean {
  return settled;
}

export function ensureFriendRevealModule(): Promise<FriendRevealModule | null> {
  if (cache) return Promise.resolve(cache);
  if (pending) return pending;
  settled = false;
  pending = new Promise<FriendRevealModule | null>(done => {
    try {
      const path = "./subpkg_friend/game.js";
      loadObservedSubpackage({
        name: "friend",
        fail: () => done(null),
        success: () => {
          try {
            const mod = typeof require === "function" ? require(path) as FriendRevealModule : null;
            cache = mod && typeof mod.version === "number" ? mod : null;
          } catch {
            cache = null;
          }
          done(cache);
        },
      });
    } catch {
      done(null);
    }
  }).then(mod => {
    settled = true;
    if (!mod) pending = null;
    return mod;
  });
  return pending;
}
