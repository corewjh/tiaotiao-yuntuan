import { enemySpeedScale } from "../characterPowers.ts";
import { collide, hurt } from "../collide.ts";
import { DIFFICULTY, PLAYER_BOX_PIXELS } from "../constants.ts";
import { advanceObject, createObject } from "../objects.ts";
import { knockFromBoss, playerDamageBox } from "../player.ts";
import type { Difficulty, Player, StageObject, World } from "../types.ts";
import { BOSS_PIXELS_X, BOSS_PIXELS_Y, BossAnimation, IMPACT_ANIMATION } from "./animation.ts";
import type { BossBox, BossId } from "./animation.ts";
import type { Projectile } from "./projectile.ts";

export const BOSS_HP = DIFFICULTY.normal.bossHp;
// i.java:26–43,69–75; q.java:650–652. s.java has its own recovery and exit timing.
const HIT_DAMAGE = 10;
const DEFEAT_POINTS = 10_000;
/** Defeat stun length before the Boss leaves (p/o.java:32; M3.8b applies it to every Boss). */
export const DEFEAT_HOLD_FRAMES = 32;

// M3.3b: traits each Boss declares instead of core checking Boss names. All optional; absent = off.
export interface BossTraits {
  /** The fight starts with the camera snapped to the arena top (one-screen side arenas). */
  readonly fightCameraTop?: boolean;
  /** The fight start consumes the goal-marker clouds so they cannot end the fight early. */
  readonly consumesGoal?: boolean;
  /** Gravity-flip arena: inverted players bounce off the ceiling and every fall during the fight is caught. */
  readonly ceilingRescue?: boolean;
  /** The Boss drives the weather itself, so a lost life clears the level weather instead of restoring it. */
  readonly ownsWeather?: boolean;
  /** Health-bar sprite prefix (`<prefix>_track/_icon/_fill`); absent = campaign `ui_boss_hp`. */
  readonly hudPrefix?: string;
  /** Body sprite is `boss_<id>_<action>`. */
  readonly framesByAction?: boolean;
  /** Arena intro-ray focus in source pixels; absent = campaign table. */
  readonly arenaFocus?: readonly [number, number];
  /** Optional Chinese display name shown on the Boss intro banner (M3.8). */
  readonly displayName?: string;
}

export abstract class Boss implements BossTraits {
  readonly id: BossId;
  readonly animation: BossAnimation;
  x: number;
  y: number;
  px: number;
  py: number;
  readonly difficulty: Difficulty;
  readonly maxHp: number;
  hp: number;
  hurtAge: number | null = null;
  defeatAge: number | null = null;
  exited = false;
  minions: (StageObject | null)[] = [];
  projectiles: Projectile[] = [];
  impacts: { x: number; y: number; age: number }[] = [];
  protected bodyEnabled = false;
  protected deferDefeat = false;
  protected hurtTicks = 32;
  readonly minionCollisionScale: number = 1;
  // Absent traits are off; `declare` keeps the defaults out of every Boss constructor.
  declare readonly fightCameraTop?: boolean;
  declare readonly consumesGoal?: boolean;
  declare readonly ceilingRescue?: boolean;
  declare readonly ownsWeather?: boolean;
  declare readonly hudPrefix?: string;
  declare readonly framesByAction?: boolean;
  declare readonly arenaFocus?: readonly [number, number];
  declare readonly displayName?: string;
  private activeAction: string;

  constructor(id: BossId, x: number, y: number, action: string, difficulty: Difficulty = "normal") {
    this.difficulty = difficulty;
    this.hp = this.maxHp = DIFFICULTY[difficulty].bossHp;
    this.id = id;
    this.x = this.px = x;
    this.y = this.py = y;
    this.animation = BossAnimation.body(id, action);
    this.activeAction = action;
  }

  get flashing() { return this.hurtAge !== null && this.hurtAge % 2 === 1; }
  get appendageBoxes(): readonly BossBox[] {
    return this.hp > 0 ? this.animation.boxes.filter(box => box.kind === "hazard") : [];
  }

  // Appendages only deal damage when a subclass exposes an active attack box.
  get hazards(): readonly BossBox[] { return []; }

  get damageHazards(): readonly BossBox[] {
    const scale = DIFFICULTY[this.difficulty].hazardBox;
    return this.hazards.map(box => ({ ...box, width: box.width * scale, height: box.height * scale,
      x: box.x + box.width * (1 - scale) / 2, y: box.y + box.height * (1 - scale) / 2 }));
  }

  protected wait(ticks: number) { return Math.trunc(ticks * DIFFICULTY[this.difficulty].wait); }
  protected get animationWaitScale(): number { return 1; }

  protected play(action: string) {
    this.activeAction = action;
    if (this.hurtAge === null) this.animation.play(action);
  }

  protected abstract update(world: World, fighting: boolean): void;
  protected abstract updateDefeat(world: World, age: number): void;

  protected canHitBody(p: Player) {
    // i.java:81–90 and l.java:198–218 accept 5/6/8 and falling 10, excluding boost 9.
    return p.state === "rise" || p.state === "double" || p.state === "spring";
  }

  protected onHit(_world: World) {}

  protected overlaps(p: Player, box: BossBox, damaging = false) {
    const y = Math.floor(p.y * BOSS_PIXELS_Y);
    const x = Math.floor(p.x * BOSS_PIXELS_X);
    const heights = PLAYER_BOX_PIXELS[p.state];
    const [, height] = heights[p.age % heights.length];
    const damage = playerDamageBox(p, true);
    // The source uses center-x contact. Remove the shrunken player edges from that
    // contact range rather than introducing a wider rectangle than the source had.
    const inset = damaging ? damage.insetX : 0;
    const left = Math.floor(this.x * BOSS_PIXELS_X) + box.x;
    const top = Math.floor(this.y * BOSS_PIXELS_Y) + box.y;
    const bodyHeight = damaging ? damage.height : height;
    const inverted = p.flip?.direction === -1;
    return x > left + inset && x < left + box.width - inset
      && (inverted ? y + bodyHeight > top && y < top + box.height
        : y > top && y - bodyHeight < top + box.height);
  }

  protected collide(world: World): boolean {
    const p = world.player;
    const attacksBody = this.canHitBody(p);
    if (!this.canReceiveContact(p)) return false;
    const bodyBoxes = this.bodyEnabled && this.hurtAge === null
      ? this.animation.boxes.filter(box => box.kind === "body") : [];
    for (const box of [...bodyBoxes, ...this.damageHazards]) {
      if (!this.overlaps(p, box, box.kind === "hazard" || !attacksBody)) continue;
      if (box.kind === "hazard" || !attacksBody) hurt(world);
      else {
        knockFromBoss(p, this.id === "conch");
        world.sounds.push("enemy_hit");
        this.hp -= HIT_DAMAGE;
        this.hurtAge = 0;
        this.animation.play("hurt");
        this.onHit(world);
        if (this.hp === 0 && !this.deferDefeat) this.beginDefeat(world);
      }
      return true;
    }
    if (this.projectiles.some(shot => shot.hits(p))) {
      hurt(world);
      return true;
    }
    return false;
  }

  protected canReceiveContact(player: Player) {
    // TODO(verify): [本作] GAME_RULES §7. Flashing players pass through the body and attacks.
    return player.blink === 0 && !player.landed && (this.canHitBody(player) || player.state === "fall");
  }

  protected spawnMinions(count: number, plan: (index: number) => [number, number, number, number]) {
    for (let i = 0; i < count; i++) {
      if (!this.minions[i]) this.minions[i] = createObject(...plan(i));
    }
  }

  protected updateMinions(world: World) {
    const slow = enemySpeedScale(world.player);
    for (const [index, minion] of this.minions.entries()) {
      if (!minion) continue;
      advanceObject(minion, world.camera, 0, minion.y, slow);
      if (minion.consumed) this.minions[index] = null;
      else collide(world, [minion], this.minionCollisionScale);
    }
  }

  protected updateProjectiles(world: World) {
    this.projectiles = this.projectiles.filter(shot => !shot.step(world));
  }

  private beginDefeat(world: World) {
    this.defeatAge = 0;
    this.hurtAge = null;
    this.minions.length = 0;
    this.projectiles = []; // [本作] M3.8b: shots vanish with the burst.
    world.score += DEFEAT_POINTS;
  }

  step(world: World, fighting: boolean) {
    this.px = this.x;
    this.py = this.y;
    if (this.exited) return;
    for (const impact of this.impacts) impact.age++;
    this.impacts = this.impacts.filter(impact => impact.age < IMPACT_ANIMATION.frames * IMPACT_ANIMATION.ticks_per_frame);
    this.animation.tick(this.animationWaitScale);
    if (this.hp === 0) {
      if (this.defeatAge === null) this.beginDefeat(world);
      this.updateDefeat(world, this.defeatAge!++);
      return;
    }
    if (this.hurtAge !== null && ++this.hurtAge >= this.hurtTicks) {
      this.hurtAge = null;
      this.animation.play(this.activeAction);
    }
    this.update(world, fighting);
    if (fighting) {
      this.collide(world);
      this.updateMinions(world);
    }
  }
}
