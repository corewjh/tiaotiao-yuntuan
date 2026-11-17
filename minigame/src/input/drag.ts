import { COAST_DECAY, COAST_INTERVAL, VIEW } from "../core/constants.ts";
import type { Player } from "../core/types.ts";

// GAME_RULES §10. TODO(verify): Tune these thresholds on a device.
const DRAG_GAIN = 1.5;
const TAP_TIME_MS = 180;
const DRAG_DISTANCE = 8;
const ARRIVAL_DISTANCE = 2;

export interface TouchScale {
  design: number; // Screen pixels per design pixel, for the gesture threshold.
  world: number; // Screen pixels per game unit, for the target position.
}

type Motion = Pick<Player, "x" | "vx" | "coast">;

interface Finger {
  id: number;
  startX: number;
  startedAt: number;
  anchorX: number;
  anchorTarget: number;
  scale: TouchScale;
  maxTravel: number;
}

function coastDistance(coast: number, nextTick: number) {
  let distance = 0;
  for (let speed = Math.abs(coast); speed > 0; nextTick++) {
    distance += speed;
    if (nextTick % COAST_INTERVAL === 0) speed = Math.max(0, speed - COAST_DECAY);
  }
  return distance;
}

export class Drag {
  targetX: number | null = null;
  direction: "L" | "R" | null = null;
  private finger: Finger | null = null;

  start(id: number, x: number, time: number, playerX: number, scale: TouchScale) {
    if (this.finger) return;
    this.finger = { id, startX: x, startedAt: time, anchorX: x,
      anchorTarget: this.targetX ?? playerX, scale, maxTravel: 0 };
  }

  move(id: number, x: number) {
    const finger = this.finger;
    if (!finger || finger.id !== id) return;
    finger.maxTravel = Math.max(finger.maxTravel, Math.abs(x - finger.startX) / finger.scale.design);
    if (finger.maxTravel <= DRAG_DISTANCE) return;
    const target = finger.anchorTarget + (x - finger.anchorX) / finger.scale.world * DRAG_GAIN;
    this.targetX = Math.max(0, Math.min(VIEW, target));
    if (this.targetX === 0 || this.targetX === VIEW) {
      finger.anchorX = x;
      finger.anchorTarget = this.targetX;
    }
  }

  end(id: number, x: number, time: number) {
    const finger = this.finger;
    if (!finger || finger.id !== id) return false;
    this.move(id, x);
    this.finger = null;
    return time - finger.startedAt < TAP_TIME_MS && finger.maxTravel < DRAG_DISTANCE;
  }

  cancel(id: number) {
    if (this.finger?.id === id) this.finger = null;
  }

  update(player: Readonly<Motion>, nextTick: number) {
    this.direction = null;
    if (this.targetX === null) return;
    const diff = this.targetX - player.x;
    // After even-frame decay, coast can be zero a frame before vx becomes zero.
    // Release through that last frame so a target within the arrival band can settle.
    if (Math.abs(diff) <= ARRIVAL_DISTANCE && player.coast === 0) {
      if (player.vx === 0) this.targetX = null;
      return;
    }
    if (Math.abs(diff) > coastDistance(player.coast, nextTick)) this.direction = diff < 0 ? "L" : "R";
  }

  reset() {
    this.finger = this.targetX = this.direction = null;
  }
}
