"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// minigame/src/friendReveal/index.ts
var index_exports = {};
__export(index_exports, {
  FRIEND_REVEAL: () => FRIEND_REVEAL,
  advance: () => advance,
  advanceFriendRevealState: () => advanceFriendRevealState,
  computeFriendRevealLayout: () => computeFriendRevealLayout,
  computeFriendRevealPose: () => computeFriendRevealPose,
  create: () => create,
  createFriendRevealState: () => createFriendRevealState,
  draw: () => draw,
  drawFriendReveal: () => drawFriendReveal,
  handleTap: () => handleTap,
  selectFriendFrame: () => selectFriendFrame,
  tapFriendRevealState: () => tapFriendRevealState,
  version: () => version,
  wrapBubbleText: () => wrapBubbleText
});
module.exports = __toCommonJS(index_exports);

// minigame/src/friendReveal/constants.ts
var FRIEND_REVEAL = {
  /** Wait after resultCrownsReady before opening the cutscene (ms). TODO(verify) */
  triggerDelayMs: 300,
  /** Phase 1: dim & rays fade-in duration (ms). TODO(verify) */
  introMs: 250,
  /** Phase 2: jump-out from cloud start & landing time (ms). TODO(verify) */
  jumpStartMs: 250,
  jumpEndMs: 900,
  jumpHeightPx: 180,
  /** Landing squash & stretch recovery duration (ms). TODO(verify) */
  squashMs: 120,
  squashSx: 1.15,
  squashSy: 0.85,
  /** Phase 3: title/bubble reveal pop duration (ms) & idle float. TODO(verify) */
  revealPopMs: 260,
  idleFloatHz: 1,
  idleFloatPx: 8,
  /** Minimum elapsed ms after popup before a tap can dismiss. TODO(verify) */
  tapUnlockMs: 600,
  /** Fade-out duration after valid dismiss tap (ms). TODO(verify) */
  fadeOutMs: 250,
  /** Backdrop dim & rotating warm-white rays. TODO(verify) */
  dimColor: "rgba(23, 28, 68, 0.6)",
  dimAlpha: 0.6,
  rayCount: 12,
  rayDegPerSec: 30,
  rayColor: "#fff2d4",
  rayAlpha: 0.34,
  rayHalfAngleRad: 0.13,
  glowRadius: 240,
  /** Cloud burst (10–14 puffs) & ambient gold stars (6–10). TODO(verify) */
  cloudCount: 12,
  cloudDurationMs: 520,
  starCount: 8,
  starColor: "#ffd76a",
  starStroke: "#2B3566",
  /** Character scale relative to in-game 96x112 frame (~2.2x). TODO(verify) */
  charBaseWidth: 96,
  charBaseHeight: 112,
  charScale: 2.2,
  /** Speech bubble styling & wrap bounds. TODO(verify) */
  bubbleMaxWidthRatio: 0.8,
  bubbleMaxWidthPx: 614,
  bubblePadX: 28,
  bubblePadY: 18,
  bubbleFontSize: 28,
  bubbleLineHeight: 40,
  bubbleRadius: 24,
  bubbleTailHeight: 16,
  bubbleBg: "#ffffff",
  bubbleBorder: "#2B3566",
  bubbleTextColor: "#2B3566",
  /** Bottom dismiss prompt. TODO(verify) */
  promptText: "\u70B9\u51FB\u7EE7\u7EED",
  promptFontSize: 26,
  promptColor: "#ffffff",
  promptOutline: "#171c44",
  /** Fallback Chinese labels if atlas frames are absent in mocks. */
  fallbackNames: {
    1: "\u7C89\u7C89\u56E2",
    2: "\u61D2\u61D2\u56E2",
    3: "\u86CB\u86CB\u56E2"
  },
  fallbackTitle: "\u65B0\u4F19\u4F34\u52A0\u5165\uFF01"
};

// minigame/src/friendReveal/math.ts
function clamp01(v) {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}
function easeOutQuad(t) {
  const u = clamp01(t);
  return 1 - (1 - u) * (1 - u);
}
function easeOutBack(t, overshoot = 1.9) {
  const u = clamp01(t) - 1;
  return 1 + (overshoot + 1) * u * u * u + overshoot * u * u;
}
function createFriendRevealState(character, line = "") {
  return {
    character,
    line,
    elapsed: 0,
    soundPlayed: false,
    dismissing: false,
    fadeElapsed: 0,
    done: false
  };
}
function advanceFriendRevealState(state, elapsedMs, paused = false) {
  if (paused || state.done) return { sound: null, done: state.done };
  const dt = Math.max(0, elapsedMs);
  state.elapsed += dt;
  let sound = null;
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
function tapFriendRevealState(state) {
  if (state.done || state.dismissing) return false;
  if (state.elapsed < FRIEND_REVEAL.tapUnlockMs) return false;
  state.dismissing = true;
  state.fadeElapsed = 0;
  return true;
}
function selectFriendFrame(character, elapsedMs) {
  const f = FRIEND_REVEAL;
  const prefix = character === 0 ? "player" : `p${character}`;
  if (elapsedMs < f.jumpStartMs) return `${prefix}_land`;
  if (elapsedMs < f.jumpEndMs) {
    const u = (elapsedMs - f.jumpStartMs) / (f.jumpEndMs - f.jumpStartMs);
    if (u < 0.35) {
      const idx = Math.min(2, Math.floor(u / 0.35 * 3));
      return `${prefix}_rise_${idx}`;
    }
    if (u < 0.6) {
      const idx = Math.min(2, Math.floor((u - 0.35) / 0.25 * 3));
      return `${prefix}_dbl_${idx}`;
    }
    if (u < 0.96) {
      const idx = Math.min(1, Math.floor((u - 0.6) / 0.36 * 2));
      return `${prefix}_fall_${idx}`;
    }
    return `${prefix}_land`;
  }
  if (elapsedMs < f.jumpEndMs + f.squashMs) {
    return `${prefix}_land`;
  }
  const idleSec = (elapsedMs - f.jumpEndMs - f.squashMs) / 1e3;
  const hop = Math.abs(Math.sin(idleSec * Math.PI * f.idleFloatHz));
  return hop > 0.45 ? `${prefix}_rise_0` : `${prefix}_land`;
}
function computeFriendRevealPose(state, jumpHeight = FRIEND_REVEAL.jumpHeightPx) {
  const f = FRIEND_REVEAL;
  const t = state.elapsed;
  const overallAlpha = state.dismissing ? clamp01(1 - state.fadeElapsed / f.fadeOutMs) : 1;
  const introT = easeOutQuad(t / f.introMs);
  const dimAlpha = f.dimAlpha * introT;
  const raysAlpha = f.rayAlpha * introT;
  const rayAngleRad = t / 1e3 * (f.rayDegPerSec * Math.PI) / 180;
  const cloudProgress = t < f.jumpStartMs ? 0 : clamp01((t - f.jumpStartMs) / f.cloudDurationMs);
  const charVisible = t >= f.jumpStartMs;
  let charLift = 0;
  let charSx = 1;
  let charSy = 1;
  if (t >= f.jumpStartMs && t < f.jumpEndMs) {
    const u = (t - f.jumpStartMs) / (f.jumpEndMs - f.jumpStartMs);
    charLift = 4 * u * (1 - u) * jumpHeight;
    const popScale = u < 0.2 ? 0.4 + 0.6 * easeOutQuad(u / 0.2) : 1;
    const stretch = u < 0.35 ? 1 + 0.08 * (1 - u / 0.35) : 1;
    charSx = popScale / Math.sqrt(stretch);
    charSy = popScale * stretch;
  } else if (t >= f.jumpEndMs && t < f.jumpEndMs + f.squashMs) {
    const u = easeOutQuad((t - f.jumpEndMs) / f.squashMs);
    charSx = f.squashSx + (1 - f.squashSx) * u;
    charSy = f.squashSy + (1 - f.squashSy) * u;
  } else if (t >= f.jumpEndMs + f.squashMs) {
    const idleSec = (t - f.jumpEndMs - f.squashMs) / 1e3;
    charLift = Math.abs(Math.sin(idleSec * Math.PI * f.idleFloatHz)) * f.idleFloatPx;
  }
  const revealT = t < f.jumpEndMs ? 0 : clamp01((t - f.jumpEndMs) / f.revealPopMs);
  const revealPop = revealT <= 0 ? 0 : easeOutBack(revealT, 1.8);
  const revealAlpha = revealT <= 0 ? 0 : clamp01(revealT * 1.4);
  const starsAlpha = t < f.jumpEndMs ? 0 : clamp01((t - f.jumpEndMs) / 300);
  const breath = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t / 350 * Math.PI));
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
    overallAlpha
  };
}
function wrapBubbleText(text, maxTextWidth, measure) {
  if (!text) return [];
  const limit = Math.max(32, maxTextWidth);
  const lines = [];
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
function computeFriendRevealLayout(view, lines, maxMeasuredLineWidth) {
  const f = FRIEND_REVEAL;
  const padX = Math.min(24, view.width * 0.04);
  const padTop = Math.max(36, Math.min(64, view.height * 0.06));
  const padBottom = Math.max(32, Math.min(54, view.height * 0.05));
  const centerX = view.x + view.width / 2;
  const safeTop = view.y + padTop;
  const safeBottom = view.y + view.height - padBottom;
  const safeW = view.width - padX * 2;
  const safeH = Math.max(320, safeBottom - safeTop);
  const promptH = f.promptFontSize + 8;
  const promptY = safeBottom - promptH / 2;
  const promptW = Math.min(safeW, f.promptText.length * f.promptFontSize + 24);
  const promptBox = { x: centerX - promptW / 2, y: promptY - promptH / 2, w: promptW, h: promptH };
  const titleScale = Math.min(1, safeW / (348 * 1.15));
  const titleW = 348 * titleScale;
  const titleH = 44 * titleScale;
  const titleY = safeTop + titleH * 1.15 / 2;
  const titleBox = { x: centerX - titleW / 2, y: titleY - titleH / 2, w: titleW, h: titleH };
  const nameW = Math.min(safeW, 116 * Math.min(1.15, titleScale * 1.1));
  const nameH = 32 * Math.min(1.15, titleScale * 1.1);
  const nameY = titleBox.y + titleBox.h + 14 + nameH / 2;
  const nameBox = { x: centerX - nameW / 2, y: nameY - nameH / 2, w: nameW, h: nameH };
  const hasBubble = lines.length > 0;
  const maxBubbleW = Math.min(view.width * f.bubbleMaxWidthRatio, f.bubbleMaxWidthPx, safeW);
  const bubbleW = hasBubble ? Math.min(maxBubbleW, Math.max(220, maxMeasuredLineWidth + f.bubblePadX * 2)) : 0;
  const bubbleH = hasBubble ? lines.length * f.bubbleLineHeight + f.bubblePadY * 2 : 0;
  const belowCharReserve = hasBubble ? f.bubbleTailHeight + 18 + bubbleH + 26 : 36;
  const availableForCharAndGap = Math.max(120, promptBox.y - belowCharReserve - (nameBox.y + nameBox.h + 16));
  const maxCharScale = Math.min(f.charScale, availableForCharAndGap * 0.92 / f.charBaseHeight, safeW * 0.62 / f.charBaseWidth);
  const charScale = Math.max(1, maxCharScale);
  const charWidth = f.charBaseWidth * charScale;
  const charHeight = f.charBaseHeight * charScale;
  const idealLandY = view.y + view.height * 0.62;
  const maxLandY = promptBox.y - belowCharReserve;
  const minLandY = nameBox.y + nameBox.h + 16 + charHeight;
  const charLandY = Math.max(minLandY, Math.min(idealLandY, maxLandY));
  const maxSafeJump = Math.max(48, charLandY - charHeight - (view.y + 12));
  const jumpHeight = Math.min(f.jumpHeightPx, maxSafeJump);
  const charLandBox = {
    x: centerX - charWidth / 2,
    y: charLandY - charHeight,
    w: charWidth,
    h: charHeight
  };
  const charPeakBox = {
    x: centerX - charWidth / 2,
    y: charLandY - charHeight - jumpHeight,
    w: charWidth,
    h: charHeight
  };
  const bubbleY = hasBubble ? Math.min(promptBox.y - 20 - bubbleH, charLandY + f.bubbleTailHeight + 18) : charLandY;
  const bubbleBox = {
    x: centerX - bubbleW / 2,
    y: bubbleY,
    w: bubbleW,
    h: bubbleH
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
    promptBox
  };
}

// minigame/src/friendReveal/render.ts
function resolveCharFrame(art, character, preferred) {
  var _a, _b;
  if ((_a = art.hasSprite) == null ? void 0 : _a.call(art, preferred)) return preferred;
  const prefix = character === 0 ? "player" : `p${character}`;
  for (const fallback of [`${prefix}_rise_0`, `${prefix}_fall_0`, `${prefix}_land`, `ui_char_${character}`]) {
    if ((_b = art.hasSprite) == null ? void 0 : _b.call(art, fallback)) return fallback;
  }
  return null;
}
function drawRoundedRectPath(ctx, x, y, w, h, r) {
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
function drawStar(ctx, x, y, outerR, rot, alpha) {
  const innerR = outerR * 0.45;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = FRIEND_REVEAL.starColor;
  ctx.fill();
  ctx.strokeStyle = FRIEND_REVEAL.starStroke;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
function drawCloudBurst(ctx, cx, cy, progress) {
  if (progress <= 0 || progress >= 1) return;
  const f = FRIEND_REVEAL;
  const puffAlpha = Math.max(0, 1 - progress * 1.15);
  if (puffAlpha > 0.01) {
    const r = 36 + progress * 92;
    ctx.save();
    ctx.globalAlpha *= puffAlpha * 0.85;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx, cy - 20, r, 0, Math.PI * 2);
    ctx.arc(cx - r * 0.65, cy - 8, r * 0.72, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.65, cy - 8, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const ease = 1 - (1 - progress) * (1 - progress);
  for (let i = 0; i < f.cloudCount; i++) {
    const angle = i / f.cloudCount * Math.PI * 2 + 0.18;
    const dist = 38 + i % 3 * 26 + ease * (115 + i % 4 * 24);
    const px = cx + Math.cos(angle) * dist;
    const py = cy - 18 + Math.sin(angle) * dist * 0.68 - ease * 18;
    const rad = (20 + i % 3 * 6) * (1 - progress * 0.45);
    const pAlpha = Math.max(0, 1 - progress * progress);
    if (pAlpha <= 0.01 || rad <= 1) continue;
    ctx.save();
    ctx.globalAlpha *= pAlpha * 0.92;
    ctx.fillStyle = i % 3 === 0 ? "#f5fbff" : "#ffffff";
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.arc(px - rad * 0.6, py + rad * 0.12, rad * 0.7, 0, Math.PI * 2);
    ctx.arc(px + rad * 0.6, py + rad * 0.12, rad * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
function drawFriendReveal(ctx, art, state, view) {
  var _a, _b, _c;
  if (state.done) return;
  const f = FRIEND_REVEAL;
  const maxBubbleW = Math.min(view.width * f.bubbleMaxWidthRatio, f.bubbleMaxWidthPx, view.width - 48);
  const maxTextW = Math.max(120, maxBubbleW - f.bubblePadX * 2);
  ctx.save();
  ctx.font = `bold ${f.bubbleFontSize}px sans-serif`;
  const measure = (segment) => typeof ctx.measureText === "function" ? ctx.measureText(segment).width : segment.length * f.bubbleFontSize;
  const lines = wrapBubbleText(state.line, maxTextW, measure);
  const maxLineW = lines.reduce((best, line) => Math.max(best, measure(line)), 0);
  ctx.restore();
  const layout = computeFriendRevealLayout(view, lines, maxLineW);
  const pose = computeFriendRevealPose(state, layout.jumpHeight);
  if (pose.overallAlpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= pose.overallAlpha;
  ctx.fillStyle = `rgba(23, 28, 68, ${pose.dimAlpha})`;
  ctx.fillRect(view.x, view.y, view.width, view.height);
  const glowY = layout.charLandY - layout.charHeight * 0.55;
  if (pose.raysAlpha > 5e-3) {
    const rayLen = Math.hypot(view.width, view.height) * 0.72;
    ctx.save();
    ctx.translate(layout.centerX, glowY);
    ctx.rotate(pose.rayAngleRad);
    const rayGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, rayLen);
    rayGrad.addColorStop(0, `rgba(255, 242, 212, ${pose.raysAlpha})`);
    rayGrad.addColorStop(0.5, `rgba(255, 242, 212, ${pose.raysAlpha * 0.45})`);
    rayGrad.addColorStop(1, "rgba(255, 242, 212, 0)");
    ctx.fillStyle = rayGrad;
    for (let i = 0; i < f.rayCount; i++) {
      const a = i * Math.PI * 2 / f.rayCount;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - f.rayHalfAngleRad) * rayLen, Math.sin(a - f.rayHalfAngleRad) * rayLen);
      ctx.lineTo(Math.cos(a + f.rayHalfAngleRad) * rayLen, Math.sin(a + f.rayHalfAngleRad) * rayLen);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    const glowGrad = ctx.createRadialGradient(layout.centerX, glowY, 16, layout.centerX, glowY, f.glowRadius);
    glowGrad.addColorStop(0, `rgba(255, 250, 232, ${pose.raysAlpha * 1.45})`);
    glowGrad.addColorStop(0.6, `rgba(255, 242, 212, ${pose.raysAlpha * 0.55})`);
    glowGrad.addColorStop(1, "rgba(255, 242, 212, 0)");
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(layout.centerX, glowY, f.glowRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (pose.starsAlpha > 0.01) {
    const sec = state.elapsed / 1e3;
    for (let i = 0; i < f.starCount; i++) {
      const a = i / f.starCount * Math.PI * 2 + 0.35;
      const rx = Math.min(view.width * 0.38, 250) * (0.75 + i % 2 * 0.25);
      const ry = Math.min(view.height * 0.22, 180) * (0.7 + (i + 1) % 3 * 0.14);
      const sx = Math.max(view.x + 28, Math.min(view.x + view.width - 28, layout.centerX + Math.cos(a) * rx));
      const sy = Math.max(view.y + 32, Math.min(layout.promptBox.y - 24, glowY + Math.sin(a) * ry + Math.sin(sec * 2.4 + i * 1.3) * 10));
      const twinkle = 0.55 + 0.45 * Math.sin(sec * 4.2 + i * 1.9);
      drawStar(ctx, sx, sy, 10 + i % 3 * 3, sec * 0.9 + i, pose.starsAlpha * twinkle);
    }
  }
  if (pose.charVisible) {
    const shadowScale = Math.max(0.45, 1 - pose.charLift / (layout.jumpHeight * 1.4 + 1));
    ctx.save();
    ctx.fillStyle = "rgba(18, 22, 52, 0.28)";
    ctx.beginPath();
    ctx.ellipse(layout.centerX, layout.charLandY + 4, layout.charWidth * 0.38 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const spriteKey = resolveCharFrame(art, state.character, pose.charFrame);
    if (spriteKey) {
      ctx.save();
      ctx.translate(layout.centerX, layout.charLandY - pose.charLift);
      ctx.scale(pose.charSx, pose.charSy);
      art.sprite(ctx, spriteKey, 0, 0, layout.charWidth, layout.charHeight);
      ctx.restore();
    }
  }
  drawCloudBurst(ctx, layout.centerX, layout.charLandY, pose.cloudProgress);
  if (pose.revealAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha *= pose.revealAlpha;
    const titleKey = `txt_new_friend_${state.character}`;
    ctx.save();
    ctx.translate(layout.centerX, layout.titleY);
    ctx.scale(pose.revealPop, pose.revealPop);
    if ((_a = art.hasSprite) == null ? void 0 : _a.call(art, titleKey)) {
      art.sprite(ctx, titleKey, 0, 0, layout.titleBox.w, layout.titleBox.h);
    } else {
      ctx.font = "bold 40px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#ffffff";
      if (typeof ctx.strokeText === "function") ctx.strokeText(f.fallbackTitle, 0, 0);
      ctx.fillStyle = f.bubbleTextColor;
      ctx.fillText(f.fallbackTitle, 0, 0);
    }
    ctx.restore();
    const nameKey = `txt_char_name_${state.character}`;
    if ((_b = art.hasSprite) == null ? void 0 : _b.call(art, nameKey)) {
      art.sprite(ctx, nameKey, layout.centerX, layout.nameY, layout.nameBox.w, layout.nameBox.h);
    } else {
      ctx.font = "bold 30px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff8e6";
      ctx.fillText((_c = f.fallbackNames[state.character]) != null ? _c : "", layout.centerX, layout.nameY);
    }
    if (lines.length > 0) {
      const b = layout.bubbleBox;
      ctx.save();
      ctx.translate(layout.centerX, b.y + b.h / 2);
      const bScale = Math.min(1.06, pose.revealPop);
      ctx.scale(bScale, bScale);
      ctx.translate(-layout.centerX, -(b.y + b.h / 2));
      drawRoundedRectPath(ctx, b.x, b.y, b.w, b.h, f.bubbleRadius);
      ctx.fillStyle = f.bubbleBg;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = f.bubbleBorder;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(layout.centerX - 14, b.y + 2);
      ctx.lineTo(layout.centerX, b.y - f.bubbleTailHeight);
      ctx.lineTo(layout.centerX + 14, b.y + 2);
      ctx.closePath();
      ctx.fillStyle = f.bubbleBg;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(layout.centerX - 14, b.y);
      ctx.lineTo(layout.centerX, b.y - f.bubbleTailHeight);
      ctx.lineTo(layout.centerX + 14, b.y);
      ctx.strokeStyle = f.bubbleBorder;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.font = `bold ${f.bubbleFontSize}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = f.bubbleTextColor;
      const firstLineY = b.y + f.bubblePadY + f.bubbleLineHeight / 2;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], layout.centerX, firstLineY + i * f.bubbleLineHeight);
      }
      ctx.restore();
    }
    ctx.restore();
  }
  if (pose.promptAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha *= pose.promptAlpha;
    ctx.font = `bold ${f.promptFontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 5;
    ctx.strokeStyle = f.promptOutline;
    if (typeof ctx.strokeText === "function") ctx.strokeText(f.promptText, layout.centerX, layout.promptY);
    ctx.fillStyle = f.promptColor;
    ctx.fillText(f.promptText, layout.centerX, layout.promptY);
    ctx.restore();
  }
  ctx.restore();
}

// minigame/src/friendReveal/index.ts
var version = 1;
function create(character, line = "") {
  return createFriendRevealState(character, line);
}
function advance(state, elapsedMs, paused = false) {
  return advanceFriendRevealState(state, elapsedMs, paused);
}
function handleTap(state) {
  return tapFriendRevealState(state);
}
function draw(ctx, art, state, view) {
  drawFriendReveal(ctx, art, state, view);
}
