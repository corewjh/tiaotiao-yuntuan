import type { Boss } from "../core/boss/boss.ts";
import { ThunderCloud } from "../core/boss/thunderCloud.ts";
import { BOSS_DESIGN_SCALE, IMPACT_ANIMATION } from "../core/boss/animation.ts";
import { VIEW } from "../core/constants.ts";
import { DESIGN_HEIGHT, DESIGN_WIDTH } from "./artwork.ts";
import type { Artwork } from "./artwork.ts";

function bodyFrame(boss: Boss) {
  const { frame, action } = boss.animation;
  if (action === "hurt") return "hurt";
  switch (boss.id) {
    case "dandelion": return `idle_${frame}`;
    case "lotus_bell": return action === "wake" ? "awake" : action === "sleep" ? "sleep" : "attack";
    case "conch": return action === "intro" ? "body_idle" : "body_attack";
    case "gloom_cloud":
    case "thunder_cloud": return action;
    case "bubble_whale": return action === "rest" ? "rest" : `move_${frame - 1}`;
    case "hourglass_camel": return `idle_${frame}`;
    default: return `move_${frame % 2}`;
  }
}

function drawPart(ctx: CanvasRenderingContext2D, art: Artwork, sprite: string,
                  x: number, y: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  art.sprite(ctx, sprite, 0, 0);
  ctx.restore();
}

function drawAppendages(ctx: CanvasRenderingContext2D, art: Artwork, boss: Boss, x: number, y: number) {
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
        x + point.x, y + point.y, angle);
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
          x + shoulder + dx * i / count, y + shoulder + dy * i / count, angle);
      }
      drawPart(ctx, art, "boss_conch_hand", x + palm.x, y + palm.y, angle + Math.PI / 2);
    }
  }
}

export function drawBoss(ctx: CanvasRenderingContext2D, art: Artwork, boss: Boss, camera: number, alpha: number) {
  const x = (previous: number, current: number) => (previous + (current - previous) * alpha) * DESIGN_WIDTH / VIEW;
  const y = (previous: number, current: number) =>
    (previous + (current - previous) * alpha - camera) * DESIGN_HEIGHT / VIEW;
  if (!boss.exited) {
    const bx = x(boss.px, boss.x);
    const by = y(boss.py, boss.y);
    if (boss instanceof ThunderCloud && boss.rainWarning) {
      ctx.save();
      ctx.strokeStyle = "#5370af";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(bx - 15, by + 20);
      ctx.lineTo(bx, by + 36);
      ctx.lineTo(bx + 15, by + 20);
      ctx.stroke();
      ctx.restore();
    }
    art.sprite(ctx, `boss_${boss.id}_${bodyFrame(boss)}`, bx, by, undefined, undefined, boss.flashing);
    drawAppendages(ctx, art, boss, bx, by);
  }
  for (const shot of boss.projectiles) {
    const sx = x(shot.px, shot.x), sy = y(shot.py, shot.y);
    if (shot.kind === "raindrop" || shot.kind === "whirlwind") {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      if (shot.kind === "raindrop") {
        ctx.moveTo(0, -31);
        ctx.bezierCurveTo(-8, -14, -32, 8, -14, 22);
        ctx.bezierCurveTo(2, 38, 37, 19, 12, -11);
        ctx.closePath();
        ctx.fillStyle = "#76cde9";
        ctx.fill();
      } else {
        ctx.moveTo(-24, -25);
        ctx.bezierCurveTo(52, -33, 54, -9, -20, -5);
        ctx.bezierCurveTo(-45, 2, -16, 16, 17, 12);
        ctx.quadraticCurveTo(29, 25, -6, 28);
      }
      ctx.lineCap = "round";
      ctx.lineWidth = 6;
      ctx.strokeStyle = shot.kind === "raindrop" ? "#25477b" : "#4c5399";
      ctx.stroke();
      ctx.restore();
    } else art.sprite(ctx, `boss_shot_${shot.kind}_${shot.frame}`, sx, sy);
  }
  for (const impact of boss.impacts) {
    const frame = Math.floor(impact.age / IMPACT_ANIMATION.ticks_per_frame);
    art.sprite(ctx, `fx_boss_impact_${frame}`, x(impact.x, impact.x), y(impact.y, impact.y));
  }
}

export function drawBossHealth(ctx: CanvasRenderingContext2D, art: Artwork, boss: Boss) {
  const x = DESIGN_WIDTH / 2;
  const y = 140;
  if (boss.id === "thunder_cloud") {
    ctx.fillStyle = "rgba(31,33,79,0.9)";
    ctx.fillRect(x - 152, y - 30, 304, 60);
    ctx.fillStyle = "#ffd766";
    ctx.fillRect(x - 140, y + 5, 280 * boss.hp / boss.maxHp, 12);
    ctx.font = "bold 23px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.fillText("雷雨云精", x, y - 11);
    return;
  }
  const scale = 0.76;
  art.sprite(ctx, "ui_boss_hp_track", x, y, 410 * scale, 125 * scale, boss.flashing);
  art.sprite(ctx, "ui_boss_hp_icon", x - 195 * scale, y, 61 * scale, 45 * scale, boss.flashing);
  if (boss.hp === 0) return;
  const start = x - 178 * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(start, y - 22 * scale, 356 * scale * boss.hp / boss.maxHp, 44 * scale);
  ctx.clip();
  art.sprite(ctx, "ui_boss_hp_fill", start, y, 356 * scale, 44 * scale, boss.flashing);
  ctx.restore();
}
