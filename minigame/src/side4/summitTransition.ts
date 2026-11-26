// M3.6 Chunk 60 + M3.6f Chunk 71: Summit musical-staff-line zoom-out transition for Cloud Song (lives exclusively in subpkg_side4).
// Zooms out (0.30 s) to show the full climbed path, connects the clouds corresponding to collected PhraseCard notes
// in captured card order — each card at its own mood's eighth-note tempo & register, with a 1-beat silent gap
// (no pad) between adjacent cards of different moods — finishes with the last card mood's 4-note intro motif,
// falls back to the last 16 recorded notes at active mood tempo when zero cards were collected, hides HUD,
// always displays semi-transparent "点击跳过" at the bottom clear of staff lines, and immediately stops audio on skip.
// All numeric constants are design proposals: TODO(verify).
import { OBJECT, VIEW } from "../core/constants.ts";
import type { Settlement, World } from "../core/types.ts";
import {
  ACCENT_DB, CARD_MOOD_GAP_BEATS, midiForDegreeInMood, MOOD_MUSIC_PROFILE, museColorForMidi, MUSIC_BOX_LIVE_MASTER_DB,
} from "../music/index.ts";
import type {
  CloudMusicPlayer, CloudSongMoodId, LevelMusicProfile, MusicBoxCloudKind,
  MusicBoxRecordedNote, PhraseCard,
} from "../music/index.ts";

const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;

/** M3.6f Chunk 71: Transition timing & display constants (no duration compression / >32 speedup). TODO(verify) */
export const SUMMIT_ZOOM_IN_SEC = 0.30;
export const SUMMIT_INTRO_TAIL_SEC = 0.30;
export const SUMMIT_FALLBACK_MAX_NOTES = 16;
export const SUMMIT_SKIP_HINT_TEXT = "点击跳过";
export const SUMMIT_SKIP_HINT_Y = DESIGN_HEIGHT - 44; // 980 px, well below bottom staff line (780 px)

export interface SummitCloudNode {
  readonly x: number;
  readonly y: number;
  readonly midi: number;
  readonly color: string;
  readonly cloudKind: MusicBoxCloudKind;
}

export interface SummitScheduledNode extends SummitCloudNode {
  readonly timeSec: number;
  readonly moodId: CloudSongMoodId;
  readonly cardIndex: number;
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

export interface SummitTransitionSchedule {
  readonly nodes: readonly SummitScheduledNode[];
  readonly endingMoodId: CloudSongMoodId;
  readonly moodGapCount: number;
  readonly usedFallback: boolean;
  readonly zoomInSec: number;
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
  readonly moodGapCount: number;
  readonly usedFallback: boolean;
  readonly endingMoodId: CloudSongMoodId | null;
}

/**
 * M3.6f Chunk 71: Computes natural (uncompressed) single-mood transition timing at uniform eighth-note tempo.
 * No [2.05 s, 3.95 s] clamping and no >32 note speedup. TODO(verify)
 */
export function computeSummitTransitionTiming(
  nodeCount: number,
  profile: LevelMusicProfile,
): SummitTransitionTiming {
  const n = Math.max(0, Math.floor(nodeCount));
  const stepSec = profile.eighthSec;
  const introStepSec = profile.eighthSec;
  const introCount = profile.introMotif.length;
  const introTotalSec = Math.max(0, introCount - 1) * introStepSec + SUMMIT_INTRO_TAIL_SEC;
  const notesDurationSec = n * stepSec;
  const introStartSec = SUMMIT_ZOOM_IN_SEC + notesDurationSec;
  const totalSec = introStartSec + introTotalSec;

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

/**
 * M3.6f Chunk 71: Builds the complete summit transition note schedule.
 * - With phrase cards: plays ONLY the notes inside collected cards in captured order; each card uses its own
 *   mood's eighth-note tempo and registerMidis; inserts 1 beat of silence (no pad) between adjacent cards with
 *   different moods; ends with the LAST card mood's 4-note intro motif.
 * - Without phrase cards: falls back to the last 16 recorded notes at activeProfile's eighth-note tempo,
 *   ending with activeProfile's 4-note intro motif.
 */
export function buildSummitTransitionSchedule(
  cards: readonly PhraseCard[],
  recordedNotes: readonly MusicBoxRecordedNote[],
  activeProfile: LevelMusicProfile,
  startY = 2287,
  goalY = 0,
): SummitTransitionSchedule {
  const nonEmptyCards = cards.filter(c => c.notes.length > 0);
  const nodes: SummitScheduledNode[] = [];
  let cursorSec = SUMMIT_ZOOM_IN_SEC;
  let moodGapCount = 0;
  let endingProfile: LevelMusicProfile = activeProfile;
  const usedFallback = nonEmptyCards.length === 0;

  if (!usedFallback) {
    const totalCount = nonEmptyCards.reduce((sum, c) => sum + c.notes.length, 0);
    let noteCursor = 0;
    for (let c = 0; c < nonEmptyCards.length; c++) {
      const card = nonEmptyCards[c];
      const cardProfile = MOOD_MUSIC_PROFILE[card.moodId];
      if (CARD_MOOD_GAP_BEATS > 0 && c > 0 && card.moodId !== nonEmptyCards[c - 1].moodId) {
        // 1 beat of silence in the incoming mood (no pad sound). TODO(verify)
        cursorSec += cardProfile.beatSec * CARD_MOOD_GAP_BEATS;
        moodGapCount++;
      }
      for (const note of card.notes) {
        const midi = midiForDegreeInMood(note.degree, cardProfile);
        const color = museColorForMidi(midi, cardProfile).hex;
        const frac = totalCount > 1 ? noteCursor / (totalCount - 1) : 0.5;
        const fallbackY = startY - frac * (startY - goalY);
        nodes.push({
          x: note.cloudX ?? VIEW / 2,
          y: note.cloudY ?? fallbackY,
          midi,
          color,
          cloudKind: note.cloudKind,
          moodId: card.moodId,
          timeSec: cursorSec,
          cardIndex: c,
        });
        cursorSec += cardProfile.eighthSec;
        noteCursor++;
      }
    }
    endingProfile = MOOD_MUSIC_PROFILE[nonEmptyCards[nonEmptyCards.length - 1].moodId];
  } else {
    const slice = recordedNotes.length > SUMMIT_FALLBACK_MAX_NOTES
      ? recordedNotes.slice(recordedNotes.length - SUMMIT_FALLBACK_MAX_NOTES)
      : recordedNotes;
    const totalCount = slice.length;
    for (let i = 0; i < totalCount; i++) {
      const rec = slice[i];
      const color = museColorForMidi(rec.midi, activeProfile).hex;
      const frac = totalCount > 1 ? i / (totalCount - 1) : 0.5;
      const fallbackY = startY - frac * (startY - goalY);
      nodes.push({
        x: rec.cloudX ?? VIEW / 2,
        y: rec.cloudY ?? fallbackY,
        midi: rec.midi,
        color,
        cloudKind: rec.cloudKind,
        moodId: activeProfile.moodId,
        timeSec: cursorSec,
        cardIndex: -1,
      });
      cursorSec += activeProfile.eighthSec;
    }
  }

  const introStartSec = cursorSec;
  const introStepSec = endingProfile.eighthSec;
  const introCount = endingProfile.introMotif.length;
  const introTotalSec = Math.max(0, introCount - 1) * introStepSec + SUMMIT_INTRO_TAIL_SEC;
  const totalSec = introStartSec + introTotalSec;

  return {
    nodes,
    endingMoodId: endingProfile.moodId,
    moodGapCount,
    usedFallback,
    zoomInSec: SUMMIT_ZOOM_IN_SEC,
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

  private schedule: SummitTransitionSchedule | null = null;
  private endingProfile: LevelMusicProfile | null = null;
  private startY = 0;
  private goalY = 0;

  reset() {
    this.active = false;
    this.finished = false;
    this.skipped = false;
    this.elapsedSec = 0;
    this.litCount = 0;
    this.introPlayedCount = 0;
    this.schedule = null;
    this.endingProfile = null;
  }

  start(
    cards: readonly PhraseCard[],
    recordedNotes: readonly MusicBoxRecordedNote[],
    activeProfile: LevelMusicProfile,
    startY: number,
    goalY: number,
    player: CloudMusicPlayer,
  ) {
    this.startY = startY;
    this.goalY = goalY;
    this.schedule = buildSummitTransitionSchedule(cards, recordedNotes, activeProfile, startY, goalY);
    this.endingProfile = MOOD_MUSIC_PROFILE[this.schedule.endingMoodId];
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
    const sched = this.schedule;
    return {
      active: this.active,
      finished: this.finished,
      skipped: this.skipped,
      elapsedSec: this.elapsedSec,
      totalSec: sched?.totalSec ?? 0,
      litCount: this.litCount,
      introPlayedCount: this.introPlayedCount,
      nodeCount: sched?.nodes.length ?? 0,
      stepSec: sched?.introStepSec ?? 0,
      moodGapCount: sched?.moodGapCount ?? 0,
      usedFallback: sched?.usedFallback ?? false,
      endingMoodId: sched?.endingMoodId ?? null,
    };
  }

  private completeWorld(world: World) {
    this.active = false;
    this.finished = true;
    world.result = "clear";
    world.settlement = emptyCreativeSettlement();
  }

  step(world: World, elapsedMs: number, player: CloudMusicPlayer) {
    if (!this.active || !this.schedule || !this.endingProfile) return;
    if (world.paused) return;

    this.elapsedSec += Math.max(0, elapsedMs) / 1000;
    const sched = this.schedule;
    const endingProfile = this.endingProfile;

    // Light up scheduled clouds sequentially at each card's own mood tempo (independent of music/BGM switches)
    while (
      this.litCount < sched.nodes.length
      && this.elapsedSec >= sched.nodes[this.litCount].timeSec - 1e-9
    ) {
      const node = sched.nodes[this.litCount];
      this.litCount++;
      player.playNote({
        midi: node.midi,
        db: node.cloudKind === "vanish" ? -3 : 0,
        reverb: true,
      });
    }

    // Play the last card mood's 4-note intro motif after the last cloud lights up
    while (
      this.introPlayedCount < endingProfile.introMotif.length
      && this.elapsedSec >= sched.introStartSec + this.introPlayedCount * sched.introStepSec - 1e-9
    ) {
      const midi = endingProfile.introMotif[this.introPlayedCount];
      const isFirst = this.introPlayedCount === 0;
      this.introPlayedCount++;
      player.playNote({
        midi,
        db: isFirst ? ACCENT_DB : 0,
        reverb: true,
      });
    }

    if (this.elapsedSec >= sched.totalSec - 1e-9) {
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
    if (!this.active || !this.schedule || !this.endingProfile) return;

    const sched = this.schedule;
    const nodes = sched.nodes;
    const lit = this.litCount;
    const displayProfile = this.introPlayedCount > 0
      ? this.endingProfile
      : (lit > 0
        ? MOOD_MUSIC_PROFILE[nodes[lit - 1].moodId]
        : (nodes.length > 0 ? MOOD_MUSIC_PROFILE[nodes[0].moodId] : this.endingProfile));

    const zoomT = Math.min(1, this.elapsedSec / Math.max(0.05, sched.zoomInSec));
    const ease = 1 - (1 - zoomT) * (1 - zoomT);

    // Full-canvas twilight veil so the zoomed-out glowing musical staff line stands out cleanly
    ctx.save();
    ctx.fillStyle = `rgba(19, 25, 62, ${(0.78 * ease).toFixed(3)})`;
    ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);

    // 5 subtle musical staff lines across the center canvas (y = 220..780)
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

    // Glowing musical staff line connecting lit stepped clouds in card / fallback playback order
    if (lit >= 2) {
      const introGlow = this.introPlayedCount > 0 ? 1 : 0;
      ctx.save();
      ctx.strokeStyle = introGlow ? "#ffe48f" : displayProfile.moodColor;
      ctx.globalAlpha = introGlow ? 0.58 : 0.42;
      ctx.lineWidth = introGlow ? 14 : 10;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i < lit; i++) {
        const px = mapX(nodes[i].x);
        const py = mapY(nodes[i].y);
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
      const node = nodes[i];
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

    // Mood header & always-visible semi-transparent bottom skip hint (zero HUD metrics, clear of staff lines)
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      this.introPlayedCount > 0 ? `${displayProfile.moodName} · 成曲完成` : `${displayProfile.moodName} · 连缀乐谱`,
      DESIGN_WIDTH / 2,
      64,
    );

    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.font = "22px sans-serif";
    ctx.fillText(SUMMIT_SKIP_HINT_TEXT, DESIGN_WIDTH / 2, SUMMIT_SKIP_HINT_Y);

    ctx.restore();
  }
}
