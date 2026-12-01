import { CROWN_CLEAR_COUNT, CROWN_COLLECTION_COUNT, MAX_CROWNS } from "./constants.ts";
import { LEVELS } from "./levels.ts";
import type { Settlement } from "./types.ts";

interface LevelProgress {
  unlocked: boolean;
  cleared: boolean;
  collected: boolean;
  bestScore: number;
  bestCrowns: number;
}

export type CampaignProgress = Record<number, LevelProgress>;
export const FINAL_LEVEL_ID = LEVELS[LEVELS.length - 1].id;

export function missingFinalCrowns(progress: CampaignProgress) {
  return LEVELS.slice(0, -1).filter(level => progress[level.id].bestCrowns < CROWN_COLLECTION_COUNT);
}

export function restoreStage(entry: Partial<LevelProgress> | undefined, first: boolean): LevelProgress {
  const legacyCleared = entry?.cleared === true ? CROWN_CLEAR_COUNT : 0;
  const legacyCrowns = entry?.collected === true ? CROWN_COLLECTION_COUNT : legacyCleared;
  const savedCrowns = entry?.bestCrowns ?? 0;
  const validCrowns = Number.isInteger(savedCrowns) && savedCrowns >= 0 && savedCrowns <= MAX_CROWNS ? savedCrowns : 0;
  const bestCrowns = Math.max(legacyCrowns, validCrowns);
  const best = entry?.bestScore ?? 0;
  return {
    unlocked: first || entry?.unlocked === true,
    cleared: bestCrowns > 0,
    collected: bestCrowns >= CROWN_COLLECTION_COUNT,
    bestCrowns,
    bestScore: Number.isSafeInteger(best) && best > 0 ? best : 0,
  };
}

export function restoreProgress(saved?: unknown): CampaignProgress {
  const entries = saved !== null && typeof saved === "object"
    ? saved as Record<number, Partial<LevelProgress> | undefined> : {};
  const progress: CampaignProgress = {};
  for (const { id } of LEVELS) {
    progress[id] = restoreStage(entries[id], id === LEVELS[0].id);
  }
  for (let i = 0; i < LEVELS.length; i++) {
    if (LEVELS[i].stage === 2 && progress[LEVELS[i].id].cleared && i + 2 < LEVELS.length) {
      const nextWorld = LEVELS[i + 2];
      if (nextWorld.id !== FINAL_LEVEL_ID) progress[nextWorld.id].unlocked = true;
    }
  }
  progress[FINAL_LEVEL_ID].unlocked = missingFinalCrowns(progress).length === 0;
  return progress;
}

export function recordStageClear(entry: LevelProgress, result: Pick<Settlement, "crowns" | "total">) {
  // x.java:3640–3663 keeps the best score, records collection and advances unlocks.
  entry.cleared = true;
  entry.bestCrowns = Math.max(entry.bestCrowns, result.crowns);
  entry.collected = entry.bestCrowns >= CROWN_COLLECTION_COUNT;
  entry.bestScore = Math.max(entry.bestScore, result.total);
}

export function recordClear(progress: CampaignProgress, id: number, result: Pick<Settlement, "crowns" | "total">) {
  recordStageClear(progress[id], result);
  const index = LEVELS.findIndex(level => level.id === id);
  const next = LEVELS[index + 1];
  if (next && next.id !== FINAL_LEVEL_ID) progress[next.id].unlocked = true;
  // Small stages gate mainline; Boss stages never block advancing to the next world's stage 1.
  if (index >= 0 && LEVELS[index].stage === 2 && index + 2 < LEVELS.length) {
    const nextWorld = LEVELS[index + 2];
    if (nextWorld.id !== FINAL_LEVEL_ID) progress[nextWorld.id].unlocked = true;
  }
  // GAME_RULES §8: The two-crown gate preserves the original collection requirement.
  progress[FINAL_LEVEL_ID].unlocked = missingFinalCrowns(progress).length === 0;
}
