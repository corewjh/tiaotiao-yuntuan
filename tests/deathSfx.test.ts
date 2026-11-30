// M3.10 Block 79: Character death SFX synthesis assets, subpkg_sfx registration, and fallback routing.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { DEATH_SFX } from "../minigame/src/worldTheme/constants.ts";

const played: string[] = [];
let subpackageSucceeds = false;
const subpackageRequests: string[] = [];

Object.defineProperty(globalThis, "wx", {
  configurable: true,
  writable: true,
  value: {
    getStorageSync: () => undefined,
    setStorageSync() {},
    createInnerAudioContext: () => ({
      src: "",
      volume: 1,
      play() { played.push(this.src); },
      pause() {},
      stop() {},
      onEnded() {},
      onError() {},
    }),
    loadSubpackage(opts: { name: string; success?: () => void; fail?: () => void }) {
      subpackageRequests.push(opts.name);
      queueMicrotask(() => {
        if (subpackageSucceeds) opts.success?.();
        else opts.fail?.();
      });
    },
  },
});

const { createAudio, isDeathSfxReady, preloadSfxPackage, resetDeathSfxState } =
  await import("../minigame/src/platform/audio.ts");

function parseProbe(filePath: string) {
  // ffmpeg writes volumedetect & stream info to stderr even on exit code 0
  const res = execFileSync("sh", ["-c", `ffmpeg -hide_banner -i "${filePath}" -af volumedetect -f null - 2>&1`], {
    encoding: "utf8",
  });
  const durMatch = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(res);
  const maxMatch = /max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/.exec(res);
  const srMatch = /(\d+)\s*Hz,\s*(mono|stereo)/.exec(res);
  assert.ok(durMatch && maxMatch && srMatch, `ffmpeg probe failed for ${filePath}`);
  const duration = Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3]);
  return {
    duration,
    maxDb: Number(maxMatch[1]),
    sampleRate: Number(srMatch[1]),
    channels: srMatch[2],
  };
}

test("M3.10 Block 79: game.json registers subpkg_sfx with entry game.js and 4 valid MP3 cues aligned to sfx_death", () => {
  const gameJson = JSON.parse(readFileSync(new URL("../minigame/game.json", import.meta.url), "utf8")) as {
    subpackages: { name: string; root: string }[];
  };
  assert.ok(
    gameJson.subpackages.some(p => p.name === DEATH_SFX.subpackageName && p.root === DEATH_SFX.subpackageRoot),
    "subpkg_sfx must be registered in minigame/game.json",
  );
  assert.ok(existsSync(new URL("../minigame/subpkg_sfx/game.js", import.meta.url)), "subpkg_sfx/game.js must exist");
  assert.ok(existsSync(new URL("../tools/audio/make_death_sfx.py", import.meta.url)), "synthesis script must be committed");

  const refPath = new URL("../minigame/audio/sfx_death.mp3", import.meta.url).pathname;
  const ref = parseProbe(refPath);

  for (const spec of DEATH_SFX.characters) {
    const cueUrl = new URL(`../minigame/subpkg_sfx/sfx_death_${spec.id}.mp3`, import.meta.url);
    assert.ok(existsSync(cueUrl), `missing sfx_death_${spec.id}.mp3`);
    assert.ok(statSync(cueUrl).size > 2000 && statSync(cueUrl).size <= 20000);
    const info = parseProbe(cueUrl.pathname);
    assert.equal(info.sampleRate, DEATH_SFX.sampleRateHz);
    assert.equal(info.channels, "mono");
    assert.ok(
      info.duration >= DEATH_SFX.minDurationSec && info.duration <= DEATH_SFX.maxDurationSec,
      `sfx_death_${spec.id}.mp3 duration ${info.duration}s outside [${DEATH_SFX.minDurationSec}, ${DEATH_SFX.maxDurationSec}]s`,
    );
    assert.ok(
      Math.abs(info.maxDb - ref.maxDb) <= DEATH_SFX.maxPeakDeltaDb,
      `sfx_death_${spec.id}.mp3 peak ${info.maxDb} dB differs > ${DEATH_SFX.maxPeakDeltaDb} dB from ${ref.maxDb} dB`,
    );
  }
});

test("M3.10 Block 79: audio.play('death', character) falls back to sfx_death until subpkg_sfx loads, then plays sfx_death_0..3", async () => {
  resetDeathSfxState();
  played.length = 0;
  subpackageRequests.length = 0;

  const audio = createAudio();

  // Before preload: falls back to main package sfx_death.mp3
  audio.play("death", 0);
  audio.play("death", 2);
  assert.deepEqual(played, ["audio/sfx_death.mp3", "audio/sfx_death.mp3"]);

  // Failed subpackage load: stays on fallback and allows later retry
  subpackageSucceeds = false;
  assert.equal(await preloadSfxPackage(), false);
  assert.equal(isDeathSfxReady(), false);
  played.length = 0;
  audio.play("death", 3);
  assert.deepEqual(played, ["audio/sfx_death.mp3"]);

  // Successful subpackage load: routes to subpkg_sfx/sfx_death_0..3.mp3
  subpackageSucceeds = true;
  assert.equal(await preloadSfxPackage(), true);
  assert.equal(isDeathSfxReady(), true);
  assert.deepEqual(subpackageRequests, ["sfx", "sfx"]);

  played.length = 0;
  audio.play("death", 0);
  audio.play("death", 1);
  audio.play("death", 2);
  audio.play("death", 3);
  audio.play("jump", 2);
  assert.deepEqual(played, [
    "subpkg_sfx/sfx_death_0.mp3",
    "subpkg_sfx/sfx_death_1.mp3",
    "subpkg_sfx/sfx_death_2.mp3",
    "subpkg_sfx/sfx_death_3.mp3",
    "audio/sfx_jump.mp3",
  ]);

  // Muting SFX still blocks death cues
  played.length = 0;
  audio.toggleSfx();
  audio.play("death", 1);
  assert.deepEqual(played, []);

  resetDeathSfxState();
});
