import type { Player, World } from "../types.ts";
import { BOSS_PIXELS_X, BOSS_PIXELS_Y } from "./animation.ts";
import { Motion } from "./motion.ts";

export abstract class Projectile {
  px: number;
  py: number;
  protected readonly motion: Motion;
  protected age = 0;
  abstract kind: string;
  abstract frame: number;
  protected abstract radius: number;

  constructor(x: number, y: number) {
    this.motion = new Motion(x, y);
    this.px = x;
    this.py = y;
  }

  get x() { return this.motion.x; }
  get y() { return this.motion.y; }

  // j.java:82–86 and d.java:70–74 use only the player's feet and horizontal center.
  hits(player: Player) {
    const dx = Math.abs(Math.floor(player.x * BOSS_PIXELS_X) - Math.floor(this.x * BOSS_PIXELS_X));
    const dy = Math.abs(Math.floor(player.y * BOSS_PIXELS_Y) - Math.floor(this.y * BOSS_PIXELS_Y));
    return dx < this.radius && dy < this.radius;
  }

  step(world: World) {
    this.px = this.x;
    this.py = this.y;
    this.age++;
    return this.update(world);
  }

  protected abstract update(world: World): boolean;
}

// j.java:21–54,65–86.
export class Lightning extends Projectile {
  readonly kind = "lightning";
  protected readonly radius = 20;
  get frame() { return (this.age - 1 + 3) % 3; }

  constructor(x: number, y: number, corner: number) {
    super(x, y);
    const targetX = corner < 2 ? 148 : -20;
    const directionY = corner === 0 || corner === 3 ? 1 : -1;
    this.motion.aim(targetX, y + directionY * Math.abs(targetX - x), 4);
  }

  protected update() {
    return this.motion.step();
  }
}
