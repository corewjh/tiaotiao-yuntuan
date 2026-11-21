import type { CampaignProgress } from "../core/progress.ts";
import { sideStageIds, SIDE1_UNLOCK_PRICE } from "../core/sideProgress.ts";
import type { SideChapter } from "../core/sideProgress.ts";
import type { Artwork } from "../render/artwork.ts";
import { drawCrowns, text } from "../render/renderer.ts";

const LABELS = {
  1: ["雨", "烈日", "风与雷", "雷雨云"],
  2: ["翻转云", "弹簧与消失云", "刺云迷径", "翻云兽"],
} as const;
const BACK = { x: 250, y: 778, w: 268, h: 74 };
const BUY = { x: 164, y: 506, w: 440, h: 90 };
const rowBox = (index: number) => ({ x: 98, y: 284 + 116 * index, w: 572, h: 98 });

function inside(x: number, y: number, box: ReturnType<typeof rowBox>) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

export function sideActionAt(x: number, y: number, unlocked: boolean, chapter: SideChapter = 1) {
  if (inside(x, y, BACK)) return "back";
  if (!unlocked) return inside(x, y, BUY) ? "buy" : undefined;
  return sideStageIds(chapter).find((_, i) => inside(x, y, rowBox(i)));
}

export function drawSideMenu(ctx: CanvasRenderingContext2D, art: Artwork, unlocked: boolean, balance: number,
                             progress: CampaignProgress, notice: string | null, chapter: SideChapter = 1) {
  ctx.fillStyle = "rgba(23,28,68,0.50)";
  ctx.fillRect(-1000, -1000, 2768, 3024);
  art.panel(ctx, 56, 176, 656, 706);
  text(ctx, chapter === 2 ? "外传 2 · 重力翻转" : "外传 · 天气", 384, 231, 43);
  art.panel(ctx, BACK.x, BACK.y, BACK.w, BACK.h, "ui_btn_secondary");
  text(ctx, "返回选关", 384, 815, 30);
  if (!unlocked) {
    art.sprite(ctx, "ui_lock", 384, 362, 82);
    text(ctx, chapter === 2 ? "通关 4-3 解锁" : "通关 2-3 解锁", 384, 455, 32);
    art.panel(ctx, BUY.x, BUY.y, BUY.w, BUY.h, balance >= SIDE1_UNLOCK_PRICE ? "ui_btn_primary" : "ui_btn_secondary");
    text(ctx, `${SIDE1_UNLOCK_PRICE} 星星立即解锁`, 384, 551, 32);
    art.sprite(ctx, "medal_0", 308, 636, 38);
    text(ctx, String(balance), 397, 636, 30);
  } else {
    for (const [index, id] of sideStageIds(chapter).entries()) {
      const entry = progress[id];
      const box = rowBox(index);
      art.panel(ctx, box.x, box.y, box.w, box.h, entry.unlocked ? "ui_btn_primary" : "ui_btn_secondary");
      if (!entry.unlocked) art.sprite(ctx, "ui_lock", 133, box.y + 49, 30);
      text(ctx, `${index + 1} · ${LABELS[chapter][index]}`, chapter === 2 ? 250 : 243, box.y + 49, chapter === 2 ? 27 : 30);
      drawCrowns(ctx, art, entry.bestCrowns, 435, box.y + 49, 30);
      text(ctx, entry.cleared ? String(entry.bestScore) : "—", 585, box.y + 49, 27);
    }
  }
  if (notice) text(ctx, notice, 384, 747, 27, "#6f3154");
}
