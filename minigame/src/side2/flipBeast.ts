// M3.2 Boss 翻云兽 (moved from core/boss in M3.3b; ships in subpkg_side2/side2.js).
import { DIFFICULTY, FLIP, VIEW } from "../core/constants.ts";
import type { Difficulty, Player, World } from "../core/types.ts";
import { BOSS_PIXELS_Y, registerBossPoses } from "../core/boss/animation.ts";
import type { AnimationData } from "../core/boss/animation.ts";
import { registerBossType } from "../core/boss/registry.ts";
import { HorizontalBoss } from "../core/boss/horizontalBoss.ts";
import { LIGHTNING_RADIUS, LIGHTNING_SPEED, Projectile } from "../core/boss/projectile.ts";

const RULE = FLIP.boss;
// DEV_SPEC M3.3c §3: the ceiling double jump reaches 212 original px. Contact requires
// the Boss top to be strictly above it. With a -27 px top offset, anchor 238 is the lowest
// whole pixel that hits. Move that anchor 6 px up for the patrol.
const INVERTED_PATROL_Y = (238 - 6) / BOSS_PIXELS_Y;
const PATROL_TRANSITION_TICKS = 30;

class CloudShot extends Projectile {
  readonly kind = "flip_cloud";
  readonly frame = 0;
  protected readonly radius = LIGHTNING_RADIUS;

  constructor(x: number, y: number, direction: 1 | -1, difficulty: Difficulty) {
    super(x, y, difficulty);
    const target = direction === 1 ? VIEW + LIGHTNING_RADIUS : -LIGHTNING_RADIUS;
    this.motion.aim(x, target, LIGHTNING_SPEED * DIFFICULTY[difficulty].projectileSpeed);
  }

  protected update() { return this.motion.step(); }
}

// Side 2 body contact spans 43–97 original pixels at the 28-unit patrol height.
const BODY = { boxes: [[[-32, -27, 64, 54]]] };
const POSES: AnimationData = {
  actions: {
    idle: { loop: true, steps: [[0, 1]] },
    attack: { loop: true, steps: [[1, 1]] },
    hurt: { loop: true, steps: [[2, 1]] },
  },
  frames: [BODY, BODY, { boxes: [] }],
  groups: { 0: "body" },
};
registerBossPoses("flip_beast", POSES);

export class FlipBeast extends HorizontalBoss {
  override readonly fightCameraTop = true;
  override readonly consumesGoal = true;
  override readonly ceilingRescue = true;
  override readonly hudPrefix = "ui_side2_boss_hp";
  override readonly framesByAction = true;
  override readonly arenaFocus = [120, 0] as const;
  override readonly displayName = "翻云兽";
  private activePhase: 0 | 1 | 2 | 3 = 1;
  private phaseTicks = 0;
  private grace: number = 0;

  constructor(difficulty: Difficulty = "normal") { super("flip_beast", RULE.patrolY, difficulty); }

  get phaseNumber() {
    if (this.hp === 0) return 0;
    if (this.hp * 3 <= this.maxHp) return 3;
    return this.hp * 3 <= this.maxHp * 2 ? 2 : 1;
  }

  private get flipInterval() {
    return this.wait(RULE.flipIntervals[this.activePhase - 1]);
  }

  private get flipShift() {
    return this.flipInterval - this.wait(RULE.firstFlip);
  }

  get flipWarning() {
    if (this.activePhase === 0 || this.grace > 0) return false;
    const flipInterval = this.flipInterval;
    return (this.phaseTicks + this.flipShift) % flipInterval >= flipInterval - RULE.flipWarning;
  }

  get pulseWarning() {
    const interval = this.wait(RULE.pulse.interval);
    return this.activePhase === 3 && this.phaseTicks % interval >= interval - RULE.pulse.warning;
  }

  private syncPhase(world: World) {
    const phase = this.phaseNumber;
    if (this.activePhase === phase) return;
    this.activePhase = phase;
    this.phaseTicks = 0;
    this.grace = RULE.grace;
    if (world.player.flip?.direction === -1) this.y = RULE.patrolY;
    world.player.flip?.reset();
    this.play("idle");
  }

  protected override canHitBody(p: Player) {
    return super.canHitBody(p) && (p.y - p.py) * (p.flip?.direction ?? 1) < 0;
  }

  protected update(world: World) {
    this.syncPhase(world);
    this.updateProjectiles(world);
    super.update(world);
    if (this.grace > 0) {
      this.grace--;
      return;
    }

    const tick = ++this.phaseTicks;
    const flip = world.player.flip;
    const flipInterval = this.flipInterval;
    const shifted = tick + this.flipShift;
    if (flip && shifted % flipInterval === 0) flip.toggle();
    const invertedAge = shifted % (flipInterval * 2) - flipInterval;
    if (flip?.direction === -1 && invertedAge >= 0) {
      const progress = Math.min(invertedAge, flipInterval - invertedAge, PATROL_TRANSITION_TICKS) / PATROL_TRANSITION_TICKS;
      const eased = progress * progress * (3 - 2 * progress);
      this.y = RULE.patrolY + (INVERTED_PATROL_Y - RULE.patrolY) * eased;
    }
    if (flip && this.activePhase === 3) {
      const interval = this.wait(RULE.pulse.interval);
      flip.gravityScale = tick >= interval && tick % interval < RULE.pulse.duration ? RULE.pulse.gravityScale : 1;
    }

    // Later phases retain the 90-tick opener and extend each burst by 15-tick steps.
    const interval = this.wait(RULE.shotInterval);
    const spacing = this.wait(RULE.shotSpacing);
    const burstTick = tick % interval;
    const shooting = tick >= interval && burstTick % spacing === 0 && burstTick < spacing * this.activePhase;
    if (shooting) {
      this.play("attack");
      this.projectiles.push(new CloudShot(this.x, this.y, flip?.direction ?? 1, this.difficulty));
    } else if (burstTick % spacing === 1 || tick < interval) {
      this.play("idle");
    }
  }

  protected onHit(world: World) { this.syncPhase(world); }

  protected updateDefeat(world: World, age: number) {
    this.syncPhase(world);
    this.updateProjectiles(world);
    super.updateDefeat(world, age);
  }
}

registerBossType("flip_beast", FlipBeast);
