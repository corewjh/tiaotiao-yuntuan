// M3.4 §3–4: Level 402 authored song controller (《茉莉花》, 69 notes, pentatonic colors, progression, replay).
import { MARKER, OBJECT, VIEW } from "../core/constants.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, buildSongReplay, colorForSongNote, drawReplayOverlay, NEUTRAL_CLOUD_COLOR,
  pickAvoidanceChordTone, pickRepeatChordTone, replaceLandingJump, replayActionAt,
  ReplayScheduler, resolveChordVoicing, songNoteGain,
} from "../music/index.ts";
import type { CloudMusicPlayer, MusicHost, SongReplayResult, SongScoreData } from "../music/index.ts";

const SIDE4_ROOT = "subpkg_side4";

export function loadSongScore(songName: string, host?: MusicHost): SongScoreData {
  const path = `${SIDE4_ROOT}/${songName}.json`;
  const raw = host?.readTextFile?.(path);
  if (!raw) throw new Error(`无法加载曲谱 ${path}`);
  return JSON.parse(raw) as SongScoreData;
}

const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;
const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
const POPUP_LIFE_TICKS = 22;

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
  getSkippedIndices(): ReadonlySet<number>;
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
  const mainRowToNote = new Map<number, number>();
  const nonMainRows = new Set<number>(meta.nonMainRows ?? []);
  for (let i = 0; i < (meta.mainPathRows?.length ?? 0); i++) {
    mainRowToNote.set(meta.mainPathRows![i], i);
  }

  const objectToRowIndex = new WeakMap<StageObject, number>();
  const syncObjectMap = (w: World) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);

  let progress = -1;
  const hitIndices = new Set<number>();
  const skippedIndices = new Set<number>();
  const checkpointSnapshots = new Map<number, SongCheckpointSnapshot>();
  const popups: SolfegePopup[] = [];
  const scheduler = new ReplayScheduler(player);
  let builtReplay: SongReplayResult | null = null;
  let repeatStep = 0;
  let nonMainStep = 0;

  const currentNote = () => score.notes[Math.max(0, Math.min(score.notes.length - 1, progress >= 0 ? progress : 0))];

  const mod: SongPlayController = {
    score,
    scheduler,
    popups,
    getProgress: () => progress,
    getHitIndices: () => hitIndices,
    getSkippedIndices: () => skippedIndices,
    getBuiltReplay: () => builtReplay,

    onLand(w: World, obj: StageObject) {
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === undefined) return;
      const enabled = isMusicEnabled();

      // Goal row
      if (obj.param === MARKER.goal) {
        if (enabled) {
          replaceLandingJump(w.sounds, true);
          player.playNote({ midi: 65, db: 0 }); // tonic F4 resolution
        }
        return;
      }

      // Main-path cloud j
      const noteIdx = mainRowToNote.get(rowIndex);
      if (noteIdx !== undefined) {
        const spec = score.notes[noteIdx];
        if (!spec) return;
        const visual = colorForSongNote(spec.solfege, spec.midi);
        popups.push({ text: spec.solfege, x: obj.x + 12, y: obj.y - 4, color: visual.hex, age: 0 });

        if (noteIdx > progress) {
          for (let k = progress + 1; k < noteIdx; k++) {
            if (!hitIndices.has(k)) skippedIndices.add(k);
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
            player.playChord(chord.voicing, ACCOMP_DB);
          }
        } else if (enabled) {
          // Re-landing in place or stepping backward: play one tone of the current chord, do not advance.
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickRepeatChordTone(cur.chord, repeatStep++);
          player.playNote({ midi, db: 0 });
        }

        // Snapshot progress after landing on a checkpoint cloud so respawn truncates cleanly to this note.
        if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
          if (!checkpointSnapshots.has(obj.param)) {
            checkpointSnapshots.set(obj.param, {
              progress,
              hit: [...hitIndices],
              skipped: [...skippedIndices],
            });
          }
        }
        return;
      }

      // Non-main-path cloud (neutral platform or spring): chord tone in C4-C5 avoiding ±2 semitones of melody, -9 dB.
      if (nonMainRows.has(rowIndex)) {
        if (enabled) {
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickAvoidanceChordTone(cur.chord, cur.midi, nonMainStep++);
          player.playNote({ midi, db: ACCOMP_DB });
        }
      }
    },

    stepAfter() {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }
    },

    onReset(w: World) {
      syncObjectMap(w);
      popups.length = 0;
      repeatStep = 0;
      nonMainStep = 0;
      hitIndices.clear();
      skippedIndices.clear();
      const snap = w.checkpoint === MARKER.start ? undefined : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        progress = snap.progress;
        for (const h of snap.hit) hitIndices.add(h);
        for (const s of snap.skipped) skippedIndices.add(s);
      } else {
        progress = -1;
      }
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
        // Never draw solfege text on clouds at rest; solfege pops only on landing.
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
      builtReplay = buildSongReplay(score, hitIndices);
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

    drawClear(ctx: CanvasRenderingContext2D) {
      if (!builtReplay) return;
      drawReplayOverlay(ctx, scheduler, builtReplay, isMusicEnabled());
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
  };

  return mod;
}
