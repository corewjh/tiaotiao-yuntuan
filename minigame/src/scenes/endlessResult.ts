import type { EndlessSettlement } from "../core/endlessRun.ts";
import type { EndlessBest } from "../core/endlessProgress.ts";
import { DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";

const CENTER = DESIGN_WIDTH / 2;
const BUTTONS = [
  { x: 116, y: 652, w: 250, h: 84, action: "retry", label: "再来一局", frame: "ui_btn_primary" },
  { x: 402, y: 652, w: 250, h: 84, action: "select", label: "回选关", frame: "ui_btn_secondary" },
] as const;

export function endlessResultActionAt(x: number, y: number) {
  return BUTTONS.find(box => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h)?.action;
}

export function drawEndlessResult(ctx: CanvasRenderingContext2D, art: Artwork,
                                  result: EndlessSettlement, newRecord: boolean, best?: EndlessBest | null) {
  art.panel(ctx, 68, 255, 632, 525);
  text(ctx, "无尽结算", CENTER, 323, 46);
  // M2.8f G18: without a new record, show the standing best as the next target.
  text(ctx, newRecord ? "新纪录" : best ? `本局未刷新纪录 · 最佳 ${best.score} 分 / ${best.height} 米` : "本局未刷新纪录",
    CENTER, 393, 27, newRecord ? "#a75225" : "#495678");
  const stats = [
    { label: "分数", value: String(result.score), y: 463, size: 44 },
    { label: "高度", value: `${result.height} 米`, y: 534, size: 34 },
    { label: "星星", value: String(result.medals), y: 596, size: 34 },
  ];
  for (const { label, value, y, size } of stats) {
    text(ctx, label, 222, y, 31);
    text(ctx, value, 500, y, size);
  }
  for (const box of BUTTONS) {
    art.panel(ctx, box.x, box.y, box.w, box.h, box.frame);
    text(ctx, box.label, box.x + box.w / 2, box.y + box.h / 2, 32);
  }
}
