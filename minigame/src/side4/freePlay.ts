// M3.4 / M3.4b §3: Level 401 Free Composition (1-1 layout, relative pitch, chord-band colors, solfege popups, replay).
import { MARKER, OBJECT, VIEW } from "../core/constants.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, bandIndexForY, buildFreeReplay, chordBandColor, chordForBand, colorForLadderNote,
  drawReplayOverlay, isThickenedBand, MAX_RECORDED_NOTES, ornamentMidiForChord, RelativeFreePitcher,
  replaceLandingJump, replayActionAt, ReplayScheduler, thickeningLayer,
} from "../music/index.ts";
import type {
  BuiltReplay, CloudMusicPlayer, RecordedLanding, RelativePitchSnapshot, ReplayPanelArt,
} from "../music/index.ts";

const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;
const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
const POPUP_LIFE_TICKS = 22;

interface SolfegePopup {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
  age: number;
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

interface FreeCheckpointSnapshot {
  readonly recordLen: number;
  readonly pitcher: RelativePitchSnapshot;
  readonly currentBand: number | null;
  readonly lastPitchMidi: number;
}

export function extractLevelVerticalBounds(rows: readonly (readonly number[])[]): {
  readonly startY: number;
  readonly goalY: number;
} {
  let startY = 0;
  let goalY = Infinity;
  let minY = Infinity;
  for (const [, y, type, param] of rows) {
    if (type === OBJECT.platform && param === MARKER.start) startY = y;
    if (param === MARKER.goal && y < goalY) goalY = y;
    if (y < minY) minY = y;
  }
  if (!Number.isFinite(goalY)) goalY = minY;
  return { startY, goalY };
}

export interface FreePlayController extends WorldMod {
  readonly pitcher: RelativeFreePitcher;
  readonly recorded: readonly RecordedLanding[];
  readonly popups: readonly SolfegePopup[];
  readonly scheduler: ReplayScheduler;
  readonly startY: number;
  readonly goalY: number;
  getBuiltReplay(): BuiltReplay | null;
}

export function createFreePlayMod(
  world: World,
  level: SideLevel,
  player: CloudMusicPlayer,
  isMusicEnabled: () => boolean,
): FreePlayController {
  const { startY, goalY } = extractLevelVerticalBounds(level.rows);
  const pitcher = new RelativeFreePitcher(startY, goalY);
  const objectToRowIndex = new WeakMap<StageObject, number>();
  const syncObjectMap = (w: World) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);

  const recorded: RecordedLanding[] = [];
  const checkpointSnapshots = new Map<number, FreeCheckpointSnapshot>();
  const popups: SolfegePopup[] = [];
  const scheduler = new ReplayScheduler(player);
  let builtReplay: BuiltReplay | null = null;
  let currentBand: number | null = null;
  let lastPitchMidi = 64;

  const mod: FreePlayController = {
    pitcher,
    recorded,
    popups,
    scheduler,
    startY,
    goalY,
    getBuiltReplay: () => builtReplay,

    onLand(w: World, obj: StageObject) {
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === undefined) return;

      const outcome = pitcher.land({
        cloudKey: rowIndex,
        x: obj.x,
        y: obj.y,
        isGoal: obj.param === MARKER.goal,
      });

      const bandColor = chordBandColor(outcome.chord.name, outcome.thickened);
      popups.push({ text: outcome.solfege, x: obj.x + 12, y: obj.y - 4, color: bandColor.hex, age: 0 });

      const enabled = isMusicEnabled();
      if (enabled) {
        // Replace ordinary cloud landing "jump" cue; preserve "spring", "vanish", etc.
        replaceLandingJump(w.sounds, true);

        let bandChord: readonly number[] | undefined;
        if (currentBand !== outcome.bandIndex) {
          currentBand = outcome.bandIndex;
          bandChord = outcome.chord.voicing;
          player.playChord(bandChord, ACCOMP_DB);
        }

        const layer = thickeningLayer(outcome.thickened, outcome.midi);
        const isSpring = obj.type === OBJECT.spring;
        const playMidi = isSpring ? outcome.midi + 12 : outcome.midi;

        player.playNote({
          midi: playMidi,
          db: layer.melodyDb,
          glissandoSemitones: isSpring ? -5 : 0,
          glissandoSec: isSpring ? 0.09 : 0,
        });
        if (layer.octaveDouble) {
          player.playNote({
            midi: isSpring ? layer.octaveDouble.midi + 12 : layer.octaveDouble.midi,
            db: layer.octaveDouble.db,
          });
        }

        lastPitchMidi = playMidi;
        if (recorded.length >= MAX_RECORDED_NOTES) recorded.shift();
        recorded.push({
          tick: w.tick,
          midi: playMidi,
          db: layer.melodyDb,
          chord: bandChord,
          label: outcome.solfege,
          color: colorForLadderNote(playMidi).hex,
        });
      } else {
        currentBand = outcome.bandIndex;
        lastPitchMidi = outcome.midi;
      }

      if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
        if (!checkpointSnapshots.has(obj.param)) {
          checkpointSnapshots.set(obj.param, {
            recordLen: recorded.length,
            pitcher: pitcher.snapshot(),
            currentBand,
            lastPitchMidi,
          });
        }
      }
    },

    stepAfter(w: World) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }
      if (!isMusicEnabled()) return;
      if (w.sounds.includes("double_jump")) {
        const chord = chordForBand(currentBand ?? 0);
        const graceMidi = ornamentMidiForChord(chord, lastPitchMidi);
        player.playNote({ midi: graceMidi, db: -6 });
      }
    },

    onReset(w: World) {
      syncObjectMap(w);
      popups.length = 0;
      const snap = w.checkpoint === MARKER.start ? undefined : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        pitcher.restore(snap.pitcher);
        currentBand = snap.currentBand;
        lastPitchMidi = snap.lastPitchMidi;
        if (recorded.length > snap.recordLen) recorded.length = snap.recordLen;
      } else {
        pitcher.restore();
        currentBand = null;
        lastPitchMidi = 64;
        recorded.length = 0;
      }
      player.stopAll();
    },

    drawCloud(ctx: CanvasRenderingContext2D, art: unknown, obj: StageObject, x: number, y: number): boolean {
      // Only tint ordinary non-goal platforms; keep functional clouds (spike, vanish, spring, moving/goal) recognizable.
      if (obj.type !== OBJECT.platform || obj.param === MARKER.goal || obj.param > 0) return false;
      const band = bandIndexForY(obj.y, startY);
      const chord = chordForBand(band);
      const color = chordBandColor(chord.name, isThickenedBand(band));
      (art as ArtworkSpriteLike).sprite(ctx, "plat_normal", x, y, undefined, undefined, color.rgb);
      return true;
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
      builtReplay = buildFreeReplay(recorded);
      if (isMusicEnabled()) {
        scheduler.start(builtReplay.notes, builtReplay.totalSec, { fadeInSec: builtReplay.fadeInSec });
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
  };

  return mod;
}
