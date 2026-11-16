import {
  ENEMY_POINTS, EXTRA_LIFE_FLASH_FRAMES, EXTRA_LIFE_MEDALS, INITIAL_SECONDS, MEDAL_POINTS, RING_POINTS,
  TIME_BONUS_MAX, TIME_BONUS_PER_SECOND,
} from "./constants.ts";
import { setComboLabel } from "./effects.ts";
import type { Settlement, World } from "./types.ts";

export function addMedal(world: World) {
  world.medals++;
  world.sounds.push("medal");
  const points = ++world.medalChain * MEDAL_POINTS;
  world.score += points;
  setComboLabel(world, points);
  if (world.medals >= EXTRA_LIFE_MEDALS && !world.extraLifeAwarded) {
    world.extraLifeAwarded = true;
    world.extraLifeFlash = EXTRA_LIFE_FLASH_FRAMES;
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

// x.java:3632–3649 computes the final score using the stopped clock and current holdings.
export function scoreOnClear(processScore: number, medals: number, seconds: number): Settlement {
  const timeBonus = Math.max(0, TIME_BONUS_MAX - (INITIAL_SECONDS - seconds) * TIME_BONUS_PER_SECOND);
  return {
    processScore, medals, timeBonus, total: processScore + medals * MEDAL_POINTS + timeBonus,
    collectionComplete: medals >= EXTRA_LIFE_MEDALS,
    shownMedals: 0, shownTimeBonus: TIME_BONUS_MAX,
  };
}

export function advanceSettlement(score: Settlement) {
  const rolling = isScoreRolling(score);
  score.shownTimeBonus = Math.max(score.timeBonus, score.shownTimeBonus - TIME_BONUS_PER_SECOND);
  score.shownMedals = Math.min(score.medals, score.shownMedals + 1);
  return rolling;
}

export function isScoreRolling(score: Readonly<Settlement>) {
  return score.shownTimeBonus > score.timeBonus || score.shownMedals < score.medals;
}

export function fastForwardSettlement(score: Settlement): "score_roll" | null {
  if (!isScoreRolling(score)) return null;
  score.shownTimeBonus = score.timeBonus;
  score.shownMedals = score.medals;
  return "score_roll";
}
