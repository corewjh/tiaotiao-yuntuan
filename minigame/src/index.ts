import { LEVELS } from "./core/levels.ts";
import { BOSS_ORDER } from "./core/boss/animation.ts";
import { selectCharacter, unlockCharacter } from "./core/characterProgress.ts";
import { JOYSTICK, MAX_FRAME_STEPS, TICK_MS, VIEW } from "./core/constants.ts";
import { FINAL_LEVEL_ID, recordClear } from "./core/progress.ts";
import { fastForwardSettlement, takeNewFriendSound } from "./core/score.ts";
import type { Difficulty, World } from "./core/types.ts";
import { createWorld } from "./core/world.ts";
import { LevelSession } from "./core/session.ts";
import { Controller } from "./input/controller.ts";
import { createAudio, musicForWorld } from "./platform/audio.ts";
import { preloadStoryPackage } from "./platform/story.ts";
import { loadAutoDoubleJump, loadCharacters, loadControlScheme, loadDifficulty, loadDragSensitivity, loadProgress,
  saveAutoDoubleJump, saveCharacters, saveControlScheme, saveDifficulty, saveDragSensitivity, saveProgress } from "./platform/storage.ts";
import { configureSharing, platform, useDevKeyboard } from "./platform/wx.ts";
import { Artwork, backgroundTone, DESIGN_HEIGHT, DESIGN_WIDTH } from "./render/artwork.ts";
import { drawJoystick, drawSky, drawWorld } from "./render/renderer.ts";
import { drawLevelSelect, selectActionAt } from "./scenes/levelSelect.ts";
import type { Selection, SelectAction } from "./scenes/levelSelect.ts";
import { actionAt, clearContinuation, CONTROL_BUBBLE, drawBubble, drawControlPanel, drawLoading, drawMenu,
  DIFFICULTY_BUBBLE, drawDifficultySetting, MUSIC_BUBBLE, PAUSE_BUBBLE } from "./scenes/menu.ts";
import type { Action, Bubble, Scene } from "./scenes/menu.ts";
import { stepPlay } from "./scenes/play.ts";

configureSharing();
const canvas = platform.createCanvas();
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("无法创建小游戏画布");
const context = ctx;
const art = new Artwork();
const controls = new Controller(loadControlScheme(), loadAutoDoubleJump(), loadDragSensitivity());
const audio = createAudio();
const devKeyboard = useDevKeyboard();
const devBuild = platform.getAccountInfoSync?.().miniProgram.envVersion === "develop" || devKeyboard;
const progress = loadProgress();
const characters = loadCharacters(progress);
const selection: Selection = { page: 0, unlockAll: false, showFinalRequirements: false,
  devCharacter: null, lockedCharacterHint: null };
let scene: Scene = "loading";
let level = LEVELS[0];
let world: World | null = null;
let levelSession: LevelSession | null = null;
let difficulty: Difficulty = loadDifficulty();
let retryLevel: number | null = null;
let visible = true;
let controlPanel = false;
let titleTime = 0;
let accumulator = 0;
let previousTime: number | undefined;
let screen: ReturnType<typeof fitCanvas>;

function fitCanvas() {
  const { windowWidth, windowHeight, pixelRatio, safeArea } =
    platform.getWindowInfo?.() ?? platform.getSystemInfoSync();
  const ratio = pixelRatio > 0 ? pixelRatio : 1;
  canvas.width = Math.round(windowWidth * ratio);
  canvas.height = Math.round(windowHeight * ratio);
  const top = Math.max(0, safeArea?.top ?? 0);
  const bottom = Math.min(windowHeight, safeArea?.bottom ?? windowHeight);
  const side = Math.max(0, safeArea?.left ?? 0);
  const right = Math.min(windowWidth, safeArea?.right ?? windowWidth);
  const availableHeight = bottom - top;
  const scale = Math.max(1 / DESIGN_WIDTH, Math.min((right - side) / DESIGN_WIDTH,
    (availableHeight - JOYSTICK.area) / DESIGN_HEIGHT));
  const width = DESIGN_WIDTH * scale;
  const height = DESIGN_HEIGHT * scale;
  const x = side + (right - side - width) / 2;
  const y = top + Math.max(0, (availableHeight - height - JOYSTICK.area) / 2);
  const capsule = platform.getMenuButtonBoundingClientRect?.();
  function clearCapsule(bubble: Bubble): Bubble {
    if (!capsule || capsule.right <= capsule.left || capsule.bottom <= capsule.top) return bubble;
    const radius = bubble.size * scale / 2;
    const cx = x + bubble.x * scale;
    const cy = y + bubble.y * scale;
    const gap = 4;
    if (cx + radius + gap <= capsule.left || cx - radius - gap >= capsule.right
      || cy + radius + gap <= capsule.top || cy - radius - gap >= capsule.bottom) return bubble;
    return { ...bubble, y: (capsule.bottom + gap + radius - y) / scale };
  }
  const music = clearCapsule(MUSIC_BUBBLE);
  const control = clearCapsule(CONTROL_BUBBLE);
  return { ratio, windowWidth, windowHeight, x, y, width, height, scale, music, control,
    difficulty: { ...DIFFICULTY_BUBBLE, y: Math.max(music.y, control.y) + 90 },
    pause: clearCapsule(PAUSE_BUBBLE) };
}
screen = fitCanvas();
platform.onWindowResize?.(() => {
  screen = fitCanvas();
  controls.reset();
});

async function startLevel(id: number) {
  const selected = LEVELS.find(entry => entry.id === id);
  if (!selected || (!progress[id].unlocked && !selection.unlockAll)) return;
  scene = "loading";
  world = null;
  levelSession = new LevelSession(difficulty);
  retryLevel = null;
  controls.reset();
  if (selected.kind === "boss") {
    try {
      await art.loadBoss();
    } catch (error) {
      console.warn("Boss 素材加载失败", error);
      retryLevel = id;
      scene = "error";
      return;
    }
  }
  void audio.setMusic(musicForWorld(selected.world));
  level = selected;
  selection.page = level.world - 1;
  world = createWorld(level.rows, undefined, level.kind === "boss" ? BOSS_ORDER[level.world - 1] : null,
    selection.devCharacter ?? characters.character, levelSession);
  world.paused = !visible;
  scene = "playing";
  accumulator = 0;
  if (visible) audio.play("jump");
}

function activeScene(): Scene {
  return scene === "playing" && world?.paused ? "paused" : scene;
}

function clearMenu() {
  const settlement = world?.settlement;
  return settlement ? { settlement, continuation: clearContinuation(level.id, progress) } : null;
}

function pauseGame() {
  if (scene !== "playing" || !world) return;
  world.paused = true;
  controls.reset();
  audio.stopEffects();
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
    if (!world?.settlement) return;
    const sound = fastForwardSettlement(world.settlement);
    if (sound) audio.play(sound);
    const newFriend = takeNewFriendSound(world.settlement);
    if (newFriend) audio.play(newFriend);
    return;
  }
  if (action === "controls" || action === "closeControls") {
    controlPanel = action === "controls";
    audio.play(controlPanel ? "ui_tap" : "ui_back");
    return;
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
    audio.toggleMusic();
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
    audio.play("ui_tap");
    return;
  }
  const toSelect = action === "select" || action === "selectFinalRequirements";
  audio.play(action === "title" || toSelect ? "ui_back" : "ui_tap");
  if (action === "start" || toSelect) {
    scene = "select";
    selection.showFinalRequirements = action === "selectFinalRequirements";
    selection.lockedCharacterHint = null;
    world = null;
    levelSession = null;
    void audio.setMusic("title");
    // Warm up the portrait atlases in the background. Entering a Boss stage still awaits its assets.
    void art.loadBoss().catch(() => {});
  } else if (action === "title") {
    scene = "title";
    titleTime = 0;
    world = null;
    levelSession = null;
    void audio.setMusic("title");
  } else {
    void startLevel(action === "retry" ? retryLevel ?? level.id : action);
  }
}

function chooseStage(action: SelectAction) {
  selection.lockedCharacterHint = null;
  if (typeof action === "object") {
    const id = action.character;
    if (selectCharacter(characters, id)) {
      selection.devCharacter = null;
      saveCharacters(characters);
    } else if (selection.unlockAll) {
      selection.devCharacter = id;
    } else {
      selection.lockedCharacterHint = id;
    }
  } else if (action === "previous" || action === "next") {
    selection.page += action === "next" ? 1 : -1;
  } else if (action === "unlockAll") {
    selection.unlockAll = !selection.unlockAll;
    if (!selection.unlockAll) selection.devCharacter = null;
  } else if (action === "closeRequirements") {
    selection.showFinalRequirements = false;
  } else if (action === FINAL_LEVEL_ID && !progress[action].unlocked && !selection.unlockAll) {
    selection.showFinalRequirements = true;
  } else {
    choose(action);
    return;
  }
  audio.play("ui_tap");
}

platform.onTouchStart(({ changedTouches }) => {
  const active = activeScene();
  for (const touch of changedTouches) {
    const x = touch.clientX - screen.x;
    const y = touch.clientY - screen.y;
    if (active === "select") {
      const action = selectActionAt(selection, devBuild, x / screen.scale, y / screen.scale);
      if (action !== undefined) {
        chooseStage(action);
        return;
      }
      continue;
    }
    const action = actionAt(active, x / screen.scale, y / screen.scale, screen, controlPanel,
      retryLevel !== null, clearMenu(), controls.scheme);
    if (action) {
      choose(action);
      return;
    }
    const touchTop = controls.scheme === "drag" ? 0 : screen.height;
    if (active === "playing" && world && x >= 0 && x <= screen.width
      && y >= touchTop && y < screen.height + JOYSTICK.area) {
      controls.start(touch, Date.now(), world.player.x, { design: screen.scale, world: screen.width / VIEW });
    }
  }
});
platform.onTouchMove(({ changedTouches }) => {
  if (activeScene() !== "playing") return;
  for (const point of changedTouches) controls.move(point);
});
platform.onTouchEnd(({ changedTouches }) => {
  const time = Date.now();
  for (const point of changedTouches) controls.end(point, time);
});
platform.onTouchCancel(({ changedTouches }) => {
  for (const point of changedTouches) controls.cancel(point.identifier);
});

if (devKeyboard) {
  console.info("开发版键盘：A/D 左右移动，Q/W/E 或空格二段跳");
  if (platform.onKeyDown && platform.onKeyUp) {
    platform.onKeyDown(event => { if (activeScene() === "playing") controls.keyDown(event); });
    platform.onKeyUp(event => controls.keyUp(event));
  } else if (typeof window !== "undefined") {
    window.addEventListener("keydown", event => { if (activeScene() === "playing") controls.keyDown(event); });
    window.addEventListener("keyup", event => controls.keyUp(event));
  }
}
platform.onHide(() => {
  visible = false;
  previousTime = undefined;
  audio.suspendMusic();
  if (scene === "playing") pauseGame();
  else audio.stopEffects();
});
platform.onShow(() => {
  visible = true;
  previousTime = undefined;
  audio.startMusic();
});

function render(alpha: number) {
  const { ratio, windowWidth, windowHeight, x, y, width, height, scale, music, control, pause } = screen;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const active = activeScene();
  const tone = backgroundTone(level.background);
  const stage = scene === "playing" || scene === "gameover" ? world : null;
  if (active === "loading" || active === "error") {
    context.fillStyle = "#e1f3fc";
    context.fillRect(0, 0, windowWidth, windowHeight);
  } else if (stage) {
    const stageAlpha = scene === "playing" ? alpha : 1;
    drawSky(context, art, stage, tone, stageAlpha, windowWidth, windowHeight, y);
    context.save();
    context.beginPath();
    context.rect(x, y, width, height);
    context.clip();
    context.translate(x, y);
    context.scale(scale, scale);
    drawWorld(context, art, stage, stageAlpha);
    if (scene === "playing") drawBubble(context, art, pause, "ui_icon_pause");
    context.restore();
    if (scene === "playing" && controls.scheme === "wheel") {
      drawJoystick(context, art, controls.joystick, x, y + height, width, stage.player);
    }
  } else {
    art.cover(context, active === "clear" ? tone : "title", windowWidth, windowHeight);
  }
  if (active === "paused" || active === "clear" || active === "gameover") {
    context.fillStyle = "rgba(23,28,68,0.28)";
    context.fillRect(0, 0, windowWidth, windowHeight);
  }
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  if (active === "loading" || active === "error") drawLoading(context, art, active, retryLevel !== null);
  else if (active === "select") drawLevelSelect(context, art, selection, progress, characters, devBuild);
  else drawMenu(context, art, active, titleTime, clearMenu(), controls.scheme, controls.autoDoubleJump,
    difficulty, controls.dragSensitivity);
  if (active === "title") {
    drawBubble(context, art, music, audio.musicEnabled ? "ui_icon_music_on" : "ui_icon_music_off");
    art.sprite(context, "ui_bubble", control.x, control.y, control.size);
    art.sprite(context, "txt_controls", control.x, control.y);
    drawDifficultySetting(context, art, screen.difficulty, difficulty, screen.difficulty.height);
    if (controlPanel) {
      context.fillStyle = "rgba(23,28,68,0.38)";
      context.fillRect(-x / scale, -y / scale, windowWidth / scale, windowHeight / scale);
      drawControlPanel(context, art, controls.scheme, controls.autoDoubleJump, controls.dragSensitivity);
    }
  }
  context.restore();
}

function frame(now: number) {
  requestAnimationFrame(frame);
  if (!visible) return;
  const elapsed = previousTime === undefined ? 0 : Math.max(0, now - previousTime);
  previousTime = now;
  if (scene === "title") titleTime += elapsed;
  if ((scene === "playing" || scene === "clear") && world && !world.paused) {
    accumulator += Math.min(elapsed, TICK_MS * MAX_FRAME_STEPS);
    for (let step = 0; accumulator >= TICK_MS && step < MAX_FRAME_STEPS; step++) {
      accumulator -= TICK_MS;
      const wasFighting = world.arena?.phase === "fight";
      stepPlay(world, controls);
      const fighting = world.arena?.phase === "fight";
      if (fighting !== wasFighting) void audio.setMusic(fighting ? "boss" : musicForWorld(level.world));
      for (const sound of world.sounds) audio.play(sound);
      if (scene === "playing" && (world.result === "clear" || world.result === "gameover")) {
        if (world.result === "clear" && world.settlement) {
          recordClear(progress, level.id, world.settlement);
          saveProgress(progress);
          world.settlement.newFriend = unlockCharacter(characters, level.id);
          if (world.settlement.newFriend !== undefined) saveCharacters(characters);
        }
        scene = world.result;
        controls.reset();
        accumulator = 0;
        break;
      }
    }
  }
  render(accumulator / TICK_MS);
}

requestAnimationFrame(frame);
void art.load().then(() => {
  scene = "title";
  void preloadStoryPackage();
  if (visible) audio.startMusic();
}).catch((error: unknown) => {
  scene = "error";
  console.error(error);
});
