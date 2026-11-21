import type { EndlessSettlement } from "../core/endlessRun.ts";
import type { EndlessBest } from "../core/endlessProgress.ts";
import type { PerkLayer } from "../core/perks.ts";
import type { WalletReceipt } from "../core/starWallet.ts";
import type { CharacterId } from "../core/types.ts";
import { DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { drawPerkLayerIcon, text } from "../render/renderer.ts";
import { drawWalletReceipt, WALLET_RECEIPT_WIDTH } from "./walletReceipt.ts";
import { drawPortraitFrame } from "../render/appearance.ts";

const CENTER = DESIGN_WIDTH / 2;
const STARS_Y = 536;
export const ENDLESS_RESULT_LAYOUT = {
  wallet: { x: 403, y: STARS_Y - 16, w: WALLET_RECEIPT_WIDTH, h: 32 },
  build: { x: 320, y: 589, gap: 66, iconSize: 54 },
} as const;
const BUTTONS = [
  { x: 116, y: 652, w: 250, h: 84, action: "retry", label: "再来一局", frame: "ui_btn_primary" },
  { x: 402, y: 652, w: 250, h: 84, action: "select", label: "回选关", frame: "ui_btn_secondary" },
] as const;

export function endlessResultActionAt(x: number, y: number) {
  return BUTTONS.find(box => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h)?.action;
}

export function drawEndlessResult(ctx: CanvasRenderingContext2D, art: Artwork,
                                  result: EndlessSettlement, newRecord: boolean, best?: EndlessBest | null,
                                  build: readonly PerkLayer[] = [], walletReceipt?: WalletReceipt, character?: CharacterId) {
  art.panel(ctx, 68, 255, 632, 525);
  text(ctx, "无尽结算", CENTER, 323, 46);
  if (art.appearance?.frame && character !== undefined) drawPortraitFrame(ctx, art, art.appearance.frame, character, 608, 323, 82);
  // M2.8f G18: without a new record, show the standing best as the next target.
  text(ctx, newRecord ? "新纪录" : best ? `本局未刷新纪录 · 最佳 ${best.score} 分 / ${best.height} 米` : "本局未刷新纪录",
    CENTER, 379, 27, newRecord ? "#a75225" : "#495678");
  const stats = [
    { label: "分数", value: String(result.score), y: 437, size: 42, valueX: 500 },
    { label: "高度", value: `${result.height} 米`, y: 488, size: 32, valueX: 500 },
    { label: "星星", value: String(result.medals), y: STARS_Y, size: 32, valueX: walletReceipt ? 344 : 500 },
  ];
  for (const { label, value, y, size, valueX } of stats) {
    text(ctx, label, 222, y, 31);
    text(ctx, value, valueX, y, size);
  }
  if (walletReceipt) drawWalletReceipt(ctx, walletReceipt, ENDLESS_RESULT_LAYOUT.wallet);
  text(ctx, "本局构筑", 222, 595, 26);
  if (build.length) {
    const { x, y, gap, iconSize } = ENDLESS_RESULT_LAYOUT.build;
    build.forEach((card, index) => drawPerkLayerIcon(ctx, art, card, x + index * gap, y, iconSize));
  } else text(ctx, "无卡牌", 500, 595, 25, "#596384");
  for (const box of BUTTONS) {
    art.panel(ctx, box.x, box.y, box.w, box.h, box.frame);
    text(ctx, box.label, box.x + box.w / 2, box.y + box.h / 2, 32);
  }
}
