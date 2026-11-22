import { LAND_BASE, PATROL_SPEED, PLATFORM_OFFSET, VIEW } from "../core/constants.ts";
import { objectBox } from "../core/objects.ts";
import { startBounce } from "../core/player.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";

// [本作] GAME_RULES §17 / DEV_SPEC M3.3 §2. All numbers TODO(verify).
export const PORTAL = {
  delayTicks: 3,
  cooldownTicks: 20,
  exitSpeed: -9,
  maxUpScreens: 1.5,
  maxPairsOnScreen: 3,
  cameraSnapTicks: 3,
  cameraExitFraction: 2 / 3,
  moveSpeed: PATROL_SPEED,
  moveRange: 46, // ~3 player widths (3 * 29 * 128 / 240 ≈ 46.4)
  flashTicks: 6,
  flashMaxAlpha: 0.2,
  colors: ["#3de0d4", "#ff77c8", "#ffd447"] as const,
} as const;

export type PortalColor = 0 | 1 | 2;
export type PortalRole = "up" | "lateral" | "down";

export interface PortalPairDef {
  readonly id: number;
  readonly color: PortalColor;
  readonly entryRow: number;
  readonly exitRow: number;
  readonly moveRange?: number;
  readonly moveOriginX?: number;
}

export interface PortalPairState {
  readonly id: number;
  readonly color: PortalColor;
  readonly entry: StageObject;
  readonly exit: StageObject;
  cooldownUntil: number;
  readonly moveRange: number;
  readonly moveOriginX: number;
  readonly movePeriod: number;
  readonly dynamic?: boolean;
  readonly role?: PortalRole;
  readonly ephemeralExit?: boolean;
}

export interface PendingTeleport {
  readonly pair: PortalPairState;
  readonly executeAt: number;
}

export interface CameraSnap {
  readonly start: number;
  readonly target: number;
  elapsed: number;
  readonly duration: number;
}

export interface PortalFlash {
  readonly color: PortalColor;
  remaining: number;
}

export function movingPortalPeriod(range: number, speed: number = PORTAL.moveSpeed): number {
  return range > 0 ? Math.round((2 * range) / speed) : 0;
}

export function movingPortalX(originX: number, range: number, tick: number, speed: number = PORTAL.moveSpeed): number {
  if (range <= 0) return originX;
  const period = movingPortalPeriod(range, speed);
  const half = period / 2;
  const phase = ((tick % period) + period) % period;
  const offset = phase <= half ? phase * speed : (period - phase) * speed;
  return originX + offset;
}

export class PortalController implements WorldMod {
  readonly defs: readonly PortalPairDef[];
  pairs: PortalPairState[] = [];
  pending: PendingTeleport | null = null;
  cameraSnap: CameraSnap | null = null;
  flash: PortalFlash | null = null;
  dynamicCooldownUntil = 0;
  private activeEphemeralExit: { exit: StageObject; spawnedAt: number } | null = null;
  isExitBlocked?: (exit: StageObject, world: World) => boolean;
  drawBehind?: WorldMod["drawBehind"];
  drawFront?: WorldMod["drawFront"];

  constructor(defs: readonly PortalPairDef[] = [], world?: World) {
    this.defs = defs;
    if (world) this.bind(world);
  }

  bind(world: World) {
    this.pairs = [];
    for (const def of this.defs) {
      const entry = world.objects[def.entryRow];
      const exit = world.objects[def.exitRow];
      if (!entry || !exit) continue;
      const moveRange = def.moveRange ?? 0;
      const moveOriginX = def.moveOriginX ?? entry.startX;
      this.pairs.push({
        id: def.id,
        color: def.color,
        entry,
        exit,
        cooldownUntil: 0,
        moveRange,
        moveOriginX,
        movePeriod: movingPortalPeriod(moveRange),
      });
    }
    this.pending = null;
    this.cameraSnap = null;
    this.flash = null;
    this.dynamicCooldownUntil = 0;
    this.activeEphemeralExit = null;
  }

  isCooling(pair: Readonly<PortalPairState>, tick: number): boolean {
    return tick < pair.cooldownUntil || (!!pair.dynamic && tick < this.dynamicCooldownUntil);
  }

  setDynamicPairs(pairs: readonly PortalPairState[]) {
    this.pairs = this.pairs.filter(p => !p.dynamic);
    if (this.pending?.pair.dynamic) this.pending = null;
    if (this.activeEphemeralExit && !pairs.some(p => p.exit === this.activeEphemeralExit?.exit)) {
      this.activeEphemeralExit.exit.consumed = true;
      this.activeEphemeralExit = null;
    }
    if (pairs.length > 0) this.pairs.push(...pairs);
  }

  setDynamicPair(pair: PortalPairState | null) {
    this.setDynamicPairs(pair ? [pair] : []);
  }

  onReset(world: World) {
    this.bind(world);
  }

  onHurt() {
    this.pending = null;
  }

  onLand(world: World, obj: StageObject) {
    if (world.result !== "playing" || world.player.state === "hurt" || world.player.state === "dead") return;
    let pair = this.pairs.find(item => item.entry === obj);
    if (!pair) {
      // If a moving dynamic entry shares y with a static arena cloud, honor the moving entry under the player.
      const p = world.player;
      pair = this.pairs.find(item =>
        item.dynamic && item.moveRange > 0 && !item.entry.consumed && item.entry.y === obj.y
        && p.x >= item.entry.x - 4 && p.x <= item.entry.x + objectBox(item.entry.type).width + 4);
    }
    if (!pair || (!pair.ephemeralExit && pair.exit.consumed) || this.isCooling(pair, world.tick)) return;
    if (this.isExitBlocked?.(pair.exit, world)) return;
    this.pending = { pair, executeAt: world.tick + PORTAL.delayTicks };
  }

  stepBefore(world: World) {
    for (const pair of this.pairs) {
      if (pair.moveRange > 0 && !pair.entry.consumed) {
        pair.entry.x = movingPortalX(pair.moveOriginX, pair.moveRange, world.tick, PORTAL.moveSpeed);
      }
    }
  }

  stepCamera(world: World): boolean {
    if (!this.cameraSnap) return false;
    this.cameraSnap.elapsed++;
    const t = Math.min(1, this.cameraSnap.elapsed / this.cameraSnap.duration);
    const next = this.cameraSnap.start + (this.cameraSnap.target - this.cameraSnap.start) * t;
    world.camera = Math.max(world.cameraTop, Math.min(world.camera, next));
    if (this.cameraSnap.elapsed >= this.cameraSnap.duration) this.cameraSnap = null;
    return true;
  }

  stepAfter(world: World) {
    if (this.flash && --this.flash.remaining <= 0) this.flash = null;
    if (this.activeEphemeralExit && world.tick > this.activeEphemeralExit.spawnedAt) {
      const { exit } = this.activeEphemeralExit;
      const box = objectBox(exit.type);
      const p = world.player;
      const stillOnExit = p.state !== "dead"
        && p.x >= exit.x && p.x <= exit.x + box.width
        && p.y >= exit.y && p.y <= exit.y + box.height + LAND_BASE;
      if (!stillOnExit) {
        exit.consumed = true;
        this.activeEphemeralExit = null;
      }
    }
    if (!this.pending) return;
    const p = world.player;
    if (world.result !== "playing" || p.state === "hurt" || p.state === "dead") {
      this.pending = null;
      return;
    }
    if (world.tick < this.pending.executeAt) return;
    const { pair } = this.pending;
    this.pending = null;
    if ((!pair.ephemeralExit && pair.exit.consumed) || !this.pairs.includes(pair) || this.isExitBlocked?.(pair.exit, world)) return;

    if (pair.ephemeralExit) {
      if (this.activeEphemeralExit && this.activeEphemeralExit.exit !== pair.exit) {
        this.activeEphemeralExit.exit.consumed = true;
      }
      pair.exit.consumed = false;
      this.activeEphemeralExit = { exit: pair.exit, spawnedAt: world.tick };
    }

    const box = objectBox(pair.exit.type);
    const savedVx = p.vx;
    const savedCoast = p.coast;
    p.x = p.px = pair.exit.x + box.width / 2;
    p.y = p.py = pair.exit.y + PLATFORM_OFFSET + LAND_BASE;
    startBounce(p, "rise");
    p.vy = PORTAL.exitSpeed;
    p.vx = savedVx;
    p.coast = savedCoast;
    p.landed = false;
    pair.cooldownUntil = world.tick + PORTAL.cooldownTicks;
    if (pair.dynamic) this.dynamicCooldownUntil = pair.cooldownUntil;
    this.flash = { color: pair.color, remaining: PORTAL.flashTicks };
    world.sounds.push("boost");

    if (pair.exit.y < world.camera) {
      const target = Math.max(world.cameraTop, Math.min(world.camera, pair.exit.y - VIEW * PORTAL.cameraExitFraction));
      if (target < world.camera) {
        this.cameraSnap = { start: world.camera, target, elapsed: 0, duration: PORTAL.cameraSnapTicks };
      }
    }
  }
}
