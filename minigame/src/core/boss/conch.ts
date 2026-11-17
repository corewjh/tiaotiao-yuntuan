import type { World } from "../types.ts";
import { Boss } from "./boss.ts";

// TODO(verify): [本作] Retracted hand frames remain visible without dealing damage (BOSSES §1).
const CONCH_RETRACTED_FRAMES = new Set([3, 11, 21, 27]);

export class Conch extends Boss {
  private attackSide = 0;

  constructor() {
    // o.java:28–45,82–96.
    super("conch", 104, 86, "intro");
    this.bodyEnabled = true;
  }

  get hazards() {
    return CONCH_RETRACTED_FRAMES.has(this.animation.frame) ? [] : this.appendageBoxes;
  }

  protected update() {
    if (!this.animation.done) return;
    if (this.animation.action !== "intro") this.attackSide ^= 1;
    this.play(this.attackSide === 0 ? "attack_a" : "attack_b");
  }

  protected onHit(world: World) {
    // o.java:136–178 changes the next attack's side and queues up to three hit effects.
    this.attackSide ^= 1;
    this.play(this.attackSide === 0 ? "attack_a" : "attack_b");
    if (this.impacts.length < 3) this.impacts.push({ x: world.player.x, y: world.player.y, age: 0 });
  }

  protected updateDefeat(_world: World, age: number) {
    this.exited = age >= 32; // o.java:127–132.
  }
}
