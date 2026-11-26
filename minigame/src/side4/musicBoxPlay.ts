// M3.4f / M3.4g Chunk 33: Level 403 "音乐盒" Muse-aligned realtime controller.
// Default Muse Mode M (fixed per-cloud pentatonic color/degree, 3-segment octaves 4/5/6 up to A6),
// 116 BPM 16th-note snap, dotted-8th DelayNode + multi-tap reverb, C3 tonic drone (-18 dB),
// per-layer C3 root pluck (-15 dB short), <= 40 ms on-beat reward (+3 dB + upper pentatonic 3rd -6 dB),
// vanish short+click, spring 4-note arpeggio tracking bounce height, same-cloud anti-noise, and muted BGM default.
import {
  BLINK_TICKS, JUMP, LAND_BASE, MARKER, OBJECT, OBJECT_BOX_PIXELS, ORIGINAL_WIDTH,
  PLATFORM_OFFSET, SPRING_PRESSED_TICKS, TAKEOFF_SPEED_FRAMES, VANISH_TICKS, VIEW,
} from "../core/constants.ts";
import type { StageObject, World, WorldMod, WorldSound } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import {
  ACCENT_DB, assignMuseCloudDegrees, buildMusicBoxSong, buildPhraseCardPreviewSong,
  buildSongFromPhraseCards, capturePhraseCard, colorForMusicBoxRow, computeMusicBoxSnap,
  createDefaultMusicBoxSettings, createPlayDropCounts, CUSTOM_BGM_MAX_BYTES,
  degreeForMidiInProfile, describeMusicBoxPitch, FIXED_REGISTER_OCTAVE_LAYER, getMoodMusicProfile,
  instrumentForLevel, isMusicBoxOnBeat, MOOD_MUSIC_PROFILE, moodIdForLegacyLevel, MUSIC_BOX_DELAY_FEEDBACK,
  MUSIC_BOX_DELAY_WET_DB, MUSIC_BOX_DRONE_DB, MUSIC_BOX_LAYER_ROOT_DB,
  MUSIC_BOX_LAYER_ROOT_DURATION_SEC, MUSIC_BOX_LIVE_MASTER_DB,
  MUSIC_BOX_SONG_ENDING_DELAY_FEEDBACK, MUSIC_BOX_SONG_ENDING_DELAY_WET_DB,
  MUSIC_BOX_SONG_MASTER_DB, MUSIC_BOX_SPRING_STAGGER_SEC, MUSIC_BOX_THIRD_DB, MUSIC_BOX_VANISH_DB,
  MUSIC_BOX_VANISH_DURATION_SEC, MUSIC_BOX_VANISH_FADE_SEC, MUSIC_BOX_VANISH_ONBEAT_FADE_SEC,
  museColorForDegree, museColorForMidi, NEUTRAL_CLOUD_COLOR, PHRASE_CAPTURE_CHIME_DB,
  PHRASE_CAPTURE_CHIME_DURATION_SEC, PHRASE_CAPTURE_CHIME_FADE_SEC, profileSolfegeForMidi,
  recordPlayDrop, reorderPhraseCards as reorderPhraseCardList, ReplayScheduler,
  resolveMusicBoxPitch, resolveMusicBoxRepeat, resolveProfileHarmony, resolveSpringArpeggio,
  serializeCustomBgm, serializeCustomBgmFromCards, stageNameForLevel,
} from "../music/index.ts";
import type {
  BuiltMusicBoxSong, CloudMusicPlayer, CloudSongMoodId, LevelMusicProfile, MusicBoxBgmMode,
  MusicBoxCloudKind, MusicBoxIvBassMode, MusicBoxOctaveCap, MusicBoxPitchMode,
  MusicBoxRecordedNote, MusicBoxSettings, MusicBoxSnapMode, MusicHost, PhraseCard,
  PlayDropCounts, PlayNoteOptions, ReplayPanelArt, SerializedCustomBgm,
} from "../music/index.ts";
import { getCustomBgmFallbackCount } from "./customBgm.ts";
import { loadLastCloudSongMood, MoodPickerUi, saveLastCloudSongMood } from "./moodPicker.ts";
import { MusicBoxClearUi } from "./musicBoxClearUi.ts";
import type { MusicBoxClearUiSnapshot } from "./musicBoxClearUi.ts";
import { MusicBoxDebugPanel } from "./musicBoxPanel.ts";
import type { MusicBoxDebugSnapshot } from "./musicBoxPanel.ts";
import { SummitTransitionController } from "./summitTransition.ts";
import type { SummitCloudNode, SummitTransitionSnapshot } from "./summitTransition.ts";

const RECENT_NOTES_MAX = 8;
// M3.5b Chunk 47b: Floating solfege popup constants copied from legacy 402 songPlay.ts. TODO(verify)
const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;
const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
export const POPUP_LIFE_TICKS = 22;
export const POPUP_RISE_PX = 44;
/** M3.6 Chunk 57: ~0.5 s fall-out respawn delay (8 ticks × 60 ms = 480 ms). TODO(verify) */
export const CLOUD_SONG_RESPAWN_DELAY_TICKS = 8;
/** M3.6 Chunk 57: brief respawn invincibility reusing mainline BLINK_TICKS (50 ticks). TODO(verify) */
export const CLOUD_SONG_RESPAWN_BLINK_TICKS = BLINK_TICKS;
/** M3.6 Chunk 57: camera framing line when respawning onto a lower cloud. TODO(verify) */
export const CLOUD_SONG_RESPAWN_CAMERA_LINE = 0.78;
/** M3.6 Chunk 57: world units per meter for HUD height progress (matches endless 10 units = 1 m). TODO(verify) */
export const CLOUD_SONG_UNITS_PER_METER = 10;

export const CLOUD_SONG_HUD_UI = {
  barH: 76,
  heightX: 246,
  heightTextY: 34,
  progressBar: { x: 156, y: 56, w: 180, h: 7 },
  notesX: 468,
  notesTextY: 38,
} as const;

export interface SolfegePopup {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
  age: number;
}

/** M3.5b Chunk 47 + M3.6 Chunk 57: Cloud Song strips main cloud/jump SFX so clouds emit only musical notes (keeps hurt/clear/etc.). TODO(verify) */
function stripCloudSfx(sounds: WorldSound[]) {
  for (let i = sounds.length - 1; i >= 0; i--) {
    const s = sounds[i];
    if (s === "jump" || s === "spring" || s === "double_jump" || s === "vanish") {
      sounds.splice(i, 1);
    }
  }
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

export interface MusicBoxLevelMeta {
  readonly mode?: "musicbox";
  readonly startY?: number;
  readonly goalY?: number;
  readonly mainPathRows?: readonly number[];
  readonly climbRows?: readonly (readonly number[])[];
  readonly cloudDegrees?: readonly number[];
  /** M3.6b Chunk 62: row indices of glowing solo phrase clouds. TODO(verify) */
  readonly phraseCloudRows?: readonly number[];
  /** M3.6b Chunk 63: row indices of solo mood clouds. TODO(verify) */
  readonly moodCloudRows?: readonly number[];
  readonly sections?: {
    readonly widePlatformRows?: readonly number[];
    readonly vanishChainRows?: readonly number[];
    readonly springChainRows?: readonly number[];
  };
}

export interface MusicBoxStats {
  totalNotes: number;
  onBeatCount: number;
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
  readonly stageName: string;
  readonly instrumentName: string;
  readonly sampleDir: string;
  readonly moodId: CloudSongMoodId;
  readonly profile: LevelMusicProfile;
  readonly moodPicker: MoodPickerUi;
  readonly transition: SummitTransitionController;
  readonly showDevTools: boolean;
  readonly settings: MusicBoxSettings;
  readonly panel: MusicBoxDebugPanel;
  readonly clearUi: MusicBoxClearUi;
  readonly scheduler: ReplayScheduler;
  readonly cloudDegrees: ReadonlyMap<number, number>;
  readonly phraseCloudRows: ReadonlySet<number>;
  readonly moodCloudRows: ReadonlySet<number>;
  readonly phraseCards: readonly PhraseCard[];
  readonly recordedNotes: readonly MusicBoxRecordedNote[];
  readonly recordedPath: readonly SummitCloudNode[];
  readonly recentNotes: readonly MusicBoxRecordedNote[];
  readonly popups: readonly SolfegePopup[];
  readonly stats: Readonly<MusicBoxStats>;
  readonly liveDrops: Readonly<PlayDropCounts>;
  readonly songDrops: Readonly<PlayDropCounts>;
  getRespawnState(): { readonly pendingTicks: number; readonly respawnCount: number; readonly historyLength: number };
  getTransitionSnapshot(): SummitTransitionSnapshot;
  getBuiltSong(): BuiltMusicBoxSong | null;
  getActiveDisplaySong(): BuiltMusicBoxSong | null;
  getDebugPanelSnapshot(): MusicBoxDebugSnapshot;
  getClearUiSnapshot(): MusicBoxClearUiSnapshot;
  auditionPhraseCard(cardIndex: number): boolean;
  reorderPhraseCards(fromIndex: number, toIndex: number): void;
  selectMood(moodId: CloudSongMoodId): void;
  setPitchMode(mode: MusicBoxPitchMode): void;
  setOctaveCap(cap: MusicBoxOctaveCap): void;
  setSnapMode(mode: MusicBoxSnapMode): void;
  setBgmMode(mode: MusicBoxBgmMode): void;
  setDroneEnabled(enabled: boolean): void;
  setEchoEnabled(enabled: boolean): void;
  setIvBassMode(mode: MusicBoxIvBassMode): void;
  disposeBgm(): void;
}

// In-memory only (DEV_SPEC M3.4f Chunk 30 #4: never persisted to storage).
const sessionSettings: MusicBoxSettings = createDefaultMusicBoxSettings();

export function resetMusicBoxSessionSettings() {
  Object.assign(sessionSettings, createDefaultMusicBoxSettings());
}

export interface MusicBoxBgmHooks {
  readonly hasCustomBgm?: () => boolean;
  readonly onSaveCustomBgm?: (record: SerializedCustomBgm) => void;
  readonly openMoodPicker?: boolean;
  readonly moodId?: CloudSongMoodId;
  readonly onRetry?: () => void;
  readonly onExit?: () => void;
}

export function createMusicBoxPlayMod(
  world: World,
  level: SideLevel,
  player: CloudMusicPlayer,
  _isMusicEnabled?: () => boolean,
  showDevTools = false,
  _host?: MusicHost,
  bgmHooks?: MusicBoxBgmHooks,
): MusicBoxPlayController {
  const openPicker = Boolean(bgmHooks?.openMoodPicker);
  let activeMoodId: CloudSongMoodId = bgmHooks?.moodId
    ?? (openPicker ? loadLastCloudSongMood() : moodIdForLegacyLevel(level.id));
  let activeProfile: LevelMusicProfile = getMoodMusicProfile(activeMoodId);
  const moodPicker = new MoodPickerUi(openPicker, activeMoodId);
  const meta = (level.side4 ?? {}) as MusicBoxLevelMeta;
  const fallbackBounds = extractLevelVerticalBounds(level.rows);
  const startY = meta.startY ?? fallbackBounds.startY;
  const goalY = meta.goalY ?? fallbackBounds.goalY;
  // M3.6 Chunk 58: prefer generator-written cloudDegrees in level data; fall back to row hash only for synthetic test levels.
  const cloudDegrees = new Map<number, number>();
  if (Array.isArray(meta.cloudDegrees) && meta.cloudDegrees.length === level.rows.length) {
    for (let i = 0; i < meta.cloudDegrees.length; i++) {
      const deg = meta.cloudDegrees[i];
      if (typeof deg === "number" && deg >= 0 && deg <= 4) cloudDegrees.set(i, deg);
    }
  } else {
    for (const [rowIdx, deg] of assignMuseCloudDegrees(level.rows)) {
      cloudDegrees.set(rowIdx, deg);
    }
  }

  const phraseCloudRows = new Set<number>(meta.phraseCloudRows ?? []);
  const collectedPhraseRows = new Set<number>();
  const moodCloudRows = new Set<number>(meta.moodCloudRows ?? []);
  const triggeredMoodRows = new Set<number>();
  let phraseCards: PhraseCard[] = [];
  let lastCaptureNoteIndex = 0;

  const objectToRowIndex = new WeakMap<StageObject, number>();
  const syncObjectMap = (w: World) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);
  // M3.5c Chunk 50: disable 50-star extra life (no extra life, no extra_life SFX, no flash) in Cloud Song without editing core/constants.
  world.extraLifeAwarded = true;

  player.setRecorder(null);

  const settings: MusicBoxSettings = sessionSettings;
  const panel = new MusicBoxDebugPanel(showDevTools);
  const clearUi = new MusicBoxClearUi();
  const transition = new SummitTransitionController();
  const scheduler = new ReplayScheduler(player);
  const recordedNotes: MusicBoxRecordedNote[] = [];
  const recordedPath: SummitCloudNode[] = [];
  const recentNotes: MusicBoxRecordedNote[] = [];
  const popups: SolfegePopup[] = [];
  const landedCloudHistory: StageObject[] = [];
  const checkpointLengths = new Map<number, number>();
  const stats: MusicBoxStats = {
    totalNotes: 0,
    onBeatCount: 0,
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
  let activePreviewSong: BuiltMusicBoxSong | null = null;
  let snapAnchorSec: number | null = null;
  let lastCloudObj: StageObject | null = null;
  let sameCloudStreak = 0;
  let highestLandedY = Infinity;
  let respawnTicks = 0;
  let respawnCount = 0;

  const findRespawnTarget = (w: World): StageObject | null => {
    for (let i = landedCloudHistory.length - 1; i >= 0; i--) {
      const candidate = landedCloudHistory[i];
      if (candidate.type === OBJECT.vanish) {
        if (candidate.vanish === 0 && !candidate.consumed) return candidate;
        continue;
      }
      return candidate;
    }
    return w.objects.find(o => o.type === OBJECT.platform && o.param === MARKER.start)
      ?? w.objects.find(o => o.type === OBJECT.platform)
      ?? null;
  };

  const performCloudRespawn = (w: World) => {
    const target = findRespawnTarget(w);
    if (!target) return;
    target.consumed = false;
    for (const o of w.objects) {
      if (o.consumed && o.y <= target.y + 40 && o.type !== OBJECT.vanish) {
        o.consumed = false;
      }
    }
    const boxPx = OBJECT_BOX_PIXELS[target.type] ?? OBJECT_BOX_PIXELS[OBJECT.platform];
    const width = Math.trunc(boxPx[0] * VIEW / ORIGINAL_WIDTH);
    const p = w.player;
    p.x = p.px = target.x + Math.floor(width / 2);
    p.y = p.py = target.y + PLATFORM_OFFSET + LAND_BASE;
    p.vx = p.coast = 0;
    p.state = "rise";
    p.vy = JUMP.rise;
    p.age = 0;
    p.extraJumps = 0;
    p.jumpBuffer = null;
    p.heldGravity = TAKEOFF_SPEED_FRAMES - 1;
    p.landed = false;
    p.previouslyLanded = false;
    p.blink = CLOUD_SONG_RESPAWN_BLINK_TICKS;
    const desiredCam = Math.max(w.cameraTop, target.y - VIEW * CLOUD_SONG_RESPAWN_CAMERA_LINE);
    if (desiredCam > w.camera) {
      w.camera = w.previousCamera = desiredCam;
    }
    respawnCount++;
  };

  // M3.5 Chunk 40: Fixed BGM mp3 files removed; Cloud Song stages never play fixed BGM.
  const applyBgm = () => {};
  const pauseBgm = () => {};
  const disposeBgm = () => {};

  const applyDelay = () => {
    player.setDelayEffect({
      enabled: settings.echoEnabled,
      delaySec: activeProfile.delaySec,
      feedback: MUSIC_BOX_DELAY_FEEDBACK,
      wetDb: MUSIC_BOX_DELAY_WET_DB,
    });
  };

  const applyDrone = () => {
    if (moodPicker.open) {
      player.setDronePad(false);
      return;
    }
    player.setDronePad(settings.droneEnabled, activeProfile.droneMidis, MUSIC_BOX_DRONE_DB);
  };

  const pushRecordedNote = (entry: MusicBoxRecordedNote) => {
    recordedNotes.push(entry);
    recentNotes.push(entry);
    if (recentNotes.length > RECENT_NOTES_MAX) recentNotes.shift();
    stats.totalNotes++;
  };

  const pushPopup = (midi: number, obj: StageObject) => {
    popups.push({
      text: profileSolfegeForMidi(midi, activeProfile),
      x: obj.x + 12,
      y: obj.y - 4,
      color: museColorForMidi(midi, activeProfile).hex,
      age: 0,
    });
  };

  // M3.5b Chunk 46: always restore live master loudness & Muse audio switches on attach (never inherit -12 dB from custom BGM).
  player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
  applyDelay();
  applyDrone();
  applyBgm();

  const applySelectedMood = (moodId: CloudSongMoodId, persist = true) => {
    activeMoodId = moodId;
    activeProfile = getMoodMusicProfile(moodId);
    moodPicker.highlighted = moodId;
    moodPicker.open = false;
    if (persist) saveLastCloudSongMood(moodId);
    snapAnchorSec = null;
    player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
    applyDelay();
    applyDrone();
  };

  const rebuildFinalSong = (): BuiltMusicBoxSong => {
    const octaveCap = settings.pitchMode === "M" ? settings.octaveCap : "C6";
    if (phraseCards.length > 0) {
      return buildSongFromPhraseCards(phraseCards, {
        ivBassMode: settings.ivBassMode,
        octaveCap,
      });
    }
    return buildMusicBoxSong(recordedNotes, {
      ivBassMode: settings.ivBassMode,
      octaveCap,
      profile: activeProfile,
    });
  };

  const startSongPlayback = (song: BuiltMusicBoxSong, delaySec: number) => {
    player.setDelayEffect({
      enabled: true,
      delaySec,
      feedback: MUSIC_BOX_SONG_ENDING_DELAY_FEEDBACK,
      wetDb: MUSIC_BOX_SONG_ENDING_DELAY_WET_DB,
    });
    scheduler.start(song.notes, song.totalSec, {
      fadeInSec: song.fadeInSec,
      bassEvents: song.bassEvents,
      padEvents: song.padEvents,
      onDrop: reason => recordPlayDrop(songDrops, reason),
    });
  };

  const auditionPhraseCard = (cardIndex: number): boolean => {
    const card = phraseCards[cardIndex];
    if (!card || card.notes.length === 0) return false;
    const octaveCap = settings.pitchMode === "M" ? settings.octaveCap : "C6";
    const cardProfile = MOOD_MUSIC_PROFILE[card.moodId];
    activePreviewSong = buildPhraseCardPreviewSong(card, {
      ivBassMode: settings.ivBassMode,
      octaveCap,
    });
    clearUi.auditioningCardIndex = cardIndex;
    startSongPlayback(activePreviewSong, cardProfile.delaySec);
    return true;
  };

  const reorderPhraseCards = (fromIndex: number, toIndex: number) => {
    phraseCards = reorderPhraseCardList(phraseCards, fromIndex, toIndex);
    activePreviewSong = null;
    builtSong = rebuildFinalSong();
  };

  const makeClearUiActions = () => ({
    playSong: () => {
      activePreviewSong = null;
      clearUi.auditioningCardIndex = null;
      if (!builtSong) builtSong = rebuildFinalSong();
      const leadMood = phraseCards.length > 0 ? phraseCards[0].moodId : activeMoodId;
      startSongPlayback(builtSong, MOOD_MUSIC_PROFILE[leadMood].delaySec);
    },
    hasCustomBgm: () => Boolean(bgmHooks?.hasCustomBgm?.()),
    saveAsBgm: () => {
      if (!bgmHooks?.onSaveCustomBgm) return false;
      if (phraseCards.length > 0) {
        bgmHooks.onSaveCustomBgm(serializeCustomBgmFromCards(phraseCards, level.id, Date.now(), CUSTOM_BGM_MAX_BYTES));
        return true;
      }
      if (recordedNotes.length === 0) return false;
      bgmHooks.onSaveCustomBgm(serializeCustomBgm(recordedNotes, level.id, Date.now(), CUSTOM_BGM_MAX_BYTES, activeMoodId));
      return true;
    },
    retryStage: () => {
      saveLastCloudSongMood(activeMoodId);
      mod.onAudioStop?.();
      bgmHooks?.onRetry?.();
    },
    goBack: () => {
      mod.onAudioStop?.();
      bgmHooks?.onExit?.();
    },
    auditionCard: (cardIndex: number) => {
      auditionPhraseCard(cardIndex);
    },
    reorderCard: (fromIndex: number, toIndex: number) => {
      reorderPhraseCards(fromIndex, toIndex);
    },
    onCardsReordered: () => {
      activePreviewSong = null;
      clearUi.auditioningCardIndex = null;
      builtSong = rebuildFinalSong();
    },
  });

  const stageInstrument = instrumentForLevel(level.id);
  const stageName = stageNameForLevel(level.id);

  const mod: MusicBoxPlayController = {
    levelId: level.id,
    stageName,
    instrumentName: stageInstrument.name,
    sampleDir: player.sampleDir,
    get moodId() { return activeMoodId; },
    get profile() { return activeProfile; },
    moodPicker,
    transition,
    showDevTools,
    noTimer: true,
    noEconomy: true,
    customClear: true,
    customTransition: true,
    isFrozen: () => moodPicker.open,
    hidePause: () => moodPicker.open || transition.active,
    settings,
    panel,
    clearUi,
    scheduler,
    cloudDegrees,
    phraseCloudRows,
    moodCloudRows,
    get phraseCards() { return phraseCards; },
    recordedNotes,
    recordedPath,
    recentNotes,
    popups,
    stats,
    liveDrops,
    songDrops,
    getRespawnState: () => ({ pendingTicks: respawnTicks, respawnCount, historyLength: landedCloudHistory.length }),
    getTransitionSnapshot: () => transition.snapshot(),
    getBuiltSong: () => builtSong,
    getActiveDisplaySong: () => activePreviewSong ?? builtSong,
    getDebugPanelSnapshot: () => panel.snapshot(settings, stats, recentNotes, liveDrops, songDrops, getCustomBgmFallbackCount()),
    getClearUiSnapshot: () => clearUi.snapshot(activePreviewSong ?? builtSong, scheduler),
    auditionPhraseCard,
    reorderPhraseCards,

    selectMood(moodId: CloudSongMoodId) {
      applySelectedMood(moodId);
    },

    setPitchMode(mode: MusicBoxPitchMode) {
      settings.pitchMode = mode;
    },

    setOctaveCap(cap: MusicBoxOctaveCap) {
      settings.octaveCap = cap;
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

    setIvBassMode(mode: MusicBoxIvBassMode) {
      settings.ivBassMode = mode;
    },

    disposeBgm,

    onLand(w: World, obj: StageObject) {
      const profile = activeProfile;
      const rowIndex = objectToRowIndex.get(obj) ?? 0;

      // M3.6b Chunk 62: Phrase cloud (glowing solo row) — never records a note; captures last <= 8 notes into a PhraseCard with 1 chime.
      if (phraseCloudRows.has(rowIndex)) {
        stripCloudSfx(w.sounds);
        if (landedCloudHistory[landedCloudHistory.length - 1] !== obj) {
          landedCloudHistory.push(obj);
        }
        if (!collectedPhraseRows.has(rowIndex)) {
          const captured = capturePhraseCard(recordedNotes, lastCaptureNoteIndex, phraseCards.length + 1, activeMoodId);
          if (captured) {
            phraseCards.push(captured);
            lastCaptureNoteIndex = recordedNotes.length;
            collectedPhraseRows.add(rowIndex);
            playLiveNote({
              midi: profile.endingChord[profile.endingChord.length - 1],
              db: PHRASE_CAPTURE_CHIME_DB,
              whenSec: player.mode === "webaudio" ? player.currentTime : undefined,
              durationSec: PHRASE_CAPTURE_CHIME_DURATION_SEC,
              fadeOutSec: PHRASE_CAPTURE_CHIME_FADE_SEC,
              reverb: true,
            });
          }
        }
        return;
      }

      // M3.6b Chunk 63: Mood cloud (iridescent solo row) — never records a note; freezes world & opens mid-run mood picker.
      if (moodCloudRows.has(rowIndex)) {
        stripCloudSfx(w.sounds);
        if (landedCloudHistory[landedCloudHistory.length - 1] !== obj) {
          landedCloudHistory.push(obj);
        }
        if (!triggeredMoodRows.has(rowIndex)) {
          triggeredMoodRows.add(rowIndex);
          moodPicker.openMidRun(activeMoodId);
          applyDrone();
        }
        return;
      }

      const cloudKind: MusicBoxCloudKind = obj.type === OBJECT.vanish
        ? "vanish"
        : obj.type === OBJECT.spring
          ? "spring"
          : "normal";

      if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
        if (!checkpointLengths.has(obj.param)) checkpointLengths.set(obj.param, recordedNotes.length);
      }
      if (landedCloudHistory[landedCloudHistory.length - 1] !== obj) {
        landedCloudHistory.push(obj);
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

      const cap: MusicBoxOctaveCap = settings.pitchMode === "M" ? settings.octaveCap : "C6";
      const baseMidi = resolveMusicBoxPitch({
        mode: settings.pitchMode,
        x: w.player.x,
        y: obj.y,
        rowIndex,
        startY,
        goalY,
        viewWidth: VIEW,
        octaveCap: cap,
        fixedDegree: cloudDegrees.get(rowIndex),
        profile,
      });

      const repeat = resolveMusicBoxRepeat(baseMidi, sameCloudStreak, cap, profile);
      const heightUnits = Math.max(0, Math.round(startY - obj.y));
      // M3.6d Chunk 65: height no longer selects octave layer; write fixed compatibility value.
      const octaveLayer = FIXED_REGISTER_OCTAVE_LAYER;

      const now = player.currentTime;
      const wasAnchored = snapAnchorSec !== null;
      if (snapAnchorSec === null) snapAnchorSec = now;
      const onBeat = player.mode === "webaudio" && wasAnchored && isMusicBoxOnBeat(now, snapAnchorSec, profile.bpm);
      if (onBeat) stats.onBeatCount++;

      const snap = player.mode === "webaudio"
        ? computeMusicBoxSnap(now, snapAnchorSec, settings.snapMode, profile.bpm)
        : { whenSec: now, delaySec: 0, gridSec: 0 };

      // M3.5b Chunk 46–47: Cloud Song clouds emit only musical notes; strip jump/spring/double_jump/vanish SFX.
      stripCloudSfx(w.sounds);

      // Per-layer root pluck (M3.5d Chunk 52 #2): tonic root pluck on each new highest cloud row.
      if (obj.y < highestLandedY - 1) {
        highestLandedY = obj.y;
        if (player.mode === "webaudio") {
          player.playNote({
            midi: profile.layerRootMidi,
            db: MUSIC_BOX_LAYER_ROOT_DB,
            whenSec: snap.whenSec,
            accompaniment: true,
            durationSec: MUSIC_BOX_LAYER_ROOT_DURATION_SEC,
            fadeOutSec: 0.08,
          });
        }
      }

      const useLongReverb = settings.echoEnabled;
      const onBeatBoost = onBeat ? ACCENT_DB : 0;

      if (cloudKind === "spring") {
        // Spring cloud: rapid ascending 4-note pentatonic arpeggio starting at the mood's register pitch (no height-segment apex).
        const arpMidis = resolveSpringArpeggio(repeat.midi, cap, undefined, profile);
        if (arpMidis.length > 0) {
          pushPopup(arpMidis[0], obj);
          recordedPath.push({
            x: obj.x + 12,
            y: obj.y + 4,
            midi: arpMidis[0],
            color: museColorForMidi(arpMidis[0], profile).hex,
            cloudKind: "spring",
          });
        }
        for (let i = 0; i < arpMidis.length; i++) {
          const midi = arpMidis[i];
          const noteWhen = snap.whenSec + i * MUSIC_BOX_SPRING_STAGGER_SEC;
          const db = repeat.dbDelta + (i === 0 ? onBeatBoost : 0);
          playLiveNote({
            midi,
            db,
            whenSec: player.mode === "webaudio" ? noteWhen : undefined,
            reverb: useLongReverb,
          });
          if (i === 0 && onBeat) {
            player.playNote({
              midi: resolveProfileHarmony(midi, profile, profile.chords[0], cap),
              db: repeat.dbDelta + MUSIC_BOX_THIRD_DB,
              whenSec: player.mode === "webaudio" ? noteWhen : undefined,
              reverb: useLongReverb,
            });
          }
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
            onBeat: i === 0 ? onBeat : false,
            degree: degreeForMidiInProfile(midi, profile),
            octaveLayer,
            moodId: activeMoodId,
          });
        }
        return;
      }

      if (cloudKind === "vanish") {
        // Vanishing cloud: same pitch, shorter, softer (-6 dB), plus shatter "嗒" click.
        pushPopup(repeat.midi, obj);
        recordedPath.push({
          x: obj.x + 12,
          y: obj.y + 4,
          midi: repeat.midi,
          color: museColorForMidi(repeat.midi, profile).hex,
          cloudKind: "vanish",
        });
        const db = MUSIC_BOX_VANISH_DB + repeat.dbDelta + onBeatBoost;
        playLiveNote({
          midi: repeat.midi,
          db,
          whenSec: player.mode === "webaudio" ? snap.whenSec : undefined,
          durationSec: MUSIC_BOX_VANISH_DURATION_SEC,
          fadeOutSec: onBeat ? MUSIC_BOX_VANISH_ONBEAT_FADE_SEC : MUSIC_BOX_VANISH_FADE_SEC,
          reverb: useLongReverb,
        });
        if (onBeat) {
          player.playNote({
            midi: resolveProfileHarmony(repeat.midi, profile, profile.chords[0], cap),
            db: MUSIC_BOX_VANISH_DB + repeat.dbDelta + MUSIC_BOX_THIRD_DB,
            whenSec: player.mode === "webaudio" ? snap.whenSec : undefined,
            durationSec: MUSIC_BOX_VANISH_DURATION_SEC,
            fadeOutSec: MUSIC_BOX_VANISH_ONBEAT_FADE_SEC,
            reverb: useLongReverb,
          });
        }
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
          onBeat,
          degree: degreeForMidiInProfile(repeat.midi, profile),
          octaveLayer,
          moodId: activeMoodId,
        });
        return;
      }

      // Normal cloud: single note, 0 dB + anti-noise + on-beat reward (+3 dB + upper pentatonic 3rd -6 dB).
      pushPopup(repeat.midi, obj);
      recordedPath.push({
        x: obj.x + 12,
        y: obj.y + 4,
        midi: repeat.midi,
        color: museColorForMidi(repeat.midi, profile).hex,
        cloudKind: "normal",
      });
      playLiveNote({
        midi: repeat.midi,
        db: repeat.dbDelta + onBeatBoost,
        whenSec: player.mode === "webaudio" ? snap.whenSec : undefined,
        reverb: useLongReverb || onBeat,
      });
      if (onBeat) {
        player.playNote({
          midi: resolveProfileHarmony(repeat.midi, profile, profile.chords[0], cap),
          db: repeat.dbDelta + MUSIC_BOX_THIRD_DB,
          whenSec: player.mode === "webaudio" ? snap.whenSec : undefined,
          reverb: useLongReverb || true,
        });
      }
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
        onBeat,
        degree: degreeForMidiInProfile(repeat.midi, profile),
        octaveLayer,
        moodId: activeMoodId,
      });
    },

    onFallOut(w: World): boolean {
      if (respawnTicks === 0) {
        respawnTicks = CLOUD_SONG_RESPAWN_DELAY_TICKS;
        const p = w.player;
        p.state = "standing";
        p.vx = 0;
        p.vy = 0;
        p.coast = 0;
        p.jumpBuffer = null;
      }
      return true;
    },

    stepBefore(w: World) {
      for (let i = popups.length - 1; i >= 0; i--) {
        if (++popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }
      if (respawnTicks > 0) {
        const p = w.player;
        p.state = "standing";
        p.vx = 0;
        p.vy = 0;
        p.coast = 0;
        p.jumpBuffer = null;
        if (--respawnTicks === 0) {
          performCloudRespawn(w);
        }
      }
    },

    stepAfter(w: World) {
      stripCloudSfx(w.sounds);
      if (w.result === "finishing" && !transition.active && !transition.finished) {
        // Replace mainline clear fanfare with musical staff-line summit transition (M3.6 Chunk 60).
        const clearIdx = w.sounds.indexOf("clear");
        if (clearIdx >= 0) w.sounds.splice(clearIdx, 1);
        transition.start(recordedPath, activeProfile, startY, goalY, player);
      }
    },

    stepTransition(w: World, elapsedMs: number) {
      if (!transition.active && !transition.finished && w.result === "finishing") {
        transition.start(recordedPath, activeProfile, startY, goalY, player);
      }
      transition.step(w, elapsedMs, player);
    },

    skipTransition(w: World) {
      if (!transition.active && !transition.finished && w.result === "finishing") {
        transition.start(recordedPath, activeProfile, startY, goalY, player);
      }
      transition.skip(w, player);
    },

    drawOverlay(ctx: CanvasRenderingContext2D, _art: unknown, w: Readonly<World>) {
      if (transition.active) {
        transition.draw(ctx, w);
      }
    },

    drawFront(ctx: CanvasRenderingContext2D, _art: unknown, _w: Readonly<World>, camera: number) {
      if (transition.active || popups.length === 0) return;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 28px sans-serif";
      for (const p of popups) {
        const t = p.age / POPUP_LIFE_TICKS;
        const sx = p.x * SX;
        const sy = (p.y - camera) * SY - t * POPUP_RISE_PX;
        ctx.globalAlpha = Math.max(0, 1 - t * t);
        ctx.fillStyle = "#171c44";
        ctx.fillText(p.text, sx + 2, sy + 2);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, sx, sy);
      }
      ctx.restore();
    },

    drawCloud(ctx: CanvasRenderingContext2D, art: unknown, obj: StageObject, x: number, y: number): boolean {
      const spriteArt = art as ArtworkSpriteLike;
      const rowIndex = objectToRowIndex.get(obj) ?? 0;

      // M3.6b Chunk 62: Glowing golden solo phrase cloud (visually distinct from pentatonic clouds). TODO(verify)
      if (phraseCloudRows.has(rowIndex)) {
        const collected = collectedPhraseRows.has(rowIndex);
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, collected ? 44 : 56, 0, Math.PI * 2);
        ctx.fillStyle = collected ? "rgba(255, 224, 120, 0.18)" : "rgba(255, 214, 72, 0.34)";
        ctx.fill();
        ctx.restore();
        const tint: readonly [number, number, number] = collected ? [255, 240, 178] : [255, 218, 92];
        spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, tint);
        ctx.save();
        ctx.fillStyle = collected ? "#8a7230" : "#5c3d00";
        ctx.font = "bold 20px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(collected ? "✓" : "♪", x, y - 2);
        ctx.restore();
        return true;
      }

      // M3.6b Chunk 63: Iridescent solo mood cloud (distinct from both pentatonic clouds & golden phrase clouds). TODO(verify)
      if (moodCloudRows.has(rowIndex)) {
        const used = triggeredMoodRows.has(rowIndex);
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, used ? 44 : 58, 0, Math.PI * 2);
        ctx.fillStyle = used ? "rgba(139, 102, 217, 0.16)" : "rgba(139, 102, 217, 0.28)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, used ? 34 : 44, 0, Math.PI * 2);
        ctx.fillStyle = used ? "rgba(77, 174, 242, 0.14)" : "rgba(77, 174, 242, 0.24)";
        ctx.fill();
        ctx.restore();
        const tint: readonly [number, number, number] = used ? [216, 206, 248] : [172, 148, 255];
        spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, tint);
        // Three mini mood dots (morning / rainy / starry) for instant visual recognition
        const dotColors = [MOOD_MUSIC_PROFILE.morning.moodColor, MOOD_MUSIC_PROFILE.rainy.moodColor, MOOD_MUSIC_PROFILE.starry.moodColor];
        ctx.save();
        for (let i = 0; i < dotColors.length; i++) {
          ctx.beginPath();
          ctx.arc(x + (i - 1) * 14, y - 2, 5, 0, Math.PI * 2);
          ctx.fillStyle = dotColors[i];
          ctx.fill();
        }
        ctx.restore();
        return true;
      }

      if (obj.type === OBJECT.vanish) {
        if (settings.pitchMode !== "M") return false;
        const deg = cloudDegrees.get(rowIndex) ?? 0;
        const visual = museColorForDegree(deg);
        const frame = obj.vanish ? `plat_vanish_${VANISH_TICKS - obj.vanish}` : "plat_vanish";
        ctx.save();
        ctx.globalAlpha = obj.vanish > 0 ? 0.35 : 0.72;
        spriteArt.sprite(ctx, frame, x, y, undefined, undefined, visual.rgb);
        ctx.restore();
        return true;
      }

      if (obj.type === OBJECT.spring) {
        if (settings.pitchMode !== "M") return false;
        const deg = cloudDegrees.get(rowIndex) ?? 0;
        const visual = museColorForDegree(deg);
        const frame = `plat_spring_${obj.pressed > 0 ? SPRING_PRESSED_TICKS - obj.pressed : 0}`;
        spriteArt.sprite(ctx, frame, x, y, undefined, undefined, visual.rgb);
        return true;
      }

      if (obj.type !== OBJECT.platform || obj.param === MARKER.goal) return false;

      if (settings.pitchMode === "M") {
        const deg = cloudDegrees.get(rowIndex) ?? 0;
        const visual = museColorForDegree(deg);
        spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, visual.rgb);
        return true;
      }
      if (settings.pitchMode === "C") {
        const visual = colorForMusicBoxRow(rowIndex, obj.y, startY, goalY);
        spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, visual.rgb);
        return true;
      }
      // Modes A & B keep neutral cloud coloring (not bound to pitch).
      spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, NEUTRAL_CLOUD_COLOR.rgb);
      return true;
    },

    drawCustomHud(ctx: CanvasRenderingContext2D, _art: unknown, w: Readonly<World>): boolean {
      if (moodPicker.open || transition.active) return true;
      const totalMeters = Math.max(1, Math.round((startY - goalY) / CLOUD_SONG_UNITS_PER_METER));
      const rawMeters = Math.round((startY - (w.player.y - LAND_BASE)) / CLOUD_SONG_UNITS_PER_METER);
      const currentMeters = Math.max(0, Math.min(totalMeters, rawMeters));
      const ratio = Math.max(0, Math.min(1, (startY - (w.player.y - LAND_BASE)) / Math.max(1, startY - goalY)));

      ctx.save();
      ctx.fillStyle = "rgba(255, 255, 255, 0.80)";
      ctx.fillRect(0, 0, DESIGN_WIDTH, CLOUD_SONG_HUD_UI.barH);

      ctx.fillStyle = "#171c44";
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${currentMeters} / ${totalMeters} 米`, CLOUD_SONG_HUD_UI.heightX, CLOUD_SONG_HUD_UI.heightTextY);

      const bar = CLOUD_SONG_HUD_UI.progressBar;
      ctx.fillStyle = "rgba(43, 53, 102, 0.16)";
      ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
      if (ratio > 0) {
        ctx.fillStyle = activeProfile.moodColor;
        ctx.fillRect(bar.x, bar.y, Math.max(bar.h, Math.round(bar.w * ratio)), bar.h);
      }

      ctx.fillStyle = "#171c44";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(`已录 ${recordedNotes.length} 音`, CLOUD_SONG_HUD_UI.notesX, CLOUD_SONG_HUD_UI.notesTextY);
      ctx.restore();
      return true;
    },

    drawHud(ctx: CanvasRenderingContext2D, art: unknown) {
      if (transition.active) return;
      if (moodPicker.open) {
        moodPicker.draw(ctx, art as ReplayPanelArt | undefined);
        return;
      }
      panel.draw(ctx, settings, stats, recentNotes, liveDrops, songDrops, getCustomBgmFallbackCount(), activeProfile.hasFChord);
    },

    touchPlay(x: number, y: number): boolean {
      if (moodPicker.open) {
        const res = moodPicker.touch(x, y);
        if (!res) return false;
        if (res.type === "select") {
          applySelectedMood(res.moodId, moodPicker.mode === "start");
          return true;
        }
        if (res.type === "keep") {
          moodPicker.open = false;
          applyDrone();
          return true;
        }
        if (res.type === "back") {
          moodPicker.open = false;
          mod.onAudioStop?.();
          bgmHooks?.onExit?.();
          return true;
        }
        return true;
      }
      return panel.touch(x, y, mod, activeProfile.hasFChord);
    },

    onReset(w: World) {
      syncObjectMap(w);
      w.extraLifeAwarded = true;
      popups.length = 0;
      landedCloudHistory.length = 0;
      recordedPath.length = 0;
      transition.reset();
      respawnTicks = 0;
      respawnCount = 0;
      snapAnchorSec = null;
      lastCloudObj = null;
      sameCloudStreak = 0;
      highestLandedY = Infinity;
      builtSong = null;
      activePreviewSong = null;
      phraseCards = [];
      collectedPhraseRows.clear();
      triggeredMoodRows.clear();
      lastCaptureNoteIndex = 0;
      clearUi.reset();
      scheduler.stop();
      const cpLen = w.checkpoint === MARKER.start ? undefined : checkpointLengths.get(w.checkpoint);
      if (cpLen !== undefined && recordedNotes.length > cpLen) {
        recordedNotes.length = cpLen;
      } else if (w.checkpoint === MARKER.start) {
        recordedNotes.length = 0;
        recentNotes.length = 0;
        stats.totalNotes = 0;
        stats.onBeatCount = 0;
        stats.springCount = 0;
        stats.vanishCount = 0;
        stats.maxSameCloudStreak = 0;
        Object.assign(liveDrops, createPlayDropCounts());
        Object.assign(songDrops, createPlayDropCounts());
      }
      player.stopAll();
      player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
      applyDelay();
      applyDrone();
      applyBgm();
    },

    onClear(_w: World) {
      pauseBgm();
      player.setDronePad(false);
      player.setMasterDb(MUSIC_BOX_SONG_MASTER_DB);
      clearUi.reset();
      activePreviewSong = null;
      Object.assign(songDrops, createPlayDropCounts());
      builtSong = rebuildFinalSong();
      const leadMood = phraseCards.length > 0 ? phraseCards[0].moodId : activeMoodId;
      startSongPlayback(builtSong, MOOD_MUSIC_PROFILE[leadMood].delaySec);
    },

    stepClear(elapsedMs: number) {
      clearUi.step(elapsedMs);
      scheduler.step(elapsedMs);
    },

    drawClear(ctx: CanvasRenderingContext2D, art: unknown) {
      const displaySong = activePreviewSong ?? builtSong;
      if (!displaySong) return;
      clearUi.draw(
        ctx,
        art as ReplayPanelArt | undefined,
        displaySong,
        scheduler,
        true,
        Boolean(bgmHooks?.hasCustomBgm?.()),
        {
          stageName: stageNameForLevel(level.id),
          moodName: activeProfile.moodName,
          moodColor: activeProfile.moodColor,
          recordedCount: recordedNotes.length,
        },
        phraseCards,
      );
    },

    touchClear(x: number, y: number): boolean {
      const displaySong = activePreviewSong ?? builtSong;
      if (!displaySong) return false;
      return clearUi.touch(x, y, displaySong, scheduler, makeClearUiActions(), phraseCards);
    },

    touchClearMove(x: number, y: number) {
      if (!builtSong || phraseCards.length === 0) return;
      clearUi.touchMove(x, y, phraseCards, makeClearUiActions());
    },

    touchClearEnd(x: number, y: number): boolean {
      if (!builtSong) return false;
      return clearUi.touchEnd(x, y, phraseCards, makeClearUiActions());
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
