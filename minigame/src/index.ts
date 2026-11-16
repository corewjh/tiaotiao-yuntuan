import levelData from "../../data/levels.json";
import { JOYSTICK, MAX_FRAME_STEPS, TICK_MS } from "./core/constants.ts";
import type { World } from "./core/types.ts";
import { createWorld, stepWorld } from "./core/world.ts";
import { Controller } from "./input/controller.ts";
import { createAudio } from "./platform/audio.ts";
import { platform, useDevKeyboard } from "./platform/wx.ts";
import type { TouchEvent } from "./platform/wx.ts";
import { Artwork, DESIGN_HEIGHT, DESIGN_WIDTH, TONES } from "./render/artwork.ts";
import { drawJoystick, drawWorld, text } from "./render/renderer.ts";
import { actionAt, drawMenu, LEVELS } from "./scenes/menu.ts";
import type { Action, Level, Scene } from "./scenes/menu.ts";

const canvas = platform.createCanvas();
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("无法创建小游戏画布");
const context = ctx;
const art = new Artwork();
const controls = new Controller();
const audio = createAudio();
const devKeyboard = useDevKeyboard();
let scene: Scene = "loading";
let level: Level = "0";
let world: World | null = null;
let visible = true;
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
  return { ratio, windowWidth, windowHeight, x, y, width, height, scale };
}
screen = fitCanvas();
platform.onWindowResize?.(() => {
  screen = fitCanvas();
  controls.reset();
});

function startLevel(key: Level) {
  level = key;
  world = createWorld(levelData[key]);
  scene = "playing";
  accumulator = 0;
  controls.reset();
  audio.play("jump");
}

function choose(action: Action) {
  if (action === "music") {
    audio.toggleMusic();
    audio.play("ui_tap");
    return;
  }
  audio.startMusic();
  audio.play(action === "title" || action === "select" ? "ui_back" : "ui_tap");
  if (action === "start" || action === "select") {
    scene = "select";
    world = null;
  } else if (action === "title") {
    scene = "title";
    world = null;
  } else {
    startLevel(action === "retry" ? level : action);
  }
}

platform.onTouchStart(({ changedTouches }) => {
  for (const touch of changedTouches) {
    const x = touch.clientX - screen.x;
    const y = touch.clientY - screen.y;
    if (x < 0 || x > screen.width || y < 0) continue;
    if (scene === "playing") {
      if (y >= screen.height && y < screen.height + JOYSTICK.area) {
        controls.joystick.start(touch.identifier, touch.clientX, touch.clientY);
      }
    } else if (y <= screen.height) {
      const action = actionAt(scene, x / screen.scale, y / screen.scale);
      if (action) choose(action);
      break;
    }
  }
});
platform.onTouchMove(({ changedTouches }) => {
  if (scene !== "playing") return;
  for (const point of changedTouches) controls.move(point.identifier, point.clientX, point.clientY);
});
const releaseTouch = ({ changedTouches }: TouchEvent) => {
  for (const point of changedTouches) controls.joystick.end(point.identifier);
};
platform.onTouchEnd(releaseTouch);
platform.onTouchCancel(releaseTouch);

if (devKeyboard) {
  if (platform.onKeyDown && platform.onKeyUp) {
    platform.onKeyDown(event => { if (scene === "playing") controls.keyDown(event); });
    platform.onKeyUp(event => controls.keyUp(event));
  } else if (typeof window !== "undefined") {
    window.addEventListener("keydown", event => { if (scene === "playing") controls.keyDown(event); });
    window.addEventListener("keyup", event => controls.keyUp(event));
  }
}
platform.onHide(() => {
  visible = false;
  previousTime = undefined;
  accumulator = 0;
  controls.reset();
  audio.suspend();
});
platform.onShow(() => {
  visible = true;
  previousTime = undefined;
  audio.startMusic();
});

function render(alpha: number) {
  const { ratio, windowWidth, windowHeight, x, y, width, height, scale } = screen;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillStyle = "#e1f3fc";
  context.fillRect(0, 0, windowWidth, windowHeight);
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.translate(x, y);
  context.scale(scale, scale);
  if (scene === "loading" || scene === "error") {
    text(context, scene === "loading" ? "正在加载" : "加载失败，请重新打开小游戏", DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, 31);
  } else {
    if (world) drawWorld(context, art, world, TONES[LEVELS.indexOf(level)], scene === "playing" ? alpha : 1);
    drawMenu(context, art, scene, devKeyboard, audio.musicEnabled, world?.settlement ?? null);
  }
  context.restore();
  if (scene === "playing" && world) drawJoystick(context, art, controls.joystick, x, y + height, width, world.player);
}

function frame(now: number) {
  requestAnimationFrame(frame);
  if (!visible) return;
  const elapsed = previousTime === undefined ? 0 : Math.max(0, now - previousTime);
  previousTime = now;
  if ((scene === "playing" || scene === "clear") && world) {
    accumulator += Math.min(elapsed, TICK_MS * MAX_FRAME_STEPS);
    for (let step = 0; accumulator >= TICK_MS && step < MAX_FRAME_STEPS; step++) {
      accumulator -= TICK_MS;
      stepWorld(world, controls.take());
      for (const sound of world.sounds) audio.play(sound);
      if (scene === "playing" && (world.result === "clear" || world.result === "gameover")) {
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
  if (visible) audio.startMusic();
}).catch((error: unknown) => {
  scene = "error";
  console.error(error);
});
