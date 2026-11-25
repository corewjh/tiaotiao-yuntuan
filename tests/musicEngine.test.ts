import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { OBJECT } from "../minigame/src/core/constants.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { WorldSound } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import {
  ACCOMP_DB, BEAT_BPM, BEAT_LOOKAHEAD_SEC, BEAT_SEC, BeatGridClock, buildRecordedReplay,
  CLICK_DB, CLICK_DURATION_SEC, CLICK_HIGHPASS_HZ, CloudMusicPlayer, dbToGain, FALLBACK_POOL_SIZE,
  GRID_SNAP_TOLERANCE_SEC, HALF_BEAT_SEC, handleAudioResume, MAX_DEFER_SLOTS, MAX_REPLAY_SEC,
  midiToName, nameToMidi, replaceLandingJump, ReplayScheduler, resolveSample, SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI, TRUNCATED_FADE_IN_SEC,
} from "../minigame/src/music/index.ts";
import type {
  InnerAudioLike, MusicHost, ScheduledNoteRecord, WebAudioBiquadFilterLike, WebAudioBufferLike,
  WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike,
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

test("M3.5b Chunk 46: side4 onLand always replaces jump and plays notes regardless of music/sfx switches", async () => {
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
  assert.ok(!world.sounds.includes("jump"), "normal landing jump must be replaced in Cloud Song");
  assert.ok(fake.scheduled.length >= 1, "note must play even when sfxEnabled is false");

  // Drop onto spring cloud at y=200: musical arpeggio plays
  fake.scheduled.length = 0;
  world.player.x = 64;
  world.player.y = 201;
  world.player.py = 195;
  world.player.vy = 4;
  world.player.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.ok(fake.scheduled.length >= 1);

  // Even when musicEnabled=false (legacy cloudSongEnabled=false), Cloud Song still replaces jump and plays notes
  musicEnabled = false;
  sfxEnabled = true;
  fake.scheduled.length = 0;
  world.player.x = 64;
  world.player.y = 241;
  world.player.py = 235;
  world.player.vy = 4;
  world.player.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.ok(!world.sounds.includes("jump"), "Cloud Song always replaces jump regardless of music switch");
  assert.ok(fake.scheduled.length >= 1, "Cloud Song notes are gameplay and always play when music switch is OFF");

  side4.dispose();
});

test("M3.4e Chunk 21: BeatGridClock quantizes landings (<=60ms immediate, else next half-beat; max 1/slot, defer <=2, drop excess)", () => {
  assert.equal(BEAT_BPM, 100);
  assert.equal(BEAT_SEC, 0.6);
  assert.equal(HALF_BEAT_SEC, 0.3);
  assert.equal(GRID_SNAP_TOLERANCE_SEC, 0.06);
  assert.equal(MAX_DEFER_SLOTS, 2);
  assert.ok(BEAT_LOOKAHEAD_SEC >= 0.1 && BEAT_LOOKAHEAD_SEC <= 0.2);

  const clock = new BeatGridClock();
  assert.equal(clock.anchored, false);

  // First landing anchors beat 0 / slot 0 at t = 1.00 and sounds immediately
  const first = clock.quantizeLanding(1.0);
  assert.equal(first.dropped, false);
  assert.equal(first.anchoredNow, true);
  assert.equal(first.immediate, true);
  assert.equal(first.slot, 0);
  assert.equal(first.whenSec, 1.0);
  assert.equal(clock.originSec, 1.0);

  // Landing at +0.34 s (40 ms after slot 1 at 1.30) -> <= 60 ms -> immediate at 1.34
  const snap1 = clock.quantizeLanding(1.34);
  assert.equal(snap1.dropped, false);
  assert.equal(snap1.immediate, true);
  assert.equal(snap1.slot, 1);
  assert.ok(Math.abs(snap1.whenSec - 1.34) < 1e-9);

  // Exact 60 ms boundary after slot 2 (1.60 + 0.06 = 1.66) -> <= 60 ms -> immediate at 1.66
  const snapEdge = clock.quantizeLanding(1.66);
  assert.equal(snapEdge.dropped, false);
  assert.equal(snapEdge.immediate, true);
  assert.equal(snapEdge.slot, 2);
  assert.ok(Math.abs(snapEdge.whenSec - 1.66) < 1e-9);

  // 61 ms after slot 3 (1.90 + 0.061 = 1.961) -> > 60 ms -> waits for next half-beat slot 4 (2.20)
  const nextGrid = clock.quantizeLanding(1.961);
  assert.equal(nextGrid.dropped, false);
  assert.equal(nextGrid.immediate, false);
  assert.equal(nextGrid.slot, 4);
  assert.equal(nextGrid.deferredSlots, 0);
  assert.ok(Math.abs(nextGrid.whenSec - 2.2) < 1e-9);

  // Three more rapid landings targeting slot 4 -> defer +1 (slot 5 = 2.5), +2 (slot 6 = 2.8), 4th dropped
  const d1 = clock.quantizeLanding(1.98);
  assert.equal(d1.dropped, false);
  assert.equal(d1.slot, 5);
  assert.equal(d1.deferredSlots, 1);
  assert.ok(Math.abs(d1.whenSec - 2.5) < 1e-9);

  const d2 = clock.quantizeLanding(2.0);
  assert.equal(d2.dropped, false);
  assert.equal(d2.slot, 6);
  assert.equal(d2.deferredSlots, 2);
  assert.ok(Math.abs(d2.whenSec - 2.8) < 1e-9);

  const d3 = clock.quantizeLanding(2.02);
  assert.equal(d3.dropped, true);

  // Spring flyover alignment is exempt from the 1-note-per-slot cap
  const springStart = clock.quantizeSpringStart(2.05);
  assert.equal(springStart.slot, 4);
  assert.ok(Math.abs(springStart.whenSec - 2.2) < 1e-9);
});

test("M3.4e Chunk 21: synthesized '嗒' click (10ms white noise, 3kHz HPF, -24dB), graceful skip, and resume recovery", async () => {
  let now = 5.0;
  let resumeCalls = 0;
  const createdBuffers: { channels: number; length: number; sampleRate: number; data: Float32Array }[] = [];
  const createdFilters: { type: string; frequency: number }[] = [];
  const scheduled: { isClick: boolean; startTime: number; gainValue: number; stopped: boolean }[] = [];

  const ctx: WebAudioContextLike = {
    get currentTime() { return now; },
    state: "running",
    sampleRate: 44100,
    destination: { kind: "dest" },
    resume() { resumeCalls++; },
    createBuffer(channels: number, length: number, sampleRate: number): WebAudioBufferLike {
      const data = new Float32Array(length);
      createdBuffers.push({ channels, length, sampleRate, data });
      return { length, sampleRate, getChannelData: () => data };
    },
    createBiquadFilter(): WebAudioBiquadFilterLike {
      let freq = 0;
      const entry = { type: "lowpass", frequency: 0 };
      createdFilters.push(entry);
      const filter: WebAudioBiquadFilterLike = {
        get type() { return entry.type; },
        set type(v: string) { entry.type = v; },
        frequency: {
          get value() { return freq; },
          set value(v: number) { freq = v; entry.frequency = v; },
          setValueAtTime(v: number) { freq = v; entry.frequency = v; },
        },
        connect(dest: unknown) { (filter as { _next?: unknown })._next = dest; },
        disconnect() {},
      };
      return filter;
    },
    createGain(): WebAudioGainLike {
      let value = 1;
      return {
        gain: {
          get value() { return value; },
          set value(v: number) { value = v; },
          setValueAtTime(v: number) { value = v; },
        },
        connect() {},
        disconnect() {},
      };
    },
    createBufferSource(): WebAudioBufferSourceLike {
      let destNode: unknown = null;
      let record: { isClick: boolean; startTime: number; gainValue: number; stopped: boolean } | null = null;
      const src: WebAudioBufferSourceLike = {
        buffer: null,
        connect(dest: unknown) { destNode = dest; },
        disconnect() {},
        start(when = 0) {
          const isClick = Boolean((destNode as { _next?: unknown })?._next);
          const gainNode = (isClick ? (destNode as { _next?: WebAudioGainLike })._next : destNode) as WebAudioGainLike;
          record = { isClick, startTime: when, gainValue: gainNode?.gain.value ?? 1, stopped: false };
          scheduled.push(record);
        },
        stop() { if (record) record.stopped = true; },
      };
      return src;
    },
    decodeAudioData(data: ArrayBuffer) {
      return Promise.resolve({ midi: new Uint8Array(data)[0] });
    },
  };

  const host: MusicHost = {
    createWebAudioContext: () => ctx,
    createInnerAudioContext() { throw new Error("unused"); },
    readSampleBinary: (path: string) => {
      const m = /n(\d+)\.mp3$/.exec(path);
      return m ? new Uint8Array([Number(m[1])]).buffer : null;
    },
  };

  const player = new CloudMusicPlayer(host, {
    sampleDir: "subpkg_side4/samples",
    isMusicEnabled: () => true,
  });
  await player.preload();

  const recordedNotes: ScheduledNoteRecord[] = [];
  player.setRecorder(note => recordedNotes.push(note));

  assert.equal(player.supportsClick, true);
  assert.equal(player.playClick(), true);
  assert.equal(createdBuffers.length, 1);
  assert.equal(createdBuffers[0].length, Math.round(44100 * CLICK_DURATION_SEC));
  assert.ok(createdBuffers[0].data.some(v => Math.abs(v) > 0.1), "click buffer must contain non-zero noise");
  assert.equal(createdFilters.length, 1);
  assert.equal(createdFilters[0].type, "highpass");
  assert.equal(createdFilters[0].frequency, CLICK_HIGHPASS_HZ);
  assert.equal(scheduled.length, 1);
  assert.equal(scheduled[0].isClick, true);
  assert.equal(scheduled[0].startTime, 5.0);
  assert.ok(Math.abs(scheduled[0].gainValue - dbToGain(CLICK_DB)) < 1e-9);
  assert.equal(recordedNotes.length, 0, "'嗒' click must never be recorded into replay stream");

  // Schedule one already-started note at t=5.0 and two future notes at t=5.3 and t=5.6
  const clock = new BeatGridClock();
  clock.quantizeLanding(5.0);
  player.playNote({ midi: 60, whenSec: 5.0 });
  player.playNote({ midi: 64, whenSec: 5.3 });
  player.playNote({ midi: 67, whenSec: 5.6 });
  assert.equal(scheduled.length, 4);

  // Resume from background/lockscreen -> calls resume(), discards only future unplayed notes, suspends grid
  const discarded = handleAudioResume(player, clock);
  assert.equal(resumeCalls, 1);
  assert.equal(discarded, 2);
  assert.equal(scheduled[1].stopped, false, "already-started note at t=5.0 stays untouched");
  assert.equal(scheduled[2].stopped, true, "future note at t=5.3 must be discarded");
  assert.equal(scheduled[3].stopped, true, "future note at t=5.6 must be discarded");
  assert.equal(clock.anchored, false, "grid must be suspended until next landing");

  // Next landing at t=12.7 rebuilds grid from 12.7
  now = 12.7;
  const rebuilt = clock.quantizeLanding(now);
  assert.equal(rebuilt.dropped, false);
  assert.equal(rebuilt.anchoredNow, true);
  assert.equal(rebuilt.whenSec, 12.7);
  assert.equal(clock.originSec, 12.7);

  // Host lacking createBuffer / createBiquadFilter gracefully skips '嗒' click
  const bare = createFakeWebAudioHost();
  const barePlayer = new CloudMusicPlayer(bare.host, {
    sampleDir: "subpkg_side4/samples",
    isMusicEnabled: () => true,
  });
  assert.equal(barePlayer.supportsClick, false);
  assert.equal(barePlayer.playClick(), false);

  // Fallback host skips click & accompaniment and plays melody immediately
  const fb = createFakeFallbackHost();
  const fbPlayer = new CloudMusicPlayer(fb.host, {
    sampleDir: "subpkg_side4/samples",
    isMusicEnabled: () => true,
  });
  assert.equal(fbPlayer.mode, "fallback");
  assert.equal(fbPlayer.supportsClick, false);
  assert.equal(fbPlayer.playClick(), false);
  assert.equal(fbPlayer.playNote({ midi: 64, whenSec: 99.0 }), true);
  assert.equal(fb.created[0].plays.length, 1);

  player.dispose();
  barePlayer.dispose();
  fbPlayer.dispose();
});

test("M3.4e Chunk 21: music/ and side4/ never use setTimeout or setInterval for beat scheduling", () => {
  for (const dir of ["../minigame/src/music/", "../minigame/src/side4/"]) {
    const dirUrl = new URL(dir, import.meta.url);
    for (const file of readdirSync(dirUrl)) {
      if (!file.endsWith(".ts")) continue;
      const src = readFileSync(new URL(file, dirUrl), "utf8");
      assert.ok(!/\bsetTimeout\s*\(/.test(src), `${dir}${file} must not call setTimeout`);
      assert.ok(!/\bsetInterval\s*\(/.test(src), `${dir}${file} must not call setInterval`);
    }
  }
});

test("M3.4e Chunk 25: buildRecordedReplay replays exact scheduled melody & accompaniment timestamps/dB, truncates >30s with fade-in, and excludes clicks", () => {
  // Short run (<= 30 s): preserves exact relative timestamps & dB for both melody and accompaniment
  const shortRecords: ScheduledNoteRecord[] = [
    { timeSec: 10.0, midi: 48, db: -9, accompaniment: true, reverb: false },
    { timeSec: 10.0, midi: 60, db: 0, accompaniment: false, reverb: false, label: "do", color: "#b23442" },
    { timeSec: 10.6, midi: 64, db: -12, accompaniment: true, reverb: false },
    { timeSec: 10.9, midi: 67, db: 3, accompaniment: false, reverb: false, label: "sol", color: "#48c6d0" },
  ];
  const shortReplay = buildRecordedReplay(shortRecords);
  assert.equal(shortReplay.notes.length, 2);
  assert.equal(shortReplay.bassEvents?.length, 2);
  assert.ok(Math.abs(shortReplay.notes[0].timeSec - 0) < 1e-9);
  assert.ok(Math.abs(shortReplay.notes[1].timeSec - 0.9) < 1e-9);
  assert.equal(shortReplay.notes[1].db, 3);
  assert.ok(Math.abs(shortReplay.bassEvents![0].timeSec - 0) < 1e-9);
  assert.equal(shortReplay.bassEvents![0].db, -9);
  assert.ok(Math.abs(shortReplay.bassEvents![1].timeSec - 0.6) < 1e-9);
  assert.equal(shortReplay.bassEvents![1].db, -12);
  assert.ok(shortReplay.fadeInSec > 0);

  // Long run (45 s > 30 s): truncates strictly to last 30 s with 1.5 s fade-in
  const longRecords: ScheduledNoteRecord[] = [];
  for (let i = 0; i < 90; i++) {
    longRecords.push({
      timeSec: 5.0 + i * 0.5,
      midi: i % 2 === 0 ? 60 : 48,
      db: i % 2 === 0 ? 0 : -9,
      accompaniment: i % 2 === 1,
      reverb: false,
    });
  }
  const longReplay = buildRecordedReplay(longRecords);
  assert.equal(longReplay.totalSec, MAX_REPLAY_SEC);
  assert.equal(longReplay.fadeInSec, TRUNCATED_FADE_IN_SEC);
  assert.ok(longReplay.notes.every(n => n.timeSec >= 0 && n.timeSec <= MAX_REPLAY_SEC));
  assert.ok(longReplay.bassEvents!.every(b => b.timeSec >= 0 && b.timeSec <= MAX_REPLAY_SEC));
  assert.ok(longReplay.notes.length < 45, "earlier notes beyond last 30 s must be truncated");
});
