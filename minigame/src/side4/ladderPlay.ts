// M3.4e Chunk 23: Level 401 controller — 16-slot chord-tone melody sequence over steady C-Am-F-G accompaniment.
// Keeps levels.json geometry & layerColors untouched (visual only); replaces Scale Ladder pitch rules.
import { MARKER, OBJECT, VIEW } from "../core/constants.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import {
  BeatGridClock, buildRecordedReplay, colorForLadderNote, drawReplayOverlay, handleAudioResume,
  LiveAccompaniment, replaceLandingJump, replayActionAt, ReplayScheduler, resolveGoalSlotNote,
  resolveSlotNote, SLOT_PROGRESSION,
} from "../music/index.ts";
import type {
  BuiltReplay, CloudMusicPlayer, ReplayPanelArt, ScheduledNoteRecord,
} from "../music/index.ts";
import { CloudBeatVisuals, onBeatOctaveDouble } from "./beatVisuals.ts";
import type { CloudSpriteArt } from "./beatVisuals.ts";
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

interface SlotCheckpointSnapshot {
  readonly landingCount: number;
  readonly recordedLen: number;
}

export interface LadderPlayController extends WorldMod {
  readonly clock: BeatGridClock;
  readonly accompaniment: LiveAccompaniment;
  readonly visuals: CloudBeatVisuals;
  readonly recorded: readonly ScheduledNoteRecord[];
  readonly popups: readonly SolfegePopup[];
  readonly scheduler: ReplayScheduler;
  readonly startY: number;
  readonly goalY: number;
  readonly layerCount: number;
  readonly layerYs: readonly number[];
  getLandingCount(): number;
  getLayerForRow(rowIndex: number): number | undefined;
  isFlyoverActive(): boolean;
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

  const objectToRowIndex = new WeakMap<StageObject, number>();
  const syncObjectMap = (w: World) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);

  const clock = new BeatGridClock();
  const accompaniment = new LiveAccompaniment(player);
  const visuals = new CloudBeatVisuals();
  const recorded: ScheduledNoteRecord[] = [];
  const checkpointSnapshots = new Map<number, SlotCheckpointSnapshot>();
  const popups: SolfegePopup[] = [];
  const scheduler = new ReplayScheduler(player);

  let builtReplay: BuiltReplay | null = null;
  let landingCount = 0;
  let flyoverActive = false;
  let flyoverLayer = -1;
  let flyoverBaseWhen: number | null = null;
  let flyoverCount = 0;
  let lastFlownLayer: number | null = null;
  let goalSounded = false;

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

  const fallbackChordFor = (idx: number): string =>
    SLOT_PROGRESSION[Math.floor(idx / 4) % SLOT_PROGRESSION.length][0];

  const triggerSlotAt = (
    popupX: number,
    popupY: number,
    whenSec?: number,
    onBeat = false,
  ) => {
    const idx = landingCount++;
    const chordName = player.mode === "webaudio" && whenSec !== undefined
      ? accompaniment.getChordAt(whenSec)
      : fallbackChordFor(idx);
    const outcome = resolveSlotNote(idx, chordName);
    accompaniment.setLevels(outcome.levels.rootDb, outcome.levels.arpDb);
    popups.push({ text: outcome.solfege, x: popupX, y: popupY, color: outcome.color.hex, age: 0 });

    if (!isMusicEnabled()) return;
    player.playNote({
      midi: outcome.midi,
      db: outcome.melodyDb,
      whenSec,
      label: outcome.solfege,
      color: outcome.color.hex,
    });
    const doubleVoice = outcome.octaveDouble ?? onBeatOctaveDouble(outcome.midi, onBeat);
    if (doubleVoice) {
      player.playNote({
        midi: doubleVoice.midi,
        db: doubleVoice.db,
        whenSec,
      });
    }
  };

  const handleGoalLanding = (w: World, popupX: number, popupY: number) => {
    if (goalSounded) return;
    goalSounded = true;
    flyoverActive = false;
    flyoverBaseWhen = null;
    flyoverCount = 0;
    lastFlownLayer = null;

    const enabled = isMusicEnabled();
    if (enabled) replaceLandingJump(w.sounds, true);

    if (player.mode === "fallback") {
      const goal = resolveGoalSlotNote(fallbackChordFor(landingCount));
      popups.push({ text: goal.solfege, x: popupX, y: popupY, color: goal.color.hex, age: 0 });
      if (enabled) {
        player.playNote({ midi: goal.midi, db: goal.melodyDb, label: goal.solfege, color: goal.color.hex });
      }
      return;
    }

    const now = player.currentTime;
    if (enabled) player.playClick(now);
    const q = clock.quantizeLanding(now);
    const whenSec = q.dropped ? now : q.whenSec;
    if (!accompaniment.isActive) {
      accompaniment.startProgression(SLOT_PROGRESSION, whenSec);
    }
    const chordName = accompaniment.getChordAt(whenSec);
    const goal = resolveGoalSlotNote(chordName);
    popups.push({ text: goal.solfege, x: popupX, y: popupY, color: goal.color.hex, age: 0 });

    if (enabled) {
      accompaniment.setLevels(goal.levels.rootDb, goal.levels.arpDb);
      player.playNote({
        midi: goal.midi,
        db: goal.melodyDb,
        whenSec,
        label: goal.solfege,
        color: goal.color.hex,
      });
      player.playNote({
        midi: goal.octaveDouble.midi,
        db: goal.octaveDouble.db,
        whenSec,
      });
      accompaniment.playClosingBar([chordName], whenSec);
      accompaniment.pump(now);
    }
  };

  const snapshotCheckpoint = (obj: StageObject) => {
    if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
      if (!checkpointSnapshots.has(obj.param)) {
        checkpointSnapshots.set(obj.param, {
          landingCount,
          recordedLen: recorded.length,
        });
      }
    }
  };

  const mod: LadderPlayController = {
    clock,
    accompaniment,
    visuals,
    recorded,
    popups,
    scheduler,
    startY,
    goalY,
    layerCount,
    layerYs,
    getLandingCount: () => landingCount,
    getLayerForRow: (rowIndex: number) => rowToLayer.get(rowIndex),
    isFlyoverActive: () => flyoverActive,
    getBuiltReplay: () => builtReplay,

    onLand(w: World, obj: StageObject) {
      flyoverActive = false;
      flyoverBaseWhen = null;
      flyoverCount = 0;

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
        if (isMusicEnabled()) {
          replaceLandingJump(w.sounds, true);
          if (player.mode === "webaudio") player.playClick(player.currentTime);
        }
        if (obj.type === OBJECT.spring) {
          flyoverActive = true;
          flyoverLayer = layer;
          flyoverBaseWhen = null;
          flyoverCount = 0;
        }
        snapshotCheckpoint(obj);
        return;
      }

      lastFlownLayer = null;
      const enabled = isMusicEnabled();
      if (enabled) replaceLandingJump(w.sounds, true);

      if (player.mode === "fallback") {
        triggerSlotAt(obj.x + 12, obj.y - 4);
      } else {
        const now = player.currentTime;
        const wasAnchored = clock.anchored;
        const onBeat = wasAnchored && clock.isOnBeat(now);
        if (enabled) player.playClick(now);
        const q = clock.quantizeLanding(now);
        if (!q.dropped) {
          if (onBeat) visuals.triggerFlash(obj, now);
          if (enabled && !accompaniment.isActive) {
            accompaniment.startProgression(SLOT_PROGRESSION, q.whenSec);
          }
          triggerSlotAt(obj.x + 12, obj.y - 4, q.whenSec, onBeat);
          if (enabled) accompaniment.pump(now);
        }
      }

      if (obj.type === OBJECT.spring) {
        flyoverActive = true;
        flyoverLayer = layer;
        flyoverBaseWhen = null;
        flyoverCount = 0;
      }

      snapshotCheckpoint(obj);
    },

    stepAfter(w: World) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }

      const enabled = isMusicEnabled();

      // collide.ts returns before onLand on goal landing (result === "finishing"), so catch it here too.
      if (w.result === "finishing" && !goalSounded) {
        handleGoalLanding(w, w.player.x, w.player.y - 8);
      }

      if (flyoverActive) {
        if (w.player.vy >= 0 || w.player.state === "dead" || w.player.state === "hurt" || w.result !== "playing") {
          flyoverActive = false;
          flyoverBaseWhen = null;
          flyoverCount = 0;
        } else {
          // Sequentially advance 1 slot per crossed layer upward with 150 ms stagger from aligned grid point.
          const now = player.currentTime;
          while (flyoverLayer + 1 < goalLayer && flyoverLayer + 1 < layerYs.length) {
            const nextLayer = flyoverLayer + 1;
            const nextY = layerYs[nextLayer];
            if (w.player.y >= nextY) break;

            flyoverLayer = nextLayer;
            lastFlownLayer = nextLayer;
            if (player.mode === "fallback") {
              triggerSlotAt(w.player.x, nextY - 4);
            } else {
              if (flyoverBaseWhen === null) {
                flyoverBaseWhen = clock.quantizeSpringStart(now).whenSec;
                if (enabled && !accompaniment.isActive) {
                  accompaniment.startProgression(SLOT_PROGRESSION, flyoverBaseWhen);
                }
              }
              const whenSec = Math.max(now, flyoverBaseWhen + flyoverCount * SPRING_FLYOVER_STAGGER_SEC);
              triggerSlotAt(w.player.x, nextY - 4, whenSec);
              flyoverCount++;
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
      flyoverActive = false;
      flyoverLayer = -1;
      flyoverBaseWhen = null;
      flyoverCount = 0;
      lastFlownLayer = null;
      goalSounded = false;

      const snap = w.checkpoint === MARKER.start ? undefined : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        landingCount = snap.landingCount;
        if (recorded.length > snap.recordedLen) recorded.length = snap.recordedLen;
      } else {
        landingCount = 0;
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
      // Only tint ordinary non-goal platforms using precomputed layerColors (visual only), with beat breathing & flash.
      if (obj.type !== OBJECT.platform || obj.param === MARKER.goal || obj.param > 0) return false;
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === undefined) return false;
      const layer = rowToLayer.get(rowIndex);
      if (layer === undefined) return false;
      const rgb = layerColors[layer] ?? colorForLadderNote(60 + (layer % 12)).rgb;
      visuals.drawColoredCloud(ctx, art as CloudSpriteArt, obj, x, y, rgb, clock, player.currentTime);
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
      accompaniment.suspend();
      player.setRecorder(null);
      builtReplay = buildRecordedReplay(recorded);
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
