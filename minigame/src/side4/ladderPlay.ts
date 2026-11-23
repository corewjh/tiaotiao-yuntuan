// M3.4b §4: Level 403 "Scale Ladder" (音阶天梯) controller.
// Uses offline cloud layers from level.side4 (no runtime layering), C-major 12-layer cycle,
// 3-section register shift, auto-harmonizer, cycle-boundary thickening, double-jump passing tone,
// combo eighth notes, spring flyover scale run, 7-degree colors, solfege popups, and BPM 100 replay.
import { MARKER, OBJECT, VIEW } from "../core/constants.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, buildLadderReplay, cMajorSolfege, colorForLadderNote, drawReplayOverlay,
  LADDER_COMBO_MAX_TICKS, LADDER_COMBO_MIN_STREAK, LadderMusicState, MAX_RECORDED_NOTES,
  PASSING_NOTE_DB, PASSING_NOTE_SEC, replaceLandingJump, replayActionAt, ReplayScheduler,
} from "../music/index.ts";
import type {
  BuiltReplay, CloudMusicPlayer, LadderLandOutcome, LadderMusicSnapshot, LadderRecordedEvent,
  ReplayPanelArt,
} from "../music/index.ts";
import { SPRING_FLYOVER_STAGGER_SEC } from "./songPlay.ts";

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

const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;
const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
const POPUP_LIFE_TICKS = 22;

export interface LadderCloudEntry {
  readonly row: number;
  readonly layer: number;
  readonly color?: string;
}

export interface LadderLevelMeta {
  readonly mode?: string;
  readonly layerCount?: number;
  readonly layerYs?: readonly number[];
  readonly layerColors?: readonly (readonly [number, number, number])[];
  readonly clouds?: readonly LadderCloudEntry[];
}

interface SolfegePopup {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
  age: number;
}

interface LadderCheckpointSnapshot {
  readonly recordLen: number;
  readonly music: LadderMusicSnapshot;
  readonly lastLandTick: number | null;
  readonly comboCount: number;
  readonly comboIndices: readonly number[];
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

export interface LadderPlayController extends WorldMod {
  readonly music: LadderMusicState;
  readonly recorded: readonly LadderRecordedEvent[];
  readonly popups: readonly SolfegePopup[];
  readonly scheduler: ReplayScheduler;
  readonly startY: number;
  readonly goalY: number;
  readonly layerCount: number;
  readonly layerYs: readonly number[];
  getLayerForRow(rowIndex: number): number | undefined;
  isFlyoverActive(): boolean;
  getComboCount(): number;
  getBuiltReplay(): BuiltReplay | null;
}

export function createLadderPlayMod(
  world: World,
  level: SideLevel,
  player: CloudMusicPlayer,
  isMusicEnabled: () => boolean,
): LadderPlayController {
  const { startY, goalY } = extractLevelVerticalBounds(level.rows);
  const meta = (level.side4 ?? {}) as LadderLevelMeta;
  const layerYs = meta.layerYs ?? [];
  const layerColors = meta.layerColors ?? [];
  const layerCount = meta.layerCount ?? layerYs.length;
  const rowToLayer = new Map<number, number>();
  for (const entry of meta.clouds ?? []) {
    rowToLayer.set(entry.row, entry.layer);
  }

  let goalLayer = layerCount;
  for (let i = 0; i < level.rows.length; i++) {
    if (level.rows[i][3] === MARKER.goal) {
      const gl = rowToLayer.get(i);
      if (gl !== undefined && gl < goalLayer) goalLayer = gl;
    }
  }

  const music = new LadderMusicState(layerCount, goalLayer);
  const objectToRowIndex = new WeakMap<StageObject, number>();
  const syncObjectMap = (w: World) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);

  const recorded: LadderRecordedEvent[] = [];
  const checkpointSnapshots = new Map<number, LadderCheckpointSnapshot>();
  const popups: SolfegePopup[] = [];
  const scheduler = new ReplayScheduler(player);
  let builtReplay: BuiltReplay | null = null;
  let doubleJumpedSinceLastLand = false;
  let lastLandTick: number | null = null;
  let comboCount = 0;
  let comboIndices: number[] = [];
  let flyoverActive = false;
  let flyoverLayer = -1;
  let lastFlownLayer: number | null = null;
  let goalSounded = false;

  const pushRecorded = (entry: LadderRecordedEvent): number => {
    if (recorded.length >= MAX_RECORDED_NOTES * 2) {
      recorded.shift();
      comboIndices = comboIndices.map(i => i - 1).filter(i => i >= 0);
    }
    recorded.push(entry);
    return recorded.length - 1;
  };

  const playOutcomeAudio = (outcome: LadderLandOutcome, baseDelaySec: number) => {
    let noteDelay = baseDelaySec;
    if (outcome.passingMidi !== null) {
      player.playNote({ midi: outcome.passingMidi, db: PASSING_NOTE_DB, delaySec: baseDelaySec });
      noteDelay = baseDelaySec + PASSING_NOTE_SEC;
    }
    player.playNote({ midi: outcome.midi, db: outcome.melodyDb, delaySec: noteDelay });
    if (outcome.octaveDouble) {
      player.playNote({
        midi: outcome.octaveDouble.midi,
        db: outcome.octaveDouble.db,
        delaySec: noteDelay,
      });
    }
    if (outcome.chordChanged) {
      player.playChord(outcome.chord.voicing, ACCOMP_DB, noteDelay);
    }
  };

  const recordOutcome = (
    tick: number,
    outcome: LadderLandOutcome,
    isFlyover: boolean,
    isGoal = false,
  ) => {
    const layer = outcome.layer ?? 0;
    const round = outcome.round ?? 0;
    const slot = outcome.slot ?? 0;

    if (outcome.passingMidi !== null) {
      pushRecorded({
        tick,
        layer,
        round,
        slot,
        midi: outcome.passingMidi,
        db: PASSING_NOTE_DB,
        chordName: outcome.chord.name,
        isPassing: true,
        label: cMajorSolfege(outcome.passingMidi),
        color: colorForLadderNote(outcome.passingMidi).hex,
      });
    }

    if (isFlyover) {
      comboCount = 0;
      comboIndices = [];
      pushRecorded({
        tick,
        layer,
        round,
        slot,
        midi: outcome.midi,
        db: outcome.melodyDb,
        chordName: outcome.chord.name,
        isFlyover: true,
        isFinale: layer >= goalLayer - 3 && layer < goalLayer,
        label: outcome.solfege,
        color: outcome.color.hex,
      });
      return;
    }

    const dtTicks = lastLandTick === null ? null : tick - lastLandTick;
    const noteIdx = pushRecorded({
      tick,
      layer,
      round,
      slot,
      midi: outcome.midi,
      db: outcome.melodyDb,
      chordName: outcome.chord.name,
      isCombo: false,
      isFinale: !isGoal && layer >= goalLayer - 3 && layer < goalLayer,
      isGoal,
      label: outcome.solfege,
      color: outcome.color.hex,
    });

    if (dtTicks !== null && dtTicks <= LADDER_COMBO_MAX_TICKS) {
      comboCount++;
      comboIndices.push(noteIdx);
      if (comboCount >= LADDER_COMBO_MIN_STREAK) {
        for (const ci of comboIndices) {
          if (recorded[ci]) recorded[ci].isCombo = true;
        }
      }
    } else {
      comboCount = 0;
      comboIndices = [noteIdx];
    }
    lastLandTick = tick;
  };

  const handleGoalLanding = (w: World, popupX: number, popupY: number) => {
    if (goalSounded) return;
    goalSounded = true;
    flyoverActive = false;
    lastFlownLayer = null;

    const outcome = music.landGoal(doubleJumpedSinceLastLand);
    doubleJumpedSinceLastLand = false;
    popups.push({ text: outcome.solfege, x: popupX, y: popupY, color: outcome.color.hex, age: 0 });

    if (isMusicEnabled()) {
      replaceLandingJump(w.sounds, true);
      playOutcomeAudio(outcome, 0);
    }
    recordOutcome(w.tick, outcome, false, true);
  };

  const snapshotCheckpoint = (obj: StageObject) => {
    if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
      if (!checkpointSnapshots.has(obj.param)) {
        checkpointSnapshots.set(obj.param, {
          recordLen: recorded.length,
          music: music.snapshot(),
          lastLandTick,
          comboCount,
          comboIndices: [...comboIndices],
        });
      }
    }
  };

  const mod: LadderPlayController = {
    music,
    recorded,
    popups,
    scheduler,
    startY,
    goalY,
    layerCount,
    layerYs,
    getLayerForRow: (rowIndex: number) => rowToLayer.get(rowIndex),
    isFlyoverActive: () => flyoverActive,
    getComboCount: () => comboCount,
    getBuiltReplay: () => builtReplay,

    onLand(w: World, obj: StageObject) {
      flyoverActive = false;

      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === undefined) return;

      if (obj.param === MARKER.goal) {
        handleGoalLanding(w, obj.x + 12, obj.y - 4);
        return;
      }

      const layer = rowToLayer.get(rowIndex);
      if (layer === undefined) return;

      // Landing on the exact last layer just played during spring flyover: do not re-sound it.
      if (layer === lastFlownLayer) {
        lastFlownLayer = null;
        doubleJumpedSinceLastLand = false;
        if (isMusicEnabled()) replaceLandingJump(w.sounds, true);
        if (obj.type === OBJECT.spring) {
          flyoverActive = true;
          flyoverLayer = layer;
        }
        snapshotCheckpoint(obj);
        return;
      }

      lastFlownLayer = null;
      const outcome = music.landLayer(layer, doubleJumpedSinceLastLand);
      doubleJumpedSinceLastLand = false;

      popups.push({ text: outcome.solfege, x: obj.x + 12, y: obj.y - 4, color: outcome.color.hex, age: 0 });

      if (isMusicEnabled()) {
        replaceLandingJump(w.sounds, true);
        playOutcomeAudio(outcome, 0);
      }
      recordOutcome(w.tick, outcome, false);

      if (obj.type === OBJECT.spring) {
        flyoverActive = true;
        flyoverLayer = layer;
      }

      snapshotCheckpoint(obj);
    },

    stepAfter(w: World) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }

      if (w.sounds.includes("double_jump")) {
        doubleJumpedSinceLastLand = true;
      }

      // collide.ts returns before onLand on goal landing (result === "finishing"), so catch it here too.
      if (w.result === "finishing" && !goalSounded) {
        handleGoalLanding(w, w.player.x, w.player.y - 8);
        return;
      }

      if (!flyoverActive) return;
      if (w.player.vy >= 0 || w.player.state === "dead" || w.player.state === "hurt" || w.result !== "playing") {
        flyoverActive = false;
        return;
      }

      // Sequentially play each crossed layer upward (scale run) with 70 ms same-tick stagger.
      let crossedThisTick = 0;
      const enabled = isMusicEnabled();
      while (flyoverLayer + 1 < goalLayer && flyoverLayer + 1 < layerYs.length) {
        const nextLayer = flyoverLayer + 1;
        const nextY = layerYs[nextLayer];
        if (w.player.y >= nextY) break;

        flyoverLayer = nextLayer;
        lastFlownLayer = nextLayer;
        const outcome = music.landLayer(nextLayer, false);
        popups.push({ text: outcome.solfege, x: w.player.x, y: nextY - 4, color: outcome.color.hex, age: 0 });

        if (enabled) {
          playOutcomeAudio(outcome, crossedThisTick * SPRING_FLYOVER_STAGGER_SEC);
        }
        recordOutcome(w.tick, outcome, true);
        crossedThisTick++;
      }
    },

    onReset(w: World) {
      syncObjectMap(w);
      popups.length = 0;
      doubleJumpedSinceLastLand = false;
      flyoverActive = false;
      flyoverLayer = -1;
      lastFlownLayer = null;
      goalSounded = false;

      const snap = w.checkpoint === MARKER.start ? undefined : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        music.restore(snap.music);
        lastLandTick = snap.lastLandTick;
        comboCount = snap.comboCount;
        comboIndices = [...snap.comboIndices];
        if (recorded.length > snap.recordLen) recorded.length = snap.recordLen;
      } else {
        music.restore();
        lastLandTick = null;
        comboCount = 0;
        comboIndices = [];
        recorded.length = 0;
      }
      player.stopAll();
    },

    drawCloud(ctx: CanvasRenderingContext2D, art: unknown, obj: StageObject, x: number, y: number): boolean {
      // Only tint ordinary non-goal platforms; keep spike/vanish/spring/moving/goal clouds recognizable.
      if (obj.type !== OBJECT.platform || obj.param === MARKER.goal || obj.param > 0) return false;
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === undefined) return false;
      const layer = rowToLayer.get(rowIndex);
      if (layer === undefined) return false;
      const rgb = layerColors[layer] ?? music.noteForLayer(layer).color.rgb;
      (art as ArtworkSpriteLike).sprite(ctx, "plat_normal", x, y, undefined, undefined, rgb);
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
      builtReplay = buildLadderReplay(recorded);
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
      player.stopAll();
    },
  };

  return mod;
}
