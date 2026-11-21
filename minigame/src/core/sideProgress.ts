import { recordStageClear, restoreStage } from "./progress.ts";
import type { CampaignProgress } from "./progress.ts";
import type { StarWallet } from "./starWallet.ts";
import type { Settlement } from "./types.ts";

export const SIDE1_IDS = [101, 102, 103, 104] as const;
export const SIDE2_IDS = [201, 202, 203, 204] as const;
export type SideChapter = 1 | 2;
// [本作] GAME_RULES §15 / DEV_SPEC M3.1. TODO(verify): wallet unlock price.
export const SIDE1_UNLOCK_PRICE = 3500;
export const SIDE1_MAINLINE_GATE = 6;
// [本作] GAME_RULES §16 / DEV_SPEC M3.2. TODO(verify): mainline gate and shared wallet price.
export const SIDE2_MAINLINE_GATE = 12;
export const sideStageIds = (chapter: SideChapter) => chapter === 2 ? SIDE2_IDS : SIDE1_IDS;
export function sideChapterForLevel(id: number): SideChapter | null {
  if (SIDE2_IDS.some(level => level === id)) return 2;
  return SIDE1_IDS.some(level => level === id) ? 1 : null;
}
export const isSideLevel = (id: number) => sideChapterForLevel(id) !== null;

export function canEnterSide1(progress: CampaignProgress, savedUnlock: boolean) {
  // M2.9 can grant access through the same saved unlock.
  return savedUnlock || progress[SIDE1_MAINLINE_GATE].cleared;
}

export function canEnterSide2(progress: CampaignProgress, savedUnlock: boolean) {
  return savedUnlock || progress[SIDE2_MAINLINE_GATE].cleared;
}

export function buySide1(wallet: StarWallet, unlocked: boolean) {
  return unlocked || wallet.balance < SIDE1_UNLOCK_PRICE ? null
    : { wallet: { ...wallet, balance: wallet.balance - SIDE1_UNLOCK_PRICE }, sideUnlocked: true as const };
}

export function buySide2(wallet: StarWallet, unlocked: boolean) {
  const purchase = buySide1(wallet, unlocked);
  return purchase && { wallet: purchase.wallet, side2Unlocked: true as const };
}

export function restoreSideProgress(saved?: unknown, chapter: SideChapter = 1): CampaignProgress {
  const entries = saved && typeof saved === "object" ? saved as Record<number, Parameters<typeof restoreStage>[0]> : {};
  const progress: CampaignProgress = {};
  const ids = sideStageIds(chapter);
  for (const [index, id] of ids.entries()) {
    const previous = index > 0 ? progress[ids[index - 1]] : null;
    const entry = restoreStage(entries[id], previous === null);
    entry.unlocked = previous === null || previous.unlocked && previous.cleared;
    progress[id] = entry;
  }
  return progress;
}

export function recordSideClear(progress: CampaignProgress, id: number, result: Pick<Settlement, "crowns" | "total">) {
  recordStageClear(progress[id], result);
  const next = nextSideLevel(progress, id);
  if (next) progress[next].unlocked = true;
}

export function nextSideLevel(progress: CampaignProgress, id: number) {
  return progress[id + 1] ? id + 1 : null;
}
