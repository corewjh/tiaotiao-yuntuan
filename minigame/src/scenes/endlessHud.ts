export interface HudRect { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
export interface PauseBubble { readonly x: number; readonly y: number; readonly size: number }

export const PAUSE_BUBBLE = { x: 48, y: 45, size: 64 } as const;
export const PAUSE_TOUCH_SCALE = 1.4;
// [本作] TODO(verify): M2.10b round two. Dimensions are design pixels.
export const PERK_HUD_CELL = { width: 54, height: 73, iconSize: 40, iconY: 23, countY: 62, overlapAlpha: 0.35 } as const;
const GAP = 8;

export function hudRectsOverlap(a: HudRect, b: HudRect) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function layoutEndlessHud(cardCount: number, pause: PauseBubble = PAUSE_BUBBLE, capsule?: HudRect) {
  if (!cardCount) return { pause, cards: null };
  const left = pause.x - PERK_HUD_CELL.width / 2;
  const top = pause.y + pause.size * PAUSE_TOUCH_SCALE / 2 + GAP;
  const height = PERK_HUD_CELL.height * cardCount;
  const column = { left, top, right: left + PERK_HUD_CELL.width, bottom: top + height };
  if (capsule && hudRectsOverlap(column, {
    left: capsule.left - GAP, right: capsule.right + GAP, top: capsule.top - GAP, bottom: capsule.bottom + GAP,
  })) {
    const below = capsule.bottom + GAP;
    return { pause, cards: { ...column, top: below, bottom: below + height } };
  }
  return { pause, cards: column };
}

export type EndlessHudLayout = ReturnType<typeof layoutEndlessHud>;
