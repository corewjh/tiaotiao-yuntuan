// M3.4 / M3.4d / M3.4f Chunk 26: Level 402 authored song controller (reverted to M3.4d feel:
// immediate zero-latency landing playback, chord voicing on advance, thickening on * bars,
// 150 ms spring flyover legato, original-score replay with silent rests for skipped notes,
// while preserving M3.4e unified WebAudio context and onAudioResume recovery).
import { MARKER, OBJECT, VIEW } from "../core/constants.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, buildSongReplay, colorForSongNote, drawReplayOverlay, nameToMidi, NEUTRAL_CLOUD_COLOR,
  pickAvoidanceChordTone, pickRepeatChordTone, replaceLandingJump, replayActionAt, ReplayScheduler,
  resolveChordVoicing, songNoteGain,
} from "../music/index.ts";
import type {
  CloudMusicPlayer, MusicHost, ReplayPanelArt, SongReplayResult, SongScoreData,
} from "../music/index.ts";

const SIDE4_ROOT = "subpkg_side4";
const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;
const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
const POPUP_LIFE_TICKS = 22;

/** Stagger interval when multiple clouds are crossed in the same logic tick (150 ms = 16th note at BPM 100, TODO(verify)). */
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
}

interface ArtworkSpriteLike {
  sprite(
    ctx: CanvasRenderingContext2D,
    key: string,
    x: number,
    y: number,
    width?: number,
    height?: number,
    effect?: boolean | "gray" | "wet" | readonly [number, number, number],
  ): void;
}

export interface SongPlayController extends WorldMod {
  readonly score: SongScoreData;
  readonly scheduler: ReplayScheduler;
  readonly popups: readonly SolfegePopup[];
  getProgress(): number;
  getHitIndices(): ReadonlySet<number>;
  getFlownIndices(): ReadonlySet<number>;
  getPlayedIndices(): Set<number>;
  getSkippedIndices(): ReadonlySet<number>;
  isFlyoverActive(): boolean;
  getBuiltReplay(): SongReplayResult | null;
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

  // Detach any recorder left on the shared player by another level (e.g. 401).
  player.setRecorder(null);

  let tonicMidi = 65;
  try {
    tonicMidi = nameToMidi(`${score.key}4`);
  } catch {
    tonicMidi = 65;
  }

  let progress = -1;
  let goalSounded = false;
  const hitIndices = new Set<number>();
  const flownIndices = new Set<number>();
  const skippedIndices = new Set<number>();
  const checkpointSnapshots = new Map<number, SongCheckpointSnapshot>();
  const popups: SolfegePopup[] = [];
  const scheduler = new ReplayScheduler(player);
  let builtReplay: SongReplayResult | null = null;
  let repeatStep = 0;
  let nonMainStep = 0;
  let flyoverActive = false;
  let lastFlyoverNote: number | null = null;
  let lastPlayedChord: string | null = null;

  const currentNote = () => score.notes[Math.max(0, Math.min(score.notes.length - 1, progress >= 0 ? progress : 0))];
  const getPlayedIndices = () => new Set<number>([...hitIndices, ...flownIndices]);

  const handleGoalLanding = (w: World) => {
    if (goalSounded) return;
    goalSounded = true;
    flyoverActive = false;
    lastFlyoverNote = null;
    if (isMusicEnabled()) {
      replaceLandingJump(w.sounds, true);
      player.playNote({ midi: tonicMidi, db: 0 });
    }
  };

  const snapshotCheckpoint = (obj: StageObject) => {
    if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
      if (!checkpointSnapshots.has(obj.param)) {
        checkpointSnapshots.set(obj.param, {
          progress,
          hit: [...hitIndices],
          flown: [...flownIndices],
          skipped: [...skippedIndices],
        });
      }
    }
  };

  const mod: SongPlayController = {
    score,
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
      // Any landing ends the previous spring flyover state.
      flyoverActive = false;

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

        // Landing on the exact last cloud just played by spring flyover: do not re-sound it.
        if (noteIdx === progress && lastFlyoverNote === noteIdx) {
          lastFlyoverNote = null;
          if (enabled) replaceLandingJump(w.sounds, true);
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
            const layer = songNoteGain(spec.thickened, spec.midi);
            player.playNote({ midi: spec.midi, db: layer.melodyDb });
            if (layer.octaveDouble) {
              player.playNote({ midi: layer.octaveDouble.midi, db: layer.octaveDouble.db });
            }
            const chord = resolveChordVoicing(spec.chord);
            lastPlayedChord = spec.chord;
            player.playChord(chord.voicing, ACCOMP_DB);
          }
        } else if (enabled) {
          // Re-landing in place or stepping backward: play one tone of the current chord, do not advance.
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickRepeatChordTone(cur.chord, repeatStep++);
          player.playNote({ midi, db: 0 });
        }

        snapshotCheckpoint(obj);
        return;
      }

      // Non-main-path cloud (neutral platform or spring)
      if (nonMainRows.has(rowIndex)) {
        lastFlyoverNote = null;
        if (obj.type === OBJECT.spring) {
          flyoverActive = true;
        }
        if (enabled) {
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickAvoidanceChordTone(cur.chord, cur.midi, nonMainStep++);
          player.playNote({ midi, db: ACCOMP_DB });
        }
      }
    },

    stepAfter(w: World) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }

      // collide.ts returns before onLand on goal landing (result === "finishing"), so catch it here too.
      if (w.result === "finishing" && !goalSounded) {
        handleGoalLanding(w);
      }

      if (!flyoverActive) return;
      if (w.player.vy >= 0 || w.player.state === "dead" || w.player.state === "hurt" || w.result !== "playing") {
        flyoverActive = false;
        return;
      }

      // Advance sequentially while player bottom (p.y) is strictly above cloud top (cloud.y).
      let crossedThisTick = 0;
      const enabled = isMusicEnabled();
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
          const delaySec = crossedThisTick * SPRING_FLYOVER_STAGGER_SEC;
          const layer = songNoteGain(spec.thickened, spec.midi);
          player.playNote({ midi: spec.midi, db: layer.melodyDb, delaySec });
          if (layer.octaveDouble) {
            player.playNote({ midi: layer.octaveDouble.midi, db: layer.octaveDouble.db, delaySec });
          }
          if (spec.chord !== lastPlayedChord) {
            lastPlayedChord = spec.chord;
            const chord = resolveChordVoicing(spec.chord);
            player.playChord(chord.voicing, ACCOMP_DB, delaySec);
          }
        }
        crossedThisTick++;
      }
    },

    onReset(w: World) {
      syncObjectMap(w);
      popups.length = 0;
      repeatStep = 0;
      nonMainStep = 0;
      flyoverActive = false;
      lastFlyoverNote = null;
      lastPlayedChord = null;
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
      } else {
        progress = -1;
      }
      player.setRecorder(null);
      player.stopAll();
    },

    drawCloud(ctx: CanvasRenderingContext2D, art: unknown, obj: StageObject, x: number, y: number): boolean {
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === undefined) return false;
      const spriteArt = art as ArtworkSpriteLike;

      const noteIdx = mainRowToNote.get(rowIndex);
      if (noteIdx !== undefined) {
        const spec = score.notes[noteIdx];
        if (!spec) return false;
        const visual = colorForSongNote(spec.solfege, spec.midi);
        spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, visual.rgb);
        return true;
      }

      if (nonMainRows.has(rowIndex) && obj.type === OBJECT.platform) {
        spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, NEUTRAL_CLOUD_COLOR.rgb);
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
      builtReplay = buildSongReplay(score, getPlayedIndices());
      if (isMusicEnabled()) {
        scheduler.start(builtReplay.notes, builtReplay.totalSec);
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
      player.stopAll();
    },

    onAudioResume() {
      player.resumeContext();
    },
  };

  return mod;
}
