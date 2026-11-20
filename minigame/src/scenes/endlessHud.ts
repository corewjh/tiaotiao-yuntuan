export interface HudRect { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
export interface PauseBubble { readonly x: number; readonly y: number; readonly size: number }

export const PAUSE_BUBBLE = { x: 48, y: 45, size: 64 } as const;
export const PAUSE_TOUCH_SCALE = 1.4;
export const PERK_HUD_CELL = { width: 54, height: 72, iconSize: 43, iconY: 24, countY: 63 } as const;

const GAP = 8;
const MIN_SCALE = 0.7;

export function layoutEndlessHud(cardCount: number, pause: PauseBubble = PAUSE_BUBBLE, capsule?: HudRect) {
  if (!cardCount) return { pause, cards: null };
  const cell = PERK_HUD_CELL;
  const rowLeft = (factor: number) => Math.max(GAP, pause.x - cell.width * factor / 2);
  let left = rowLeft(1);
  const width = cardCount * cell.width;
  let top = GAP;
  let scale = 1;
  if (capsule && capsule.right > left - GAP && capsule.left < left + width + GAP
    && capsule.bottom > top - GAP && capsule.top < top + cell.height + GAP) {
    const rightLimit = capsule.left - GAP;
    const availableScale = Math.min((rightLimit - GAP) / width, (rightLimit - pause.x) / (width - cell.width / 2));
    if (availableScale >= MIN_SCALE) {
      scale = Math.min(1, availableScale);
      left = rowLeft(scale);
    } else top = capsule.bottom + GAP;
  }

  const cards = { left, top, right: left + width * scale, bottom: top + cell.height * scale, scale };
  const radius = pause.size * PAUSE_TOUCH_SCALE / 2;
  let pauseY = Math.max(pause.y, cards.bottom + GAP + radius);
  if (capsule && pause.x + radius + GAP > capsule.left && pause.x - radius - GAP < capsule.right
    && pauseY + radius + GAP > capsule.top && pauseY - radius - GAP < capsule.bottom) {
    pauseY = capsule.bottom + GAP + radius;
  }
  return { pause: { ...pause, y: pauseY }, cards };
}

export type EndlessHudLayout = ReturnType<typeof layoutEndlessHud>;
