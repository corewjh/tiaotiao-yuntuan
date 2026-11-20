import { clamp01, easeOutBack, easeOutCubic } from "../render/celebration.ts";
import type { Scene } from "./menu.ts";

// [本作] TODO(verify): M2.8f F18/F14/G4 scene entrances. Every entrance is <= 240 ms, never blocks input
// (hit areas never move; any tap jumps it to its final state), and select -> level stays a hard cut.
// Game over / endless result additionally ignore taps for 400 ms so a double-jump tap made while
// falling cannot hit Retry / Back.
export const ENTRANCE = { done: 1e9, title: 240, card: 160, cardStagger: 40, portrait: 200, pop: 220,
  slide: 200, slideDistance: 80, cooldown: 400, buttonDelay: 220, buttonStagger: 60, button: 200, buttonRise: 24,
  readyPop: 200, dimAlpha: 0.6 } as const;

export function selectEntrance(time: number) {
  const title = clamp01(time / ENTRANCE.title);
  return {
    titleY: -40 * (1 - easeOutBack(title)),
    cards: [0, 1, 2].map(index => {
      const k = clamp01((time - index * ENTRANCE.cardStagger) / ENTRANCE.card);
      return { dy: 30 * (1 - easeOutCubic(k)), alpha: k };
    }),
    portrait: 0.85 + 0.15 * easeOutBack(clamp01(time / ENTRANCE.portrait)),
    done: time >= Math.max(ENTRANCE.title, 2 * ENTRANCE.cardStagger + ENTRANCE.card, ENTRANCE.portrait),
  };
}
export type SelectEntrance = ReturnType<typeof selectEntrance>;

export function pageSlide(time: number, direction: number) {
  const k = easeOutCubic(clamp01(time / ENTRANCE.slide));
  return { dx: direction * ENTRANCE.slideDistance * (1 - k), alpha: 0.4 + 0.6 * k, done: time >= ENTRANCE.slide };
}

export function panelPop(time: number) {
  const t = clamp01(time / ENTRANCE.pop);
  return { alpha: t, scale: 0.92 + 0.08 * easeOutBack(t), done: t >= 1 };
}

export function logoBounce(time: number) {
  return 0.86 + 0.14 * easeOutBack(clamp01(time / ENTRANCE.title), 2.4);
}

export function resultTapBlocked(scene: Scene, sceneAge: number) {
  return (scene === "gameover" || scene === "endlessResult") && sceneAge < ENTRANCE.cooldown;
}

/** Clear-page button look: staggered rise after the panel pop, dim until taps reach buttons, then a small pop. */
export function clearButtonStyle(index: number, time: number, ready: boolean, readyAge: number, skipped: boolean) {
  const k = skipped ? 1 : clamp01((time - ENTRANCE.buttonDelay - index * ENTRANCE.buttonStagger) / ENTRANCE.button);
  const pop = readyAge < ENTRANCE.readyPop ? 1 + 0.06 * Math.sin(Math.PI * readyAge / ENTRANCE.readyPop) : 1;
  return { dy: ENTRANCE.buttonRise * (1 - easeOutBack(k)), alpha: k * (ready ? 1 : ENTRANCE.dimAlpha), scale: pop };
}
