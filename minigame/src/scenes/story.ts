import { STORIES, captionOpacity } from "../core/story.ts";
import type { StoryPlayback } from "../core/story.ts";
import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";

export interface StoryBox { x: number; y: number; width: number; height: number }

export const STORY_SKIP = { width: 138, height: 64, margin: 16 };
const STORY_INK = "#171c44";
const IMAGE_WIDTH = 750;
const COMIC_HEIGHT = 1334;
const BANNER_HEIGHT = 420;
// [本作] The banner JPGs keep a pale caption strip in their last ~105 px (y 315-420) from M2.5a.
// Only the illustration above it is drawn; the caption lives in the separate panel.
export const BANNER_VISIBLE = 315;
// ui_panel has 18 px transparent margin plus ~20 px border/rim on each edge.
const PANEL_EDGE = 40;
const PANEL_BREATH = 14;
const CAPTION_FRACTION = 1 / 4;

export function storyImageBox(area: StoryBox, comic: boolean) {
  const imageHeight = comic ? COMIC_HEIGHT : BANNER_HEIGHT;
  const scale = Math.min(area.width / IMAGE_WIDTH, area.height / imageHeight);
  const width = IMAGE_WIDTH * scale;
  const height = imageHeight * scale;
  return {
    x: area.x + (area.width - width) / 2,
    y: area.y + (area.height - height) * (comic ? 0.5 : 0.42),
    width, height, scale,
  };
}

// [本作] TODO(verify): banner image and separate caption card share the safe area below Skip/capsule.
export function storyBannerLayout(area: StoryBox, skip: StoryBox) {
  const top = Math.max(area.y, skip.y + skip.height + STORY_SKIP.margin);
  const availableHeight = area.y + area.height - top;
  const fontSize = 30;
  const lineHeight = fontSize * 1.5;
  const padding = fontSize * 0.6;
  const textTop = PANEL_EDGE + PANEL_BREATH;
  const panelHeight = textTop * 2 + fontSize + lineHeight;
  const gap = 16;
  const scale = Math.min(area.width / IMAGE_WIDTH, availableHeight / (BANNER_VISIBLE + gap + panelHeight));
  const width = IMAGE_WIDTH * scale;
  const height = (BANNER_VISIBLE + gap + panelHeight) * scale;
  const x = area.x + (area.width - width) / 2;
  const y = top + (availableHeight - height) * 0.42;
  return { x, y, width, height, scale, fontSize, lineHeight, padding, textTop,
    panel: { x, y: y + (BANNER_VISIBLE + gap) * scale, width, height: panelHeight * scale } };
}

export function insideStoryBox(box: StoryBox, x: number, y: number) {
  return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
}

export function drawStory(ctx: CanvasRenderingContext2D, art: Artwork, area: StoryBox, skip: StoryBox,
                          playback: Readonly<StoryPlayback> | null, image?: HTMLImageElement, bossPortrait?: string) {
  if (!playback || !image) {
    text(ctx, "加载中…", area.x + area.width / 2, area.y + area.height / 2, 20, "#ffffff");
    return;
  }

  const story = playback.id === null ? { type: "banner", lines: [playback.line!] } : STORIES[playback.id];
  const comic = story.type === "comic";
  const box = comic ? storyImageBox(area, true) : storyBannerLayout(area, skip);
  if (comic) ctx.drawImage(image, box.x, box.y, box.width, COMIC_HEIGHT * box.scale);
  else ctx.drawImage(image, 0, 0, IMAGE_WIDTH, BANNER_VISIBLE, box.x, box.y, box.width, BANNER_VISIBLE * box.scale);
  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(box.scale, box.scale);
  if (comic) {
    for (const [index, line] of story.lines.entries()) {
      const top = Math.round(COMIC_HEIGHT * index / story.lines.length);
      const bottom = Math.round(COMIC_HEIGHT * (index + 1) / story.lines.length);
      if (index > playback.panel) {
        ctx.fillStyle = "rgba(23,28,68,0.85)";
        ctx.fillRect(0, top, IMAGE_WIDTH, bottom - top);
      } else {
        ctx.globalAlpha = index === playback.panel ? captionOpacity(playback) : 1;
        text(ctx, line, IMAGE_WIDTH / 2, bottom - (bottom - top) * CAPTION_FRACTION / 2, 30, STORY_INK);
      }
    }
  } else {
    if (playback.id === null && bossPortrait && art.hasSprite(bossPortrait)) {
      art.sprite(ctx, bossPortrait, IMAGE_WIDTH / 2, 251, 315);
    }
    const { fontSize, lineHeight, textTop, panel } = storyBannerLayout(area, skip);
    const panelTop = BANNER_VISIBLE + 16;
    art.panel(ctx, 0, panelTop, IMAGE_WIDTH, panel.height / box.scale, "ui_panel");
    for (const [index, line] of story.lines.entries()) {
      const y = panelTop + textTop + fontSize / 2 + lineHeight * index;
      text(ctx, line, IMAGE_WIDTH / 2, y, fontSize, STORY_INK);
    }
  }
  ctx.restore();

  ctx.save();
  ctx.translate(skip.x, skip.y);
  const scale = skip.width / STORY_SKIP.width;
  ctx.scale(scale, scale);
  art.panel(ctx, 0, 0, STORY_SKIP.width, STORY_SKIP.height, "ui_btn_secondary");
  text(ctx, "跳过", STORY_SKIP.width / 2, STORY_SKIP.height / 2, 28);
  ctx.restore();
}
