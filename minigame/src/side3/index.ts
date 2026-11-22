// M3.3: Side 3 (Portal) gameplay module, bundled into minigame/subpkg_side3/side3.js.
import type { World } from "../core/types.ts";
import type { SideLevel } from "../platform/side1.ts";
import { PORTAL, PortalController, movingPortalPeriod, movingPortalX } from "./portal.ts";
import type { PortalColor, PortalPairDef, PortalPairState } from "./portal.ts";
import { drawPortalBehind, drawPortalFront, portalFlashAlpha } from "./render.ts";

export const version = 1;
export { PORTAL, PortalController, movingPortalPeriod, movingPortalX, drawPortalBehind, drawPortalFront, portalFlashAlpha };
export type { PortalColor, PortalPairDef, PortalPairState };

export function attach(world: World, level: SideLevel) {
  const data = level.side3 as { pairs?: PortalPairDef[]; hintText?: string } | undefined;
  const portals = new PortalController(data?.pairs ?? [], world);
  const hint = level.hint && data?.hintText ? { x: level.hint.x, y: level.hint.y, text: data.hintText } : undefined;
  portals.drawBehind = (ctx, art, w, camera, alpha) => drawPortalBehind(ctx, art, portals, w, camera, alpha, hint);
  portals.drawFront = (ctx, _art, w, camera, alpha) => drawPortalFront(ctx, portals, w, camera, alpha);
  world.sideMod = portals;
}
