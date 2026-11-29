// M3.9 Block 77: Subpackage entry bundled into minigame/subpkg_friend/game.js.
import type { CharacterId } from "../core/types.ts";
import type { Artwork } from "../render/artwork.ts";
import type { FxViewport } from "../render/celebration.ts";
import { FRIEND_REVEAL } from "./constants.ts";
import { advanceFriendRevealState, computeFriendRevealLayout, computeFriendRevealPose, createFriendRevealState,
  selectFriendFrame, tapFriendRevealState, wrapBubbleText } from "./math.ts";
import type { FriendRevealState } from "./math.ts";
import { drawFriendReveal } from "./render.ts";

export {
  FRIEND_REVEAL,
  advanceFriendRevealState,
  computeFriendRevealLayout,
  computeFriendRevealPose,
  createFriendRevealState,
  drawFriendReveal,
  selectFriendFrame,
  tapFriendRevealState,
  wrapBubbleText,
};
export type { FriendRevealState };

export const version = 1;

export function create(character: CharacterId, line = ""): FriendRevealState {
  return createFriendRevealState(character, line);
}

export function advance(state: FriendRevealState, elapsedMs: number, paused = false) {
  return advanceFriendRevealState(state, elapsedMs, paused);
}

export function handleTap(state: FriendRevealState): boolean {
  return tapFriendRevealState(state);
}

export function draw(ctx: CanvasRenderingContext2D, art: Artwork, state: Readonly<FriendRevealState>, view: FxViewport): void {
  drawFriendReveal(ctx, art, state, view);
}
