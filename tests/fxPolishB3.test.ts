import assert from "node:assert/strict";
import test from "node:test";
import { VICTORY } from "../minigame/src/scenes/victory.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { CANNON, cannonOrigin, cannonPiece, cheerPose } = await import("../minigame/src/render/victory.ts");
Reflect.deleteProperty(globalThis, "wx");

const VIEWS = [{ x: 0, y: 0, width: 768, height: 1024 }, { x: 0, y: -197, width: 768, height: 1662 },
  { x: -82, y: -29, width: 932, height: 1243 }];
const END = (VICTORY.duration - 500) / 1000;

test("M2.8f F6: confetti bursts up within ~0.4 s, then flutters down instead of drifting up", () => {
  for (const view of VIEWS) for (let id = 0; id < 72; id++) {
    const side = id < 36 ? 0 : 1, start = cannonPiece(id, side, 0, view);
    const origin = cannonOrigin(side, view);
    assert.deepEqual([start.x, start.y], [origin.x, origin.y]);
    const peakY = Math.min(...Array.from({ length: 166 }, (_, i) => cannonPiece(id, side, i / 100, view).y));
    const climb = origin.y - peakY;
    assert.ok(origin.y - cannonPiece(id, side, 0.4, view).y >= climb * 0.85, `burst ${id}`);
    assert.ok(cannonPiece(id, side, END, view).y > cannonPiece(id, side, 1.0, view).y, `falling by the cloud ${id}`);
    const fall = (cannonPiece(id, side, 1.5, view).y - cannonPiece(id, side, 1.2, view).y) / 0.3;
    assert.ok(fall > 0 && fall < CANNON.terminal * view.height / 1024 * 1.4, `slow flutter ${id}`);
  }
});

test("M2.8f F6: cannons sit on the visible screen edges, including wide screens", () => {
  for (const view of VIEWS) {
    assert.equal(cannonOrigin(0, view).x, view.x + CANNON.edge);
    assert.equal(cannonOrigin(1, view).x, view.x + view.width - CANNON.edge);
  }
});

test("M2.8f F7: after landing the hero breathes, hops 30 px and keeps moving until the cloud", () => {
  for (const [time, frame] of [[149, 0], [150, 1], [450, 2], [900, 3]] as const) assert.equal(cheerPose(time).frame, frame);
  assert.deepEqual(cheerPose(1050), { frame: 3, lift: 0, sx: 1, sy: 1 });
  const idle = Array.from({ length: VICTORY.cloudStart - 200 - 1050 }, (_, i) => cheerPose(1050 + i));
  const frames = [...new Set(idle.map(pose => pose.frame))];
  assert.deepEqual(frames, [3, 0, 1, 2]);
  const maxLift = Math.max(...idle.map(pose => pose.lift));
  assert.ok(maxLift > 29 && maxLift <= 30);
  for (let i = 0; i + 100 < idle.length; i += 50) {
    const window = idle.slice(i, i + 100);
    assert.ok(window.some(pose => JSON.stringify(pose) !== JSON.stringify(window[0])), `still from ${1250 + i} ms`);
  }
});
