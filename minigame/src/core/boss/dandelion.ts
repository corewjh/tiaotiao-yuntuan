import type { Player, World } from "../types.ts";
import { Boss } from "./boss.ts";

export class Dandelion extends Boss {
  private direction = -1;

  constructor() {
    // s.java:39–56,66–76,101–127,159–170.
    super("dandelion", 64, -10, "idle");
    this.hurtTicks = 21;
  }

  protected override canHitBody(p: Player) {
    return p.state === "rise" || p.state === "double";
  }

  protected update(_world: World) {
    if (!this.bodyEnabled) {
      this.y += 2;
      this.bodyEnabled = this.y > 32;
      return;
    }
    this.x += this.direction * 2;
    if (this.x < 25) this.direction = 1;
    if (this.x > 102) this.direction = -1;
  }

  protected updateDefeat(_world: World, age: number) {
    if (age > 20) this.y--;
    this.exited = this.y < -10;
  }
}
