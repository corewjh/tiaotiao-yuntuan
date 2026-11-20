import type { EndlessBest } from "../core/endlessProgress.ts";
import type { CharacterId } from "../core/types.ts";
import { DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";

const CENTER = DESIGN_WIDTH / 2;
const BUTTONS = [
  { x: 116, y: 654, w: 250, h: 84, action: "back", label: "返回", frame: "ui_btn_secondary" },
  { x: 402, y: 654, w: 250, h: 84, action: "start", label: "开始", frame: "ui_btn_primary" },
] as const;

export function endlessEntryActionAt(x: number, y: number) {
  return BUTTONS.find(box => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h)?.action;
}

export function drawEndlessEntry(ctx: CanvasRenderingContext2D, art: Artwork,
                                 character: CharacterId, best: EndlessBest | null) {
  art.panel(ctx, 68, 229, 632, 552);
  text(ctx, "无尽模式", CENTER, 285, 46);
  art.sprite(ctx, `ui_char_${character}`, 304, 365, 88);
  art.sprite(ctx, `txt_char_name_${character}`, 455, 365);
  if (best) {
    text(ctx, "最高分", 238, 458, 28);
    text(ctx, String(best.score), 505, 458, 34);
    text(ctx, "最高高度", 238, 508, 28);
    text(ctx, `${best.height} 米`, 505, 508, 34);
  } else text(ctx, "暂无纪录", CENTER, 483, 30, "#596384");
  // Keep the space between records and buttons available for the M2.11 starting perk.
  for (const box of BUTTONS) {
    art.panel(ctx, box.x, box.y, box.w, box.h, box.frame);
    text(ctx, box.label, box.x + box.w / 2, box.y + box.h / 2, 32);
  }
}
