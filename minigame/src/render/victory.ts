import type { CharacterId } from "../core/types.ts";
import type { Artwork, Tone } from "./artwork.ts";
import { DESIGN_HEIGHT, DESIGN_WIDTH } from "./artwork.ts";
import { text } from "./renderer.ts";
import { VICTORY } from "../scenes/victory.ts";
import type { Victory } from "../scenes/victory.ts";

export function victoryPose(time: number, duration: number) {
  const phase = Math.min(1, Math.max(0, time / duration));
  const airborne = Math.min(1, phase / 0.72);
  const landing = Math.max(0, 1 - Math.abs(phase - 0.76) / 0.1);
  return { lift: Math.sin(airborne * Math.PI) * 110,
    rotation: airborne * Math.PI * 2, sx: 1 + landing * 0.2, sy: 1 - landing * 0.18,
    rising: phase < 0.35 };
}

export function drawVictoryCharacter(ctx: CanvasRenderingContext2D, art: Artwork, character: CharacterId,
                                     time: number, duration: number, x: number, y: number, width: number, liftScale = 1) {
  const pose = victoryPose(time, duration);
  const prefix = character === 0 ? "player" : `p${character}`;
  const frame = `${prefix}_${pose.rising ? "rise" : "fall"}_${Math.floor(time / 120) % 2}`;
  ctx.save();
  ctx.translate(x, y - pose.lift * liftScale - width * 0.55);
  ctx.scale(pose.sx, pose.sy);
  ctx.rotate(pose.rotation);
  art.sprite(ctx, frame, 0, width * 0.55, width);
  ctx.restore();
}

export function drawVictory(ctx: CanvasRenderingContext2D, art: Artwork, cue: Readonly<Victory>, tone: Tone) {
  const progress = Math.min(1, cue.elapsed / VICTORY.duration);
  const center = DESIGN_WIDTH / 2;
  const zoom = 1 + (VICTORY.zoom - 1) * progress;
  ctx.save();
  ctx.translate(center, DESIGN_HEIGHT / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-center, -DESIGN_HEIGHT / 2);
  art.background(ctx, tone, -48, -64, DESIGN_WIDTH + 96, DESIGN_HEIGHT + 128);
  art.sprite(ctx, `bg_${tone}_clouds`, 0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  art.sprite(ctx, "plat_goal", center, 640, 300);
  drawVictoryCharacter(ctx, art, cue.character, cue.elapsed, VICTORY.duration, center, 642, 150);
  for (let i = 0; i < VICTORY.particles; i++) {
    const angle = i * 2.39996;
    const radius = 80 + progress * (140 + i % 5 * 24);
    const x = center + Math.cos(angle) * radius;
    const y = 450 + Math.sin(angle) * radius + progress * progress * 170;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + progress * 3);
    ctx.globalAlpha = Math.max(0, 1 - progress * 0.65);
    art.sprite(ctx, i % 2 ? "fx_star_0" : "medal_0", 0, 0, 15 + i % 4 * 4);
    ctx.restore();
  }
  const enter = Math.min(1, cue.elapsed / 300);
  const pop = enter < 0.7 ? enter / 0.7 * 1.2 : 1.2 - (enter - 0.7) / 0.3 * 0.2;
  ctx.save();
  ctx.translate(center, 290);
  ctx.scale(pop, pop);
  text(ctx, cue.boss ? "击败！" : "登顶！", 0, 4, 70, "#171c44");
  text(ctx, cue.boss ? "击败！" : "登顶！", 0, 0, 67, "#fff8c7");
  ctx.restore();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = Math.max(0, (cue.elapsed - VICTORY.duration + VICTORY.fade) / VICTORY.fade);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  ctx.restore();
}
