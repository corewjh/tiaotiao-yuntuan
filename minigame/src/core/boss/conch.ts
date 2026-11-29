import type { Difficulty, World } from "../types.ts";
import { DIFFICULTY } from "../constants.ts";
import { Boss, DEFEAT_HOLD_FRAMES } from "./boss.ts";

// TODO(verify): [本作] Retracted hand frames remain visible without dealing damage (BOSSES §1).
const CONCH_RETRACTED_FRAMES = new Set([3, 11, 21, 27]);
const CONCH_HAZARD_SCALE = 0.75; // TODO(verify): [本作] hand collision scale (BOSSES §2).

export class Conch extends Boss {
  private attackSide = 0;

  constructor(difficulty: Difficulty = "normal") {
    // o.java:28–45,82–96.
    super("conch", 104, 86, "intro", difficulty);
    this.bodyEnabled = true;
  }

  get hazards() {
    if (CONCH_RETRACTED_FRAMES.has(this.animation.frame)) return [];
    return this.appendageBoxes.map(box => {
      const width = box.width * CONCH_HAZARD_SCALE;
      const height = box.height * CONCH_HAZARD_SCALE;
      return { ...box, x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
    });
  }

  protected get animationWaitScale() {
    // o.java:82–125 transitions at animation completion; boss3.dat stores its waits as frame holds.
    // TODO(verify): [本作] Scale only the existing harmless retracted holds, never the active strike.
    return this.animation.action !== "hurt" && CONCH_RETRACTED_FRAMES.has(this.animation.frame)
      ? DIFFICULTY[this.difficulty].wait : 1;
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
    this.exited = age >= DEFEAT_HOLD_FRAMES; // o.java:127–132.
  }
}
