import { COAST_DECAY, COAST_INTERVAL, VIEW } from "../core/constants.ts";
import type { Player } from "../core/types.ts";

// GAME_RULES §10. TODO(verify): Tune these thresholds on a device.
const DRAG_GAIN = 1.5;
const TAP_TIME_MS = 180;
const DRAG_DISTANCE = 8;
const ARRIVAL_DISTANCE = 2;
const START_DISTANCE = 6;
const TARGET_CHANGE_DISTANCE = 1;
const PUSH_UP_DISTANCE = 24;
const RELEASE_UP_DISTANCE = 12;

export interface TouchScale {
  design: number; // Screen pixels per design pixel, for the gesture threshold.
  world: number; // Screen pixels per game unit, for the target position.
}

type Motion = Pick<Player, "x" | "vx" | "coast">;

interface Finger {
  id: number;
  startX: number;
  startY: number;
  startedAt: number;
  anchorX: number;
  anchorTarget: number;
  acceptedTarget: number;
  scale: TouchScale;
  maxTravel: number;
  pushingUp: boolean;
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

  get heldJump() { return this.finger?.pushingUp ? this.direction ?? "M" : null; }

  start(id: number, x: number, y: number, time: number, playerX: number, scale: TouchScale) {
    if (this.finger) return;
    const target = this.targetX ?? playerX;
    this.finger = { id, startX: x, startY: y, startedAt: time, anchorX: x,
      anchorTarget: target, acceptedTarget: target, scale, maxTravel: 0, pushingUp: false };
  }

  move(id: number, x: number, y: number) {
    const finger = this.finger;
    if (!finger || finger.id !== id) return;
    const up = (finger.startY - y) / finger.scale.design;
    finger.pushingUp = finger.pushingUp ? up >= RELEASE_UP_DISTANCE : up > PUSH_UP_DISTANCE;
    finger.maxTravel = Math.max(finger.maxTravel, Math.abs(x - finger.startX) / finger.scale.design);
    if (finger.maxTravel <= DRAG_DISTANCE) return;
    const rawTarget = finger.anchorTarget + (x - finger.anchorX) / finger.scale.world * DRAG_GAIN;
    const target = Math.max(0, Math.min(VIEW, rawTarget));
    if (Math.abs(target - finger.acceptedTarget) >= TARGET_CHANGE_DISTANCE) {
      this.targetX = finger.acceptedTarget = target;
    }
    if (target === 0 || target === VIEW) {
      finger.anchorX = x;
      finger.anchorTarget = target;
    }
  }

  end(id: number, x: number, y: number, time: number) {
    const finger = this.finger;
    if (!finger || finger.id !== id) return false;
    this.move(id, x, y);
    this.finger = null;
    return time - finger.startedAt < TAP_TIME_MS && finger.maxTravel < DRAG_DISTANCE;
  }

  cancel(id: number) {
    if (this.finger?.id === id) this.finger = null;
  }

  update(player: Readonly<Motion>, nextTick: number) {
    const previous = this.direction;
    this.direction = null;
    if (this.targetX === null) return;
    const diff = this.targetX - player.x;
    const distance = Math.abs(diff);
    // After even-frame decay, coast can be zero a frame before vx becomes zero.
    // Release through that last frame so a target within the arrival band can settle.
    if (distance <= ARRIVAL_DISTANCE && player.coast === 0) {
      if (player.vx === 0) this.targetX = null;
      return;
    }
    const direction = diff < 0 ? "L" : "R";
    const glide = Math.sign(player.coast) === Math.sign(diff) ? coastDistance(player.coast, nextTick) : 0;
    if (direction !== previous) {
      const sliding = previous === null && player.vx !== 0;
      const start = START_DISTANCE + (sliding ? TARGET_CHANGE_DISTANCE : 0);
      if (distance <= start || (sliding && distance - glide <= TARGET_CHANGE_DISTANCE)) return;
    }
    if (distance > glide) this.direction = direction;
  }

  reset() {
    this.finger = this.targetX = this.direction = null;
  }
}
