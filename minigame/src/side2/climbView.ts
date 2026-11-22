import { FLIP, MARKER, OBJECT, VIEW } from "../core/constants.ts";
import { isPlatform, objectBox } from "../core/objects.ts";
import { playerBox, startBounce } from "../core/player.ts";
import type { Player, World, WorldMod } from "../core/types.ts";

export const GOAL_FADE_TICKS = 6;
const CLOUD_HEIGHT = objectBox(OBJECT.platform).height;

export interface FlipHoverState {
  readonly remaining: number;
  readonly startedAt: number;
  readonly targetDirection: 1 | -1;
}

export interface GoalVisualState {
  readonly goalY: number | null;
  readonly intangible: boolean;
  readonly fadeAlpha: number;
}

export interface FlipClimbMod extends Pick<WorldMod, "onLand" | "stepBefore" | "isOutOfView" | "onHurt" | "onReset"> {
  getHover(): FlipHoverState | null;
  getGoalVisual(world: Readonly<World>): GoalVisualState;
}

function overlapsGoalRow(p: Readonly<Player>, goalY: number) {
  const box = playerBox(p);
  return p.y > goalY && p.y - box.height < goalY + CLOUD_HEIGHT;
}

function setGoalSolid(world: World, solid: boolean) {
  for (const obj of world.objects) {
    if (isPlatform(obj.type) && obj.param === MARKER.goal) obj.consumed = !solid;
  }
}

export function createFlipClimbMod(world: World): FlipClimbMod {
  const savedGoal = !world.arena ? world.goal : null;
  let hover: { remaining: number; startedAt: number; targetDirection: 1 | -1 } | null = null;
  let prevDirection: 1 | -1 = world.player.flip?.direction ?? 1;
  let waitGoalClear = false;
  let goalFadeAge: number = GOAL_FADE_TICKS;

  function syncGoalRow(w: World) {
    if (w.arena || savedGoal === null) return;
    const dir = w.player.flip?.direction ?? 1;
    if (dir === -1) {
      prevDirection = -1;
      waitGoalClear = false;
      goalFadeAge = 0;
      w.goal = null;
      setGoalSolid(w, false);
      return;
    }
    if (prevDirection === -1) {
      prevDirection = 1;
      waitGoalClear = overlapsGoalRow(w.player, savedGoal);
      goalFadeAge = 0;
    } else if (waitGoalClear && !overlapsGoalRow(w.player, savedGoal)) {
      waitGoalClear = false;
      goalFadeAge = 0;
    }
    if (waitGoalClear) {
      w.goal = null;
      setGoalSolid(w, false);
    } else {
      w.goal = savedGoal;
      setGoalSolid(w, true);
      if (goalFadeAge < GOAL_FADE_TICKS) goalFadeAge++;
    }
  }

  return {
    getHover() {
      return hover;
    },
    getGoalVisual(w) {
      if (w.arena || savedGoal === null) return { goalY: null, intangible: false, fadeAlpha: 1 };
      const inverted = w.player.flip?.direction === -1;
      const intangible = inverted || waitGoalClear;
      return {
        goalY: savedGoal,
        intangible,
        fadeAlpha: intangible ? 0 : Math.min(1, goalFadeAge / GOAL_FADE_TICKS),
      };
    },
    onLand(w, obj) {
      const flip = w.player.flip;
      if (obj.type !== OBJECT.flipCloud || !flip) return;
      const p = w.player;
      // DEV_SPEC M3.3d §1: zero velocity and hover in place for FLIP.hoverTicks before the 6-tick switch.
      flip.cancel();
      p.vx = p.vy = p.coast = 0;
      p.heldGravity = 0;
      p.jumpBuffer = null;
      p.state = "standing";
      hover = { remaining: FLIP.hoverTicks, startedAt: w.tick, targetDirection: flip.direction === 1 ? -1 : 1 };
    },
    stepBefore(w) {
      syncGoalRow(w);
      if (!hover) return;
      const p = w.player;
      if (p.state === "dead" || w.result !== "playing" || !p.flip) {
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
      p.flip.queue(w.tick - 1);
    },
    isOutOfView(w) {
      if (w.player.flip?.direction !== -1) return undefined;
      if (w.arena?.phase === "fight" && w.arena.boss?.ceilingRescue) return undefined;
      // DEV_SPEC M3.3e §2: crossing the goal line while inverted is fatal (goal clouds do not exist).
      if (!w.arena && savedGoal !== null && w.player.y < savedGoal) return true;
      // DEV_SPEC M3.3d §1: inverted gravity dies past bottom + invertedDeathMargin.
      return w.player.y > w.camera + VIEW + FLIP.invertedDeathMargin;
    },
    onHurt() { hover = null; },
    onReset(w) {
      hover = null;
      prevDirection = 1;
      waitGoalClear = false;
      goalFadeAge = GOAL_FADE_TICKS;
      if (!w.arena && savedGoal !== null) w.goal = savedGoal;
    },
  };
}
