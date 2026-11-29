import type { Difficulty, World } from "../types.ts";
import { Boss, DEFEAT_HOLD_FRAMES } from "./boss.ts";
import { Motion, randomInt } from "./motion.ts";
import { Lightning } from "./projectile.ts";

const CORNERS = [[32, 32], [32, 96], [96, 96], [96, 32]] as const;

export class LanternOwl extends Boss {
  private readonly motion = new Motion(150, 32);
  private corner = 0;
  private phase: "entering" | "volley" | "moving" = "entering";
  private volleyAge = 0;
  private volleyLeft = 0;
  private shotDelay = 0;

  constructor(difficulty: Difficulty = "normal", id: "lantern_owl" | "storm_king" = "lantern_owl") {
    // r.java:70–96,104–137,219–221.
    super(id, 150, 32, "move", difficulty);
    this.motion.aim(...CORNERS[0], 4);
  }

  private startVolley(world: World) {
    this.phase = "volley";
    this.volleyAge = -1;
    this.shotDelay = 0;
    this.volleyLeft = randomInt(world.random, 3, 6);
    this.play("attack");
  }

  protected update(world: World) {
    // CFR renders r.java:111's inherited short as the shot counter of the same name.
    // Bytecode b(B)V 54–75 compares the state age to 32; 87–191 uses the separate int count.
    if (this.phase !== "entering") this.bodyEnabled = true;
    if (this.phase !== "volley") {
      if (this.motion.step()) this.startVolley(world);
    } else if (this.volleyAge >= this.wait(32)) {
      if (this.hurtAge === null) {
        this.phase = "moving";
        this.corner = (this.corner + 1) % CORNERS.length;
        const [x, y] = CORNERS[this.corner];
        this.motion.aim(x, y, 1);
        this.play("move");
      }
    } else if (this.hurtAge === null && this.volleyLeft > 0) {
      if (this.shotDelay === 0) {
        if (this.projectiles.length < 16) this.projectiles.push(new Lightning(this.x, this.y - 10, this.corner, this.difficulty));
        this.volleyLeft--;
      }
      this.shotDelay = (this.shotDelay + 1) % this.wait(6);
    }
    if (this.phase === "volley") this.volleyAge++;
    this.x = this.motion.x;
    this.y = this.motion.y;
    this.updateProjectiles(world);
  }

  protected updateDefeat(_world: World, age: number) {
    // [本作] M3.8b: no retreat — shots vanish, the Boss bursts in place and leaves after the stun.
    if (age === 0) this.projectiles.length = 0;
    this.exited = age >= DEFEAT_HOLD_FRAMES;
  }
}
