import type { Difficulty, World } from "../types.ts";
import { BossAnimation } from "./animation.ts";
import { Boss, DEFEAT_HOLD_FRAMES } from "./boss.ts";

const ORDER = [0, 3, 0, 3, 1, 2, 1, 2] as const;
const BODY_ACTIONS = ["attack_a", "attack_b", "attack_c", "attack_d"] as const;
const VINE_ACTIONS = ["whip_down_right", "whip_up_right", "whip_up_left", "whip_down_left"] as const;
const LOTUS_REST_TICKS = 6; // TODO(verify): [本作] rest after each whip (BOSSES §2).

export class LotusBell extends Boss {
  readonly vine = BossAnimation.lotusVine("whip_down_right");
  private wakeAge = 0;
  private attackIndex = 0;
  private restLeft = 0;

  constructor(difficulty: Difficulty = "normal") {
    // p.java:30–41. The 240-pixel variant uses (64,82).
    super("lotus_bell", 64, 82, "sleep", difficulty);
  }

  private startAttack() {
    const direction = ORDER[this.attackIndex];
    this.play(BODY_ACTIONS[direction]);
    this.vine.play(VINE_ACTIONS[direction]);
  }

  protected update(_world: World, fighting: boolean) {
    if (!fighting) return;
    // p.java:118–132,203–219. Wake before enabling the body.
    if (!this.bodyEnabled) {
      if (this.animation.action === "sleep") this.play("wake");
      else if (++this.wakeAge === this.wait(this.animation.duration)) {
        this.bodyEnabled = true;
        this.startAttack();
      }
      return;
    }
    if (this.hurtAge !== null) return;
    if (this.restLeft > 0) {
      if (--this.restLeft === 0) {
        this.attackIndex = (this.attackIndex + 1) % ORDER.length;
        this.startAttack();
      } else if (!this.animation.done) {
        // Recovery from a hit restarts the body action. Return to its resting pose.
        this.animation.holdLastFrame();
      }
      return;
    }
    this.vine.tick();
    if (this.vine.done) {
      this.restLeft = this.wait(LOTUS_REST_TICKS);
      this.animation.holdLastFrame();
    }
  }

  get appendageBoxes() {
    return this.bodyEnabled && this.hp > 0 && this.restLeft === 0 ? this.vine.boxes : [];
  }

  get hazards() {
    return this.hurtAge === null ? this.appendageBoxes : [];
  }

  protected updateDefeat(_world: World, age: number) {
    // p.java:133–137,190–193.
    this.exited = age >= DEFEAT_HOLD_FRAMES;
  }
}
