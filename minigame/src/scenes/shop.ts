import { COSMETICS, cosmeticPrice, SHOP_ITEMS } from "../core/shop.ts";
import type { ShopEquip, ShopItem, ShopItems } from "../core/shop.ts";
import type { CharacterId } from "../core/types.ts";
import { drawJumpTrail, drawPortraitFrame } from "../render/appearance.ts";
import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";
import { getSkinPack } from "../render/skinPack.ts";

type Tab = "cosmetics" | "items";
interface Box { x: number; y: number; w: number; h: number }
export interface ShopView { tab: Tab; page: number; notice?: string }
interface Inventory { balance: number; owned: readonly string[]; equip: ShopEquip; items: ShopItems; character?: CharacterId; dev?: boolean }
type ShopAction = { type: "close" } | { type: "tab"; tab: Tab } | { type: "page"; page: number }
  | { type: "cosmetic"; id: string } | { type: "item"; id: ShopItem } | { type: "devCoins" };
export const DEV_SHOP_COINS_BONUS = 10000; // TODO(verify): dev/trial-only star coin grant in shop.

const PAGE_SIZE = 6;
const PAGES = Math.ceil(COSMETICS.length / PAGE_SIZE);
const BACK = { x: 78, y: 125, w: 125, h: 56 };
const TABS = [
  { id: "cosmetics", label: "外观", x: 96, y: 197, w: 278, h: 56 },
  { id: "items", label: "无尽道具", x: 394, y: 197, w: 278, h: 56 },
] as const;
const ITEM_IDS = ["starter", "reroll"] as const;
const PREVIOUS = { x: 228, y: 838, w: 84, h: 55 };
const NEXT = { ...PREVIOUS, x: 456 };
const DEV_COINS = { x: 554, y: 838, w: 136, h: 55 };
const MUTED = "#495678";

function inside(box: Box, x: number, y: number) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

function productBox(index: number): Box {
  return { x: 84 + index % 2 * 310, y: 273 + Math.floor(index / 2) * 184, w: 290, h: 170 };
}

function productAction(box: Box): Box {
  return { x: box.x + 32, y: box.y + 115, w: box.w - 64, h: 46 };
}

function cosmeticPage(view: ShopView) {
  return COSMETICS.slice(view.page * PAGE_SIZE, (view.page + 1) * PAGE_SIZE);
}

export function shopActionAt(view: ShopView, x: number, y: number, dev = false): ShopAction | undefined {
  if (inside(BACK, x, y)) return { type: "close" };
  if (dev && inside(DEV_COINS, x, y)) return { type: "devCoins" };
  const tab = TABS.find(entry => inside(entry, x, y));
  if (tab) return { type: "tab", tab: tab.id };
  if (view.tab === "items") {
    const id = ITEM_IDS.find((_, index) => inside(productAction(productBox(index)), x, y));
    return id ? { type: "item", id } : undefined;
  }
  if (view.page > 0 && inside(PREVIOUS, x, y)) return { type: "page", page: view.page - 1 };
  if (view.page < PAGES - 1 && inside(NEXT, x, y)) return { type: "page", page: view.page + 1 };
  const item = cosmeticPage(view).find((_, index) => inside(productAction(productBox(index)), x, y));
  return item ? { type: "cosmetic", id: item.id } : undefined;
}

function button(ctx: CanvasRenderingContext2D, art: Artwork, box: Box, label: string, active = false, size = 24) {
  art.panel(ctx, box.x, box.y, box.w, box.h, active ? "ui_btn_primary" : "ui_btn_secondary");
  text(ctx, label, box.x + box.w / 2, box.y + box.h / 2, size);
}

function preview(ctx: CanvasRenderingContext2D, art: Artwork, item: typeof COSMETICS[number], x: number, y: number) {
  switch (item.kind) {
    case "skin": art.sprite(ctx, `ui_char_${item.character || 0}`, x, y, 54, undefined, item.tint); break;
    case "trail": drawJumpTrail(ctx, item, x - 26, y - 21, -24, -14, 5); break;
    case "frame": drawPortraitFrame(ctx, art, item, 0, x, y, 56); break;
  }
}

export function drawShop(ctx: CanvasRenderingContext2D, art: Artwork, view: ShopView, inventory: Inventory) {
  art.panel(ctx, 54, 99, 660, 833);
  button(ctx, art, BACK, "返回");
  text(ctx, "商店", 384, 153, 43);
  art.sprite(ctx, "ui_icon_medal", 523, 151, 42);
  ctx.save();
  ctx.fillStyle = "#171c44";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(String(inventory.balance), 552, 153, 135);
  ctx.restore();
  for (const tab of TABS) button(ctx, art, tab, tab.label, view.tab === tab.id, 29);
  if (view.tab === "cosmetics") {
    const activeChar = inventory.character || 0, sp = getSkinPack();
    cosmeticPage(view).forEach((item, index) => {
      const box = productBox(index), x = box.x + box.w / 2;
      const owned = inventory.owned.includes(item.id);
      const slot = item.kind === "skin" ? (item.character === undefined ? activeChar : item.character) : 0;
      const equipped = item.kind === "skin"
        ? !!inventory.equip.skins && inventory.equip.skins[slot] === item.id
        : inventory.equip[item.kind] === item.id;
      art.panel(ctx, box.x, box.y, box.w, box.h);
      if (item.kind === "skin" && sp) {
        preview(ctx, art, item, x, box.y + 34);
        sp.drawShopSkin(ctx, item, box);
      } else {
        preview(ctx, art, item, x, box.y + 45);
        text(ctx, item.name, x, box.y + 95, 25);
      }
      const price = cosmeticPrice(item), action = productAction(box);
      if (owned) button(ctx, art, action, equipped ? "装备中 · 卸下" : "已拥有 · 装备", equipped);
      else if (price === null) text(ctx, `累计 ${item.crowns} 顶王冠解锁`, x, action.y + action.h / 2, 22, MUTED);
      else button(ctx, art, action, `${price} 星星 · 购买`, inventory.balance >= price);
    });
    if (view.page > 0) button(ctx, art, PREVIOUS, "‹", false, 34);
    if (view.page < PAGES - 1) button(ctx, art, NEXT, "›", false, 34);
    text(ctx, `${view.page + 1} / ${PAGES}`, 384, 864, 26, MUTED);
  } else {
    ITEM_IDS.forEach((id, index) => {
      const item = SHOP_ITEMS[id], box = productBox(index), x = box.x + box.w / 2;
      art.panel(ctx, box.x, box.y, box.w, box.h);
      art.sprite(ctx, id === "starter" ? "perk_shield" : "perk_fbStars", x - 66, box.y + 43, 65);
      text(ctx, item.name, x + 24, box.y + 33, 28);
      text(ctx, `持有 ${inventory.items[id]}`, x + 24, box.y + 66, 21, MUTED);
      text(ctx, item.detail, x, box.y + 91, 19, MUTED);
      button(ctx, art, productAction(box), `${item.price} 星星 · 购买`, inventory.balance >= item.price);
    });
    text(ctx, "两种道具各限每局使用一次", 384, 483, 26, MUTED);
  }
  if (inventory.dev) button(ctx, art, DEV_COINS, "+10000 币", false, 20);
  if (view.notice) text(ctx, view.notice, 384, 904, 23, "#993d45");
}
