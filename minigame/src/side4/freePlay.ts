// M3.4 §2: Level 401 Free Composition (1-1 layout, C-G-Am-F chord bands, arpeggio repeat, replay).
import { MARKER, OBJECT } from "../core/constants.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, assignFreeCloudPitches, buildFreeReplay, chordForBand, cloudArpeggio,
  drawReplayOverlay, MAX_RECORDED_NOTES, ornamentMidiForChord, replaceLandingJump,
  replayActionAt, ReplayScheduler, thickeningLayer,
} from "../music/index.ts";
import type {
  BuiltReplay, CloudLayoutPoint, CloudPitchAssignment, CloudMusicPlayer, RecordedLanding,
} from "../music/index.ts";

function isPlatformType(type: number): boolean {
  return type === OBJECT.platform || type === OBJECT.vanish || type === OBJECT.spike
    || type === OBJECT.spring || type === OBJECT.flipCloud;
}

export function extractCloudPoints(rows: readonly (readonly number[])[]): {
  readonly clouds: CloudLayoutPoint[];
  readonly startY: number;
  readonly goalY: number;
} {
  let startY = 0;
  let goalY = Infinity;
  const clouds: CloudLayoutPoint[] = [];
  for (let i = 0; i < rows.length; i++) {
    const [x, y, type, param] = rows[i];
    if (!isPlatformType(type)) continue;
    if (type === OBJECT.platform && param === MARKER.start) startY = y;
    const isGoal = param === MARKER.goal;
    if (isGoal && y < goalY) goalY = y;
    clouds.push({ index: i, x, y, isGoal });
  }
  if (!Number.isFinite(goalY)) goalY = Math.min(...clouds.map(c => c.y));
  return { clouds, startY, goalY };
}

export interface FreePlayController extends WorldMod {
  readonly assignments: ReadonlyMap<number, CloudPitchAssignment>;
  readonly recorded: readonly RecordedLanding[];
  readonly scheduler: ReplayScheduler;
  getBuiltReplay(): BuiltReplay | null;
}

export function createFreePlayMod(
  world: World,
  level: SideLevel,
  player: CloudMusicPlayer,
  isMusicEnabled: () => boolean,
): FreePlayController {
  const { clouds, startY, goalY } = extractCloudPoints(level.rows);
  const assignments = assignFreeCloudPitches(clouds, startY, goalY, level.id);
  const objectToRowIndex = new WeakMap<StageObject, number>();
  const syncObjectMap = (w: World) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);

  const recorded: RecordedLanding[] = [];
  const checkpointRecordLen = new Map<number, number>();
  const scheduler = new ReplayScheduler(player);
  let builtReplay: BuiltReplay | null = null;
  let currentBand: number | null = null;
  let lastCloud: StageObject | null = null;
  let repeatStep = 0;
  let lastPitchMidi = 72;

  const mod: FreePlayController = {
    assignments,
    recorded,
    scheduler,
    getBuiltReplay: () => builtReplay,

    onLand(w: World, obj: StageObject) {
      if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
        if (!checkpointRecordLen.has(obj.param)) checkpointRecordLen.set(obj.param, recorded.length);
      }

      const rowIndex = objectToRowIndex.get(obj);
      const info = rowIndex !== undefined ? assignments.get(rowIndex) : undefined;
      if (!info) return;

      const enabled = isMusicEnabled();
      if (!enabled) return;

      // Replace ordinary cloud landing "jump" cue; preserve "spring", "vanish", etc.
      replaceLandingJump(w.sounds, true);

      // Consecutive landings on the same cloud step up its chord arpeggio and wrap back to base pitch.
      let baseMidi = info.midi;
      if (lastCloud === obj) {
        const arp = cloudArpeggio(info);
        repeatStep = (repeatStep + 1) % arp.length;
        baseMidi = arp[repeatStep];
      } else {
        lastCloud = obj;
        repeatStep = 0;
      }

      // Crossing into a new chord band changes the accompaniment chord with bass on its root.
      let bandChord: readonly number[] | undefined;
      if (currentBand !== info.bandIndex) {
        currentBand = info.bandIndex;
        bandChord = info.chord.voicing;
        player.playChord(bandChord, ACCOMP_DB);
      }

      // Thickening every 3-4 chord bands: +3 dB + weak high-octave doubling.
      const layer = thickeningLayer(info.thickened, baseMidi);
      const isSpring = obj.type === OBJECT.spring;
      const playMidi = isSpring ? baseMidi + 12 : baseMidi;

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
      recorded.push({ tick: w.tick, midi: playMidi, db: layer.melodyDb, chord: bandChord });
    },

    stepAfter(w: World) {
      if (!isMusicEnabled()) return;
      if (w.sounds.includes("double_jump")) {
        const chord = chordForBand(currentBand ?? 0);
        const graceMidi = ornamentMidiForChord(chord, lastPitchMidi);
        player.playNote({ midi: graceMidi, db: -6 });
      }
    },

    onReset(w: World) {
      syncObjectMap(w);
      currentBand = null;
      lastCloud = null;
      repeatStep = 0;
      const keep = w.checkpoint === MARKER.start ? 0 : (checkpointRecordLen.get(w.checkpoint) ?? 0);
      if (recorded.length > keep) recorded.length = keep;
      player.stopAll();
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
