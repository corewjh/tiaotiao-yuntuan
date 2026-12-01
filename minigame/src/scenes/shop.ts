import { COSMETICS, cosmeticPrice, SHOP_ITEMS } from "../core/shop.ts";
import type { ShopEquip, ShopItem, ShopItems } from "../core/shop.ts";
import type { CharacterId } from "../core/types.ts";
import type { AchievementViewport } from "../achievements/types.ts";
import { drawJumpTrail, drawPortraitFrame } from "../render/appearance.ts";
import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";
import { getSkinPack } from "../render/skinPack.ts";

type Tab = "cosmetics" | "items";
interface Box { x: number; y: number; w: number; h: number }
export interface ShopView { tab: Tab; page: number; notice?: string }
interface Inventory { balance: number; owned: readonly string[]; equip: ShopEquip; items: ShopItems; character?: CharacterId; dev?: boolean; amenOpen?: boolean; unlockedCharacters?: readonly boolean[] }
type ShopAction = { type: "close" } | { type: "tab"; tab: Tab } | { type: "page"; page: number }
  | { type: "cosmetic"; id: string } | { type: "item"; id: ShopItem } | { type: "devCoins" };
export const DEV_SHOP_COINS_BONUS = 10000; // TODO(verify): dev/trial-only star coin grant in shop.

const PAGE_SIZE = 6;
const ITEM_IDS = ["starter", "reroll"] as const;
const MUTED = "#55608a";
const CHAR_NAMES = ["小白团", "粉粉团", "懒懒团", "蛋蛋团", "阿闷"] as const;

export function lockedSkinChar(item: typeof COSMETICS[number], unlocked?: readonly boolean[]): CharacterId | null {
  return item.kind === "skin" && item.character !== undefined && unlocked && !unlocked[item.character] ? item.character : null;
}

export function visibleCosmetics(amenOpen = false) {
  return amenOpen ? COSMETICS : COSMETICS.filter(e => e.kind !== "skin" || e.character !== 4);
}

function shopLayout(vp?: AchievementViewport) {
  const tall = !!(vp && vp.height > 1200);
  const top = tall ? Math.max(vp!.y + 18, (vp!.topSafe !== undefined ? vp!.topSafe : vp!.y) + 12) : 96;
  const rawH = tall ? Math.max(848, vp!.y + vp!.height - 20 - top) : 848;
  const h = Math.min(rawH, 1400);
  const y = tall ? top + (rawH - h) * 0.25 : 96;
  const tabY = y + 100;
  const fy = tall ? y + h - 84 : 838;
  const ct = tabY + 76;
  const cg = tall ? 18 : 12;
  const ch = tall ? Math.min(360, Math.floor((fy - 24 - ct - cg * 2) / 3)) : 172;
  return {
    f: { x: 18, y, w: 732, h }, b: { x: 42, y: y + 26, w: 136, h: 56 },
    t: [{ id: "cosmetics" as const, label: "外观", x: 42, y: tabY, w: 332, h: 56 },
      { id: "items" as const, label: "无尽道具", x: 394, y: tabY, w: 332, h: 56 }],
    ct, cg, ch, fy, p: { x: 224, y: fy, w: 84, h: 56 }, n: { x: 460, y: fy, w: 84, h: 56 }, d: { x: 566, y: fy, w: 160, h: 56 },
  };
}

function inside(box: Box, x: number, y: number) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

function productBox(l: ReturnType<typeof shopLayout>, i: number): Box {
  return { x: 42 + i % 2 * 352, y: l.ct + Math.floor(i / 2) * (l.ch + l.cg), w: 332, h: l.ch };
}

function productAction(b: Box): Box {
  const h = b.h > 200 ? 54 : 48;
  return { x: b.x + 24, y: b.y + b.h - h - 12, w: b.w - 48, h };
}

export function shopActionAt(view: ShopView, x: number, y: number, dev = false, vp?: AchievementViewport, amenOpen = false): ShopAction | undefined {
  const l = shopLayout(vp);
  if (inside(l.b, x, y)) return { type: "close" };
  if (dev && inside(l.d, x, y)) return { type: "devCoins" };
  const tab = l.t.find(entry => inside(entry, x, y));
  if (tab) return { type: "tab", tab: tab.id };
  if (view.tab === "items") {
    const id = ITEM_IDS.find((_, index) => inside(productAction(productBox(l, index)), x, y));
    return id ? { type: "item", id } : undefined;
  }
  const list = visibleCosmetics(amenOpen), pages = Math.ceil(list.length / PAGE_SIZE);
  if (view.page > 0 && inside(l.p, x, y)) return { type: "page", page: view.page - 1 };
  if (view.page < pages - 1 && inside(l.n, x, y)) return { type: "page", page: view.page + 1 };
  const item = list.slice(view.page * PAGE_SIZE, (view.page + 1) * PAGE_SIZE).find((_, index) => inside(productAction(productBox(l, index)), x, y));
  return item ? { type: "cosmetic", id: item.id } : undefined;
}

function button(ctx: CanvasRenderingContext2D, art: Artwork, box: Box, label: string, active = false, size = 24) {
  art.panel(ctx, box.x, box.y, box.w, box.h, active ? "ui_btn_primary" : "ui_btn_secondary");
  text(ctx, label, box.x + box.w / 2, box.y + box.h / 2, size);
}

function roundBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke: string, lw = 2.5) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function preview(ctx: CanvasRenderingContext2D, art: Artwork, item: typeof COSMETICS[number], x: number, y: number, sz: number, ch: CharacterId, sp = getSkinPack()) {
  if (item.kind === "skin") art.sprite(ctx, `ui_char_${item.character || 0}`, x, y, sz, undefined, item.tint);
  else if (item.kind === "trail") {
    if (sp && sp.drawShopTrail) sp.drawShopTrail(ctx, item, x, y, sz > 64 ? 220 : 140, sz > 64 ? 108 : 66);
    else drawJumpTrail(ctx, item, x - sz * 0.45, y - sz * 0.35, -24, -14, sz > 64 ? 7 : 5);
  } else drawPortraitFrame(ctx, art, item, ch, x, y, sz + 2);
}

export function drawShop(ctx: CanvasRenderingContext2D, art: Artwork, view: ShopView, inventory: Inventory, vp?: AchievementViewport) {
  const l = shopLayout(vp);
  art.panel(ctx, l.f.x, l.f.y, l.f.w, l.f.h);
  button(ctx, art, l.b, "返回");
  text(ctx, "商店", 384, l.b.y + 28, 42);
  art.sprite(ctx, "ui_icon_medal", 538, l.b.y + 26, 40);
  ctx.save();
  ctx.fillStyle = "#1b2250";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(String(inventory.balance), 566, l.b.y + 28, 150);
  ctx.restore();
  for (const tab of l.t) button(ctx, art, tab, tab.label, view.tab === tab.id, 28);
  if (view.tab === "cosmetics") {
    const activeChar = inventory.character || 0, sp = getSkinPack();
    const list = visibleCosmetics(!!inventory.amenOpen), pages = Math.ceil(list.length / PAGE_SIZE);
    list.slice(view.page * PAGE_SIZE, (view.page + 1) * PAGE_SIZE).forEach((item, index) => {
      const box = productBox(l, index), x = box.x + box.w / 2;
      const owned = inventory.owned.includes(item.id);
      const slot = item.kind === "skin" ? (item.character === undefined ? activeChar : item.character) : 0;
      const equipped = item.kind === "skin"
        ? !!inventory.equip.skins && inventory.equip.skins[slot] === item.id
        : inventory.equip[item.kind] === item.id;
      roundBox(ctx, box.x, box.y, box.w, box.h, 20, "#fffdf9", "#bcc7ee");
      const sz = box.h > 200 ? 92 : 54;
      if (item.kind === "skin" && sp) {
        sp.drawShopSkin(ctx, item, box, activeChar, () => preview(ctx, art, item, x, box.y + Math.round((box.h - 68) * 0.36), sz, activeChar, sp));
      } else {
        preview(ctx, art, item, x, box.y + Math.round((box.h - 68) * 0.42), sz, activeChar, sp);
        text(ctx, item.name, x, box.y + box.h - (box.h > 200 ? 94 : 76), box.h > 200 ? 27 : 25);
      }
      const price = cosmeticPrice(item), action = productAction(box);
      const lockedCh = lockedSkinChar(item, inventory.unlockedCharacters);
      if (owned) button(ctx, art, action, equipped ? "装备中 · 卸下" : "已拥有 · 装备", equipped);
      else if (price === null) text(ctx, `累计 ${item.crowns} 顶王冠解锁`, x, action.y + action.h / 2, 22, MUTED);
      else if (lockedCh !== null) button(ctx, art, action, `先解锁 ${CHAR_NAMES[lockedCh]}`, false, 22);
      else button(ctx, art, action, `${price} 星星 · 购买`, inventory.balance >= price);
    });
    if (view.page > 0) button(ctx, art, l.p, "‹", false, 34);
    if (view.page < pages - 1) button(ctx, art, l.n, "›", false, 34);
    text(ctx, `${view.page + 1} / ${pages}`, 384, l.fy + 28, 26, MUTED);
  } else {
    ITEM_IDS.forEach((id, index) => {
      const item = SHOP_ITEMS[id], box = productBox(l, index), x = box.x + box.w / 2;
      roundBox(ctx, box.x, box.y, box.w, box.h, 20, "#fffdf9", "#bcc7ee");
      art.sprite(ctx, id === "starter" ? "perk_shield" : "perk_fbStars", x - 72, box.y + 48, 65);
      text(ctx, item.name, x + 28, box.y + 38, 28);
      text(ctx, `持有 ${inventory.items[id]}`, x + 28, box.y + 72, 21, MUTED);
      text(ctx, item.detail, x, box.y + box.h - 76, 19, MUTED);
      button(ctx, art, productAction(box), `${item.price} 星星 · 购买`, inventory.balance >= item.price);
    });
    text(ctx, "两种道具各限每局使用一次", 384, l.ct + l.ch + 40, 26, MUTED);
  }
  if (inventory.dev) button(ctx, art, l.d, "+10000 币", false, 20);
  if (view.notice) {
    roundBox(ctx, 214, l.fy - 62, 340, 50, 25, "#fff2f4", "#e06c7c", 3);
    text(ctx, view.notice, 384, l.fy - 37, 24, "#b83244");
  }
}
