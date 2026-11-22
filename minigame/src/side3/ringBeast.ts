import { DIFFICULTY, OBJECT, ORIGINAL_WIDTH, PLAYER_BOX_PIXELS, VIEW } from "../core/constants.ts";
import { BOSS_PIXELS_X, registerBossPoses } from "../core/boss/animation.ts";
import type { AnimationData } from "../core/boss/animation.ts";
import { HorizontalBoss } from "../core/boss/horizontalBoss.ts";
import { LIGHTNING_RADIUS, LIGHTNING_SPEED, Projectile } from "../core/boss/projectile.ts";
import { createObject, objectBox } from "../core/objects.ts";
import { seededRandom } from "../core/seededRandom.ts";
import type { Difficulty, StageObject, World } from "../core/types.ts";
import { dropBossStars } from "../sideBossStars.ts";
import { movingPortalPeriod, PORTAL, PortalController } from "./portal.ts";
import type { PortalColor } from "./portal.ts";

const CLOUD = objectBox(OBJECT.platform);
const STAR = objectBox(OBJECT.medal);
const PLAYER_WIDTH = Math.ceil(PLAYER_BOX_PIXELS.fall[0][0] * VIEW / ORIGINAL_WIDTH); // 16

// [本作] GAME_RULES §17 / DEV_SPEC M3.3 §5. All numbers TODO(verify).
export const RING_BEAST = {
  patrolY: 18,             // 45 original px; body box [-30,-22,60,38] -> body bottom 61 px
  exitY: 38,               // 95 original px -> 34 px below Boss body bottom (in 30–40 px range)
  portalIntervals: [180, 150, 120] as const,
  portalDurations: [120, 90, 60] as const,
  portalTelegraphs: [16, 16, 24] as const,
  shotInterval: 110,
  shotSpacing: 30,
  easyShotSpacing: 36,
  shotSpeed: LIGHTNING_SPEED * 0.7,
  shotCharge: 18,
  shotMouth: 12,
  stageStars: 14,
  grace: 30,
  phase3MoveRange: 32,     // ~2 player widths
  exitBlockRadius: PLAYER_WIDTH, // 1 player width
  shockwave: {
    interval: 220,
    warning: 30,
    count: 14,
    gapHalfAngle: 0.36,    // ~2 player widths at mid-arena radius
    speed: 1.8,
    gapMinAngle: Math.PI * 0.22, // strictly in lower semicircle (sin > 0)
    gapMaxAngle: Math.PI * 0.78,
  },
} as const;

// Fixed centered patterns, visited from the middle out. Later rows supply alternate slots
// when a surviving ring crosses the pattern at the start of a phase.
const ARENA_STAR_PATTERNS = [[78, 88, 68, 98, 58], [68, 98, 78, 88, 58], [58, 83, 78, 98, 68]]
  .map(rows => rows.flatMap(y => [57, 71, 44, 84, 31, 97, 18, 110].map(x => ({ x, y }))));
const STAR_PATH_CLEARANCE = Math.ceil(LIGHTNING_RADIUS / BOSS_PIXELS_X) + 1;

export interface BossEntryConfig {
  readonly phase1: readonly number[];
  readonly phase2: readonly number[];
}

export interface PortalTelegraph {
  readonly entry: StageObject;
  readonly exitX: number;
  readonly exitY: number;
  readonly moveRange: number;
  readonly moveOriginX: number;
  readonly color: PortalColor;
  remaining: number;
  readonly total: number;
}

export interface ShockwaveTelegraph {
  readonly gapAngle: number;
  readonly gapHalfAngle: number;
  remaining: number;
  readonly total: number;
}

class RingShot extends Projectile {
  readonly kind = "ring";
  readonly frame = 0;
  protected readonly radius = LIGHTNING_RADIUS;
  private readonly headingX: number;
  private readonly headingY: number;

  constructor(x: number, y: number, angle: number, speed: number, difficulty: Difficulty) {
    super(x, y, difficulty);
    this.headingX = Math.cos(angle);
    this.headingY = Math.sin(angle);
    const scaled = speed * DIFFICULTY[difficulty].projectileSpeed;
    const dist = VIEW * 2;
    this.motion.aim(x + this.headingX * dist, y + this.headingY * dist, scaled);
  }

  crossesStarSlot(x: number, y: number) {
    const dx = x - this.x, dy = y - this.y;
    return dx * this.headingX + dy * this.headingY >= -STAR_PATH_CLEARANCE
      && Math.abs(dx * this.headingY - dy * this.headingX) <= STAR_PATH_CLEARANCE;
  }

  protected update() {
    if (this.motion.step()) return true;
    return this.x < -LIGHTNING_RADIUS || this.x > VIEW + LIGHTNING_RADIUS
      || this.y < -LIGHTNING_RADIUS || this.y > VIEW + LIGHTNING_RADIUS;
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function isExitBlockedByProjectiles(exit: StageObject, projectiles: readonly Projectile[]): boolean {
  const cx = exit.x + CLOUD.width / 2;
  const cy = exit.y + CLOUD.height / 2;
  return projectiles.some(shot => Math.hypot(shot.x - cx, shot.y - cy) <= RING_BEAST.exitBlockRadius);
}

export function shockwaveAngles(gapAngle: number): number[] {
  const { count, gapHalfAngle } = RING_BEAST.shockwave;
  const angles: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const diff = Math.abs(Math.atan2(Math.sin(a - gapAngle), Math.cos(a - gapAngle)));
    if (diff > gapHalfAngle) angles.push(a);
  }
  return angles;
}

// Side 3 body contact spans 23–61 original pixels at the 18-unit patrol height.
const BODY = { boxes: [[[-30, -22, 60, 38]]] };
const POSES: AnimationData = {
  actions: {
    idle: { loop: true, steps: [[0, 1]] },
    attack: { loop: true, steps: [[1, 1]] },
    hurt: { loop: true, steps: [[2, 1]] },
    defeat: { loop: true, steps: [[3, 1]] },
  },
  frames: [BODY, BODY, { boxes: [] }, { boxes: [] }],
  groups: { 0: "body" },
};
registerBossPoses("ring_beast", POSES);

export class RingBeast extends HorizontalBoss {
  override readonly fightCameraTop = true;
  override readonly consumesGoal = true;
  override readonly hudPrefix = "ui_side3_boss_hp";
  override readonly framesByAction = true;
  override readonly arenaFocus = [120, 0] as const;
  private activePhase: 0 | 1 | 2 | 3 = 1;
  private stockedPhase = 0;
  private phaseTicks = 0;
  private grace = 0;
  private portalCycleIndex = 0;
  private portalSerial = 100;
  private readonly rng = seededRandom(2026112234);
  private readonly entryConfig: BossEntryConfig;
  portalTelegraph: PortalTelegraph | null = null;
  shockwaveTelegraph: ShockwaveTelegraph | null = null;
  activePortal: { exit: StageObject; remaining: number } | null = null;

  constructor(difficulty: Difficulty = "normal", entryConfig: BossEntryConfig = { phase1: [], phase2: [] }) {
    super("ring_beast", RING_BEAST.patrolY, difficulty);
    this.entryConfig = entryConfig;
  }

  /** Ticks left in the 30-tick phase-change grace (presentation reads it; 0 when none). */
  get phaseGrace() { return this.grace; }

  private get shotSpacing() {
    return this.difficulty === "easy" ? Math.max(RING_BEAST.easyShotSpacing, RING_BEAST.shotSpacing)
      : RING_BEAST.shotSpacing;
  }

  /** Ticks until the shot currently being telegraphed, or zero outside its warning. */
  get shotWarning() {
    if (this.activePhase === 0 || this.grace > 0) return 0;
    const interval = this.wait(RING_BEAST.shotInterval);
    const burstTick = this.phaseTicks % interval;
    const nextShot = Math.floor(burstTick / this.shotSpacing) + 1;
    const remaining = this.phaseTicks >= interval && nextShot < this.activePhase
      ? nextShot * this.shotSpacing - burstTick : interval - burstTick;
    return remaining <= RING_BEAST.shotCharge + RING_BEAST.shotMouth ? remaining : 0;
  }

  get shotChargeProgress() {
    const chargeRemaining = this.shotWarning - RING_BEAST.shotMouth;
    return chargeRemaining > 0 ? 1 - chargeRemaining / RING_BEAST.shotCharge : null;
  }

  get phaseNumber(): 0 | 1 | 2 | 3 {
    if (this.hp === 0) return 0;
    if (this.hp * 3 <= this.maxHp) return 3;
    return this.hp * 3 <= this.maxHp * 2 ? 2 : 1;
  }

  private get portalInterval() {
    return this.wait(RING_BEAST.portalIntervals[this.activePhase - 1]);
  }

  private get portalDuration() {
    return RING_BEAST.portalDurations[this.activePhase - 1];
  }

  private get portalTelegraphTicks() {
    return RING_BEAST.portalTelegraphs[this.activePhase - 1];
  }

  private getPortals(world: World): PortalController | null {
    return world.sideMod instanceof PortalController ? world.sideMod : null;
  }

  clearPortals(world: World) {
    if (this.activePortal) {
      this.activePortal.exit.consumed = true;
      this.activePortal = null;
    }
    this.portalTelegraph = null;
    this.shockwaveTelegraph = null;
    this.getPortals(world)?.setDynamicPair(null);
  }

  private syncPhase(world: World) {
    const phase = this.phaseNumber;
    if (this.activePhase === phase) return;
    this.activePhase = phase;
    this.phaseTicks = 0;
    this.grace = RING_BEAST.grace;
    this.portalCycleIndex = 0;
    this.clearPortals(world);
    if (phase === 0) this.play("defeat");
    else this.play("idle");
  }

  private stockArenaStars(world: World) {
    if (this.activePhase <= this.stockedPhase) return;
    this.stockedPhase = this.activePhase;
    let placed = 0;
    for (const { x, y } of ARENA_STAR_PATTERNS[this.activePhase - 1]) {
      if (this.projectiles.some(shot => shot instanceof RingShot && shot.crossesStarSlot(x, y))) continue;
      world.objects.push(createObject(x - STAR.width / 2, y - STAR.height / 2, OBJECT.medal, 0));
      if (++placed === RING_BEAST.stageStars) break;
    }
  }

  private pickEntryCloud(world: World): StageObject | null {
    const pickFrom = (indices: readonly number[]) =>
      indices.map(i => world.objects[i]).filter((o): o is StageObject => !!o && !o.consumed);
    const p1 = pickFrom(this.entryConfig.phase1);
    const p2 = pickFrom(this.entryConfig.phase2);
    const fallback = world.objects.filter(o => o.type === OBJECT.platform && !o.consumed && o.y >= 80);

    if (this.activePhase === 1) {
      const pool = p1.length ? p1 : fallback;
      return pool.length ? pool[this.portalCycleIndex++ % pool.length] : null;
    }
    if (this.activePhase === 2) {
      const pool = p2.length ? p2 : fallback;
      return pool.length ? pool[this.portalCycleIndex++ % pool.length] : null;
    }
    const pool = [...p1, ...p2].length ? [...p1, ...p2] : fallback;
    if (!pool.length) return null;
    return pool[Math.floor(this.rng() * pool.length)];
  }

  private startPortalTelegraph(world: World) {
    const entry = this.pickEntryCloud(world);
    if (!entry) return;
    const exitX = clamp(Math.round(this.x - CLOUD.width / 2), 16, Math.floor(VIEW - CLOUD.width - 16));
    const exitY = RING_BEAST.exitY;
    const moveRange = this.activePhase === 3 ? RING_BEAST.phase3MoveRange : 0;
    const moveOriginX = moveRange > 0
      ? clamp(Math.round(entry.startX - moveRange / 2), 6, Math.floor(VIEW - CLOUD.width - moveRange - 6))
      : entry.startX;
    const color = ((this.activePhase - 1) % 3) as PortalColor;
    const total = this.portalTelegraphTicks;
    this.portalTelegraph = { entry, exitX, exitY, moveRange, moveOriginX, color, remaining: total, total };
  }

  private materializePortal(world: World, tele: PortalTelegraph) {
    if (this.activePortal) {
      this.activePortal.exit.consumed = true;
      this.activePortal = null;
    }
    const exit = createObject(tele.exitX, tele.exitY, OBJECT.platform, 0);
    world.objects.push(exit);
    const portals = this.getPortals(world);
    if (portals) {
      portals.isExitBlocked = (exitObj) => isExitBlockedByProjectiles(exitObj, this.projectiles);
      portals.setDynamicPair({
        id: ++this.portalSerial,
        color: tele.color,
        entry: tele.entry,
        exit,
        cooldownUntil: 0,
        moveRange: tele.moveRange,
        moveOriginX: tele.moveOriginX,
        movePeriod: movingPortalPeriod(tele.moveRange),
        dynamic: true,
      });
    }
    this.activePortal = { exit, remaining: this.portalDuration };
  }

  private fireAimedRing(world: World) {
    const angle = Math.atan2(world.player.y - this.y, world.player.x - this.x);
    this.projectiles.push(new RingShot(this.x, this.y, angle, RING_BEAST.shotSpeed, this.difficulty));
  }

  private fireShockwave(gapAngle: number) {
    for (const angle of shockwaveAngles(gapAngle)) {
      this.projectiles.push(new RingShot(this.x, this.y, angle, RING_BEAST.shockwave.speed, this.difficulty));
    }
  }

  protected update(world: World, fighting = false) {
    this.syncPhase(world);
    if (fighting) this.stockArenaStars(world);
    this.updateProjectiles(world);
    super.update(world);

    // Tick active dynamic portal lifetime
    if (this.activePortal) {
      if (--this.activePortal.remaining <= 0) {
        this.activePortal.exit.consumed = true;
        this.activePortal = null;
        this.getPortals(world)?.setDynamicPair(null);
      }
    }

    if (this.grace > 0) {
      this.grace--;
      return;
    }

    // Advance pending portal telegraph
    if (this.portalTelegraph) {
      if (--this.portalTelegraph.remaining <= 0) {
        const tele = this.portalTelegraph;
        this.portalTelegraph = null;
        this.materializePortal(world, tele);
      }
    }

    // Advance pending shockwave telegraph
    let shockwaveFired = false;
    if (this.shockwaveTelegraph) {
      if (--this.shockwaveTelegraph.remaining <= 0) {
        const { gapAngle } = this.shockwaveTelegraph;
        this.shockwaveTelegraph = null;
        this.fireShockwave(gapAngle);
        shockwaveFired = true;
      }
    }

    const tick = ++this.phaseTicks;

    // Portal spawn schedule (starts telegraph `portalTelegraphTicks` before each interval)
    const pInt = this.portalInterval;
    const pLead = this.portalTelegraphTicks;
    if (pInt > pLead && tick % pInt === pInt - pLead) {
      this.startPortalTelegraph(world);
    }

    // Aimed ring shots retain their release ticks regardless of the warning stage.
    const sInt = this.wait(RING_BEAST.shotInterval);
    const sSpace = this.shotSpacing;
    const burstTick = tick % sInt;
    const shooting = tick >= sInt && burstTick % sSpace === 0 && burstTick < sSpace * this.activePhase;
    if (shooting) this.fireAimedRing(world);
    const warning = this.shotWarning;
    const mouth = warning > 0 && warning <= RING_BEAST.shotMouth;
    this.play(mouth || (!warning && shockwaveFired) ? "attack" : "idle");
    // Hurt still disables body contact and flashes. Keep the mouth cue when a scheduled shot will fire.
    if (this.hurtAge !== null) this.animation.play(mouth ? "attack" : "hurt");

    // Phase 3 shockwave warning marks the gap in the lower semicircle.
    if (this.activePhase === 3) {
      const swInt = this.wait(RING_BEAST.shockwave.interval);
      const swWarn = RING_BEAST.shockwave.warning;
      if (swInt > swWarn && tick % swInt === swInt - swWarn) {
        const { gapMinAngle, gapMaxAngle, gapHalfAngle } = RING_BEAST.shockwave;
        const gapAngle = gapMinAngle + this.rng() * (gapMaxAngle - gapMinAngle);
        this.shockwaveTelegraph = { gapAngle, gapHalfAngle, remaining: swWarn, total: swWarn };
      }
    }
  }

  protected onHit(world: World) {
    dropBossStars(world, this.x, this.y);
    this.syncPhase(world);
    this.stockArenaStars(world);
  }

  protected updateDefeat(world: World, age: number) {
    this.syncPhase(world);
    this.clearPortals(world);
    this.updateProjectiles(world);
    super.updateDefeat(world, age);
  }
}

export function createRingBeastClass(entryConfig?: BossEntryConfig) {
  return class ConfiguredRingBeast extends RingBeast {
    constructor(difficulty: Difficulty = "normal") {
      super(difficulty, entryConfig);
    }
  };
}
