import { perkDefinition } from "../core/perks.ts";
import type { PerkId } from "../core/perks.ts";
import type { Artwork } from "../render/artwork.ts";
import { DESIGN_WIDTH } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";

const center = DESIGN_WIDTH / 2;
const rowWidth = 432;
const rowHeight = 74;
const rowStep = 91;

function rowCenter(index: number, count: number) {
  return 550 + (index - (count - 1) / 2) * rowStep;
}

export function perkChoiceAt(offers: readonly PerkId[], x: number, y: number) {
  if (Math.abs(x - center) > rowWidth / 2) return undefined;
  return offers.find((_, index) => Math.abs(y - rowCenter(index, offers.length)) <= rowHeight / 2);
}

export function drawPerkChoice(ctx: CanvasRenderingContext2D, art: Artwork, offers: readonly PerkId[]) {
  art.panel(ctx, center - 264, 307, 528, 424);
  text(ctx, "选择一张卡", center, 368, 42);
  offers.forEach((id, index) => {
    const y = rowCenter(index, offers.length);
    art.panel(ctx, center - rowWidth / 2, y - rowHeight / 2, rowWidth, rowHeight, "ui_btn_secondary");
    text(ctx, perkDefinition(id).name, center, y, 30);
  });
}
