import { recordStageClear, restoreStage } from "./progress.ts";
import type { CampaignProgress } from "./progress.ts";
import type { StarWallet } from "./starWallet.ts";
import type { Settlement } from "./types.ts";

export const SIDE1_IDS = [101, 102, 103, 104] as const;
export const SIDE2_IDS = [201, 202, 203, 204] as const;
export const SIDE3_IDS = [301, 302, 303, 304] as const;
export type SideChapter = 1 | 2 | 3;
// [本作] GAME_RULES §15 / DEV_SPEC M3.1. TODO(verify): wallet unlock price.
export const SIDE1_UNLOCK_PRICE = 3500;
export const SIDE1_MAINLINE_GATE = 6;
// [本作] GAME_RULES §16 / DEV_SPEC M3.2. TODO(verify): mainline gate and shared wallet price.
export const SIDE2_MAINLINE_GATE = 12;
// [本作] GAME_RULES §17 / DEV_SPEC M3.3. TODO(verify): mainline gate and shared wallet price.
export const SIDE3_MAINLINE_GATE = 18;
const STAGE_IDS = { 1: SIDE1_IDS, 2: SIDE2_IDS, 3: SIDE3_IDS } as const;
const MAINLINE_GATES = { 1: SIDE1_MAINLINE_GATE, 2: SIDE2_MAINLINE_GATE, 3: SIDE3_MAINLINE_GATE } as const;
export const sideStageIds = (chapter: SideChapter) => STAGE_IDS[chapter];
export function sideChapterForLevel(id: number): SideChapter | null {
  if (SIDE3_IDS.some(level => level === id)) return 3;
  if (SIDE2_IDS.some(level => level === id)) return 2;
  return SIDE1_IDS.some(level => level === id) ? 1 : null;
}
export const isSideLevel = (id: number) => sideChapterForLevel(id) !== null;

export function canEnterSide(chapter: SideChapter, progress: CampaignProgress, savedUnlock: boolean) {
  // M2.9 can grant access through the same saved unlock.
  return savedUnlock || progress[MAINLINE_GATES[chapter]].cleared;
}

export function canEnterSide1(progress: CampaignProgress, savedUnlock: boolean) {
  return canEnterSide(1, progress, savedUnlock);
}

export function canEnterSide2(progress: CampaignProgress, savedUnlock: boolean) {
  return canEnterSide(2, progress, savedUnlock);
}

export function canEnterSide3(progress: CampaignProgress, savedUnlock: boolean) {
  return canEnterSide(3, progress, savedUnlock);
}

export function buySide1(wallet: StarWallet, unlocked: boolean) {
  return unlocked || wallet.balance < SIDE1_UNLOCK_PRICE ? null
    : { wallet: { ...wallet, balance: wallet.balance - SIDE1_UNLOCK_PRICE }, sideUnlocked: true as const };
}

export function buySide2(wallet: StarWallet, unlocked: boolean) {
  const purchase = buySide1(wallet, unlocked);
  return purchase && { wallet: purchase.wallet, side2Unlocked: true as const };
}

export function buySide3(wallet: StarWallet, unlocked: boolean) {
  const purchase = buySide1(wallet, unlocked);
  return purchase && { wallet: purchase.wallet, side3Unlocked: true as const };
}

export function buySide(chapter: SideChapter, wallet: StarWallet, unlocked: boolean) {
  return chapter === 3 ? buySide3(wallet, unlocked)
    : chapter === 2 ? buySide2(wallet, unlocked) : buySide1(wallet, unlocked);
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
