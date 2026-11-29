// M3.8 Entry point bundled into minigame/subpkg_boss/game.js and imported by side1/side2/side3.
import { BossFxController } from "./controller.ts";

export { BOSS_FX } from "./constants.ts";
export { BossFxController } from "./controller.ts";
export {
  computeBannerCenterX,
  computeCameraShakeOffset,
  computeDefeatTransform,
  computeEntryHealthRatio,
  computeEntryRayAlpha,
  computeEntryTransform,
  computeEntryVignetteAlpha,
  fitBannerFontSize,
  NEUTRAL_TRANSFORM,
  shouldTriggerBurst,
} from "./math.ts";

export const version = 1;

export function createBossFx(): BossFxController {
  return new BossFxController();
}
