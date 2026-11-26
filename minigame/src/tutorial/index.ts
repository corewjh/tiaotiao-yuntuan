// M3.7: Tutorial subpackage entry (bundled into minigame/subpkg_tutorial/tutorial.js).
import type { World } from "../core/types.ts";
import type { ControlScheme } from "../input/controller.ts";
import type { TutorialModule, TutorialStageContext, TutorialTipSpec } from "../platform/tutorial.ts";
import {
  clearTutorialSeenInStorage, loadTutorialSeenFromStorage, sanitizeTutorialSeen, saveTutorialSeenToStorage,
  TUTORIAL_BANNER, TUTORIAL_SEEN_KEY, TUTORIAL_TIMING, TutorialManager, tutorialBannerAlpha, tutorialSkipRect,
} from "./manager.ts";
import { drawTutorialBanner } from "./render.ts";

export const version = 1;
export {
  mainlineCheckpointTip, mainlineDjumpTip, mainlineEnemyTip, mainlineMoveTip, mainlineRingTip,
  mainlineSpringTip, mainlineStarTip, sideEntryTip,
} from "./copy.ts";
export {
  clearTutorialSeenInStorage, drawTutorialBanner, loadTutorialSeenFromStorage, sanitizeTutorialSeen,
  saveTutorialSeenToStorage, TUTORIAL_BANNER, TUTORIAL_SEEN_KEY, TUTORIAL_TIMING, TutorialManager,
  tutorialBannerAlpha, tutorialSkipRect,
};

const shared = new TutorialManager();

export function onEnterStage(ctx: TutorialStageContext) {
  shared.onEnterStage(ctx);
}

export function onLeaveStage() {
  shared.onLeaveStage();
}

export function onWorldTick(world: Readonly<World>, scheme?: ControlScheme, autoDoubleJump?: boolean) {
  shared.onWorldTick(world, scheme, autoDoubleJump);
}

export function advance(elapsedMs: number, frozen: boolean) {
  shared.advance(elapsedMs, frozen);
}

export function handleTap(x: number, y: number, bannerY?: number): boolean {
  return shared.handleTap(x, y, bannerY);
}

export function draw(ctx: CanvasRenderingContext2D, art: unknown, stage?: Readonly<World>, bannerY?: number) {
  if (stage?.sideMod?.isFrozen?.()) return;
  const active = shared.current;
  if (!active) return;
  drawTutorialBanner(ctx, art, active, bannerY);
}

export function resetSeen() {
  shared.resetSeen();
}

export function getSnapshot() {
  return shared.getSnapshot();
}

export function enqueueTip(spec: TutorialTipSpec): boolean {
  return shared.enqueue(spec);
}

export const tutorialModule: TutorialModule = {
  version,
  onEnterStage,
  onLeaveStage,
  onWorldTick,
  advance,
  handleTap,
  draw,
  resetSeen,
  getSnapshot,
};
