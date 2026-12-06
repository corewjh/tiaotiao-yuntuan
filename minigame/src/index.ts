import { LEVELS } from "./core/levels.ts";
import { BOSS_ORDER } from "./core/boss/animation.ts";
import { selectCharacter, unlockAmen, unlockCharacter } from "./core/characterProgress.ts";
import { JOYSTICK, MAX_FRAME_STEPS, TICK_MS, VIEW } from "./core/constants.ts";
import { grantCrownMilestones } from "./core/crownMilestones.ts";
import { canPlayEndless, newEndlessBest, nextEndlessSeed } from "./core/endlessProgress.ts";
import { FINAL_LEVEL_ID, recordClear } from "./core/progress.ts";
import { buySide, bySideChapter, canEnterSide, isDevOnlySideStage, isSideLevel, nextSideLevel, recordSideClear,
  sideChapter, sideChapterForLevel, sideSky, sideStageIds } from "./core/sideChapters.ts";
import type { SideChapter } from "./core/sideChapters.ts";
import type { UpgradePerkId } from "./core/perks.ts";
import { fastForwardSettlement, takeNewFriendSound } from "./core/score.ts";
import { buyCharacter, buyCosmetic, buyShopItem, cosmeticPrice, equippedAppearance, equippedSkinFor, findCosmetic,
  migrateRemovedClouds, SHOP_ITEMS, spendShopItem, toggleCosmetic } from "./core/shop.ts";
import type { ShopItem } from "./core/shop.ts";
import { bankStars, localWalletDay, walletOnDay } from "./core/starWallet.ts";
import { FRIEND_LINES, advanceStory, beginStory, storiesBeforeLevel, storyAfterClear } from "./core/story.ts";
import type { StoryId, StoryPlayback } from "./core/story.ts";
import type { CharacterId, Difficulty, World } from "./core/types.ts";
import { createEndlessWorld, createWorld, enemyTierForWorld, isWorldFrozen } from "./core/world.ts";
import { LevelSession } from "./core/session.ts";
import { Controller } from "./input/controller.ts";
import { createAudio, isCustomBgmScene, preloadSfxPackage } from "./platform/audio.ts";
import { ensureSide4Module, getLoadedSide4, loadSideLevels, loadSideModule } from "./platform/side.ts";
import type { SideLevel } from "./platform/side.ts";
import { getWorldThumbs, loadStoryImage, loadWorldThumbs, playUnseenStories, preloadStoryPackage } from "./platform/story.ts";
import { loadAutoDoubleJump, loadCharacters, loadControlScheme, loadDifficulty, loadDragSensitivity, loadEndlessBest, loadProgress,
  loadShopEquip, loadShopItems, loadShopOwned, loadStarWallet, loadStorySeen, saveAutoDoubleJump, saveCharacters,
  saveControlScheme, saveDifficulty, saveDragSensitivity, saveEndlessBest, saveProgress, saveShopEquip, saveShopItems,
  saveShopOwned, saveShopPurchase, saveStarWallet } from "./platform/storage.ts";
import { loadAchievementsRaw, loadSideProgress, loadSideUnlocked, saveAchievementsRaw, saveSideProgress } from "./platform/storage.ts";
import { getAchievementPack, preloadAchievementPack } from "./platform/achievements.ts";
import { ensureTutorialModule } from "./platform/tutorial.ts";
import type { TutorialMode, TutorialModule, TutorialStageContext } from "./platform/tutorial.ts";
import { configureSharing, platform, useDevKeyboard } from "./platform/wx.ts";
import { RELEASE_BUILD, showsDevTools } from "./platform/devTools.ts";
import type { KeyEvent } from "./platform/wx.ts";
import { Artwork, backgroundTone, DESIGN_HEIGHT, DESIGN_WIDTH } from "./render/artwork.ts";
import { getBossFx, loadMainBossFx, setBossFx } from "./render/bossFx.ts";
import { getSkinPack, preloadSkinPack } from "./render/skinPack.ts";
import { getAmenPack, preloadAmenPack } from "./render/amenPack.ts";
import { activateSideSkin, activateWorldSkin, clearWorldSkin } from "./render/worldSkin.ts";
import { drawJoystick, drawSky, drawWorld, HUD_RIGHT, text } from "./render/renderer.ts";
import { drawEndlessEntry, drawStartingPerks, endlessEntryActionAt, startingPerkActionAt } from "./scenes/endlessEntry.ts";
import { layoutEndlessHud, PAUSE_TOUCH_SCALE } from "./scenes/endlessHud.ts";
import { drawEndlessResult, endlessResultActionAt } from "./scenes/endlessResult.ts";
import { drawLevelSelect, selectActionAt } from "./scenes/levelSelect.ts";
import type { Selection, SelectAction } from "./scenes/levelSelect.ts";
import { actionAt, AGE_BADGE, clearContinuation, CONTROL_BUBBLE, drawAgeBadge, drawAgeRatingPanel, drawBubble,
  drawControlPanel, drawLoading, drawMenu, DIFFICULTY_BUBBLE, drawDifficultySetting, MUSIC_BUBBLE, PAUSE_BUBBLE,
  STORY_BUBBLE } from "./scenes/menu.ts";
import type { Action, Bubble, Scene } from "./scenes/menu.ts";
import { drawPerkChoice, perkChoiceAt } from "./scenes/perkChoice.ts";
import { stepPlay } from "./scenes/play.ts";
import { STORY_SKIP, drawStory, insideStoryBox } from "./scenes/story.ts";
import { drawStoryList, storyListActionAt } from "./scenes/storyList.ts";
import { advanceVictory, beginVictory, requestVictorySkip } from "./scenes/victory.ts";
import type { Victory } from "./scenes/victory.ts";
import { drawVictory } from "./render/victory.ts";
import { advanceResultFx, createResultFx, resultCrownsReady, skipResultFx } from "./scenes/resultFx.ts";
import type { ResultFx } from "./scenes/resultFx.ts";
import { advanceWalletCapsule, createWalletCapsule, skipWalletCapsule } from "./scenes/walletCapsule.ts";
import type { WalletCapsule } from "./scenes/walletCapsule.ts";
import { characterIntroTap, characterPurchaseAt, closeCharacterIntroOutside, loadCharacterIntro } from "./scenes/characterIntro.ts";
import { drawCharacterIntro } from "./render/characterIntro.ts";
import { advancePowerHint, powerBannerLayout, powerHintEvent, POWER_HINT, refreshPowerHint } from "./scenes/powerHint.ts";
import type { PowerHint } from "./scenes/powerHint.ts";
import { drawPowerBanner, drawPowerGlow } from "./render/powerHint.ts";
import { drawLevelUp } from "./render/levelUp.ts";
import { advanceLevelUp, createLevelUp, levelUpPulse } from "./scenes/levelUp.ts";
import { BGM_EMPTY_NOTICE, BGM_EMPTY_NOTICE_MS, drawSoundSettings, soundBubbleIcon } from "./scenes/soundSettings.ts";
import { playOverlays } from "./scenes/playOverlay.ts";
import { ENTRANCE, pageSlide, panelPop, resultTapBlocked, selectEntrance } from "./scenes/entrance.ts";
import { clearFxGradients } from "./render/celebration.ts";
import { DEV_SHOP_COINS_BONUS, drawShop, lockedSkinChar, shopActionAt } from "./scenes/shop.ts";
import type { ShopView } from "./scenes/shop.ts";
import { drawSideHub, drawSideMenu, sideActionAt, sideHubActionAt } from "./scenes/side.ts";

configureSharing();
const canvas = platform.createCanvas();
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("无法创建小游戏画布");
const context = ctx;
const art = new Artwork();
const controls = new Controller(loadControlScheme(), loadAutoDoubleJump(), loadDragSensitivity());
const audio = createAudio();
const devKeyboard = !RELEASE_BUILD && useDevKeyboard();
const devBuild = showsDevTools(platform.getAccountInfoSync?.().miniProgram.envVersion, devKeyboard);
const progress = loadProgress();
const sideProgress = bySideChapter(loadSideProgress);
const sideUnlocked = bySideChapter(loadSideUnlocked);
let sideHub = false;
let sideMenu: SideChapter | null = null;
let sideNotice: string | null = null;
let sideLevel: (SideLevel & { chapter: SideChapter }) | null = null;
let starWallet = loadStarWallet();
let shopOwned = loadShopOwned();
const cloudMig = migrateRemovedClouds(shopOwned, starWallet);
if (cloudMig.changed) {
  if (cloudMig.refund > 0) {
    if (saveShopPurchase(starWallet, { wallet: cloudMig.wallet, owned: cloudMig.owned })) {
      starWallet = cloudMig.wallet;
      shopOwned = cloudMig.owned;
    }
  } else {
    shopOwned = cloudMig.owned;
    saveShopOwned(shopOwned);
  }
}
if (grantCrownMilestones(progress, shopOwned).length) saveShopOwned(shopOwned);
let shopEquip = loadShopEquip(shopOwned);
let shopItems = loadShopItems();
art.appearance = equippedAppearance(shopEquip);
const characters = loadCharacters(progress);
const characterIntro = loadCharacterIntro();
const storySeen = loadStorySeen();
let endlessBest = loadEndlessBest();
let lastEndlessSeed: number | undefined;
let newEndlessRecord = false;
const selection: Selection = { page: 0, unlockAll: false, showFinalRequirements: false,
  devCharacter: null, lockedCharacterHint: null };
let scene: Scene = "loading";
let level = LEVELS[0];
let world: World | null = null;
let levelSession: LevelSession | null = null;
let difficulty: Difficulty = loadDifficulty();
let retryLevel: number | null = null;
let playedThisSession = false;
let visible = true;
let controlPanel = false;
let agePanel = false;
let tutNotice = false;
let tut: TutorialModule | null = null;
let soundPanel = false;
let soundNoticeMs = 0;
let endlessEntryOpen = false;
let pickingStartingPerk = false;
let startingPerk: UpgradePerkId | undefined;
let startingPerkSaveError = false;
let shopView: ShopView | null = null;
let titleTime = 0;
let accumulator = 0;
let previousTime: number | undefined;
let screen: ReturnType<typeof fitCanvas>;
let story: { playback: StoryPlayback; image: HTMLImageElement; bossPortrait?: string; complete: () => void } | null = null;
let storyReplayFailed = false;
let victory: Victory | null = null;
let victoryStill: { canvas: HTMLCanvasElement; player: ReturnType<typeof drawWorld> } | null = null;
let stillCanvas: HTMLCanvasElement | null = null;
let resultFx: ResultFx | null = null;
let walletCapsule: WalletCapsule | undefined;
let crownMilestoneNotice: string | undefined;
let powerHint: PowerHint | null = null;
let levelUp = createLevelUp();
// M2.8f F18/G4: render-time age of the visible scene; a tap jumps the entrance (never the cooldown).
let entranceScene: Scene | null = null;
let sceneAge = 0;
let entranceSkipped = false;
let pageFlip: { time: number; direction: number } | null = null;
// M2.8f G1: bumped when the player leaves a pending level load, so a late Boss download cannot start it.
let loadToken = 0;
const LOAD_ABORT_MS = 15000;
const entranceTime = () => entranceSkipped ? ENTRANCE.done : sceneAge;
const selectedCharacter = (): CharacterId => selection.devCharacter !== null ? selection.devCharacter : characters.character;
const amenOpen = () => selection.unlockAll || !!characters.unlockedCharacters[4];
const equippedSkinId = (c: CharacterId) => {
  const s = equippedSkinFor(shopEquip, c), id = s ? s.id : undefined;
  const p = getSkinPack();
  if (p && p.ensureSkin) void p.ensureSkin(id, c);
  if (c === 4) void preloadAmenPack(id);
  return id;
};
const activeSfxWorld = () => !world ? 0 : sideLevel ? (sideLevel.chapter <= 3 ? 100 + sideLevel.chapter : 0) : world.endless ? world.endless.world : level.world;
const releaseThumbs = () => { const t = getWorldThumbs(); if (t) t.release(); };
const stopSideAudio = () => { if (world && world.sideMod && world.sideMod.onAudioStop) world.sideMod.onAudioStop(); };
const achHost = {
  load: loadAchievementsRaw, save: saveAchievementsRaw,
  snapshot: () => ({ progress, sideProgress, endlessBest, unlockedCharacters: characters.unlockedCharacters, shopOwned }),
  addStars: (n: number) => { starWallet = { ...starWallet, balance: starWallet.balance + n }; saveStarWallet(starWallet); },
};
const bootAch = () => { const p = getAchievementPack(); if (p) p.init(achHost); return p; };
const achViewport = () => {
  const s = screen;
  return { x: -s.x / s.scale, y: -s.y / s.scale, width: s.windowWidth / s.scale, height: s.windowHeight / s.scale,
    topSafe: s.capsuleBounds ? s.capsuleBounds.bottom : undefined };
};

function fitCanvas() {
  const { windowWidth, windowHeight, pixelRatio, safeArea } =
    platform.getWindowInfo ? platform.getWindowInfo() : platform.getSystemInfoSync();
  const ratio = pixelRatio > 0 ? pixelRatio : 1;
  canvas.width = Math.round(windowWidth * ratio);
  canvas.height = Math.round(windowHeight * ratio);
  clearFxGradients(context);
  const top = Math.max(0, safeArea ? safeArea.top : 0);
  const bottom = Math.min(windowHeight, safeArea ? safeArea.bottom : windowHeight);
  const side = Math.max(0, safeArea ? safeArea.left : 0);
  const right = Math.min(windowWidth, safeArea ? safeArea.right : windowWidth);
  const availableHeight = bottom - top;
  const scale = Math.max(1 / DESIGN_WIDTH, Math.min((right - side) / DESIGN_WIDTH,
    (availableHeight - JOYSTICK.area) / DESIGN_HEIGHT));
  const width = DESIGN_WIDTH * scale;
  const height = DESIGN_HEIGHT * scale;
  const x = side + (right - side - width) / 2;
  const y = top + Math.max(0, (availableHeight - height - JOYSTICK.area) / 2);
  const capsule = platform.getMenuButtonBoundingClientRect ? platform.getMenuButtonBoundingClientRect() : undefined;
  function clearCapsuleY(left: number, top: number, width: number, height: number) {
    if (!capsule || capsule.right <= capsule.left || capsule.bottom <= capsule.top) return top;
    const gap = 4;
    if (left + width + gap <= capsule.left || left - gap >= capsule.right
      || top + height + gap <= capsule.top || top - gap >= capsule.bottom) return top;
    return capsule.bottom + gap;
  }
  function clearCapsule(bubble: Bubble): Bubble {
    const size = bubble.size * scale;
    const shiftedTop = clearCapsuleY(x + bubble.x * scale - size / 2, y + bubble.y * scale - size / 2, size, size);
    return { ...bubble, y: (shiftedTop + size / 2 - y) / scale };
  }
  // M2.8f G3: the three title bubbles share one row (the lowest any of them needs to clear the capsule).
  const shifted = [MUSIC_BUBBLE, CONTROL_BUBBLE, STORY_BUBBLE].map(clearCapsule);
  const rowY = Math.max(...shifted.map(bubble => bubble.y));
  const [music, control, storyBubble] = shifted.map(bubble => ({ ...bubble, y: rowY }));
  // When pushed down, the difficulty pill moves left onto the same row instead of covering the logo.
  const difficultyBox = rowY > MUSIC_BUBBLE.y + 0.5
    ? { ...DIFFICULTY_BUBBLE, x: STORY_BUBBLE.x - STORY_BUBBLE.size / 2 - 12 - DIFFICULTY_BUBBLE.w / 2, y: rowY }
    : { ...DIFFICULTY_BUBBLE, y: rowY + 90 };
  // M2.8f G2: drop the HUD's right metric below the capsule when they overlap.
  const hudTop = clearCapsuleY(x + HUD_RIGHT.x * scale, y + (HUD_RIGHT.y - HUD_RIGHT.half) * scale,
    HUD_RIGHT.width * scale, HUD_RIGHT.half * 2 * scale);
  const hudRightY = (hudTop - y) / scale + HUD_RIGHT.half;
  const capsuleBounds = capsule && capsule.right > capsule.left && capsule.bottom > capsule.top ? {
    left: (capsule.left - x) / scale, right: (capsule.right - x) / scale,
    top: (capsule.top - y) / scale, bottom: (capsule.bottom - y) / scale,
  } : undefined;
  const storyArea = { x: side, y: top, width: right - side, height: availableHeight };
  const skipWidth = STORY_SKIP.width * scale;
  const skipHeight = STORY_SKIP.height * scale;
  const skipX = right - skipWidth - STORY_SKIP.margin * scale;
  const skipY = clearCapsuleY(skipX, top + STORY_SKIP.margin * scale, skipWidth, skipHeight);
  const ageBadge = { ...AGE_BADGE, y: rowY };
  return { ratio, windowWidth, windowHeight, x, y, width, height, scale, music, control, story: storyBubble,
    difficulty: difficultyBox, ageBadge, hudRightY, capsuleBounds,
    pause: clearCapsule(PAUSE_BUBBLE), storyArea,
    storySkip: { x: skipX, y: skipY, width: skipWidth, height: skipHeight } };
}
screen = fitCanvas();
platform.onWindowResize?.(() => {
  screen = fitCanvas();
  controls.reset();
});

const enterTut = () => {
  const w = world;
  if (!w) return;
  const apStart = getAchievementPack();
  if (apStart) apStart.onStartRun();
  const c: TutorialStageContext = {
    mode: w.endless ? "endless" : sideLevel ? (`side${sideLevel.chapter}` as TutorialMode) : level.kind === "boss" ? "boss" : "mainline",
    levelId: w.endless ? 0 : sideLevel ? sideLevel.id : level.id,
    controlScheme: controls.scheme, autoDoubleJump: controls.autoDoubleJump,
    economyOpen: !sideLevel || sideLevel.chapter !== 4,
    hasClearedMainline: LEVELS.some(e => progress[e.id].cleared), onPlayCue: () => audio.play("ui_tap", 0, 0.35),
  };
  if (tut) tut.onEnterStage(c);
  else void ensureTutorialModule().then(m => { tut = m; if (m && scene === "playing" && world === w) m.onEnterStage(c); });
};
const leaveTut = () => { if (tut) tut.onLeaveStage(); };

function endlessHudFor(stage: Readonly<World> | null) {
  return layoutEndlessHud(stage?.endless?.perks?.build.length ?? 0, screen.pause, screen.capsuleBounds);
}

function showStory(id: StoryId | null, image: HTMLImageElement, line?: string, bossPortrait?: string) {
  return new Promise<void>(complete => {
    scene = "story";
    story = { playback: beginStory(id, Date.now(), line), image, bossPortrait, complete };
    previousTime = undefined;
    accumulator = 0;
  });
}

// The main renderer draws the chapter's hint sign; chapters without hintText draw their own (Side 3 module).
function sideHint() {
  const hintText = sideLevel && sideChapter(sideLevel.chapter).hintText;
  return sideLevel?.hint && hintText ? { ...sideLevel.hint, text: hintText } : undefined;
}

function showSideBossLine(index: 0 | 1, resume: Scene) {
  const line = sideLevel?.bossLines?.[index];
  if (!line || !sideLevel) return false;
  const { chapter } = sideLevel;
  controls.reset();
  void showStory(null, art.sideStoryImage(chapter), line, sideChapter(chapter).art.bossPortrait).then(() => {
    scene = resume;
  });
  return true;
}

function clickStory(skip: boolean, pressedAt = Date.now()) {
  if (!story) return;
  const result = advanceStory(story.playback, skip, pressedAt);
  if (result === "ignored") return;
  audio.play("ui_tap");
  if (result === "finished") {
    const { complete } = story;
    story = null;
    complete();
  }
}

async function replayStory(id: StoryId) {
  scene = "story";
  const image = await loadStoryImage(id);
  if (image) await showStory(id, image);
  storyReplayFailed = image === null;
  scene = "storyList";
}

async function startLevel(id: number, entry: "enter" | "retry") {
  const chapter = sideChapterForLevel(id);
  if (chapter) return startSideLevel(id, chapter);
  const selected = LEVELS.find(entry => entry.id === id);
  if (!selected || (!progress[id].unlocked && !selection.unlockAll)) return;
  sideLevel = null;
  sideHub = false;
  sideMenu = null;
  world = null;
  releaseThumbs();
  powerHint = null;
  retryLevel = null;
  controls.reset();
  playedThisSession = true;
  const token = ++loadToken;
  const queue = entry === "enter" ? storiesBeforeLevel(id, storySeen) : [];
  if (queue.length) {
    scene = "story";
    await playUnseenStories(queue, storySeen, showStory);
    if (token !== loadToken) return;
  }
  scene = "loading";
  art.clearTintCaches();
  const bossId = selected.kind === "boss" ? BOSS_ORDER[selected.world - 1] : undefined;
  art.releaseAllBosses(bossId);
  art.releaseAllSides();
  levelSession = new LevelSession(difficulty);
  const tone = backgroundTone(selected.background);
  if (art.hasBackground(tone)) {
    void art.loadTone(tone); // touch LRU synchronously without yielding when already resident
  }
  if (!art.hasBackground(tone) || bossId) {
    try {
      if (!art.hasBackground(tone)) {
        await art.loadTone(tone, LOAD_ABORT_MS);
        if (token !== loadToken) return;
      }
      if (bossId) {
        await art.loadBoss(bossId);
        if (token !== loadToken) return;
      }
    } catch (error) {
      if (token !== loadToken) return;
      console.warn(bossId ? "Boss 素材加载失败" : "关卡背景加载失败", error);
      retryLevel = id;
      scene = "error";
      return;
    }
  }
  level = selected;
  selection.page = level.world - 1;
  void activateWorldSkin(selected.world, art);
  const activeChar = selectedCharacter();
  world = createWorld(level.rows, undefined, level.kind === "boss" ? BOSS_ORDER[level.world - 1] : null,
    activeChar, levelSession, undefined, equippedSkinId(activeChar), enemyTierForWorld(level.world));
  setBossFx(bossId ? loadMainBossFx() : null);
  world.paused = !visible;
  scene = "playing";
  accumulator = 0;
  enterTut();
  if (visible) audio.play("jump", activeChar, 1, level.world);
}

// Dev「全部解锁」also opens the side chapters, their stages and endless (session only, never saved).
function endlessOpen() {
  return selection.unlockAll || canPlayEndless(progress);
}

function sideStageOpen(chapter: SideChapter, id: number) {
  return isDevOnlySideStage(id) ? devBuild : selection.unlockAll || sideProgress[chapter][id].unlocked;
}

function sideProgressView(chapter: SideChapter) {
  if (!selection.unlockAll) return sideProgress[chapter];
  const view = { ...sideProgress[chapter] };
  for (const id of sideStageIds(chapter)) if (view[id]) view[id] = { ...view[id], unlocked: true };
  return view;
}

function sideAccess(chapter: SideChapter) {
  return selection.unlockAll || canEnterSide(chapter, progress, sideUnlocked[chapter]);
}

async function startSideLevel(id: number, chapter: SideChapter) {
  if (sideChapter(chapter).devOnly && !devBuild) return;
  if (!sideAccess(chapter) || !sideStageOpen(chapter, id)) return;
  const token = ++loadToken;
  sideHub = false;
  sideMenu = chapter;
  world = sideLevel = null;
  powerHint = null;
  retryLevel = null;
  controls.reset();
  scene = "loading";
  art.clearTintCaches();
  releaseThumbs();
  clearWorldSkin(art);
  art.releaseAllBosses();
  art.releaseAllSides(chapter);
  levelSession = new LevelSession(difficulty);
  try {
    const sideList = await loadSideLevels(LOAD_ABORT_MS, chapter);
    const selected = sideList ? sideList.find(entry => entry.id === id) : undefined;
    if (token !== loadToken) return;
    if (!selected) throw new Error("外传关卡加载失败");
    const sideModule = loadSideModule(chapter);
    await art.loadSide(chapter, LOAD_ABORT_MS, sideModule);
    if (token !== loadToken) return;
    if (chapter <= 3) void activateSideSkin(chapter, art);
    sideLevel = { ...selected, chapter };
    const character = selectedCharacter();
    world = createWorld(selected.rows, undefined, sideModule.bossClass ? sideModule.bossClass(selected) : null, character, levelSession,
      undefined, equippedSkinId(character), chapter <= 3 ? 2 : 0);
    setBossFx(selected.kind === "boss" && sideModule.createBossFx ? sideModule.createBossFx() : null);
    if (sideModule.attach) sideModule.attach(world, selected, {
      isMusicEnabled: () => true, isSfxEnabled: () => audio.sfxEnabled, showDevTools: devBuild,
      hasCustomBgm: () => audio.hasCustomBgm, onSaveCustomBgm: record => audio.saveCustomBgm(record),
      playSideFx: (k, v) => audio.playFx(k, v),
      onRetry: () => { stopSideAudio(); void startSideLevel(id, chapter); },
      onExit: () => { stopSideAudio(); clearWorldSkin(art); setBossFx(null); world = null; sideLevel = null; scene = "select"; sideMenu = chapter; },
    });
    world.paused = !visible;
    scene = "playing";
    accumulator = 0;
    enterTut();
    const sm = world.sideMod;
    if (visible && !(sm && sm.isFrozen && sm.isFrozen())) audio.play("jump", character, 1, chapter <= 3 ? 100 + chapter : 0);
  } catch (error) {
    if (token !== loadToken) return;
    console.warn("外传加载失败", error);
    retryLevel = id;
    scene = "error";
  }
}

function canAbortLoad() {
  return scene === "loading" && levelSession !== null && sceneAge >= LOAD_ABORT_MS;
}
// Back to Select is offered after a failed Boss load or a stalled one; never when the main assets failed.
function canLeaveLoad() {
  return scene === "error" && retryLevel !== null || canAbortLoad();
}
let mainLoadFailed = false; // M2.8f G22

function activeScene(): Scene {
  if (victory) return "victory";
  if (scene === "playing" && world && world.endless && world.endless.perks && world.endless.perks.offers.length) return "perkChoice";
  return scene === "playing" && world && world.paused ? "paused" : scene;
}

function depositStars(medals: number, firstClear = false) {
  const deposit = bankStars(starWallet, medals, localWalletDay(), firstClear);
  if (deposit.wallet !== starWallet) {
    starWallet = deposit.wallet;
    saveStarWallet(starWallet);
  }
  return createWalletCapsule(deposit.wallet, deposit.receipt, firstClear, medals);
}

function finishLevel() {
  if (scene !== "playing" || !world || (world.result !== "clear" && world.result !== "gameover")) return;
  const endless = world.endless ? world.endless.result : null;
  walletCapsule = endless ? depositStars(endless.medals) : undefined;
  crownMilestoneNotice = undefined;
  const sm = world.sideMod;
  if (world.result === "clear" && world.settlement) {
    const skipEconomy = Boolean(sm && sm.noEconomy) || (!!sideLevel && isDevOnlySideStage(sideLevel.id));
    const firstClear = !skipEconomy && (sideLevel ? !sideProgress[sideLevel.chapter][sideLevel.id].cleared : !progress[level.id].cleared);
    resultFx = sm && sm.customClear ? null : createResultFx(world.character);
    if (!skipEconomy) {
      if (sideLevel) {
        const chapterProgress = sideProgress[sideLevel.chapter];
        recordSideClear(chapterProgress, sideLevel.id, world.settlement);
        saveSideProgress(chapterProgress);
      } else {
        recordClear(progress, level.id, world.settlement);
        saveProgress(progress);
      }
      walletCapsule = depositStars(world.settlement.medals, firstClear);
    }
    if (!sideLevel) {
      const milestones = grantCrownMilestones(progress, shopOwned);
      if (milestones.length) {
        saveShopOwned(shopOwned);
        crownMilestoneNotice = milestones.map(reward => `累计 ${reward.crowns} 顶王冠 · 获得${reward.label}`).join("、");
      }
      world.settlement.newFriend = unlockCharacter(characters, level.id);
      if (world.settlement.newFriend !== undefined) saveCharacters(characters);
    }
  }
  const apEnd = bootAch();
  if (apEnd) apEnd.onFinish(world, sideLevel ? sideLevel.id : level.id, sideLevel ? sideLevel.stage === 4 : level.kind === "boss", !!sideLevel);
  scene = endless ? "endlessResult" : world.result;
  if (scene === "clear" && !victory && sm && sm.onClear) sm.onClear(world);
  powerHint = null; // M2.8f G19: never carry a frozen banner or glow onto a result page.
  leaveTut();
  controls.reset();
  accumulator = 0;
}

function endlessCharacter() {
  return world && world.endless ? world.character : selectedCharacter();
}

function openEndlessEntry() {
  endlessEntryOpen = true;
  pickingStartingPerk = false;
  startingPerk = undefined;
  startingPerkSaveError = false;
}

function spendEndlessItem(id: ShopItem) {
  const next = spendShopItem(shopItems, id);
  if (!next || !saveShopItems(next)) return false;
  shopItems = next;
  return true;
}

function startEndless() {
  if (!endlessOpen()) return;
  if (startingPerk && !spendEndlessItem("starter")) {
    startingPerkSaveError = true;
    return;
  }
  const selectedPerk = startingPerk;
  startingPerk = undefined;
  endlessEntryOpen = false;
  powerHint = null;
  levelUp = createLevelUp();
  const character = endlessCharacter();
  lastEndlessSeed = nextEndlessSeed(lastEndlessSeed);
  newEndlessRecord = false;
  levelSession = null;
  retryLevel = null;
  controls.reset();
  const run = createEndlessWorld(lastEndlessSeed, character, result => {
    const best = newEndlessBest(endlessBest, result);
    if (best) {
      endlessBest = best;
      newEndlessRecord = true;
      saveEndlessBest(best);
    }
  }, { perks: true, runtimeLayout: true, startingPerk: selectedPerk, rerollTickets: shopItems.reroll > 0 ? 1 : 0 },
    equippedSkinId(character));
  run.enemyTier = -1;
  run.difficulty = difficulty;
  world = run;
  setBossFx(null);
  art.clearTintCaches();
  releaseThumbs();
  void activateWorldSkin(run.endless!.world, art);
  art.releaseAllBosses();
  art.releaseAllSides();
  void art.loadTone(backgroundTone(LEVELS[(run.endless!.world - 1) * 3].background)).catch(() => {});
  run.paused = !visible;
  scene = "playing";
  previousTime = undefined;
  accumulator = 0;
  enterTut();
  if (visible) audio.play("jump", character, 1, run.endless!.world);
}

function clearMenu() {
  const settlement = world ? world.settlement : null;
  if (!settlement) return null;
  const continuation = sideLevel ? (nextSideLevel(sideProgress[sideLevel.chapter], sideLevel.id) || "select")
    : clearContinuation(level.id, progress);
  return { settlement, continuation, friendLine: sideLevel ? undefined : FRIEND_LINES[level.id],
    fx: resultFx || undefined, wallet: walletCapsule, crownMilestoneNotice };
}

function resumeWorldPage() {
  const cleared = LEVELS.filter(entry => progress[entry.id].cleared).map(entry => entry.id);
  if (!cleared.length) return 0;
  const furthest = Math.max(...cleared);
  const next = LEVELS.find(entry => entry.id === furthest + 1) || LEVELS.find(entry => entry.id === furthest)!;
  return next.world - 1;
}

async function openLevelSelect(showFinalRequirements: boolean) {
  loadToken++;
  retryLevel = null;
  const ending = scene === "clear" && !sideLevel ? storyAfterClear(level.id, storySeen) : undefined;
  if (ending) {
    scene = "story";
    await playUnseenStories([ending], storySeen, showStory);
  }
  scene = "select";
  if (progress[FINAL_LEVEL_ID].cleared && unlockAmen(characters)) {
    saveCharacters(characters);
    const ap = bootAch();
    if (ap) ap.onShop();
    audio.play("new_friend");
    void preloadAmenPack().then(ok => { const am = ok ? getAmenPack() : null; if (am && scene === "select") am.openReveal(); });
  } else if (amenOpen()) equippedSkinId(4);
  art.clearTintCaches();
  clearWorldSkin(art);
  art.releaseAllBosses();
  if (!sideMenu) art.releaseAllSides();
  // M2.8f G7: before any level this session, open on the world of the stage after the furthest clear.
  selection.page = playedThisSession ? level.world - 1 : resumeWorldPage();
  void art.loadTone(backgroundTone(LEVELS[selection.page * 3].background)).catch(() => {});
  void preloadStoryPackage().then(ok => { if (ok && scene === "select") void loadWorldThumbs()?.load(selection.page + 1); });
  selection.showFinalRequirements = showFinalRequirements;
  selection.lockedLevelHint = null;
  selection.lockedCharacterHint = null;
  characterIntro.open = null;
  endlessEntryOpen = false;
  shopView = null;
  sideLevel = null;
  sideHub = false;
  sideNotice = null;
  stopSideAudio();
  leaveTut();
  setBossFx(null);
  world = null;
  levelSession = null;
}

function syncCustomBgm(elapsed = 0) {
  const record = audio.customBgm;
  const eligible = Boolean(record && audio.bgmEnabled && isCustomBgmScene(scene, sideMenu, sideLevel ? sideLevel.chapter : null));
  const active = eligible && visible && !(world && world.paused);
  const mod = getLoadedSide4();
  if (!mod) {
    if (active) void ensureSide4Module();
    return;
  }
  if (mod.syncCustomBgm) mod.syncCustomBgm({ active, paused: eligible && !active, record });
  if (active && elapsed > 0 && mod.stepCustomBgm) mod.stepCustomBgm(elapsed);
}

function pauseGame() {
  if (scene !== "playing" || !world) return;
  world.paused = true;
  controls.reset();
  audio.stopEffects();
  if (world.sideMod && world.sideMod.onAudioStop) world.sideMod.onAudioStop();
  syncCustomBgm();
}

function choose(action: Action) {
  if (action === "toggleDifficulty") {
    difficulty = difficulty === "normal" ? "easy" : "normal";
    saveDifficulty(difficulty);
    if (levelSession) levelSession.difficulty = difficulty;
    audio.play("ui_tap");
    return;
  }
  if (action === "skipSettlement") {
    if (!world || !world.settlement) return;
    const sound = fastForwardSettlement(world.settlement);
    if (resultFx) skipResultFx(resultFx, world.settlement);
    if (sound) audio.play(sound);
    const newFriend = takeNewFriendSound(world.settlement);
    if (newFriend || (resultFx && resultFx.friendPending)) audio.play("new_friend");
    if (resultFx) resultFx.friendPending = false;
    return;
  }
  if (action === "controls" || action === "closeControls") {
    soundPanel = agePanel = tutNotice = false;
    controlPanel = action === "controls";
    audio.play(controlPanel ? "ui_tap" : "ui_back");
    return;
  }
  if (action === "ageRating" || action === "closeAge") {
    soundPanel = controlPanel = false;
    agePanel = action === "ageRating";
    audio.play(agePanel ? "ui_tap" : "ui_back");
    return;
  }
  if (action === "resetTutorial") {
    try { platform.setStorageSync("tutorialSeen", {}); } catch {}
    if (tut) tut.resetSeen();
    tutNotice = true;
    return void audio.play("ui_tap");
  }
  if (action === "drag" || action === "wheel" || action === "toggleControls") {
    const scheme = action === "toggleControls" ? (controls.scheme === "drag" ? "wheel" : "drag") : action;
    controls.setScheme(scheme);
    saveControlScheme(scheme);
    audio.play("ui_tap");
    return;
  }
  if (action === "toggleAutoJump") {
    controls.setAutoDoubleJump(!controls.autoDoubleJump);
    saveAutoDoubleJump(controls.autoDoubleJump);
    audio.play("ui_tap");
    return;
  }
  if (action === "low" || action === "mid" || action === "high") {
    controls.setDragSensitivity(action);
    saveDragSensitivity(action);
    audio.play("ui_tap");
    return;
  }
  if (action === "music") {
    soundPanel = true;
    soundNoticeMs = 0;
    controlPanel = agePanel = false;
    audio.play("ui_tap");
    return;
  }
  if (action === "closeSound") {
    soundPanel = false;
    soundNoticeMs = 0;
    audio.play("ui_back");
    return;
  }
  if (action === "toggleSfx" || action === "toggleBgm" || action === "enterCloudSong") {
    if (action === "enterCloudSong") {
      soundPanel = false; soundNoticeMs = 0; scene = "select"; sideHub = false; sideMenu = 4; sideNotice = null;
      void ensureSide4Module().then(mod => { if (sideMenu === 4 && mod && mod.showToast) mod.showToast(); });
    } else if (action === "toggleBgm") {
      if (audio.hasCustomBgm) { audio.toggleBgm(); syncCustomBgm(); }
      else soundNoticeMs = BGM_EMPTY_NOTICE_MS;
    } else audio.toggleSfx();
    audio.play("ui_tap");
    return;
  }
  if (action === "pause") {
    pauseGame();
    return;
  }
  if (action === "resume") {
    if (!world) return;
    controls.reset();
    world.paused = false;
    previousTime = undefined;
    if (world.sideMod && world.sideMod.onAudioResume) world.sideMod.onAudioResume();
    syncCustomBgm();
    audio.play("ui_tap");
    return;
  }
  const toSelect = action === "select" || action === "selectFinalRequirements";
  audio.play(action === "title" || toSelect ? "ui_back" : "ui_tap");
  if (action === "start" || toSelect) {
    void openLevelSelect(action === "selectFinalRequirements");
  } else if (action === "storyList") {
    storyReplayFailed = false;
    scene = "storyList";
  } else if (action === "title") {
    scene = "title";
    art.clearTintCaches();
    releaseThumbs();
    clearWorldSkin(art);
    art.releaseAllBosses();
    art.releaseAllSides();
    titleTime = 0;
    stopSideAudio();
    leaveTut();
    setBossFx(null);
    world = null;
    levelSession = null;
    sideLevel = null;
    sideHub = false;
    sideMenu = null;
    void preloadStoryPackage();
  } else if (action === "retry" && world && world.endless) {
    if (shopItems.starter > 0) openEndlessEntry();
    else startEndless();
  } else if (action === "retry" && mainLoadFailed) {
    loadMainAssets();
  } else {
    stopSideAudio();
    const id = action === "retry" ? (retryLevel !== null ? retryLevel : sideLevel ? sideLevel.id : level.id) : action;
    void startLevel(id, action === "retry" ? "retry" : "enter");
  }
}

function chooseStage(action: SelectAction) {
  selection.lockedCharacterHint = null;
  selection.lockedLevelHint = null;
  if (typeof action === "object" && "skin" in action) {
    const sp = getSkinPack();
    const next = sp ? sp.cycle(shopEquip, shopOwned, selectedCharacter(), action.skin) : null;
    if (next && saveShopEquip(next)) { shopEquip = next; art.appearance = equippedAppearance(shopEquip); equippedSkinId(selectedCharacter()); }
  } else if (typeof action === "object") {
    const id = action.character;
    const active = selectedCharacter();
    const available = selection.unlockAll || characters.unlockedCharacters[id];
    if (!characterIntroTap(characterIntro, id, active, available)) {
      audio.play("ui_tap");
      return;
    }
    // characterIntroTap only lets an available character through (M2.8f G24 removed the dead locked branch).
    if (selectCharacter(characters, id)) {
      selection.devCharacter = null;
      saveCharacters(characters);
    } else if (selection.unlockAll) {
      selection.devCharacter = id;
    }
  } else if (action === "previous" || action === "next") {
    selection.page += action === "next" ? 1 : -1;
    pageFlip = { time: 0, direction: action === "next" ? 1 : -1 };
    void art.loadTone(backgroundTone(LEVELS[selection.page * 3].background)).catch(() => {});
    void preloadStoryPackage().then(ok => { const t = ok && scene === "select" ? loadWorldThumbs() : null; if (t) void t.load(selection.page + 1); });
    // M2.13 §3.2: preload only the boss subpackage file on level select; never decode Boss atlas images early.
    if (LEVELS.some(entry => entry.kind === "boss" && progress[entry.id].unlocked)) void art.preloadBossPackage().catch(() => {});
  } else if (action === "unlockAll") {
    selection.unlockAll = !selection.unlockAll;
    if (!selection.unlockAll) selection.devCharacter = null;
    else equippedSkinId(4);
  } else if (action === "closeRequirements") {
    selection.showFinalRequirements = false;
  } else if (action === "endless") {
    openEndlessEntry();
  } else if (action === "shop") {
    shopView = { tab: "cosmetics", page: 0 };
  } else if (action === "achievements") {
    const p = bootAch();
    if (p) p.open();
    else void preloadAchievementPack().then(ok => {
      const loaded = ok ? bootAch() : null;
      if (loaded && scene === "select" && !shopView && !sideHub && !sideMenu) loaded.open();
    });
  } else if (action === "side") {
    sideHub = true;
    sideNotice = null;
  } else if (action === FINAL_LEVEL_ID && !progress[action].unlocked && !selection.unlockAll) {
    selection.showFinalRequirements = true;
  } else if (typeof action === "number" && !progress[action].unlocked && !selection.unlockAll) {
    selection.lockedLevelHint = action; // M2.8f G8
  } else {
    choose(action);
    return;
  }
  audio.play("ui_tap");
}

function purchaseWallet() {
  return walletOnDay(starWallet, localWalletDay());
}

function touchSideHub(x: number, y: number) {
  const action = sideHubActionAt(x, y, devBuild);
  if (action === undefined) return;
  if (action === "back") {
    sideHub = false;
    art.releaseAllSides();
  } else {
    sideHub = false;
    sideMenu = action;
    sideNotice = null;
  }
  audio.play(action === "back" ? "ui_back" : "ui_tap");
}

function touchSide(x: number, y: number, chapter: SideChapter) {
  const unlocked = sideAccess(chapter);
  const action = sideActionAt(x, y, unlocked, chapter, devBuild);
  if (action === undefined) return;
  sideNotice = null;
  if (action === "back") {
    sideMenu = null;
    if (chapter === 4) scene = "title";
    else sideHub = true;
    art.releaseSide(chapter);
  } else if (action === "buy") {
    const purchase = buySide(chapter, purchaseWallet(), unlocked);
    if (!purchase) sideNotice = "星星余额不足";
    else if (!saveShopPurchase(starWallet, purchase)) sideNotice = "解锁保存失败，请重试";
    else {
      starWallet = purchase.wallet;
      sideUnlocked[chapter] = true;
    }
  } else if (!sideStageOpen(chapter, action)) {
    sideNotice = `通关外传第 ${action - sideStageIds(chapter)[0]} 关解锁`;
  } else {
    void startSideLevel(action, chapter);
  }
  audio.play(action === "back" ? "ui_back" : "ui_tap");
}

function purchaseCharacter(id: CharacterId) {
  const purchase = buyCharacter(purchaseWallet(), characters, id);
  if (!purchase) characterIntro.purchaseNotice = "星星余额不足";
  else if (!saveShopPurchase(starWallet, purchase)) characterIntro.purchaseNotice = "购买保存失败，请重试";
  else {
    starWallet = purchase.wallet;
    characters.unlockedCharacters = purchase.unlockedCharacters;
    characterIntro.purchaseNotice = undefined;
    const apShop = bootAch();
    if (apShop) apShop.onShop();
  }
  audio.play("ui_tap");
}

function touchShop(view: ShopView, x: number, y: number) {
  const action = shopActionAt(view, x, y, devBuild, achViewport(), amenOpen());
  if (!action) return;
  view.notice = undefined;
  switch (action.type) {
    case "close": shopView = null; break;
    case "tab": view.tab = action.tab; view.page = 0; break;
    case "page": view.page = action.page; break;
    case "devCoins":
      starWallet = { ...starWallet, balance: starWallet.balance + DEV_SHOP_COINS_BONUS };
      saveStarWallet(starWallet);
      break;
    case "item": {
      const purchase = buyShopItem(purchaseWallet(), shopItems, action.id);
      if (!purchase) view.notice = starWallet.balance < SHOP_ITEMS[action.id].price ? "星星余额不足" : "道具已满";
      else if (!saveShopPurchase(starWallet, purchase)) view.notice = "购买保存失败，请重试";
      else { starWallet = purchase.wallet; shopItems = purchase.items; }
      break;
    }
    case "cosmetic": {
      if (shopOwned.includes(action.id)) {
        const next = toggleCosmetic(shopEquip, shopOwned, action.id, selectedCharacter());
        if (next && saveShopEquip(next)) { shopEquip = next; art.appearance = equippedAppearance(shopEquip); equippedSkinId(selectedCharacter()); }
        else view.notice = "装备保存失败，请重试";
      } else {
        const entry = findCosmetic(action.id);
        if (!entry || cosmeticPrice(entry) === null) return;
        const unlocked = selection.unlockAll ? undefined : characters.unlockedCharacters;
        if (lockedSkinChar(entry, unlocked) !== null) { view.notice = "请先解锁该角色"; break; }
        const purchase = buyCosmetic(purchaseWallet(), shopOwned, action.id);
        if (!purchase) view.notice = "星星余额不足";
        else if (!saveShopPurchase(starWallet, purchase)) view.notice = "购买保存失败，请重试";
        else { starWallet = purchase.wallet; shopOwned = purchase.owned; const ap = bootAch(); if (ap) ap.onShop(); }
      }
      break;
    }
  }
  audio.play(action.type === "close" ? "ui_back" : "ui_tap");
}

function touchEndlessEntry(x: number, y: number) {
  if (pickingStartingPerk) {
    const picked = startingPerkActionAt(x, y);
    if (!picked) return;
    if (picked !== "back") startingPerk = picked === "none" ? undefined : picked;
    pickingStartingPerk = false;
    startingPerkSaveError = false;
    audio.play(picked === "back" ? "ui_back" : "ui_tap");
    return;
  }
  const action = endlessEntryActionAt(x, y, shopItems.starter);
  if (action === "back") {
    endlessEntryOpen = false;
    startingPerk = undefined;
    audio.play("ui_back");
  } else if (action === "starter") {
    pickingStartingPerk = true;
    audio.play("ui_tap");
  } else if (action === "start") {
    audio.play("ui_tap");
    startEndless();
  }
}

platform.onTouchStart(({ changedTouches }) => {
  const pressedAt = Date.now();
  const active = activeScene();
  if (resultTapBlocked(active, sceneAge)) return;
  entranceSkipped = true;
  pageFlip = null;
  if (active === "victory" && world) {
    if (victory) requestVictorySkip(victory, world);
    finishLevel();
    return;
  }
  if (active === "story") {
    const touch = changedTouches[0];
    if (touch) clickStory(insideStoryBox(screen.storySkip, touch.clientX, touch.clientY), pressedAt);
    return;
  }
  for (const touch of changedTouches) {
    const x = touch.clientX - screen.x;
    const y = touch.clientY - screen.y;
    if (endlessEntryOpen) {
      touchEndlessEntry(x / screen.scale, y / screen.scale);
      return;
    }
    if (active === "storyList") {
      const action = storyListActionAt(storySeen, x / screen.scale, y / screen.scale);
      if (action === "back") choose("title");
      else if (action) {
        audio.play("ui_tap");
        void replayStory(action);
      } else continue;
      return;
    }
    if (active === "select") {
      const amTap = getAmenPack();
      if (amTap && amTap.isRevealOpen()) {
        if (amTap.touchReveal(x / screen.scale, y / screen.scale)) audio.play("ui_tap");
        return;
      }
      if (sideMenu) {
        if (sideMenu === 4) getLoadedSide4()?.dismissToast?.();
        touchSide(x / screen.scale, y / screen.scale, sideMenu);
        return;
      }
      if (sideHub) {
        touchSideHub(x / screen.scale, y / screen.scale);
        return;
      }
      if (shopView) {
        touchShop(shopView, x / screen.scale, y / screen.scale);
        return;
      }
      const apTap = getAchievementPack();
      if (apTap && apTap.isOpen()) {
        const sfx = apTap.touch(x / screen.scale, y / screen.scale, achViewport());
        if (sfx) audio.play(sfx);
        return;
      }
      const characterToBuy = characterPurchaseAt(characterIntro, x / screen.scale, y / screen.scale);
      if (characterToBuy !== null && !selection.unlockAll && !characters.unlockedCharacters[characterToBuy]) {
        purchaseCharacter(characterToBuy);
        return;
      }
      if (closeCharacterIntroOutside(characterIntro, x / screen.scale, y / screen.scale)) return;
      const action = selectActionAt(selection, devBuild, x / screen.scale, y / screen.scale, endlessOpen(), amenOpen(),
        (screen.windowHeight - screen.y) / screen.scale);
      if (action !== undefined) {
        chooseStage(action);
        return;
      }
      continue;
    }
    if (active === "endlessResult") {
      const action = endlessResultActionAt(x / screen.scale, y / screen.scale);
      skipWalletCapsule(walletCapsule);
      if (action) choose(action);
      return;
    }
    const sm = world ? world.sideMod : undefined, dx = x / screen.scale, dy = y / screen.scale;
    if (active === "perkChoice" && world && world.endless && world.endless.perks) {
      const perks = world.endless.perks, choice = perkChoiceAt(perks, dx, dy);
      if (choice === "reroll") {
        if (spendEndlessItem("reroll") && perks.reroll()) audio.play("ui_tap");
      } else if (choice && world.endless.choosePerk(world, choice)) {
        accumulator = 0; previousTime = undefined; audio.play("ui_tap");
      }
      return;
    }
    if (active === "clear" && sm && sm.customClear) {
      if (sm.touchClear && sm.touchClear(dx, dy)) audio.play("ui_tap");
      return;
    }
    if (active === "clear" && sm && sm.touchClear && sm.touchClear(dx, dy)) { audio.play("ui_tap"); return; }
    if (active === "playing" && world && world.result === "finishing" && sm && sm.customTransition) {
      if (sm.skipTransition) sm.skipTransition(world);
      finishLevel(); return;
    }
    if (active === "playing" && sm && sm.isFrozen && sm.isFrozen()) {
      if (sm.touchPlay && sm.touchPlay(dx, dy)) audio.play("ui_tap");
      return;
    }
    const action = actionAt(active, dx, dy, screen, controlPanel,
      retryLevel !== null || mainLoadFailed, clearMenu(), controls.scheme, !!(world && world.endless),
      soundPanel ? { showCloudSong: true, bgm: audio.bgmEnabled, sfx: audio.sfxEnabled } : false,
      canLeaveLoad(), isSideLevel(retryLevel || 0), audio.hasCustomBgm && (!sideLevel || sideLevel.chapter !== 4), agePanel);
    if (active === "clear") skipWalletCapsule(walletCapsule);
    if (action) { choose(action); return; }
    if (active === "playing" && world && ((tut && tut.handleTap(dx, dy)) || (sm && sm.touchPlay && sm.touchPlay(dx, dy)))) {
      audio.play("ui_tap"); return;
    }
    const insideWheel = x >= 0 && x <= screen.width && y >= screen.height && y < screen.height + JOYSTICK.area;
    if (active === "playing" && world && (controls.scheme === "drag" || insideWheel)) {
      controls.start(touch, Date.now(), world.player.x, { design: screen.scale, world: screen.width / VIEW });
    }
  }
});
platform.onTouchMove(({ changedTouches }) => {
  const active = activeScene(), sm = world ? world.sideMod : undefined;
  if (active === "clear" && sm && sm.customClear) {
    if (sm.touchClearMove) for (const point of changedTouches) sm.touchClearMove((point.clientX - screen.x) / screen.scale, (point.clientY - screen.y) / screen.scale);
    return;
  }
  if (active !== "playing") return;
  for (const point of changedTouches) controls.move(point);
});
platform.onTouchEnd(({ changedTouches }) => {
  const sm = world ? world.sideMod : undefined;
  if (activeScene() === "clear" && sm && sm.customClear) {
    if (sm.touchClearEnd) for (const point of changedTouches) {
      if (sm.touchClearEnd((point.clientX - screen.x) / screen.scale, (point.clientY - screen.y) / screen.scale)) audio.play("ui_tap");
    }
    return;
  }
  const time = Date.now();
  for (const point of changedTouches) controls.end(point, time);
});
platform.onTouchCancel(({ changedTouches }) => {
  const sm = world ? world.sideMod : undefined;
  if (activeScene() === "clear" && sm && sm.customClear && sm.touchClearEnd) sm.touchClearEnd(-1, -1);
  for (const point of changedTouches) controls.cancel(point.identifier);
});

if (devKeyboard) {
  console.info("开发版键盘：A/D 左右移动，Q/W/E 或空格二段跳");
  const keyDown = (event: KeyEvent) => {
    const active = activeScene();
    if (active === "playing") controls.keyDown(event);
    if (active !== "story" || event.repeat) return;
    const key = event.code || event.key;
    if (key === "Escape" || event.keyCode === 27) clickStory(true);
    else if (key === "Space" || key === " " || key === "Enter" || key === "NumpadEnter"
      || event.keyCode === 32 || event.keyCode === 13) clickStory(false);
  };
  if (platform.onKeyDown && platform.onKeyUp) {
    platform.onKeyDown(keyDown);
    platform.onKeyUp(event => controls.keyUp(event));
  } else if (typeof window !== "undefined") {
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", event => controls.keyUp(event));
  }
}
platform.onHide(() => {
  visible = false;
  previousTime = undefined;
  audio.suspendMusic();
  if (scene === "playing" && !victory) pauseGame();
  else {
    audio.stopEffects();
    stopSideAudio();
    syncCustomBgm();
  }
});
platform.onShow(() => {
  visible = true;
  previousTime = undefined;
  audio.startMusic();
  if (world && world.sideMod && world.sideMod.onAudioResume) world.sideMod.onAudioResume();
  syncCustomBgm();
});

function renderVictoryOverlay(tone: ReturnType<typeof backgroundTone>) {
  if (!victory || !victoryStill) return;
  const { x, y, scale, windowWidth, windowHeight } = screen;
  const view = { x: -x / scale, y: -y / scale, width: windowWidth / scale, height: windowHeight / scale };
  const still = victoryStill;
  context.save(); context.translate(x, y); context.scale(scale, scale);
  drawVictory(context, art, victory, tone, view, {
    player: still.player,
    backdrop: () => context.drawImage(still.canvas, view.x, view.y, view.width, view.height),
  });
  context.restore();
}

function render(alpha: number) {
  const { ratio, windowWidth, windowHeight, x, y, width, height, scale, music, control, pause } = screen;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const active = activeScene();
  if (active === "story") {
    context.fillStyle = "#171c44";
    context.fillRect(0, 0, windowWidth, windowHeight);
    drawStory(context, art, screen.storyArea, screen.storySkip, story?.playback ?? null, story?.image, story?.bossPortrait);
    return;
  }
  const endlessWorld = world?.endless?.world;
  const tone = backgroundTone(endlessWorld === undefined ? level.background : LEVELS[(endlessWorld - 1) * 3].background);
  if (victory && victoryStill) { renderVictoryOverlay(tone); return; }
  const stage = scene === "playing" || scene === "gameover" || victory ? world : null;
  const overlays = playOverlays(active === "perkChoice" ? active : scene, !!world?.paused, !!victory);
  const endlessHud = endlessHudFor(stage);
  const hudBottom = Math.max(76, pause.y + pause.size * PAUSE_TOUCH_SCALE / 2,
    screen.hudRightY + HUD_RIGHT.half, screen.capsuleBounds?.bottom ?? 0);
  const levelUpVisible = stage?.endless && stage.player.state !== "dead" && overlays.banner;
  let victoryPlayer: ReturnType<typeof drawWorld> | undefined;
  if (active === "loading" || active === "error") {
    context.fillStyle = "#e1f3fc";
    context.fillRect(0, 0, windowWidth, windowHeight);
  } else if (stage) {
    const stageAlpha = scene === "playing" && active !== "perkChoice" ? alpha : 1;
    drawSky(context, art, stage, tone, stageAlpha, windowWidth, windowHeight, y, sideLevel?.stage, sideLevel?.chapter);
    context.save();
    context.beginPath();
    context.rect(x, y, width, height);
    context.clip();
    context.translate(x, y);
    context.scale(scale, scale);
    victoryPlayer = drawWorld(context, art, stage, victory ? 1 : stageAlpha, !!victory, screen.hudRightY,
      { hud: endlessHud, cloudFlash: levelUpVisible ? levelUpPulse(levelUp) : 0, hudBottom, hint: sideHint() });
    if (overlays.pauseBubble && !stage.sideMod?.hidePause?.()) drawBubble(context, art, pause, "ui_icon_pause");
    context.restore();
    if (overlays.joystick && controls.scheme === "wheel") {
      drawJoystick(context, art, controls.joystick, x, y + height, width, stage.player, controls.autoDoubleJump, stage.modifiers);
    }
  } else {
    art.cover(context, active === "clear" && sideLevel ? sideSky(sideLevel.chapter, sideLevel.stage) :
      active === "clear" || active === "endlessResult" ? tone : "title", windowWidth, windowHeight);
  }
  if (stage && powerHint && overlays.glow) drawPowerGlow(context, powerHint, stage.player.invincible, windowWidth, windowHeight);
  if (active === "paused" || active === "clear" || active === "gameover" || active === "endlessResult" || active === "perkChoice") {
    const dim = active === "gameover" || active === "endlessResult" ? panelPop(entranceTime()).alpha : 1;
    context.fillStyle = `rgba(23,28,68,${0.28 * dim})`;
    context.fillRect(0, 0, windowWidth, windowHeight);
  }
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  if (victory) {
    // M2.8f F20: reuse one offscreen canvas for every victory still instead of allocating a full-screen one each time.
    stillCanvas ??= platform.createCanvas();
    const frozen = stillCanvas;
    if (frozen.width !== canvas.width || frozen.height !== canvas.height) { frozen.width = canvas.width; frozen.height = canvas.height; }
    const still = frozen.getContext("2d")!;
    still.setTransform(1, 0, 0, 1, 0, 0);
    still.clearRect(0, 0, frozen.width, frozen.height);
    still.drawImage(canvas, 0, 0);
    victoryStill = { canvas: frozen, player: victoryPlayer! };
    context.restore();
    renderVictoryOverlay(tone);
    return;
  }
  if (levelUpVisible) {
    const effectHeight = controls.scheme === "wheel" ? y + height : windowHeight;
    drawLevelUp(context, levelUp, { x: -x / scale, y: -y / scale, width: windowWidth / scale, height: effectHeight / scale }, hudBottom,
      endlessHud.cards);
  }
  if (stage && powerHint && overlays.banner) drawPowerBanner(context, art, powerHint, powerBannerLayout(pause.y + pause.size / 2,
    Math.max(76, screen.hudRightY + HUD_RIGHT.half)),
    { x: -x / scale, width: windowWidth / scale });
  if (stage && overlays.banner && tut) tut.draw(context, art, stage);
  if (active === "loading" || active === "error") drawLoading(context, art, active, retryLevel !== null || mainLoadFailed, canLeaveLoad(),
    isSideLevel(retryLevel ?? 0));
  else if (active === "select") {
    const ap = getAchievementPack();
    const fullOverlay = !!shopView || !!(ap && ap.isOpen());
    if (!fullOverlay) {
      drawLevelSelect(context, art, selection, progress, characters, devBuild, {
        entrance: selectEntrance(entranceTime()), slide: pageFlip ? pageSlide(pageFlip.time, pageFlip.direction) : undefined,
        endlessOpen: endlessOpen(), skin: { equip: shopEquip, owned: shopOwned },
        achBadge: !!(ap && ap.hasUnclaimed()), viewBottom: (screen.windowHeight - screen.y) / screen.scale });
    }
    const open = characterIntro.open;
    if (sideMenu) {
      drawSideMenu(context, art, sideAccess(sideMenu), starWallet.balance, sideProgressView(sideMenu), sideNotice, sideMenu, devBuild);
      if (sideMenu === 4) getLoadedSide4()?.drawToast?.(context, art);
    } else if (sideHub) {
      drawSideHub(context, art, chapter => ({ unlocked: sideAccess(chapter), progress: sideProgressView(chapter) }), devBuild);
    } else if (shopView) {
      drawShop(context, art, shopView, { balance: starWallet.balance, owned: shopOwned, equip: shopEquip, items: shopItems,
        character: selectedCharacter(), dev: devBuild, amenOpen: amenOpen(),
        unlockedCharacters: selection.unlockAll ? undefined : characters.unlockedCharacters }, achViewport());
    } else if (ap && ap.isOpen()) {
      ap.drawPanel(context, art, starWallet.balance, achViewport());
    } else if (open !== null) drawCharacterIntro(context, art, characterIntro,
      selection.unlockAll || characters.unlockedCharacters[open], starWallet.balance, equippedSkinFor(shopEquip, open));
    const amDraw = getAmenPack();
    if (amDraw && amDraw.isRevealOpen()) amDraw.drawReveal(context, art, achViewport());
  }
  else if (active === "storyList") drawStoryList(context, art, storySeen, storyReplayFailed);
  else if (active === "perkChoice" && world?.endless?.perks) drawPerkChoice(context, art, world.endless.perks);
  else if (active === "endlessResult" && world?.endless?.result) {
    const pop = panelPop(entranceTime());
    if (!pop.done) {
      context.save(); context.globalAlpha *= pop.alpha;
      context.translate(DESIGN_WIDTH / 2, 517); context.scale(pop.scale, pop.scale); context.translate(-DESIGN_WIDTH / 2, -517);
    }
    drawEndlessResult(context, art, world.endless.result, newEndlessRecord, undefined, world.endless.perks?.build,
      walletCapsule, world.character);
    if (!pop.done) context.restore();
  }
  else if (active === "clear" && world?.sideMod?.customClear) {
    world.sideMod.drawClear?.(context, art);
  } else {
    drawMenu(context, art, active, titleTime, clearMenu(), controls.scheme, controls.autoDoubleJump,
      difficulty, controls.dragSensitivity, !!world?.endless,
      { x: -x / scale, y: -y / scale, width: windowWidth / scale, height: windowHeight / scale }, entranceTime(), world?.character,
      { show: audio.hasCustomBgm && sideLevel?.chapter !== 4, enabled: audio.bgmEnabled });
    if (active === "clear") world?.sideMod?.drawClear?.(context, art);
  }
  if (endlessEntryOpen) {
    context.fillStyle = "rgba(23,28,68,0.38)";
    context.fillRect(-x / scale, -y / scale, windowWidth / scale, windowHeight / scale);
    if (pickingStartingPerk) drawStartingPerks(context, art, startingPerk);
    else drawEndlessEntry(context, art, endlessCharacter(), endlessBest,
      { count: shopItems.starter, selected: startingPerk, saveError: startingPerkSaveError });
  }
  if (active === "title") {
    drawAgeBadge(context, screen.ageBadge);
    drawBubble(context, art, music, soundBubbleIcon(audio.bgmEnabled, audio.sfxEnabled));
    art.sprite(context, "ui_bubble", control.x, control.y, control.size);
    art.sprite(context, "txt_controls", control.x, control.y);
    art.sprite(context, "ui_bubble", screen.story.x, screen.story.y, screen.story.size);
    text(context, "故事", screen.story.x, screen.story.y, 29);
    drawDifficultySetting(context, art, screen.difficulty, difficulty, screen.difficulty.height);
    if (controlPanel) {
      context.fillStyle = "rgba(23,28,68,0.38)";
      context.fillRect(-x / scale, -y / scale, windowWidth / scale, windowHeight / scale);
      drawControlPanel(context, art, controls.scheme, controls.autoDoubleJump, controls.dragSensitivity, tutNotice);
    }
    if (soundPanel) {
      context.fillStyle = "rgba(23,28,68,0.38)";
      context.fillRect(-x / scale, -y / scale, windowWidth / scale, windowHeight / scale);
      drawSoundSettings(context, art, audio.sfxEnabled, audio.bgmEnabled, true, soundNoticeMs > 0 ? BGM_EMPTY_NOTICE : undefined);
    }
    if (agePanel) {
      context.fillStyle = "rgba(23,28,68,0.38)";
      context.fillRect(-x / scale, -y / scale, windowWidth / scale, windowHeight / scale);
      drawAgeRatingPanel(context, art);
    }
  }
  const toastPack = getAchievementPack();
  if (toastPack) toastPack.drawToast(context, art, Math.max(88, screen.hudRightY + 34));
  context.restore();
}

function frame(now: number) {
  requestAnimationFrame(frame);
  if (!visible) return;
  const elapsed = previousTime === undefined ? 0 : Math.max(0, now - previousTime);
  const resultWasVisible = scene === "clear" && !victory;
  previousTime = now;
  if (scene === "playing" && world && powerHint && !victory) {
    const cue = advancePowerHint(powerHint, elapsed, isWorldFrozen(world));
    if (cue) audio.play(cue, powerHint.character, POWER_HINT.exitVolume);
    if (world.player.invincible <= 0) powerHint = null;
  }
  if (scene === "playing" && world && !victory && tut) tut.advance(elapsed, isWorldFrozen(world));
  if (victory && world) advanceVictory(victory, elapsed, world);
  if (scene === "title") titleTime += elapsed;
  const apFrame = getAchievementPack();
  if (apFrame) apFrame.advanceToast(elapsed);
  const amFrame = getAmenPack();
  if (amFrame) amFrame.advanceReveal(elapsed);
  if (soundNoticeMs > 0) soundNoticeMs = Math.max(0, soundNoticeMs - elapsed);
  if (sideMenu === 4) getLoadedSide4()?.stepToast?.(elapsed);
  syncCustomBgm(elapsed);
  if (scene === "story" && story) {
    accumulator += Math.min(elapsed, TICK_MS * MAX_FRAME_STEPS);
    const ticks = Math.floor(accumulator / TICK_MS);
    story.playback.ticks += ticks;
    accumulator -= ticks * TICK_MS;
  }
  if ((scene === "playing" || scene === "clear") && world && !isWorldFrozen(world) && !(victory && world.settlement)) {
    accumulator += Math.min(elapsed, TICK_MS * MAX_FRAME_STEPS);
    for (let step = 0; accumulator >= TICK_MS && step < MAX_FRAME_STEPS; step++) {
      accumulator -= TICK_MS;
      const wasFighting = !!(world.arena && world.arena.phase === "fight");
      const previousEndlessWorld = world.endless ? world.endless.world : undefined;
      stepPlay(world, controls, victory !== null);
      const fighting = !!(world.arena && world.arena.phase === "fight");
      if (!wasFighting && fighting && world.session.bossHp === null && showSideBossLine(0, "playing")) break;
      if (world.endless && world.endless.world !== previousEndlessWorld) {
        void art.loadTone(backgroundTone(LEVELS[(world.endless.world - 1) * 3].background)).catch(() => {});
        void activateWorldSkin(world.endless.world, art, true);
      }
      const power = powerHintEvent(world);
      if (power) powerHint = refreshPowerHint(powerHint, power);
      if (tut) tut.onWorldTick(world, controls.scheme, controls.autoDoubleJump);
      const bossFx = getBossFx();
      const fxSounds = world.arena && bossFx && bossFx.onTick ? bossFx.onTick(world) : [];
      const sfxW = activeSfxWorld(), apTick = getAchievementPack();
      if (apTick) apTick.onWorldTick(world);
      for (const sound of world.sounds) {
        if (sound === "new_friend" && resultFx && world.settlement && !resultCrownsReady(resultFx, world.settlement)) {
          resultFx.friendPending = true;
        } else audio.play(sound, world.character, 1, sfxW);
      }
      for (const sound of fxSounds) if (!world.sounds.includes(sound)) audio.play(sound, world.character, 1, sfxW);
      if (world.endless && world.endless.perks && world.endless.perks.offers.length) {
        accumulator = 0; audio.stopEffects(); break;
      }
      if (!victory && !(world.sideMod && world.sideMod.customTransition)) {
        victory = beginVictory(world);
        if (victory) { victoryStill = null; controls.reset(); }
      }
      if (scene === "playing" && (world.result === "clear" || world.result === "gameover")) { finishLevel(); break; }
    }
  }
  const smF = world ? world.sideMod : undefined;
  if (scene === "playing" && world && world.result === "finishing" && smF && smF.customTransition) {
    if (smF.stepTransition) smF.stepTransition(world, elapsed);
    finishLevel();
  }
  if (scene === "playing" && world && world.endless && world.player.state !== "dead") {
    advanceLevelUp(levelUp, world.endless.tier, elapsed, !!powerHint && powerHint.elapsed < POWER_HINT.duration, isWorldFrozen(world));
  }
  if (victory && world && advanceVictory(victory, 0, world)) {
    victory = null;
    victoryStill = null;
    if (resultFx) resultFx.cloudEntrance = true;
    if (!showSideBossLine(1, "clear")) world.sideMod?.onClear?.(world);
  }
  if (scene === "clear" && world && !victory && world.sideMod?.customClear) {
    world.sideMod.stepClear?.(resultWasVisible ? elapsed : 0);
  } else if (scene === "clear" && world?.settlement && resultFx && !victory) {
    world.sideMod?.stepClear?.(resultWasVisible ? elapsed : 0);
    for (const sound of advanceResultFx(resultFx, world.settlement, resultWasVisible ? elapsed : 0, world.paused)) audio.play(sound);
    if (resultFx.friendPending && resultCrownsReady(resultFx, world.settlement)) {
      audio.play("new_friend");
      resultFx.friendPending = false;
    }
  }
  const shown = activeScene();
  if (walletCapsule && (shown === "clear" || shown === "endlessResult")) {
    const settlement = world?.settlement;
    const starsReady = shown === "endlessResult" || (!!settlement
      && settlement.shownMedals === settlement.medals && !world?.paused);
    advanceWalletCapsule(walletCapsule, elapsed, starsReady);
  }
  if (shown !== entranceScene) {
    entranceScene = shown;
    sceneAge = 0;
    entranceSkipped = false;
  } else sceneAge += elapsed;
  if (pageFlip) {
    pageFlip.time += elapsed;
    if (scene !== "select" || pageFlip.time >= ENTRANCE.slide) pageFlip = null;
  }
  render(accumulator / TICK_MS);
}

requestAnimationFrame(frame);
function loadMainAssets() {
  mainLoadFailed = false;
  scene = "loading";
  void art.load().then(() => {
    scene = "title";
    void preloadStoryPackage();
    void preloadSfxPackage();
    void preloadSkinPack().then(ok => { if (ok) equippedSkinId(selectedCharacter()); });
    if (characters.unlockedCharacters[4]) equippedSkinId(4);
    void preloadAchievementPack().then(ok => { if (ok) bootAch(); });
    void ensureTutorialModule().then(m => { tut = m; });
    if (visible) audio.startMusic();
  }).catch((error: unknown) => {
    scene = "error";
    mainLoadFailed = true; // M2.8f G22: offer Retry instead of "reopen the mini game"
    console.error(error);
  });
}
loadMainAssets();
// M2.8f G15: calls/alarms can interrupt audio without onHide; resume the BGM when they end.
platform.onAudioInterruptionBegin?.(() => audio.stopEffects());
platform.onAudioInterruptionEnd?.(() => { if (visible) { audio.startMusic(); syncCustomBgm(); } });
// M2.8f G17 + M2.13 §3.6: log memory pressure and drop caches plus textures unused by the current scene.
platform.onMemoryWarning?.(result => {
  console.warn("内存告警", result?.level);
  const activeSide = sideLevel?.chapter ?? sideMenu ?? undefined;
  const inCampaignStage = !sideLevel && (scene === "playing" || scene === "clear" || scene === "gameover"
    || scene === "endlessResult" || victory !== null);
  const endlessWorld = world?.endless?.world;
  const keepTone = inCampaignStage
    ? backgroundTone(endlessWorld === undefined ? level.background : LEVELS[(endlessWorld - 1) * 3].background)
    : scene === "select" && !sideHub && !sideMenu
      ? backgroundTone(LEVELS[selection.page * 3].background)
      : undefined;
  const keepBoss = !sideLevel && inCampaignStage && level.kind === "boss" && !world?.endless
    ? BOSS_ORDER[level.world - 1]
    : undefined;
  releaseThumbs();
  if (!inCampaignStage && !sideLevel) clearWorldSkin(art);
  const spMem = getSkinPack();
  if (spMem && spMem.releaseUnused) spMem.releaseUnused();
  const amMem = getAmenPack();
  if (amMem) amMem.releaseUnused();
  art.handleMemoryWarning({ tone: keepTone, boss: keepBoss, side: activeSide });
});
