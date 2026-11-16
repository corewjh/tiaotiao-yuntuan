import { LEVELS } from "./levels.ts";
import type { Settlement } from "./types.ts";

interface LevelProgress {
  unlocked: boolean;
  cleared: boolean;
  collected: boolean;
  bestScore: number;
}

export type CampaignProgress = Record<number, LevelProgress>;
export const FINAL_LEVEL_ID = LEVELS[LEVELS.length - 1].id;

export function missingFinalCollections(progress: CampaignProgress) {
  return LEVELS.slice(0, -1).filter(level => !progress[level.id].collected);
}

export function restoreProgress(saved?: unknown): CampaignProgress {
  const entries = saved !== null && typeof saved === "object"
    ? saved as Record<number, Partial<LevelProgress> | undefined> : {};
  const progress: CampaignProgress = {};
  for (const { id } of LEVELS) {
    const entry = entries[id];
    const collected = entry?.collected === true;
    const cleared = collected || entry?.cleared === true;
    const best = entry?.bestScore ?? 0;
    progress[id] = {
      unlocked: id === LEVELS[0].id || entry?.unlocked === true,
      cleared, collected,
      bestScore: Number.isSafeInteger(best) && best > 0 ? best : 0,
    };
  }
  progress[FINAL_LEVEL_ID].unlocked = missingFinalCollections(progress).length === 0;
  return progress;
}

export function recordClear(progress: CampaignProgress, id: number, result: Pick<Settlement, "collectionComplete" | "total">) {
  const entry = progress[id];
  // x.java:3640–3663 keeps the best score, records collection and advances unlocks.
  entry.cleared = true;
  entry.collected ||= result.collectionComplete;
  entry.bestScore = Math.max(entry.bestScore, result.total);
  const next = LEVELS[LEVELS.findIndex(level => level.id === id) + 1];
  if (next && next.id !== FINAL_LEVEL_ID) progress[next.id].unlocked = true;
  // LEVELS.md §4 adapts the original collection check (x.java:3920–3930) to all 23 earlier stages.
  progress[FINAL_LEVEL_ID].unlocked = missingFinalCollections(progress).length === 0;
}
