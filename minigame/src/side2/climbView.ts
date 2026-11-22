import { FLIP, OBJECT, VIEW } from "../core/constants.ts";
import { startBounce } from "../core/player.ts";
import type { WorldMod } from "../core/types.ts";

export interface FlipHoverState {
  readonly remaining: number;
  readonly startedAt: number;
  readonly targetDirection: 1 | -1;
}

export interface FlipClimbMod extends Pick<WorldMod, "onLand" | "stepBefore" | "stepAfter" | "isOutOfView" | "onHurt" | "onReset"> {
  getHover(): FlipHoverState | null;
}

export function createFlipClimbMod(): FlipClimbMod {
  let hover: { remaining: number; startedAt: number; targetDirection: 1 | -1 } | null = null;
  return {
    getHover() {
      return hover;
    },
    onLand(world, obj) {
      const flip = world.player.flip;
      if (obj.type !== OBJECT.flipCloud || !flip) return;
      const p = world.player;
      // DEV_SPEC M3.3d §1: zero velocity and hover in place for FLIP.hoverTicks before the 6-tick switch.
      flip.cancel();
      p.vx = p.vy = p.coast = 0;
      p.heldGravity = 0;
      p.jumpBuffer = null;
      p.state = "standing";
      hover = { remaining: FLIP.hoverTicks, startedAt: world.tick, targetDirection: flip.direction === 1 ? -1 : 1 };
    },
    stepBefore(world) {
      if (!hover) return;
      const p = world.player;
      if (p.state === "dead" || world.result !== "playing" || !p.flip) {
        hover = null;
        return;
      }
      if (hover.remaining > 0) {
        hover.remaining--;
        p.vx = p.vy = p.coast = 0;
        p.heldGravity = 0;
        p.jumpBuffer = null;
        p.state = "standing";
        return;
      }
      hover = null;
      startBounce(p, "rise");
      p.landed = false;
      p.flip.queue(world.tick - 1);
    },
    stepAfter(world) {
      if (world.result === "finishing" && world.player.flip?.direction === -1) {
        hover = null;
        world.player.flip.reset();
      }
    },
    isOutOfView(world) {
      if (world.player.flip?.direction !== -1) return undefined;
      if (world.arena?.phase === "fight" && world.arena.boss?.ceilingRescue) return undefined;
      // DEV_SPEC M3.3d §1: inverted gravity dies past bottom + invertedDeathMargin; top edge does not kill.
      return world.player.y > world.camera + VIEW + FLIP.invertedDeathMargin;
    },
    onHurt() { hover = null; },
    onReset() { hover = null; },
  };
}
