import { PERKS, RING_POINTS } from "../core/constants.ts";
import { perkDefinition } from "../core/perks.ts";
import type { PerkId, PerkRun } from "../core/perks.ts";
import { DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { drawPerkIcon, text } from "../render/renderer.ts";

const CENTER = DESIGN_WIDTH / 2;
const CARD_WIDTH = 196;
const CARD_TOP = 395;
const CARD_HEIGHT = 233;
const CARD_GAP = 16;
const REROLL = { x: CENTER - 112, y: 650, w: 224, h: 62 } as const;

function cardX(index: number, count: number) {
  return CENTER + (index - (count - 1) / 2) * (CARD_WIDTH + CARD_GAP);
}

function inBox(x: number, y: number, box: { x: number; y: number; w: number; h: number }) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

export function perkChoiceAt(perks: Readonly<PerkRun>, x: number, y: number): PerkId | "reroll" | undefined {
  if (perks.canReroll && inBox(x, y, REROLL)) return "reroll";
  if (y < CARD_TOP || y > CARD_TOP + CARD_HEIGHT) return undefined;
  return perks.offers.find((_, index) => Math.abs(x - cardX(index, perks.offers.length)) <= CARD_WIDTH / 2);
}

function perkCopy(perks: Readonly<PerkRun>, id: PerkId): { effect: string; cost?: string } {
  if (id === "fbStars") return { effect: `+${PERKS.cards[id].values[0]} 颗星星` };
  if (id === "fbScore") return { effect: `+${PERKS.cards[id].values[0]} 分` };
  if (id === "fbShield") return { effect: `补 ${PERKS.cards[id].values[0]} 次抵伤` };
  const { values } = PERKS.cards[id];
  const layer = perks.layer(id);
  const before = values[layer], after = values[layer + 1];
  const change = `${before} → ${after}`;
  switch (id) {
    case "shield": return { effect: `${change} 次抵伤` };
    case "keeper": return { effect: `扣星 ${change} 颗` };
    case "catcher": return { effect: `${change} 次托回` };
    case "invTime": return { effect: `${change} 帧无敌` };
    case "spring": return { effect: `弹速 ${-before} → ${-after}` };
    case "airJump": return { effect: `${change} 次补跳` };
    case "light": return { effect: `移速 ${Math.round(before * 100)}% → ${Math.round(after * 100)}%` };
    case "magnet": return { effect: `范围 +${before} → +${after}` };
    case "ringCore": {
      const base = RING_POINTS[0][0];
      return { effect: `满分区 ±${base + before} → ±${base + after}` };
    }
    case "bounty": return { effect: `撞怪分 ×${before} → ×${after}` };
    case "frenzy": return { effect: `结算 ×${before} → ×${after}`, cost: `受伤扣星 ×${PERKS.frenzyMedalLossMultiplier}` };
    case "allIn": return { effect: `${change} 次抵伤`, cost: "清空持有星星" };
  }
}

export function drawPerkChoice(ctx: CanvasRenderingContext2D, art: Artwork, perks: Readonly<PerkRun>) {
  const hasTicket = perks.rerollTickets > 0;
  art.panel(ctx, 52, 302, DESIGN_WIDTH - 104, hasTicket ? 435 : 355);
  text(ctx, "选择一张卡", CENTER, 350, 39);
  perks.offers.forEach((id, index) => {
    const x = cardX(index, perks.offers.length);
    const { name } = perkDefinition(id);
    const { effect, cost } = perkCopy(perks, id);
    art.panel(ctx, x - CARD_WIDTH / 2, CARD_TOP, CARD_WIDTH, CARD_HEIGHT, "ui_btn_secondary");
    drawPerkIcon(ctx, art, id, x, 464, 102);
    text(ctx, name, x, 532, 27);
    text(ctx, effect, x, 569, 21, "#414b74");
    if (cost) text(ctx, cost, x, 599, 18, "#9a344d");
  });
  if (hasTicket) {
    const enabled = perks.canReroll;
    if (enabled) art.panel(ctx, REROLL.x, REROLL.y, REROLL.w, REROLL.h, "ui_btn_secondary");
    else {
      ctx.fillStyle = "#e0e4eb";
      ctx.fillRect(REROLL.x, REROLL.y, REROLL.w, REROLL.h);
    }
    text(ctx, "换一批", CENTER, REROLL.y + REROLL.h / 2, 28, enabled ? undefined : "#586175");
  }
}
