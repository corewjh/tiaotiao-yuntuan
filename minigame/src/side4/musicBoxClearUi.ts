// M3.4h Chunk 37: Level 403 compact song panel integrated above the default settlement card (y=207).
// Styled consistently with replay.ts (art.panel ui_panel / ui_btn_primary / ui_btn_secondary, REPLAY_INK).
// Panel 2, dark veil, status/data/climb/sequence rows removed by product decision (DEV_SPEC M3.4h).
// All layout & numeric constants are design proposals: TODO(verify).
import { MUSE_MAX_MIDI_A6, SAMPLE_MIN_MIDI } from "../music/index.ts";
import type { BuiltMusicBoxSong, ReplayPanelArt, ReplayScheduler } from "../music/index.ts";

export interface ClearRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface MusicBoxPlaybackCursor {
  readonly pass: 1 | 2;
  /** Index into song.pass1Notes (0..N-1) currently playing, or -1 during rest/ending. */
  readonly activeIndex: number;
  /** Number of melody notes played in the current pass (0..N). */
  readonly playedCount: number;
  /** Continuous fractional bar index for smooth left-scrolling interpolation. */
  readonly continuousIndex: number;
  readonly inGap: boolean;
  readonly inEnding: boolean;
}

export interface MusicBoxClearUiSnapshot {
  readonly playing: boolean;
  readonly paused: boolean;
  readonly finished: boolean;
  readonly cursor: MusicBoxPlaybackCursor;
  readonly box: ClearRect;
}

/**
 * Compact layout placed above the default settlement card (settlement panel starts at y = 207 in menu.ts / resultCelebration.ts).
 * box bottom = 2 + 200 = 202 (5 px clear above y = 207).
 * Pitch bars map C4 (MIDI 60) -> 25% of available bar height (17 px) linearly to A6 (MIDI 93) -> 100% (68 px).
 * TODO(verify)
 */
export const MUSIC_BOX_CLEAR_UI = {
  box: { x: 61, y: 2, w: 646, h: 200 } as ClearRect,
  pitchStrip: { x: 82, y: 12, w: 604, h: 100 } as ClearRect,
  visibleBarsPerScreen: 9,
  pitchBarAvailH: 68,
  pitchBarMinRatio: 0.25, // C4 = 25% of available height, TODO(verify)
  pitchBarMinH: 17,       // 68 * 0.25
  pitchBarMaxH: 68,       // A6 = 100% of available height, TODO(verify)
  playBar: { x: 194, y: 121, w: 382, h: 8 } as ClearRect,
  progressRowY: 125,
  replayBtn: { x: 174, y: 138, w: 192, h: 56 } as ClearRect,
  pauseBtn: { x: 402, y: 138, w: 192, h: 56 } as ClearRect,
} as const;

const REPLAY_INK = "#171c44";
const INK_MUTED = "#4d5c88";
const PINK_ACTIVE = "#FF4F9A";

/**
 * Computes pitch-bar height in pixels strictly linearly with MIDI pitch:
 * C4 (60) = 25% of available height, A6 (93) = 100% of available height.
 * TODO(verify)
 */
export function pitchBarHeightPx(midi: number): number {
  const span = Math.max(1, MUSE_MAX_MIDI_A6 - SAMPLE_MIN_MIDI);
  const clamped = Math.max(SAMPLE_MIN_MIDI, Math.min(MUSE_MAX_MIDI_A6, midi));
  const t = (clamped - SAMPLE_MIN_MIDI) / span;
  return MUSIC_BOX_CLEAR_UI.pitchBarMinH + t * (MUSIC_BOX_CLEAR_UI.pitchBarMaxH - MUSIC_BOX_CLEAR_UI.pitchBarMinH);
}

/** Maps scheduler elapsedSec into pass 1 / pass 2 active note index, progress count, and smooth scroll cursor. */
export function resolveMusicBoxPlaybackCursor(
  song: BuiltMusicBoxSong,
  elapsedSec: number,
  finished: boolean,
): MusicBoxPlaybackCursor {
  const n = song.melodyNoteCount;
  if (n <= 0) {
    return { pass: 1, activeIndex: -1, playedCount: 0, continuousIndex: 0, inGap: false, inEnding: true };
  }
  const t = Math.max(0, elapsedSec);
  if (finished || t >= song.endingTimeSec - 1e-9) {
    return { pass: 2, activeIndex: -1, playedCount: n, continuousIndex: n - 1, inGap: false, inEnding: true };
  }
  if (t < song.pass1DurationSec - 1e-9) {
    const rawIdx = t / song.eighthSec;
    const activeIndex = Math.max(0, Math.min(n - 1, Math.floor(rawIdx + 1e-9)));
    return {
      pass: 1,
      activeIndex,
      playedCount: activeIndex + 1,
      continuousIndex: Math.min(n - 1, rawIdx),
      inGap: false,
      inEnding: false,
    };
  }
  if (t < song.pass2StartSec - 1e-9) {
    return { pass: 1, activeIndex: -1, playedCount: n, continuousIndex: n - 1, inGap: true, inEnding: false };
  }
  const p2Elapsed = Math.max(0, t - song.pass2StartSec);
  const rawIdx = p2Elapsed / song.eighthSec;
  const activeIndex = Math.max(0, Math.min(n - 1, Math.floor(rawIdx + 1e-9)));
  return {
    pass: 2,
    activeIndex,
    playedCount: activeIndex + 1,
    continuousIndex: Math.min(n - 1, rawIdx),
    inGap: false,
    inEnding: false,
  };
}

function hitRect(x: number, y: number, r: ClearRect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSpiralIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  const turns = 2.0;
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const r = radius * t;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawLoopIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const r = 8;
  ctx.save();
  ctx.strokeStyle = REPLAY_INK;
  ctx.fillStyle = REPLAY_INK;
  ctx.lineWidth = 2.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI * 0.65, Math.PI * 0.85, false);
  ctx.stroke();
  const tipX = cx + Math.cos(-Math.PI * 0.65) * r;
  const tipY = cy + Math.sin(-Math.PI * 0.65) * r;
  ctx.beginPath();
  ctx.moveTo(tipX - 3, tipY - 4);
  ctx.lineTo(tipX + 5, tipY - 1);
  ctx.lineTo(tipX - 1, tipY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPauseIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.fillStyle = REPLAY_INK;
  ctx.fillRect(cx - 6, cy - 8, 4, 16);
  ctx.fillRect(cx + 2, cy - 8, 4, 16);
  ctx.restore();
}

function drawPlayIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.fillStyle = REPLAY_INK;
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 8);
  ctx.lineTo(cx + 8, cy);
  ctx.lineTo(cx - 5, cy + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStyledButton(
  ctx: CanvasRenderingContext2D,
  art: ReplayPanelArt | undefined,
  rect: ClearRect,
  label: string,
  kind: "replay" | "pause" | "resume",
  dimmed = false,
) {
  const primary = kind === "replay";
  ctx.save();
  if (dimmed) ctx.globalAlpha *= 0.55;
  if (art) {
    art.panel(ctx, rect.x, rect.y, rect.w, rect.h, primary ? "ui_btn_primary" : "ui_btn_secondary");
  } else {
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
    ctx.fillStyle = primary ? "#ffe694" : "#e7eefc";
    ctx.fill();
    ctx.strokeStyle = "#2b3566";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const compact = label.length > 2;
  const iconX = compact ? rect.x + 24 : cx - 34;
  const textX = compact ? cx + 12 : cx + 16;
  if (kind === "replay") drawLoopIcon(ctx, iconX, cy);
  else if (kind === "pause") drawPauseIcon(ctx, iconX, cy);
  else drawPlayIcon(ctx, iconX, cy);

  ctx.font = compact ? "bold 22px sans-serif" : "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.strokeText?.(label, textX, cy);
  ctx.fillStyle = REPLAY_INK;
  ctx.fillText(label, textX, cy);
  ctx.restore();
}

export interface MusicBoxClearUiActions {
  restartSong(): void;
  pauseSong(): void;
  resumeSong(): void;
}

/**
 * M3.4h compact clear-screen song panel rendered directly above menu.ts's default settlement card.
 * Keeps only: scrolling Muse pitch bars, thin progress bar (with n / N & 第 2/2 遍), and 重播 / 暂停(继续) buttons.
 */
export class MusicBoxClearUi {
  reset() {
    // Stateless in M3.4h (playback state lives in ReplayScheduler).
  }

  snapshot(
    song: BuiltMusicBoxSong | null,
    scheduler: Pick<ReplayScheduler, "elapsedSec" | "playing" | "paused" | "finished">,
  ): MusicBoxClearUiSnapshot {
    const cursor = song
      ? resolveMusicBoxPlaybackCursor(song, scheduler.elapsedSec, scheduler.finished)
      : { pass: 1 as const, activeIndex: -1, playedCount: 0, continuousIndex: 0, inGap: false, inEnding: false };
    return {
      playing: scheduler.playing,
      paused: scheduler.paused,
      finished: scheduler.finished,
      cursor,
      box: MUSIC_BOX_CLEAR_UI.box,
    };
  }

  touch(
    x: number,
    y: number,
    song: BuiltMusicBoxSong | null,
    scheduler: Pick<ReplayScheduler, "playing" | "paused" | "finished">,
    actions: MusicBoxClearUiActions,
  ): boolean {
    if (!song) return false;
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.replayBtn)) {
      actions.restartSong();
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.pauseBtn)) {
      if (scheduler.playing) actions.pauseSong();
      else if (scheduler.paused) actions.resumeSong();
      return true;
    }
    // Consume stray taps strictly inside this top panel; all taps below pass through to menu.ts's settlement card.
    return hitRect(x, y, MUSIC_BOX_CLEAR_UI.box);
  }

  draw(
    ctx: CanvasRenderingContext2D,
    art: ReplayPanelArt | undefined,
    song: BuiltMusicBoxSong,
    scheduler: Pick<ReplayScheduler, "elapsedSec" | "playing" | "paused" | "finished">,
    musicEnabled: boolean,
  ) {
    const { box, playBar, progressRowY } = MUSIC_BOX_CLEAR_UI;
    const snap = this.snapshot(song, scheduler);

    ctx.save();
    // 1. Unified game-style outer panel (ui_panel), no full-screen dark veil
    if (art) {
      art.panel(ctx, box.x, box.y, box.w, box.h, "ui_panel");
    } else {
      roundRectPath(ctx, box.x, box.y, box.w, box.h, 18);
      ctx.fillStyle = "rgba(255, 252, 245, 0.94)";
      ctx.fill();
      ctx.strokeStyle = "#2b3566";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // 2. Scrolling Muse pitch-bar strip (C4=25% .. A6=100% linear height)
    this.drawPitchStrip(ctx, song, snap.cursor);

    // 3. Thin progress bar + "n / N" + pass indicator ("第 2/2 遍")
    const totalCount = song.melodyNoteCount;
    const playedCount = snap.cursor.playedCount;
    const passLabel = !musicEnabled
      ? "音乐已关"
      : scheduler.paused
        ? (snap.cursor.pass === 2 ? "已暂停 · 第 2/2 遍" : "已暂停")
        : snap.cursor.pass === 2
          ? "第 2/2 遍"
          : "第 1/2 遍";

    ctx.fillStyle = snap.cursor.pass === 2 ? PINK_ACTIVE : INK_MUTED;
    ctx.font = "bold 17px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(passLabel, MUSIC_BOX_CLEAR_UI.pitchStrip.x, progressRowY);

    ctx.fillStyle = REPLAY_INK;
    ctx.textAlign = "right";
    ctx.fillText(
      `${playedCount} / ${totalCount}`,
      MUSIC_BOX_CLEAR_UI.pitchStrip.x + MUSIC_BOX_CLEAR_UI.pitchStrip.w,
      progressRowY,
    );

    roundRectPath(ctx, playBar.x, playBar.y, playBar.w, playBar.h, 4);
    ctx.fillStyle = "rgba(43, 53, 102, 0.16)";
    ctx.fill();
    const playRatio = scheduler.finished || snap.cursor.inEnding
      ? 1
      : totalCount > 0 ? playedCount / totalCount : 1;
    if (playRatio > 0) {
      roundRectPath(ctx, playBar.x, playBar.y, Math.max(playBar.h, Math.round(playBar.w * playRatio)), playBar.h, 4);
      ctx.fillStyle = snap.cursor.pass === 2 ? PINK_ACTIVE : "#56CCF2";
      ctx.fill();
    }

    // 4. Two game-styled buttons: 重播 (ui_btn_primary) & 暂停 / 继续 (ui_btn_secondary)
    drawStyledButton(
      ctx,
      art,
      MUSIC_BOX_CLEAR_UI.replayBtn,
      "重播",
      "replay",
      !musicEnabled,
    );
    const pauseKind = scheduler.paused ? "resume" : "pause";
    const pauseLabel = scheduler.paused ? "继续" : "暂停";
    drawStyledButton(
      ctx,
      art,
      MUSIC_BOX_CLEAR_UI.pauseBtn,
      pauseLabel,
      pauseKind,
      !musicEnabled || (!scheduler.playing && !scheduler.paused),
    );

    ctx.restore();
  }

  private drawPitchStrip(
    ctx: CanvasRenderingContext2D,
    song: BuiltMusicBoxSong,
    cursor: MusicBoxPlaybackCursor,
  ) {
    const strip = MUSIC_BOX_CLEAR_UI.pitchStrip;
    roundRectPath(ctx, strip.x, strip.y, strip.w, strip.h, 14);
    ctx.fillStyle = "rgba(186, 224, 255, 0.35)";
    ctx.fill();
    ctx.strokeStyle = "rgba(63, 108, 214, 0.30)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const items = song.pass1Notes;
    if (items.length === 0) {
      ctx.fillStyle = INK_MUTED;
      ctx.font = "bold 18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("暂无音符", strip.x + strip.w / 2, strip.y + strip.h / 2);
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(strip.x + 3, strip.y + 3, strip.w - 6, strip.h - 6);
    ctx.clip();

    const barStep = strip.w / MUSIC_BOX_CLEAR_UI.visibleBarsPerScreen; // ~67 px (~9 bars/screen)
    const baseBarW = 40;
    const anchorX = strip.x + strip.w * (2 / 3); // Active bar anchored at right 1/3
    const baselineY = strip.y + strip.h - 24;    // Room below for noteName + spring spiral

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const cx = anchorX + (i - cursor.continuousIndex) * barStep;
      if (cx < strip.x - barStep || cx > strip.x + strip.w + barStep) continue;

      const isActive = i === cursor.activeIndex;
      const isPlayed = cursor.inGap || cursor.inEnding || (cursor.activeIndex >= 0 && i < cursor.activeIndex);
      const scale = isActive ? 1.07 : 1.0;
      const w = baseBarW * scale;
      const h = Math.min(MUSIC_BOX_CLEAR_UI.pitchBarMaxH + 4, pitchBarHeightPx(item.midi) * scale);
      const x = cx - w / 2;
      const y = baselineY - h;

      ctx.save();
      ctx.globalAlpha = isActive ? 1.0 : isPlayed ? 0.94 : 0.36;
      roundRectPath(ctx, x, y, w, h, 8);
      ctx.fillStyle = item.color;
      ctx.fill();

      if (item.cloudKind === "vanish") {
        ctx.strokeStyle = isActive ? PINK_ACTIVE : REPLAY_INK;
        ctx.lineWidth = isActive ? 3.5 : 2;
        ctx.setLineDash?.([5, 4]);
        ctx.stroke();
        ctx.setLineDash?.([]);
      } else if (isActive) {
        ctx.strokeStyle = PINK_ACTIVE;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      // Note name + octave label below bar (e.g. "G4")
      ctx.fillStyle = isActive ? PINK_ACTIVE : REPLAY_INK;
      ctx.font = isActive ? "bold 14px sans-serif" : "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.noteName, cx, baselineY + 10);

      // Spring arpeggio bars draw a small spiral marker underneath
      if (item.cloudKind === "spring") {
        drawSpiralIcon(ctx, cx, baselineY + 20, 4.5, isActive ? PINK_ACTIVE : "#2b8cb0");
      }
      ctx.restore();
    }

    ctx.restore();
  }
}
