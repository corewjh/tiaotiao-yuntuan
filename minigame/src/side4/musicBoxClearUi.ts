// M3.4g Chunk 35: Level 403 Muse dual clear-screen panels (Panel 1: 成曲面板, Panel 2: 种类与音高面板).
// Pure Canvas 2D rendering, zero new images, zero main-package bytes (all in subpkg_side4).
// All layout & numeric constants are design proposals: TODO(verify).
import { ENDLESS } from "../core/constants.ts";
import { MUSE_DEGREE_COLORS, MUSE_MAX_MIDI_A6, SAMPLE_MIN_MIDI } from "../music/index.ts";
import type {
  BuiltMusicBoxSong, MusicBoxRecordedNote, MusicBoxSongBarItem, ReplayScheduler,
} from "../music/index.ts";
import type { MusicBoxStats } from "./musicBoxPlay.ts";

export type MusicBoxClearPhase = "climbing" | "stopped" | "composing" | "playing" | "finished";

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
  readonly phase: MusicBoxClearPhase;
  readonly statusText: string;
  readonly panel2Expanded: boolean;
  readonly seqScrollLine: number;
  readonly logScrollOffset: number;
  readonly cursor: MusicBoxPlaybackCursor;
  readonly stopHeightMeters: number;
  readonly targetHeightMeters: number;
  readonly climbPercent: number;
}

/** Layout coordinates in 768×1024 design space. Bottom retry/select buttons match menu.ts CLEAR_RETRY & back_select. TODO(verify) */
export const MUSIC_BOX_CLEAR_UI = {
  // Panel 1: 成曲面板
  panel1: { x: 24, y: 14, w: 720, h: 634 } as ClearRect,
  climbBar: { x: 44, y: 100, w: 680, h: 18 } as ClearRect,
  pitchStrip: { x: 44, y: 130, w: 680, h: 192 } as ClearRect,
  visibleBarsPerScreen: 9,
  pitchBarMinH: 32,
  pitchBarMaxH: 124,
  seqBox: { x: 44, y: 334, w: 680, h: 138 } as ClearRect,
  seqUpBtn: { x: 644, y: 340, w: 34, h: 28 } as ClearRect,
  seqDownBtn: { x: 684, y: 340, w: 34, h: 28 } as ClearRect,
  seqNotesPerLine: 10,
  seqVisibleLines: 4,
  playBar: { x: 44, y: 508, w: 680, h: 18 } as ClearRect,
  replayBtn: { x: 96, y: 556, w: 260, h: 64 } as ClearRect,
  stopBtn: { x: 412, y: 556, w: 260, h: 64 } as ClearRect,
  // Panel 2: 种类与音高面板 (collapsed bar directly below Panel 1; expanded sheet below pitch strip)
  panel2CollapsedBar: { x: 24, y: 660, w: 720, h: 56 } as ClearRect,
  panel2ExpandedBox: { x: 24, y: 428, w: 720, h: 576 } as ClearRect,
  panel2ExpandedHeader: { x: 24, y: 428, w: 720, h: 52 } as ClearRect,
  logUpBtn: { x: 644, y: 718, w: 34, h: 28 } as ClearRect,
  logDownBtn: { x: 684, y: 718, w: 34, h: 28 } as ClearRect,
  logVisibleRows: 7,
  // Bottom pass-through buttons aligned 1:1 with menu.ts CLEAR_RETRY (center 230,780) & back_select (center 538,780)
  retryBtn: { x: 103, y: 734, w: 254, h: 92 } as ClearRect,
  selectBtn: { x: 411, y: 734, w: 254, h: 92 } as ClearRect,
} as const;

const INK_DARK = "#171c44";
const INK_MUTED = "#55607a";
const PINK_ACTIVE = "#FF4F9A";

/** Converts world height units into meters using the existing Endless height conversion (10 units = 1 m). */
export function musicBoxUnitsToMeters(units: number): number {
  return Math.floor(Math.max(0, units) / ENDLESS.unitsPerMeter);
}

/** Phase status copy covering all 4 stages + finished (DEV_SPEC M3.4g Chunk 35 Panel 1 #1). */
export function musicBoxPhaseStatusText(phase: MusicBoxClearPhase): string {
  switch (phase) {
    case "climbing": return "爬升中 · 收集旋律音符";
    case "stopped": return "已到达目标高度 · 已停下";
    case "composing": return "已到达目标高度 · 已停下 · 成曲合成中";
    case "playing": return "已到达目标高度 · 已停下 · 成曲播放中";
    case "finished": return "已到达目标高度 · 已停下 · 成曲播放完成";
  }
}

/** Resolves the clear-screen status phase from scheduler & song state (never returns "climbing" on clear screen). */
export function resolveMusicBoxClearPhase(
  song: BuiltMusicBoxSong | null,
  scheduler: Pick<ReplayScheduler, "playing" | "finished">,
): MusicBoxClearPhase {
  if (!song) return "composing";
  if (scheduler.playing) return "playing";
  if (scheduler.finished) return "finished";
  return "stopped";
}

/**
 * Computes pitch-bar height in pixels strictly monotonically with MIDI pitch (C4=60 .. A6=93, pink highest).
 * TODO(verify)
 */
export function pitchBarHeightPx(midi: number): number {
  const span = Math.max(1, MUSE_MAX_MIDI_A6 - SAMPLE_MIN_MIDI);
  const clamped = Math.max(SAMPLE_MIN_MIDI, Math.min(MUSE_MAX_MIDI_A6, midi));
  const t = (clamped - SAMPLE_MIN_MIDI) / span;
  return MUSIC_BOX_CLEAR_UI.pitchBarMinH + t * (MUSIC_BOX_CLEAR_UI.pitchBarMaxH - MUSIC_BOX_CLEAR_UI.pitchBarMinH);
}

/**
 * Maps scheduler elapsedSec into pass 1 / pass 2 active note index, progress count, and smooth scroll cursor.
 */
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

/** Formats a Panel 2 melody log entry: e.g. "D5，32 米处 · 踩准节拍" (DEV_SPEC M3.4g Chunk 35 Panel 2 #3). */
export function formatMelodyLogEntry(rec: MusicBoxRecordedNote): string {
  const meters = musicBoxUnitsToMeters(rec.heightUnits);
  const beatTag = rec.onBeat ? "踩准节拍" : "未踩准";
  return `${rec.noteName}，${meters} 米处 · ${beatTag}`;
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
  ctx.lineWidth = 2;
  ctx.beginPath();
  const turns = 2.25;
  const steps = 18;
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

function drawButton(
  ctx: CanvasRenderingContext2D,
  r: ClearRect,
  label: string,
  fill: string,
  stroke: string,
  textColor: string,
  fontSize = 24,
) {
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.font = `700 ${fontSize}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2);
}

function buildSequenceLines(items: readonly MusicBoxSongBarItem[]): string[] {
  if (items.length === 0) return ["（本局未收集到音符）"];
  const lines: string[] = [];
  const perLine = MUSIC_BOX_CLEAR_UI.seqNotesPerLine;
  for (let i = 0; i < items.length; i += perLine) {
    const chunk = items.slice(i, i + perLine).map(n => n.noteName);
    const suffix = i + perLine < items.length ? " ·" : "";
    lines.push(chunk.join(" · ") + suffix);
  }
  return lines;
}

export interface MusicBoxClearUiActions {
  restartSong(): void;
  stopSong(): void;
}

/**
 * Stateful Canvas 2D controller for Level 403's two Muse settlement panels:
 * - Panel 1 (成曲面板): status, stats, climb bar, scrolling pitch-bar strip, scrollable note sequence,
 *   playback progress bar (with 第 2/2 遍), buttons (重播这首 / 停止播放 / 再爬一次).
 * - Panel 2 (种类与音高面板): collapsible legend, 4 run stats, reverse-chronological melody log.
 */
export class MusicBoxClearUi {
  panel2Expanded = false;
  seqScrollLine = 0;
  logScrollOffset = 0;

  reset() {
    this.panel2Expanded = false;
    this.seqScrollLine = 0;
    this.logScrollOffset = 0;
  }

  snapshot(
    song: BuiltMusicBoxSong | null,
    scheduler: Pick<ReplayScheduler, "elapsedSec" | "playing" | "finished">,
    stopHeightUnits: number,
    targetHeightUnits: number,
  ): MusicBoxClearUiSnapshot {
    const phase = resolveMusicBoxClearPhase(song, scheduler);
    const stopHeightMeters = musicBoxUnitsToMeters(stopHeightUnits);
    const targetHeightMeters = Math.max(1, musicBoxUnitsToMeters(targetHeightUnits));
    const climbPercent = Math.min(100, Math.round((stopHeightMeters / targetHeightMeters) * 100));
    const cursor = song
      ? resolveMusicBoxPlaybackCursor(song, scheduler.elapsedSec, scheduler.finished)
      : { pass: 1 as const, activeIndex: -1, playedCount: 0, continuousIndex: 0, inGap: false, inEnding: false };
    return {
      phase,
      statusText: musicBoxPhaseStatusText(phase),
      panel2Expanded: this.panel2Expanded,
      seqScrollLine: this.seqScrollLine,
      logScrollOffset: this.logScrollOffset,
      cursor,
      stopHeightMeters,
      targetHeightMeters,
      climbPercent,
    };
  }

  touch(
    x: number,
    y: number,
    song: BuiltMusicBoxSong | null,
    recordedNotes: readonly MusicBoxRecordedNote[],
    actions: MusicBoxClearUiActions,
  ): boolean {
    if (!song) return false;

    // Expanded Panel 2 intercepts its own header, log scroll buttons, and interior taps
    if (this.panel2Expanded) {
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.panel2ExpandedHeader)) {
        this.panel2Expanded = false;
        return true;
      }
      const maxLogScroll = Math.max(0, recordedNotes.length - MUSIC_BOX_CLEAR_UI.logVisibleRows);
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.logUpBtn)) {
        this.logScrollOffset = Math.max(0, this.logScrollOffset - 3);
        return true;
      }
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.logDownBtn)) {
        this.logScrollOffset = Math.min(maxLogScroll, this.logScrollOffset + 3);
        return true;
      }
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.panel2ExpandedBox)) {
        // Tap upper/lower half of log area also scrolls smoothly
        if (y >= 776) {
          const midY = 885;
          if (y < midY) this.logScrollOffset = Math.max(0, this.logScrollOffset - 2);
          else this.logScrollOffset = Math.min(maxLogScroll, this.logScrollOffset + 2);
        }
        return true;
      }
    }

    // Bottom pass-through buttons ("再爬一次" & "返回选关") delegate to menu.ts actionAt -> retry / select (0 main bytes!)
    if (!this.panel2Expanded && (hitRect(x, y, MUSIC_BOX_CLEAR_UI.retryBtn) || hitRect(x, y, MUSIC_BOX_CLEAR_UI.selectBtn))) {
      return false;
    }

    // Collapsed Panel 2 toggle bar
    if (!this.panel2Expanded && hitRect(x, y, MUSIC_BOX_CLEAR_UI.panel2CollapsedBar)) {
      this.panel2Expanded = true;
      return true;
    }

    // Panel 1 playback buttons
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.replayBtn)) {
      actions.restartSong();
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.stopBtn)) {
      actions.stopSong();
      return true;
    }

    // Full note sequence scroll controls (▲/▼ buttons or upper/lower tap inside box)
    const seqLines = buildSequenceLines(song.pass1Notes);
    const maxSeqScroll = Math.max(0, seqLines.length - MUSIC_BOX_CLEAR_UI.seqVisibleLines);
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.seqUpBtn)) {
      this.seqScrollLine = Math.max(0, this.seqScrollLine - 2);
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.seqDownBtn)) {
      this.seqScrollLine = Math.min(maxSeqScroll, this.seqScrollLine + 2);
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.seqBox) && maxSeqScroll > 0) {
      const midY = MUSIC_BOX_CLEAR_UI.seqBox.y + MUSIC_BOX_CLEAR_UI.seqBox.h / 2;
      if (y < midY) this.seqScrollLine = Math.max(0, this.seqScrollLine - 1);
      else this.seqScrollLine = Math.min(maxSeqScroll, this.seqScrollLine + 1);
      return true;
    }

    // Consume stray taps inside Panel 1 so hidden settlement controls below aren't triggered accidentally
    return hitRect(x, y, MUSIC_BOX_CLEAR_UI.panel1);
  }

  draw(
    ctx: CanvasRenderingContext2D,
    song: BuiltMusicBoxSong,
    scheduler: Pick<ReplayScheduler, "elapsedSec" | "playing" | "finished">,
    stats: Readonly<MusicBoxStats>,
    recordedNotes: readonly MusicBoxRecordedNote[],
    stopHeightUnits: number,
    targetHeightUnits: number,
    musicEnabled: boolean,
  ) {
    const snap = this.snapshot(song, scheduler, stopHeightUnits, targetHeightUnits);
    const p1 = MUSIC_BOX_CLEAR_UI.panel1;

    ctx.save();
    // Backdrop veil over the underlying default settlement card so 403's Muse panels read cleanly
    ctx.fillStyle = "rgba(18, 25, 56, 0.78)";
    ctx.fillRect(0, 0, 768, 1024);

    // ── Panel 1: 成曲面板 ──
    roundRectPath(ctx, p1.x, p1.y, p1.w, p1.h, 24);
    ctx.fillStyle = "rgba(255, 253, 248, 0.97)";
    ctx.fill();
    ctx.strokeStyle = "#d9e2f2";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 1. Status line
    ctx.fillStyle = INK_DARK;
    ctx.font = "700 24px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(snap.statusText, p1.x + 20, p1.y + 28);

    // 2. Data line (collected notes + actual stop height / target height in meters)
    ctx.fillStyle = INK_MUTED;
    ctx.font = "600 20px sans-serif";
    ctx.fillText(
      `已收集 ${stats.totalNotes} 音 · 停点 ${snap.stopHeightMeters} 米 / 目标 ${snap.targetHeightMeters} 米`,
      p1.x + 20,
      p1.y + 62,
    );

    // 3. Climb progress bar (percentage, 100% at goal)
    const cb = MUSIC_BOX_CLEAR_UI.climbBar;
    roundRectPath(ctx, cb.x, cb.y, cb.w, cb.h, 9);
    ctx.fillStyle = "#e6ecf7";
    ctx.fill();
    const climbFillW = Math.max(cb.h, Math.round((cb.w * snap.climbPercent) / 100));
    roundRectPath(ctx, cb.x, cb.y, climbFillW, cb.h, 9);
    ctx.fillStyle = "#5CE1B8";
    ctx.fill();
    ctx.fillStyle = INK_DARK;
    ctx.font = "700 14px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`爬升进度 ${snap.climbPercent}%`, cb.x + cb.w - 8, cb.y + cb.h / 2);

    // 4. Scrolling pitch-bar strip (~9 bars/screen, active bar anchored at right 1/3)
    this.drawPitchStrip(ctx, song, snap.cursor);

    // 5. Full note sequence (scrollable)
    this.drawSequenceBox(ctx, song);

    // 6. Playback progress bar (played / total, pass 2 resets & shows 第 2/2 遍, full when done)
    const pb = MUSIC_BOX_CLEAR_UI.playBar;
    const totalCount = song.melodyNoteCount;
    const playedCount = snap.cursor.playedCount;
    const passLabel = scheduler.finished
      ? "播放完成 · 第 2/2 遍"
      : snap.cursor.pass === 2
        ? "播放进度 · 第 2/2 遍"
        : "播放进度 · 第 1/2 遍";
    ctx.fillStyle = INK_DARK;
    ctx.font = "600 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(passLabel, pb.x, pb.y - 16);
    ctx.textAlign = "right";
    ctx.fillText(`${playedCount} / ${totalCount}`, pb.x + pb.w, pb.y - 16);

    roundRectPath(ctx, pb.x, pb.y, pb.w, pb.h, 9);
    ctx.fillStyle = "#e6ecf7";
    ctx.fill();
    const playRatio = scheduler.finished || snap.cursor.inEnding
      ? 1
      : totalCount > 0 ? playedCount / totalCount : 1;
    if (playRatio > 0) {
      roundRectPath(ctx, pb.x, pb.y, Math.max(pb.h, Math.round(pb.w * playRatio)), pb.h, 9);
      ctx.fillStyle = snap.cursor.pass === 2 ? PINK_ACTIVE : "#56CCF2";
      ctx.fill();
    }

    // 7. Panel 1 buttons: 重播这首 & 停止播放
    drawButton(
      ctx,
      MUSIC_BOX_CLEAR_UI.replayBtn,
      musicEnabled ? "重播这首" : "音乐已关",
      musicEnabled ? "#56CCF2" : "#cfd6e4",
      "#2b8cb0",
      INK_DARK,
      24,
    );
    drawButton(
      ctx,
      MUSIC_BOX_CLEAR_UI.stopBtn,
      "停止播放",
      scheduler.playing ? "#FFD166" : "#eceff6",
      "#d49b22",
      INK_DARK,
      24,
    );

    // ── Bottom Pass-through Action Buttons (再爬一次 / 返回选关) ──
    if (!this.panel2Expanded) {
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.retryBtn, "再爬一次", "#5CE1B8", "#239d78", INK_DARK, 28);
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.selectBtn, "返回选关", "#f2f5fb", "#b7c2d8", INK_DARK, 28);
    }

    // ── Panel 2: 种类与音高面板 (collapsed bar or expanded sheet) ──
    if (!this.panel2Expanded) {
      const bar = MUSIC_BOX_CLEAR_UI.panel2CollapsedBar;
      roundRectPath(ctx, bar.x, bar.y, bar.w, bar.h, 16);
      ctx.fillStyle = "rgba(255, 253, 248, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#cbd6eb";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = INK_DARK;
      ctx.font = "700 22px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("种类与音高面板（图例 · 4项统计 · 旋律流水）", bar.x + 20, bar.y + bar.h / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#2b8cb0";
      ctx.fillText("展开 ▼", bar.x + bar.w - 20, bar.y + bar.h / 2);
    } else {
      this.drawPanel2Expanded(ctx, stats, recordedNotes);
    }

    ctx.restore();
  }

  private drawPitchStrip(
    ctx: CanvasRenderingContext2D,
    song: BuiltMusicBoxSong,
    cursor: MusicBoxPlaybackCursor,
  ) {
    const strip = MUSIC_BOX_CLEAR_UI.pitchStrip;
    roundRectPath(ctx, strip.x, strip.y, strip.w, strip.h, 16);
    ctx.fillStyle = "#f2f6ff";
    ctx.fill();
    ctx.strokeStyle = "#d5dff2";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const items = song.pass1Notes;
    if (items.length === 0) {
      ctx.fillStyle = INK_MUTED;
      ctx.font = "600 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("暂无音高条", strip.x + strip.w / 2, strip.y + strip.h / 2);
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(strip.x + 4, strip.y + 4, strip.w - 8, strip.h - 8);
    ctx.clip();

    const barStep = strip.w / MUSIC_BOX_CLEAR_UI.visibleBarsPerScreen; // ~75.5 px (~9 bars/screen)
    const baseBarW = 46;
    const anchorX = strip.x + strip.w * (2 / 3); // Right 1/3 anchor for active bar
    const baselineY = strip.y + strip.h - 44;    // Room below for noteName + spring spiral

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const cx = anchorX + (i - cursor.continuousIndex) * barStep;
      if (cx < strip.x - barStep || cx > strip.x + strip.w + barStep) continue;

      const isActive = i === cursor.activeIndex;
      const isPlayed = cursor.inGap || cursor.inEnding || (cursor.activeIndex >= 0 && i < cursor.activeIndex);
      const scale = isActive ? 1.12 : 1.0;
      const w = baseBarW * scale;
      const h = pitchBarHeightPx(item.midi) * scale;
      const x = cx - w / 2;
      const y = baselineY - h;

      ctx.save();
      ctx.globalAlpha = isActive ? 1.0 : isPlayed ? 0.94 : 0.36;
      roundRectPath(ctx, x, y, w, h, 10);
      ctx.fillStyle = item.color;
      ctx.fill();

      if (item.cloudKind === "vanish") {
        ctx.strokeStyle = isActive ? PINK_ACTIVE : INK_DARK;
        ctx.lineWidth = isActive ? 4 : 2.5;
        ctx.setLineDash?.([6, 4]);
        ctx.stroke();
        ctx.setLineDash?.([]);
      } else if (isActive) {
        ctx.strokeStyle = PINK_ACTIVE;
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Note name + octave label below bar (e.g. "G4")
      ctx.fillStyle = isActive ? PINK_ACTIVE : INK_DARK;
      ctx.font = isActive ? "700 18px sans-serif" : "600 16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.noteName, cx, baselineY + 15);

      // Spring arpeggio bars draw a small spiral marker underneath
      if (item.cloudKind === "spring") {
        drawSpiralIcon(ctx, cx, baselineY + 33, 7, isActive ? PINK_ACTIVE : "#2b8cb0");
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawSequenceBox(ctx: CanvasRenderingContext2D, song: BuiltMusicBoxSong) {
    const box = MUSIC_BOX_CLEAR_UI.seqBox;
    roundRectPath(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.fillStyle = "#f7f9fd";
    ctx.fill();
    ctx.strokeStyle = "#dce3f2";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const lines = buildSequenceLines(song.pass1Notes);
    const maxScroll = Math.max(0, lines.length - MUSIC_BOX_CLEAR_UI.seqVisibleLines);
    if (this.seqScrollLine > maxScroll) this.seqScrollLine = maxScroll;

    ctx.fillStyle = INK_DARK;
    ctx.font = "700 18px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const countText = song.truncated
      ? `完整音序（共 ${song.melodyNoteCount} 音 · 本局收集 ${song.sourceNoteCount} 音）`
      : `完整音序（共 ${song.melodyNoteCount} 音）`;
    ctx.fillText(countText, box.x + 14, box.y + 20);

    if (maxScroll > 0) {
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.seqUpBtn, "▲", "#e6ecf7", "#b7c2d8", INK_DARK, 14);
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.seqDownBtn, "▼", "#e6ecf7", "#b7c2d8", INK_DARK, 14);
    }

    ctx.fillStyle = INK_MUTED;
    ctx.font = "600 18px sans-serif";
    ctx.textAlign = "left";
    const visible = lines.slice(this.seqScrollLine, this.seqScrollLine + MUSIC_BOX_CLEAR_UI.seqVisibleLines);
    for (let i = 0; i < visible.length; i++) {
      ctx.fillText(visible[i], box.x + 14, box.y + 48 + i * 24);
    }
  }

  private drawPanel2Expanded(
    ctx: CanvasRenderingContext2D,
    stats: Readonly<MusicBoxStats>,
    recordedNotes: readonly MusicBoxRecordedNote[],
  ) {
    const box = MUSIC_BOX_CLEAR_UI.panel2ExpandedBox;
    const hdr = MUSIC_BOX_CLEAR_UI.panel2ExpandedHeader;
    roundRectPath(ctx, box.x, box.y, box.w, box.h, 22);
    ctx.fillStyle = "rgba(255, 253, 248, 0.98)";
    ctx.fill();
    ctx.strokeStyle = "#b8c7e4";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Header
    ctx.fillStyle = INK_DARK;
    ctx.font = "700 23px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("种类与音高面板", hdr.x + 20, hdr.y + hdr.h / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#2b8cb0";
    ctx.fillText("收起 ▲", hdr.x + hdr.w - 20, hdr.y + hdr.h / 2);

    // 1. Legend: 5 normal clouds ("颜色圆点 + 音名 + 唱名") + vanish cloud + spring cloud
    const legendY = hdr.y + hdr.h + 14;
    const pillW = 130;
    const pillGap = 10;
    const startX = box.x + 16;
    for (let i = 0; i < MUSE_DEGREE_COLORS.length; i++) {
      const deg = MUSE_DEGREE_COLORS[i];
      const px = startX + i * (pillW + pillGap);
      roundRectPath(ctx, px, legendY, pillW, 40, 12);
      ctx.fillStyle = "#f4f7fd";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + 20, legendY + 20, 9, 0, Math.PI * 2);
      ctx.fillStyle = deg.hex;
      ctx.fill();
      ctx.fillStyle = INK_DARK;
      ctx.font = "700 18px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${deg.noteLetter} ${deg.solfege}`, px + 36, legendY + 20);
    }

    // Special clouds legend row 1: Vanish cloud (dashed outline)
    const vanishY = legendY + 52;
    ctx.save();
    roundRectPath(ctx, startX, vanishY, 44, 28, 8);
    ctx.fillStyle = "rgba(86, 204, 242, 0.35)";
    ctx.fill();
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2;
    ctx.setLineDash?.([5, 4]);
    ctx.stroke();
    ctx.setLineDash?.([]);
    ctx.restore();
    ctx.fillStyle = INK_DARK;
    ctx.font = "600 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("消失云：踩一次就碎，同一个音，更短更轻", startX + 56, vanishY + 14);

    // Special clouds legend row 2: Spring cloud (spiral icon)
    const springY = vanishY + 38;
    roundRectPath(ctx, startX, springY, 44, 28, 8);
    ctx.fillStyle = "#eef7ff";
    ctx.fill();
    drawSpiralIcon(ctx, startX + 22, springY + 14, 9, "#2b8cb0");
    ctx.fillStyle = INK_DARK;
    ctx.font = "600 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("弹簧云：弹飞 + 上行琶音", startX + 56, springY + 14);

    // 2. Four run stats cards
    const statsY = springY + 42;
    const cardW = 164;
    const cardGap = 10;
    const statCards = [
      { title: "已弹音数", value: `${stats.totalNotes}`, sub: "" },
      { title: "踩准节拍次数", value: `${stats.onBeatCount}`, sub: "叠三度和声" },
      { title: "弹簧弹飞次数", value: `${stats.springCount}`, sub: "" },
      { title: "踩碎消失云朵数", value: `${stats.vanishCount}`, sub: "" },
    ] as const;
    for (let i = 0; i < statCards.length; i++) {
      const c = statCards[i];
      const cx = startX + i * (cardW + cardGap);
      roundRectPath(ctx, cx, statsY, cardW, 78, 12);
      ctx.fillStyle = "#f2f6ff";
      ctx.fill();
      ctx.fillStyle = INK_MUTED;
      ctx.font = "600 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(c.title, cx + cardW / 2, statsY + 18);
      ctx.fillStyle = INK_DARK;
      ctx.font = "700 26px sans-serif";
      ctx.fillText(c.value, cx + cardW / 2, statsY + 46);
      if (c.sub) {
        ctx.fillStyle = PINK_ACTIVE;
        ctx.font = "600 13px sans-serif";
        ctx.fillText(c.sub, cx + cardW / 2, statsY + 66);
      }
    }

    // 3. Reverse-chronological melody log
    const logHeaderY = statsY + 94;
    ctx.fillStyle = INK_DARK;
    ctx.font = "700 19px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`旋律流水（倒序 · 共 ${recordedNotes.length} 条）`, startX, logHeaderY + 12);

    const maxLogScroll = Math.max(0, recordedNotes.length - MUSIC_BOX_CLEAR_UI.logVisibleRows);
    if (this.logScrollOffset > maxLogScroll) this.logScrollOffset = maxLogScroll;
    if (maxLogScroll > 0) {
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.logUpBtn, "▲", "#e6ecf7", "#b7c2d8", INK_DARK, 14);
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.logDownBtn, "▼", "#e6ecf7", "#b7c2d8", INK_DARK, 14);
    }

    const logStartY = logHeaderY + 38;
    const rowH = 30;
    if (recordedNotes.length === 0) {
      ctx.fillStyle = INK_MUTED;
      ctx.font = "600 18px sans-serif";
      ctx.fillText("暂无演奏记录", startX, logStartY + 12);
    } else {
      for (let i = 0; i < MUSIC_BOX_CLEAR_UI.logVisibleRows; i++) {
        const revIdx = recordedNotes.length - 1 - (this.logScrollOffset + i);
        if (revIdx < 0) break;
        const rec = recordedNotes[revIdx];
        const ry = logStartY + i * rowH;
        ctx.fillStyle = rec.onBeat ? INK_DARK : INK_MUTED;
        ctx.font = rec.onBeat ? "700 18px sans-serif" : "500 18px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(formatMelodyLogEntry(rec), startX + 4, ry + 12);
      }
    }
  }
}
