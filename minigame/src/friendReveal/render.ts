// M3.9 Block 77: Canvas 2D renderer for the standalone "New Friend Joined" cutscene.
// Uses only code shapes + existing atlas_chars / atlas_ui frames (zero new images or audio).
import type { Artwork } from "../render/artwork.ts";
import type { FxViewport } from "../render/celebration.ts";
import { FRIEND_REVEAL } from "./constants.ts";
import { computeFriendRevealLayout, computeFriendRevealPose, wrapBubbleText } from "./math.ts";
import type { FriendRevealState } from "./math.ts";

function resolveCharFrame(art: Artwork, character: number, preferred: string): string | null {
  if (art.hasSprite?.(preferred)) return preferred;
  const prefix = character === 0 ? "player" : `p${character}`;
  for (const fallback of [`${prefix}_rise_0`, `${prefix}_fall_0`, `${prefix}_land`, `ui_char_${character}`]) {
    if (art.hasSprite?.(fallback)) return fallback;
  }
  return null;
}

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, outerR: number, rot: number, alpha: number) {
  const innerR = outerR * 0.45;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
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

function drawCloudBurst(ctx: CanvasRenderingContext2D, cx: number, cy: number, progress: number) {
  if (progress <= 0 || progress >= 1) return;
  const f = FRIEND_REVEAL;
  // Central puff swell & disperse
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
  // 12 radial cloud puffs dispersing outward
  const ease = 1 - (1 - progress) * (1 - progress);
  for (let i = 0; i < f.cloudCount; i++) {
    const angle = (i / f.cloudCount) * Math.PI * 2 + 0.18;
    const dist = (38 + (i % 3) * 26) + ease * (115 + (i % 4) * 24);
    const px = cx + Math.cos(angle) * dist;
    const py = cy - 18 + Math.sin(angle) * dist * 0.68 - ease * 18;
    const rad = (20 + (i % 3) * 6) * (1 - progress * 0.45);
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

export function drawFriendReveal(
  ctx: CanvasRenderingContext2D,
  art: Artwork,
  state: Readonly<FriendRevealState>,
  view: FxViewport,
): void {
  if (state.done) return;
  const f = FRIEND_REVEAL;

  // Measure & wrap dialogue text before laying out safe boxes
  const maxBubbleW = Math.min(view.width * f.bubbleMaxWidthRatio, f.bubbleMaxWidthPx, view.width - 48);
  const maxTextW = Math.max(120, maxBubbleW - f.bubblePadX * 2);
  ctx.save();
  ctx.font = `bold ${f.bubbleFontSize}px sans-serif`;
  const measure = (segment: string) =>
    typeof ctx.measureText === "function" ? ctx.measureText(segment).width : segment.length * f.bubbleFontSize;
  const lines = wrapBubbleText(state.line, maxTextW, measure);
  const maxLineW = lines.reduce((best, line) => Math.max(best, measure(line)), 0);
  ctx.restore();

  const layout = computeFriendRevealLayout(view, lines, maxLineW);
  const pose = computeFriendRevealPose(state, layout.jumpHeight);
  if (pose.overallAlpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha *= pose.overallAlpha;

  // 1. Full-screen dim over full FxViewport
  ctx.fillStyle = `rgba(23, 28, 68, ${pose.dimAlpha})`;
  ctx.fillRect(view.x, view.y, view.width, view.height);

  // 2. Center soft glow circle + 12 rotating warm-white rays
  const glowY = layout.charLandY - layout.charHeight * 0.55;
  if (pose.raysAlpha > 0.005) {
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
      const a = (i * Math.PI * 2) / f.rayCount;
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

  // 3. Ambient floating gold stars (8 stars around character & title)
  if (pose.starsAlpha > 0.01) {
    const sec = state.elapsed / 1000;
    for (let i = 0; i < f.starCount; i++) {
      const a = (i / f.starCount) * Math.PI * 2 + 0.35;
      const rx = Math.min(view.width * 0.38, 250) * (0.75 + (i % 2) * 0.25);
      const ry = Math.min(view.height * 0.22, 180) * (0.7 + ((i + 1) % 3) * 0.14);
      const sx = Math.max(view.x + 28, Math.min(view.x + view.width - 28, layout.centerX + Math.cos(a) * rx));
      const sy = Math.max(view.y + 32, Math.min(layout.promptBox.y - 24, glowY + Math.sin(a) * ry + Math.sin(sec * 2.4 + i * 1.3) * 10));
      const twinkle = 0.55 + 0.45 * Math.sin(sec * 4.2 + i * 1.9);
      drawStar(ctx, sx, sy, 10 + (i % 3) * 3, sec * 0.9 + i, pose.starsAlpha * twinkle);
    }
  }

  // 4. Subtle ground shadow under character & puff cloud behind/around jump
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

  // 5. Phase 3: Title, nameplate, and speech bubble
  if (pose.revealAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha *= pose.revealAlpha;

    // Title: txt_new_friend_<id> or fallback text, pop 0 -> 1.15 -> 1
    const titleKey = `txt_new_friend_${state.character}`;
    ctx.save();
    ctx.translate(layout.centerX, layout.titleY);
    ctx.scale(pose.revealPop, pose.revealPop);
    if (art.hasSprite?.(titleKey)) {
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

    // Nameplate: txt_char_name_<id> or fallback text
    const nameKey = `txt_char_name_${state.character}`;
    if (art.hasSprite?.(nameKey)) {
      art.sprite(ctx, nameKey, layout.centerX, layout.nameY, layout.nameBox.w, layout.nameBox.h);
    } else {
      ctx.font = "bold 30px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff8e6";
      ctx.fillText(f.fallbackNames[state.character] ?? "", layout.centerX, layout.nameY);
    }

    // Speech bubble with rounded white body, dark navy outline & text, and top pointer tail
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

      // Tail pointing upward toward the character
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

      // Wrapped text lines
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

  // 6. Bottom "点击继续" breathing prompt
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
