import assert from "node:assert/strict";
import test from "node:test";
import { CHARACTER, INITIAL_SECONDS } from "../minigame/src/core/constants.ts";
import { fastForwardSettlement, scoreOnClear, takeNewFriendSound, visibleNewFriend } from "../minigame/src/core/score.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";

test("normal settlement emits the new-friend cue exactly when the banner appears", () => {
  const world = createWorld([[0, 115, 0, -1]]);
  const settlement = world.settlement = scoreOnClear(0, 50, INITIAL_SECONDS);
  settlement.newFriend = CHARACTER.pink;
  let cueCount = 0;
  for (let i = 0; i < 80; i++) {
    const before = visibleNewFriend(settlement);
    stepWorld(world, NO_INPUT);
    const appeared = before === undefined && visibleNewFriend(settlement) === CHARACTER.pink;
    assert.equal(world.sounds.includes("new_friend"), appeared);
    cueCount += Number(appeared);
  }
  assert.equal(cueCount, 1);
});

test("fast-forward reveals the character and consumes the same one-shot cue", () => {
  const world = createWorld([[0, 115, 0, -1]]);
  const settlement = world.settlement = scoreOnClear(0, 50, INITIAL_SECONDS);
  settlement.newFriend = CHARACTER.lazy;
  assert.equal(takeNewFriendSound(settlement), null);
  assert.equal(fastForwardSettlement(settlement), "score_roll");
  assert.equal(visibleNewFriend(settlement), CHARACTER.lazy);
  assert.equal(takeNewFriendSound(settlement), "new_friend");
  assert.equal(takeNewFriendSound(settlement), null);
  stepWorld(world, NO_INPUT);
  assert.deepEqual(world.sounds, []);
});

test("the existing audio player uses the two bundled files and the shared enemy-hit sound", async () => {
  const plays: string[] = [];
  Object.defineProperty(globalThis, "wx", {
    value: {
      getStorageSync: () => undefined,
      createInnerAudioContext: () => ({
        src: "",
        play() { plays.push(this.src); },
        stop() {}, onEnded() {}, onError() {},
      }),
    },
    configurable: true,
  });
  try {
    const { createAudio } = await import("../minigame/src/platform/audio.ts");
    const audio = createAudio();
    audio.play("curse_fire");
    audio.play("curse_fire");
    audio.play("enemy_hit");
    audio.play("new_friend");
    assert.deepEqual(plays, ["audio/sfx_curse_fire.mp3", "audio/sfx_curse_fire.mp3",
      "audio/sfx_enemy_hit.mp3", "audio/sfx_new_friend.mp3"]);
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});
