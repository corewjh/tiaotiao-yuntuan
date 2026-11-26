// M3.7 Chunks 67–69: New-player tutorial framework, triggers, copy, skip/reset, fallback, and replay equivalence tests.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import test from "node:test";
import { LEVELS } from "../minigame/src/core/levels.ts";
import { spawnPlayer } from "../minigame/src/core/player.ts";
import { stepWorld } from "../minigame/src/core/world.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import type { TutorialSeen, TutorialStageContext } from "../minigame/src/platform/tutorial.ts";
import {
  clearTutorialSeenInStorage, drawTutorialBanner, loadTutorialSeenFromStorage, saveTutorialSeenToStorage,
  TUTORIAL_BANNER, TUTORIAL_SEEN_KEY, TUTORIAL_TIMING, TutorialManager, tutorialSkipRect,
} from "../minigame/src/tutorial/index.ts";
import {
  inputStream, REPLAY_FIXTURE, REPLAY_FRAMES, runScenario, SCENARIOS, scenarioSeed,
} from "./helpers/replay.ts";
import type { ReplayRow } from "./helpers/replay.ts";

const storage = new Map<string, unknown>();
const wxMock = {
  getStorageSync: (key: string) => storage.get(key),
  setStorageSync: (key: string, value: unknown) => storage.set(key, structuredClone(value)),
  loadSubpackage: (opts: { name: string; success?: () => void; fail?: (e?: unknown) => void }) => {
    opts.fail?.(new Error("subpackage unavailable"));
  },
};
Object.defineProperty(globalThis, "wx", { value: wxMock, configurable: true });
const { ensureTutorialModule, resetTutorialLoaderCache } = await import("../minigame/src/platform/tutorial.ts");
const {
  actionAt, CONTROL_BUBBLE, controlResetTutorialBox, drawControlPanel, MUSIC_BUBBLE, PAUSE_BUBBLE,
  TUTORIAL_RESET_NOTICE,
} = await import("../minigame/src/scenes/menu.ts");

function makeCtx(overrides: Partial<TutorialStageContext> = {}): TutorialStageContext {
  return {
    mode: "mainline",
    levelId: 1,
    controlScheme: "drag",
    autoDoubleJump: true,
    economyOpen: true,
    hasClearedMainline: false,
    seen: {},
    veteranMainlineBlocked: false,
    onSaveSeen: () => {},
    onPlayCue: () => {},
    ...overrides,
  };
}

test("M3.7 Chunk 67: game.json registers subpkg_tutorial and missing/failing subpackage degrades silently", async () => {
  const gameJson = JSON.parse(readFileSync(new URL("../minigame/game.json", import.meta.url), "utf8")) as {
    subpackages: { name: string; root: string }[];
  };
  assert.ok(
    gameJson.subpackages.some(sp => sp.name === "tutorial" && sp.root === "subpkg_tutorial"),
    "game.json must register tutorial -> subpkg_tutorial",
  );

  resetTutorialLoaderCache();
  wxMock.loadSubpackage = (opts) => { opts.fail?.(new Error("network offline")); };
  const loaded = await ensureTutorialModule();
  assert.equal(loaded, null);

  // Also handles synchronous throw from wx.loadSubpackage
  wxMock.loadSubpackage = () => { throw new Error("not supported"); };
  const loaded2 = await ensureTutorialModule();
  assert.equal(loaded2, null);
});

test("M3.7 Chunk 67: single-banner queue with >= 1s gap, <= 4s auto-dismiss, early fade-out, skip (mainline vs side), veteran detection, and reset", () => {
  storage.clear();
  // Veteran player (has cleared >= 1 mainline stage, no tutorialSeen key) blocks mainline tips only
  const vet = loadTutorialSeenFromStorage(true);
  assert.equal(vet.veteranMainlineBlocked, true);
  assert.deepEqual(vet.seen, {});

  let saved: TutorialSeen = { ...vet.seen };
  const mgr = new TutorialManager();
  mgr.onEnterStage(makeCtx({
    hasClearedMainline: true,
    seen: saved,
    veteranMainlineBlocked: vet.veteranMainlineBlocked,
    onSaveSeen: next => { saved = next; },
  }));
  assert.equal(mgr.enqueue({ id: "move", scope: "mainline", text: "按住屏幕左右拖动" }), false, "veteran must skip mainline tips");
  assert.equal(mgr.enqueue({ id: "side1", scope: "side", text: "雨云会沉，雷云变弹簧" }), true, "veteran still sees side tips once");
  assert.equal(mgr.getSnapshot().activeId, "side1");

  // Clear tutorialSeen (simulating 「重看新手提示」) -> veteran can now see mainline tips again
  clearTutorialSeenInStorage();
  const afterReset = loadTutorialSeenFromStorage(true);
  assert.equal(afterReset.veteranMainlineBlocked, false, "explicitly saved {} clears veteran block");
  assert.deepEqual(afterReset.seen, {});

  // Queue behavior: only 1 active at a time, >= 1s gap between consecutive banners, <= 4s auto-dismiss
  let cues = 0;
  saved = {};
  mgr.onEnterStage(makeCtx({
    seen: saved,
    veteranMainlineBlocked: false,
    onSaveSeen: next => { saved = next; saveTutorialSeenToStorage(next); },
    onPlayCue: () => { cues++; },
  }));
  assert.equal(mgr.enqueue({ id: "move", scope: "mainline", text: "按住屏幕左右拖动", icon: "drag_x" }), true);
  assert.equal(mgr.enqueue({ id: "star", scope: "mainline", text: "吃星星，攒星星币", icon: "star" }), true);
  assert.equal(mgr.getSnapshot().activeId, "move");
  assert.deepEqual(mgr.getSnapshot().queueIds, ["star"]);
  assert.equal(cues, 1);

  // Frozen world pauses timer
  mgr.advance(3000, true);
  assert.equal(mgr.getSnapshot().activeId, "move");
  assert.equal(mgr.getSnapshot().fadingOut, false);

  // Early dismiss triggers fade-out, then waits full 1000 ms gap before showing queued item
  assert.equal(mgr.dismissActiveEarly("move"), true);
  assert.equal(mgr.getSnapshot().fadingOut, true);
  mgr.advance(TUTORIAL_TIMING.fadeOutMs, false);
  assert.equal(mgr.getSnapshot().activeId, null, "banner finished fade-out");
  mgr.advance(TUTORIAL_TIMING.queueGapMs - 10, false);
  assert.equal(mgr.getSnapshot().activeId, null, "must keep >= 1 s gap before next tip");
  mgr.advance(20, false);
  assert.equal(mgr.getSnapshot().activeId, "star");
  assert.equal(cues, 2);

  // Auto-dismiss within maxDurationMs (4000 ms)
  mgr.advance(TUTORIAL_TIMING.maxDurationMs, false);
  assert.equal(mgr.getSnapshot().activeId, null, "banner must auto-dismiss by 4 s");

  // Mainline skip writes skipped:true and blocks future mainline tips, but NOT side tips
  assert.equal(mgr.enqueue({ id: "spring", scope: "mainline", text: "踩弹簧云，跳得更高", icon: "spring" }), true);
  mgr.advance(TUTORIAL_TIMING.queueGapMs, false);
  assert.equal(mgr.getSnapshot().activeId, "spring");
  const skip = tutorialSkipRect(TUTORIAL_BANNER.y);
  assert.equal(mgr.handleTap(skip.x + skip.w / 2, skip.y + skip.h / 2), true);
  assert.equal(mgr.getSnapshot().activeId, null);
  assert.equal(saved.skipped, true);
  assert.equal(mgr.enqueue({ id: "ring", scope: "mainline", text: "往上穿过光环，加速冲" }), false);
  mgr.advance(TUTORIAL_TIMING.queueGapMs, false);
  assert.equal(mgr.enqueue({ id: "side2", scope: "side", text: "踩翻转云会颠倒重力" }), true);
  assert.equal(mgr.getSnapshot().activeId, "side2");

  // Side skip only skips current tip, does not block other side tips
  assert.equal(mgr.handleTap(skip.x + skip.w / 2, skip.y + skip.h / 2), true);
  mgr.advance(TUTORIAL_TIMING.queueGapMs, false);
  assert.equal(mgr.enqueue({ id: "side3", scope: "side", text: "落入漩涡云可传送" }), true);
  assert.equal(mgr.getSnapshot().activeId, "side3");
  assert.ok(storage.has(TUTORIAL_SEEN_KEY));
});

test("M3.7 Chunk 67: skip button tap consumes touch before drag/wheel controller so zero movement or double jump occurs", () => {
  const mgr = new TutorialManager();
  mgr.onEnterStage(makeCtx());
  mgr.enqueue({ id: "move", scope: "mainline", text: "按住屏幕左右拖动", icon: "drag_x" });

  const controls = new Controller("drag", true, "mid");
  const skip = tutorialSkipRect(TUTORIAL_BANNER.y);
  const tapX = skip.x + skip.w / 2;
  const tapY = skip.y + skip.h / 2;

  // Simulate index.ts touch order: tutorial.handleTap runs BEFORE controls.start
  const consumed = mgr.handleTap(tapX, tapY);
  assert.equal(consumed, true);
  if (!consumed) {
    controls.start({ identifier: 7, clientX: tapX, clientY: tapY }, 100, 64, { design: 1, world: 6 });
  }
  controls.move({ identifier: 7, clientX: tapX + 120, clientY: tapY - 80 });
  controls.end({ identifier: 7, clientX: tapX + 120, clientY: tapY - 80 }, 150);

  const snap = controls.take(spawnPlayer(64, 100), 1);
  assert.equal(snap.heldL, false);
  assert.equal(snap.heldR, false);
  assert.equal(snap.pressL, false);
  assert.equal(snap.pressR, false);
  assert.equal(snap.pressJump, null);

  // Banner drawing renders text and skip button without throwing or using external images
  const texts: string[] = [];
  const fakeCtx = {
    save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    closePath() {}, fill() {}, stroke() {}, arc() {}, fillRect() {},
    fillText(t: string) { texts.push(t); },
    strokeText() {},
    globalAlpha: 1, font: "", textAlign: "", textBaseline: "", lineJoin: "", lineCap: "", lineWidth: 1,
    fillStyle: "", strokeStyle: "",
  } as unknown as CanvasRenderingContext2D;
  mgr.resetSeen();
  mgr.enqueue({ id: "move", scope: "mainline", text: "按住屏幕左右拖动", icon: "drag_x" });
  mgr.advance(100, false);
  drawTutorialBanner(fakeCtx, undefined, mgr.current!);
  assert.ok(texts.includes("按住屏幕左右拖动"));
  assert.ok(texts.includes("跳过"));
});

test("M3.7 Chunk 67: title control panel exposes 「重看新手提示」 in drag & wheel without colliding with outside-close", () => {
  const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
  for (const scheme of ["drag", "wheel"] as const) {
    const labels: string[] = [];
    const ctx = { fillText: (t: string) => labels.push(t) } as unknown as CanvasRenderingContext2D;
    const art = { panel() {}, sprite() {} } as unknown as Parameters<typeof drawControlPanel>[1];
    drawControlPanel(ctx, art, scheme, true, "mid", true);
    assert.ok(labels.includes("重看新手提示"));
    assert.ok(labels.includes(TUTORIAL_RESET_NOTICE));
    const box = controlResetTutorialBox(scheme);
    assert.equal(actionAt("title", box.x, box.y, bubbles, true, false, null, scheme), "resetTutorial");
    assert.equal(actionAt("title", 384, 900, bubbles, true, false, null, scheme), "closeControls");
  }
});

test("M3.7 Chunk 67: replay baseline fixtures match frame-for-frame with tutorial enabled vs disabled", () => {
  const expected = JSON.parse(gunzipSync(readFileSync(REPLAY_FIXTURE)).toString("utf8")) as {
    scenarios: Record<string, ReplayRow[]>;
  };

  for (const [index, scenario] of SCENARIOS.slice(0, 4).entries()) {
    const seed = scenarioSeed(index);
    const offRows = runScenario(scenario, seed);
    const baseRows = expected.scenarios[scenario.name];
    assert.equal(offRows.length, baseRows.length);
    for (let f = 0; f < baseRows.length; f++) {
      for (let c = 0; c < baseRows[f].length; c++) {
        assert.equal(offRows[f][c] === baseRows[f][c], true, `${scenario.name} f=${f} c=${c} baseline mismatch`);
      }
    }

    // Run identical scenario while feeding every tick into TutorialManager (tutorial ON)
    const mgr = new TutorialManager();
    const ctx = makeCtx({
      mode: scenario.name.startsWith("endless") ? "endless" : "mainline",
      levelId: LEVELS[0].id,
      seen: {},
      veteranMainlineBlocked: false,
    });
    mgr.onEnterStage(ctx);
    const world = scenario.create();
    const next = inputStream(seed);
    const recordRow = (): ReplayRow => {
      const p = world.player;
      const boss = world.arena?.boss ?? null;
      return [p.x, p.y, p.vx, p.vy, world.camera, world.medals, boss?.hp ?? null, boss?.x ?? null, boss?.y ?? null,
        p.state, world.lives, world.score, world.result, world.arena?.phase ?? null, p.flip?.direction ?? 0];
    };
    const onRows: ReplayRow[] = [recordRow()];
    for (let frame = 0; frame < REPLAY_FRAMES; frame++) {
      const input = next();
      const offers = world.endless?.perks?.offers;
      if (offers?.length) world.endless!.choosePerk(world, offers[0]);
      stepWorld(world, input);
      mgr.onWorldTick(world, ctx.controlScheme, ctx.autoDoubleJump);
      mgr.advance(60, false);
      onRows.push(recordRow());
    }
    assert.equal(onRows.length, offRows.length);
    for (let f = 0; f < offRows.length; f++) {
      for (let c = 0; c < offRows[f].length; c++) {
        assert.equal(onRows[f][c] === offRows[f][c], true, `${scenario.name} tutorial ON vs OFF mismatch at f=${f} c=${c}`);
      }
    }
  }
});
