// M3.7 Chunks 67–69: New-player tutorial framework, triggers, copy, skip/reset, fallback, and replay equivalence tests.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import test from "node:test";
import { MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { LEVELS } from "../minigame/src/core/levels.ts";
import { spawnPlayer } from "../minigame/src/core/player.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import type { TutorialSeen, TutorialStageContext } from "../minigame/src/platform/tutorial.ts";
import {
  clearTutorialSeenInStorage, drawTutorialBanner, loadTutorialSeenFromStorage,
  mainlineCheckpointTip, mainlineDjumpTip, mainlineEnemyTip, mainlineMoveTip, mainlineRingTip,
  mainlineSpringTip, mainlineStarTip, saveTutorialSeenToStorage, sideEntryTip, TUTORIAL_BANNER,
  TUTORIAL_SEEN_KEY, TUTORIAL_TIMING, TutorialManager, tutorialSkipRect,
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

  for (const [index, scenario] of SCENARIOS.entries()) {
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
    const mode = scenario.name.startsWith("endless") ? "endless"
      : scenario.name.includes("boss") ? "boss" : "mainline";
    const ctx = makeCtx({
      mode,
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

test("M3.7 Chunk 68: all 7 mainline tips (move, djump, star, spring, ring, enemy, checkpoint) trigger, switch copy by scheme/autoDoubleJump/economy, stay <= 16 chars, early-dismiss accurately, and respect boss/endless rules", () => {
  // 1. Copy variants & <= 16-char length constraint
  const allTips = [
    mainlineMoveTip("drag"),
    mainlineMoveTip("wheel"),
    mainlineDjumpTip("drag", true),
    mainlineDjumpTip("drag", false),
    mainlineDjumpTip("wheel", true),
    mainlineDjumpTip("wheel", false),
    mainlineStarTip(true),
    mainlineStarTip(false),
    mainlineSpringTip(),
    mainlineRingTip(),
    mainlineEnemyTip(),
    mainlineCheckpointTip(),
  ];
  for (const tip of allTips) {
    assert.ok(tip.text.length > 0 && tip.text.length <= 16, `tip ${tip.id} "${tip.text}" exceeds 16 chars`);
  }
  assert.equal(mainlineMoveTip("drag").text, "按住屏幕左右拖动");
  assert.equal(mainlineMoveTip("wheel").text, "左右推轮盘移动");
  assert.equal(mainlineDjumpTip("drag", true).text, "手指上推，自动二段跳");
  assert.equal(mainlineDjumpTip("drag", false).text, "跳到高处点一下，再跳一次");
  assert.equal(mainlineDjumpTip("wheel", true).text, "往上推轮盘，再跳一次");
  assert.equal(mainlineStarTip(true).text, "吃星星，攒星星币");
  assert.equal(mainlineStarTip(false).text, "吃星星，拿高分");

  // 2. move: triggers at 0.5 s in 1-1; early dismiss when cumulative horizontal travel >= 16 units
  const baseRows = [
    [52, 240, OBJECT.platform, MARKER.start],
    [52, 80, OBJECT.platform, MARKER.goal],
  ];
  const wMove = createWorld(baseRows);
  const mgr = new TutorialManager();
  mgr.onEnterStage(makeCtx({ mode: "mainline", levelId: 1, controlScheme: "drag" }));
  mgr.advance(450, false);
  assert.equal(mgr.getSnapshot().activeId, null, "move must wait 0.5 s");
  mgr.advance(60, false);
  assert.equal(mgr.getSnapshot().activeId, "move");
  assert.equal(mgr.getSnapshot().activeText, "按住屏幕左右拖动");
  wMove.player.px = 64; wMove.player.x = 74; // +10 units
  mgr.onWorldTick(wMove, "drag", true);
  assert.equal(mgr.getSnapshot().fadingOut, false, "10 units < 16 must not early-dismiss");
  wMove.player.px = 74; wMove.player.x = 80; // +6 -> 16 units total
  mgr.onWorldTick(wMove, "drag", true);
  assert.equal(mgr.getSnapshot().fadingOut, true, "16 units must early-dismiss move tip");

  // Wheel scheme copy switches cleanly
  mgr.onEnterStage(makeCtx({ mode: "mainline", levelId: 1, controlScheme: "wheel", seen: {} }));
  mgr.advance(520, false);
  assert.equal(mgr.getSnapshot().activeText, "左右推轮盘移动");

  // 3. djump: triggers after 2nd landing on first canDoubleJump window; early dismiss on double_jump sound
  const wDj = createWorld(baseRows);
  mgr.onEnterStage(makeCtx({ mode: "mainline", levelId: 1, controlScheme: "drag", autoDoubleJump: false, seen: { move: true } }));
  wDj.player.landed = true;
  wDj.player.vy = -4; // inside canDoubleJump window (> JUMP.double = -5)
  mgr.onWorldTick(wDj, "drag", false);
  assert.equal(mgr.getSnapshot().activeId, null, "1st landing must not trigger djump yet");
  wDj.player.landed = true;
  mgr.onWorldTick(wDj, "drag", false);
  assert.equal(mgr.getSnapshot().activeId, "djump");
  assert.equal(mgr.getSnapshot().activeText, "跳到高处点一下，再跳一次");
  wDj.player.landed = false;
  wDj.sounds.push("double_jump");
  mgr.onWorldTick(wDj, "drag", false);
  assert.equal(mgr.getSnapshot().fadingOut, true, "completing double jump must early-dismiss djump");

  // 4. star / spring / ring / enemy / checkpoint triggers & early dismissals (and NO duplicate invincible power tip)
  const encRows = [
    [52, 240, OBJECT.platform, MARKER.start],
    [60, 200, OBJECT.orb, 0],
    [52, 80, OBJECT.platform, MARKER.goal],
  ];
  const wPow = createWorld(encRows);
  mgr.onEnterStage(makeCtx({ mode: "mainline", levelId: 2, seen: { move: true, djump: true } }));
  mgr.onWorldTick(wPow);
  assert.equal(mgr.getSnapshot().activeId, null, "invincible orb must NOT emit duplicate tutorial tip");

  // star (with economyOpen=false -> 吃星星，拿高分) + early dismiss on medal sound
  const wStar = createWorld([[52, 240, OBJECT.platform, MARKER.start], [60, 200, OBJECT.medal, 0], [52, 80, OBJECT.platform, MARKER.goal]]);
  mgr.onEnterStage(makeCtx({ mode: "mainline", levelId: 1, economyOpen: false, seen: { move: true, djump: true } }));
  mgr.onWorldTick(wStar);
  assert.equal(mgr.getSnapshot().activeId, "star");
  assert.equal(mgr.getSnapshot().activeText, "吃星星，拿高分");
  wStar.sounds.push("medal");
  mgr.onWorldTick(wStar);
  assert.equal(mgr.getSnapshot().fadingOut, true, "collecting star must early-dismiss star tip");

  // spring + early dismiss on spring sound
  const wSpring = createWorld([[52, 240, OBJECT.platform, MARKER.start], [60, 200, OBJECT.spring, 0], [52, 80, OBJECT.platform, MARKER.goal]]);
  mgr.onEnterStage(makeCtx({ mode: "mainline", levelId: 2, seen: { move: true, djump: true, star: true } }));
  mgr.onWorldTick(wSpring);
  assert.equal(mgr.getSnapshot().activeId, "spring");
  wSpring.sounds.push("spring");
  mgr.onWorldTick(wSpring);
  assert.equal(mgr.getSnapshot().fadingOut, true);

  // ring + early dismiss on boost sound
  const wRing = createWorld([[52, 240, OBJECT.platform, MARKER.start], [60, 200, OBJECT.boost, 0], [52, 80, OBJECT.platform, MARKER.goal]]);
  mgr.onEnterStage(makeCtx({ mode: "mainline", levelId: 2, seen: { move: true, djump: true, star: true, spring: true } }));
  mgr.onWorldTick(wRing);
  assert.equal(mgr.getSnapshot().activeId, "ring");
  wRing.sounds.push("boost");
  mgr.onWorldTick(wRing);
  assert.equal(mgr.getSnapshot().fadingOut, true);

  // enemy (no early dismiss; stays active until 4 s)
  const wEnemy = createWorld([[52, 240, OBJECT.platform, MARKER.start], [60, 200, 10, 0], [52, 80, OBJECT.platform, MARKER.goal]]);
  mgr.onEnterStage(makeCtx({ mode: "mainline", levelId: 2, seen: { move: true, djump: true, star: true, spring: true, ring: true } }));
  mgr.onWorldTick(wEnemy);
  assert.equal(mgr.getSnapshot().activeId, "enemy");
  assert.equal(mgr.getSnapshot().activeText, "上升撞飞敌人，下落别踩到");
  mgr.advance(2000, false);
  assert.equal(mgr.getSnapshot().fadingOut, false);
  mgr.advance(2100, false);
  assert.equal(mgr.getSnapshot().activeId, null);

  // checkpoint
  const wCp = createWorld(baseRows);
  mgr.onEnterStage(makeCtx({ mode: "mainline", levelId: 2, seen: { move: true, djump: true, star: true, spring: true, ring: true, enemy: true } }));
  mgr.onWorldTick(wCp);
  assert.equal(mgr.getSnapshot().activeId, null);
  wCp.checkpoint = MARKER.checkpoint;
  mgr.onWorldTick(wCp);
  assert.equal(mgr.getSnapshot().activeId, "checkpoint");
  assert.equal(mgr.getSnapshot().activeText, "掉下去会从这里重来");

  // 5. Boss & Endless do NOT proactively fire move/djump, but DO fire unseen encounter tips (e.g. spring)
  for (const mode of ["boss", "endless"] as const) {
    const wMode = createWorld(baseRows);
    mgr.onEnterStage(makeCtx({ mode, levelId: mode === "boss" ? 3 : 0, seen: {} }));
    mgr.advance(1000, false);
    assert.equal(mgr.getSnapshot().activeId, null, `${mode} must not proactively trigger move`);
    wMode.player.landed = true;
    wMode.player.vy = -4;
    mgr.onWorldTick(wMode);
    wMode.player.landed = true;
    mgr.onWorldTick(wMode);
    assert.equal(mgr.getSnapshot().activeId, null, `${mode} must not proactively trigger djump`);

    const wModeSpring = createWorld([[52, 240, OBJECT.platform, MARKER.start], [60, 200, OBJECT.spring, 0], [52, 80, OBJECT.platform, MARKER.goal]]);
    mgr.onWorldTick(wModeSpring);
    assert.equal(mgr.getSnapshot().activeId, "spring", `${mode} still shows unseen encounter tips`);
  }
});

test("M3.7 Chunk 69: side 1–3 and Cloud Song first-entry tips pop at 0.5 s, wait for Cloud Song mood picker to close, stay <= 16 chars, avoid duplicating side2 hint sign, and skip only current side tip", () => {
  const sideModes = ["side1", "side2", "side3", "side4"] as const;
  const side2HintSign = "踩上去，世界就倒过来";
  for (const mode of sideModes) {
    const tip = sideEntryTip(mode);
    assert.ok(tip, `${mode} must define an entry tip`);
    assert.equal(tip.scope, "side");
    assert.ok(tip.text.length > 0 && tip.text.length <= 16, `${mode} copy "${tip.text}" exceeds 16 chars`);
  }
  assert.notEqual(sideEntryTip("side2")!.text, side2HintSign, "side2 banner must not duplicate in-level hint sign");
  assert.equal(sideEntryTip("side4")!.text, "选颜色弹音，踩发光云收乐句");

  // Veteran with mainline skipped still sees every side tip once at 0.5 s
  let saved: TutorialSeen = { skipped: true };
  const mgr = new TutorialManager();
  const skip = tutorialSkipRect(TUTORIAL_BANNER.y);

  for (const mode of ["side1", "side2", "side3"] as const) {
    mgr.onEnterStage(makeCtx({
      mode,
      levelId: mode === "side1" ? 101 : mode === "side2" ? 201 : 301,
      hasClearedMainline: true,
      seen: saved,
      veteranMainlineBlocked: true,
      onSaveSeen: next => { saved = next; },
    }));
    mgr.advance(450, false);
    assert.equal(mgr.getSnapshot().activeId, null, `${mode} must wait 0.5 s`);
    mgr.advance(60, false);
    assert.equal(mgr.getSnapshot().activeId, mode);
    assert.equal(mgr.getSnapshot().activeText, sideEntryTip(mode)!.text);

    // Skipping a side tip skips ONLY this one and leaves other side chapters eligible
    assert.equal(mgr.handleTap(skip.x + skip.w / 2, skip.y + skip.h / 2), true);
    assert.equal(mgr.getSnapshot().activeId, null);
    assert.equal(saved[mode], true);

    // Re-entering same side chapter does NOT pop it again
    mgr.onEnterStage(makeCtx({ mode, levelId: 102, seen: saved, onSaveSeen: next => { saved = next; } }));
    mgr.advance(1000, false);
    assert.equal(mgr.getSnapshot().activeId, null, `${mode} must only pop once`);
  }

  // Cloud Song (side4): stays silent while mood picker freezes world, then pops 0.5 s after mood picker closes
  mgr.onEnterStage(makeCtx({
    mode: "side4",
    levelId: 401,
    hasClearedMainline: true,
    seen: saved,
    veteranMainlineBlocked: true,
    onSaveSeen: next => { saved = next; },
  }));
  mgr.advance(3000, true); // mood picker open -> frozen=true
  assert.equal(mgr.getSnapshot().activeId, null, "side4 tip must wait while mood picker is open");
  mgr.advance(450, false); // mood picker closed, 0.45 s elapsed
  assert.equal(mgr.getSnapshot().activeId, null);
  mgr.advance(60, false);  // 0.51 s elapsed after close -> pops!
  assert.equal(mgr.getSnapshot().activeId, "side4");
  assert.equal(mgr.getSnapshot().activeText, "选颜色弹音，踩发光云收乐句");
});
