import { DIFFICULTY, OBJECT, ORIGINAL_WIDTH, PLAYER_BOX_PIXELS, VIEW } from "../core/constants.ts";
import { registerBossPoses } from "../core/boss/animation.ts";
import type { AnimationData } from "../core/boss/animation.ts";
import { HorizontalBoss } from "../core/boss/horizontalBoss.ts";
import { LIGHTNING_RADIUS, LIGHTNING_SPEED, Projectile } from "../core/boss/projectile.ts";
import { createObject, objectBox } from "../core/objects.ts";
import { seededRandom } from "../core/seededRandom.ts";
import type { Difficulty, StageObject, World } from "../core/types.ts";
import { movingPortalPeriod, PORTAL, PortalController } from "./portal.ts";
import type { PortalColor, PortalPairState, PortalRole } from "./portal.ts";

const CLOUD = objectBox(OBJECT.platform);
const PLAYER_WIDTH = Math.ceil(PLAYER_BOX_PIXELS.fall[0][0] * VIEW / ORIGINAL_WIDTH); // 16

const RING_COLORS: Readonly<Record<PortalRole, PortalColor>> = {
  up: 0,      // cyan
  down: 1,    // pink
  lateral: 2, // gold
};

const RING_PERMUTATIONS: readonly (readonly [PortalRole, PortalRole, PortalRole])[] = [
  ["lateral", "up", "down"],
  ["lateral", "down", "up"],
  ["up", "lateral", "down"],
  ["up", "down", "lateral"],
  ["down", "up", "lateral"],
  ["down", "lateral", "up"],
];

// [本作] GAME_RULES §17 / DEV_SPEC M3.3 §5, M3.3d §4, M3.3e §4. All numbers TODO(verify).
export const RING_BEAST = {
  patrolY: 18,             // 45 original px; body box [-30,-22,60,38] -> body bottom 61 px
  // M3.3d §4: double-jump lowest hit (104 - 4 = 100) overlaps Phase 2 entry clouds at y = 106 (height 7);
  // use single exit-pop lowest hit (84) minus 4 margin = 80. In M3.3e §4 this exit cloud is ephemeral.
  exitY: 80,
  downExitY: 120,          // M3.3e §4: bottom arena return pad (120..127, clear below y=112 clouds)
  portalIntervals: [180, 150, 120] as const,
  portalDurations: [120, 90, 60] as const,
  portalTelegraphs: [16, 16, 24] as const,
  shotInterval: 110,
  shotSpacing: 30,
  easyShotSpacing: 36,
  shotSpeed: LIGHTNING_SPEED * 0.7,
  shotCharge: 18,
  shotMouth: 12,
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
  readonly role?: PortalRole;
  remaining: number;
  readonly total: number;
}

export interface ActiveBossPortal {
  readonly role: PortalRole;
  readonly entry: StageObject;
  readonly exit: StageObject;
  readonly ownsExit: boolean;
  readonly ephemeralExit: boolean;
  readonly moveRange: number;
  remaining: number;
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

  constructor(x: number, y: number, angle: number, speed: number, difficulty: Difficulty) {
    super(x, y, difficulty);
    const scaled = speed * DIFFICULTY[difficulty].projectileSpeed;
    const dist = VIEW * 2;
    this.motion.aim(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist, scaled);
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
  override readonly displayName = "门环兽";
  private activePhase: 0 | 1 | 2 | 3 = 1;
  private phaseTicks = 0;
  private grace = 0;
  private lastPermutation = -1;
  private portalSerial = 100;
  private readonly rng = seededRandom(2026112234);
  private readonly entryConfig: BossEntryConfig;
  portalTelegraphs: PortalTelegraph[] = [];
  shockwaveTelegraph: ShockwaveTelegraph | null = null;
  activePortals: ActiveBossPortal[] = [];

  constructor(difficulty: Difficulty = "normal", entryConfig: BossEntryConfig = { phase1: [], phase2: [] }) {
    super("ring_beast", RING_BEAST.patrolY, difficulty);
    this.entryConfig = entryConfig;
  }

  /** Compatibility view of the first active telegraph (or sets a single telegraph in fx tests). */
  get portalTelegraph(): PortalTelegraph | null {
    return this.portalTelegraphs[0] ?? null;
  }
  set portalTelegraph(value: PortalTelegraph | null) {
    this.portalTelegraphs = value ? [value] : [];
  }

  /** Compatibility view of the upward active portal (or first active portal). */
  get activePortal(): { exit: StageObject; remaining: number } | null {
    const up = this.activePortals.find(p => p.role === "up") ?? this.activePortals[0];
    return up ? { exit: up.exit, remaining: up.remaining } : null;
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

  private cleanupActivePortals() {
    for (const active of this.activePortals) {
      if (active.ownsExit || active.ephemeralExit) active.exit.consumed = true;
      if (active.moveRange > 0) active.entry.x = active.entry.px = active.entry.startX;
    }
    this.activePortals = [];
  }

  clearPortals(world: World) {
    this.cleanupActivePortals();
    this.portalTelegraphs = [];
    this.shockwaveTelegraph = null;
    this.getPortals(world)?.setDynamicPairs([]);
  }

  private syncPhase(world: World) {
    const phase = this.phaseNumber;
    if (this.activePhase === phase) return;
    this.activePhase = phase;
    this.phaseTicks = 0;
    this.grace = RING_BEAST.grace;
    this.lastPermutation = -1;
    this.clearPortals(world);
    if (phase === 0) this.play("defeat");
    else this.play("idle");
  }

  private pickPermutation(): readonly [PortalRole, PortalRole, PortalRole] {
    if (this.activePhase <= 1) return RING_PERMUTATIONS[0];
    let index: number;
    if (this.lastPermutation < 0) {
      index = Math.floor(this.rng() * RING_PERMUTATIONS.length);
    } else {
      const step = Math.floor(this.rng() * (RING_PERMUTATIONS.length - 1));
      index = step >= this.lastPermutation ? step + 1 : step;
    }
    this.lastPermutation = index;
    return RING_PERMUTATIONS[index];
  }

  private resolveRowClouds(world: World, indices: readonly number[]): StageObject[] {
    return indices
      .map(i => world.objects[i])
      .filter((o): o is StageObject => !!o && !o.consumed)
      .sort((a, b) => a.startX - b.startX);
  }

  private startPortalTelegraph(world: World) {
    const p1 = this.resolveRowClouds(world, this.entryConfig.phase1);
    const p2 = this.resolveRowClouds(world, this.entryConfig.phase2);
    const fallback = world.objects
      .filter(o => o.type === OBJECT.platform && !o.consumed && o.y >= 80)
      .sort((a, b) => a.startX - b.startX);

    const baseRow = this.activePhase === 2
      ? (p2.length >= 3 ? p2 : p1.length >= 3 ? p1 : fallback)
      : (p1.length >= 3 ? p1 : p2.length >= 3 ? p2 : fallback);
    if (!baseRow.length) return;

    const roles = this.pickPermutation();
    const count = Math.min(3, baseRow.length);
    const total = this.portalTelegraphTicks;
    const upExitX = clamp(Math.round(this.x - CLOUD.width / 2), 16, Math.floor(VIEW - CLOUD.width - 16));
    const downExitX = Math.round(VIEW / 2 - CLOUD.width / 2);
    const teles: PortalTelegraph[] = [];

    // Resolve all 3 entry clouds first so lateral's exit never lands on top of another portal's entry cloud.
    const entries: { role: PortalRole; entry: StageObject; row: StageObject[]; slot: number }[] = [];
    for (let slot = 0; slot < count; slot++) {
      const role = roles[slot];
      const useP2 = this.activePhase === 2
        || (slot === 1 && p2.length >= 3)
        || (this.activePhase === 3 && role === "up" && p2.length >= 3);
      const row = useP2 && p2.length >= 3 ? p2 : baseRow;
      entries.push({ role, entry: row[slot], row, slot });
    }

    for (const { role, entry, row, slot } of entries) {
      const moveRange = this.activePhase === 3 && role === "up" ? RING_BEAST.phase3MoveRange : 0;
      const moveOriginX = moveRange > 0
        ? clamp(Math.round(entry.startX - moveRange / 2), 6, Math.floor(VIEW - CLOUD.width - moveRange - 6))
        : entry.startX;

      let exitX: number;
      let exitY: number;
      if (role === "up") {
        exitX = upExitX;
        exitY = RING_BEAST.exitY;
      } else if (role === "lateral") {
        exitY = entry.y;
        const usedOnRow = entries.filter(e => e.entry.y === exitY).map(e => e.entry.startX);
        const freeCloud = row.find(c => c !== entry && !usedOnRow.includes(c.startX));
        if (freeCloud) {
          exitX = freeCloud.startX;
        } else if (entry.y >= 110) {
          // Bottom row (entries at 8 and 96, center entry sits above at (52, 106)): place clear opposite pocket.
          exitX = entry.startX < VIEW / 2 ? 68 : 36;
        } else {
          // Upper row (Phase 2: entries at 24, 52, 80): place clear outer wing pocket opposite entry/Boss.
          exitX = slot === 0 ? 102 : slot === count - 1 ? 2 : (this.x >= VIEW / 2 ? 2 : 102);
        }
      } else {
        exitX = downExitX;
        exitY = RING_BEAST.downExitY;
      }

      teles.push({
        entry,
        exitX,
        exitY,
        moveRange,
        moveOriginX,
        color: RING_COLORS[role],
        role,
        remaining: total,
        total,
      });
    }
    this.portalTelegraphs = teles;
  }

  private materializePortals(world: World, teles: readonly PortalTelegraph[]) {
    this.cleanupActivePortals();
    const pairs: PortalPairState[] = [];
    const actives: ActiveBossPortal[] = [];
    const duration = this.portalDuration;

    for (const tele of teles) {
      const role: PortalRole = tele.role ?? "up";
      let exit: StageObject;
      let ownsExit = true;
      let ephemeralExit = false;

      if (role === "up") {
        exit = createObject(tele.exitX, tele.exitY, OBJECT.platform, 0);
        exit.consumed = true; // M3.3e §4: upward exit cloud does not exist until player teleports out.
        world.objects.push(exit);
        ownsExit = true;
        ephemeralExit = true;
      } else if (role === "lateral") {
        const existing = world.objects.find(o =>
          o.type === OBJECT.platform && !o.consumed && o.startX === tele.exitX && o.y === tele.exitY);
        if (existing) {
          exit = existing;
          ownsExit = false;
        } else {
          exit = createObject(tele.exitX, tele.exitY, OBJECT.platform, 0);
          world.objects.push(exit);
          ownsExit = true;
        }
      } else {
        exit = createObject(tele.exitX, tele.exitY, OBJECT.platform, 0);
        world.objects.push(exit);
        ownsExit = true;
      }

      pairs.push({
        id: ++this.portalSerial,
        color: tele.color,
        entry: tele.entry,
        exit,
        cooldownUntil: 0,
        moveRange: tele.moveRange,
        moveOriginX: tele.moveOriginX,
        movePeriod: movingPortalPeriod(tele.moveRange),
        dynamic: true,
        role,
        ephemeralExit,
      });
      actives.push({
        role,
        entry: tele.entry,
        exit,
        ownsExit,
        ephemeralExit,
        moveRange: tele.moveRange,
        remaining: duration,
      });
    }

    const portals = this.getPortals(world);
    if (portals) {
      portals.isExitBlocked = (exitObj) => isExitBlockedByProjectiles(exitObj, this.projectiles);
      portals.setDynamicPairs(pairs);
    }
    this.activePortals = actives;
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

  protected update(world: World) {
    this.syncPhase(world);
    this.updateProjectiles(world);
    super.update(world);

    // Tick active dynamic portal lifetime
    if (this.activePortals.length > 0) {
      for (const active of this.activePortals) active.remaining--;
      if (this.activePortals[0].remaining <= 0) {
        this.cleanupActivePortals();
        this.getPortals(world)?.setDynamicPairs([]);
      }
    }

    if (this.grace > 0) {
      this.grace--;
      return;
    }

    // Advance pending portal telegraphs
    if (this.portalTelegraphs.length > 0) {
      for (const tele of this.portalTelegraphs) tele.remaining--;
      if (this.portalTelegraphs[0].remaining <= 0) {
        const teles = this.portalTelegraphs;
        this.portalTelegraphs = [];
        this.materializePortals(world, teles);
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
    this.syncPhase(world);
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
