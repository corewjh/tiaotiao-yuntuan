// M3.15 subpkg_amen shared contract (type-only import in main bundle = 0 B emitted).
import type { World } from "../core/types.ts";
import type { ResolvedSkinFrame } from "../skins/meta.ts";

export interface AmenRevealArt {
  panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, key?: string): void;
  sprite(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, w?: number, h?: number): void;
}

export interface AmenPack {
  resolveFrame(skinId: string | undefined, key: string): ResolvedSkinFrame | null;
  resolvePortrait(skinId?: string): ResolvedSkinFrame | null;
  ensureSkin(skinId?: string): Promise<void>;
  releaseUnused(keepSlug?: string): void;
  drawFx(ctx: CanvasRenderingContext2D, world: Readonly<World>, x: number, y: number, dir: -1 | 1, camera: number, alpha: number): void;
  openReveal(): void;
  isRevealOpen(): boolean;
  advanceReveal(elapsedMs: number): void;
  touchReveal(x: number, y: number): boolean;
  drawReveal(ctx: CanvasRenderingContext2D, art: AmenRevealArt, view?: { x: number; y: number; width: number; height: number }): void;
}
