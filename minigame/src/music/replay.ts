// M3.4: Clear-screen replay builder (401 free composition + shared cloud-band replay UI).
// Zero runtime imports from core or side*.
import type { ReplayNote } from "./types.ts";
import type { ReplayScheduler } from "./scheduler.ts";

export const REPLAY_BPM = 100;
export const REPLAY_BEAT_SEC = 60 / REPLAY_BPM; // 0.6 s per beat
export const MAX_RECORDED_NOTES = 256;
export const MAX_REPLAY_SEC = 30;
export const TRUNCATED_FADE_IN_SEC = 1.5;

export interface RecordedLanding {
  readonly tick: number;
  readonly midi: number;
  readonly db: number;
  readonly chord?: readonly number[];
  /** Optional explicit beat duration (e.g. 0.5 for 403 combo eighth notes, 0.25 for 16th passing tones). */
  forcedBeats?: number;
  readonly label?: string;
  readonly color?: string;
}

export interface BuiltReplay {
  readonly notes: readonly ReplayNote[];
  readonly totalSec: number;
  readonly fadeInSec: number;
  readonly title: string;
  readonly subtitle?: string;
}

/** Maps a landing interval in 60 ms logic ticks into beats at BPM 100 (eighth / quarter / max 2-beat pause). */
export function intervalTicksToBeats(dtTicks: number): number {
  if (dtTicks <= 10) return 0.5; // short interval -> eighth note (0.3 s)
  if (dtTicks <= 20) return 1.0; // long interval -> quarter note (0.6 s)
  return Math.min(2.0, Math.round((dtTicks * 0.06 / REPLAY_BEAT_SEC) * 2) / 2); // clamp pause to <= 2 beats
}

/**
 * Converts recorded 401 landings into a BPM 100 replay timeline:
 * - Caps input to MAX_RECORDED_NOTES (256)
 * - Maps landing intervals to eighth / quarter notes with pauses clamped to 2 beats
 * - Resolves/ends on tonic C (midi % 12 === 0)
 * - Truncates to the last 30 s with fade-in when total duration > 30 s
 */
export function buildFreeReplay(recorded: readonly RecordedLanding[]): BuiltReplay {
  const capped = recorded.length > MAX_RECORDED_NOTES
    ? recorded.slice(recorded.length - MAX_RECORDED_NOTES)
    : [...recorded];
  if (capped.length === 0) {
    return {
      notes: [{ timeSec: 0, durationSec: REPLAY_BEAT_SEC, midi: 72, db: 0, hit: true }],
      totalSec: REPLAY_BEAT_SEC,
      fadeInSec: 0,
      title: "你的演奏",
    };
  }

  const raw: ReplayNote[] = [];
  let cursorSec = 0;
  for (let i = 0; i < capped.length; i++) {
    const cur = capped[i];
    const beats = cur.forcedBeats !== undefined
      ? cur.forcedBeats
      : i < capped.length - 1
        ? intervalTicksToBeats(Math.max(1, capped[i + 1].tick - cur.tick))
        : 1.0;
    const durationSec = beats * REPLAY_BEAT_SEC;
    raw.push({
      timeSec: cursorSec,
      durationSec,
      midi: cur.midi,
      db: cur.db,
      hit: true,
      chord: cur.chord,
      label: cur.label,
      color: cur.color,
    });
    cursorSec += durationSec;
  }

  // Ensure the final note resolves on tonic C (midi % 12 === 0).
  const last = raw[raw.length - 1];
  if (((last.midi % 12) + 12) % 12 !== 0) {
    const tonic = last.midi >= 78 ? 84 : last.midi >= 66 ? 72 : 60;
    raw.push({
      timeSec: cursorSec,
      durationSec: REPLAY_BEAT_SEC * 1.5,
      midi: tonic,
      db: 0,
      hit: true,
    });
    cursorSec += REPLAY_BEAT_SEC * 1.5;
  }

  let notes = raw;
  let totalSec = cursorSec;
  let fadeInSec = 0;
  if (totalSec > MAX_REPLAY_SEC) {
    const cutoff = totalSec - MAX_REPLAY_SEC;
    notes = raw
      .filter(note => note.timeSec >= cutoff - 1e-6)
      .map(note => ({ ...note, timeSec: Math.max(0, note.timeSec - cutoff) }));
    totalSec = MAX_REPLAY_SEC;
    fadeInSec = TRUNCATED_FADE_IN_SEC;
  }

  return { notes, totalSec, fadeInSec, title: "你的演奏" };
}

export interface ReplayButtonRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface ReplayPanelArt {
  panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, key?: string): void;
}

export const SKIPPED_NOTE_STROKE = "#9AA3B5";
const REPLAY_INK = "#171c44";
const DEGREE_FALLBACK_HEX: Readonly<Record<number, readonly [string, string, string]>> = {
  0:  ["#b23442", "#e45662", "#ff949c"], // do (red)
  2:  ["#be601e", "#f29339", "#ffc076"], // re (orange)
  4:  ["#c09a1c", "#f5cf42", "#ffe886"], // mi (yellow)
  5:  ["#329456", "#5ac47e", "#98eab2"], // fa (green)
  7:  ["#228b99", "#48c6d0", "#88ecf0"], // sol (cyan)
  9:  ["#3b62c4", "#6c9cf2", "#a4c6ff"], // la (blue)
  11: ["#7a4aba", "#a676e2", "#d0aefc"], // si (purple)
};

function fallbackDegreeColor(midi: number): string {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  const entry = DEGREE_FALLBACK_HEX[pc] ?? DEGREE_FALLBACK_HEX[0];
  return midi < 65 ? entry[0] : midi >= 72 ? entry[2] : entry[1];
}

/**
 * Clear-screen replay banner layout above the settlement panel (panel starts at y=207).
 * - box bottom = 8 + 190 = 198 (9 px clear above settlement panel y=207)
 * - buttons: w=160 (>= 150), h=64 (>= 64), gap=32 (>= 24)
 * - when finished, skip hides and replay centers at the exact same y=122 (no layout jump)
 */
export const REPLAY_UI = {
  box: { x: 61, y: 8, w: 646, h: 190 },
  ribbon: { x: 87, y: 52, w: 594, h: 62, radius: 14 },
  playheadX: 172,
  pxPerSec: 145,
  buttonGap: 32,
  replayBtn: { x: 208, y: 122, w: 160, h: 64 } as ReplayButtonRect,
  skipBtn: { x: 400, y: 122, w: 160, h: 64 } as ReplayButtonRect,
  replayBtnCentered: { x: 304, y: 122, w: 160, h: 64 } as ReplayButtonRect,
} as const;

export function replayButtonRect(playing: boolean): ReplayButtonRect {
  return playing ? REPLAY_UI.replayBtn : REPLAY_UI.replayBtnCentered;
}

export function skipButtonRect(playing: boolean): ReplayButtonRect | null {
  return playing ? REPLAY_UI.skipBtn : null;
}

function insideRect(x: number, y: number, r: ReplayButtonRect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function replayActionAt(x: number, y: number, playing: boolean): "skip" | "replay" | null {
  const skip = skipButtonRect(playing);
  if (skip && insideRect(x, y, skip)) return "skip";
  if (insideRect(x, y, replayButtonRect(playing))) return "replay";
  return null;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawLoopIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const r = 9;
  ctx.save();
  ctx.strokeStyle = REPLAY_INK;
  ctx.fillStyle = REPLAY_INK;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI * 0.65, Math.PI * 0.85, false);
  ctx.stroke();
  // Arrowhead at the start of the circular loop
  const tipX = cx + Math.cos(-Math.PI * 0.65) * r;
  const tipY = cy + Math.sin(-Math.PI * 0.65) * r;
  ctx.beginPath();
  ctx.moveTo(tipX - 3, tipY - 5);
  ctx.lineTo(tipX + 6, tipY - 1);
  ctx.lineTo(tipX - 1, tipY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSkipIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.fillStyle = REPLAY_INK;
  // Double right-pointing triangles
  for (const dx of [-9, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy - 8);
    ctx.lineTo(cx + dx + 9, cy);
    ctx.lineTo(cx + dx, cy + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawReplayButton(
  ctx: CanvasRenderingContext2D,
  art: ReplayPanelArt | undefined,
  rect: ReplayButtonRect,
  label: string,
  kind: "replay" | "skip",
) {
  const primary = kind === "replay";
  if (art) {
    art.panel(ctx, rect.x, rect.y, rect.w, rect.h, primary ? "ui_btn_primary" : "ui_btn_secondary");
  } else {
    roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
    ctx.fillStyle = primary ? "#ffe694" : "#e7eefc";
    ctx.fill();
    ctx.strokeStyle = "#2b3566";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  if (kind === "replay") drawLoopIcon(ctx, cx - 34, cy);
  else drawSkipIcon(ctx, cx - 34, cy);

  // Matches levelSelect drawButton's text() ink/font style with subtle light outline for crisp contrast.
  ctx.save();
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.strokeText(label, cx + 16, cy);
  ctx.fillStyle = REPLAY_INK;
  ctx.fillText(label, cx + 16, cy);
  ctx.restore();
}

/** Clear-screen replay card & rounded cloud-band note ribbon (M3.4b §5). */
export function drawReplayOverlay(
  ctx: CanvasRenderingContext2D,
  scheduler: Readonly<ReplayScheduler>,
  meta: { readonly title: string; readonly subtitle?: string },
  musicEnabled: boolean,
  art?: ReplayPanelArt,
) {
  const { box, ribbon, playheadX, pxPerSec } = REPLAY_UI;
  ctx.save();

  // Outer panel using game's 9-slice ui_panel
  if (art) {
    art.panel(ctx, box.x, box.y, box.w, box.h, "ui_panel");
  } else {
    roundedRectPath(ctx, box.x, box.y, box.w, box.h, 18);
    ctx.fillStyle = "rgba(255, 252, 245, 0.94)";
    ctx.fill();
    ctx.strokeStyle = "#2b3566";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Header strip: title on left, optional subtitle / muted note on right
  ctx.fillStyle = REPLAY_INK;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(meta.title, box.x + 26, box.y + 24);
  if (meta.subtitle || !musicEnabled) {
    ctx.fillStyle = meta.subtitle ? "#4d5c88" : "#6c7694";
    ctx.textAlign = "right";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(meta.subtitle ?? "音乐已关闭", box.x + box.w - 26, box.y + 24);
  }

  // Rounded cloud-band note ribbon
  ctx.save();
  roundedRectPath(ctx, ribbon.x, ribbon.y, ribbon.w, ribbon.h, ribbon.radius);
  ctx.fillStyle = "rgba(186, 224, 255, 0.42)";
  ctx.fill();
  ctx.strokeStyle = "rgba(63, 108, 214, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();

  // Playhead guide line
  ctx.strokeStyle = "rgba(63, 108, 214, 0.72)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(playheadX, ribbon.y + 4);
  ctx.lineTo(playheadX, ribbon.y + ribbon.h - 4);
  ctx.stroke();

  const elapsed = scheduler.elapsedSec;
  for (const note of scheduler.notes) {
    const nx = playheadX + (note.timeSec - elapsed) * pxPerSec;
    if (nx < ribbon.x - 24 || nx > ribbon.x + ribbon.w + 24) continue;
    const norm = Math.max(0, Math.min(1, (note.midi - 60) / 24));
    const ny = ribbon.y + ribbon.h - 14 - norm * (ribbon.h - 28);
    const skipped = note.rest === true || note.hit === false;
    const active = !skipped && Math.abs(note.timeSec - elapsed) < 0.14 && scheduler.playing;
    const radius = active ? 11 : 7;
    ctx.beginPath();
    ctx.arc(nx, ny, radius, 0, Math.PI * 2);
    if (skipped) {
      // M3.4c Chunk 12: skipped notes render as gray hollow circles (#9AA3B5, 2 px stroke).
      ctx.globalAlpha = 1;
      ctx.strokeStyle = SKIPPED_NOTE_STROKE;
      ctx.lineWidth = 2;
      ctx.stroke();
      continue;
    }
    ctx.globalAlpha = active ? 1 : 0.88;
    ctx.fillStyle = note.color ?? fallbackDegreeColor(note.midi);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.stroke();
      if (note.label) {
        ctx.fillStyle = REPLAY_INK;
        ctx.font = "bold 17px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(note.label, nx, Math.max(ribbon.y + 12, ny - 16));
      }
    }
  }
  ctx.restore();

  // Action buttons: ui_btn_primary (重听) and ui_btn_secondary (跳过); centered when finished
  const replayRect = replayButtonRect(scheduler.playing);
  drawReplayButton(ctx, art, replayRect, "重听", "replay");
  const skipRect = skipButtonRect(scheduler.playing);
  if (skipRect) drawReplayButton(ctx, art, skipRect, "跳过", "skip");

  ctx.restore();
}
