// M3.14 dual-tier skin gameplay VFX (bundled in subpkg_skins, 0 B main-bundle cost).
import { SKIN_SKILLS, VIEW } from "../core/constants.ts";
import { playerBox } from "../core/player.ts";
import type { World } from "../core/types.ts";
import { drawSleepShield } from "./accessories.ts";

const SX = 768 / VIEW;
const SY = 1024 / VIEW;

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawSkinFx(ctx: CanvasRenderingContext2D, world: Readonly<World>, x: number, y: number,
                           dir: -1 | 1, camera: number, _alpha: number) {
  const p = world.player;
  if (p.state === "dead") return;
  const tick = world.tick;
  const cy = y - 48 * dir;

  // 1. Mint Pajamas sleep shield (bubble around player + HUD leaf badge).
  if (p.sleepShield) drawSleepShield(ctx, x, y, dir, tick);

  // 2. Stardust Mage 「星辉延光」: rotating violet-gold rune ring + orbiting stars while invincible.
  if (p.skin === "skin-white-mage" && p.invincible > 0) {
    ctx.save();
    ctx.translate(x, cy);
    ctx.rotate(tick * 0.10);
    ctx.strokeStyle = "rgba(182, 134, 255, 0.72)";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const a = tick * 0.08 + i * (Math.PI * 2 / 3);
      starPath(ctx, Math.cos(a) * 56, Math.sin(a) * 56, 10, a);
      ctx.fillStyle = i % 2 === 0 ? "#ffe978" : "#d8b4ff";
      ctx.strokeStyle = "#3a3276";
      ctx.lineWidth = 1.8;
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Milk-Tea Cozy invincible slow-time warm aura.
  if (p.skin === "skin-lazy-milk" && p.invincible > 0) {
    const pulse = 58 + Math.sin(tick * 0.25) * 6;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, cy, pulse, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(240, 192, 128, 0.55)";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // 4. Mecha Chick passive electromagnetic boost aura & invincible twin orbital spheres.
  if (p.skin === "skin-egg-mecha") {
    if (p.state === "boost") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, cy, SKIN_SKILLS.mechaAuraRadius * SX, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(104, 232, 255, 0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(88, 224, 255, 0.85)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    if (p.invincible > 0) {
      const baseAngle = p.orbitAngle ?? tick * SKIN_SKILLS.mechaOrbitSpeed;
      const bodyCy = (p.y - (playerBox(p).height / 2) * dir - camera) * SY;
      const rx = SKIN_SKILLS.mechaOrbitRadius * SX;
      const ry = SKIN_SKILLS.mechaOrbitRadius * SY;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, bodyCy, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(102, 232, 255, 0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let i = 0; i < 2; i++) {
        const a = baseAngle + i * Math.PI;
        const ox = x + Math.cos(a) * rx;
        const oy = bodyCy + Math.sin(a) * ry;
        ctx.beginPath();
        ctx.arc(ox, oy, 16, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(120, 240, 255, 0.35)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ox, oy, 10, 0, Math.PI * 2);
        ctx.fillStyle = "#e8ffff";
        ctx.strokeStyle = "#2684b8";
        ctx.lineWidth = 2.5;
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 5. Event-driven burst FX (shockwave, mage blast, grape ripple, ninja sakura afterimage, pilot wind, peach pop).
  const fxList = p.skinFx;
  if (!fxList || !fxList.length) return;
  for (const fx of fxList) {
    const t = fx.age / 14;
    const alpha = Math.max(0, 1 - t);
    const fxX = fx.x * SX;
    const fxY = (fx.y - camera) * SY;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (fx.kind === "shockwave") {
      ctx.beginPath();
      ctx.ellipse(fxX, fxY, 44 + t * 145, 16 + t * 44, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#b586ff";
      ctx.lineWidth = 5 * (1 - t * 0.5);
      ctx.stroke();
    } else if (fx.kind === "grape_ripple") {
      ctx.beginPath();
      ctx.ellipse(fxX, fxY, 26 + t * 62, 10 + t * 20, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#d5a6ff";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (fx.kind === "mage_blast" || fx.kind === "mage_aura") {
      ctx.beginPath();
      ctx.arc(fxX, fxY, 24 + t * 100, 0, Math.PI * 2);
      ctx.strokeStyle = fx.kind === "mage_aura" ? "#ffe375" : "#9ba7ff";
      ctx.lineWidth = 4;
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + t * 1.4;
        const r = 18 + t * 72;
        starPath(ctx, fxX + Math.cos(a) * r, fxY + Math.sin(a) * r, 9 * (1 - t * 0.4), a);
        ctx.fillStyle = "#fff19b";
        ctx.fill();
      }
    } else if (fx.kind === "ninja_afterimage") {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + fx.age * 0.25;
        const px = fxX + Math.cos(a) * (14 + t * 34);
        const py = fxY - 36 * dir + Math.sin(a) * (14 + t * 26);
        ctx.beginPath();
        ctx.ellipse(px, py, 8, 5, a, 0, Math.PI * 2);
        ctx.fillStyle = "#ffb5d2";
        ctx.fill();
      }
    } else if (fx.kind === "pilot_wind") {
      ctx.strokeStyle = "#92e4ff";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(fxX - p.facing * 12, fxY - 40 * dir);
      ctx.lineTo(fxX - p.facing * (54 + t * 48), fxY - 26 * dir);
      ctx.stroke();
    } else if (fx.kind === "peach_pop") {
      ctx.beginPath();
      ctx.arc(fxX, fxY - 28 * dir, 14 + t * 38, 0, Math.PI * 2);
      ctx.strokeStyle = "#ff9bb5";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }
}
