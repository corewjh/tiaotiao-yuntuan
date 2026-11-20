import type { CharacterId } from "../core/types.ts";
import type { Artwork, Tone } from "./artwork.ts";
import { VICTORY, victoryCloudProgress } from "../scenes/victory.ts";
import type { Victory } from "../scenes/victory.ts";
import { clamp01, DEFAULT_FX_VIEW, drawCloudCurtain, drawConfetti, drawSun, drawVignette,
  easeOutBack, easeOutCubic, fxCount, noise } from "./celebration.ts";
import type { FxViewport } from "./celebration.ts";

// Existing result loop remains until block 4 replaces it. Gentle sway never rotates a full turn.
export function victoryPose(time: number, duration: number) {
  const phase = clamp01(time / duration), airborne = Math.min(1, phase / 0.72);
  const landing = Math.max(0, 1 - Math.abs(phase - 0.76) / 0.1);
  return { lift: Math.sin(airborne * Math.PI) * 110,
    rotation: Math.sin(airborne * Math.PI * 2) * 0.04, sx: 1 + landing * 0.2, sy: 1 - landing * 0.18,
    rising: phase < 0.35 };
}
export function drawVictoryCharacter(ctx: CanvasRenderingContext2D, art: Artwork, character: CharacterId,
                                     time: number, duration: number, x: number, y: number, width: number, liftScale = 1) {
  const pose = victoryPose(time, duration), prefix = character === 0 ? "player" : `p${character}`;
  ctx.save(); ctx.translate(x, y - pose.lift * liftScale - width * 0.55);
  ctx.scale(pose.sx, pose.sy); ctx.rotate(pose.rotation);
  art.sprite(ctx, `${prefix}_${pose.rising ? "rise" : "fall"}_${Math.floor(time / 120) % 2}`, 0, width * 0.55, width);
  ctx.restore();
}

// [本作] TODO(verify): 150 ms crouch, 300 rise, 250 hold, 200 fall, 150 squash recovery.
// M2.8f F7 (plan A, timeline unchanged): after the landing the hero breathes once, then does a small
// 30 px hop so it never stands frozen between the landing (1250 ms) and the cloud (1700 ms).
export const CHEER_IDLE = { breath: 200, crouch: 70, rise: 130, fall: 130, land: 120, hop: 30, sway: 3 } as const;
export function cheerPose(time: number, lift = 90) {
  const t = Math.max(0, time);
  if (t < 150) return { frame: 0, lift: 0, sx: 1, sy: 1 };
  if (t < 450) return { frame: 1, lift: lift * easeOutCubic((t - 150) / 300), sx: 1, sy: 1 };
  if (t < 700) return { frame: 2, lift, sx: 1, sy: 1 };
  if (t < 900) return { frame: 2, lift: lift * (1 - ((t - 700) / 200) ** 2), sx: 1, sy: 1 };
  if (t < 1050) {
    const squash = 1 - clamp01((t - 900) / 150);
    return { frame: 3, lift: 0, sx: 1 + 0.12 * squash, sy: 1 - 0.1 * squash };
  }
  const { breath, crouch, rise, fall, land, hop, sway } = CHEER_IDLE;
  let k = t - 1050;
  if (k < breath) return { frame: 3, lift: Math.sin(k / breath * Math.PI) * sway, sx: 1, sy: 1 };
  k -= breath;
  if (k < crouch) { const d = Math.sin(k / crouch * Math.PI); return { frame: 0, lift: 0, sx: 1 + 0.05 * d, sy: 1 - 0.05 * d }; }
  k -= crouch;
  if (k < rise) return { frame: 1, lift: hop * easeOutCubic(k / rise), sx: 1, sy: 1 };
  k -= rise;
  if (k < fall) return { frame: 2, lift: hop * (1 - (k / fall) ** 2), sx: 1, sy: 1 };
  k -= fall;
  if (k < land) { const squash = 1 - clamp01(k / land); return { frame: 3, lift: 0, sx: 1 + 0.06 * squash, sy: 1 - 0.05 * squash }; }
  k -= land;
  return { frame: 3, lift: Math.sin(k / 650 * Math.PI * 2) * sway, sx: 1, sy: 1 };
}
export function drawCheer(ctx: CanvasRenderingContext2D, art: Artwork, character: CharacterId,
                           pose: ReturnType<typeof cheerPose>, x: number, y: number, width: number) {
  ctx.save(); ctx.globalAlpha = 0.16 * (1 - pose.lift / 180); ctx.fillStyle = "#454c7c";
  ctx.beginPath(); ctx.ellipse(x, y + 2, width * 0.32 * (1 - pose.lift / 230), width * 0.055, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(x, y - pose.lift); ctx.scale(pose.sx, pose.sy);
  art.sprite(ctx, `cheer_${character}_${pose.frame}`, 0, 0, width);
  ctx.restore();
}

// [本作] TODO(verify): M2.8f F3. During the 150 ms crouch the hero glides from its last on-screen
// spot to centre stage, growing from in-game size (112 px visible = 132 px cheer frame) to 200.
export const CHEER_STAGE = { x: 384, y: 650, width: 200, startWidth: 200 * 112 / 170, start: 200, glide: 150 } as const;
export function cheerStage(t: number, from?: { x: number; y: number }) {
  const k = from ? easeOutCubic((t - CHEER_STAGE.start) / CHEER_STAGE.glide) : 1;
  const x0 = from?.x ?? CHEER_STAGE.x, y0 = from?.y ?? CHEER_STAGE.y;
  return { x: x0 + (CHEER_STAGE.x - x0) * k, y: y0 + (CHEER_STAGE.y - y0) * k,
    width: CHEER_STAGE.startWidth + (CHEER_STAGE.width - CHEER_STAGE.startWidth) * k };
}

export interface VictoryStill {
  backdrop(): void;
  player: { x: number; y: number; frame: string; facing: number; invincible: boolean };
}
// [本作] TODO(verify): M2.8f F6 confetti cannons. Strong linear drag (k) bursts each piece to ~90 % of
// its height within ~0.4 s, then it flutters down at a slow terminal speed with a side-to-side sway,
// instead of drifting upward for the whole shot. Cannons sit at the real screen edges.
export const CANNON = { drag: 6, terminal: 150, rise: 560, riseSpread: 300, reach: 260, reachSpread: 260,
  sway: 18, puff: 120, edge: 30, base: 60 } as const;
export function cannonOrigin(side: number, view: FxViewport) {
  return { x: side ? view.x + view.width - CANNON.edge : view.x + CANNON.edge, y: view.y + view.height - CANNON.base };
}
export function cannonPiece(id: number, side: number, seconds: number, view: FxViewport) {
  const s = Math.max(0, seconds), k = CANNON.drag, burst = (1 - Math.exp(-k * s)) / k, scale = view.height / 1024;
  const origin = cannonOrigin(side, view);
  const reach = (CANNON.reach + noise(id) * CANNON.reachSpread) * k;
  const rise = (CANNON.rise + noise(id + 80) * CANNON.riseSpread) * scale * k;
  const terminal = CANNON.terminal * scale * (0.7 + 0.6 * noise(id + 40));
  const sway = Math.sin(s * 2.2 + id) * CANNON.sway * Math.min(1, s * 2);
  return { x: origin.x + (side ? -1 : 1) * reach * burst + sway,
    y: origin.y + terminal * s - (rise + terminal) * burst };
}
export function victoryTitle(cue: Pick<Victory, "boss">) { return cue.boss ? "txt_defeat" : "txt_summit"; }
export function victoryParticleCount(cue: Readonly<Victory>) {
  return (cue.elapsed >= 500 ? fxCount(VICTORY.particles, cue.quality) * 2 : 0)
    + (cue.elapsed >= 350 ? fxCount(VICTORY.stars, cue.quality) : 0)
    + (cue.elapsed >= 1100 && cue.elapsed < 1400 ? 1 : 0)
    + (cue.elapsed >= 500 && cue.elapsed < 500 + CANNON.puff ? 2 : 0);
}

export function drawVictory(ctx: CanvasRenderingContext2D, art: Artwork, cue: Readonly<Victory>, tone: Tone,
                             view: FxViewport = DEFAULT_FX_VIEW, still?: VictoryStill) {
  const t = cue.elapsed, zoom = 1 + (VICTORY.zoom - 1) * easeOutCubic(t / VICTORY.zoomDuration);
  ctx.save(); ctx.beginPath(); ctx.rect(view.x, view.y, view.width, view.height); ctx.clip();
  ctx.save(); ctx.translate(384, 512); ctx.scale(zoom, zoom); ctx.translate(-384, -512);
  if (still) still.backdrop();
  else art.background(ctx, tone, view.x - 48, view.y - 64, view.width + 96, view.height + 128);
  drawVignette(ctx, view, t / 200);
  if (t < 200 && still) {
    const p = still.player;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.facing, 1);
    art.sprite(ctx, p.frame, 0, 0);
    if (p.invincible) art.sprite(ctx, "player_inv", 0, 0);
    ctx.restore();
  } else if (t >= 200) {
    drawSun(ctx, 384, 550, Math.max(0, t - 500), easeOutBack((t - 200) / 300), 1, cue.boss);
    const stage = cheerStage(t, still?.player);
    drawCheer(ctx, art, cue.character, cheerPose(t - 200), stage.x, stage.y, stage.width);
    const dust = (t - 1100) / 300;
    if (dust >= 0 && dust < 1) {
      ctx.save(); ctx.globalAlpha = 1 - dust;
      art.sprite(ctx, "fx_dust", 384, 650, 100 + dust * 80); ctx.restore();
    }
  }
  ctx.restore();

  if (t >= 350) {
    const unfold = clamp01((t - 350) / 350);
    ctx.save(); ctx.translate(384, 260); ctx.scale(easeOutBack(unfold, 1.15), 1);
    art.sprite(ctx, "fx_ribbon", 0, 0, 560); ctx.restore();
    // easeOutBack reaches 60% at ~80 ms; title settles in another 250 ms.
    const title = clamp01((t - 430) / 250);
    ctx.save(); ctx.translate(384, 260); ctx.scale(1.6 - title * 0.6, 1.6 - title * 0.6);
    ctx.globalAlpha = title; art.sprite(ctx, victoryTitle(cue), 0, 0, 360); ctx.restore();
    if (t >= 680 && t < 1030) {
      ctx.save(); ctx.beginPath(); ctx.rect(160, 210, 448, 94); ctx.clip();
      ctx.globalAlpha = 0.32 * Math.sin((t - 680) / 350 * Math.PI); ctx.fillStyle = "#FFFFFF";
      ctx.translate(120 + (t - 680) / 350 * 540, 260); ctx.rotate(-0.3); ctx.fillRect(-14, -56, 28, 112); ctx.restore();
    }
    for (let i = 0; i < fxCount(VICTORY.stars, cue.quality); i++) {
      const angle = i * Math.PI * 2 / fxCount(VICTORY.stars, cue.quality);
      ctx.save(); ctx.globalAlpha = 0.4 + Math.sin(t / 140 + i) * 0.3;
      art.sprite(ctx, "fx_star_0", 384 + Math.cos(angle) * 280, 260 + Math.sin(angle) * 90, 12 + i % 3 * 4); ctx.restore();
    }
  }
  const seconds = (t - 500) / 1000;
  if (seconds >= 0) {
    if (t < 500 + CANNON.puff) for (let side = 0; side < 2; side++) {
      const puff = (t - 500) / CANNON.puff, origin = cannonOrigin(side, view);
      ctx.save(); ctx.globalAlpha = 0.8 * (1 - puff);
      art.sprite(ctx, "fx_dust", origin.x, origin.y - 10, 90 + 70 * puff); ctx.restore();
    }
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < fxCount(VICTORY.particles, cue.quality); i++) {
        const id = i + side * VICTORY.particles, piece = cannonPiece(id, side, seconds, view);
        drawConfetti(ctx, id, piece.x, piece.y, seconds, 0.9);
      }
    }
  }
  drawCloudCurtain(ctx, view, victoryCloudProgress(cue));
  ctx.restore();
}
