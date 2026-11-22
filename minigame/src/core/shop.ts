import { CHARACTER, PERKS } from "./constants.ts";
import { CROWN_MILESTONES } from "./crownMilestones.ts";
import type { CharacterProgress } from "./characterProgress.ts";
import type { PerkId, UpgradePerkId } from "./perks.ts";
import type { StarWallet } from "./starWallet.ts";
import type { CharacterId } from "./types.ts";

// DEV_SPEC M2.11 §3 and M2.12 [本作] TODO(verify): prices in stars.
const PRICES = { palette: 1500, trail: 1000, cloud: 2200, frame: 800, starter: 300, reroll: 100, character: 2500 } as const;
export const CHARACTER_UNLOCK_PRICE = PRICES.character;
export type ShopItem = "starter" | "reroll";
export type ShopItems = Record<ShopItem, number>;
export type Tint = readonly [red: number, green: number, blue: number];
type TrailShape = "dots" | "stars" | "rain";
type CosmeticStyle =
  | { kind: "palette"; character?: CharacterId; tint: Tint }
  | { kind: "cloud"; tint: Tint }
  | { kind: "trail"; shape: TrailShape; colors: readonly string[] }
  | { kind: "frame"; border: string; accent: string };
type Cosmetic = CosmeticStyle & { id: string; name: string; crowns?: number };
export type CosmeticKind = Cosmetic["kind"];
export type ShopEquip = Partial<Record<CosmeticKind, string>>;
export type Appearance = { [K in CosmeticKind]?: Extract<Cosmetic, { kind: K }> };

const [crownFrame, crownTrail, crownCloud, crownPalette] = CROWN_MILESTONES;
export const COSMETICS: readonly Cosmetic[] = [
  { id: "palette-white", kind: "palette", character: CHARACTER.white, name: "小白团 · 晴空蓝", tint: [148, 222, 255] },
  { id: "palette-pink", kind: "palette", character: CHARACTER.pink, name: "粉粉团 · 葡萄紫", tint: [180, 159, 250] },
  { id: "palette-lazy", kind: "palette", character: CHARACTER.lazy, name: "懒懒团 · 薄荷绿", tint: [136, 233, 187] },
  { id: "palette-egg", kind: "palette", character: CHARACTER.egg, name: "蛋蛋团 · 桃子粉", tint: [255, 165, 183] },
  { id: "trail-rainbow", kind: "trail", name: "彩虹拖尾", shape: "dots", colors: ["#ff9eb0", "#ffde8c", "#9deacb", "#92c8ff", "#c9b5ff"] },
  { id: "trail-stars", kind: "trail", name: "星屑拖尾", shape: "stars", colors: ["#fff8ca", "#ffe493", "#e1d6ff"] },
  { id: "trail-rain", kind: "trail", name: "雨滴拖尾", shape: "rain", colors: ["#a3e8f9", "#a5c6ff", "#effaff"] },
  { id: "cloud-candy", kind: "cloud", name: "棉花糖踏板云", tint: [255, 173, 218] },
  { id: "cloud-sunset", kind: "cloud", name: "晚霞踏板云", tint: [255, 187, 124] },
  { id: "frame-sky", kind: "frame", name: "晴空头像框", border: "#9bdaff", accent: "#ecfbff" },
  { id: "frame-peach", kind: "frame", name: "蜜桃头像框", border: "#ffacb6", accent: "#fff3cb" },
  { id: crownFrame.id, kind: "frame", name: crownFrame.label, crowns: crownFrame.crowns, border: "#ffcd65", accent: "#fff9d4" },
  { id: crownTrail.id, kind: "trail", name: crownTrail.label, crowns: crownTrail.crowns, shape: "stars", colors: ["#ffd06b", "#fff9c4", "#f7a769"] },
  { id: crownCloud.id, kind: "cloud", name: crownCloud.label, crowns: crownCloud.crowns, tint: [191, 169, 250] },
  { id: crownPalette.id, kind: "palette", name: crownPalette.label, crowns: crownPalette.crowns, tint: [255, 213, 117] },
];

export const SHOP_ITEMS = {
  starter: { name: "开局卡", price: PRICES.starter, detail: "开局选一张卡，获得 1 次或 1 层" },
  reroll: { name: "重选券", price: PRICES.reroll, detail: "三选一时换一批卡" },
} as const;

export const STARTING_PERKS = (Object.keys(PERKS.cards) as PerkId[]).filter((id): id is UpgradePerkId =>
  PERKS.cards[id].category !== "fallback");

export const findCosmetic = (id: string | undefined) => COSMETICS.find(entry => entry.id === id);
export const cosmeticPrice = (entry: Cosmetic) => entry.crowns === undefined ? PRICES[entry.kind] : null;

export function restoreShopEquip(saved: unknown, owned: readonly string[]): ShopEquip {
  if (!saved || typeof saved !== "object") return {};
  const values = saved as ShopEquip;
  return Object.fromEntries(COSMETICS.filter(entry => values[entry.kind] === entry.id && owned.includes(entry.id))
    .map(entry => [entry.kind, entry.id]));
}

function itemCount(count: unknown) {
  return typeof count === "number" && Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

export function restoreShopItems(saved: unknown): ShopItems {
  const values = saved && typeof saved === "object" ? saved as Partial<ShopItems> : {};
  return { starter: itemCount(values.starter), reroll: itemCount(values.reroll) };
}

export function equippedAppearance(equip: ShopEquip): Appearance {
  const appearance: Appearance = {};
  for (const entry of COSMETICS) {
    if (equip[entry.kind] !== entry.id) continue;
    switch (entry.kind) {
      case "palette": appearance.palette = entry; break;
      case "trail": appearance.trail = entry; break;
      case "cloud": appearance.cloud = entry; break;
      case "frame": appearance.frame = entry; break;
    }
  }
  return appearance;
}

export function toggleCosmetic(equip: ShopEquip, owned: readonly string[], id: string): ShopEquip | null {
  const entry = findCosmetic(id);
  if (!entry || !owned.includes(id)) return null;
  const next = { ...equip };
  if (next[entry.kind] === id) delete next[entry.kind];
  else next[entry.kind] = id;
  return next;
}

export function buyCosmetic(wallet: StarWallet, owned: readonly string[], id: string) {
  const item = findCosmetic(id);
  const price = item ? cosmeticPrice(item) : null;
  if (price === null || owned.includes(id) || wallet.balance < price) return null;
  return { wallet: { ...wallet, balance: wallet.balance - price }, owned: [...owned, id] };
}

export function buyShopItem(wallet: StarWallet, items: ShopItems, id: ShopItem) {
  const { price } = SHOP_ITEMS[id];
  if (wallet.balance < price || items[id] >= Number.MAX_SAFE_INTEGER) return null;
  return { wallet: { ...wallet, balance: wallet.balance - price }, items: { ...items, [id]: items[id] + 1 } };
}

export function spendShopItem(items: ShopItems, id: ShopItem): ShopItems | null {
  return items[id] > 0 ? { ...items, [id]: items[id] - 1 } : null;
}

export function buyCharacter(wallet: StarWallet, progress: CharacterProgress, id: CharacterId) {
  if (progress.unlockedCharacters[id] !== false || wallet.balance < CHARACTER_UNLOCK_PRICE) return null;
  const unlockedCharacters = [...progress.unlockedCharacters];
  unlockedCharacters[id] = true;
  return { wallet: { ...wallet, balance: wallet.balance - CHARACTER_UNLOCK_PRICE }, unlockedCharacters };
}
