import {
  AUTO_RISE_CAMERA_END, CAMERA_LINE, CHECKPOINT_CAMERA_LINE, DEATH_MARGIN, FALL_CAP, FINISH_FRAMES, INITIAL_LIVES, INITIAL_SECONDS,
  LAND_BASE, MARKER, OBJECT, TICKS_PER_SECOND, VIEW, WARNING_SECONDS,
} from "./constants.ts";
import { collide, enterDeath } from "./collide.ts";
import { advanceEffects } from "./effects.ts";
import { advanceObject, createObjects, isPlatform, objectBox } from "./objects.ts";
import { spawnPlayer, stepPlayer } from "./player.ts";
import { advanceSettlement, scoreOnClear } from "./score.ts";
import type { InputSnapshot, LevelRows, World } from "./types.ts";

function playerAtMarker(objects: World["objects"], marker: number) {
  const platform = objects.find(obj => obj.type === OBJECT.platform && obj.param === marker);
  if (!platform) throw new Error(`Missing starting/checkpoint platform with marker ${marker}`);
  const { width } = objectBox(platform.type);
  return spawnPlayer(platform.x + Math.floor(width / 2), platform.y + LAND_BASE);
}

export function createWorld(rows: LevelRows, random = Math.random, boss = false): World {
  const objects = createObjects(rows);
  const player = playerAtMarker(objects, MARKER.start);
  // x.java:2219–2220 and 3166–3172 pick the first -5 marker, including disappearing platforms.
  // TODO(ask): 4-2 has no -5 marker: the generator crops its original y=111 finish platforms.
  const goal = objects.find(obj => isPlatform(obj.type) && obj.param === MARKER.goal)?.y ?? null;
  const autoRiseLine = objects.find(obj => obj.type === OBJECT.platform && obj.param === MARKER.autoRise)?.y ?? null;
  const top = Math.min(...rows.map(([, y]) => y));
  const cameraTop = Math.max(0, top - VIEW);
  // TODO(ask): Confirm the starting framing. x.java:2182 reads original background-map height.
  const camera = Math.max(cameraTop, player.y - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE);
  const mapHeight = camera - cameraTop + VIEW;
  return {
    rows, objects, player, random, goal, autoRiseLine, autoRiseUsed: false,
    finishOnGoalLanding: !boss && autoRiseLine !== null,
    camera, previousCamera: camera, cameraTop, mapHeight, tick: 0, paused: false,
    checkpoint: MARKER.start, result: "playing", lives: INITIAL_LIVES, medals: 0,
    seconds: INITIAL_SECONDS, score: 0, finishFrames: 0, settlement: null, medalChain: 0, enemyChain: 0,
    extraLifeAwarded: false, extraLifeFlash: 0, combo: null, coins: [], sounds: [],
  };
}

function loseLife(world: World) {
  world.extraLifeAwarded = false;
  if (--world.lives === 0) {
    world.result = "gameover";
    world.sounds.push("gameover");
    return;
  }
  // x.java:3778–3792 re-enters case 13. It reloads the layout and visits
  // the last marked -1/-2/-3 platform (2163–2193), then restarts the clock (2222).
  world.objects = createObjects(world.rows);
  world.player = playerAtMarker(world.objects, world.checkpoint);
  world.camera = Math.max(world.cameraTop, world.player.y - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE);
  world.previousCamera = world.camera;
  world.medals = world.score = world.medalChain = world.enemyChain = 0;
  world.coins = [];
  world.combo = null;
  world.seconds = INITIAL_SECONDS;
  world.extraLifeFlash = 0;
  world.autoRiseUsed = false;
  world.finishFrames = 0;
  world.result = "playing";
}

export function stepWorld(world: World, input: Readonly<InputSnapshot>) {
  world.sounds.length = 0;
  if (world.paused) return;
  if (world.settlement) {
    if (advanceSettlement(world.settlement)) world.sounds.push("score_roll");
    return;
  }
  if (world.result === "gameover") return;
  const finishing = world.result === "finishing";
  world.tick++;
  world.previousCamera = world.camera;
  const p = world.player;
  if (p.invincible > 0) p.invincible--;
  if (p.blink > 0) p.blink--;
  if (world.extraLifeFlash > 0) world.extraLifeFlash--;
  advanceEffects(world);
  for (const obj of world.objects) advanceObject(obj, world.camera);

  if (!finishing && world.tick % TICKS_PER_SECOND === 0 && world.seconds > 0) {
    world.seconds--;
    if (world.seconds === 0 && p.state !== "dead") {
      p.px = p.x;
      p.py = p.y;
      p.landed = p.previouslyLanded = false;
      enterDeath(world);
      return;
    }
    if (world.seconds > 0 && world.seconds < WARNING_SECONDS && p.state !== "dead") {
      world.sounds.push("time_warn");
    }
  }

  if (stepPlayer(p, input, world.tick)) world.sounds.push("double_jump");
  if (p.state === "dead") {
    if (p.vy === FALL_CAP && p.y > world.camera + VIEW + DEATH_MARGIN) {
      loseLife(world);
      return;
    }
  } else {
    collide(world);
    if (world.player.state !== "dead") {
      if (!finishing && !world.finishOnGoalLanding && world.goal !== null && p.y < world.goal) {
        // TODO(boss): Boss stages will enter their arena sequence here in M2.1 step 2.
        world.result = "finishing";
        world.sounds.push("clear");
      }
      if (p.state === "autoRise") {
        // q.java case 13 checks the camera from the preceding update and keeps the saved vertical speed.
        if (world.camera <= world.cameraTop + AUTO_RISE_CAMERA_END) {
          p.state = "fall";
          p.age = p.heldGravity = 0;
        }
      } else if (world.result === "playing" && world.goal !== null && world.autoRiseLine !== null && !world.autoRiseUsed
        && p.py >= world.autoRiseLine && p.y < world.autoRiseLine && p.y > world.goal) {
        p.state = "autoRise";
        p.age = 0;
        p.landed = false;
        world.autoRiseUsed = true;
      }
      world.camera = Math.max(world.cameraTop, Math.min(world.camera, p.y - VIEW * CAMERA_LINE));
      if (p.y > world.camera + VIEW + DEATH_MARGIN) enterDeath(world);
    }
  }

  if (finishing && ++world.finishFrames === FINISH_FRAMES) {
    world.result = "clear";
    world.settlement = scoreOnClear(world.score, world.medals, world.seconds);
  }
}
