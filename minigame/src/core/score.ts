import {
  CROWN_CLEAR_COUNT, CROWN_COLLECTION_COUNT, CROWN_REVEAL_TICKS, CROWN_TIME_SECONDS, CROWN_TIME_SECONDS_BOSS, MAX_CROWNS,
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
  if (!world.endless && world.medals >= EXTRA_LIFE_MEDALS && !world.extraLifeAwarded) {
    world.extraLifeAwarded = true;
    world.extraLifeFlash = EXTRA_LIFE_FLASH_FRAMES;
    world.lives++;
    world.sounds.push("extra_life");
  }
}

export function addEnemyScore(world: World) {
  const points = ++world.enemyChain * ENEMY_POINTS * world.modifiers.enemyScoreScale;
  world.score += points;
  setComboLabel(world, points);
}

export function pointsForRing(distance: number, reach = 0) {
  return RING_POINTS.find(([limit]) => distance < limit + reach)![1];
}

// x.java:3632–3649 computes the final score using the stopped clock and current holdings.
export function scoreOnClear(processScore: number, medals: number, seconds: number, kind: "climb" | "boss" = "climb"): Settlement {
  const elapsed = INITIAL_SECONDS - seconds;
  const timeBonus = Math.max(0, TIME_BONUS_MAX - elapsed * TIME_BONUS_PER_SECOND);
  const collectionComplete = medals >= EXTRA_LIFE_MEDALS;
  const crownTimeSeconds = kind === "boss" ? CROWN_TIME_SECONDS_BOSS : CROWN_TIME_SECONDS;
  let crowns = CROWN_CLEAR_COUNT;
  if (collectionComplete) crowns = elapsed <= crownTimeSeconds ? MAX_CROWNS : CROWN_COLLECTION_COUNT;
  return {
    processScore, medals, timeBonus, total: processScore + medals * MEDAL_POINTS + timeBonus,
    collectionComplete, crowns, crownTimeSeconds, crownRevealTicks: 0,
    shownMedals: 0, shownTimeBonus: TIME_BONUS_MAX,
  };
}

export function advanceSettlement(score: Settlement) {
  if (!isScoreRolling(score)) {
    score.crownRevealTicks = Math.min(score.crowns * CROWN_REVEAL_TICKS, score.crownRevealTicks + 1);
    return false;
  }
  score.shownTimeBonus = Math.max(score.timeBonus, score.shownTimeBonus - TIME_BONUS_PER_SECOND);
  score.shownMedals = Math.min(score.medals, score.shownMedals + 1);
  return true;
}

export function isScoreRolling(score: Readonly<Settlement>) {
  return score.shownTimeBonus > score.timeBonus || score.shownMedals < score.medals;
}

export function shownCrowns(score: Readonly<Settlement>) {
  return Math.floor(score.crownRevealTicks / CROWN_REVEAL_TICKS);
}

export function visibleNewFriend(score: Readonly<Settlement>) {
  return !isScoreRolling(score) && shownCrowns(score) >= score.crowns ? score.newFriend : undefined;
}

export function takeNewFriendSound(score: Settlement): "new_friend" | null {
  // x.java:3840–3853 plays the unlock cue; CHARACTERS §5b ties it to the banner appearing.
  if (score.newFriendSoundPlayed || visibleNewFriend(score) === undefined) return null;
  score.newFriendSoundPlayed = true;
  return "new_friend";
}

export function fastForwardSettlement(score: Settlement): "score_roll" | null {
  score.crownRevealTicks = score.crowns * CROWN_REVEAL_TICKS;
  if (!isScoreRolling(score)) return null;
  score.shownTimeBonus = score.timeBonus;
  score.shownMedals = score.medals;
  return "score_roll";
}
