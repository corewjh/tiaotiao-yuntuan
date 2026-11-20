import { COAST_DECAY, COAST_INTERVAL, HURT_RUN, RUN, VIEW, WALK } from "../core/constants.ts";
import type { Player } from "../core/types.ts";

// [本作] GAME_RULES §10 触屏 B. TODO(verify): Check the gains and thresholds on a device.
const DRAG_GAIN = { low: 1.5, mid: 2.5, high: 3.5 } as const;
export type DragSensitivity = keyof typeof DRAG_GAIN;
export const DEFAULT_DRAG_SENSITIVITY: DragSensitivity = "mid";
const TAP_TIME_MS = 180;
const DRAG_DISTANCE = 6;
const ARRIVAL_DISTANCE = 2;
const START_DISTANCE = 4;
// [本作] TODO(verify): §10 restarts while coasting keep one extra unit against jitter.
const COAST_RESTART_MARGIN = 1;
const TARGET_CHANGE_DISTANCE = 1;
const PUSH_UP_DISTANCE = 24;
const RELEASE_UP_DISTANCE = 12;

export interface TouchScale {
  design: number; // Screen pixels per design pixel, for the gesture threshold.
  world: number; // Screen pixels per game unit, for the target position.
}

type Motion = Pick<Player, "x" | "vx" | "coast" | "state">;

interface Finger {
  id: number;
  startX: number;
  startY: number;
  startedAt: number;
  anchorX: number;
  anchorTarget: number;
  acceptedTarget: number;
  scale: TouchScale;
  gain: number;
  maxHorizontal: number;
  maxTravel: number;
  enteredUp: boolean;
  pushingUp: boolean;
}

function coastDistance(coast: number, nextTick: number, decay: number) {
  let distance = 0;
  for (let speed = Math.abs(coast); speed > 0; nextTick++) {
    distance += speed;
    if (nextTick % COAST_INTERVAL === 0) speed = Math.max(0, speed - decay);
  }
  return distance;
}

function stoppingDistance(speed: number, tick: number, decay: number) {
  const coast = tick % COAST_INTERVAL === 0 ? Math.max(0, speed - decay) : speed;
  return speed + coastDistance(coast, tick + 1, decay);
}

export class Drag {
  targetX: number | null = null;
  direction: "L" | "R" | null = null;
  private resumedCoast = false;
  private coastStartTarget: number | null = null;
  private finger: Finger | null = null;

  get heldJump() { return this.finger?.pushingUp ? this.direction ?? "M" : null; }

  start(id: number, x: number, y: number, time: number, playerX: number, scale: TouchScale,
        sensitivity: DragSensitivity) {
    if (this.finger) return;
    const target = this.targetX ?? playerX;
    this.finger = { id, startX: x, startY: y, startedAt: time, anchorX: x,
      anchorTarget: target, acceptedTarget: target, scale, gain: DRAG_GAIN[sensitivity], maxHorizontal: 0, maxTravel: 0, enteredUp: false, pushingUp: false };
  }

  move(id: number, x: number, y: number) {
    const finger = this.finger;
    if (!finger || finger.id !== id) return;
    const up = (finger.startY - y) / finger.scale.design;
    finger.pushingUp = finger.pushingUp ? up >= RELEASE_UP_DISTANCE : up > PUSH_UP_DISTANCE;
    // [本作] TODO(verify): §10 tap uses the farthest 2D excursion; drag still uses horizontal travel.
    finger.enteredUp ||= finger.pushingUp;
    const dx = (x - finger.startX) / finger.scale.design;
    finger.maxTravel = Math.max(finger.maxTravel, Math.hypot(dx, up));
    finger.maxHorizontal = Math.max(finger.maxHorizontal, Math.abs(dx));
    if (finger.maxHorizontal <= DRAG_DISTANCE) return;
    const rawTarget = finger.anchorTarget + (x - finger.anchorX) / finger.scale.world * finger.gain;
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
    return !finger.enteredUp && time - finger.startedAt < TAP_TIME_MS && finger.maxTravel < DRAG_DISTANCE;
  }

  cancel(id: number) {
    if (this.finger?.id === id) this.finger = null;
  }

  update(player: Readonly<Motion>, nextTick: number, startDistance = START_DISTANCE, movementScale = 1) {
    const wasResumed = this.resumedCoast;
    this.resumedCoast = false;
    const previous = this.direction;
    this.direction = null;
    if (previous !== null || player.vx === 0 || this.targetX === null) this.coastStartTarget = this.targetX;
    this.coastStartTarget ??= player.x;
    if (this.targetX === null) return;
    const diff = this.targetX - player.x;
    const distance = Math.abs(diff);
    const direction = diff < 0 ? "L" : "R";
    const continuing = direction === previous;
    const runSpeed = (player.state === "hurt" ? HURT_RUN : RUN) * movementScale;
    const coastDecay = COAST_DECAY * movementScale;
    if (player.vx === 0) {
      if (distance <= ARRIVAL_DISTANCE) this.targetX = null;
      if (distance <= startDistance) return;
    } else if (Math.sign(player.vx) !== Math.sign(diff)) {
      const threshold = startDistance + (previous === null ? COAST_RESTART_MARGIN : 0);
      if (distance > threshold) this.direction = direction;
      return;
    } else if (!continuing) {
      // [本作] TODO(verify): §10 resume before rest when the target is beyond the coast endpoint.
      if ((this.targetX - this.coastStartTarget) * Math.sign(player.vx) <= 0) return;
      const coast = player.state === "hurt" ? Math.min(runSpeed, Math.abs(player.coast)) : player.coast;
      if (distance <= startDistance + COAST_RESTART_MARGIN
        || distance - coastDistance(coast, nextTick, coastDecay) <= COAST_RESTART_MARGIN) return;
    }

    // Budget this tick's input and all later coast ticks. Holding can raise the speed to RUN immediately.
    const speed = continuing ? runSpeed : WALK * movementScale;
    const stop = stoppingDistance(speed, nextTick, coastDecay);
    const holdingAfterRestart = wasResumed && continuing && player.vx !== 0;
    if (holdingAfterRestart) {
      // [本作] TODO(verify): only this resumed hold compares releasing now vs one tick later.
      const releaseNow = coastDistance(Math.min(Math.abs(player.coast), runSpeed), nextTick, coastDecay);
      if (releaseNow <= distance && stop < releaseNow) return;
    }
    if (distance < stop) return;
    if (player.vx === 0 && !continuing && distance - stop > ARRIVAL_DISTANCE) {
      // A step after the next decay boundary can land closer without passing the target.
      const delayedStop = stoppingDistance(speed, nextTick + 1, coastDecay);
      if (distance >= delayedStop && distance - delayedStop <= ARRIVAL_DISTANCE) return;
    }
    this.resumedCoast = holdingAfterRestart || (!continuing && player.vx !== 0);
    this.direction = direction;
  }

  reset() {
    this.resumedCoast = false;
    this.coastStartTarget = this.finger = this.targetX = this.direction = null;
  }
}
