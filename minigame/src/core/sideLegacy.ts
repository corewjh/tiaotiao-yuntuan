// M3.3b: per-chapter names kept only so the pre-M3.3b tests keep importing them from core/sideProgress.ts.
// The game itself uses the generic functions in core/sideChapters.ts; nothing in the main entry imports this file.
import { buySide, canEnterSide, SIDE_UNLOCK_PRICE, sideChapter } from "./sideChapters.ts";
import type { CampaignProgress } from "./progress.ts";
import type { StarWallet } from "./starWallet.ts";

export const SIDE1_IDS = sideChapter(1).ids;
export const SIDE2_IDS = sideChapter(2).ids;
export const SIDE3_IDS = sideChapter(3).ids;
export const SIDE1_UNLOCK_PRICE = SIDE_UNLOCK_PRICE;
export const SIDE1_MAINLINE_GATE = sideChapter(1).mainlineGate;
export const SIDE2_MAINLINE_GATE = sideChapter(2).mainlineGate;
export const SIDE3_MAINLINE_GATE = sideChapter(3).mainlineGate;
export const canEnterSide1 = (progress: CampaignProgress, savedUnlock: boolean) => canEnterSide(1, progress, savedUnlock);
export const canEnterSide2 = (progress: CampaignProgress, savedUnlock: boolean) => canEnterSide(2, progress, savedUnlock);
export const canEnterSide3 = (progress: CampaignProgress, savedUnlock: boolean) => canEnterSide(3, progress, savedUnlock);
export const buySide1 = (wallet: StarWallet, unlocked: boolean) => buySide(1, wallet, unlocked);
export const buySide2 = (wallet: StarWallet, unlocked: boolean) => buySide(2, wallet, unlocked);
export const buySide3 = (wallet: StarWallet, unlocked: boolean) => buySide(3, wallet, unlocked);
