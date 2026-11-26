// M3.6 Chunk 60: Summit musical-staff-line zoom-out transition for Cloud Song (lives exclusively in subpkg_side4).
// Zooms out to show the full climbed path, connects stepped clouds with a glowing musical staff line,
// plays each lit cloud's note at the active mood's tempo (speeding up proportionally above 32 notes so total <= 4 s),
// finishes with the mood's 4-note intro motif, hides HUD, ignores music/BGM switches, and skips cleanly on tap.
// All numeric constants are design proposals: TODO(verify).
import { OBJECT, VIEW } from "../core/constants.ts";
import type { Settlement, World } from "../core/types.ts";
import { ACCENT_DB, MUSIC_BOX_LIVE_MASTER_DB } from "../music/index.ts";
import type { CloudMusicPlayer, LevelMusicProfile, MusicBoxCloudKind } from "../music/index.ts";

const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;

/** Transition timing bounds & speed-up threshold (strictly 2-4 s total). TODO(verify) */
export const SUMMIT_MIN_DURATION_SEC = 2.05;
export const SUMMIT_MAX_DURATION_SEC = 3.95;
export const SUMMIT_ZOOM_IN_SEC = 0.30;
export const SUMMIT_INTRO_TAIL_SEC = 0.30;
export const SUMMIT_SPEEDUP_THRESHOLD = 32;

export interface SummitCloudNode {
  readonly x: number;
  readonly y: number;
  readonly midi: number;
  readonly color: string;
  readonly cloudKind: MusicBoxCloudKind;
}

export interface SummitTransitionTiming {
  readonly nodeCount: number;
  readonly zoomInSec: number;
  readonly stepSec: number;
  readonly notesDurationSec: number;
  readonly introStartSec: number;
  readonly introStepSec: number;
  readonly introTotalSec: number;
  readonly totalSec: number;
}

export interface SummitTransitionSnapshot {
  readonly active: boolean;
  readonly finished: boolean;
  readonly skipped: boolean;
  readonly elapsedSec: number;
  readonly totalSec: number;
  readonly litCount: number;
  readonly introPlayedCount: number;
  readonly nodeCount: number;
  readonly stepSec: number;
}

/**
 * Computes deterministic transition timing strictly within [2.05 s, 3.95 s] (2-4 s, TODO(verify)).
 * Uses the active mood's tempo (sixteenthSec / eighthSec) and scales stepSec proportionally
 * whenever nodeCount > 32 so total duration never exceeds 4.0 s.
 */
export function computeSummitTransitionTiming(
  nodeCount: number,
  profile: LevelMusicProfile,
): SummitTransitionTiming {
  const n = Math.max(0, Math.floor(nodeCount));
  const introStepSec = profile.eighthSec * 0.55;
  const introCount = profile.introMotif.length;
  const introTotalSec = Math.max(0, introCount - 1) * introStepSec + SUMMIT_INTRO_TAIL_SEC;
  const maxNotesWindowSec = Math.max(0.2, SUMMIT_MAX_DURATION_SEC - SUMMIT_ZOOM_IN_SEC - introTotalSec);

  const baseStepSec = profile.sixteenthSec * 0.62;
  let stepSec = 0;
  if (n > 0) {
    const rawStep = n > SUMMIT_SPEEDUP_THRESHOLD
      ? baseStepSec * (SUMMIT_SPEEDUP_THRESHOLD / n)
      : baseStepSec;
    stepSec = Math.min(rawStep, maxNotesWindowSec / n);
  }
  const notesDurationSec = n * stepSec;
  const introStartSec = SUMMIT_ZOOM_IN_SEC + notesDurationSec;
  const rawTotalSec = introStartSec + introTotalSec;
  const totalSec = Math.max(SUMMIT_MIN_DURATION_SEC, Math.min(SUMMIT_MAX_DURATION_SEC, rawTotalSec));

  return {
    nodeCount: n,
    zoomInSec: SUMMIT_ZOOM_IN_SEC,
    stepSec,
    notesDurationSec,
    introStartSec,
    introStepSec,
    introTotalSec,
    totalSec,
  };
}

function emptyCreativeSettlement(): Settlement {
  return {
    processScore: 0,
    medals: 0,
    timeBonus: 0,
    total: 0,
    collectionComplete: false,
    crowns: 0,
    crownTimeSeconds: 0,
    crownRevealTicks: 0,
    shownMedals: 0,
    shownTimeBonus: 0,
  };
}

export class SummitTransitionController {
  active = false;
  finished = false;
  skipped = false;
  elapsedSec = 0;
  litCount = 0;
  introPlayedCount = 0;

  private nodes: readonly SummitCloudNode[] = [];
  private profile: LevelMusicProfile | null = null;
  private timing: SummitTransitionTiming | null = null;
  private startY = 0;
  private goalY = 0;

  reset() {
    this.active = false;
    this.finished = false;
    this.skipped = false;
    this.elapsedSec = 0;
    this.litCount = 0;
    this.introPlayedCount = 0;
    this.nodes = [];
    this.profile = null;
    this.timing = null;
  }

  start(
    nodes: readonly SummitCloudNode[],
    profile: LevelMusicProfile,
    startY: number,
    goalY: number,
    player: CloudMusicPlayer,
  ) {
    this.nodes = nodes.slice();
    this.profile = profile;
    this.startY = startY;
    this.goalY = goalY;
    this.timing = computeSummitTransitionTiming(this.nodes.length, profile);
    this.active = true;
    this.finished = false;
    this.skipped = false;
    this.elapsedSec = 0;
    this.litCount = 0;
    this.introPlayedCount = 0;

    player.setDronePad(false);
    player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
  }

  snapshot(): SummitTransitionSnapshot {
    return {
      active: this.active,
      finished: this.finished,
      skipped: this.skipped,
      elapsedSec: this.elapsedSec,
      totalSec: this.timing?.totalSec ?? 0,
      litCount: this.litCount,
      introPlayedCount: this.introPlayedCount,
      nodeCount: this.nodes.length,
      stepSec: this.timing?.stepSec ?? 0,
    };
  }

  private completeWorld(world: World) {
    this.active = false;
    this.finished = true;
    world.result = "clear";
    world.settlement = emptyCreativeSettlement();
  }

  step(world: World, elapsedMs: number, player: CloudMusicPlayer) {
    if (!this.active || !this.timing || !this.profile) return;
    if (world.paused) return;

    this.elapsedSec += Math.max(0, elapsedMs) / 1000;
    const timing = this.timing;
    const profile = this.profile;

    // Light up stepped clouds sequentially at mood tempo (independent of music/BGM switches)
    while (
      this.litCount < this.nodes.length
      && this.elapsedSec >= timing.zoomInSec + this.litCount * timing.stepSec - 1e-9
    ) {
      const node = this.nodes[this.litCount];
      this.litCount++;
      player.playNote({
        midi: node.midi,
        db: node.cloudKind === "vanish" ? -3 : 0,
        reverb: true,
      });
    }

    // Play the mood's 4-note intro motif after the last cloud lights up
    while (
      this.introPlayedCount < profile.introMotif.length
      && this.elapsedSec >= timing.introStartSec + this.introPlayedCount * timing.introStepSec - 1e-9
    ) {
      const midi = profile.introMotif[this.introPlayedCount];
      const isFirst = this.introPlayedCount === 0;
      this.introPlayedCount++;
      player.playNote({
        midi,
        db: isFirst ? ACCENT_DB : 0,
        reverb: true,
      });
    }

    if (this.elapsedSec >= timing.totalSec - 1e-9) {
      this.completeWorld(world);
    }
  }

  skip(world: World, player: CloudMusicPlayer) {
    if (!this.active) return;
    this.skipped = true;
    player.stopAll();
    this.completeWorld(world);
  }

  draw(ctx: CanvasRenderingContext2D, world: Readonly<World>) {
    if (!this.active || !this.timing || !this.profile) return;

    const timing = this.timing;
    const profile = this.profile;
    const zoomT = Math.min(1, this.elapsedSec / Math.max(0.05, timing.zoomInSec));
    const ease = 1 - (1 - zoomT) * (1 - zoomT);

    // Full-canvas twilight veil so the zoomed-out glowing musical staff line stands out cleanly
    ctx.save();
    ctx.fillStyle = `rgba(19, 25, 62, ${(0.78 * ease).toFixed(3)})`;
    ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    // 5 subtle musical staff lines across the center canvas
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.16 * ease).toFixed(3)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const sy = 220 + i * 140;
      ctx.beginPath();
      ctx.moveTo(40, sy);
      ctx.lineTo(DESIGN_WIDTH - 40, sy);
      ctx.stroke();
    }

    // Map world coordinates [0..VIEW] x [goalY-12 .. startY+12] into zoomed-out design frame
    const padX = 64;
    const padTop = 128;
    const padBottom = 136;
    const mapX = (wx: number) => padX + (wx / VIEW) * (DESIGN_WIDTH - padX * 2);
    const spanY = Math.max(120, this.startY - this.goalY + 24);
    const mapY = (wy: number) => padTop + ((wy - (this.goalY - 12)) / spanY) * (DESIGN_HEIGHT - padTop - padBottom);

    // Draw all stage clouds subtly in the zoomed-out panorama
    ctx.fillStyle = `rgba(220, 236, 255, ${(0.22 * ease).toFixed(3)})`;
    for (const obj of world.objects) {
      if (obj.type !== OBJECT.platform && obj.type !== OBJECT.vanish && obj.type !== OBJECT.spring) continue;
      const cx = mapX(obj.x + 12);
      const cy = mapY(obj.y + 4);
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing musical staff line connecting lit stepped clouds in exact recording order
    const lit = this.litCount;
    if (lit >= 2) {
      const introGlow = this.introPlayedCount > 0 ? 1 : 0;
      // Outer soft glow beam
      ctx.save();
      ctx.strokeStyle = introGlow ? "#ffe48f" : profile.moodColor;
      ctx.globalAlpha = introGlow ? 0.58 : 0.42;
      ctx.lineWidth = introGlow ? 14 : 10;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i < lit; i++) {
        const px = mapX(this.nodes[i].x);
        const py = mapY(this.nodes[i].y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Inner bright core line
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    // Lit cloud nodes in their degree color with pulsing highlight on the newest node
    for (let i = 0; i < lit; i++) {
      const node = this.nodes[i];
      const px = mapX(node.x);
      const py = mapY(node.y);
      const isLatest = i === lit - 1;

      ctx.save();
      ctx.fillStyle = node.color;
      ctx.globalAlpha = isLatest ? 0.45 : 0.28;
      ctx.beginPath();
      ctx.arc(px, py, isLatest ? 20 : 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(px, py, isLatest ? 10 : 6.5, 0, Math.PI * 2);
      ctx.fill();

      if (isLatest) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Mood header & bottom skip hint (zero HUD metrics)
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      this.introPlayedCount > 0 ? `${profile.moodName} · 成曲完成` : `${profile.moodName} · 连缀乐谱`,
      DESIGN_WIDTH / 2,
      64,
    );

    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.font = "20px sans-serif";
    ctx.fillText("轻触屏幕跳过", DESIGN_WIDTH / 2, DESIGN_HEIGHT - 56);

    ctx.restore();
  }
}
