// M3.4f Chunk 28: Level 403 "音乐盒" feasibility demo controller.
// Realtime C-major pentatonic C4–C6 playback, 3 pitch modes (A/B/C), optional 116 BPM snap (off/32nd/16th),
// 3 cloud signatures (normal / short vanish + click / 4-note spring arpeggio), same-cloud anti-noise,
// and in-memory debug switches (BGM original/-12dB/mute, C3-G3 drone pad, dotted-8th DelayNode echo).
import { MARKER, OBJECT, VIEW } from "../core/constants.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import {
  buildMusicBoxSong, colorForMusicBoxRow, computeMusicBoxSnap, createDefaultMusicBoxSettings,
  createPlayDropCounts, dbToGain, describeMusicBoxPitch, drawReplayOverlay, MUSIC_BOX_BGM_ATTEN_DB,
  MUSIC_BOX_BGM_BASE_VOL, MUSIC_BOX_DELAY_FEEDBACK, MUSIC_BOX_DELAY_SEC, MUSIC_BOX_DELAY_WET_DB,
  MUSIC_BOX_DRONE_DB, MUSIC_BOX_DRONE_MIDIS, MUSIC_BOX_SPRING_STAGGER_SEC, MUSIC_BOX_VANISH_DB,
  MUSIC_BOX_VANISH_DURATION_SEC, MUSIC_BOX_VANISH_FADE_SEC, NEUTRAL_CLOUD_COLOR, recordPlayDrop,
  replaceLandingJump, replayActionAt, ReplayScheduler, resolveMusicBoxPitch, resolveMusicBoxRepeat,
  resolveSpringArpeggio,
} from "../music/index.ts";
import type {
  BuiltMusicBoxSong, CloudMusicPlayer, InnerAudioLike, MusicBoxBgmMode, MusicBoxCloudKind,
  MusicBoxPitchMode, MusicBoxRecordedNote, MusicBoxSettings, MusicBoxSnapMode, MusicHost,
  PlayDropCounts, PlayNoteOptions, ReplayPanelArt,
} from "../music/index.ts";
import { extractLevelVerticalBounds } from "./ladderPlay.ts";
import { MusicBoxDebugPanel } from "./musicBoxPanel.ts";
import type { MusicBoxDebugSnapshot } from "./musicBoxPanel.ts";

const BGM_MORNING_SRC = "audio/bgm_morning.mp3";
const RECENT_NOTES_MAX = 8;

export interface MusicBoxLevelMeta {
  readonly mode?: "musicbox";
  readonly startY?: number;
  readonly goalY?: number;
  readonly mainPathRows?: readonly number[];
  readonly sections?: {
    readonly widePlatformRows?: readonly number[];
    readonly vanishChainRows?: readonly number[];
    readonly springChainRows?: readonly number[];
  };
}

export interface MusicBoxStats {
  totalNotes: number;
  springCount: number;
  vanishCount: number;
  maxSameCloudStreak: number;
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

export interface MusicBoxPlayController extends WorldMod {
  readonly levelId: number;
  readonly showDevTools: boolean;
  readonly settings: MusicBoxSettings;
  readonly panel: MusicBoxDebugPanel;
  readonly scheduler: ReplayScheduler;
  readonly recordedNotes: readonly MusicBoxRecordedNote[];
  readonly recentNotes: readonly MusicBoxRecordedNote[];
  readonly stats: Readonly<MusicBoxStats>;
  readonly liveDrops: Readonly<PlayDropCounts>;
  readonly songDrops: Readonly<PlayDropCounts>;
  getBuiltSong(): BuiltMusicBoxSong | null;
  getDebugPanelSnapshot(): MusicBoxDebugSnapshot;
  setPitchMode(mode: MusicBoxPitchMode): void;
  setSnapMode(mode: MusicBoxSnapMode): void;
  setBgmMode(mode: MusicBoxBgmMode): void;
  setDroneEnabled(enabled: boolean): void;
  setEchoEnabled(enabled: boolean): void;
  disposeBgm(): void;
}

// In-memory only (DEV_SPEC M3.4f Chunk 30 #4: never persisted to storage).
const sessionSettings: MusicBoxSettings = createDefaultMusicBoxSettings();

export function resetMusicBoxSessionSettings() {
  Object.assign(sessionSettings, createDefaultMusicBoxSettings());
}

export function createMusicBoxPlayMod(
  world: World,
  level: SideLevel,
  player: CloudMusicPlayer,
  isMusicEnabled: () => boolean,
  showDevTools = false,
  host?: MusicHost,
): MusicBoxPlayController {
  const meta = (level.side4 ?? {}) as MusicBoxLevelMeta;
  const fallbackBounds = extractLevelVerticalBounds(level.rows);
  const startY = meta.startY ?? fallbackBounds.startY;
  const goalY = meta.goalY ?? fallbackBounds.goalY;

  const objectToRowIndex = new WeakMap<StageObject, number>();
  const syncObjectMap = (w: World) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);

  player.setRecorder(null);

  // Local settings instance backed by in-memory session state
  const settings: MusicBoxSettings = sessionSettings;
  const panel = new MusicBoxDebugPanel(showDevTools);
  const scheduler = new ReplayScheduler(player);
  const recordedNotes: MusicBoxRecordedNote[] = [];
  const recentNotes: MusicBoxRecordedNote[] = [];
  const checkpointLengths = new Map<number, number>();
  const stats: MusicBoxStats = {
    totalNotes: 0,
    springCount: 0,
    vanishCount: 0,
    maxSameCloudStreak: 0,
  };
  const liveDrops: PlayDropCounts = createPlayDropCounts();
  const songDrops: PlayDropCounts = createPlayDropCounts();

  const playLiveNote = (opts: PlayNoteOptions): boolean => {
    const ok = player.playNote(opts);
    if (!ok) recordPlayDrop(liveDrops, player.lastFailureReason ?? "other");
    return ok;
  };

  let builtSong: BuiltMusicBoxSong | null = null;
  let snapAnchorSec: number | null = null;
  let lastCloudObj: StageObject | null = null;
  let sameCloudStreak = 0;
  let bgmAudio: InnerAudioLike | null = null;
  let bgmPlaying = false;

  const ensureBgm = (): InnerAudioLike | null => {
    if (bgmAudio) return bgmAudio;
    if (!host) return null;
    try {
      const ctx = host.createInnerAudioContext();
      ctx.loop = true;
      ctx.src = BGM_MORNING_SRC;
      ctx.onError(() => {});
      ctx.onEnded(() => {});
      bgmAudio = ctx;
      return ctx;
    } catch {
      return null;
    }
  };

  const applyBgm = () => {
    if (!isMusicEnabled() || settings.bgmMode === "mute") {
      if (bgmAudio && bgmPlaying) {
        try {
          if (bgmAudio.pause) bgmAudio.pause();
          else bgmAudio.stop();
        } catch { /* ignore */ }
      }
      bgmPlaying = false;
      return;
    }
    const ctx = ensureBgm();
    if (!ctx) return;
    const vol = settings.bgmMode === "original"
      ? MUSIC_BOX_BGM_BASE_VOL
      : MUSIC_BOX_BGM_BASE_VOL * dbToGain(MUSIC_BOX_BGM_ATTEN_DB);
    ctx.volume = Math.max(0, Math.min(1, vol));
    if (!bgmPlaying) {
      try {
        ctx.play();
        bgmPlaying = true;
      } catch {
        bgmPlaying = false;
      }
    }
  };

  const pauseBgm = () => {
    if (bgmAudio && bgmPlaying) {
      try {
        if (bgmAudio.pause) bgmAudio.pause();
        else bgmAudio.stop();
      } catch { /* ignore */ }
    }
    bgmPlaying = false;
  };

  const disposeBgm = () => {
    pauseBgm();
    if (bgmAudio) {
      try { bgmAudio.destroy?.(); } catch { /* ignore */ }
      bgmAudio = null;
    }
  };

  const applyDelay = () => {
    player.setDelayEffect({
      enabled: settings.echoEnabled && isMusicEnabled(),
      delaySec: MUSIC_BOX_DELAY_SEC,
      feedback: MUSIC_BOX_DELAY_FEEDBACK,
      wetDb: MUSIC_BOX_DELAY_WET_DB,
    });
  };

  const applyDrone = () => {
    player.setDronePad(settings.droneEnabled && isMusicEnabled(), MUSIC_BOX_DRONE_MIDIS, MUSIC_BOX_DRONE_DB);
  };

  const pushRecordedNote = (entry: MusicBoxRecordedNote) => {
    recordedNotes.push(entry);
    recentNotes.push(entry);
    if (recentNotes.length > RECENT_NOTES_MAX) recentNotes.shift();
    stats.totalNotes++;
  };

  // Apply initial audio switches on attach
  applyDelay();
  applyDrone();
  applyBgm();

  const mod: MusicBoxPlayController = {
    levelId: level.id,
    showDevTools,
    settings,
    panel,
    scheduler,
    recordedNotes,
    recentNotes,
    stats,
    liveDrops,
    songDrops,
    getBuiltSong: () => builtSong,
    getDebugPanelSnapshot: () => panel.snapshot(settings, stats, recentNotes, liveDrops, songDrops),

    setPitchMode(mode: MusicBoxPitchMode) {
      settings.pitchMode = mode;
    },

    setSnapMode(mode: MusicBoxSnapMode) {
      settings.snapMode = mode;
      snapAnchorSec = null;
    },

    setBgmMode(mode: MusicBoxBgmMode) {
      settings.bgmMode = mode;
      applyBgm();
    },

    setDroneEnabled(enabled: boolean) {
      settings.droneEnabled = enabled;
      applyDrone();
    },

    setEchoEnabled(enabled: boolean) {
      settings.echoEnabled = enabled;
      applyDelay();
    },

    disposeBgm,

    onLand(w: World, obj: StageObject) {
      const rowIndex = objectToRowIndex.get(obj) ?? 0;
      const cloudKind: MusicBoxCloudKind = obj.type === OBJECT.vanish
        ? "vanish"
        : obj.type === OBJECT.spring
          ? "spring"
          : "normal";

      if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
        if (!checkpointLengths.has(obj.param)) checkpointLengths.set(obj.param, recordedNotes.length);
      }

      // Anti-noise repeat tracking (same cloud object increments streak; any other cloud resets)
      if (obj === lastCloudObj) {
        sameCloudStreak++;
      } else {
        lastCloudObj = obj;
        sameCloudStreak = 0;
      }
      const sameCloudCount = sameCloudStreak + 1;
      if (sameCloudCount > stats.maxSameCloudStreak) stats.maxSameCloudStreak = sameCloudCount;
      if (cloudKind === "vanish") stats.vanishCount++;
      else if (cloudKind === "spring") stats.springCount++;

      const baseMidi = resolveMusicBoxPitch({
        mode: settings.pitchMode,
        x: w.player.x,
        y: obj.y,
        rowIndex,
        startY,
        goalY,
        viewWidth: VIEW,
      });

      const repeat = resolveMusicBoxRepeat(baseMidi, sameCloudStreak);
      const heightUnits = Math.max(0, Math.round(startY - obj.y));
      const enabled = isMusicEnabled();

      const now = player.currentTime;
      if (snapAnchorSec === null) snapAnchorSec = now;
      const snap = player.mode === "webaudio"
        ? computeMusicBoxSnap(now, snapAnchorSec, settings.snapMode)
        : { whenSec: now, delaySec: 0, gridSec: 0 };

      if (enabled) replaceLandingJump(w.sounds, true);

      if (cloudKind === "spring") {
        // Spring cloud: 4-note ascending pentatonic arpeggio, 70 ms stagger, omitting > C6 (84).
        const arpMidis = resolveSpringArpeggio(repeat.midi);
        for (let i = 0; i < arpMidis.length; i++) {
          const midi = arpMidis[i];
          const noteWhen = snap.whenSec + i * MUSIC_BOX_SPRING_STAGGER_SEC;
          playLiveNote({
            midi,
            db: repeat.dbDelta,
            whenSec: player.mode === "webaudio" ? noteWhen : undefined,
          });
          const desc = describeMusicBoxPitch(midi);
          pushRecordedNote({
            midi,
            noteName: desc.noteName,
            octave: desc.octave,
            cloudKind: "spring",
            landTimeSec: now,
            startTimeSec: noteWhen,
            delayMs: Math.round((noteWhen - now) * 1000 * 10) / 10,
            heightUnits,
            short: false,
          });
        }
        return;
      }

      if (cloudKind === "vanish") {
        // Vanishing cloud: -6 dB, ~120 ms truncated + fadeout + M3.4e white-noise click.
        const db = MUSIC_BOX_VANISH_DB + repeat.dbDelta;
        playLiveNote({
          midi: repeat.midi,
          db,
          whenSec: player.mode === "webaudio" ? snap.whenSec : undefined,
          durationSec: MUSIC_BOX_VANISH_DURATION_SEC,
          fadeOutSec: MUSIC_BOX_VANISH_FADE_SEC,
        });
        if (enabled) player.playClick(snap.whenSec);
        const desc = describeMusicBoxPitch(repeat.midi);
        pushRecordedNote({
          midi: repeat.midi,
          noteName: desc.noteName,
          octave: desc.octave,
          cloudKind: "vanish",
          landTimeSec: now,
          startTimeSec: snap.whenSec,
          delayMs: Math.round(snap.delaySec * 1000 * 10) / 10,
          heightUnits,
          short: true,
        });
        return;
      }

      // Normal cloud: single note, 0 dB + repeat anti-noise attenuation.
      playLiveNote({
        midi: repeat.midi,
        db: repeat.dbDelta,
        whenSec: player.mode === "webaudio" ? snap.whenSec : undefined,
      });
      const desc = describeMusicBoxPitch(repeat.midi);
      pushRecordedNote({
        midi: repeat.midi,
        noteName: desc.noteName,
        octave: desc.octave,
        cloudKind: "normal",
        landTimeSec: now,
        startTimeSec: snap.whenSec,
        delayMs: Math.round(snap.delaySec * 1000 * 10) / 10,
        heightUnits,
        short: false,
      });
    },

    drawCloud(ctx: CanvasRenderingContext2D, art: unknown, obj: StageObject, x: number, y: number): boolean {
      if (obj.type !== OBJECT.platform) return false;
      const spriteArt = art as ArtworkSpriteLike;
      if (settings.pitchMode === "C") {
        const rowIndex = objectToRowIndex.get(obj) ?? 0;
        const visual = colorForMusicBoxRow(rowIndex, obj.y, startY, goalY);
        spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, visual.rgb);
        return true;
      }
      // Modes A & B keep neutral cloud coloring (not bound to pitch).
      spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, NEUTRAL_CLOUD_COLOR.rgb);
      return true;
    },

    drawHud(ctx: CanvasRenderingContext2D) {
      panel.draw(ctx, settings, stats, recentNotes, liveDrops, songDrops);
    },

    touchPlay(x: number, y: number): boolean {
      return panel.touch(x, y, mod);
    },

    onReset(w: World) {
      syncObjectMap(w);
      snapAnchorSec = null;
      lastCloudObj = null;
      sameCloudStreak = 0;
      builtSong = null;
      scheduler.stop();
      const cpLen = w.checkpoint === MARKER.start ? undefined : checkpointLengths.get(w.checkpoint);
      if (cpLen !== undefined && recordedNotes.length > cpLen) {
        recordedNotes.length = cpLen;
      } else if (w.checkpoint === MARKER.start) {
        recordedNotes.length = 0;
        recentNotes.length = 0;
        stats.totalNotes = 0;
        stats.springCount = 0;
        stats.vanishCount = 0;
        stats.maxSameCloudStreak = 0;
        Object.assign(liveDrops, createPlayDropCounts());
        Object.assign(songDrops, createPlayDropCounts());
      }
      player.stopAll();
      applyDelay();
      applyDrone();
      applyBgm();
    },

    onClear() {
      pauseBgm();
      player.setDronePad(false);
      Object.assign(songDrops, createPlayDropCounts());
      builtSong = buildMusicBoxSong(recordedNotes);
      if (isMusicEnabled()) {
        scheduler.start(builtSong.notes, builtSong.totalSec, {
          fadeInSec: builtSong.fadeInSec,
          bassEvents: builtSong.bassEvents,
          onDrop: reason => recordPlayDrop(songDrops, reason),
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
      if (!builtSong) return;
      drawReplayOverlay(ctx, scheduler, builtSong, isMusicEnabled(), art as ReplayPanelArt | undefined);
    },

    touchClear(x: number, y: number): boolean {
      if (!builtSong) return false;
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
      pauseBgm();
      player.setDronePad(false);
      player.stopAll();
    },

    onAudioResume() {
      player.resumeContext();
      snapAnchorSec = null;
      applyDelay();
      applyDrone();
      applyBgm();
    },
  };

  return mod;
}
