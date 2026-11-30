import type { EndlessBest } from "../core/endlessProgress.ts";
import { perkDefinition } from "../core/perks.ts";
import type { UpgradePerkId } from "../core/perks.ts";
import { STARTING_PERKS } from "../core/shop.ts";
import type { CharacterId } from "../core/types.ts";
import { DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { drawPerkIcon, text } from "../render/renderer.ts";

const CENTER = DESIGN_WIDTH / 2;
const STARTER = { x: 149, y: 552, w: 470, h: 62 };
const PICK_BACK = { x: 78, y: 172, w: 126, h: 56 };
const PICK_NONE = { x: 244, y: 798, w: 280, h: 64 };
const BUTTONS = [
  { x: 116, y: 654, w: 250, h: 84, action: "back", label: "返回", frame: "ui_btn_secondary" },
  { x: 402, y: 654, w: 250, h: 84, action: "start", label: "开始", frame: "ui_btn_primary" },
] as const;

function inside(box: { x: number; y: number; w: number; h: number }, x: number, y: number) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

export function endlessEntryActionAt(x: number, y: number, starterCount = 0) {
  if (starterCount > 0 && inside(STARTER, x, y)) return "starter";
  return BUTTONS.find(box => inside(box, x, y))?.action;
}

export interface EndlessEntryItems {
  count: number;
  selected?: UpgradePerkId;
  saveError?: boolean;
}
export function drawEndlessEntry(ctx: CanvasRenderingContext2D, art: Artwork,
                                 character: CharacterId, best: EndlessBest | null, items?: EndlessEntryItems) {
  art.panel(ctx, 68, 229, 632, 552);
  text(ctx, "无尽模式", CENTER, 285, 46);
  art.sprite(ctx, `ui_char_${character}`, 304, 365, 88);
  if (character === 4) text(ctx, "阿闷", 455, 365, 36);
  else art.sprite(ctx, `txt_char_name_${character}`, 455, 365);
  if (best) {
    text(ctx, "最高分", 238, 458, 28);
    text(ctx, String(best.score), 505, 458, 34);
    text(ctx, "最高高度", 238, 508, 28);
    text(ctx, `${best.height} 米`, 505, 508, 34);
  } else text(ctx, "暂无纪录", CENTER, 483, 30, "#596384");
  if (items?.count) {
    art.panel(ctx, STARTER.x, STARTER.y, STARTER.w, STARTER.h, "ui_btn_secondary");
    if (items.selected) drawPerkIcon(ctx, art, items.selected, 193, 583, 46);
    const label = items.selected ? `开局卡 · ${perkDefinition(items.selected).name}` : `选择开局卡（持有 ${items.count}）`;
    text(ctx, label, CENTER, 583, 27);
    if (items.saveError) text(ctx, "开局卡保存失败，请重试", CENTER, 632, 20, "#993d45");
  }
  for (const box of BUTTONS) {
    art.panel(ctx, box.x, box.y, box.w, box.h, box.frame);
    text(ctx, box.label, box.x + box.w / 2, box.y + box.h / 2, 32);
  }
}

function perkBox(index: number) {
  return { x: 78 + index % 4 * 154, y: 249 + Math.floor(index / 4) * 178, w: 150, h: 162 };
}

export function startingPerkActionAt(x: number, y: number) {
  if (inside(PICK_BACK, x, y)) return "back";
  if (inside(PICK_NONE, x, y)) return "none";
  return STARTING_PERKS.find((_, index) => inside(perkBox(index), x, y));
}

export function drawStartingPerks(ctx: CanvasRenderingContext2D, art: Artwork, selected?: UpgradePerkId) {
  art.panel(ctx, 55, 150, 658, 739);
  art.panel(ctx, PICK_BACK.x, PICK_BACK.y, PICK_BACK.w, PICK_BACK.h, "ui_btn_secondary");
  text(ctx, "返回", 141, 200, 25);
  text(ctx, "选择一张开局卡", CENTER, 200, 35);
  STARTING_PERKS.forEach((id, index) => {
    const box = perkBox(index), x = box.x + box.w / 2;
    art.panel(ctx, box.x, box.y, box.w, box.h, selected === id ? "ui_btn_primary" : "ui_btn_secondary");
    drawPerkIcon(ctx, art, id, x, box.y + 62, 82);
    text(ctx, perkDefinition(id).name, x, box.y + 126, 22);
  });
  art.panel(ctx, PICK_NONE.x, PICK_NONE.y, PICK_NONE.w, PICK_NONE.h, "ui_btn_secondary");
  text(ctx, "不使用开局卡", CENTER, 830, 28);
}
