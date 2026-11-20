import type { Scene } from "./menu.ts";

// [本作] M2.8f F4/F5: in-play controls and power overlays only belong to live play.
// The victory still must not capture the pause bubble or joystick, a paused banner must sit under
// the dim like the rest of the stage, and game over never keeps a frozen banner or edge glow.
export function playOverlays(scene: Scene, paused: boolean, inVictory: boolean) {
  const live = scene === "playing" && !inVictory;
  return { pauseBubble: live, joystick: live, glow: live, banner: live && !paused };
}
