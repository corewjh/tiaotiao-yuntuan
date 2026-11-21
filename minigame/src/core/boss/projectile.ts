import { DIFFICULTY } from "../constants.ts";
import type { Difficulty, Player, World } from "../types.ts";
import { playerDamageBox } from "../player.ts";
import { BOSS_PIXELS_X, BOSS_PIXELS_Y, BUBBLE_ANIMATION, LIGHTNING_ANIMATION } from "./animation.ts";
import { Motion, randomInt } from "./motion.ts";

export abstract class Projectile {
  px: number;
  py: number;
  protected readonly motion: Motion;
  protected age = 0;
  protected readonly difficulty: Difficulty;
  abstract kind: string;
  abstract frame: number;
  protected abstract radius: number;

  constructor(x: number, y: number, difficulty: Difficulty = "normal") {
    this.difficulty = difficulty;
    this.motion = new Motion(x, y);
    this.px = x;
    this.py = y;
  }

  get x() { return this.motion.x; }
  get y() { return this.motion.y; }

  // j.java:82–86 and d.java:70–74 use only the player's feet and horizontal center.
  hits(player: Player) {
    const dx = Math.abs(Math.floor(player.x * BOSS_PIXELS_X) - Math.floor(this.x * BOSS_PIXELS_X));
    const dy = (Math.floor(player.y * BOSS_PIXELS_Y) - Math.floor(this.y * BOSS_PIXELS_Y)) * (player.flip?.direction ?? 1);
    const radius = this.radius * DIFFICULTY[this.difficulty].hazardBox;
    const damage = playerDamageBox(player, true);
    // Source contact is a feet-centered square. Shrinking from the feet removes the
    // player's horizontal edges and head margin without expanding that source square.
    return dx < radius - damage.insetX && dy > -radius && dy < radius - damage.removedTop;
  }

  step(world: World) {
    this.px = this.x;
    this.py = this.y;
    this.age++;
    return this.update(world);
  }

  protected abstract update(world: World): boolean;
}

// j.java:21–54,65–86. M3.1 also uses this speed and contact radius.
export const LIGHTNING_SPEED = 4;
export const LIGHTNING_RADIUS = 20;

export class Lightning extends Projectile {
  readonly kind = "lightning";
  protected readonly radius = LIGHTNING_RADIUS;
  get frame() {
    return Math.floor(Math.max(0, this.age - 1) / LIGHTNING_ANIMATION.ticks_per_frame) % LIGHTNING_ANIMATION.frames;
  }

  constructor(x: number, y: number, corner: number, difficulty: Difficulty = "normal") {
    super(x, y, difficulty);
    const targetX = corner < 2 ? 148 : -20;
    const directionY = corner === 0 || corner === 3 ? 1 : -1;
    this.motion.aim(targetX, y + directionY * Math.abs(targetX - x), LIGHTNING_SPEED * DIFFICULTY[this.difficulty].projectileSpeed);
  }

  protected update() {
    return this.motion.step();
  }
}

// d.java:22–50,55–74.
export class BubbleShot extends Projectile {
  readonly kind = "bubble";
  protected readonly radius = 15;
  private readonly lifetime: number;

  constructor(x: number, y: number, random: () => number, difficulty: Difficulty = "normal") {
    super(x, y, difficulty);
    this.lifetime = randomInt(random, 64, 96);
    this.pickTarget(random);
  }

  get frame() {
    return Math.floor(Math.max(0, this.age - 1) / BUBBLE_ANIMATION.ticks_per_frame) % BUBBLE_ANIMATION.frames;
  }

  private pickTarget(random: () => number) {
    this.motion.aim(randomInt(random, 0, 127), randomInt(random, 0, 127), 1228 / 1024 * DIFFICULTY[this.difficulty].projectileSpeed);
  }

  protected update(world: World) {
    if (this.age > this.lifetime) return true;
    if (this.motion.step()) this.pickTarget(world.random);
    return false;
  }
}
