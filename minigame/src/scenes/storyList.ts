import { LEVELS } from "../core/levels.ts";
import { WORLD_STORIES } from "../core/story.ts";
import type { StoryId } from "../core/story.ts";
import { DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";
import { insideStoryBox } from "./story.ts";
import type { StoryBox } from "./story.ts";

const TITLES: readonly { id: StoryId; title: string }[] = [
  { id: "intro", title: "开场" },
  ...LEVELS.filter(level => level.stage === 1).map(level => ({
    id: WORLD_STORIES[level.world - 1], title: `${level.world} ${level.worldName}`,
  })),
  { id: "end", title: "结局" },
];
const ROW: StoryBox = { x: 128, y: 197, width: 512, height: 54 };
const ROW_STEP = 62;
const BACK: StoryBox = { x: 254, y: 898, width: 260, height: 70 };
const CENTER = DESIGN_WIDTH / 2;

function rowBox(index: number): StoryBox {
  return { ...ROW, y: ROW.y + index * ROW_STEP };
}

export function storyListActionAt(seen: ReadonlySet<StoryId>, x: number, y: number): StoryId | "back" | undefined {
  if (insideStoryBox(BACK, x, y)) return "back";
  return TITLES.find(({ id }, index) => seen.has(id) && insideStoryBox(rowBox(index), x, y))?.id;
}

export function drawStoryList(ctx: CanvasRenderingContext2D, art: Artwork, seen: ReadonlySet<StoryId>, failed: boolean) {
  art.panel(ctx, 78, 94, 612, 896);
  text(ctx, "故事", CENTER, 147, 46);
  for (const [index, { id, title }] of TITLES.entries()) {
    const { x, y, width, height } = rowBox(index);
    const unlocked = seen.has(id);
    art.panel(ctx, x, y, width, height, "ui_btn_secondary");
    text(ctx, unlocked ? title : "？？？", CENTER, y + height / 2, 31, unlocked ? "#171c44" : "#596579");
  }
  if (failed) text(ctx, "加载失败", CENTER, 852, 29);
  art.panel(ctx, BACK.x, BACK.y, BACK.width, BACK.height, "ui_btn_secondary");
  text(ctx, "返回", CENTER, BACK.y + BACK.height / 2, 33);
}
