import { ORIGINAL_WIDTH } from "../constants.ts";
import type { Difficulty, World } from "../types.ts";
import { LanternOwl } from "./lanternOwl.ts";

const SPAWNS = [
  [-30, 40, Math.trunc(ORIGINAL_WIDTH * 54 / 100)],
  [168, 80, Math.trunc(ORIGINAL_WIDTH * 19 / 100)],
] as const;

export class StormKing extends LanternOwl {
  private summonAge = 0;

  constructor(difficulty: Difficulty = "normal") { super(difficulty, "storm_king"); }

  protected update(world: World) {
    super.update(world);
    // u.java:66–90,125–126. The patrol and lightning are inherited from r.
    if (this.summonAge === 0) this.spawnMinions(SPAWNS.length, index => {
      const [x, y, end] = SPAWNS[index];
      return [x, y, 11, end];
    });
    this.summonAge = (this.summonAge + 1) % this.wait(160);
  }
}
