import {
  ARENA_CLOUD_TICKS, AUTO_RISE_CAMERA_END, CAMERA_LINE, CHARACTER, CHECKPOINT_CAMERA_LINE, DEATH_MARGIN, FALL_CAP, FINISH_FRAMES, INITIAL_LIVES,
  ENDLESS, INITIAL_SECONDS, JUMP, LAND_BASE, MAGNET_VIEW, MARKER, OBJECT, PLATFORM_OFFSET, TICKS_PER_SECOND, VIEW, WARNING_SECONDS,
} from "./constants.ts";
import { advanceCurseShots, attractMedals, attractsMedals } from "./characterPowers.ts";
import { collide, enterDeath } from "./collide.ts";
import { advanceEffects } from "./effects.ts";
import { ENDLESS_START_ROWS } from "./endless.ts";
import { EndlessRun } from "./endlessRun.ts";
import type { EndlessRunOptions, EndlessSettlement } from "./endlessRun.ts";
import { advanceObject, createObjects, isPlatform, objectBox } from "./objects.ts";
import { spawnPlayer, startBounce, stepPlayer } from "./player.ts";
import { createRunModifiers, DEFAULT_RUN_MODIFIERS } from "./runModifiers.ts";
import { LevelSession } from "./session.ts";
import { advanceSettlement, scoreOnClear, takeNewFriendSound } from "./score.ts";
import type { CharacterId, InputSnapshot, LevelRows, World } from "./types.ts";
import type { WeatherOptions } from "./weather.ts";
import { createWeather } from "./weatherHook.ts";
import type { BossId } from "./boss/animation.ts";
import { BOSS_EXIT_FRAMES, createArena, ENTRY_CAMERA_STEP, ENTRY_FRAME, resetArena } from "./boss/arena.ts";
import type { BossClass } from "./boss/arena.ts";

function playerAtMarker(objects: World["objects"], marker: number, character: CharacterId) {
  const platform = objects.find(obj => obj.type === OBJECT.platform && obj.param === marker);
  if (!platform) throw new Error(`Missing starting/checkpoint platform with marker ${marker}`);
  const { width } = objectBox(platform.type);
  return spawnPlayer(platform.x + Math.floor(width / 2), platform.y + LAND_BASE, character);
}

export function createWorld(rows: LevelRows, random = Math.random,
                            boss: BossId | BossClass | null = null,
                            character: CharacterId = CHARACTER.white, session = new LevelSession(),
                            weather?: WeatherOptions, skin?: string): World {
  const objects = createObjects(rows);
  const player = playerAtMarker(objects, MARKER.start, character);
  if (skin) player.skin = skin;
  // x.java:2219–2220 and 3166–3172 pick the first -5 marker, including disappearing platforms.
  const goal = objects.find(obj => isPlatform(obj.type) && obj.param === MARKER.goal)?.y ?? null;
  const autoRiseLine = objects.find(obj => obj.type === OBJECT.platform && obj.param === MARKER.autoRise)?.y ?? null;
  const top = Math.min(...rows.map(([, y]) => y));
  const cameraTop = Math.max(0, top - VIEW);
  // TODO(ask): Confirm the starting framing. x.java:2182 reads original background-map height.
  const camera = Math.max(cameraTop, player.y - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE);
  const mapHeight = camera - cameraTop + VIEW;
  const difficulty = session.difficulty;
  const arena = createArena(boss, difficulty);
  if (arena?.boss && session.bossHp !== null) arena.boss.hp = Math.min(session.bossHp, arena.boss.maxHp);
  return {
    endless: null, weather: weather ? createWeather(weather) : null,
    modifiers: DEFAULT_RUN_MODIFIERS, session, difficulty, arenaCloud: null,
    character, rows, objects, player, random, goal, autoRiseLine, autoRiseUsed: false,
    arena, finishOnGoalLanding: boss === null && autoRiseLine !== null,
    camera, previousCamera: camera, cameraTop, mapHeight, tick: 0, paused: false,
    checkpoint: MARKER.start, checkpointSnapshots: {}, lastCheckpointSnapshot: null,
    result: "playing", lives: INITIAL_LIVES, medals: 0,
    seconds: INITIAL_SECONDS, score: 0, finishFrames: 0, settlement: null, medalChain: 0, enemyChain: 0,
    extraLifeAwarded: false, extraLifeFlash: 0, combo: null, coins: [], curseShots: [], sounds: [],
  };
}

export function createEndlessWorld(seed: number, character: CharacterId = CHARACTER.white,
                                   onEndlessDeath?: (result: EndlessSettlement) => void, options?: EndlessRunOptions,
                                   skin?: string): World {
  const world = createWorld(ENDLESS_START_ROWS, undefined, null, character, undefined, undefined, skin);
  world.endless = new EndlessRun(seed, onEndlessDeath, options);
  if (options?.startingPerk && world.endless.perks) world.modifiers = createRunModifiers(world.endless.perks);
  world.cameraTop = -Infinity;
  world.camera = world.previousCamera = world.player.y - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE;
  world.lives = ENDLESS.lives;
  world.seconds = 0;
  world.endless.sync(world);
  return world;
}

export function isWorldFrozen(world: Readonly<World>) {
  return world.paused || (world.endless?.perks?.offers.length ?? 0) > 0 || Boolean(world.sideMod?.isFrozen?.());
}

function rescueFromFall(world: World) {
  // TODO(verify): [本作] GAME_RULES §7. Fit an ordinary cloud inside the bottom edge.
  const p = world.player;
  const y = world.camera + VIEW - objectBox(OBJECT.platform).height;
  world.arenaCloud = { x: p.x, y, ticks: ARENA_CLOUD_TICKS };
  p.y = y + PLATFORM_OFFSET + LAND_BASE;
  startBounce(p, "rise");
  if (p.flip?.direction === -1) p.vy = JUMP.rise;
  world.sounds.push("spring");
}

function rescueFromCeiling(world: World) {
  const p = world.player;
  p.y = world.camera;
  world.arenaCloud = { x: p.x, y: world.camera, ticks: ARENA_CLOUD_TICKS, inverted: true };
  startBounce(p, "rise");
  p.vy = -JUMP.rise;
  world.sounds.push("spring");
}

function loseLife(world: World) {
  world.extraLifeAwarded = false;
  world.curseShots = []; // q.java:103–104 also clears target references on restart.
  world.arenaCloud = null;
  if (--world.lives === 0) {
    world.result = "gameover";
    world.sounds.push("gameover");
    world.endless?.finish(world);
    return;
  }
  // x.java:3778–3792 re-enters case 13. It reloads the layout and visits
  // the last marked -1/-2/-3 platform (2163–2193), then restarts the clock (2222).
  world.objects = createObjects(world.rows);
  if (world.weather) {
    world.weather = world.arena?.boss?.ownsWeather ? null : world.weather.restart();
  }
  world.difficulty = world.session.difficulty;
  if (world.arena) {
    if (world.arena.phase === "fight") world.checkpoint = MARKER.upperCheckpoint;
    resetArena(world.arena, world.difficulty);
    if (world.arena.boss && world.session.bossHp !== null) {
      world.arena.boss.hp = Math.min(world.session.bossHp, world.arena.boss.maxHp);
    }
  }
  const flip = world.player.flip, skin = world.player.skin;
  world.player = playerAtMarker(world.objects, world.checkpoint, world.character);
  if (skin) world.player.skin = skin;
  if (flip) {
    flip.reset();
    world.player.flip = flip;
  }
  world.camera = Math.max(world.cameraTop, world.player.y - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE);
  world.previousCamera = world.camera;
  // [本作] TODO(verify): GAME_RULES §7 / M2.8d. A forced Boss -3 without a saved
  // landing uses the latest checkpoint; starting over without a checkpoint retains source resets.
  const snapshot = world.checkpoint === MARKER.start ? null
    : world.checkpointSnapshots[world.checkpoint] ?? world.lastCheckpointSnapshot;
  world.medals = snapshot?.medals ?? 0;
  world.score = snapshot?.score ?? 0;
  world.extraLifeAwarded = snapshot?.extraLifeAwarded ?? false;
  world.medalChain = world.enemyChain = 0;
  world.coins = [];
  world.combo = null;
  world.seconds = snapshot?.seconds ?? INITIAL_SECONDS;
  world.extraLifeFlash = 0;
  world.autoRiseUsed = false;
  world.finishFrames = 0;
  world.result = "playing";
  world.sideMod?.onReset?.(world);
}

export function stepWorld(world: World, input: Readonly<InputSnapshot>) {
  world.sounds.length = 0;
  if (isWorldFrozen(world)) return;
  if (world.settlement) {
    if (advanceSettlement(world.settlement)) world.sounds.push("score_roll");
    const newFriend = takeNewFriendSound(world.settlement);
    if (newFriend) world.sounds.push(newFriend);
    return;
  }
  if (world.result === "gameover") return;
  const finishing = world.result === "finishing";
  const arena = world.arena;
  const entering = arena?.phase === "entry";
  const fighting = arena?.phase === "fight";
  const flipArena = fighting && !!arena.boss?.ceilingRescue;
  world.tick++;
  world.previousCamera = world.camera;
  const p = world.player;
  // x.java:2271–2273,3693–3712. The opening tick of states 15/18 initializes the state.
  if (arena && (entering || fighting) && arena.frames === 0 && p.state !== "dead") {
    arena.frames = 1;
    p.px = p.x;
    p.py = p.y;
    p.previouslyLanded = p.landed;
    for (const obj of world.objects) {
      obj.px = obj.x;
      obj.py = obj.y;
    }
    return;
  }
  if (p.invincible > 0 && --p.invincible === 0 && p.skin === "palette-lazy" && p.state !== "dead") {
    p.sleepShield = true;
  }
  if (p.blink > 0) p.blink--;
  if (world.arenaCloud && --world.arenaCloud.ticks === 0) world.arenaCloud = null;
  if (world.extraLifeFlash > 0) world.extraLifeFlash--;
  advanceEffects(world);
  const magnet = attractsMedals(p);
  for (const obj of world.objects) {
    // c.java:271: keep stars in the magnet's bottom margin until this tick's pull.
    advanceObject(obj, world.camera, magnet && obj.type === OBJECT.medal ? MAGNET_VIEW.bottom : 0,
      world.weather?.rainClouds.get(obj)?.baseY);
  }
  world.weather?.step(world.objects, world.camera, world.random, p.y);
  world.sideMod?.stepBefore?.(world);
  if (entering && ++arena.frames > 1) world.camera = Math.max(world.cameraTop, world.camera - ENTRY_CAMERA_STEP);

  if (!world.endless && !world.sideMod?.noTimer && !finishing && !entering && world.tick % TICKS_PER_SECOND === 0 && world.seconds > 0) {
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

  if (stepPlayer(p, input, world.tick, world.modifiers)) world.sounds.push("double_jump");
  if (p.state === "dead") {
    if (p.vy === FALL_CAP && p.y > world.camera + VIEW + DEATH_MARGIN) {
      loseLife(world);
      return;
    }
  } else {
    attractMedals(world);
    collide(world);
    if (world.player.state !== "dead") {
      if (!finishing && !world.finishOnGoalLanding && world.goal !== null && p.y < world.goal) {
        if (!arena) {
          world.result = "finishing";
          world.sounds.push("clear");
        } else if (arena.phase === "climb") {
          arena.phase = "entry";
          arena.frames = 0;
        }
      }
      if (p.state === "autoRise") {
        // q.java case 13 checks the camera from the preceding update and keeps the saved vertical speed.
        if (world.camera <= world.cameraTop + AUTO_RISE_CAMERA_END) {
          p.state = "fall";
          p.age = p.heldGravity = 0;
        }
      } else if (world.result === "playing" && (!arena || arena.phase === "climb")
        && world.goal !== null && world.autoRiseLine !== null && !world.autoRiseUsed
        && p.py >= world.autoRiseLine && p.y < world.autoRiseLine && p.y > world.goal) {
        p.state = "autoRise";
        p.jumpBuffer = null;
        p.age = 0;
        p.landed = false;
        world.autoRiseUsed = true;
      }
      if (!world.sideMod?.stepCamera?.(world)) {
        world.camera = Math.max(world.cameraTop, Math.min(world.camera, p.y - VIEW * CAMERA_LINE));
      }
      world.sideMod?.stepAfter?.(world);
      const endless = world.endless;
      endless?.sync(world);
      const mod = world.sideMod;
      if (endless?.advanceCloudSea(world)) {
        if (!world.modifiers.consumeCatcher()) enterDeath(world);
        else {
          const platform = endless.catchAboveCloudSea(world);
          if (platform) {
            p.x = p.px = platform.x;
            p.y = p.py = platform.y;
            p.vx = p.coast = 0;
            startBounce(p, "rise");
            p.landed = p.previouslyLanded = false;
            world.sounds.push("spring");
          } else {
            rescueFromFall(world);
            p.y = Math.min(p.y, endless.cloudSea!.y - LAND_BASE);
            world.arenaCloud!.y = p.y - PLATFORM_OFFSET - LAND_BASE;
          }
        }
      } else if (flipArena && p.flip?.direction === -1 && p.y <= world.camera) {
        rescueFromCeiling(world);
      } else if ((mod && mod.isOutOfView && mod.isOutOfView(world)) ?? p.y > world.camera + VIEW + DEATH_MARGIN) {
        if ((fighting && (p.state === "fall" || p.state === "hurt" || flipArena)) || world.modifiers.consumeCatcher()) {
          rescueFromFall(world);
        } else if (!mod?.onFallOut?.(world)) enterDeath(world);
      }
    }
    if (arena && world.player.state !== "dead") {
      if (entering) {
        if (arena.frames === ENTRY_FRAME) {
          arena.boss ??= new arena.create(world.difficulty);
          if (world.session.bossHp !== null) arena.boss.hp = Math.min(world.session.bossHp, arena.boss.maxHp);
          arena.phase = "fight";
          arena.frames = 0;
          if (arena.boss.fightCameraTop) world.camera = world.previousCamera = world.cameraTop;
          if (arena.boss.consumesGoal) for (const obj of world.objects) if (obj.param === MARKER.goal) obj.consumed = true;
        }
      } else if (fighting && arena.boss) {
        if (arena.boss.exited && ++arena.exitFrames === BOSS_EXIT_FRAMES) {
          world.result = "clear";
          world.settlement = scoreOnClear(world.score, world.medals, world.seconds, "boss");
          world.sounds.push("clear");
          return;
        }
        arena.frames++;
        arena.boss.step(world, true);
      } else {
        arena.boss?.step(world, false);
      }
    }
  }

  if (p.state !== "dead") p.flip?.advance(world.tick);
  advanceCurseShots(world);
  if (finishing && !world.sideMod?.customTransition && ++world.finishFrames === FINISH_FRAMES) {
    world.result = "clear";
    world.settlement = scoreOnClear(world.score, world.medals, world.seconds);
  }
}
