// M3.9 Block 77: Standalone "New Friend Joined" cutscene tests.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { CHARACTER } from "../minigame/src/core/constants.ts";
import { FRIEND_LINES } from "../minigame/src/core/story.ts";
import {
  advanceFriendRevealState,
  computeFriendRevealLayout,
  computeFriendRevealPose,
  createFriendRevealState,
  drawFriendReveal,
  FRIEND_REVEAL,
  selectFriendFrame,
  tapFriendRevealState,
  wrapBubbleText,
} from "../minigame/src/friendReveal/index.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import type { FxViewport } from "../minigame/src/render/celebration.ts";
import { canvasMock } from "./helpers/canvas.ts";

let loadSubpackageImpl: ((opts: { name: string; success(): void; fail(): void }) => void) | undefined;
Object.defineProperty(globalThis, "wx", {
  configurable: true,
  value: { loadSubpackage: (opts: { name: string; success(): void; fail(): void }) => loadSubpackageImpl?.(opts) },
});
const { ensureFriendRevealModule, resetFriendRevealLoaderCache } = await import("../minigame/src/platform/friendReveal.ts");
Reflect.deleteProperty(globalThis, "wx");

const root = new URL("../minigame/", import.meta.url);

test("M3.9 Block 77: cutscene timeline covers dim/rays, cloud puff + jump arc, landing squash, reveal, idle, and single sound cue", () => {
  const state = createFriendRevealState(CHARACTER.pink, FRIEND_LINES[3]);

  // Phase 1 (0–250 ms): dim & rays ramp up, character not visible yet, no sound yet
  const pose0 = computeFriendRevealPose(state);
  assert.equal(pose0.dimAlpha, 0);
  assert.equal(pose0.charVisible, false);
  assert.equal(pose0.revealAlpha, 0);

  let r = advanceFriendRevealState(state, 249);
  assert.equal(r.sound, null);
  assert.equal(r.done, false);
  assert.equal(computeFriendRevealPose(state).charVisible, false);

  // Phase 2 (250–900 ms): triggers sfx_new_friend exactly once at 250 ms, cloud bursts, character jumps ~180px
  r = advanceFriendRevealState(state, 1);
  assert.equal(r.sound, "new_friend");
  assert.equal(computeFriendRevealPose(state).charVisible, true);

  // Mid-jump apex (~575 ms): lift reaches jumpHeightPx (180 px) and uses dbl frame
  r = advanceFriendRevealState(state, 325);
  assert.equal(r.sound, null);
  const apexPose = computeFriendRevealPose(state, 180);
  assert.ok(Math.abs(apexPose.charLift - 180) < 1e-6);
  assert.ok(apexPose.charFrame.startsWith("p1_dbl_"));

  // Landing (900 ms): squash sx=1.15, sy=0.85, frame=p1_land
  advanceFriendRevealState(state, 325); // elapsed = 900
  const landPose = computeFriendRevealPose(state, 180);
  assert.equal(landPose.charLift, 0);
  assert.ok(Math.abs(landPose.charSx - FRIEND_REVEAL.squashSx) < 1e-6);
  assert.ok(Math.abs(landPose.charSy - FRIEND_REVEAL.squashSy) < 1e-6);
  assert.equal(landPose.charFrame, "p1_land");

  // Squash settles after 120 ms (1020 ms) and title/name/bubble/stars are visible
  advanceFriendRevealState(state, 260); // elapsed = 1160
  const settledPose = computeFriendRevealPose(state, 180);
  assert.ok(Math.abs(settledPose.charSx - 1) < 1e-6);
  assert.ok(Math.abs(settledPose.charSy - 1) < 1e-6);
  assert.equal(settledPose.revealAlpha, 1);
  assert.ok(settledPose.starsAlpha > 0.8);

  // Check frame progression covers rise -> dbl -> fall -> land
  assert.ok(selectFriendFrame(CHARACTER.lazy, 280).startsWith("p2_rise_"));
  assert.ok(selectFriendFrame(CHARACTER.lazy, 550).startsWith("p2_dbl_"));
  assert.ok(selectFriendFrame(CHARACTER.lazy, 750).startsWith("p2_fall_"));
  assert.equal(selectFriendFrame(CHARACTER.lazy, 900), "p2_land");
});

test("M3.9 Block 77: dismiss tap requires >= 600 ms, triggers 250 ms fade-out, and respects pause", () => {
  const state = createFriendRevealState(CHARACTER.egg, FRIEND_LINES[21]);
  assert.equal(tapFriendRevealState(state), false);

  advanceFriendRevealState(state, 599);
  assert.equal(tapFriendRevealState(state), false, "tap before 600 ms must be ignored");
  assert.equal(state.dismissing, false);

  // Paused does not advance time
  advanceFriendRevealState(state, 500, true);
  assert.equal(state.elapsed, 599);

  advanceFriendRevealState(state, 1); // elapsed = 600
  assert.equal(tapFriendRevealState(state), true, "tap at 600 ms starts fade-out");
  assert.equal(tapFriendRevealState(state), false, "second tap during fade-out is ignored");

  let step = advanceFriendRevealState(state, 125);
  assert.equal(step.done, false);
  assert.ok(Math.abs(computeFriendRevealPose(state).overallAlpha - 0.5) < 1e-6);

  step = advanceFriendRevealState(state, 125);
  assert.equal(step.done, true);
  assert.equal(state.done, true);
});

test("M3.9 Block 77: bubble wraps long lines and keeps every element strictly inside short, standard, tall, and wide viewports", () => {
  const viewports: FxViewport[] = [
    { x: 0, y: 0, width: 768, height: 1024 },
    { x: 0, y: -120, width: 768, height: 1660 },
    { x: 0, y: 0, width: 768, height: 840 },
    { x: -100, y: 0, width: 1200, height: 900 },
  ];
  const texts = [
    FRIEND_LINES[3]!,
    FRIEND_LINES[12]!,
    FRIEND_LINES[21]!,
    "粉粉团：谢谢你一路跳上来找到我，接下来我们一起把天空岛的云团伙伴全部接回家吧！",
  ];
  const measure = (s: string) => s.length * FRIEND_REVEAL.bubbleFontSize;

  for (const view of viewports) {
    for (const text of texts) {
      const maxBubbleW = Math.min(view.width * FRIEND_REVEAL.bubbleMaxWidthRatio, FRIEND_REVEAL.bubbleMaxWidthPx, view.width - 48);
      const maxTextW = maxBubbleW - FRIEND_REVEAL.bubblePadX * 2;
      const lines = wrapBubbleText(text, maxTextW, measure);
      assert.ok(lines.length >= 1);
      for (const line of lines) {
        assert.ok(measure(line) <= maxTextW + FRIEND_REVEAL.bubbleFontSize, `line "${line}" exceeded maxTextW`);
      }
      const maxLineW = lines.reduce((best, line) => Math.max(best, measure(line)), 0);
      const layout = computeFriendRevealLayout(view, lines, maxLineW);

      assert.ok(layout.bubbleBox.w <= view.width * FRIEND_REVEAL.bubbleMaxWidthRatio + 1e-6);
      for (const [label, box] of [
        ["titleBox", layout.titleBox],
        ["nameBox", layout.nameBox],
        ["charLandBox", layout.charLandBox],
        ["charPeakBox", layout.charPeakBox],
        ["bubbleBox", layout.bubbleBox],
        ["promptBox", layout.promptBox],
      ] as const) {
        assert.ok(box.x >= view.x - 1e-6, `${label} left ${box.x} < view.x ${view.x}`);
        assert.ok(box.x + box.w <= view.x + view.width + 1e-6, `${label} right ${box.x + box.w} > view right ${view.x + view.width}`);
        assert.ok(box.y >= view.y - 1e-6, `${label} top ${box.y} < view.y ${view.y}`);
        assert.ok(box.y + box.h <= view.y + view.height + 1e-6, `${label} bottom ${box.y + box.h} > view bottom ${view.y + view.height}`);
      }
    }
  }
});

test("M3.9 Block 77: drawFriendReveal renders all phases and falls back gracefully when a character frame is missing", () => {
  const state = createFriendRevealState(CHARACTER.egg, FRIEND_LINES[21]);
  advanceFriendRevealState(state, 1200);
  const drawnSprites: string[] = [];
  const drawnTexts: string[] = [];
  const ctx = canvasMock({ fillText: label => drawnTexts.push(label) });
  // Simulate missing p3_land & p3_rise_0 -> should fall back to p3_fall_0 without throwing
  const available = new Set(["p3_fall_0", "txt_new_friend_3", "txt_char_name_3"]);
  const art = {
    hasSprite: (k: string) => available.has(k),
    sprite(_ctx: CanvasRenderingContext2D, key: string) { drawnSprites.push(key); },
  } as unknown as Artwork;

  drawFriendReveal(ctx, art, state, { x: 0, y: 0, width: 768, height: 1024 });
  assert.ok(drawnSprites.includes("p3_fall_0"), "falls back to closest available character frame");
  assert.ok(drawnSprites.includes("txt_new_friend_3"));
  assert.ok(drawnSprites.includes("txt_char_name_3"));
  assert.ok(drawnTexts.some(t => t.includes("蛋蛋团")));
  assert.ok(drawnTexts.includes("点击继续"));
});

test("M3.9 Block 77: game.json registers subpkg_friend, bundle exports module, load failure degrades silently, and main delta <= 5 KB", async () => {
  const gameJson = JSON.parse(readFileSync(new URL("game.json", root), "utf8")) as {
    subpackages: { name: string; root: string }[];
  };
  assert.ok(gameJson.subpackages.some(sp => sp.name === "friend" && sp.root === "subpkg_friend"));

  // Built CJS bundle exports create/advance/handleTap/draw
  const bundleCode = readFileSync(new URL("subpkg_friend/game.js", root), "utf8");
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", bundleCode)(mod, mod.exports);
  assert.equal(typeof mod.exports.version, "number");
  assert.equal(typeof mod.exports.create, "function");
  assert.equal(typeof mod.exports.advance, "function");
  assert.equal(typeof mod.exports.handleTap, "function");
  assert.equal(typeof mod.exports.draw, "function");

  // Load failure degrades silently to null without throwing
  resetFriendRevealLoaderCache();
  loadSubpackageImpl = ({ fail }) => fail();
  try {
    const failed = await ensureFriendRevealModule();
    assert.equal(failed, null);
  } finally {
    resetFriendRevealLoaderCache();
    loadSubpackageImpl = undefined;
  }

  // Main package bundle delta <= 5 KB over main da598c7 baseline (665,645 B)
  const BASELINE_GAME_JS = 665645;
  const currentBytes = statSync(new URL("game.js", root)).size;
  const delta = currentBytes - BASELINE_GAME_JS;
  assert.ok(delta <= 5 * 1024, `main game.js delta ${delta} B exceeds 5 KB budget`);
});

test("M3.9 Block 77: end-to-end clear flow triggers cutscene 300 ms after crowns, blocks clear buttons until dismissed, and plays sfx_new_friend once", async () => {
  // Pure simulation of the index.ts clear-screen state machine with and without newFriend / subpkg load failure
  const friendMod = {
    create: createFriendRevealState,
    advance: advanceFriendRevealState,
    handleTap: tapFriendRevealState,
  };

  function runClearFlow(hasNewFriend: boolean, modAvailable: boolean) {
    const sounds: string[] = [];
    let crownsReady = false;
    let delayMs = 0;
    let active: ReturnType<typeof createFriendRevealState> | null = null;
    let done = false;
    let buttonClicks = 0;

    const isBlocking = () => hasNewFriend && !done && (active !== null || crownsReady);
    const tap = () => {
      if (isBlocking()) {
        if (active) friendMod.handleTap(active);
        return;
      }
      buttonClicks++;
    };
    const tick = (ms: number) => {
      if (hasNewFriend && !done && crownsReady) {
        if (!active) {
          delayMs += ms;
          if (delayMs >= 300) {
            if (modAvailable) active = friendMod.create(CHARACTER.pink, FRIEND_LINES[3]);
            else { sounds.push("new_friend"); done = true; }
          }
        } else {
          const step = friendMod.advance(active, ms, false);
          if (step.sound) sounds.push(step.sound);
          if (step.done) { active = null; done = true; }
        }
      }
    };

    return {
      setCrownsReady: () => { crownsReady = true; },
      tick,
      tap,
      isOpen: () => active !== null,
      isBlocking,
      sounds,
      clicks: () => buttonClicks,
    };
  }

  // 1. No newFriend -> cutscene never opens, clear button responds immediately
  const normal = runClearFlow(false, true);
  normal.setCrownsReady();
  normal.tick(500);
  assert.equal(normal.isOpen(), false);
  normal.tap();
  assert.equal(normal.clicks(), 1);
  assert.deepEqual(normal.sounds, []);

  // 2. With newFriend -> 300 ms wait (blocks buttons) -> opens -> plays sfx_new_friend once -> tap <600 ms ignored -> tap >=600 ms fades 250 ms -> unlocks buttons
  const unlock = runClearFlow(true, true);
  unlock.setCrownsReady();
  unlock.tick(299);
  assert.equal(unlock.isOpen(), false);
  unlock.tap(); // during 300 ms wait -> blocked
  assert.equal(unlock.clicks(), 0);

  unlock.tick(1); // 300 ms reached -> opens
  assert.equal(unlock.isOpen(), true);
  unlock.tick(250);
  assert.deepEqual(unlock.sounds, ["new_friend"]);
  unlock.tick(349); // elapsed 599 ms
  unlock.tap(); // <600 ms -> ignored, button still blocked
  assert.equal(unlock.clicks(), 0);
  assert.equal(unlock.isOpen(), true);

  unlock.tick(1); // elapsed 600 ms
  unlock.tap(); // starts 250 ms fade-out
  unlock.tick(200);
  unlock.tap(); // during fade-out -> button still blocked
  assert.equal(unlock.clicks(), 0);
  unlock.tick(50); // fade-out done
  assert.equal(unlock.isOpen(), false);
  assert.equal(unlock.isBlocking(), false);
  unlock.tap(); // now clear button works!
  assert.equal(unlock.clicks(), 1);
  assert.deepEqual(unlock.sounds, ["new_friend"]); // strictly once!

  // 3. Subpackage load failure -> plays sfx_new_friend once and unlocks clear buttons
  const fallback = runClearFlow(true, false);
  fallback.setCrownsReady();
  fallback.tick(300);
  assert.equal(fallback.isOpen(), false);
  assert.deepEqual(fallback.sounds, ["new_friend"]);
  fallback.tap();
  assert.equal(fallback.clicks(), 1);
});
