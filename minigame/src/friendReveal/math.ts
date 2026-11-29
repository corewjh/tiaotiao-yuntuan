// M3.9 Block 77: Pure timeline, text-wrap, and safe-viewport layout math (Node-testable, zero wx/DOM).
import type { CharacterId } from "../core/types.ts";
import type { FxViewport } from "../render/celebration.ts";
import { FRIEND_REVEAL } from "./constants.ts";

export interface FriendRevealState {
  readonly character: CharacterId;
  readonly line: string;
  elapsed: number;
  soundPlayed: boolean;
  dismissing: boolean;
  fadeElapsed: number;
  done: boolean;
}

export interface FriendRevealPose {
  readonly dimAlpha: number;
  readonly raysAlpha: number;
  readonly rayAngleRad: number;
  readonly cloudProgress: number; // 0 = not started, 0..1 active, 1 = dispersed
  readonly charVisible: boolean;
  readonly charFrame: string;
  readonly charLift: number;
  readonly charSx: number;
  readonly charSy: number;
  readonly revealPop: number; // 0..1+ back-eased scale for title/name/bubble
  readonly revealAlpha: number;
  readonly starsAlpha: number;
  readonly promptAlpha: number;
  readonly overallAlpha: number;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface FriendRevealLayout {
  readonly centerX: number;
  readonly titleY: number;
  readonly titleScale: number;
  readonly titleBox: Rect;
  readonly nameY: number;
  readonly nameBox: Rect;
  readonly charLandY: number;
  readonly charScale: number;
  readonly charWidth: number;
  readonly charHeight: number;
  readonly jumpHeight: number;
  readonly charLandBox: Rect;
  readonly charPeakBox: Rect;
  readonly bubbleBox: Rect;
  readonly promptY: number;
  readonly promptBox: Rect;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function easeOutQuad(t: number): number {
  const u = clamp01(t);
  return 1 - (1 - u) * (1 - u);
}

function easeOutBack(t: number, overshoot = 1.9): number {
  const u = clamp01(t) - 1;
  return 1 + (overshoot + 1) * u * u * u + overshoot * u * u;
}

export function createFriendRevealState(character: CharacterId, line = ""): FriendRevealState {
  return {
    character,
    line,
    elapsed: 0,
    soundPlayed: false,
    dismissing: false,
    fadeElapsed: 0,
    done: false,
  };
}

export function advanceFriendRevealState(
  state: FriendRevealState,
  elapsedMs: number,
  paused = false,
): { readonly sound: "new_friend" | null; readonly done: boolean } {
  if (paused || state.done) return { sound: null, done: state.done };
  const dt = Math.max(0, elapsedMs);
  state.elapsed += dt;
  let sound: "new_friend" | null = null;
  if (!state.soundPlayed && state.elapsed >= FRIEND_REVEAL.jumpStartMs) {
    state.soundPlayed = true;
    sound = "new_friend";
  }
  if (state.dismissing) {
    state.fadeElapsed += dt;
    if (state.fadeElapsed >= FRIEND_REVEAL.fadeOutMs) {
      state.done = true;
    }
  }
  return { sound, done: state.done };
}

export function tapFriendRevealState(state: FriendRevealState): boolean {
  if (state.done || state.dismissing) return false;
  if (state.elapsed < FRIEND_REVEAL.tapUnlockMs) return false;
  state.dismissing = true;
  state.fadeElapsed = 0;
  return true;
}

/** Character frame sequence during jump arc -> landing squash -> gentle idle loop. */
export function selectFriendFrame(character: CharacterId, elapsedMs: number): string {
  const f = FRIEND_REVEAL;
  const prefix = character === 0 ? "player" : `p${character}`;
  if (elapsedMs < f.jumpStartMs) return `${prefix}_land`;
  if (elapsedMs < f.jumpEndMs) {
    const u = (elapsedMs - f.jumpStartMs) / (f.jumpEndMs - f.jumpStartMs);
    if (u < 0.35) {
      const idx = Math.min(2, Math.floor((u / 0.35) * 3));
      return `${prefix}_rise_${idx}`;
    }
    if (u < 0.6) {
      const idx = Math.min(2, Math.floor(((u - 0.35) / 0.25) * 3));
      return `${prefix}_dbl_${idx}`;
    }
    if (u < 0.96) {
      const idx = Math.min(1, Math.floor(((u - 0.6) / 0.36) * 2));
      return `${prefix}_fall_${idx}`;
    }
    return `${prefix}_land`;
  }
  if (elapsedMs < f.jumpEndMs + f.squashMs) {
    return `${prefix}_land`;
  }
  const idleSec = (elapsedMs - f.jumpEndMs - f.squashMs) / 1000;
  const hop = Math.abs(Math.sin(idleSec * Math.PI * f.idleFloatHz));
  return hop > 0.45 ? `${prefix}_rise_0` : `${prefix}_land`;
}

export function computeFriendRevealPose(state: Readonly<FriendRevealState>, jumpHeight: number = FRIEND_REVEAL.jumpHeightPx): FriendRevealPose {
  const f = FRIEND_REVEAL;
  const t = state.elapsed;
  const overallAlpha = state.dismissing ? clamp01(1 - state.fadeElapsed / f.fadeOutMs) : 1;

  // Phase 1 (0–250 ms): dim & rotating warm-white rays fade in
  const introT = easeOutQuad(t / f.introMs);
  const dimAlpha = f.dimAlpha * introT;
  const raysAlpha = f.rayAlpha * introT;
  const rayAngleRad = (t / 1000) * (f.rayDegPerSec * Math.PI) / 180;

  // Phase 2 (250–900 ms): cloud burst + character jump arc + squash-stretch landing
  const cloudProgress = t < f.jumpStartMs ? 0 : clamp01((t - f.jumpStartMs) / f.cloudDurationMs);
  const charVisible = t >= f.jumpStartMs;
  let charLift = 0;
  let charSx = 1;
  let charSy = 1;
  if (t >= f.jumpStartMs && t < f.jumpEndMs) {
    const u = (t - f.jumpStartMs) / (f.jumpEndMs - f.jumpStartMs);
    charLift = 4 * u * (1 - u) * jumpHeight;
    const popScale = u < 0.2 ? 0.4 + 0.6 * easeOutQuad(u / 0.2) : 1;
    // Slight stretch while rising, return to neutral near apex
    const stretch = u < 0.35 ? 1 + 0.08 * (1 - u / 0.35) : 1;
    charSx = popScale / Math.sqrt(stretch);
    charSy = popScale * stretch;
  } else if (t >= f.jumpEndMs && t < f.jumpEndMs + f.squashMs) {
    const u = easeOutQuad((t - f.jumpEndMs) / f.squashMs);
    charSx = f.squashSx + (1 - f.squashSx) * u;
    charSy = f.squashSy + (1 - f.squashSy) * u;
  } else if (t >= f.jumpEndMs + f.squashMs) {
    const idleSec = (t - f.jumpEndMs - f.squashMs) / 1000;
    charLift = Math.abs(Math.sin(idleSec * Math.PI * f.idleFloatHz)) * f.idleFloatPx;
  }

  // Phase 3 (>= 900 ms): title, nameplate, bubble, and ambient stars appear
  const revealT = t < f.jumpEndMs ? 0 : clamp01((t - f.jumpEndMs) / f.revealPopMs);
  const revealPop = revealT <= 0 ? 0 : easeOutBack(revealT, 1.8);
  const revealAlpha = revealT <= 0 ? 0 : clamp01(revealT * 1.4);
  const starsAlpha = t < f.jumpEndMs ? 0 : clamp01((t - f.jumpEndMs) / 300);

  // Prompt: always visible near bottom with gentle breathing (brightens slightly once tappable)
  const breath = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin((t / 350) * Math.PI));
  const promptAlpha = introT * (t >= f.tapUnlockMs ? breath : 0.45 * breath);

  return {
    dimAlpha,
    raysAlpha,
    rayAngleRad,
    cloudProgress,
    charVisible,
    charFrame: selectFriendFrame(state.character, t),
    charLift,
    charSx,
    charSy,
    revealPop,
    revealAlpha,
    starsAlpha,
    promptAlpha,
    overallAlpha,
  };
}

/** Auto-wrap Chinese/mixed dialogue lines so every line fits inside maxTextWidth. */
export function wrapBubbleText(
  text: string,
  maxTextWidth: number,
  measure: (segment: string) => number,
): string[] {
  if (!text) return [];
  const limit = Math.max(32, maxTextWidth);
  const lines: string[] = [];
  let current = "";
  for (const ch of text) {
    if (ch === "\n") {
      lines.push(current);
      current = "";
      continue;
    }
    const candidate = current + ch;
    if (current.length > 0 && measure(candidate) > limit) {
      lines.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }
  if (current.length > 0) lines.push(current);
  return lines;
}

/** Compute guaranteed in-viewport layout for every cutscene element across short, tall, and wide screens. */
export function computeFriendRevealLayout(
  view: FxViewport,
  lines: readonly string[],
  maxMeasuredLineWidth: number,
): FriendRevealLayout {
  const f = FRIEND_REVEAL;
  const padX = Math.min(24, view.width * 0.04);
  const padTop = Math.max(36, Math.min(64, view.height * 0.06));
  const padBottom = Math.max(32, Math.min(54, view.height * 0.05));
  const centerX = view.x + view.width / 2;
  const safeTop = view.y + padTop;
  const safeBottom = view.y + view.height - padBottom;
  const safeW = view.width - padX * 2;
  const safeH = Math.max(320, safeBottom - safeTop);

  // Prompt sits at bottom of safe area
  const promptH = f.promptFontSize + 8;
  const promptY = safeBottom - promptH / 2;
  const promptW = Math.min(safeW, f.promptText.length * f.promptFontSize + 24);
  const promptBox: Rect = { x: centerX - promptW / 2, y: promptY - promptH / 2, w: promptW, h: promptH };

  // Title & nameplate at top of safe area
  const titleScale = Math.min(1, safeW / (348 * 1.15));
  const titleW = 348 * titleScale;
  const titleH = 44 * titleScale;
  const titleY = safeTop + (titleH * 1.15) / 2;
  const titleBox: Rect = { x: centerX - titleW / 2, y: titleY - titleH / 2, w: titleW, h: titleH };

  const nameW = Math.min(safeW, 116 * Math.min(1.15, titleScale * 1.1));
  const nameH = 32 * Math.min(1.15, titleScale * 1.1);
  const nameY = titleBox.y + titleBox.h + 14 + nameH / 2;
  const nameBox: Rect = { x: centerX - nameW / 2, y: nameY - nameH / 2, w: nameW, h: nameH };

  // Speech bubble width <= 80% screen width and strictly inside safeW
  const hasBubble = lines.length > 0;
  const maxBubbleW = Math.min(view.width * f.bubbleMaxWidthRatio, f.bubbleMaxWidthPx, safeW);
  const bubbleW = hasBubble ? Math.min(maxBubbleW, Math.max(220, maxMeasuredLineWidth + f.bubblePadX * 2)) : 0;
  const bubbleH = hasBubble ? lines.length * f.bubbleLineHeight + f.bubblePadY * 2 : 0;

  // Reserve space below character for bubble + tail + gap to prompt
  const belowCharReserve = hasBubble ? f.bubbleTailHeight + 18 + bubbleH + 26 : 36;
  const availableForCharAndGap = Math.max(120, (promptBox.y - belowCharReserve) - (nameBox.y + nameBox.h + 16));

  // Character scale (~2.2x on standard/tall phones; gracefully shrinks only on ultra-short viewports)
  const maxCharScale = Math.min(f.charScale, (availableForCharAndGap * 0.92) / f.charBaseHeight, (safeW * 0.62) / f.charBaseWidth);
  const charScale = Math.max(1.0, maxCharScale);
  const charWidth = f.charBaseWidth * charScale;
  const charHeight = f.charBaseHeight * charScale;

  // Position character landing anchor in middle-lower band, keeping room above for name & below for bubble
  const idealLandY = view.y + view.height * 0.62;
  const maxLandY = promptBox.y - belowCharReserve;
  const minLandY = nameBox.y + nameBox.h + 16 + charHeight;
  const charLandY = Math.max(minLandY, Math.min(idealLandY, maxLandY));

  // Clamp jump height so peak of jump never leaves safe viewport top
  const maxSafeJump = Math.max(48, charLandY - charHeight - (view.y + 12));
  const jumpHeight = Math.min(f.jumpHeightPx, maxSafeJump);

  const charLandBox: Rect = {
    x: centerX - charWidth / 2,
    y: charLandY - charHeight,
    w: charWidth,
    h: charHeight,
  };
  const charPeakBox: Rect = {
    x: centerX - charWidth / 2,
    y: charLandY - charHeight - jumpHeight,
    w: charWidth,
    h: charHeight,
  };

  const bubbleY = hasBubble
    ? Math.min(promptBox.y - 20 - bubbleH, charLandY + f.bubbleTailHeight + 18)
    : charLandY;
  const bubbleBox: Rect = {
    x: centerX - bubbleW / 2,
    y: bubbleY,
    w: bubbleW,
    h: bubbleH,
  };

  return {
    centerX,
    titleY,
    titleScale,
    titleBox,
    nameY,
    nameBox,
    charLandY,
    charScale,
    charWidth,
    charHeight,
    jumpHeight,
    charLandBox,
    charPeakBox,
    bubbleBox,
    promptY,
    promptBox,
  };
}
