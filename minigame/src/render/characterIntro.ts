import { CHARACTER_INTRO_BOX, CHARACTER_POWERS } from "../scenes/characterIntro.ts";
import type { CharacterIntro } from "../scenes/characterIntro.ts";
import type { Artwork } from "./artwork.ts";
import { text } from "./renderer.ts";

export function drawCharacterIntro(ctx: CanvasRenderingContext2D, art: Artwork,
                                    intro: Readonly<CharacterIntro>, unlocked: boolean) {
  const id = intro.open;
  if (id === null) return;
  const box = CHARACTER_INTRO_BOX;
  ctx.save();
  ctx.fillStyle = "rgba(23,28,68,0.5)";
  ctx.fillRect(-1000, -1000, 768 + 2000, 1024 + 2000); // M2.8f G11: cover the whole tall/wide view
  art.panel(ctx, box.x, box.y, box.w, box.h);
  if (unlocked) {
    art.sprite(ctx, `ui_char_${id}`, 384, 335, 112);
    art.sprite(ctx, `txt_char_name_${id}`, 384, 428, 160);
    for (const [i, line] of CHARACTER_POWERS[id].lines.entries()) text(ctx, line, 384, 495 + i * 40, 29);
    text(ctx, "吃到无敌光球后生效", 384, 602, 30, "#52608e");
  } else {
    art.sprite(ctx, "ui_char_locked", 384, 335, 112);
    text(ctx, "？？？", 384, 428, 40);
    art.sprite(ctx, `txt_char_unlock_${id}`, 384, 665, 248);
  }
  text(ctx, "点卡片外关闭", 384, 740, 25, "#52608e");
  ctx.restore();
}
