import { DIFFICULTY } from "../constants.ts";
import type { Difficulty, World } from "../types.ts";
import { HorizontalBoss } from "./horizontalBoss.ts";
import { randomInt } from "./motion.ts";

// TODO(verify): [本作] Spawn columns and collision scale (BOSSES §2).
const MINION_X = [24, 64, 104] as const;
const GLOOM_MINION_COLLISION_SCALE = 0.85;

export class GloomCloud extends HorizontalBoss {
  readonly minionCollisionScale = GLOOM_MINION_COLLISION_SCALE;
  private summonAge = 0;
  private attackDelay: number | null = null;
  private attackLeft = 16;

  constructor(difficulty: Difficulty = "normal") { super("gloom_cloud", 48, difficulty); }

  protected update(world: World) {
    super.update(world);
    // m.java:142–149,212–214.
    if (this.summonAge === 0) this.spawnMinions(MINION_X.length, i => [MINION_X[i], 74, 14, MINION_X[i]]);
    this.summonAge = (this.summonAge + 1) % DIFFICULTY[this.difficulty].gloomSummonTicks;
  }

  protected onPatrol(world: World) {
    // m.java:77–79,114–129. Position keeps moving during the attack expression.
    this.attackDelay ??= randomInt(world.random, this.wait(32), this.wait(80));
    if (this.attackDelay > 0) this.attackDelay--;
    else if (this.attackLeft > 0) {
      if (this.attackLeft === 16 && this.hurtAge === null) this.play("attack");
      this.attackLeft--;
    } else {
      if (this.hurtAge === null) this.play("idle");
      this.attackDelay = randomInt(world.random, this.wait(32), this.wait(80));
      this.attackLeft = 16;
    }
  }
}
