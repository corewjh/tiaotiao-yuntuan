// M3.3: Side 3 (Portal) gameplay module, bundled into minigame/subpkg_side3/side3.js.
import type { Boss } from "../core/boss/boss.ts";
import type { Difficulty, World } from "../core/types.ts";
import type { SideLevel } from "../platform/side1.ts";
import { PORTAL, PortalController, movingPortalPeriod, movingPortalX } from "./portal.ts";
import type { PortalColor, PortalPairDef, PortalPairState } from "./portal.ts";
import { drawPortalBehind, drawPortalFront, portalFlashAlpha } from "./render.ts";
import { createRingBeastClass, isExitBlockedByProjectiles, RING_BEAST, RingBeast, shockwaveAngles } from "./ringBeast.ts";
import type { BossEntryConfig } from "./ringBeast.ts";

export const version = 1;
export {
  PORTAL, PortalController, movingPortalPeriod, movingPortalX,
  drawPortalBehind, drawPortalFront, portalFlashAlpha,
  RING_BEAST, RingBeast, createRingBeastClass, isExitBlockedByProjectiles, shockwaveAngles,
};
export type { PortalColor, PortalPairDef, PortalPairState, BossEntryConfig };

interface Side3LevelData {
  pairs?: PortalPairDef[];
  hintText?: string;
  bossEntryRows?: BossEntryConfig;
}

export function bossClass(level: SideLevel): (new (difficulty?: Difficulty) => Boss) | null {
  if (level.kind !== "boss") return null;
  const data = level.side3 as Side3LevelData | undefined;
  return createRingBeastClass(data?.bossEntryRows);
}

export function attach(world: World, level: SideLevel) {
  const data = level.side3 as Side3LevelData | undefined;
  const portals = new PortalController(data?.pairs ?? [], world);
  const hint = level.hint && data?.hintText ? { x: level.hint.x, y: level.hint.y, text: data.hintText } : undefined;
  portals.drawBehind = (ctx, art, w, camera, alpha) => drawPortalBehind(ctx, art, portals, w, camera, alpha, hint);
  portals.drawFront = (ctx, _art, w, camera, alpha) => drawPortalFront(ctx, portals, w, camera, alpha);
  world.sideMod = portals;
}
