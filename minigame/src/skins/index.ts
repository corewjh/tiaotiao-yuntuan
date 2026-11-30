// M3.11 subpkg_skins entry (bundled to minigame/subpkg_skins/game.js).
import type { CharacterId } from "../core/types.ts";
import type { ShopEquip, SkinCosmetic } from "../core/shop.ts";
import { COSMETICS, equippedSkinFor } from "../core/shop.ts";
import { DEFAULT_POWER_DESC, SKIN_KIND_LABEL, SKIN_META } from "./meta.ts";
import type { SkinPack } from "./meta.ts";
import { drawSkinAccessory, drawSleepShield } from "./accessories.ts";

const INK = "#171c44";
const MUTED = "#495678";

function drawText(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y);
}

export function characterSkinOptions(c: CharacterId, owned: readonly string[]): (SkinCosmetic | null)[] {
  return [null, ...COSMETICS.filter((e): e is SkinCosmetic =>
    e.kind === "skin" && owned.includes(e.id) && (e.character === undefined || e.character === c))];
}

export function cycleCharacterSkin(equip: ShopEquip, owned: readonly string[], c: CharacterId, dir: -1 | 1 = 1): ShopEquip | null {
  const opts = characterSkinOptions(c, owned);
  if (opts.length <= 1) return null;
  const cur = equip.skins ? equip.skins[c] : undefined;
  const idx = Math.max(0, opts.findIndex(o => (o ? o.id : undefined) === cur));
  const pick = opts[(idx + dir + opts.length) % opts.length];
  const skins = { ...equip.skins };
  if (pick) skins[c] = pick.id;
  else delete skins[c];
  const next: ShopEquip = { ...equip };
  if (Object.keys(skins).length) next.skins = skins;
  else delete next.skins;
  return next;
}

export function createSkinPack(): SkinPack {
  return {
    kindLabel: SKIN_KIND_LABEL,
    meta: id => (id ? SKIN_META[id] : undefined),
    defaultDesc: c => DEFAULT_POWER_DESC[c] ?? "",
    cycle: cycleCharacterSkin,
    drawSkinBar(ctx, art, active, equip, owned, bar) {
      const cur = equippedSkinFor(equip, active);
      const multi = characterSkinOptions(active, owned).length > 1;
      art.panel(ctx, bar.x, bar.y, bar.w, bar.h, "ui_btn_secondary");
      if (multi) {
        drawText(ctx, "‹", bar.x + 28, bar.y + 24, 30, INK);
        drawText(ctx, "›", bar.x + bar.w - 28, bar.y + 24, 30, INK);
      }
      const cx = bar.x + bar.w / 2;
      drawText(ctx, cur ? `皮肤：${cur.name}` : "皮肤：默认", cx, bar.y + 15, 19, INK);
      const desc = cur ? (SKIN_META[cur.id]?.skillDesc ?? "") : (DEFAULT_POWER_DESC[active] ?? "");
      if (desc) drawText(ctx, desc, cx, bar.y + 35, 17, MUTED);
    },
    drawShopSkin(ctx, item, box) {
      const x = box.x + box.w / 2;
      const big = box.h > 200;
      const sz = big ? 92 : 54;
      const py = box.y + Math.round((box.h - 68) * 0.36);
      drawSkinAccessory(ctx, `ui_char_${item.character ?? 0}`, x - sz / 2, py - sz / 2, sz, sz, item.id);
      drawText(ctx, item.name, x, box.y + box.h - (big ? 116 : 94), big ? 26 : 22, INK);
      const m = SKIN_META[item.id];
      if (m) drawText(ctx, m.skillDesc, x, box.y + box.h - (big ? 84 : 68), big ? 19 : 17, MUTED);
    },
    introInfo(id, skin, baseLines) {
      const m = skin ? SKIN_META[skin.id] : undefined;
      if (skin && m && m.shortName) return { lines: [skin.name, m.skillDesc], sub: "吃到无敌光球后生效" };
      return { lines: baseLines, sub: skin ? `${skin.name} · 吃到无敌光球后生效` : "吃到无敌光球后生效" };
    },
    drawAccessory: drawSkinAccessory,
    drawSleepShield,
  };
}
