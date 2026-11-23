import assert from "node:assert/strict";
import test from "node:test";
import { JOYSTICK } from "../minigame/src/core/constants.ts";
import { resultLayout } from "../minigame/src/scenes/resultCelebration.ts";
import {
  CloudMusicPlayer, drawReplayOverlay, REPLAY_UI, replayActionAt, replayButtonRect,
  ReplayScheduler, skipButtonRect,
} from "../minigame/src/music/index.ts";
import type { MusicHost, ReplayNote, ReplayPanelArt } from "../minigame/src/music/index.ts";
import { canvasMock } from "./helpers/canvas.ts";

const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Exact replica of fitCanvas() design-to-screen mapping from minigame/src/index.ts. */
function projectViewport(
  windowWidth: number,
  windowHeight: number,
  safeArea?: { top: number; bottom: number; left: number; right: number },
) {
  const top = Math.max(0, safeArea?.top ?? 0);
  const bottom = Math.min(windowHeight, safeArea?.bottom ?? windowHeight);
  const side = Math.max(0, safeArea?.left ?? 0);
  const right = Math.min(windowWidth, safeArea?.right ?? windowWidth);
  const availableHeight = bottom - top;
  const scale = Math.max(
    1 / DESIGN_WIDTH,
    Math.min((right - side) / DESIGN_WIDTH, (availableHeight - JOYSTICK.area) / DESIGN_HEIGHT),
  );
  const width = DESIGN_WIDTH * scale;
  const height = DESIGN_HEIGHT * scale;
  const x = side + (right - side - width) / 2;
  const y = top + Math.max(0, (availableHeight - height - JOYSTICK.area) / 2);
  return {
    scale,
    x,
    y,
    fxView: { x: -x / scale, y: -y / scale, width: windowWidth / scale, height: windowHeight / scale },
    toScreen(r: Rect): Rect {
      return { x: x + r.x * scale, y: y + r.y * scale, w: r.w * scale, h: r.h * scale };
    },
  };
}

function createSilentScheduler(notes: readonly ReplayNote[], playing: boolean): ReplayScheduler {
  const host: MusicHost = {
    createWebAudioContext: () => null,
    createInnerAudioContext: () => ({
      src: "", volume: 1, paused: true, play() {}, pause() {}, stop() {}, destroy() {}, onEnded() {}, onError() {},
    }),
    readSampleBinary: () => null,
  };
  const player = new CloudMusicPlayer(host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => false });
  const scheduler = new ReplayScheduler(player);
  scheduler.start(notes, 4);
  if (!playing) scheduler.skip();
  return scheduler;
}

test("M3.4b-10: replay panel uses ui_panel, ui_btn_primary, ui_btn_secondary, button sizing/gap, icons, and centered finished state", () => {
  const notes: ReplayNote[] = [
    { timeSec: 0, durationSec: 0.6, midi: 60, db: 0, hit: true, label: "do", color: "#b23442" },
    { timeSec: 0.6, durationSec: 0.6, midi: 64, db: 0, hit: true, label: "mi", color: "#c09a1c" },
    { timeSec: 1.2, durationSec: 0.6, midi: 67, db: 0, hit: true, label: "sol", color: "#48c6d0" },
  ];

  // 1. Button dimensions and spacing satisfy spec: h >= 64, w >= 150, gap >= 24
  const playReplay = replayButtonRect(true);
  const playSkip = skipButtonRect(true)!;
  const doneReplay = replayButtonRect(false);
  assert.ok(playReplay.w >= 150 && playReplay.h >= 64, `replayBtn ${playReplay.w}x${playReplay.h} must be >= 150x64`);
  assert.ok(playSkip.w >= 150 && playSkip.h >= 64, `skipBtn ${playSkip.w}x${playSkip.h} must be >= 150x64`);
  assert.ok(playSkip.x - (playReplay.x + playReplay.w) >= 24, "button gap must be >= 24");
  assert.equal(skipButtonRect(false), null, "skip button hides when replay finishes");

  // Centered replay button keeps identical y and h (no vertical layout jump) and centers horizontally in panel
  assert.equal(doneReplay.y, playReplay.y);
  assert.equal(doneReplay.h, playReplay.h);
  assert.equal(doneReplay.w, playReplay.w);
  assert.equal(doneReplay.x + doneReplay.w / 2, REPLAY_UI.box.x + REPLAY_UI.box.w / 2);

  // 2. While playing: draws ui_panel, ui_btn_primary, ui_btn_secondary, rounded ribbon, icons, white-stroked active note
  const panels: { key?: string; x: number; y: number; w: number; h: number }[] = [];
  const art: ReplayPanelArt = {
    panel(_ctx, x, y, w, h, key) {
      panels.push({ key, x, y, w, h });
    },
  };
  let arcs: { r: number; stroke: string; fill: string }[] = [];
  let quadCurves = 0;
  let closePaths = 0;
  let whiteStrokes = 0;
  const labels: string[] = [];
  const strokedLabels: string[] = [];
  const ctx = canvasMock({
    quadraticCurveTo() { quadCurves++; },
    closePath() { closePaths++; },
    arc(_x, _y, r) {
      arcs.push({ r, stroke: String(this.strokeStyle), fill: String(this.fillStyle) });
    },
    stroke() {
      if (String(this.strokeStyle).toLowerCase() === "#ffffff") whiteStrokes++;
    },
    fillText(t) { labels.push(String(t)); },
    strokeText(t) { strokedLabels.push(String(t)); },
  });

  const playingSched = createSilentScheduler(notes, true);
  drawReplayOverlay(ctx, playingSched, { title: "你的演奏", subtitle: "你奏出了 69/69 个音" }, true, art);

  assert.deepEqual(panels.map(p => p.key), ["ui_panel", "ui_btn_primary", "ui_btn_secondary"]);
  assert.deepEqual(panels[0], { key: "ui_panel", ...REPLAY_UI.box });
  assert.deepEqual(panels[1], { key: "ui_btn_primary", ...playReplay });
  assert.deepEqual(panels[2], { key: "ui_btn_secondary", ...playSkip });
  assert.ok(quadCurves >= 4, "ribbon must use rounded corners");
  assert.ok(closePaths >= 4, "icons (arrowhead + double triangles) and rounded ribbon must draw closed paths");
  assert.ok(arcs.some(a => a.r === 11), "active note must render enlarged (r=11)");
  assert.ok(arcs.some(a => a.r === 7), "inactive notes must render normal size (r=7)");
  assert.ok(arcs.some(a => a.r === 9), "replay button must draw circular loop arrow icon (r=9)");
  assert.ok(whiteStrokes >= 1, "active note must have white stroke");
  assert.ok(labels.includes("重听") && labels.includes("跳过"));
  assert.ok(strokedLabels.includes("重听") && strokedLabels.includes("跳过"));

  // Hit-testing while playing
  assert.equal(replayActionAt(playReplay.x + 20, playReplay.y + 20, true), "replay");
  assert.equal(replayActionAt(playSkip.x + 20, playSkip.y + 20, true), "skip");

  // 3. When finished: only ui_panel + centered ui_btn_primary (skip hidden & non-clickable)
  panels.length = 0;
  labels.length = 0;
  const doneSched = createSilentScheduler(notes, false);
  drawReplayOverlay(ctx, doneSched, { title: "你的演奏" }, true, art);
  assert.deepEqual(panels.map(p => p.key), ["ui_panel", "ui_btn_primary"]);
  assert.deepEqual(panels[1], { key: "ui_btn_primary", ...doneReplay });
  assert.ok(labels.includes("重听") && !labels.includes("跳过"));
  assert.equal(replayActionAt(playSkip.x + playSkip.w - 20, playSkip.y + 20, false), null);
  assert.notEqual(replayActionAt(playSkip.x + 20, playSkip.y + 20, false), "skip");
  assert.equal(replayActionAt(doneReplay.x + 20, doneReplay.y + 20, false), "replay");
});

test("M3.4b-10: replay panel never overlaps settlement panel stars, scores, or buttons on 375x667 and 414x896", () => {
  const viewports = [
    { name: "375x667 (iPhone SE)", w: 375, h: 667, safe: undefined },
    { name: "414x896 (iPhone XR full)", w: 414, h: 896, safe: undefined },
    { name: "414x896 (iPhone XR safeArea)", w: 414, h: 896, safe: { top: 44, bottom: 862, left: 0, right: 414 } },
  ];

  for (const vp of viewports) {
    const proj = projectViewport(vp.w, vp.h, vp.safe);
    const screenReplay = proj.toScreen(REPLAY_UI.box);

    // Replay panel must stay completely inside the visible viewport (and below top safe area)
    const minTop = vp.safe?.top ?? 0;
    assert.ok(screenReplay.x >= 0, `${vp.name}: replay x ${screenReplay.x} < 0`);
    assert.ok(screenReplay.x + screenReplay.w <= vp.w + 0.01, `${vp.name}: replay right exceeds width`);
    assert.ok(screenReplay.y >= minTop, `${vp.name}: replay top ${screenReplay.y} < safe top ${minTop}`);

    // Check both 3-button (401/402 -> next stage) and 2-button (403 -> select) clear layouts
    for (const threeButtons of [true, false]) {
      const panelHeight = threeButtons ? 700 : 668;
      const crownY = threeButtons ? 616 : 667;
      const layout = resultLayout(panelHeight, crownY, proj.fxView);
      const settlementPanel = proj.toScreen(layout.panel);
      assert.equal(
        rectsOverlap(screenReplay, settlementPanel),
        false,
        `${vp.name} (${threeButtons ? "3btn" : "2btn"}): replay panel overlaps settlement panel`,
      );

      // Explicitly verify zero overlap against title, stars/scores rows, crowns, and action buttons
      const at = (compact: number, original: number) => (threeButtons ? compact : original);
      const clearElements: Rect[] = [
        { x: 180, y: at(276, 297) - 32, w: 408, h: 64 }, // txt_clear
        { x: 120, y: at(362, 396) - 24, w: 520, h: 48 }, // process score
        { x: 120, y: at(424, 462) - 24, w: 520, h: 48 }, // star / medal bonus
        { x: 120, y: at(486, 528) - 24, w: 520, h: 48 }, // time bonus
        { x: 120, y: at(558, 609) - 28, w: 520, h: 56 }, // total score
        { x: 250, y: crownY - 36, w: 268, h: 72 },       // crowns / stars display
        ...(threeButtons
          ? [
              { x: 384 - 167, y: 730 - 46, w: 334, h: 92 },
              { x: 230 - 127, y: 832 - 46, w: 254, h: 92 },
              { x: 538 - 127, y: 832 - 46, w: 254, h: 92 },
            ]
          : [
              { x: 230 - 127, y: 780 - 46, w: 254, h: 92 },
              { x: 538 - 127, y: 780 - 46, w: 254, h: 92 },
            ]),
      ];
      for (const el of clearElements) {
        assert.equal(
          rectsOverlap(screenReplay, proj.toScreen(el)),
          false,
          `${vp.name}: replay overlaps clear element at y=${el.y}`,
        );
      }
    }
  }
});
