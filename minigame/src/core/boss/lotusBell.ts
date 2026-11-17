import type { World } from "../types.ts";
import { BossAnimation } from "./animation.ts";
import { Boss } from "./boss.ts";

const ORDER = [0, 3, 0, 3, 1, 2, 1, 2] as const;
const BODY_ACTIONS = ["attack_a", "attack_b", "attack_c", "attack_d"] as const;
const VINE_ACTIONS = ["whip_down_right", "whip_up_right", "whip_up_left", "whip_down_left"] as const;

export class LotusBell extends Boss {
  readonly vine = BossAnimation.lotusVine("whip_down_right");
  private wakeAge = 0;
  private attackIndex = 0;

  constructor() {
    // p.java:30–41. The 240-pixel variant uses (64,82).
    super("lotus_bell", 64, 82, "sleep");
  }

  private startAttack() {
    const direction = ORDER[this.attackIndex];
    this.play(BODY_ACTIONS[direction]);
    this.vine.play(VINE_ACTIONS[direction]);
  }

  protected update(_world: World, fighting: boolean) {
    if (!fighting) return;
    // p.java:118–132,203–219. Wake before enabling the body; advance the vine until step index 8.
    if (!this.bodyEnabled) {
      if (this.animation.action === "sleep") this.play("wake");
      else if (++this.wakeAge === this.animation.duration) {
        this.bodyEnabled = true;
        this.startAttack();
      }
      return;
    }
    if (this.hurtAge !== null) return;
    this.vine.tick();
    if (this.vine.lastStep) {
      this.attackIndex = (this.attackIndex + 1) % ORDER.length;
      this.startAttack();
    }
  }

  get appendageBoxes() {
    return this.bodyEnabled && this.hp > 0 ? this.vine.boxes : [];
  }

  get hazards() {
    return this.hurtAge === null ? this.appendageBoxes : [];
  }

  protected updateDefeat(_world: World, age: number) {
    // p.java:133–137,190–193.
    this.exited = age >= 32;
  }
}
