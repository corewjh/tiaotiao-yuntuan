// M3.11 / M3.14 subpkg_skins entry (bundled to minigame/subpkg_skins/game.js).
import type { CharacterId } from "../core/types.ts";
import type { ShopEquip, SkinCosmetic } from "../core/shop.ts";
import { COSMETICS, equippedSkinFor } from "../core/shop.ts";
import { DEFAULT_POWER_DESC, SKIN_KIND_LABEL, SKIN_META } from "./meta.ts";
import type { SkinPack } from "./meta.ts";
import { drawSkinAccessory, drawSleepShield } from "./accessories.ts";
import { ensureSkinAtlas, releaseUnusedSkinAtlases, resolvePortraitFrame, resolveSkinFrame } from "./atlases.ts";
import { drawSkinFx } from "./fx.ts";
import { drawArchedTrail, drawShopTrail } from "./trails.ts";

const INK = "#171c44";
const MUTED = "#495678";
const PASSIVE_COLOR = "#2e6d8e";
const INV_COLOR = "#6f49a8";

function drawText(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, size: number, color: string, maxW?: number) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (maxW) ctx.fillText(label, x, y, maxW);
  else ctx.fillText(label, x, y);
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
    resolveFrame: resolveSkinFrame,
    ensureSkin: ensureSkinAtlas,
    releaseUnused: releaseUnusedSkinAtlases,
    drawSkinBar(ctx, art, active, equip, owned, bar) {
      const cur = equippedSkinFor(equip, active);
      const multi = characterSkinOptions(active, owned).length > 1;
      art.panel(ctx, bar.x, bar.y, bar.w, bar.h, "ui_btn_secondary");
      const midY = bar.y + bar.h / 2;
      if (multi) {
        drawText(ctx, "‹", bar.x + 32, midY, 34, INK);
        drawText(ctx, "›", bar.x + bar.w - 32, midY, 34, INK);
      }
      const cx = bar.x + bar.w / 2;
      const title = cur ? `皮肤：${cur.name}` : "皮肤：默认";
      const desc = cur ? (SKIN_META[cur.id]?.skillDesc ?? "") : (DEFAULT_POWER_DESC[active] ?? "");
      const maxW = bar.w - (multi ? 96 : 48);
      if (desc) {
        drawText(ctx, title, cx, bar.y + Math.round(bar.h * 0.34), 24, INK, maxW);
        drawText(ctx, desc, cx, bar.y + Math.round(bar.h * 0.70), 20, MUTED, maxW);
      } else {
        drawText(ctx, title, cx, midY, 24, INK, maxW);
      }
    },
    drawShopSkin(ctx, item, box, activeChar = 0, fallback) {
      const x = box.x + box.w / 2;
      const big = box.h > 200;
      const sz = big ? 104 : 58;
      const py = box.y + Math.round((box.h - (big ? 136 : 74)) * 0.44);
      const c = (item.character ?? activeChar) as CharacterId;
      const hit = resolvePortraitFrame(item.id, c);
      if (hit) {
        const { rect } = hit.frame;
        ctx.drawImage(hit.image, rect.x, rect.y, rect.w, rect.h, x - sz / 2, py - sz / 2, sz, sz);
      } else {
        if (fallback) fallback();
        drawSkinAccessory(ctx, `ui_char_${c}`, x - sz / 2, py - sz / 2, sz, sz, item.id);
      }
      const maxW = box.w - 24;
      const m = SKIN_META[item.id];
      if (big) {
        drawText(ctx, item.name, x, box.y + box.h - 140, 24, INK, maxW);
        if (m) {
          drawText(ctx, m.passiveDesc, x, box.y + box.h - 108, 17, PASSIVE_COLOR, maxW);
          drawText(ctx, m.invDesc, x, box.y + box.h - 82, 17, INV_COLOR, maxW);
        }
      } else {
        drawText(ctx, item.name, x, box.y + box.h - 94, 21, INK, maxW);
        if (m) drawText(ctx, m.skillDesc, x, box.y + box.h - 68, 16, MUTED, maxW);
      }
    },
    introInfo(id, skin, baseLines) {
      const m = skin ? SKIN_META[skin.id] : undefined;
      if (skin && m && m.shortName) {
        return { lines: [skin.name, m.passiveDesc, m.invDesc], sub: "平时轻特技 + 无敌强特技" };
      }
      return { lines: baseLines, sub: skin ? `${skin.name} · 吃到无敌光球后生效` : "吃到无敌光球后生效" };
    },
    drawAccessory: drawSkinAccessory,
    drawSleepShield,
    drawSkinFx,
    drawTrail: drawArchedTrail,
    drawShopTrail,
  };
}
