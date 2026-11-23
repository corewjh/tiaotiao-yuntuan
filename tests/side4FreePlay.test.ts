import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import {
  ACCOMP_DB, ACCENT_DB, assignFreeCloudPitches, buildFreeReplay, cloudArpeggio,
  CloudMusicPlayer, dbToGain, drawReplayOverlay, FREE_BAND_HEIGHT, isThickenedBand,
  MAX_RECORDED_NOTES, MAX_REPLAY_SEC, REPLAY_BEAT_SEC, REPLAY_UI, replayActionAt,
  SECTION_RANGES,
} from "../minigame/src/music/index.ts";
import type { MusicHost, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike } from "../minigame/src/music/index.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import { createFreePlayMod, extractCloudPoints } from "../minigame/src/side4/freePlay.ts";
import { canvasMock } from "./helpers/canvas.ts";

const levels24 = JSON.parse(readFileSync(new URL("../data/levels24.json", import.meta.url), "utf8")) as {
  levels: { id: number; rows: number[][] }[];
};
const side4Data = JSON.parse(readFileSync(new URL("../minigame/subpkg_side4/levels.json", import.meta.url), "utf8")) as {
  version: number;
  levels: SideLevel[];
};

interface VoiceRecord {
  midi: number;
  gain: number;
  startTime: number;
  hasRamp: boolean;
}

function fakeMusicHost() {
  const voices: VoiceRecord[] = [];
  let now = 0;
  const ctx: WebAudioContextLike = {
    get currentTime() { return now; },
    state: "running",
    destination: {},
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
      let gainNode: WebAudioGainLike | null = null;
      let rate = 1;
      let hasRamp = false;
      const src: WebAudioBufferSourceLike = {
        buffer: null,
        playbackRate: {
          get value() { return rate; },
          set value(v: number) { rate = v; },
          setValueAtTime(v: number) { rate = v; },
          exponentialRampToValueAtTime(v: number) { rate = v; hasRamp = true; },
        },
        connect(dest) { gainNode = dest as WebAudioGainLike; },
        disconnect() {},
        start(when = 0) {
          const baseMidi = (src.buffer as { midi: number }).midi;
          const midi = Math.round(baseMidi + 12 * Math.log2(rate));
          voices.push({ midi, gain: gainNode?.gain.value ?? 1, startTime: when, hasRamp });
        },
        stop() {},
      };
      return src;
    },
    decodeAudioData(data: ArrayBuffer) {
      return Promise.resolve({ midi: new Uint8Array(data)[0] });
    },
  };
  const host: MusicHost = {
    createWebAudioContext: () => ctx,
    createInnerAudioContext() { throw new Error("unexpected fallback"); },
    readSampleBinary(path: string) {
      const m = /n(\d+)\.mp3$/.exec(path);
      return m ? new Uint8Array([Number(m[1])]).buffer : null;
    },
  };
  return { host, voices, setTime(t: number) { now = t; } };
}

test("401 copies mainline 1-1 layout verbatim (clouds, enemies, stars unchanged)", () => {
  const level1 = levels24.levels.find(entry => entry.id === 1)!;
  const level401 = side4Data.levels.find(entry => entry.id === 401)!;
  assert.ok(level401);
  assert.equal(level401.stage, 1);
  assert.equal(level401.kind, "climb");
  assert.deepEqual(level401.rows, level1.rows);
});

test("401 pitch assignment is deterministic, >= 60% chord tones, enforces fa/si, shifts registers across 3 sections, and fixes goal to tonic C", () => {
  const level401 = side4Data.levels.find(entry => entry.id === 401)!;
  const { clouds, startY, goalY } = extractCloudPoints(level401.rows);
  const a = assignFreeCloudPitches(clouds, startY, goalY, 401);
  const b = assignFreeCloudPitches(clouds, startY, goalY, 401);
  assert.equal(a.size, clouds.length);
  for (const [idx, item] of a.entries()) {
    assert.deepEqual(item, b.get(idx), "same seed must produce identical pitch assignment");
  }

  const nonGoal = [...a.values()].filter(x => !x.isGoal);
  const chordToneRatio = nonGoal.filter(x => x.isChordTone).length / nonGoal.length;
  assert.ok(chordToneRatio >= 0.60, `chord tone ratio ${(chordToneRatio * 100).toFixed(1)}% < 60%`);

  // fa (PC 5) only in F bands; si (PC 11) only in G bands
  for (const item of nonGoal) {
    const pc = ((item.midi % 12) + 12) % 12;
    if (pc === 5) assert.equal(item.chord.name, "F", `fa appeared in ${item.chord.name} band`);
    if (pc === 11) assert.equal(item.chord.name, "G", `si appeared in ${item.chord.name} band`);
    const [lo, hi] = SECTION_RANGES[item.section];
    assert.ok(item.midi >= lo && item.midi <= hi, `section ${item.section} midi ${item.midi} outside [${lo}, ${hi}]`);
  }

  // Three-section register shift: mean pitch rises across sections 0 < 1 < 2
  const means = ([0, 1, 2] as const).map(sec => {
    const group = nonGoal.filter(x => x.section === sec);
    assert.ok(group.length > 0, `section ${sec} empty`);
    return group.reduce((s, x) => s + x.midi, 0) / group.length;
  });
  assert.ok(means[0] < means[1] && means[1] < means[2], `expected rising section means, got ${means.join(", ")}`);

  // Within the same (band, section), higher clouds (smaller y) have non-decreasing pitches
  const byBandSec = new Map<string, { y: number; midi: number }[]>();
  for (const cloud of clouds) {
    const item = a.get(cloud.index)!;
    if (item.isGoal) continue;
    const key = `${item.bandIndex}:${item.section}`;
    byBandSec.set(key, [...byBandSec.get(key) ?? [], { y: cloud.y, midi: item.midi }]);
  }
  for (const [key, list] of byBandSec.entries()) {
    const ordered = [...list].sort((p, q) => q.y - p.y);
    for (let i = 1; i < ordered.length; i++) {
      if (ordered[i].y < ordered[i - 1].y) {
        assert.ok(ordered[i].midi >= ordered[i - 1].midi, `non-monotonic pitch inside ${key}`);
      }
    }
  }

  // Every goal cloud is fixed to tonic C (PC 0)
  const goals = [...a.values()].filter(x => x.isGoal);
  assert.ok(goals.length > 0);
  for (const g of goals) assert.equal(g.midi % 12, 0, "goal clouds must play tonic C");
});

test("401 arpeggiates upward on repeated same-cloud landings, plays root-bass accompaniment on band change, thickens every 3 bands, and adds spring glissando + double-jump ornament", async () => {
  const fake = fakeMusicHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const rows = [
    [52, 1200, OBJECT.platform, MARKER.start],             // band 0 (C)
    [52, 1200 - FREE_BAND_HEIGHT, OBJECT.platform, 0],     // band 1 (G)
    [52, 1200 - FREE_BAND_HEIGHT * 3, OBJECT.platform, 0], // band 3 (F, thickened!)
    [52, 1200 - FREE_BAND_HEIGHT * 2, OBJECT.spring, 0],   // band 2 (Am, spring)
    [52, 100, OBJECT.platform, MARKER.goal],
  ];
  const world = createWorld(rows);
  const mod = createFreePlayMod(world, { id: 401, stage: 1, kind: "climb", rows }, player, () => true);
  world.sideMod = mod;

  const landOn = (objIndex: number) => {
    const obj = world.objects[objIndex];
    world.player.x = obj.x + 8;
    world.player.y = obj.y + 1;
    world.player.py = obj.y - 5;
    world.player.vy = 4;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
  };

  // Repeated landings on cloud 0 walk up the C-chord arpeggio and wrap back to base
  const info0 = mod.assignments.get(0)!;
  const expectedArp = cloudArpeggio(info0);
  assert.ok(expectedArp.length >= 2);
  const playedSeq: number[] = [];
  for (let step = 0; step <= expectedArp.length; step++) {
    fake.voices.length = 0;
    landOn(0);
    // First landing also plays band 0 chord accompaniment (4 voices at -9 dB); melody is the 0 dB voice
    const melody = fake.voices.find(v => Math.abs(v.gain - 1) < 1e-6)!;
    assert.ok(melody, `missing melody note on landing ${step}`);
    playedSeq.push(melody.midi);
    if (step === 0) {
      const accomp = fake.voices.filter(v => Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-6);
      assert.equal(accomp.length, 4);
      assert.equal(Math.min(...accomp.map(v => v.midi)) % 12, 0, "C band bass must be on root C");
    }
  }
  assert.deepEqual(playedSeq, [...expectedArp, expectedArp[0]]);

  // Crossing to band 1 (G) triggers G accompaniment with bass on root G (PC 7)
  fake.voices.length = 0;
  landOn(1);
  const gAccomp = fake.voices.filter(v => Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-6);
  assert.equal(gAccomp.length, 4);
  assert.equal(Math.min(...gAccomp.map(v => v.midi)) % 12, 7, "G band bass must be on root G");

  // Band 2 spring cloud (visited before climbing to band 3 so camera hasn't culled it)
  fake.voices.length = 0;
  const springBase = mod.assignments.get(3)!.midi;
  landOn(3);
  assert.ok(world.sounds.includes("spring"));
  const springVoice = fake.voices.find(v => v.midi === springBase + 12 && v.hasRamp);
  assert.ok(springVoice, "spring cloud must play high octave with glissando");

  // Band 3 (thickened): melody at +3 dB + weak high-octave doubling (+12 semitones)
  assert.equal(isThickenedBand(3), true);
  fake.voices.length = 0;
  landOn(2);
  const accented = fake.voices.find(v => Math.abs(v.gain - dbToGain(ACCENT_DB)) < 1e-6);
  assert.ok(accented, "thickened band must play melody at +3 dB");
  const octaveDouble = fake.voices.find(v => v.midi === accented.midi + 12);
  assert.ok(octaveDouble && octaveDouble.gain < accented.gain, "thickened band must layer weak high octave");

  // Double jump plays an ornament note while keeping "double_jump" in world.sounds
  fake.voices.length = 0;
  world.player.state = "rise";
  world.player.vy = -3;
  world.player.extraJumps = 0;
  world.player.heldGravity = 0;
  stepWorld(world, { ...NO_INPUT, pressJump: "M" });
  assert.ok(world.sounds.includes("double_jump"));
  assert.equal(fake.voices.length, 1, "double jump must add one ornament note");

  player.dispose();
});

test("401 replay caps at 256, maps intervals at BPM 100, clamps pauses to 2 beats, truncates to last 30 s with fade-in, ends on tonic C, and supports skip/replay UI", async () => {
  // Short sequence ending on non-tonic -> resolves to tonic C
  const shortReplay = buildFreeReplay([
    { tick: 10, midi: 60, db: 0 },
    { tick: 16, midi: 64, db: 0 },  // 6 ticks -> eighth note (0.3s)
    { tick: 32, midi: 67, db: 0 },  // 16 ticks -> quarter note (0.6s)
    { tick: 120, midi: 69, db: 0 }, // 88 ticks -> clamped to 2 beats (1.2s)
  ]);
  assert.equal(shortReplay.title, "你的演奏");
  assert.equal(shortReplay.fadeInSec, 0);
  assert.ok(Math.abs(shortReplay.notes[1].timeSec - 0.3) < 1e-9);
  assert.ok(Math.abs(shortReplay.notes[2].timeSec - 0.9) < 1e-9);
  assert.ok(Math.abs(shortReplay.notes[3].timeSec - 2.1) < 1e-9);
  assert.equal(shortReplay.notes.at(-1)!.midi % 12, 0, "replay must end on tonic C");

  // > 256 landings and > 30 seconds -> capped at 256, truncated to last 30s with fade-in
  const longLandings = Array.from({ length: 300 }, (_, i) => ({
    tick: i * 15,
    midi: 60 + (i % 12),
    db: 0,
  }));
  const longReplay = buildFreeReplay(longLandings);
  assert.ok(longReplay.notes.length <= MAX_RECORDED_NOTES);
  assert.equal(longReplay.totalSec, MAX_REPLAY_SEC);
  assert.ok(longReplay.fadeInSec > 0, "truncated >30s replay must fade in");
  assert.equal(longReplay.notes.at(-1)!.midi % 12, 0);
  assert.ok(longReplay.notes[0].timeSec < REPLAY_BEAT_SEC * 2);

  // Replay overlay buttons & draw
  const fake = fakeMusicHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  const rows = [
    [52, 240, OBJECT.platform, MARKER.start],
    [52, 112, OBJECT.platform, MARKER.goal],
  ];
  const world = createWorld(rows);
  const mod = createFreePlayMod(world, { id: 401, stage: 1, kind: "climb", rows }, player, () => true);
  mod.onClear?.(world);
  assert.equal(mod.scheduler.playing, true);
  const texts: string[] = [];
  drawReplayOverlay(canvasMock({ fillText: t => texts.push(t) }), mod.scheduler, mod.getBuiltReplay()!, true);
  assert.ok(texts.includes("你的演奏"));
  assert.ok(texts.includes("跳过") && texts.includes("重听"));

  assert.equal(replayActionAt(REPLAY_UI.skipBtn.x + 10, REPLAY_UI.skipBtn.y + 10, true), "skip");
  assert.equal(mod.touchClear?.(REPLAY_UI.skipBtn.x + 10, REPLAY_UI.skipBtn.y + 10), true);
  assert.equal(mod.scheduler.playing, false);

  assert.equal(mod.touchClear?.(REPLAY_UI.replayBtn.x + 10, REPLAY_UI.replayBtn.y + 10), true);
  assert.equal(mod.scheduler.playing, true);

  player.dispose();
});
