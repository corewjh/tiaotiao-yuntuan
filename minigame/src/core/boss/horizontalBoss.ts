import type { Difficulty, World } from "../types.ts";
import { Boss } from "./boss.ts";
import { Motion } from "./motion.ts";

// m.java:64–113,133–138 and v.java:62–117 share the descent and left/right route.
export abstract class HorizontalBoss extends Boss {
  private readonly motion = new Motion(32, -10);
  private readonly height: number;
  private phase: "entering" | "waiting" | "patrol" = "entering";
  private waitAge = 0;
  private nextX = 96;

  constructor(id: "gloom_cloud" | "hourglass_camel" | "thunder_cloud" | "flip_beast" | "ring_beast",
              height: number, difficulty: Difficulty = "normal") {
    super(id, 32, -10, "idle", difficulty);
    this.height = height;
    this.motion.aim(32, height, 1);
  }

  protected onPatrol(_world: World) {}

  protected update(world: World) {
    if (this.phase === "entering") {
      if (this.motion.step()) this.phase = "waiting";
    } else if (this.phase === "waiting") {
      this.bodyEnabled = true;
      if (this.waitAge++ === this.wait(16)) {
        this.phase = "patrol";
        this.motion.aim(this.nextX, this.height, 1);
      }
    } else {
      if (this.motion.step()) {
        this.nextX = this.nextX === 96 ? 32 : 96;
        this.motion.aim(this.nextX, this.height, 1);
      }
      this.onPatrol(world);
    }
    this.x = this.motion.x;
    this.y = this.motion.y;
  }

  protected updateDefeat(_world: World, age: number) {
    if (age === 0) this.motion.aim(this.x, -10, 1);
    this.exited = this.motion.step();
    this.y = this.motion.y;
  }
}
