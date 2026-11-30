import { CHARACTER_UNLOCK_PRICE } from "../core/shop.ts";
import type { SkinCosmetic } from "../core/shop.ts";
import { CHARACTER_BUY_BOX, CHARACTER_INTRO_BOX, CHARACTER_POWERS } from "../scenes/characterIntro.ts";
import type { CharacterIntro } from "../scenes/characterIntro.ts";
import type { Artwork } from "./artwork.ts";
import { text } from "./renderer.ts";
import { getSkinPack } from "./skinPack.ts";

export function drawCharacterIntro(ctx: CanvasRenderingContext2D, art: Artwork,
                                    intro: Readonly<CharacterIntro>, unlocked: boolean, walletBalance?: number,
                                    skin?: SkinCosmetic) {
  const id = intro.open;
  if (id === null) return;
  const box = CHARACTER_INTRO_BOX;
  ctx.save();
  ctx.fillStyle = "rgba(23,28,68,0.5)";
  ctx.fillRect(-1000, -1000, 768 + 2000, 1024 + 2000); // M2.8f G11: cover the whole tall/wide view
  art.panel(ctx, box.x, box.y, box.w, box.h);
  if (unlocked) {
    art.sprite(ctx, `ui_char_${id}`, 384, 335, 112);
    if (id === 4) text(ctx, CHARACTER_POWERS[id].name, 384, 428, 40);
    else art.sprite(ctx, `txt_char_name_${id}`, 384, 428, 160);
    const sp = getSkinPack(), info = sp ? sp.introInfo(id, skin, CHARACTER_POWERS[id].lines) : null;
    const lines = info ? info.lines : CHARACTER_POWERS[id].lines;
    for (const [i, line] of lines.entries()) text(ctx, line, 384, 495 + i * 40, 29);
    text(ctx, info ? info.sub : "吃到无敌光球后生效", 384, 602, 28, "#52608e");
  } else {
    art.sprite(ctx, "ui_char_locked", 384, 335, 112);
    text(ctx, "？？？", 384, 428, 40);
    art.sprite(ctx, `txt_char_unlock_${id}`, 384, 665, 248);
    if (walletBalance !== undefined) {
      const button = CHARACTER_BUY_BOX;
      art.sprite(ctx, "ui_icon_medal", 330, 532, 37);
      text(ctx, String(walletBalance), 406, 532, 25);
      art.panel(ctx, button.x, button.y, button.w, button.h,
        walletBalance >= CHARACTER_UNLOCK_PRICE ? "ui_btn_primary" : "ui_btn_secondary");
      text(ctx, `用星星解锁 · ${CHARACTER_UNLOCK_PRICE}`, 384, button.y + button.h / 2, 25);
    }
  }
  text(ctx, intro.purchaseNotice || "点卡片外关闭", 384, 740, 25, intro.purchaseNotice ? "#993d45" : "#52608e");
  ctx.restore();
}
