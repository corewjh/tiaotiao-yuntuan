import { hurt } from "../collide.ts";
import { PLAYER_BOX_PIXELS } from "../constants.ts";
import { knockFromBoss } from "../player.ts";
import type { Player, World } from "../types.ts";
import { BOSS_PIXELS_X, BOSS_PIXELS_Y, BossAnimation } from "./animation.ts";
import type { BossBox, BossId } from "./animation.ts";

// i.java:26–43,69–75; q.java:650–652. s.java has its own recovery and exit timing.
export const BOSS_HP = 80;
const HIT_DAMAGE = 10;
const DEFEAT_POINTS = 10_000;

export abstract class Boss {
  readonly id: BossId;
  readonly animation: BossAnimation;
  x: number;
  y: number;
  px: number;
  py: number;
  hp = BOSS_HP;
  hurtAge: number | null = null;
  defeatAge: number | null = null;
  exited = false;
  protected bodyEnabled = false;
  protected hurtTicks = 32;
  private activeAction: string;

  constructor(id: BossId, x: number, y: number, action: string) {
    this.id = id;
    this.x = this.px = x;
    this.y = this.py = y;
    this.animation = BossAnimation.body(id, action);
    this.activeAction = action;
  }

  get flashing() { return this.hurtAge !== null && this.hurtAge % 2 === 1; }

  protected play(action: string) {
    this.activeAction = action;
    if (this.hurtAge === null) this.animation.play(action);
  }

  protected abstract update(world: World, fighting: boolean): void;
  protected abstract updateDefeat(world: World, age: number): void;

  protected canHitBody(p: Player) {
    // i.java:81–90 and l.java:198–218 accept 5/6/8 and falling 10, excluding boost 9.
    return p.state === "rise" || p.state === "double" || p.state === "spring";
  }

  protected onHit(_world: World) {}

  protected contactBoxes(): readonly BossBox[] { return this.animation.boxes; }

  protected overlaps(p: Player, box: BossBox) {
    const y = Math.floor(p.y * BOSS_PIXELS_Y);
    const x = Math.floor(p.x * BOSS_PIXELS_X);
    const heights = PLAYER_BOX_PIXELS[p.state];
    const [, height] = heights[p.age % heights.length];
    const left = Math.floor(this.x * BOSS_PIXELS_X) + box.x;
    const top = Math.floor(this.y * BOSS_PIXELS_Y) + box.y;
    return x > left && x < left + box.width && y > top && y - height < top + box.height;
  }

  protected collide(world: World) {
    const p = world.player;
    const attacksBody = this.canHitBody(p);
    if (p.landed || (!attacksBody && p.state !== "fall")) return;
    for (const box of this.contactBoxes()) {
      if ((box.kind === "body" && !this.bodyEnabled) || !this.overlaps(p, box)) continue;
      if (box.kind === "hazard" || !attacksBody) hurt(world);
      else {
        knockFromBoss(p, this.id === "conch");
        world.sounds.push("enemy_hit");
        this.hp -= HIT_DAMAGE;
        this.hurtAge = 0;
        this.animation.play("hurt");
        this.onHit(world);
      }
      return;
    }
  }

  step(world: World, fighting: boolean) {
    this.px = this.x;
    this.py = this.y;
    if (this.exited) return;
    this.animation.tick();
    if (this.hp === 0) {
      if (this.defeatAge === null) {
        this.defeatAge = 0;
        this.hurtAge = null;
        world.score += DEFEAT_POINTS;
      }
      this.updateDefeat(world, this.defeatAge++);
      return;
    }
    if (this.hurtAge !== null && ++this.hurtAge >= this.hurtTicks) {
      this.hurtAge = null;
      this.animation.play(this.activeAction);
    }
    this.update(world, fighting);
    if (fighting && this.hurtAge === null) this.collide(world);
  }
}
