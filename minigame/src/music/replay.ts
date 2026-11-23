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

/** Clear-screen replay banner layout above the settlement panel (panel starts at y=207). */
export const REPLAY_UI = {
  box: { x: 61, y: 24, w: 646, h: 168 },
  ribbon: { x: 78, y: 92, w: 612, h: 86 },
  playheadX: 164,
  pxPerSec: 145,
  replayBtn: { x: 472, y: 36, w: 102, h: 42 } as ReplayButtonRect,
  skipBtn: { x: 586, y: 36, w: 102, h: 42 } as ReplayButtonRect,
} as const;

function insideRect(x: number, y: number, r: ReplayButtonRect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function replayActionAt(x: number, y: number, playing: boolean): "skip" | "replay" | null {
  if (playing && insideRect(x, y, REPLAY_UI.skipBtn)) return "skip";
  if (insideRect(x, y, REPLAY_UI.replayBtn)) return "replay";
  return null;
}

/** Basic Canvas cloud-band scrolling note visualization for the clear screen (M3.4 §4). */
export function drawReplayOverlay(
  ctx: CanvasRenderingContext2D,
  scheduler: Readonly<ReplayScheduler>,
  meta: { readonly title: string; readonly subtitle?: string },
  musicEnabled: boolean,
) {
  const { box, ribbon, playheadX, pxPerSec, replayBtn, skipBtn } = REPLAY_UI;
  ctx.save();
  // Soft rounded card above settlement panel
  ctx.fillStyle = "rgba(255, 252, 245, 0.92)";
  ctx.strokeStyle = "#2b3566";
  ctx.lineWidth = 3;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.strokeRect(box.x, box.y, box.w, box.h);

  // Title & optional subtitle
  ctx.fillStyle = "#171c44";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText(meta.title, box.x + 20, box.y + 34);
  if (meta.subtitle) {
    ctx.fillStyle = "#4d5c88";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText(meta.subtitle, box.x + 20, box.y + 66);
  } else if (!musicEnabled) {
    ctx.fillStyle = "#6c7694";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("音乐已关闭", box.x + 20, box.y + 66);
  }

  // Action pills: 重听 / 跳过
  const drawPill = (rect: ReplayButtonRect, label: string, fill: string) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = "#2b3566";
    ctx.lineWidth = 2;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = "#171c44";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2);
  };
  drawPill(replayBtn, "重听", "#ffe694");
  if (scheduler.playing) drawPill(skipBtn, "跳过", "#e7eefc");

  // Cloud-band track
  ctx.fillStyle = "rgba(186, 224, 255, 0.38)";
  ctx.fillRect(ribbon.x, ribbon.y, ribbon.w, ribbon.h);
  // Playhead guide line
  ctx.strokeStyle = "rgba(63, 108, 214, 0.72)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(playheadX, ribbon.y + 4);
  ctx.lineTo(playheadX, ribbon.y + ribbon.h - 4);
  ctx.stroke();

  // Clip notes inside the cloud ribbon
  ctx.beginPath();
  ctx.rect(ribbon.x, ribbon.y, ribbon.w, ribbon.h);
  ctx.clip();

  const elapsed = scheduler.elapsedSec;
  for (const note of scheduler.notes) {
    const nx = playheadX + (note.timeSec - elapsed) * pxPerSec;
    if (nx < ribbon.x - 24 || nx > ribbon.x + ribbon.w + 24) continue;
    const norm = Math.max(0, Math.min(1, (note.midi - 60) / 24));
    const ny = ribbon.y + ribbon.h - 14 - norm * (ribbon.h - 28);
    const active = Math.abs(note.timeSec - elapsed) < 0.14 && scheduler.playing;
    const radius = active ? 11 : 7;
    ctx.globalAlpha = note.hit === false ? 0.35 : active ? 1 : 0.85;
    ctx.fillStyle = note.color ?? (active ? "#ff9f43" : "#4b7bec");
    ctx.beginPath();
    ctx.arc(nx, ny, radius, 0, Math.PI * 2);
    ctx.fill();
    if (note.label && active) {
      ctx.fillStyle = "#171c44";
      ctx.font = "bold 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(note.label, nx, ny - 16);
    }
  }
  ctx.restore();
}
