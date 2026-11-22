import { CAMERA_LINE, VIEW } from "../core/constants.ts";
import type { WorldMod } from "../core/types.ts";

export const flipClimbView: Pick<WorldMod, "stepCamera" | "isOutOfView"> = {
  stepCamera(world) {
    const { player } = world;
    if (player.flip?.direction !== -1) return false;
    if (player.landed) {
      // DEV_SPEC M3.3c §2: mirror the follow line and advance only on a cloud-bottom bounce.
      world.camera = Math.max(world.cameraTop, Math.min(world.camera, player.y - VIEW * (1 - CAMERA_LINE)));
    }
    return true;
  },
  isOutOfView(world) {
    if (world.player.flip?.direction !== -1) return undefined;
    if (world.arena?.phase === "fight" && world.arena.boss?.ceilingRescue) return undefined;
    return world.player.y < world.camera;
  },
};
