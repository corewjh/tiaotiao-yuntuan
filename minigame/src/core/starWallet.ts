// DEV_SPEC M2.12 [本作] TODO(verify)
export const WALLET_DAILY_CAP = 600;
export const FIRST_CLEAR_MULTIPLIER = 2;
export const WALLET_AD_BONUS = 150;
export const WALLET_DAILY_AD_LIMIT = 2;

export interface StarWallet {
  readonly balance: number;
  readonly day: string;
  readonly bankedToday: number;
  readonly adBonusToday: number;
}

export interface WalletReceipt {
  readonly credited: number;
  readonly full: boolean;
}

export function localWalletDay(date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isWalletDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

function isStarCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function walletOnDay(wallet: StarWallet, day: string): StarWallet {
  return wallet.day === day ? wallet : { balance: wallet.balance, day, bankedToday: 0, adBonusToday: 0 };
}

export function restoreStarWallet(saved: unknown, day = localWalletDay()): StarWallet {
  if (saved && typeof saved === "object" && !Array.isArray(saved)) {
    const { balance, day: savedDay, bankedToday, adBonusToday } = saved as Partial<StarWallet>;
    if (isStarCount(balance) && isWalletDay(savedDay) && isStarCount(bankedToday) && isStarCount(adBonusToday)) {
      // M2.9 will enable the reserved rewarded-ad allowance.
      return walletOnDay({ balance, day: savedDay, bankedToday, adBonusToday: 0 }, day);
    }
  }
  return { balance: 0, day, bankedToday: 0, adBonusToday: 0 };
}

export function bankStars(saved: StarWallet, medals: number, day: string, firstClear = false) {
  const current = walletOnDay(saved, day);
  const cap = WALLET_DAILY_CAP + current.adBonusToday;
  const earned = firstClear ? medals * FIRST_CLEAR_MULTIPLIER : medals;
  const allowance = firstClear ? earned : Math.max(0, cap - current.bankedToday);
  const credited = Math.min(earned, allowance, Number.MAX_SAFE_INTEGER - current.balance);
  const wallet = credited === 0 ? current : { ...current, balance: current.balance + credited,
    bankedToday: current.bankedToday + (firstClear ? 0 : credited) };
  const receipt: WalletReceipt = { credited, full: !firstClear && wallet.bankedToday >= cap };
  return { wallet, receipt };
}
