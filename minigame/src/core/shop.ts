import { CHARACTER, PERKS } from "./constants.ts";
import { CROWN_MILESTONES } from "./crownMilestones.ts";
import type { CharacterProgress } from "./characterProgress.ts";
import type { PerkId, UpgradePerkId } from "./perks.ts";
import type { StarWallet } from "./starWallet.ts";
import type { CharacterId } from "./types.ts";

// DEV_SPEC M2.11 §3, M2.12, M3.10 Block 82, M3.11 Block 83, M3.14 [本作] TODO(verify): prices in stars.
const PRICES = { skin: 1500, trail: 1200, frame: 800, starter: 300, reroll: 100, character: 2500 } as const;
const SKIN_TIER2_PRICE = 1800; // TODO(verify): M3.14 second skin per character.
export const REMOVED_CLOUD_REFUND = 2200; // TODO(verify)
const REMOVED_PAID_CLOUDS: readonly string[] = ["cloud-candy", "cloud-sunset"];
const REMOVED_MILESTONE_CLOUD = "crown-cloud";
export const CHARACTER_UNLOCK_PRICE = PRICES.character;
export type ShopItem = "starter" | "reroll";
export type ShopItems = Record<ShopItem, number>;
export type Tint = readonly [red: number, green: number, blue: number];
type TrailShape = "dots" | "stars" | "rain";
type CosmeticStyle =
  | { kind: "skin"; character?: CharacterId; tint: Tint; price?: number }
  | { kind: "trail"; shape: TrailShape; colors: readonly string[] }
  | { kind: "frame"; border: string; accent: string };
export type Cosmetic = CosmeticStyle & { id: string; name: string; crowns?: number };
export type SkinCosmetic = Extract<Cosmetic, { kind: "skin" }>;
export type CosmeticKind = Cosmetic["kind"];
export interface ShopEquip { skins?: Partial<Record<CharacterId, string>>; trail?: string; frame?: string }
export interface Appearance {
  skins?: Partial<Record<CharacterId, SkinCosmetic>>;
  trail?: Extract<Cosmetic, { kind: "trail" }>;
  frame?: Extract<Cosmetic, { kind: "frame" }>;
}

const CHAR_IDS: readonly CharacterId[] = [0, 1, 2, 3, 4];
const [crownFrame, crownTrail, crownComet, crownSkin] = CROWN_MILESTONES;
const s = (id: string, character: CharacterId, name: string, tint: Tint, price?: number): SkinCosmetic =>
  price !== undefined ? { id, kind: "skin", character, name, tint, price } : { id, kind: "skin", character, name, tint };
const tr = (id: string, name: string, shape: TrailShape, colors: readonly string[]): Cosmetic =>
  ({ id, kind: "trail", name, shape, colors });
export const COSMETICS: readonly Cosmetic[] = [
  s("palette-white", CHARACTER.white, "小白团 · 晴空飞行员", [148, 222, 255]),
  s("skin-white-mage", CHARACTER.white, "小白团 · 星尘魔法师", [158, 168, 255], SKIN_TIER2_PRICE),
  s("palette-pink", CHARACTER.pink, "粉粉团 · 葡萄舞者", [180, 159, 250]),
  s("skin-pink-ninja", CHARACTER.pink, "粉粉团 · 樱花忍者", [255, 162, 198], SKIN_TIER2_PRICE),
  s("palette-lazy", CHARACTER.lazy, "懒懒团 · 薄荷睡衣", [136, 233, 187]),
  s("skin-lazy-milk", CHARACTER.lazy, "懒懒团 · 奶茶暖冬", [232, 192, 148], SKIN_TIER2_PRICE),
  s("palette-egg", CHARACTER.egg, "蛋蛋团 · 蜜桃派对", [255, 165, 183]),
  s("skin-egg-mecha", CHARACTER.egg, "蛋蛋团 · 机甲小鸡", [255, 222, 118], SKIN_TIER2_PRICE),
  s("skin-amen-rainbow", CHARACTER.amen, "阿闷 · 晴后彩虹", [180, 210, 245]),
  s("skin-amen-storm", CHARACTER.amen, "阿闷 · 雷雨小霸王", [150, 160, 215], SKIN_TIER2_PRICE),
  tr("trail-rainbow", "彩虹拖尾", "dots", ["#ff9eb0", "#ffde8c", "#9deacb", "#92c8ff", "#c9b5ff"]),
  tr("trail-stars", "星屑拖尾", "stars", ["#fff8ca", "#ffe493", "#e1d6ff"]),
  tr("trail-rain", "雨滴拖尾", "rain", ["#a3e8f9", "#a5c6ff", "#effaff"]),
  tr("trail-sakura", "樱花拖尾", "dots", ["#ffb4ce", "#ffdbe9", "#ff8eb4"]),
  tr("trail-lightning", "闪电拖尾", "stars", ["#ffe64d", "#6ce6ff", "#fff9c2"]),
  tr("trail-notes", "音符拖尾", "stars", ["#ff9ab8", "#ffe066", "#7cd4ff"]),
  tr("trail-aurora", "极光拖尾", "dots", ["#52f2bd", "#5cd6ff", "#a982ff"]),
  tr("trail-snow", "雪花拖尾", "rain", ["#eaf9ff", "#b8ecff", "#ffffff"]),
  tr("trail-heart", "爱心拖尾", "dots", ["#ff7ea8", "#ffb3c6", "#ffd6e4"]),
  { id: "frame-sky", kind: "frame", name: "晴空头像框", border: "#9bdaff", accent: "#ecfbff" },
  { id: "frame-peach", kind: "frame", name: "蜜桃头像框", border: "#ffacb6", accent: "#fff3cb" },
  { id: crownFrame.id, kind: "frame", name: crownFrame.label, crowns: crownFrame.crowns, border: "#ffcd65", accent: "#fff9d4" },
  { id: crownTrail.id, kind: "trail", name: crownTrail.label, crowns: crownTrail.crowns, shape: "stars", colors: ["#ffd06b", "#fff9c4", "#f7a769"] },
  { id: crownComet.id, kind: "trail", name: crownComet.label, crowns: crownComet.crowns, shape: "stars", colors: ["#ffd06b", "#c9b5ff", "#fff9c4"] },
  { id: crownSkin.id, kind: "skin", name: crownSkin.label, crowns: crownSkin.crowns, tint: [255, 213, 117] },
];

export const SHOP_ITEMS = {
  starter: { name: "开局卡", price: PRICES.starter, detail: "开局选一张卡，获得 1 次或 1 层" },
  reroll: { name: "重选券", price: PRICES.reroll, detail: "三选一时换一批卡" },
} as const;

export const STARTING_PERKS = (Object.keys(PERKS.cards) as PerkId[]).filter((id): id is UpgradePerkId =>
  PERKS.cards[id].category !== "fallback");

export const findCosmetic = (id: string | undefined) => COSMETICS.find(e => e.id === id);
export const cosmeticPrice = (entry: Cosmetic) =>
  entry.crowns === undefined ? (entry.kind === "skin" && entry.price !== undefined ? entry.price : PRICES[entry.kind]) : null;
const asSkin = (id: unknown): SkinCosmetic | undefined => {
  const e = typeof id === "string" ? findCosmetic(id) : undefined;
  return e && e.kind === "skin" ? e : undefined;
};
const fits = (e: SkinCosmetic, id: CharacterId) => e.character === undefined || e.character === id;

export function restoreShopEquip(saved: unknown, owned: readonly string[]): ShopEquip {
  if (!saved || typeof saved !== "object") return {};
  const v = saved as Record<string, unknown>, eq: ShopEquip = {}, sk: Partial<Record<CharacterId, string>> = {};
  for (const k of ["trail", "frame"] as const) {
    const id = v[k];
    const entry = typeof id === "string" ? findCosmetic(id) : undefined;
    if (entry && owned.includes(entry.id) && entry.kind === k) eq[k] = entry.id;
  }
  const rs = v.skins && typeof v.skins === "object" ? v.skins as Record<string, unknown> : null;
  if (rs) for (const c of CHAR_IDS) {
    const e = asSkin(rs[c]);
    if (e && owned.includes(e.id) && fits(e, c)) sk[c] = e.id;
  }
  const leg = typeof v.palette === "string" && owned.includes(v.palette) ? asSkin(v.palette) : undefined;
  if (leg) for (const c of leg.character !== undefined ? [leg.character] : CHAR_IDS) if (!sk[c]) sk[c] = leg.id;
  if (Object.keys(sk).length) eq.skins = sk;
  return eq;
}

function itemCount(count: unknown) {
  return typeof count === "number" && Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

export function restoreShopItems(saved: unknown): ShopItems {
  const values = saved && typeof saved === "object" ? saved as Partial<ShopItems> : {};
  return { starter: itemCount(values.starter), reroll: itemCount(values.reroll) };
}

export function equippedSkinFor(equip: Readonly<ShopEquip>, c: CharacterId): SkinCosmetic | undefined {
  const e = equip.skins ? asSkin(equip.skins[c]) : undefined;
  return e && fits(e, c) ? e : undefined;
}

export function equippedAppearance(equip: ShopEquip): Appearance {
  const a: Appearance = {}, s: Partial<Record<CharacterId, SkinCosmetic>> = {};
  for (const e of COSMETICS) {
    if (e.kind === "trail" && equip.trail === e.id) a.trail = e;
    else if (e.kind === "frame" && equip.frame === e.id) a.frame = e;
  }
  for (const c of CHAR_IDS) { const e = equippedSkinFor(equip, c); if (e) s[c] = e; }
  if (Object.keys(s).length) a.skins = s;
  return a;
}

export function migrateRemovedClouds(owned: readonly string[], wallet: StarWallet) {
  const paid = new Set<string>();
  const nextOwned = owned.filter(id => REMOVED_PAID_CLOUDS.includes(id) ? (paid.add(id), false) : id !== REMOVED_MILESTONE_CLOUD);
  const refund = paid.size * REMOVED_CLOUD_REFUND;
  return { changed: nextOwned.length !== owned.length, refund, owned: nextOwned,
    wallet: refund > 0 ? { ...wallet, balance: wallet.balance + refund } : wallet };
}

export function toggleCosmetic(equip: ShopEquip, owned: readonly string[], id: string, active: CharacterId = 0): ShopEquip | null {
  const e = findCosmetic(id);
  if (!e || !owned.includes(id)) return null;
  const n: ShopEquip = { ...equip };
  if (e.kind === "skin") {
    const c = e.character !== undefined ? e.character : active, sk = { ...equip.skins };
    if (sk[c] === id) delete sk[c]; else sk[c] = id;
    if (Object.keys(sk).length) n.skins = sk; else delete n.skins;
    return n;
  }
  if (n[e.kind] === id) delete n[e.kind]; else n[e.kind] = id;
  return n;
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
  if (id === CHARACTER.amen || progress.unlockedCharacters[id] !== false || wallet.balance < CHARACTER_UNLOCK_PRICE) return null;
  const unlockedCharacters = [...progress.unlockedCharacters];
  unlockedCharacters[id] = true;
  return { wallet: { ...wallet, balance: wallet.balance - CHARACTER_UNLOCK_PRICE }, unlockedCharacters };
}
