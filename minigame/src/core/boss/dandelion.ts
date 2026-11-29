import type { Difficulty, Player, World } from "../types.ts";
import { Boss, DEFEAT_HOLD_FRAMES } from "./boss.ts";
import { randomInt } from "./motion.ts";

const SPAWN_X = [-30, -50, 128, 148];
const PATROL_X = [108, 118, 10, 20];

export class Dandelion extends Boss {
  private direction = -1;
  private summonIn = 0;

  constructor(difficulty: Difficulty = "normal") {
    // s.java:39–56,66–76,101–127,159–170.
    super("dandelion", 64, -10, "idle", difficulty);
    this.hurtTicks = 21;
    this.deferDefeat = true;
  }

  protected override canHitBody(p: Player) {
    return p.state === "rise" || p.state === "double";
  }

  protected update(world: World) {
    // s.java:130–152 fills the vacant slots immediately, then every 81 updates.
    if (this.summonIn-- === 0) {
      this.summonIn = this.wait(80);
      this.spawnMinions(4, () => {
        const y = randomInt(world.random, 50, 80);
        const side = randomInt(world.random, 0, 3);
        return [SPAWN_X[side], y, 10, PATROL_X[side]];
      });
    }
    if (this.y <= 32) {
      this.y += 2;
      return;
    }
    this.bodyEnabled = true;
    this.x += this.direction * 2;
    if (this.x < 25) this.direction = 1;
    if (this.x > 102) this.direction = -1;
  }

  protected updateDefeat(_world: World, age: number) {
    // [本作] M3.8b: no retreat — the Boss bursts in place and leaves after the stun.
    this.exited = age >= DEFEAT_HOLD_FRAMES;
  }
}
