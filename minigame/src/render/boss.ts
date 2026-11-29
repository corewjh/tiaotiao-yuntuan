import type { Boss } from "../core/boss/boss.ts";
import { BOSS_DESIGN_SCALE, IMPACT_ANIMATION } from "../core/boss/animation.ts";
import { VIEW } from "../core/constants.ts";
import { DESIGN_HEIGHT, DESIGN_WIDTH } from "./artwork.ts";
import type { Artwork } from "./artwork.ts";
import type { BossSpriteTransform } from "./bossFx.ts";

function bodyFrame(boss: Boss) {
  const { frame, action } = boss.animation;
  if (action === "hurt") return "hurt";
  if (boss.framesByAction) return action;
  switch (boss.id) {
    case "dandelion": return `idle_${frame}`;
    case "lotus_bell": return action === "wake" ? "awake" : action === "sleep" ? "sleep" : "attack";
    case "conch": return action === "intro" ? "body_idle" : "body_attack";
    case "gloom_cloud": return action;
    case "bubble_whale": return action === "rest" ? "rest" : `move_${frame - 1}`;
    case "hourglass_camel": return `idle_${frame}`;
    default: return `move_${frame % 2}`;
  }
}

function drawPart(ctx: CanvasRenderingContext2D, art: Artwork, sprite: string,
                  x: number, y: number, angle: number, whiten = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  art.sprite(ctx, sprite, 0, 0, undefined, undefined, whiten);
  ctx.restore();
}

function drawAppendages(ctx: CanvasRenderingContext2D, art: Artwork, boss: Boss, x: number, y: number, whiten = false) {
  if (boss.id !== "lotus_bell" && boss.id !== "conch") return;
  // BOSS_ANIM §3. Draw from the original .dat-derived rectangles.
  const centers = boss.appendageBoxes.map(box => ({
    x: (box.x + box.width / 2) * BOSS_DESIGN_SCALE,
    y: (box.y + box.height / 2) * BOSS_DESIGN_SCALE,
  }));
  if (boss.id === "lotus_bell") {
    const rootY = -92 * BOSS_DESIGN_SCALE;
    const distance = (p: { x: number; y: number }) => Math.hypot(p.x, p.y - rootY);
    centers.sort((a, b) => distance(a) - distance(b));
    for (const [i, point] of centers.entries()) {
      const tip = i === centers.length - 1;
      const prior = centers[i - 1] ?? { x: 0, y: rootY };
      const next = centers[i + 1] ?? point;
      const angle = Math.atan2(next.y - prior.y, next.x - prior.x) + Math.PI / 4;
      drawPart(ctx, art, tip ? "boss_lotus_bell_vine_tip" : "boss_lotus_bell_vine_seg",
        x + point.x, y + point.y, angle, whiten);
    }
  } else {
    const shoulder = -40 * BOSS_DESIGN_SCALE;
    for (const palm of centers) {
      const dx = palm.x - shoulder;
      const dy = palm.y - shoulder;
      const angle = Math.atan2(dy, dx);
      const count = Math.ceil(Math.hypot(dx, dy) / (58 * 0.55));
      for (let i = 0; i < count; i++) {
        drawPart(ctx, art, "boss_conch_kelp_seg",
          x + shoulder + dx * i / count, y + shoulder + dy * i / count, angle, whiten);
      }
      drawPart(ctx, art, "boss_conch_hand", x + palm.x, y + palm.y, angle + Math.PI / 2, whiten);
    }
  }
}

export function drawBoss(ctx: CanvasRenderingContext2D, art: Artwork, boss: Boss, camera: number, alpha: number,
                         transform?: BossSpriteTransform) {
  const x = (previous: number, current: number) => (previous + (current - previous) * alpha) * DESIGN_WIDTH / VIEW;
  const y = (previous: number, current: number) =>
    (previous + (current - previous) * alpha - camera) * DESIGN_HEIGHT / VIEW;
  if (!boss.exited) {
    const bx = x(boss.px, boss.x);
    const by = y(boss.py, boss.y);
    if (!transform) {
      art.sprite(ctx, `boss_${boss.id}_${bodyFrame(boss)}`, bx, by, undefined, undefined, boss.flashing);
      drawAppendages(ctx, art, boss, bx, by);
    } else if (transform.alpha > 0 && transform.scale > 0) {
      const whiten = boss.flashing || transform.whiten;
      ctx.save();
      ctx.translate(bx + transform.dx, by + transform.dy);
      if (transform.angle) ctx.rotate(transform.angle);
      if (transform.scale !== 1) ctx.scale(transform.scale, transform.scale);
      if (transform.alpha < 1) ctx.globalAlpha *= transform.alpha;
      art.sprite(ctx, `boss_${boss.id}_${bodyFrame(boss)}`, 0, 0, undefined, undefined, whiten);
      drawAppendages(ctx, art, boss, 0, 0, whiten);
      ctx.restore();
    }
  }
  for (const shot of boss.projectiles) {
    art.sprite(ctx, `boss_shot_${shot.kind}_${shot.frame}`, x(shot.px, shot.x), y(shot.py, shot.y));
  }
  for (const impact of boss.impacts) {
    const frame = Math.floor(impact.age / IMPACT_ANIMATION.ticks_per_frame);
    art.sprite(ctx, `fx_boss_impact_${frame}`, x(impact.x, impact.x), y(impact.y, impact.y));
  }
}

export function drawBossHealth(ctx: CanvasRenderingContext2D, art: Artwork, boss: Boss, ratio?: number) {
  const x = DESIGN_WIDTH / 2;
  const y = 140;
  const scale = 0.76;
  const prefix = boss.hudPrefix ?? "ui_boss_hp";
  art.sprite(ctx, `${prefix}_track`, x, y, 410 * scale, 125 * scale, boss.flashing);
  art.sprite(ctx, `${prefix}_icon`, x - 195 * scale, y, 61 * scale, 45 * scale, boss.flashing);
  const fill = ratio === undefined ? (boss.maxHp > 0 ? boss.hp / boss.maxHp : 0) : Math.max(0, Math.min(1, ratio));
  if (fill <= 0) return;
  const start = x - 178 * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(start, y - 22 * scale, 356 * scale * fill, 44 * scale);
  ctx.clip();
  art.sprite(ctx, `${prefix}_fill`, start, y, 356 * scale, 44 * scale, boss.flashing);
  ctx.restore();
}
