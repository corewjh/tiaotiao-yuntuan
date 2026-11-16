import {
  ENEMY_POINTS, EXTRA_LIFE_MEDALS, INITIAL_SECONDS, MEDAL_POINTS, RING_POINTS,
  TIME_BONUS_MAX, TIME_BONUS_PER_SECOND,
} from "./constants.ts";
import { setComboLabel } from "./effects.ts";
import type { World } from "./types.ts";

export function addMedal(world: World) {
  world.medals++;
  world.sounds.push("medal");
  const points = ++world.medalChain * MEDAL_POINTS;
  world.score += points;
  setComboLabel(world, points);
  if (world.medals >= EXTRA_LIFE_MEDALS && !world.extraLifeAwarded) {
    world.extraLifeAwarded = true;
    world.lives++;
    world.sounds.push("extra_life");
  }
}

export function addEnemyScore(world: World) {
  const points = ++world.enemyChain * ENEMY_POINTS;
  world.score += points;
  setComboLabel(world, points);
}

export function pointsForRing(distance: number) {
  return RING_POINTS.find(([limit]) => distance < limit)![1];
}

// A1/A2. The M1 result screen only shows outcome and navigation.
export function scoreOnClear(score: number, medals: number, seconds: number) {
  return score + medals * MEDAL_POINTS
    + Math.max(0, TIME_BONUS_MAX - (INITIAL_SECONDS - seconds) * TIME_BONUS_PER_SECOND);
}
