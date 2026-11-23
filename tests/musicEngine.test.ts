import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { OBJECT } from "../minigame/src/core/constants.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { WorldSound } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import {
  ACCOMP_DB, CloudMusicPlayer, dbToGain, FALLBACK_POOL_SIZE, midiToName, nameToMidi,
  replaceLandingJump, ReplayScheduler, resolveSample, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI,
} from "../minigame/src/music/index.ts";
import type {
  InnerAudioLike, MusicHost, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike,
} from "../minigame/src/music/index.ts";
import * as side4 from "../minigame/src/side4/index.ts";

const samplesRoot = new URL("../minigame/subpkg_side4/samples/", import.meta.url);

interface ScheduledSource {
  buffer: { midi: number };
  startTime: number;
  gainValue: number;
  rateValue: number;
  ramps: { target: number; endTime: number }[];
  stopped: boolean;
}

function createFakeWebAudioHost() {
  let now = 1.25;
  let resumeCalls = 0;
  let closed = false;
  const scheduled: ScheduledSource[] = [];
  const masterGains: number[] = [];

  const ctx: WebAudioContextLike = {
    get currentTime() { return now; },
    state: "running",
    destination: { kind: "destination" },
    resume() { resumeCalls++; },
    close() { closed = true; },
    createGain(): WebAudioGainLike {
      let value = 1;
      const node: WebAudioGainLike = {
        gain: {
          get value() { return value; },
          set value(v: number) { value = v; },
          setValueAtTime(v: number) { value = v; },
        },
        connect(dest: unknown) {
          if (dest === ctx.destination) masterGains.push(value);
        },
        disconnect() {},
      };
      return node;
    },
    createBufferSource(): WebAudioBufferSourceLike {
      let rateValue = 1;
      let connectedGain: WebAudioGainLike | null = null;
      const ramps: { target: number; endTime: number }[] = [];
      let record: ScheduledSource | null = null;
      const src: WebAudioBufferSourceLike = {
        buffer: null,
        playbackRate: {
          get value() { return rateValue; },
          set value(v: number) { rateValue = v; },
          setValueAtTime(v: number) { rateValue = v; },
          exponentialRampToValueAtTime(target: number, endTime: number) {
            ramps.push({ target, endTime });
            rateValue = target;
          },
        },
        connect(dest: unknown) {
          connectedGain = dest as WebAudioGainLike;
        },
        disconnect() {},
        start(when = 0) {
          record = {
            buffer: src.buffer as { midi: number },
            startTime: when,
            gainValue: connectedGain?.gain.value ?? 1,
            rateValue,
            ramps,
            stopped: false,
          };
          scheduled.push(record);
        },
        stop() {
          if (record) record.stopped = true;
        },
      };
      return src;
    },
    decodeAudioData(data: ArrayBuffer) {
      const midi = new Uint8Array(data)[0];
      return Promise.resolve({ midi });
    },
  };

  const host: MusicHost = {
    createWebAudioContext: () => ctx,
    createInnerAudioContext() { throw new Error("should not use InnerAudioContext in WebAudio mode"); },
    readSampleBinary(path: string) {
      const m = /n(\d+)\.mp3$/.exec(path);
      if (!m) return null;
      return new Uint8Array([Number(m[1])]).buffer;
    },
  };

  return {
    host,
    scheduled,
    masterGains,
    setTime(t: number) { now = t; },
    get resumeCalls() { return resumeCalls; },
    get closed() { return closed; },
    setState(state: string) { (ctx as { state?: string }).state = state; },
  };
}

function createFakeFallbackHost() {
  const created: {
    src: string;
    volume: number;
    plays: { src: string; volume: number }[];
    stops: number;
    destroyed: boolean;
    end(): void;
  }[] = [];

  const host: MusicHost = {
    createWebAudioContext: () => null,
    createInnerAudioContext(): InnerAudioLike {
      let onEndedCb: (() => void) | null = null;
      const entry = {
        src: "",
        volume: 1,
        plays: [] as { src: string; volume: number }[],
        stops: 0,
        destroyed: false,
        end() { onEndedCb?.(); },
      };
      created.push(entry);
      return {
        get src() { return entry.src; },
        set src(v: string) { entry.src = v; },
        get volume() { return entry.volume; },
        set volume(v: number) { entry.volume = v; },
        play() { entry.plays.push({ src: entry.src, volume: entry.volume }); },
        stop() { entry.stops++; },
        destroy() { entry.destroyed = true; },
        onEnded(cb) { onEndedCb = cb; },
        onError() {},
      };
    },
    readSampleBinary: () => null,
  };
  return { host, created };
}

test("generated music-box samples cover C4-C6 (25 semitones), each <= 6 KB and total <= 200 KB", () => {
  let total = 0;
  for (let midi = SAMPLE_MIN_MIDI; midi <= SAMPLE_MAX_MIDI; midi++) {
    const file = new URL(`n${midi}.mp3`, samplesRoot);
    const size = statSync(file).size;
    assert.ok(size > 500 && size <= 6 * 1024, `n${midi}.mp3 size ${size} B out of bounds`);
    const bytes = readFileSync(file);
    // MPEG audio frame sync (0xFF 0xE0..0xFF)
    assert.equal(bytes[0], 0xff, `n${midi}.mp3 missing MP3 frame sync`);
    assert.equal(bytes[1] & 0xe0, 0xe0, `n${midi}.mp3 invalid MP3 frame header`);
    total += size;
  }
  assert.ok(total <= 200 * 1024, `total sample size ${total} B exceeds 200 KB`);
});

test("dB-to-gain conversion, pitch naming, sample resolution, and landing jump replacement", () => {
  assert.equal(dbToGain(0), 1);
  assert.ok(Math.abs(dbToGain(ACCOMP_DB) - 10 ** (-9 / 20)) < 1e-12);
  assert.ok(Math.abs(dbToGain(-12) - 10 ** (-12 / 20)) < 1e-12);
  assert.ok(Math.abs(dbToGain(3) - 10 ** (3 / 20)) < 1e-12);

  assert.equal(midiToName(60), "C4");
  assert.equal(midiToName(65), "F4");
  assert.equal(midiToName(84), "C6");
  assert.equal(nameToMidi("C4"), 60);
  assert.equal(nameToMidi("Bb4"), 70);
  assert.equal(nameToMidi("F#5"), 78);

  const inRange = resolveSample("subpkg_side4/samples", 69);
  assert.deepEqual(inRange, { path: "subpkg_side4/samples/n69.mp3", sampleMidi: 69, rate: 1 });
  const lowBass = resolveSample("subpkg_side4/samples", 48);
  assert.equal(lowBass.sampleMidi, 60);
  assert.ok(Math.abs(lowBass.rate - 0.5) < 1e-12);

  const offSounds: WorldSound[] = ["jump", "medal"];
  assert.equal(replaceLandingJump(offSounds, false), false);
  assert.deepEqual(offSounds, ["jump", "medal"]);

  const onSounds: WorldSound[] = ["jump", "spring", "double_jump", "medal"];
  assert.equal(replaceLandingJump(onSounds, true), true);
  assert.deepEqual(onSounds, ["spring", "double_jump", "medal"]);
});

test("WebAudio player schedules exact times, dB gains, glissando, reverb, accompaniment, and honors music switch", async () => {
  const fake = createFakeWebAudioHost();
  let musicEnabled = true;
  const player = new CloudMusicPlayer(fake.host, {
    sampleDir: "subpkg_side4/samples",
    isMusicEnabled: () => musicEnabled,
  });
  assert.equal(player.mode, "webaudio");
  assert.equal(await player.preload(), 25);

  fake.setTime(2.0);
  assert.equal(player.playNote({ midi: 64, db: 0 }), true);
  assert.equal(fake.scheduled.length, 1);
  assert.equal(fake.scheduled[0].buffer.midi, 64);
  assert.equal(fake.scheduled[0].startTime, 2.0);
  assert.equal(fake.scheduled[0].gainValue, 1);
  assert.equal(fake.scheduled[0].rateValue, 1);

  // Accompaniment at -9 dB with delay
  const count = player.playChord([48, 60, 64], ACCOMP_DB, 0.05);
  assert.equal(count, 3);
  assert.equal(fake.scheduled.length, 4);
  assert.equal(fake.scheduled[1].buffer.midi, 60); // C3 pitch-shifted from C4
  assert.ok(Math.abs(fake.scheduled[1].rateValue - 0.5) < 1e-9);
  assert.ok(Math.abs(fake.scheduled[1].startTime - 2.05) < 1e-9);
  assert.ok(Math.abs(fake.scheduled[1].gainValue - dbToGain(-9)) < 1e-9);

  // Spring glissando + short reverb taps
  fake.scheduled.length = 0;
  player.playNote({ midi: 76, db: 3, glissandoSemitones: -5, glissandoSec: 0.09, reverb: true });
  assert.equal(fake.scheduled.length, 4); // dry + 3 reverb taps
  assert.equal(fake.scheduled[0].ramps.length, 1);
  assert.ok(Math.abs(fake.scheduled[0].gainValue - dbToGain(3)) < 1e-9);
  assert.ok(fake.scheduled[1].startTime > fake.scheduled[0].startTime);
  assert.ok(fake.scheduled[1].gainValue < fake.scheduled[0].gainValue);

  // Music switch OFF produces zero sound
  fake.scheduled.length = 0;
  musicEnabled = false;
  assert.equal(player.playNote({ midi: 60 }), false);
  assert.equal(player.playChord([60, 64, 67]), 0);
  assert.equal(fake.scheduled.length, 0);

  // Stop & dispose
  musicEnabled = true;
  player.playNote({ midi: 60 });
  player.stopAll();
  assert.equal(fake.scheduled[0].stopped, true);
  player.dispose();
  assert.equal(fake.closed, true);
});

test("InnerAudioContext fallback uses a <= 6 voice pool, skips accompaniment, and respects music switch", () => {
  const fake = createFakeFallbackHost();
  let musicEnabled = true;
  const player = new CloudMusicPlayer(fake.host, {
    sampleDir: "subpkg_side4/samples",
    isMusicEnabled: () => musicEnabled,
  });
  assert.equal(player.mode, "fallback");
  assert.equal(fake.created.length, FALLBACK_POOL_SIZE);
  assert.ok(fake.created.length <= 6);

  // Accompaniment is disabled in fallback mode
  assert.equal(player.playChord([60, 64, 67]), 0);
  assert.equal(player.playNote({ midi: 60, accompaniment: true }), false);
  assert.equal(fake.created.reduce((n, v) => n + v.plays.length, 0), 0);

  // Play 8 rapid notes -> reuses pool without creating more than 6 contexts, stealing oldest
  for (let i = 0; i < 8; i++) {
    assert.equal(player.playNote({ midi: 60 + i, db: i === 0 ? 0 : -6 }), true);
  }
  assert.equal(fake.created.length, 6);
  assert.equal(fake.created[0].plays.length, 2);
  assert.equal(fake.created[0].stops, 1);
  assert.equal(fake.created[0].plays[0].src, "subpkg_side4/samples/n60.mp3");
  assert.equal(fake.created[0].plays[0].volume, 1);
  assert.ok(Math.abs(fake.created[1].plays[0].volume - dbToGain(-6)) < 1e-9);

  // Music switch OFF silences fallback too
  musicEnabled = false;
  const before = fake.created.reduce((n, v) => n + v.plays.length, 0);
  assert.equal(player.playNote({ midi: 72 }), false);
  assert.equal(fake.created.reduce((n, v) => n + v.plays.length, 0), before);

  player.dispose();
  assert.ok(fake.created.every(v => v.destroyed));
});

test("ReplayScheduler schedules notes with lookahead, fade-in, skip, and restart", async () => {
  const fake = createFakeWebAudioHost();
  const player = new CloudMusicPlayer(fake.host, {
    sampleDir: "subpkg_side4/samples",
    isMusicEnabled: () => true,
  });
  await player.preload();
  const scheduler = new ReplayScheduler(player);
  fake.setTime(10.0);
  scheduler.start([
    { timeSec: 0, durationSec: 0.3, midi: 60, db: 0 },
    { timeSec: 0.3, durationSec: 0.3, midi: 64, db: -12 },
    { timeSec: 0.6, durationSec: 0.3, midi: 67, db: 0, chord: [48, 60] },
  ], 1.0, { fadeInSec: 0.3 });

  // Only note 0 is within 0.15s lookahead at t = 0
  assert.equal(fake.scheduled.length, 1);
  assert.equal(fake.scheduled[0].buffer.midi, 60);
  assert.ok(fake.scheduled[0].gainValue < 1); // faded in at t=0

  fake.setTime(10.2);
  scheduler.step(200);
  // Note 1 at 0.3s is now within [0.2, 0.35]
  assert.equal(fake.scheduled.length, 2);
  assert.ok(Math.abs(fake.scheduled[1].startTime - 10.3) < 1e-9);
  assert.ok(Math.abs(fake.scheduled[1].gainValue - dbToGain(-12)) < 1e-9);

  scheduler.skip();
  assert.equal(scheduler.playing, false);
  assert.equal(scheduler.finished, true);

  fake.scheduled.length = 0;
  fake.setTime(20.0);
  scheduler.restart();
  assert.equal(scheduler.playing, true);
  assert.equal(fake.scheduled.length, 1);
  player.dispose();
});

test("side4 onLand replaces jump when music is ON, keeps jump when music is OFF, and preserves spring/other cues", async () => {
  const fake = createFakeWebAudioHost();
  let musicEnabled = true;
  let sfxEnabled = false; // SFX off must NOT stop musical notes
  side4.dispose();

  const rows = [
    [52, 240, OBJECT.platform, -1],
    [52, 200, OBJECT.spring, 0],
    [52, 112, OBJECT.platform, -5],
  ];
  const world = createWorld(rows);
  side4.attach(world, {
    id: 401, stage: 1, kind: "climb", rows,
    side4: {
      mode: "ladder",
      layerCount: 3,
      layerYs: [240, 200, 112],
      clouds: [{ row: 0, layer: 0 }, { row: 1, layer: 1 }, { row: 2, layer: 2 }],
    },
  }, {
    isMusicEnabled: () => musicEnabled,
    isSfxEnabled: () => sfxEnabled,
  }, fake.host);
  await new Promise(resolve => setImmediate(resolve));

  // Drop player onto the normal start platform at y=240 with music ON and sfx OFF
  world.player.x = 64;
  world.player.y = 241;
  world.player.py = 235;
  world.player.vy = 4;
  world.player.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.ok(!world.sounds.includes("jump"), "normal landing jump must be replaced when music is ON");
  assert.ok(fake.scheduled.length >= 1, "note must play even when sfxEnabled is false");

  // Drop onto spring cloud at y=200: spring SFX remains AND musical note plays
  fake.scheduled.length = 0;
  world.player.x = 64;
  world.player.y = 201;
  world.player.py = 195;
  world.player.vy = 4;
  world.player.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.ok(world.sounds.includes("spring"), "spring SFX must remain untouched");
  assert.ok(fake.scheduled.length >= 1);

  // Turn music OFF -> jump SFX stays in world.sounds, no musical note plays
  musicEnabled = false;
  sfxEnabled = true;
  fake.scheduled.length = 0;
  world.player.x = 64;
  world.player.y = 241;
  world.player.py = 235;
  world.player.vy = 4;
  world.player.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.ok(world.sounds.includes("jump"), "jump SFX must play normally when music is OFF");
  assert.equal(fake.scheduled.length, 0);

  side4.dispose();
});
