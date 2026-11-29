// M3.9 Block 77: Standalone "New Friend Joined" cutscene constants — all timings, sizes, and colors TODO(verify).
export const FRIEND_REVEAL = {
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
  promptText: "点击继续",
  promptFontSize: 26,
  promptColor: "#ffffff",
  promptOutline: "#171c44",

  /** Fallback Chinese labels if atlas frames are absent in mocks. */
  fallbackNames: {
    1: "粉粉团",
    2: "懒懒团",
    3: "蛋蛋团",
  } as Readonly<Record<number, string>>,
  fallbackTitle: "新伙伴加入！",
} as const;
