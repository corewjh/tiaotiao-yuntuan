// M3.15 subpkg_amen entry point (bundled to minigame/subpkg_amen/game.js).
import { ensureAmenAtlas, releaseUnusedAmenAtlases, resolveAmenFrame, resolveAmenPortrait } from "./atlases.ts";
import { drawAmenFx } from "./fx.ts";
import { AmenReveal } from "./reveal.ts";
import type { AmenPack } from "./types.ts";

export { amenPortraitKeyFor, amenSlugFor, ensureAmenAtlas, ensureAmenPortraits, releaseUnusedAmenAtlases, resolveAmenFrame, resolveAmenPortrait } from "./atlases.ts";
export { drawAmenFx } from "./fx.ts";
export { AmenReveal } from "./reveal.ts";

export function createAmenPack(): AmenPack {
  const reveal = new AmenReveal();
  return {
    resolveFrame: resolveAmenFrame,
    resolvePortrait: resolveAmenPortrait,
    ensureSkin: ensureAmenAtlas,
    releaseUnused: releaseUnusedAmenAtlases,
    drawFx: drawAmenFx,
    openReveal() { reveal.show(); },
    isRevealOpen() { return reveal.open; },
    advanceReveal(ms) { reveal.advance(ms); },
    touchReveal(x, y) { return reveal.touch(x, y); },
    drawReveal(ctx, art, view) { reveal.draw(ctx, art, view); },
  };
}
