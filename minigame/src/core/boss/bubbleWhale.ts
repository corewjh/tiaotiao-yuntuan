import type { Difficulty, World } from "../types.ts";
import { Boss, DEFEAT_HOLD_FRAMES } from "./boss.ts";
import { Motion } from "./motion.ts";
import { BubbleShot } from "./projectile.ts";

const WAYPOINTS = [[96, 64], [64, 96], [32, 64], [64, 32]] as const;

export class BubbleWhale extends Boss {
  private readonly motion = new Motion(64, -10);
  private phase: "entering" | "rest" | "patrol" = "entering";
  private restAge = 0;
  private restTicks = 16;
  private nextPoint = 0;

  constructor(difficulty: Difficulty = "normal") {
    super("bubble_whale", 64, -10, "rest", difficulty);
    this.motion.aim(64, 32, 1);
  }

  private burst(world: World) {
    // w.java:199–208. Spawn three with at most eight active.
    for (let i = 0; i < 3 && this.projectiles.length < 8; i++) {
      this.projectiles.push(new BubbleShot(this.x, this.y, world.random, this.difficulty));
    }
  }

  private aimForNextPoint() {
    const [x, y] = WAYPOINTS[this.nextPoint];
    this.motion.aim(x, y, 1);
  }

  protected update(world: World) {
    // w.java:61–84,90–125.
    if (this.phase === "entering") {
      if (this.motion.step()) this.phase = "rest";
    } else if (this.phase === "rest") {
      if (this.restAge++ === this.wait(this.restTicks)) {
        this.burst(world);
        this.phase = "patrol";
        this.nextPoint = 0;
        this.aimForNextPoint();
        this.bodyEnabled = true;
        this.play("move");
      }
    } else if (this.motion.step()) {
      if (++this.nextPoint === WAYPOINTS.length) {
        this.phase = "rest";
        this.restAge = 0;
        this.restTicks = 48;
        this.play("rest");
      } else {
        // The second burst originates at the left corner, as the whale turns toward the top.
        if (this.nextPoint === 3) this.burst(world);
        this.aimForNextPoint();
      }
    }
    this.x = this.motion.x;
    this.y = this.motion.y;
    this.updateProjectiles(world);
  }

  protected updateDefeat(_world: World, age: number) {
    // [本作] M3.8b: no retreat — the Boss bursts in place and leaves after the stun.
    if (age === 0) this.projectiles.length = 0;
    this.exited = age >= DEFEAT_HOLD_FRAMES;
  }
}
