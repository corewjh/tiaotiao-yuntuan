import assert from "node:assert/strict";
import test from "node:test";
import data from "../data/endless_chunks.json" with { type: "json" };
import { CHARACTER, DEATH_MARGIN, VIEW } from "../minigame/src/core/constants.ts";
import { hurt } from "../minigame/src/core/collide.ts";
import { EndlessLayout } from "../minigame/src/core/endless.ts";
import { endlessHeight } from "../minigame/src/core/endlessRun.ts";
import { isEnemy } from "../minigame/src/core/objects.ts";
import { addMedal } from "../minigame/src/core/score.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createEndlessWorld, stepWorld } from "../minigame/src/core/world.ts";

test("long climbs keep at least two full pieces ahead and reclaim objects a screen below", () => {
  const seed = 15476;
  const world = createEndlessWorld(seed);
  const layout = new EndlessLayout(seed);
  const pieces = Array.from({ length: 300 }, () => layout.append());
  const largestChunk = Math.max(...data.chunks.map(chunk => chunk.rows.length + 2));
  const initial = world.objects.slice();
  world.player.state = "standing";
  let cursor = 0;
  for (let height = 0; height < 40000; height += 31) {
    world.player.y = -height;
    stepWorld(world, NO_INPUT);
    const camera = world.camera;
    const center = camera + VIEW / 2;
    while (pieces[cursor].top >= center) cursor++;
    assert.equal(world.endless!.world, pieces[cursor].world);
    const expectedEnemy = [10, 11, 12, 13, 14, 15, 16, 11][pieces[cursor].world - 1];
    assert.ok(world.objects.filter(obj => isEnemy(obj.type)).every(obj => obj.type === expectedEnemy));
    const firstEntirelyAbove = pieces.findIndex(piece => piece.bottom <= camera);
    assert.ok(firstEntirelyAbove >= 0);
    const ahead = pieces[firstEntirelyAbove + 1];
    const [x, y] = ahead.rows[0];
    assert.ok(world.objects.some(obj => obj.x === x && obj.y === y));
    assert.ok(world.objects.every(obj => obj.y <= camera + 2 * VIEW));
    assert.ok(world.objects.length <= 5 * largestChunk + 5, `object count at ${height}`);
  }
  assert.equal(world.tick, Math.ceil(40000 / 31));
  assert.ok(initial.every(obj => !world.objects.includes(obj)));
  assert.equal(world.seconds, 0);
});

test("the camera center changes worlds nine times and BGM returns to morning after world eight", async () => {
  const tracks: string[] = [];
  const mockWx = {
    createInnerAudioContext: () => ({
      src: "", paused: true,
      play() { this.paused = false; tracks.push(this.src); },
      stop() { this.paused = true; },
      onEnded() {}, onError() {},
    }),
    getStorageSync: () => undefined,
    loadSubpackage: ({ success }: { success(): void }) => success(),
  };
  Object.defineProperty(globalThis, "wx", { value: mockWx, configurable: true });
  const { createAudio, musicForWorld } = await import("../minigame/src/platform/audio.ts").finally(() => {
    Reflect.deleteProperty(globalThis, "wx");
  });
  const audio = createAudio();
  const world = createEndlessWorld(15476);
  const run = world.endless!;
  const switches = [{ world: run.world, height: 0 }];
  await audio.setMusic(musicForWorld(run.world));

  const stride = 10;
  for (let height = 0; height <= 44000; height += stride) {
    const previous = run.world;
    world.camera = -height - VIEW / 2;
    world.player.y = -height;
    run.sync(world);
    if (run.world !== previous) {
      switches.push({ world: run.world, height });
      await audio.setMusic(musicForWorld(run.world));
    }
  }
  assert.deepEqual(switches.map(change => change.world), [1, 2, 3, 4, 5, 6, 7, 8, 1, 2]);
  for (const [index, { height }] of switches.entries()) {
    // The seam is at the first bottom beyond the threshold, sampled every ten units.
    assert.ok(height >= index * 4500 && height < index * 4500 + 260 + stride);
  }
  assert.deepEqual(tracks, [
    "audio/bgm_morning.mp3", "subpkg_bgm/bgm_night.mp3", "subpkg_bgm/bgm_day.mp3", "subpkg_bgm/bgm_dusk.mp3",
    "audio/bgm_morning.mp3", "subpkg_bgm/bgm_day.mp3", "subpkg_bgm/bgm_dusk.mp3", "subpkg_bgm/bgm_night.mp3",
    "audio/bgm_morning.mp3", "subpkg_bgm/bgm_night.mp3",
  ]);
});

test("final death uses the existing fall boundary and settles once without a campaign result", () => {
  const results: unknown[] = [];
  const world = createEndlessWorld(42, CHARACTER.pink, result => results.push(result));
  world.medals = 7;
  world.score = 1240;
  world.player.y = -487;
  world.player.state = "standing";
  stepWorld(world, NO_INPUT);
  world.player.y = world.camera + VIEW + DEATH_MARGIN - 1;
  world.player.state = "fall";
  world.player.vy = 5;
  stepWorld(world, NO_INPUT);
  assert.equal(world.player.state, "dead");
  assert.equal(world.player.vy, -13);
  assert.equal(world.arenaCloud, null);
  assert.equal(world.endless!.result, null);
  for (let i = 0; i < 100; i++) stepWorld(world, NO_INPUT);
  assert.equal(world.result, "gameover");
  assert.equal(world.lives, 0);
  assert.equal(world.settlement, null);
  assert.deepEqual(results, [{ seed: 42, score: 1720, height: 48, medals: 7 }]);
  assert.equal(world.endless!.result, results[0]);
});

test("endless stars score and shield damage without granting a life", () => {
  const world = createEndlessWorld(-2026);
  world.medals = 49;
  addMedal(world);
  assert.equal(world.medals, 50);
  assert.equal(world.score, 100);
  assert.equal(world.lives, 1);
  assert.equal(world.extraLifeFlash, 0);
  assert.ok(!world.sounds.includes("extra_life"));
  hurt(world);
  assert.equal(world.medals, 40);
  assert.equal(world.player.state, "hurt");
  const starless = createEndlessWorld(12);
  hurt(starless);
  assert.equal(starless.player.state, "dead");
  assert.equal(starless.lives, 1);
});

test("height points use the highest living feet position while HUD height follows the current feet", () => {
  const world = createEndlessWorld(97);
  world.player.state = "standing";
  world.score = 600;
  const observe = (y: number) => {
    world.player.y = y;
    stepWorld(world, NO_INPUT);
    return [world.endless!.score(world.score), endlessHeight(world.player.y)];
  };
  assert.deepEqual(observe(-109), [700, 10]);
  assert.deepEqual(observe(-119), [710, 11]);
  assert.deepEqual(observe(-101), [710, 10]);
});
