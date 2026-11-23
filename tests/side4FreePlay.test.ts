import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import {
  ACCOMP_DB, ACCENT_DB, arpeggioFromPitch, buildFreeReplay, chordBandColor, chordForBand,
  CloudMusicPlayer, dbToGain, drawReplayOverlay, FREE_BAND_HEIGHT, FREE_CHORD_COLORS,
  isThickenedBand, MAX_RECORDED_NOTES, MAX_REPLAY_SEC, MAX_SAME_BAND_SEMITONES, mulberry32,
  RelativeFreePitcher, REPLAY_BEAT_SEC, REPLAY_UI, replayActionAt, replayButtonRect, SECTION_RANGES,
} from "../minigame/src/music/index.ts";
import type {
  MusicHost, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike,
} from "../minigame/src/music/index.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import { createFreePlayMod } from "../minigame/src/side4/freePlay.ts";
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

test("M3.4b-8: 1,000 random landing sequences satisfy register, >= 70% chord tones, <= 7 semitone same-band steps, neighbor resolution, fa/si, and determinism", () => {
  const startY = 2288;
  const goalY = 92;
  const rng = mulberry32(20261123);
  let totalLandings = 0;
  let chordHits = 0;
  let neighborCount = 0;

  for (let trial = 0; trial < 1000; trial++) {
    const seq: { cloudKey: number; x: number; y: number; isGoal?: boolean }[] = [];
    let y = startY;
    let x = 52;
    const len = 28 + Math.floor(rng() * 18);
    for (let step = 0; step < len; step++) {
      seq.push({ cloudKey: step + 1, x, y });
      // Mix of small horizontal steps (<12), ordinary steps (12..49), medium (50..99), large (>=100), and occasional drops
      const r = rng();
      const dy = r < 0.15 ? Math.floor((rng() - 0.5) * 20)
        : r < 0.72 ? 18 + Math.floor(rng() * 30)
        : r < 0.90 ? 50 + Math.floor(rng() * 48)
        : r < 0.95 ? 100 + Math.floor(rng() * 35)
        : -(15 + Math.floor(rng() * 45));
      y = Math.max(goalY + 20, Math.min(startY, y - dy));
      x = Math.max(4, Math.min(100, x + Math.round((rng() - 0.5) * 50)));
    }
    seq.push({ cloudKey: 9999, x: 52, y: goalY, isGoal: true });

    const run = () => {
      const pitcher = new RelativeFreePitcher(startY, goalY);
      return seq.map(item => pitcher.land(item));
    };
    const out1 = run();
    const out2 = run();
    assert.deepEqual(out1.map(o => o.midi), out2.map(o => o.midi), "identical sequence must produce identical notes");

    for (let i = 0; i < out1.length; i++) {
      const cur = out1[i];
      const [lo, hi] = SECTION_RANGES[cur.section];
      assert.ok(cur.midi >= lo && cur.midi <= hi, `trial ${trial} step ${i}: midi ${cur.midi} outside [${lo}, ${hi}]`);
      const pc = cur.midi % 12;
      if (pc === 5) assert.equal(cur.chord.name, "F", "fa may only appear in F band");
      if (pc === 11) assert.equal(cur.chord.name, "G", "si may only appear in G band");

      if (!seq[i].isGoal) {
        totalLandings++;
        if (cur.isChordTone) chordHits++;
        else neighborCount++;

        if (i > 0) {
          const prev = out1[i - 1];
          if (!prev.isChordTone) {
            assert.equal(cur.isChordTone, true, `trial ${trial} step ${i}: note after neighbor must be a chord tone`);
          }
          if (cur.bandIndex === prev.bandIndex && cur.section === prev.section) {
            assert.ok(
              Math.abs(cur.midi - prev.midi) <= MAX_SAME_BAND_SEMITONES,
              `trial ${trial} step ${i}: same-band jump ${Math.abs(cur.midi - prev.midi)} > 7 semitones`,
            );
          }
        }
      } else {
        assert.equal(cur.midi % 12, 0, "goal must be tonic C");
        assert.ok(cur.midi >= 72, "goal must be >= C5");
      }
    }
  }

  const ratio = chordHits / totalLandings;
  assert.ok(ratio >= 0.70, `chord tone ratio ${(ratio * 100).toFixed(2)}% < 70%`);
  assert.ok(neighborCount > 0, "passing neighbors should still appear across 1,000 sequences");
});

test("M3.4b-8: relative pitch handles first note near E4, band change nearest chord tone (tie higher), boundary bounce, section octave lift, and goal C >= C5", () => {
  const startY = 2288;
  const goalY = 92;
  const p = new RelativeFreePitcher(startY, goalY);

  // First note: band 0 (C chord) closest to E4 (64) -> E4 (64)
  const first = p.land({ cloudKey: 1, x: 52, y: startY });
  assert.equal(first.midi, 64);
  assert.equal(first.chord.name, "C");

  // Band change to G (band 1, G/B/D = 59/62/67): from E4(64), D4(62) is dist 2, G4(67) is dist 3 -> D4 (62)
  const bandG = p.land({ cloudKey: 2, x: 52, y: startY - FREE_BAND_HEIGHT });
  assert.equal(bandG.bandChanged, true);
  assert.equal(bandG.chord.name, "G");
  assert.equal(bandG.midi, 62);

  // Tie-break higher on band change: from C5(72) entering G (B4=71 dist 1, D5=74 dist 2 -> 71);
  // from A4(69) entering G (G4=67 dist 2, B4=71 dist 2 -> tie prefers higher B4=71!)
  const pTie = new RelativeFreePitcher(startY, goalY);
  pTie.land({ cloudKey: 1, x: 52, y: startY }); // 64 (E4)
  // Step up in C band until G4(67) then A4(69) or C5(72); test explicit tie from E4(64) -> D4(62) -> F band (C4=60 dist 2, F4=65 dist 3)
  // Better: from E4(64) in C band -> band 3 (F: C=60, F=65, A=69 -> F4=65 dist 1).
  // From D4(62) in G band -> band 2 (Am: C4=60 dist 2, E4=64 dist 2 -> tie MUST pick higher E4=64!)
  const pTie2 = new RelativeFreePitcher(startY, goalY);
  pTie2.land({ cloudKey: 1, x: 52, y: startY }); // E4=64 in C
  const gNote = pTie2.land({ cloudKey: 2, x: 52, y: startY - FREE_BAND_HEIGHT }); // D4=62 in G
  assert.equal(gNote.midi, 62);
  const amTie = pTie2.land({ cloudKey: 3, x: 52, y: startY - FREE_BAND_HEIGHT * 2 }); // Am chord tones around 62: C4(60) and E4(64) -> tie picks higher 64!
  assert.equal(amTie.chord.name, "Am");
  assert.equal(amTie.midi, 64);

  // Section change lifts note below new lower bound by +12 semitones:
  // Section 0 ends at startY - span/3 (~1556). If currently at C4(60) in band 0 and move into Section 1 (lo = E4=64), 60 + 12 = 72 (C5)
  const pSec = new RelativeFreePitcher(startY, goalY);
  pSec.land({ cloudKey: 1, x: 52, y: startY }); // E4=64
  const down = pSec.land({ cloudKey: 2, x: 52, y: startY + 20 }); // step down in C -> C4=60
  assert.equal(down.midi, 60);
  const sec1 = pSec.land({ cloudKey: 3, x: 52, y: 1500 }); // section 1 (lo=64), band 2 (Am: 64, 69, 72, 76, 81) -> ref 60 lifts to 72 -> nearest Am chord tone = 72!
  assert.equal(sec1.section, 1);
  assert.equal(sec1.midi, 72);

  // Boundary bounce: climb in section 0 up to G5 (79), next upward step bounces down instead of exceeding 79
  const pBounce = new RelativeFreePitcher(startY, goalY);
  let y = startY;
  let last = pBounce.land({ cloudKey: 1, x: 52, y });
  let bounced = false;
  for (let i = 2; i < 40; i++) {
    y -= 20;
    if (y < startY - 300) y = startY - 10; // stay inside band 0
    const next = pBounce.land({ cloudKey: i, x: 52, y: startY - 10 - (i % 6) * 20 });
    assert.ok(next.midi >= 60 && next.midi <= 79);
    if (last.midi >= 76 && next.midi < last.midi) bounced = true;
    last = next;
  }
  assert.ok(bounced, "expected boundary bounce near section 0 ceiling");

  // Goal: nearest C >= C5 (72 or 84)
  const g1 = pBounce.land({ cloudKey: 99, x: 52, y: goalY, isGoal: true });
  assert.equal(g1.midi % 12, 0);
  assert.ok(g1.midi === 72 || g1.midi === 84);
});

test("M3.4b-8: 401 colors ordinary clouds by chord band (thickened ~10% brighter), leaves functional clouds untinted, pops solfege, arpeggiates repeat landings, and adds spring/double-jump", async () => {
  const fake = fakeMusicHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  // Verify band colors & ~10% brightness boost on thickened bands
  for (const name of ["C", "G", "Am", "F"] as const) {
    const normal = chordBandColor(name, false);
    const thick = chordBandColor(name, true);
    const boost = (thick.luminance - normal.luminance) / normal.luminance;
    assert.ok(boost >= 0.08 && boost <= 0.14, `${name} thickened luminance boost ${(boost * 100).toFixed(1)}% out of ~10% range`);
  }

  const rows = [
    [52, 1200, OBJECT.platform, MARKER.start],             // band 0 (C)
    [52, 1200 - FREE_BAND_HEIGHT, OBJECT.platform, 0],     // band 1 (G)
    [52, 1200 - FREE_BAND_HEIGHT * 2, OBJECT.spring, 0],   // band 2 (Am, spring - functional!)
    [52, 1200 - FREE_BAND_HEIGHT * 2, OBJECT.spike, 0],    // spike - functional!
    [52, 1200 - FREE_BAND_HEIGHT * 2, OBJECT.vanish, 0],   // vanish - functional!
    [52, 1200 - FREE_BAND_HEIGHT * 3, OBJECT.platform, 0], // band 3 (F, thickened!)
    [52, 100, OBJECT.platform, MARKER.goal],
  ];
  const world = createWorld(rows);
  const mod = createFreePlayMod(world, { id: 401, stage: 1, kind: "climb", rows }, player, () => true);
  world.sideMod = mod;

  // Cloud tinting: ordinary clouds get band color; functional clouds (spring, spike, vanish, goal) return false (untinted)
  const tints: unknown[] = [];
  const stubArt = { sprite: (_c: unknown, _k: string, _x: number, _y: number, _w: unknown, _h: unknown, eff: unknown) => tints.push(eff) };
  const ctx = canvasMock();
  assert.equal(mod.drawCloud?.(ctx, stubArt, world.objects[0], 0, 0), true);
  assert.deepEqual(tints.at(-1), FREE_CHORD_COLORS.C.normal.rgb);
  assert.equal(mod.drawCloud?.(ctx, stubArt, world.objects[1], 0, 0), true);
  assert.deepEqual(tints.at(-1), FREE_CHORD_COLORS.G.normal.rgb);
  assert.equal(mod.drawCloud?.(ctx, stubArt, world.objects[5], 0, 0), true);
  assert.deepEqual(tints.at(-1), FREE_CHORD_COLORS.F.thickened.rgb);
  assert.equal(mod.drawCloud?.(ctx, stubArt, world.objects[2], 0, 0), false, "spring must not be tinted");
  assert.equal(mod.drawCloud?.(ctx, stubArt, world.objects[3], 0, 0), false, "spike must not be tinted");
  assert.equal(mod.drawCloud?.(ctx, stubArt, world.objects[4], 0, 0), false, "vanish must not be tinted");
  assert.equal(mod.drawCloud?.(ctx, stubArt, world.objects[6], 0, 0), false, "goal must not be tinted");

  const landOn = (objIndex: number) => {
    const obj = world.objects[objIndex];
    world.player.x = obj.x + 8;
    world.player.y = obj.y + 1;
    world.player.py = obj.y - 5;
    world.player.vy = 4;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
  };

  // Repeated landings on cloud 0 walk up C chord arpeggio from E4 (64) and pop solfege
  const expectedArp = arpeggioFromPitch(chordForBand(0), 64, 0).filter(m => m <= SECTION_RANGES[0][1]);
  const playedSeq: number[] = [];
  for (let step = 0; step <= expectedArp.length; step++) {
    fake.voices.length = 0;
    landOn(0);
    const melody = fake.voices.find(v => Math.abs(v.gain - 1) < 1e-6)!;
    playedSeq.push(melody.midi);
    if (step === 0) {
      assert.ok(mod.popups.some(p => p.text === "mi"), "E4 landing must pop solfege 'mi'");
      const accomp = fake.voices.filter(v => Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-6);
      assert.equal(accomp.length, 4);
      assert.equal(Math.min(...accomp.map(v => v.midi)) % 12, 0);
    }
  }
  assert.deepEqual(playedSeq, [...expectedArp, expectedArp[0]]);

  // Band 1 (G) accompaniment bass on root G (PC 7)
  fake.voices.length = 0;
  landOn(1);
  const gAccomp = fake.voices.filter(v => Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-6);
  assert.equal(Math.min(...gAccomp.map(v => v.midi)) % 12, 7);

  // Band 2 spring cloud plays high octave with glissando while keeping "spring" in world.sounds
  fake.voices.length = 0;
  landOn(2);
  assert.ok(world.sounds.includes("spring"));
  assert.ok(fake.voices.some(v => v.hasRamp), "spring cloud must play glissando");

  // Band 3 (F, thickened): +3 dB melody + weak high octave
  assert.equal(isThickenedBand(3), true);
  fake.voices.length = 0;
  landOn(5);
  const accented = fake.voices.find(v => Math.abs(v.gain - dbToGain(ACCENT_DB)) < 1e-6);
  assert.ok(accented, "thickened band must play +3 dB");
  assert.ok(fake.voices.some(v => v.midi === accented.midi + 12));

  // Double jump plays ornament note
  fake.voices.length = 0;
  world.player.state = "rise";
  world.player.vy = -3;
  world.player.extraJumps = 0;
  world.player.heldGravity = 0;
  stepWorld(world, { ...NO_INPUT, pressJump: "M" });
  assert.ok(world.sounds.includes("double_jump"));
  assert.equal(fake.voices.length, 1);

  player.dispose();
});

test("401 replay caps at 256, maps intervals at BPM 100, clamps pauses to 2 beats, truncates to last 30 s with fade-in, ends on tonic C, and supports skip/replay UI", async () => {
  const shortReplay = buildFreeReplay([
    { tick: 10, midi: 60, db: 0 },
    { tick: 16, midi: 64, db: 0 },
    { tick: 32, midi: 67, db: 0 },
    { tick: 120, midi: 69, db: 0 },
  ]);
  assert.equal(shortReplay.title, "你的演奏");
  assert.equal(shortReplay.fadeInSec, 0);
  assert.ok(Math.abs(shortReplay.notes[1].timeSec - 0.3) < 1e-9);
  assert.ok(Math.abs(shortReplay.notes[2].timeSec - 0.9) < 1e-9);
  assert.ok(Math.abs(shortReplay.notes[3].timeSec - 2.1) < 1e-9);
  assert.equal(shortReplay.notes.at(-1)!.midi % 12, 0);

  const longLandings = Array.from({ length: 300 }, (_, i) => ({
    tick: i * 15,
    midi: 60 + (i % 12),
    db: 0,
  }));
  const longReplay = buildFreeReplay(longLandings);
  assert.ok(longReplay.notes.length <= MAX_RECORDED_NOTES);
  assert.equal(longReplay.totalSec, MAX_REPLAY_SEC);
  assert.ok(longReplay.fadeInSec > 0);
  assert.equal(longReplay.notes.at(-1)!.midi % 12, 0);
  assert.ok(longReplay.notes[0].timeSec < REPLAY_BEAT_SEC * 2);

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

  // After skip, replay finishes -> 「重听」 centers horizontally at replayButtonRect(false)
  const centeredReplay = replayButtonRect(false);
  assert.equal(mod.touchClear?.(centeredReplay.x + 10, centeredReplay.y + 10), true);
  assert.equal(mod.scheduler.playing, true);

  player.dispose();
});
