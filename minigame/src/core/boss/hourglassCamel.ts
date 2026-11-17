import { objectBox } from "../objects.ts";
import type { Difficulty, World } from "../types.ts";
import { HorizontalBoss } from "./horizontalBoss.ts";

const SPAWNS = [[24, 40], [96, 64]] as const;
const MINION_TYPE = 16;

export class HourglassCamel extends HorizontalBoss {
  private summonAge = 0;

  constructor(difficulty: Difficulty = "normal") { super("hourglass_camel", 32, difficulty); }

  protected update(world: World) {
    super.update(world);
    // v.java:120–127,194–196. Existing slots are left in place.
    if (this.summonAge === 0) this.spawnMinions(SPAWNS.length, index => {
      const [x, y] = SPAWNS[index];
      return [x, y, MINION_TYPE, x];
    });
    this.summonAge = (this.summonAge + 1) % this.wait(80);
  }

  protected updateMinions(world: World) {
    // v.java:148–158 and x.java:3174–3194 place living minions on the first two
    // objects above -5 after the regular enemy update, preserving their knockback.
    const goal = world.goal;
    const targets = goal === null ? []
      : world.objects.filter(obj => !obj.consumed && obj.y < goal).slice(0, SPAWNS.length);
    super.updateMinions(world);
    for (const [index, minion] of this.minions.entries()) {
      if (!minion || minion.hit) continue;
      const platform = targets[index];
      minion.x = platform ? platform.x + 4 : -1;
      minion.y = platform ? platform.y - objectBox(MINION_TYPE).height : -1;
    }
  }
}
