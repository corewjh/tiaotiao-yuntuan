// M3.3: Side 3 (Portal) gameplay module, bundled into minigame/subpkg_side3/side3.js.
import { createBossFx } from "../bossFx/index.ts";
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import type { SideAttachContext, SideLevel } from "../platform/side.ts";
import { PORTAL, PortalController, movingPortalPeriod, movingPortalX } from "./portal.ts";
import type { PortalColor, PortalPairDef, PortalPairState, PortalRole } from "./portal.ts";
import { create as createFx } from "./fx.ts";
import type { Side3Fx } from "./fx.ts";
import { drawPortalBehind, drawPortalFront, portalFlashAlpha } from "./render.ts";
import { createRingBeastClass, isExitBlockedByProjectiles, RING_BEAST, RingBeast, shockwaveAngles } from "./ringBeast.ts";
import type { BossEntryConfig } from "./ringBeast.ts";

export const version = 1;

let fx: Side3Fx | undefined;

/** M3.3b-E: builds the portal effects from the loaded fx3_* textures; without them the canvas drawing is used. */
export function create(images: readonly HTMLImageElement[]): Side3Fx {
  fx = createFx(images);
  return fx;
}

export function dispose() {
  fx = undefined;
}
export {
  createBossFx,
  PORTAL, PortalController, movingPortalPeriod, movingPortalX,
  drawPortalBehind, drawPortalFront, portalFlashAlpha,
  RING_BEAST, RingBeast, createRingBeastClass, isExitBlockedByProjectiles, shockwaveAngles,
};
export type { PortalColor, PortalPairDef, PortalPairState, PortalRole, BossEntryConfig };

interface Side3LevelData {
  pairs?: PortalPairDef[];
  hintText?: string;
  bossEntryRows?: BossEntryConfig;
}

export function bossClass(level: SideLevel): BossClass | null {
  if (level.kind !== "boss") return null;
  const data = level.side3 as Side3LevelData | undefined;
  return createRingBeastClass(data?.bossEntryRows);
}

export function attach(world: World, level: SideLevel, context?: SideAttachContext) {
  const data = level.side3 as Side3LevelData | undefined;
  const portals = new PortalController(data?.pairs ?? [], world);
  const hint = level.hint && data?.hintText ? { x: level.hint.x, y: level.hint.y, text: data.hintText } : undefined;
  portals.drawBehind = (ctx, art, w, camera, alpha) => drawPortalBehind(ctx, art, portals, w, camera, alpha, hint, fx);
  portals.drawFront = (ctx, _art, w, camera, alpha) => drawPortalFront(ctx, portals, w, camera, alpha, fx);
  const baseStepAfter = portals.stepAfter.bind(portals);
  portals.stepAfter = w => {
    baseStepAfter(w);
    const rem = portals.flash?.remaining;
    if (rem === PORTAL.flashTicks) context?.playSideFx?.("s3_portal_in", 0.82);
    else if (rem === PORTAL.flashTicks - 2) context?.playSideFx?.("s3_portal_out", 0.88);
  };
  world.sideMod = portals;
}
