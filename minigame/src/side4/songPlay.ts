// M3.4 / M3.4e Chunk 22: Level 402 authored song controller ("伴奏等玩家", BPM 100 half-beat grid,
// live music-box accompaniment looping per bar until the next bar's first melody note sounds,
// spring flyover 150 ms legato, and tonic closing bar).
import { MARKER, OBJECT, VIEW } from "../core/constants.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, BeatGridClock, buildRecordedReplay, colorForSongNote, drawReplayOverlay,
  handleAudioResume, LiveAccompaniment, nameToMidi, NEUTRAL_CLOUD_COLOR, pickAvoidanceChordTone,
  pickRepeatChordTone, replaceLandingJump, replayActionAt, ReplayScheduler, songNoteGain,
} from "../music/index.ts";
import type {
  BuiltReplay, CloudMusicPlayer, MusicHost, ReplayPanelArt, ScheduledNoteRecord, SongNoteSpec,
  SongScoreData,
} from "../music/index.ts";
import { CloudBeatVisuals, onBeatOctaveDouble } from "./beatVisuals.ts";
import type { CloudSpriteArt } from "./beatVisuals.ts";

const SIDE4_ROOT = "subpkg_side4";
const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;
const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
const POPUP_LIFE_TICKS = 22;

/** Stagger interval for spring flyover legato notes (150 ms = sixteenth note at BPM 100). */
export const SPRING_FLYOVER_STAGGER_SEC = 0.15;

export function loadSongScore(songName: string, host?: MusicHost): SongScoreData {
  const path = `${SIDE4_ROOT}/${songName}.json`;
  const raw = host?.readTextFile?.(path);
  if (!raw) throw new Error(`无法加载曲谱 ${path}`);
  return JSON.parse(raw) as SongScoreData;
}

export interface SongLevelMeta {
  readonly song?: string;
  readonly mainPathRows?: readonly number[];
  readonly nonMainRows?: readonly number[];
}

interface SolfegePopup {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
  age: number;
}

interface SongCheckpointSnapshot {
  readonly progress: number;
  readonly hit: readonly number[];
  readonly flown: readonly number[];
  readonly skipped: readonly number[];
  readonly recordedLen: number;
}

export interface SongPlayController extends WorldMod {
  readonly score: SongScoreData;
  readonly clock: BeatGridClock;
  readonly accompaniment: LiveAccompaniment;
  readonly visuals: CloudBeatVisuals;
  readonly recorded: readonly ScheduledNoteRecord[];
  readonly scheduler: ReplayScheduler;
  readonly popups: readonly SolfegePopup[];
  getProgress(): number;
  getHitIndices(): ReadonlySet<number>;
  getFlownIndices(): ReadonlySet<number>;
  getPlayedIndices(): Set<number>;
  getSkippedIndices(): ReadonlySet<number>;
  isFlyoverActive(): boolean;
  getBuiltReplay(): BuiltReplay | null;
}

export function createSongPlayMod(
  world: World,
  level: SideLevel,
  player: CloudMusicPlayer,
  isMusicEnabled: () => boolean,
  score: SongScoreData,
): SongPlayController {
  const meta = (level.side4 ?? {}) as SongLevelMeta;
  const mainPathRows = meta.mainPathRows ?? [];
  const mainRowToNote = new Map<number, number>();
  const nonMainRows = new Set<number>(meta.nonMainRows ?? []);
  for (let i = 0; i < mainPathRows.length; i++) {
    mainRowToNote.set(mainPathRows[i], i);
  }

  const objectToRowIndex = new WeakMap<StageObject, number>();
  const syncObjectMap = (w: World) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);

  const clock = new BeatGridClock();
  const accompaniment = new LiveAccompaniment(player);
  const visuals = new CloudBeatVisuals();
  const recorded: ScheduledNoteRecord[] = [];
  const tonicChord = score.bars[score.bars.length - 1]?.chords[0] ?? score.key;
  let tonicMidi = 65;
  try {
    tonicMidi = nameToMidi(`${score.key}4`);
  } catch {
    tonicMidi = 65;
  }

  const barChordsFor = (barNum: number): readonly string[] =>
    score.bars[barNum - 1]?.chords ?? [tonicChord];

  const attachRecorder = () => {
    player.setRecorder(
      note => { recorded.push(note); },
      fromSec => {
        for (let i = recorded.length - 1; i >= 0; i--) {
          if (recorded[i].accompaniment && recorded[i].timeSec >= fromSec - 1e-9) {
            recorded.splice(i, 1);
          }
        }
      },
    );
  };
  attachRecorder();

  let progress = -1;
  let activeBar: number | null = null;
  let goalSounded = false;
  const hitIndices = new Set<number>();
  const flownIndices = new Set<number>();
  const skippedIndices = new Set<number>();
  const checkpointSnapshots = new Map<number, SongCheckpointSnapshot>();
  const popups: SolfegePopup[] = [];
  const scheduler = new ReplayScheduler(player);
  let builtReplay: BuiltReplay | null = null;
  let repeatStep = 0;
  let nonMainStep = 0;
  let flyoverActive = false;
  let flyoverBaseWhen: number | null = null;
  let flyoverCount = 0;
  let lastFlyoverNote: number | null = null;

  const currentNote = () => score.notes[Math.max(0, Math.min(score.notes.length - 1, progress >= 0 ? progress : 0))];
  const getPlayedIndices = () => new Set<number>([...hitIndices, ...flownIndices]);

  const scheduleMelodySpec = (spec: SongNoteSpec, whenSec?: number, onBeat = false) => {
    const visual = colorForSongNote(spec.solfege, spec.midi);
    const layer = songNoteGain(spec.thickened, spec.midi);
    player.playNote({
      midi: spec.midi,
      db: layer.melodyDb,
      whenSec,
      label: spec.solfege,
      color: visual.hex,
    });
    const doubleVoice = layer.octaveDouble ?? onBeatOctaveDouble(spec.midi, onBeat);
    if (doubleVoice) {
      player.playNote({
        midi: doubleVoice.midi,
        db: doubleVoice.db,
        whenSec,
      });
    }
  };

  const handleGoalLanding = (w: World) => {
    if (goalSounded) return;
    goalSounded = true;
    flyoverActive = false;
    flyoverBaseWhen = null;
    flyoverCount = 0;
    lastFlyoverNote = null;

    if (!isMusicEnabled()) return;
    replaceLandingJump(w.sounds, true);
    if (player.mode === "fallback") {
      player.playNote({ midi: tonicMidi, db: 0 });
      return;
    }
    const now = player.currentTime;
    player.playClick(now);
    const q = clock.quantizeLanding(now);
    const whenSec = q.dropped ? now : q.whenSec;
    player.playNote({ midi: tonicMidi, db: 0, whenSec });
    accompaniment.playClosingBar([tonicChord], whenSec);
    accompaniment.pump(now);
  };

  const snapshotCheckpoint = (obj: StageObject) => {
    if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
      if (!checkpointSnapshots.has(obj.param)) {
        checkpointSnapshots.set(obj.param, {
          progress,
          hit: [...hitIndices],
          flown: [...flownIndices],
          skipped: [...skippedIndices],
          recordedLen: recorded.length,
        });
      }
    }
  };

  const mod: SongPlayController = {
    score,
    clock,
    accompaniment,
    visuals,
    recorded,
    scheduler,
    popups,
    getProgress: () => progress,
    getHitIndices: () => hitIndices,
    getFlownIndices: () => flownIndices,
    getPlayedIndices,
    getSkippedIndices: () => skippedIndices,
    isFlyoverActive: () => flyoverActive,
    getBuiltReplay: () => builtReplay,

    onLand(w: World, obj: StageObject) {
      flyoverActive = false;
      flyoverBaseWhen = null;
      flyoverCount = 0;

      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === undefined) return;
      const enabled = isMusicEnabled();

      // Goal row
      if (obj.param === MARKER.goal) {
        handleGoalLanding(w);
        return;
      }

      // Main-path cloud j
      const noteIdx = mainRowToNote.get(rowIndex);
      if (noteIdx !== undefined) {
        const spec = score.notes[noteIdx];
        if (!spec) return;

        // Landing on the exact last cloud just played by spring flyover: do not re-sound melody.
        if (noteIdx === progress && lastFlyoverNote === noteIdx) {
          lastFlyoverNote = null;
          if (enabled) {
            replaceLandingJump(w.sounds, true);
            if (player.mode === "webaudio") player.playClick(player.currentTime);
          }
          snapshotCheckpoint(obj);
          return;
        }

        lastFlyoverNote = null;
        const visual = colorForSongNote(spec.solfege, spec.midi);
        popups.push({ text: spec.solfege, x: obj.x + 12, y: obj.y - 4, color: visual.hex, age: 0 });

        if (noteIdx > progress) {
          for (let k = progress + 1; k < noteIdx; k++) {
            if (!hitIndices.has(k) && !flownIndices.has(k)) skippedIndices.add(k);
          }
          hitIndices.add(noteIdx);
          skippedIndices.delete(noteIdx);
          progress = noteIdx;

          if (enabled) {
            replaceLandingJump(w.sounds, true);
            if (player.mode === "fallback") {
              scheduleMelodySpec(spec);
            } else {
              const now = player.currentTime;
              const wasAnchored = clock.anchored;
              const onBeat = wasAnchored && clock.isOnBeat(now);
              player.playClick(now);
              const q = clock.quantizeLanding(now);
              if (!q.dropped) {
                if (onBeat) visuals.triggerFlash(obj, now);
                scheduleMelodySpec(spec, q.whenSec, onBeat);
                if (activeBar !== spec.bar || !accompaniment.isActive) {
                  activeBar = spec.bar;
                  accompaniment.scheduleSwitch(barChordsFor(spec.bar), q.whenSec, spec.bar);
                }
                accompaniment.pump(now);
              }
            }
          }
        } else if (enabled) {
          // Re-landing in place or stepping backward: play one tone of the current chord, do not advance bar.
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickRepeatChordTone(cur.chord, repeatStep++);
          if (player.mode === "fallback") {
            player.playNote({ midi, db: 0 });
          } else {
            const now = player.currentTime;
            const wasAnchored = clock.anchored;
            const onBeat = wasAnchored && clock.isOnBeat(now);
            player.playClick(now);
            const q = clock.quantizeLanding(now);
            if (!q.dropped) {
              if (onBeat) visuals.triggerFlash(obj, now);
              player.playNote({ midi, db: 0, whenSec: q.whenSec });
              const dbl = onBeatOctaveDouble(midi, onBeat);
              if (dbl) player.playNote({ midi: dbl.midi, db: dbl.db, whenSec: q.whenSec });
              if (!accompaniment.isActive) {
                activeBar = cur.bar;
                accompaniment.scheduleSwitch(barChordsFor(cur.bar), q.whenSec, cur.bar);
              }
              accompaniment.pump(now);
            }
          }
        }

        snapshotCheckpoint(obj);
        return;
      }

      // Non-main-path cloud (neutral platform or spring)
      if (nonMainRows.has(rowIndex)) {
        lastFlyoverNote = null;
        if (obj.type === OBJECT.spring) {
          flyoverActive = true;
          flyoverBaseWhen = null;
          flyoverCount = 0;
        }
        if (enabled) {
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickAvoidanceChordTone(cur.chord, cur.midi, nonMainStep++);
          if (player.mode === "fallback") {
            player.playNote({ midi, db: ACCOMP_DB });
          } else {
            const now = player.currentTime;
            const wasAnchored = clock.anchored;
            const onBeat = wasAnchored && clock.isOnBeat(now);
            player.playClick(now);
            const q = clock.quantizeLanding(now);
            if (!q.dropped) {
              if (onBeat) visuals.triggerFlash(obj, now);
              player.playNote({ midi, db: ACCOMP_DB, whenSec: q.whenSec });
              const dbl = onBeatOctaveDouble(midi, onBeat);
              if (dbl) player.playNote({ midi: dbl.midi, db: dbl.db, whenSec: q.whenSec });
              accompaniment.pump(now);
            }
          }
        }
      }
    },

    stepAfter(w: World) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }

      const enabled = isMusicEnabled();

      // collide.ts returns before onLand on goal landing (result === "finishing"), so catch it here too.
      if (w.result === "finishing" && !goalSounded) {
        handleGoalLanding(w);
      }

      if (flyoverActive) {
        if (w.player.vy >= 0 || w.player.state === "dead" || w.player.state === "hurt" || w.result !== "playing") {
          flyoverActive = false;
          flyoverBaseWhen = null;
          flyoverCount = 0;
        } else {
          // Advance sequentially while player bottom (p.y) is strictly above cloud top (cloud.y).
          const now = player.currentTime;
          let lastCrossedSpec: SongNoteSpec | null = null;
          let lastCrossedWhen = now;
          let crossedThisTick = 0;

          while (progress + 1 < score.notes.length) {
            const nextIdx = progress + 1;
            const rowIdx = mainPathRows[nextIdx];
            const cloud = rowIdx !== undefined ? w.objects[rowIdx] : undefined;
            if (!cloud || w.player.y >= cloud.y) break;

            const spec = score.notes[nextIdx];
            progress = nextIdx;
            flownIndices.add(nextIdx);
            skippedIndices.delete(nextIdx);
            lastFlyoverNote = nextIdx;

            const visual = colorForSongNote(spec.solfege, spec.midi);
            popups.push({ text: spec.solfege, x: cloud.x + 12, y: cloud.y - 4, color: visual.hex, age: 0 });

            if (enabled) {
              if (player.mode === "fallback") {
                scheduleMelodySpec(spec);
              } else {
                if (flyoverBaseWhen === null) {
                  flyoverBaseWhen = clock.quantizeSpringStart(now).whenSec;
                }
                const whenSec = Math.max(now, flyoverBaseWhen + flyoverCount * SPRING_FLYOVER_STAGGER_SEC);
                scheduleMelodySpec(spec, whenSec);
                lastCrossedSpec = spec;
                lastCrossedWhen = whenSec;
                flyoverCount++;
              }
            }
            crossedThisTick++;
          }

          // Switch accompaniment once to the last flown note's bar (Chunk 22 #5).
          if (enabled && player.mode === "webaudio" && crossedThisTick > 0 && lastCrossedSpec) {
            if (activeBar !== lastCrossedSpec.bar || !accompaniment.isActive) {
              activeBar = lastCrossedSpec.bar;
              accompaniment.scheduleSwitch(barChordsFor(lastCrossedSpec.bar), lastCrossedWhen, lastCrossedSpec.bar);
            }
          }
        }
      }

      if (enabled && player.mode === "webaudio" && accompaniment.isActive) {
        accompaniment.pump(player.currentTime);
      }
    },

    onReset(w: World) {
      syncObjectMap(w);
      popups.length = 0;
      repeatStep = 0;
      nonMainStep = 0;
      flyoverActive = false;
      flyoverBaseWhen = null;
      flyoverCount = 0;
      lastFlyoverNote = null;
      activeBar = null;
      goalSounded = false;
      hitIndices.clear();
      flownIndices.clear();
      skippedIndices.clear();
      const snap = w.checkpoint === MARKER.start ? undefined : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        progress = snap.progress;
        for (const h of snap.hit) hitIndices.add(h);
        for (const f of snap.flown) flownIndices.add(f);
        for (const s of snap.skipped) skippedIndices.add(s);
        if (recorded.length > snap.recordedLen) recorded.length = snap.recordedLen;
      } else {
        progress = -1;
        recorded.length = 0;
      }
      clock.reset();
      accompaniment.reset();
      visuals.clear();
      attachRecorder();
      player.stopAll();
    },

    cloudHighlight(obj: StageObject): boolean {
      return visuals.isFlashing(obj, player.currentTime);
    },

    drawCloud(ctx: CanvasRenderingContext2D, art: unknown, obj: StageObject, x: number, y: number): boolean {
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === undefined) return false;
      const spriteArt = art as CloudSpriteArt;
      const now = player.currentTime;

      const noteIdx = mainRowToNote.get(rowIndex);
      if (noteIdx !== undefined) {
        const spec = score.notes[noteIdx];
        if (!spec) return false;
        const visual = colorForSongNote(spec.solfege, spec.midi);
        visuals.drawColoredCloud(ctx, spriteArt, obj, x, y, visual.rgb, clock, now);
        return true;
      }

      if (nonMainRows.has(rowIndex) && obj.type === OBJECT.platform) {
        visuals.drawColoredCloud(ctx, spriteArt, obj, x, y, NEUTRAL_CLOUD_COLOR.rgb, clock, now);
        return true;
      }

      return false;
    },

    drawFront(ctx: CanvasRenderingContext2D, _art: unknown, _w: Readonly<World>, camera: number) {
      if (popups.length === 0) return;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 28px sans-serif";
      for (const p of popups) {
        const t = p.age / POPUP_LIFE_TICKS;
        const sx = p.x * SX;
        const sy = (p.y - camera) * SY - t * 44;
        ctx.globalAlpha = Math.max(0, 1 - t * t);
        ctx.fillStyle = "#171c44";
        ctx.fillText(p.text, sx + 2, sy + 2);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, sx, sy);
      }
      ctx.restore();
    },

    onClear() {
      accompaniment.suspend();
      player.setRecorder(null);
      const playedCount = getPlayedIndices().size;
      const totalNotes = score.notes.length;
      builtReplay = buildRecordedReplay(recorded, {
        title: "你的演奏",
        subtitle: `你奏出了 ${playedCount}/${totalNotes} 个音`,
      });
      if (isMusicEnabled()) {
        scheduler.start(builtReplay.notes, builtReplay.totalSec, {
          fadeInSec: builtReplay.fadeInSec,
          bassEvents: builtReplay.bassEvents,
        });
      }
    },

    stepClear(elapsedMs: number) {
      if (!isMusicEnabled()) {
        if (scheduler.playing) scheduler.stop();
        return;
      }
      scheduler.step(elapsedMs);
    },

    drawClear(ctx: CanvasRenderingContext2D, art?: unknown) {
      if (!builtReplay) return;
      drawReplayOverlay(ctx, scheduler, builtReplay, isMusicEnabled(), art as ReplayPanelArt | undefined);
    },

    touchClear(x: number, y: number): boolean {
      if (!builtReplay) return false;
      const action = replayActionAt(x, y, scheduler.playing);
      if (action === "skip") {
        scheduler.skip();
        return true;
      }
      if (action === "replay") {
        if (isMusicEnabled()) scheduler.restart();
        return true;
      }
      return false;
    },

    onAudioStop() {
      scheduler.stop();
      accompaniment.suspend();
      clock.suspend();
      player.stopAll();
    },

    onAudioResume() {
      accompaniment.suspend();
      handleAudioResume(player, clock);
    },
  };

  return mod;
}
