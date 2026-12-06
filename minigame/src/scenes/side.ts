// M3.3b: side hub and chapter pages (was scenes/side1.ts). Titles, stage names and hints come from core/sideChapters.ts.
import type { CampaignProgress } from "../core/progress.ts";
import { SIDE_CHAPTER_DEFS, SIDE_UNLOCK_PRICE, sideChapter, visibleSideStageIds } from "../core/sideChapters.ts";
import type { SideChapter } from "../core/sideChapters.ts";
import type { Artwork } from "../render/artwork.ts";
import { drawCrowns, text } from "../render/renderer.ts";

export interface SideChapterMeta {
  readonly chapter: SideChapter;
  readonly title: string;
  readonly unlockHint: string;
}

export const SIDE_CHAPTERS: readonly SideChapterMeta[] = SIDE_CHAPTER_DEFS.filter(
  def => !("devOnly" in def && def.devOnly) && !("hiddenInHub" in def && def.hiddenInHub),
);

// M3.5 Chunk 42: Cloud Song (chapter 4) is entered only from Sound Settings, never listed in Side Hub.
export function visibleSideChapters(_showDevOnly = false): readonly SideChapterMeta[] {
  return SIDE_CHAPTERS;
}

export type SideHubAction = SideChapter | "back";
const STAGE_LABEL = { x: 243, size: 30 };
const BACK = { x: 250, y: 778, w: 268, h: 74 };
const BUY = { x: 164, y: 506, w: 440, h: 90 };
const rowBox = (index: number) => ({ x: 98, y: 284 + 116 * index, w: 572, h: 98 });

function inside(x: number, y: number, box: ReturnType<typeof rowBox>) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

export function sideHubActionAt(x: number, y: number, showDevOnly = false): SideHubAction | undefined {
  if (inside(x, y, BACK)) return "back";
  return visibleSideChapters(showDevOnly).find((_, i) => inside(x, y, rowBox(i)))?.chapter;
}

export function drawSideHub(
  ctx: CanvasRenderingContext2D,
  art: Artwork,
  chapterState: (chapter: SideChapter) => { unlocked: boolean; progress: CampaignProgress },
  showDevOnly = false,
) {
  ctx.fillStyle = "rgba(23,28,68,0.50)";
  ctx.fillRect(-1000, -1000, 2768, 3024);
  art.panel(ctx, 56, 176, 656, 706);
  text(ctx, "外传", 384, 231, 43);
  art.panel(ctx, BACK.x, BACK.y, BACK.w, BACK.h, "ui_btn_secondary");
  text(ctx, "返回选关", 384, 815, 30);
  for (const [index, meta] of visibleSideChapters(showDevOnly).entries()) {
    const { unlocked, progress } = chapterState(meta.chapter);
    const box = rowBox(index);
    const cy = box.y + 49;
    art.panel(ctx, box.x, box.y, box.w, box.h, unlocked ? "ui_btn_primary" : "ui_btn_secondary");
    if (!unlocked) {
      art.sprite(ctx, "ui_lock", 136, cy, 32);
      text(ctx, meta.title, 282, cy, 28);
      text(ctx, meta.unlockHint, 554, cy, 24, "#495678");
    } else {
      const ids = visibleSideStageIds(meta.chapter, false);
      const cleared = ids.filter(id => progress[id].cleared).length;
      const crowns = ids.reduce((sum, id) => sum + progress[id].bestCrowns, 0);
      text(ctx, meta.title, 250, cy, 28);
      text(ctx, `已通 ${cleared}/${ids.length}`, 464, cy, 25);
      art.sprite(ctx, "ui_crown_on", 574, cy, 30);
      text(ctx, String(crowns), 614, cy, 25);
    }
  }
}

export function sideActionAt(x: number, y: number, unlocked: boolean, chapter: SideChapter = 1, dev = false) {
  if (inside(x, y, BACK)) return "back";
  if (!unlocked) return inside(x, y, BUY) ? "buy" : undefined;
  return visibleSideStageIds(chapter, dev).find((_, i) => inside(x, y, rowBox(i)));
}

export function drawSideMenu(ctx: CanvasRenderingContext2D, art: Artwork, unlocked: boolean, balance: number,
                             progress: CampaignProgress, notice: string | null, chapter: SideChapter = 1, dev = false) {
  ctx.fillStyle = "rgba(23,28,68,0.50)";
  ctx.fillRect(-1000, -1000, 2768, 3024);
  art.panel(ctx, 56, 176, 656, 706);
  const meta = sideChapter(chapter);
  text(ctx, meta.menuTitle ?? meta.title, 384, 231, 43);
  art.panel(ctx, BACK.x, BACK.y, BACK.w, BACK.h, "ui_btn_secondary");
  text(ctx, chapter === 4 ? "返回首页" : "返回外传", 384, 815, 30);
  if (!unlocked) {
    art.sprite(ctx, "ui_lock", 384, 362, 82);
    text(ctx, meta.unlockHint, 384, 455, 32);
    art.panel(ctx, BUY.x, BUY.y, BUY.w, BUY.h, balance >= SIDE_UNLOCK_PRICE ? "ui_btn_primary" : "ui_btn_secondary");
    text(ctx, `${SIDE_UNLOCK_PRICE} 星星立即解锁`, 384, 551, 32);
    art.sprite(ctx, "medal_0", 308, 636, 38);
    text(ctx, String(balance), 397, 636, 30);
  } else {
    for (const [index, id] of visibleSideStageIds(chapter, dev).entries()) {
      const entry = progress[id];
      const box = rowBox(index);
      const open = !entry || entry.unlocked;
      art.panel(ctx, box.x, box.y, box.w, box.h, open ? "ui_btn_primary" : "ui_btn_secondary");
      if (!open) art.sprite(ctx, "ui_lock", 133, box.y + 49, 30);
      const label = meta.stageLabel ?? STAGE_LABEL;
      text(ctx, `${index + 1} · ${meta.stageNames[index]}`, label.x, box.y + 49, label.size);
      if (entry && chapter !== 4) {
        drawCrowns(ctx, art, entry.bestCrowns, 435, box.y + 49, 30);
        text(ctx, entry.cleared ? String(entry.bestScore) : "—", 585, box.y + 49, 27);
      } else if (chapter !== 4) text(ctx, "Demo", 560, box.y + 49, 25, "#495678");
    }
  }
  if (notice) text(ctx, notice, 384, 747, 27, "#6f3154");
}
