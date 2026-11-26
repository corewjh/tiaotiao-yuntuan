// M3.6 Chunk 61 + M3.6b Chunk 62: Standalone pure-creation Cloud Song clear panel (lives exclusively in subpkg_side4).
// Displays mood + recorded note title, scrolling Muse pitch bars, playback progress, interactive phrase cards
// (tap to audition in card's mood, drag horizontally to reorder), and strictly 4 buttons:
// 播放成曲, 设为/替换/已设为 BGM (with replace confirm), 再来一次 (re-opens mood picker), 返回.
// Zero stars, wallet capsule, crowns, score, or timer. All layout constants: TODO(verify).
import {
  MOOD_MUSIC_PROFILE, MUSE_MAX_MIDI_A6, museColorForDegree, SAMPLE_MIN_MIDI,
} from "../music/index.ts";
import type { BuiltMusicBoxSong, PhraseCard, ReplayPanelArt, ReplayScheduler } from "../music/index.ts";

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
  /** Continuous fractional note index for smooth interpolation. */
  readonly continuousIndex: number;
  /** Continuous eighth-note slot position within the current pass (0..totalMelodySlots). */
  readonly continuousSlot: number;
  readonly inIntro: boolean;
  readonly inGap: boolean;
  readonly inEnding: boolean;
}

export interface MusicBoxClearUiSnapshot {
  readonly playing: boolean;
  readonly paused: boolean;
  readonly finished: boolean;
  readonly bgmSaved: boolean;
  readonly confirmingReplace: boolean;
  readonly noticeMs: number;
  readonly auditioningCardIndex: number | null;
  readonly draggingCardIndex: number | null;
  readonly cursor: MusicBoxPlaybackCursor;
  readonly box: ClearRect;
}

export const SET_BGM_NOTICE_MS = 2000; // TODO(verify)
/** Horizontal drag distance threshold (design px) distinguishing drag-to-reorder from tap-to-audition. TODO(verify) */
export const PHRASE_CARD_DRAG_THRESHOLD_PX = 14;

/**
 * Centered pure-creation clear panel (M3.6 Chunk 61 + M3.6b Chunk 62, 768×1024 design space).
 * Phrase cards sit cleanly above the 4 buttons (2×2 grid) with zero overlap.
 * Pitch bars map C4 (MIDI 60) -> 25% of available bar height linearly to A6 (MIDI 93) -> 100%.
 * TODO(verify)
 */
export const MUSIC_BOX_CLEAR_UI = {
  box: { x: 48, y: 112, w: 672, h: 708 } as ClearRect,
  titleY: 158,
  pitchStrip: { x: 74, y: 192, w: 620, h: 112 } as ClearRect,
  visibleBarsPerScreen: 9,
  pitchBarAvailH: 76,
  pitchBarMinRatio: 0.25, // C4 = 25% of available height, TODO(verify)
  pitchBarMinH: 19,       // 76 * 0.25
  pitchBarMaxH: 76,       // A6 = 100% of available height, TODO(verify)
  playBar: { x: 204, y: 324, w: 360, h: 9 } as ClearRect,
  progressRowY: 328,
  cardHintY: 364,
  cardArea: { x: 74, y: 386, w: 620, h: 184 } as ClearRect,
  cardGap: 14,
  cardMaxW: 180,
  cardH: 168,
  playSongBtn: { x: 74, y: 604, w: 296, h: 80 } as ClearRect,
  setBgmBtn: { x: 398, y: 604, w: 296, h: 80 } as ClearRect,
  retryBtn: { x: 74, y: 706, w: 296, h: 80 } as ClearRect,
  backBtn: { x: 398, y: 706, w: 296, h: 80 } as ClearRect,
  confirmYesBtn: { x: 120, y: 452, w: 244, h: 80 } as ClearRect,
  confirmNoBtn: { x: 404, y: 452, w: 244, h: 80 } as ClearRect,
} as const;

const REPLAY_INK = "#171c44";
const INK_MUTED = "#4d5c88";
const PINK_ACTIVE = "#FF4F9A";

/** Computes the centered bounding rect for phrase card `index` out of `count` cards (zero overlap). TODO(verify) */
export function phraseCardRect(index: number, count: number): ClearRect {
  const n = Math.max(1, count);
  const { cardArea, cardGap, cardMaxW, cardH } = MUSIC_BOX_CLEAR_UI;
  const cardW = Math.min(cardMaxW, Math.floor((cardArea.w - cardGap * (n - 1)) / n));
  const totalW = n * cardW + (n - 1) * cardGap;
  const startX = cardArea.x + Math.floor((cardArea.w - totalW) / 2);
  const y = cardArea.y + Math.floor((cardArea.h - cardH) / 2);
  return {
    x: startX + index * (cardW + cardGap),
    y,
    w: cardW,
    h: cardH,
  };
}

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

function resolvePassCursorPosition(
  song: BuiltMusicBoxSong,
  pass: 1 | 2,
  elapsedSec: number,
): MusicBoxPlaybackCursor {
  const items = song.pass1Notes;
  const n = items.length;
  const totalSlots = Math.max(1, song.totalMelodySlots);
  const t = Math.max(0, elapsedSec);
  let activeIndex = n - 1;
  for (let i = 0; i < n; i++) {
    const startSec = pass === 1 ? items[i].timeSec : items[i].pass2TimeSec;
    const endSec = startSec + items[i].durationSec;
    if (t < endSec - 1e-9) {
      activeIndex = i;
      break;
    }
  }
  const active = items[activeIndex];
  const startSec = pass === 1 ? active.timeSec : active.pass2TimeSec;
  const frac = Math.max(0, Math.min(1, (t - startSec) / Math.max(1e-6, active.durationSec)));
  return {
    pass,
    activeIndex,
    playedCount: activeIndex + 1,
    continuousIndex: Math.min(n - 1, activeIndex + frac),
    continuousSlot: Math.min(totalSlots, active.slotOffset + frac * active.durationSlots),
    inIntro: false,
    inGap: false,
    inEnding: false,
  };
}

/** Maps scheduler elapsedSec into pass 1 / pass 2 active note index, progress count, and slot cursor. */
export function resolveMusicBoxPlaybackCursor(
  song: BuiltMusicBoxSong,
  elapsedSec: number,
  finished: boolean,
): MusicBoxPlaybackCursor {
  const n = song.melodyNoteCount;
  const endSlot = Math.max(0, song.totalMelodySlots - 1);
  if (n <= 0) {
    return { pass: 1, activeIndex: -1, playedCount: 0, continuousIndex: 0, continuousSlot: 0, inIntro: false, inGap: false, inEnding: true };
  }
  const t = Math.max(0, elapsedSec);
  if (finished || t >= song.endingTimeSec - 1e-9) {
    const endPass: 1 | 2 = song.passCount >= 2 ? 2 : 1;
    return { pass: endPass, activeIndex: -1, playedCount: n, continuousIndex: n - 1, continuousSlot: endSlot, inIntro: false, inGap: false, inEnding: true };
  }
  if (song.introDurationSec > 0 && t < song.introDurationSec - 1e-9) {
    return { pass: 1, activeIndex: 0, playedCount: 0, continuousIndex: 0, continuousSlot: 0, inIntro: true, inGap: false, inEnding: false };
  }
  const pass1End = song.introDurationSec + song.pass1DurationSec;
  if (t < pass1End - 1e-9) {
    return resolvePassCursorPosition(song, 1, t);
  }
  if (song.passCount < 2 || t < song.pass2StartSec - 1e-9) {
    return { pass: 1, activeIndex: -1, playedCount: n, continuousIndex: n - 1, continuousSlot: endSlot, inIntro: false, inGap: true, inEnding: false };
  }
  return resolvePassCursorPosition(song, 2, t);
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

function drawPlayIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.fillStyle = REPLAY_INK;
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 9);
  ctx.lineTo(cx + 9, cy);
  ctx.lineTo(cx - 5, cy + 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStyledButton(
  ctx: CanvasRenderingContext2D,
  art: ReplayPanelArt | undefined,
  rect: ClearRect,
  label: string,
  primary: boolean,
  withPlayIcon = false,
  dimmed = false,
) {
  ctx.save();
  if (dimmed) ctx.globalAlpha *= 0.55;
  if (art) {
    art.panel(ctx, rect.x, rect.y, rect.w, rect.h, primary ? "ui_btn_primary" : "ui_btn_secondary");
  } else {
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 18);
    ctx.fillStyle = primary ? "#ffe694" : "#e7eefc";
    ctx.fill();
    ctx.strokeStyle = "#2b3566";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const textX = withPlayIcon ? cx + 14 : cx;
  if (withPlayIcon) drawPlayIcon(ctx, cx - 64, cy);

  ctx.font = "bold 28px sans-serif";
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
  playSong(): void;
  hasCustomBgm(): boolean;
  saveAsBgm(): boolean;
  retryStage(): void;
  goBack(): void;
  auditionCard?(cardIndex: number): void;
  reorderCard?(fromIndex: number, toIndex: number): void;
  onCardsReordered?(): void;
}

export interface MusicBoxClearHeader {
  readonly stageName?: string;
  readonly moodName: string;
  readonly moodColor: string;
  readonly recordedCount: number;
}

interface CardDragState {
  cardIndex: number;
  startX: number;
  currentX: number;
  moved: boolean;
}

/**
 * M3.6 Chunk 61 + M3.6b Chunk 62 standalone pure-creation clear panel:
 * Title (moodName + recorded note count), scrolling pitch bars, progress bar,
 * interactive phrase cards (tap to audition, horizontal drag to reorder), and strictly 4 buttons:
 * 播放成曲, 设为/替换/已设为 BGM, 再来一次, 返回.
 */
export class MusicBoxClearUi {
  bgmSaved = false;
  confirmingReplace = false;
  noticeMs = 0;
  auditioningCardIndex: number | null = null;
  private drag: CardDragState | null = null;

  reset() {
    this.bgmSaved = false;
    this.confirmingReplace = false;
    this.noticeMs = 0;
    this.auditioningCardIndex = null;
    this.drag = null;
  }

  step(elapsedMs: number) {
    if (this.noticeMs > 0) this.noticeMs = Math.max(0, this.noticeMs - Math.max(0, elapsedMs));
  }

  snapshot(
    song: BuiltMusicBoxSong | null,
    scheduler: Pick<ReplayScheduler, "elapsedSec" | "playing" | "paused" | "finished">,
  ): MusicBoxClearUiSnapshot {
    const cursor = song
      ? resolveMusicBoxPlaybackCursor(song, scheduler.elapsedSec, scheduler.finished)
      : { pass: 1 as const, activeIndex: -1, playedCount: 0, continuousIndex: 0, continuousSlot: 0, inIntro: false, inGap: false, inEnding: false };
    return {
      playing: scheduler.playing,
      paused: scheduler.paused,
      finished: scheduler.finished,
      bgmSaved: this.bgmSaved,
      confirmingReplace: this.confirmingReplace,
      noticeMs: this.noticeMs,
      auditioningCardIndex: this.auditioningCardIndex,
      draggingCardIndex: this.drag?.moved ? this.drag.cardIndex : null,
      cursor,
      box: MUSIC_BOX_CLEAR_UI.box,
    };
  }

  private resolveTargetSlot(x: number, count: number): number {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < count; i++) {
      const r = phraseCardRect(i, count);
      const dist = Math.abs(x - (r.x + r.w / 2));
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  }

  touch(
    x: number,
    y: number,
    song: BuiltMusicBoxSong | null,
    _scheduler: Pick<ReplayScheduler, "playing" | "paused" | "finished">,
    actions: MusicBoxClearUiActions,
    cards: readonly PhraseCard[] = [],
  ): boolean {
    if (!song) return false;

    if (this.confirmingReplace) {
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.confirmYesBtn)) {
        this.confirmingReplace = false;
        if (actions.saveAsBgm()) {
          this.bgmSaved = true;
          this.noticeMs = SET_BGM_NOTICE_MS;
        }
        return true;
      }
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.confirmNoBtn)) {
        this.confirmingReplace = false;
        return true;
      }
      return true;
    }

    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.playSongBtn)) {
      this.drag = null;
      this.auditioningCardIndex = null;
      actions.playSong();
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.setBgmBtn)) {
      this.drag = null;
      if (!this.bgmSaved && song.melodyNoteCount > 0) {
        if (actions.hasCustomBgm()) {
          this.confirmingReplace = true;
        } else if (actions.saveAsBgm()) {
          this.bgmSaved = true;
          this.noticeMs = SET_BGM_NOTICE_MS;
        }
      }
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.retryBtn)) {
      this.drag = null;
      actions.retryStage();
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.backBtn)) {
      this.drag = null;
      actions.goBack();
      return true;
    }

    if (cards.length > 0) {
      for (let i = 0; i < cards.length; i++) {
        if (hitRect(x, y, phraseCardRect(i, cards.length))) {
          this.drag = { cardIndex: i, startX: x, currentX: x, moved: false };
          return true;
        }
      }
    }
    return false;
  }

  touchMove(
    x: number,
    _y: number,
    cards: readonly PhraseCard[],
    actions: MusicBoxClearUiActions,
  ) {
    if (!this.drag || cards.length === 0) return;
    this.drag.currentX = x;
    if (!this.drag.moved && Math.abs(x - this.drag.startX) >= PHRASE_CARD_DRAG_THRESHOLD_PX) {
      this.drag.moved = true;
    }
    if (!this.drag.moved || cards.length < 2) return;
    const target = this.resolveTargetSlot(x, cards.length);
    if (target !== this.drag.cardIndex) {
      const from = this.drag.cardIndex;
      actions.reorderCard?.(from, target);
      if (this.auditioningCardIndex === from) this.auditioningCardIndex = target;
      else if (this.auditioningCardIndex !== null) this.auditioningCardIndex = null;
      const newRect = phraseCardRect(target, cards.length);
      this.drag.cardIndex = target;
      this.drag.startX = newRect.x + newRect.w / 2;
      this.bgmSaved = false;
    }
  }

  touchEnd(
    x: number,
    _y: number,
    cards: readonly PhraseCard[],
    actions: MusicBoxClearUiActions,
  ): boolean {
    if (!this.drag) return false;
    const state = this.drag;
    if (x >= 0 && cards.length > 0) {
      this.touchMove(x, _y, cards, actions);
    }
    this.drag = null;
    if (state.moved) {
      actions.onCardsReordered?.();
      return true;
    }
    if (x >= 0 && state.cardIndex >= 0 && state.cardIndex < cards.length) {
      this.auditioningCardIndex = state.cardIndex;
      actions.auditionCard?.(state.cardIndex);
      return true;
    }
    return false;
  }

  draw(
    ctx: CanvasRenderingContext2D,
    art: ReplayPanelArt | undefined,
    song: BuiltMusicBoxSong,
    scheduler: Pick<ReplayScheduler, "elapsedSec" | "playing" | "paused" | "finished">,
    musicEnabled: boolean,
    hasCustomBgm = false,
    header?: MusicBoxClearHeader,
    cards: readonly PhraseCard[] = [],
  ) {
    const { box, titleY, playBar, progressRowY } = MUSIC_BOX_CLEAR_UI;
    const snap = this.snapshot(song, scheduler);
    const totalCount = song.melodyNoteCount;
    const recordedCount = header?.recordedCount ?? song.sourceNoteCount;
    const moodName = header?.moodName ?? "清晨";
    const moodColor = header?.moodColor ?? "#56CCF2";

    ctx.save();
    // 1. Unified game-style outer panel (ui_panel)
    if (art) {
      art.panel(ctx, box.x, box.y, box.w, box.h, "ui_panel");
    } else {
      roundRectPath(ctx, box.x, box.y, box.w, box.h, 24);
      ctx.fillStyle = "rgba(255, 252, 245, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#2b3566";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // 2. Header: stage name (with instrument) + mood name + recorded note count (zero stars/wallet/crowns/time)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (header?.stageName) {
      ctx.fillStyle = REPLAY_INK;
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(header.stageName, box.x + box.w / 2, titleY - 14);
      ctx.fillStyle = INK_MUTED;
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(`${moodName} · 已录 ${recordedCount} 音`, box.x + box.w / 2, titleY + 15);
    } else {
      ctx.fillStyle = REPLAY_INK;
      ctx.font = "bold 34px sans-serif";
      ctx.fillText(`${moodName} · 已录 ${recordedCount} 音`, box.x + box.w / 2, titleY);
    }

    if (this.confirmingReplace) {
      ctx.fillStyle = REPLAY_INK;
      ctx.font = "bold 30px sans-serif";
      ctx.fillText("替换当前 BGM？", box.x + box.w / 2, box.y + 240);
      drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.confirmYesBtn, "确认替换", true);
      drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.confirmNoBtn, "取消", false);
      ctx.restore();
      return;
    }

    // 3. Scrolling Muse pitch-bar strip (C4=25% .. A6=100% linear height)
    this.drawPitchStrip(ctx, song, snap.cursor);

    // 4. Playback progress bar + single-pass/audition indicator + "n / N"
    const playedCount = snap.cursor.playedCount;
    const auditioning = this.auditioningCardIndex !== null && cards[this.auditioningCardIndex];
    const passLabel = this.noticeMs > 0
      ? "已设为游戏 BGM"
      : !musicEnabled
        ? "音乐已关"
        : auditioning
          ? `试听乐句 #${auditioning.id}`
          : snap.cursor.inIntro
            ? "前奏"
            : scheduler.finished || snap.cursor.inEnding
              ? "播放完毕"
              : "成曲播放";

    ctx.fillStyle = this.noticeMs > 0 ? "#239d78" : INK_MUTED;
    ctx.font = "bold 18px sans-serif";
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

    roundRectPath(ctx, playBar.x, playBar.y, playBar.w, playBar.h, 4.5);
    ctx.fillStyle = "rgba(43, 53, 102, 0.16)";
    ctx.fill();
    const playRatio = scheduler.finished || snap.cursor.inEnding
      ? 1
      : totalCount > 0 ? playedCount / totalCount : 1;
    if (playRatio > 0) {
      roundRectPath(ctx, playBar.x, playBar.y, Math.max(playBar.h, Math.round(playBar.w * playRatio)), playBar.h, 4.5);
      ctx.fillStyle = snap.cursor.pass === 2 ? PINK_ACTIVE : moodColor;
      ctx.fill();
    }

    // 5. Phrase cards row (M3.6b Chunk 62): tap to audition, drag horizontally to reorder
    this.drawPhraseCards(ctx, cards, snap.cursor, scheduler.playing);

    // 6. Strictly 4 buttons: 播放成曲, 设为/替换/已设为 BGM, 再来一次, 返回
    drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.playSongBtn, "播放成曲", true, true, !musicEnabled || totalCount === 0);
    const bgmLabel = this.bgmSaved ? "已设为 BGM" : hasCustomBgm ? "替换 BGM" : "设为 BGM";
    drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.setBgmBtn, bgmLabel, false, false, this.bgmSaved || totalCount === 0);
    drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.retryBtn, "再来一次", false);
    drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.backBtn, "返回", false);

    ctx.restore();
  }

  private drawPhraseCards(
    ctx: CanvasRenderingContext2D,
    cards: readonly PhraseCard[],
    cursor: MusicBoxPlaybackCursor,
    playing: boolean,
  ) {
    const { box, cardHintY, cardArea } = MUSIC_BOX_CLEAR_UI;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (cards.length === 0) {
      ctx.fillStyle = INK_MUTED;
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("未收集乐句卡 · 按整段录音成曲", box.x + box.w / 2, cardArea.y + cardArea.h / 2);
      ctx.restore();
      return;
    }

    ctx.fillStyle = INK_MUTED;
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("点卡片试听 · 左右拖动换顺序", box.x + box.w / 2, cardHintY);

    const draggedIdx = this.drag?.moved ? this.drag.cardIndex : -1;
    const drawSingleCard = (index: number, lifted: boolean) => {
      const card = cards[index];
      const profile = MOOD_MUSIC_PROFILE[card.moodId];
      const baseRect = phraseCardRect(index, cards.length);
      const dx = lifted && this.drag ? this.drag.currentX - this.drag.startX : 0;
      const rect: ClearRect = {
        x: Math.max(cardArea.x - 10, Math.min(cardArea.x + cardArea.w - baseRect.w + 10, baseRect.x + dx)),
        y: baseRect.y - (lifted ? 8 : 0),
        w: baseRect.w,
        h: baseRect.h,
      };
      const isAuditioning = this.auditioningCardIndex === index && playing;
      const isHighlighted = lifted || isAuditioning;

      ctx.save();
      roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
      ctx.fillStyle = profile.moodBg;
      ctx.fill();
      ctx.strokeStyle = isHighlighted ? PINK_ACTIVE : profile.moodColor;
      ctx.lineWidth = isHighlighted ? 4 : 2.5;
      ctx.stroke();

      // Header: card label + mood name
      ctx.fillStyle = REPLAY_INK;
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`乐句 ${card.id}`, rect.x + rect.w / 2, rect.y + 24);

      ctx.fillStyle = profile.moodColor;
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(profile.moodName, rect.x + rect.w / 2, rect.y + 47);

      // Mini pitch bar silhouette for the card's notes (up to 8)
      const innerPad = 12;
      const barsX = rect.x + innerPad;
      const barsW = rect.w - innerPad * 2;
      const barsBottom = rect.y + rect.h - 42;
      const maxBarH = 54;
      const noteCount = Math.max(1, card.notes.length);
      const stepW = barsW / noteCount;
      const barW = Math.max(5, Math.min(14, stepW - 3));
      for (let k = 0; k < card.notes.length; k++) {
        const note = card.notes[k];
        const norm = Math.max(0.2, Math.min(1, (note.midi - SAMPLE_MIN_MIDI) / Math.max(1, MUSE_MAX_MIDI_A6 - SAMPLE_MIN_MIDI)));
        const h = Math.round(maxBarH * norm);
        const bx = barsX + k * stepW + (stepW - barW) / 2;
        const by = barsBottom - h;
        const noteActive = isAuditioning && cursor.activeIndex === k;
        roundRectPath(ctx, bx, by, barW, h, 3);
        ctx.fillStyle = noteActive ? PINK_ACTIVE : museColorForDegree(note.degree).hex;
        ctx.fill();
      }

      // Footer: note count + audition indicator
      ctx.fillStyle = isAuditioning ? PINK_ACTIVE : INK_MUTED;
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(
        isAuditioning ? "试听中" : `${card.notes.length} 音 · 试听`,
        rect.x + rect.w / 2,
        rect.y + rect.h - 18,
      );
      ctx.restore();
    };

    for (let i = 0; i < cards.length; i++) {
      if (i === draggedIdx) continue;
      drawSingleCard(i, false);
    }
    if (draggedIdx >= 0 && draggedIdx < cards.length) {
      drawSingleCard(draggedIdx, true);
    }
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
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("暂无音符", strip.x + strip.w / 2, strip.y + strip.h / 2);
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(strip.x + 3, strip.y + 3, strip.w - 6, strip.h - 6);
    ctx.clip();

    const barStep = strip.w / MUSIC_BOX_CLEAR_UI.visibleBarsPerScreen;
    const baseBarW = 40;
    const anchorX = strip.x + strip.w * (2 / 3);
    const baselineY = strip.y + strip.h - 26;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const cx = anchorX + (i - cursor.continuousIndex) * barStep;
      if (cx < strip.x - barStep || cx > strip.x + strip.w + barStep) continue;

      const isActive = !cursor.inIntro && i === cursor.activeIndex;
      const isPlayed = !cursor.inIntro && (cursor.inGap || cursor.inEnding || (cursor.activeIndex >= 0 && i < cursor.activeIndex));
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

      ctx.fillStyle = isActive ? PINK_ACTIVE : REPLAY_INK;
      ctx.font = isActive ? "bold 14px sans-serif" : "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.noteName, cx, baselineY + 10);

      if (item.cloudKind === "spring") {
        drawSpiralIcon(ctx, cx, baselineY + 21, 4.5, isActive ? PINK_ACTIVE : "#2b8cb0");
      }
      ctx.restore();
    }

    ctx.restore();
  }
}
