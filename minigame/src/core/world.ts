import {
  ARENA_CLOUD_TICKS, AUTO_RISE_CAMERA_END, BLINK_TICKS, BOSS_REVIVE_MEDALS, BOSS_REVIVE_MIN_SECONDS, CAMERA_LINE, CHARACTER, CHECKPOINT_CAMERA_LINE, DEATH_MARGIN, DIFFICULTY, FALL_CAP, FINISH_FRAMES, INITIAL_LIVES,
  ENDLESS, INITIAL_SECONDS, JUMP, LAND_BASE, MAGNET_VIEW, MARKER, OBJECT, PLATFORM_OFFSET, TICKS_PER_SECOND, VIEW, WARNING_SECONDS,
} from "./constants.ts";
import { advanceCurseShots, AMEN_RAINBOW_BLINK_BONUS, attractMedals, attractsMedals, enemySpeedScale, pushSkinFx, stepSkinCombat, triggerAmenArc, triggerMageBlast } from "./characterPowers.ts";
import { collide, enterDeath, hurt } from "./collide.ts";
import { advanceEffects } from "./effects.ts";
import { ENDLESS_START_ROWS } from "./endless.ts";
import { EndlessRun } from "./endlessRun.ts";
import type { EndlessRunOptions, EndlessSettlement } from "./endlessRun.ts";
import { advanceObject, createObjects, isEnemy, isPlatform, objectBox } from "./objects.ts";
import { playerDamageBox, spawnPlayer, startBounce, stepPlayer } from "./player.ts";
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

// [本作] TODO(verify): Progressive enemy AI tiers (0=W1-2, 1=W3-4, 2=W5-6/Side, 3=W7-8).
export const ENEMY_AI = {
  speed: [1, 1.25, 1.4, 1.5] as const, waveAmp: [0, 3.5, 5.5, 6] as const, waveFreq: [0, 0.14, 0.16, 0.18] as const,
  shotInterval: 62, shotWarnTicks: 10, shotSpeed: 1.55, maxShots: 6,
  dashTriggerY: 16, dashSpeed: 2.4, dashTicks: 9, dashCooldown: 46,
} as const;
const EA = ENEMY_AI;
export const enemyTierForWorld = (w: number): 0 | 1 | 2 | 3 => (w <= 2 ? 0 : w <= 4 ? 1 : w <= 6 ? 2 : 3);

export function createWorld(rows: LevelRows, random = Math.random,
                            boss: BossId | BossClass | null = null,
                            character: CharacterId = CHARACTER.white, session = new LevelSession(),
                            weather?: WeatherOptions, skin?: string, enemyTier = 0): World {
  const objects = createObjects(rows);
  const player = playerAtMarker(objects, MARKER.start, character);
  if (skin) player.skin = skin;
  const goalObj = objects.find(obj => isPlatform(obj.type) && obj.param === MARKER.goal);
  const goal = goalObj ? goalObj.y : null;
  const autoObj = objects.find(obj => obj.type === OBJECT.platform && obj.param === MARKER.autoRise);
  const autoRiseLine = autoObj ? autoObj.y : null;
  const top = Math.min(...rows.map(([, y]) => y));
  const cameraTop = Math.max(0, top - VIEW);
  const camera = Math.max(cameraTop, player.y - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE);
  const mapHeight = camera - cameraTop + VIEW;
  const difficulty = session.difficulty;
  const arena = createArena(boss, difficulty);
  if (arena && arena.boss && session.bossHp !== null) arena.boss.hp = Math.min(session.bossHp, arena.boss.maxHp);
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
    enemyTier: enemyTier || undefined,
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

export function isWorldFrozen(w: Readonly<World>) {
  return w.paused || !!(w.endless && w.endless.perks && w.endless.perks.offers.length > 0) || !!(w.sideMod && w.sideMod.isFrozen && w.sideMod.isFrozen());
}

function rescueFromFall(world: World) {
  const p = world.player;
  const y = world.camera + VIEW - objectBox(OBJECT.platform).height;
  world.arenaCloud = { x: p.x, y, ticks: ARENA_CLOUD_TICKS };
  p.y = y + PLATFORM_OFFSET + LAND_BASE;
  startBounce(p, "rise");
  if (p.flip && p.flip.direction === -1) p.vy = JUMP.rise;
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

/**
 * Boss 战原地复活：保留 Boss 血量/战斗阶段、分数与剩余时间，清空投射物、赠送 10 颗保护星、
 * 给 50 帧无敌闪烁并从战场底部中央云托弹起；后续 IAA 激励视频复活可直接调用（0 命时补 1 命）。
 */
export function reviveInBossArena(world: World) {
  const p = world.player;
  world.difficulty = world.session.difficulty;
  const boss = world.arena && world.arena.boss;
  if (world.lives <= 0) world.lives = 1;
  if (boss) {
    boss.projectiles.length = 0;
    if (boss.difficulty !== world.difficulty) {
      const next = new world.arena!.create(world.difficulty);
      next.hp = Math.min(boss.hp, next.maxHp);
      world.arena!.boss = next;
    }
  }
  world.curseShots = [];
  if (world.enemyShots) world.enemyShots = [];
  world.medalChain = world.enemyChain = world.extraLifeFlash = 0;
  world.coins = [];
  world.combo = null;
  if (p.flip) p.flip.reset();
  p.x = p.px = VIEW / 2;
  p.vx = p.coast = 0;
  p.bossKnock = undefined;
  p.skinDash = undefined;
  p.jumpBuffer = null;
  p.invincible = 0;
  p.blink = BLINK_TICKS + (p.skin === "skin-amen-rainbow" ? AMEN_RAINBOW_BLINK_BONUS : 0);
  rescueFromFall(world);
  p.py = p.y;
  if (world.medals < BOSS_REVIVE_MEDALS) world.medals = BOSS_REVIVE_MEDALS;
  if (world.seconds === 0) world.seconds = BOSS_REVIVE_MIN_SECONDS;
  world.result = "playing";
}

function loseLife(world: World) {
  world.extraLifeAwarded = false;
  world.curseShots = [];
  if (world.enemyShots) world.enemyShots = [];
  world.arenaCloud = null;
  if (--world.lives === 0) {
    world.result = "gameover";
    world.sounds.push("gameover");
    if (world.endless) world.endless.finish(world);
    return;
  }
  if (world.arena && world.arena.phase === "fight") {
    reviveInBossArena(world);
    return;
  }
  world.objects = createObjects(world.rows);
  if (world.weather) {
    world.weather = world.arena && world.arena.boss && world.arena.boss.ownsWeather ? null : world.weather.restart();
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
  if (flip) { flip.reset(); world.player.flip = flip; }
  world.camera = Math.max(world.cameraTop, world.player.y - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE);
  world.previousCamera = world.camera;
  const s = world.checkpoint === MARKER.start ? null : world.checkpointSnapshots[world.checkpoint] || world.lastCheckpointSnapshot;
  world.medals = s ? s.medals : 0;
  world.score = s ? s.score : 0;
  world.extraLifeAwarded = s ? s.extraLifeAwarded : false;
  world.medalChain = world.enemyChain = world.extraLifeFlash = world.finishFrames = 0;
  world.coins = [];
  world.combo = null;
  world.seconds = s ? s.seconds : INITIAL_SECONDS;
  world.autoRiseUsed = false;
  world.result = "playing";
  if (world.sideMod && world.sideMod.onReset) world.sideMod.onReset(world);
}

function stepEnemyShots(w: World, tier: number) {
  const p = w.player, sh = w.enemyShots;
  if (!sh || !sh.length) return;
  const dmg = playerDamageBox(p), hw = dmg.width / 2 + 2.5, d = p.flip ? p.flip.direction : 1;
  const y0 = (d === 1 ? p.y - dmg.height : p.y) - 2.5, y1 = (d === 1 ? p.y : p.y + dmg.height) + 2.5;
  w.enemyShots = sh.filter(s => {
    s.px = s.x; s.py = s.y; s.x += s.vx; s.y += s.vy;
    if (s.x < -8 || s.x > VIEW + 8 || s.y < w.camera - 12 || s.y > w.camera + VIEW + 16) return false;
    if (p.state !== "dead" && Math.abs(s.x - p.x) < hw && s.y > y0 && s.y < y1) {
      if (p.invincible > 0) return false;
      if (p.blink === 0) { hurt(w); return false; }
    }
    return tier > 0;
  });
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
  const arena = world.arena, mod = world.sideMod;
  const entering = !!(arena && arena.phase === "entry"), fighting = !!(arena && arena.phase === "fight");
  const flipArena = fighting && !!(arena.boss && arena.boss.ceilingRescue);
  world.tick++;
  world.previousCamera = world.camera;
  const p = world.player;
  if (arena && (entering || fighting) && arena.frames === 0 && p.state !== "dead") {
    arena.frames = 1; p.px = p.x; p.py = p.y; p.previouslyLanded = p.landed;
    for (const obj of world.objects) { obj.px = obj.x; obj.py = obj.y; }
    return;
  }
  if (p.invincible > 0 && --p.invincible === 0 && p.skin === "palette-lazy" && p.state !== "dead") p.sleepShield = true;
  if (p.blink > 0) p.blink--;
  if (world.arenaCloud && --world.arenaCloud.ticks === 0) world.arenaCloud = null;
  if (world.extraLifeFlash > 0) world.extraLifeFlash--;
  advanceEffects(world);
  const magnet = attractsMedals(p), slow = enemySpeedScale(p), wt = world.weather;
  const tier = fighting ? 0 : world.enemyTier === -1 && world.endless ? enemyTierForWorld(world.endless.world) : (world.enemyTier || 0);
  const df = DIFFICULTY[world.difficulty], se = Math.round(EA.shotInterval * df.wait), cam = world.camera;
  for (const o of world.objects) {
    const rc = wt ? wt.rainClouds.get(o) : undefined, isE = tier > 0 && isEnemy(o.type) && !o.consumed && !o.hit;
    if (isE) {
      if (o.dashCd) o.dashCd--;
      if (o.dashTicks) o.dashTicks--;
      else if (tier >= 3 && p.state === "fall" && !o.dashCd && o.y > cam + 10 && o.y < cam + VIEW - 16 && Math.abs(p.y - o.y) <= EA.dashTriggerY) {
        o.direction = p.x >= o.x ? 1 : -1; o.dashTicks = EA.dashTicks; o.dashCd = EA.dashCooldown;
      }
    }
    advanceObject(o, cam, magnet && o.type === OBJECT.medal ? MAGNET_VIEW.bottom : 0, rc ? rc.baseY : undefined,
      isE ? slow * EA.speed[tier] * (o.dashTicks ? EA.dashSpeed : 1) : slow);
    if (isE && !o.consumed) {
      if (o.baseY === undefined) o.baseY = o.y;
      o.y = o.baseY + Math.sin(o.age * EA.waveFreq[tier] + o.startX * 0.1) * EA.waveAmp[tier];
      o.shotWarn = false;
      if (tier >= 2 && o.y > cam + 12 && o.y < cam + VIEW - 20 && p.state !== "dead") {
        if (o.shotTimer === undefined) o.shotTimer = 24 + (Math.round(o.startX * 3) % se);
        if (--o.shotTimer <= 0) {
          o.shotTimer = se;
          const l = world.enemyShots || (world.enemyShots = []);
          if (l.length < EA.maxShots) {
            const b = objectBox(o.type), bx = o.x + b.width / 2, by = o.y + b.height / 2;
            const dx = p.x - bx, dy = p.y - 10 - by, sp = EA.shotSpeed * df.projectileSpeed / (Math.hypot(dx, dy) || 1);
            l.push({ x: bx, y: by, px: bx, py: by, vx: dx * sp, vy: dy * sp });
          }
        } else if (o.shotTimer <= EA.shotWarnTicks) o.shotWarn = true;
      }
    }
  }
  if (tier >= 2 || (world.enemyShots && world.enemyShots.length)) stepEnemyShots(world, tier);
  if (wt) wt.step(world.objects, world.camera, world.random, p.y);
  if (mod && mod.stepBefore) mod.stepBefore(world);
  if (entering && ++arena!.frames > 1) world.camera = Math.max(world.cameraTop, world.camera - ENTRY_CAMERA_STEP);

  if (!world.endless && !(mod && mod.noTimer) && !finishing && !entering && world.tick % TICKS_PER_SECOND === 0 && world.seconds > 0) {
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

  if (stepPlayer(p, input, world.tick, world.modifiers)) {
    world.sounds.push("double_jump");
    if (p.skin === "skin-white-mage" && p.invincible > 0) triggerMageBlast(world);
    else if (p.skin === "skin-pink-ninja") pushSkinFx(p, "ninja_afterimage", p.x, p.y);
    else if (p.skin === "palette-white" && p.invincible > 0) pushSkinFx(p, "pilot_wind", p.x, p.y);
    else if (p.skin === "skin-amen-storm") triggerAmenArc(world);
  }
  if (p.state === "dead") {
    if (p.vy === FALL_CAP && p.y > world.camera + VIEW + DEATH_MARGIN) {
      loseLife(world);
      return;
    }
  } else {
    attractMedals(world);
    collide(world);
    stepSkinCombat(world);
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
      if (!(mod && mod.stepCamera && mod.stepCamera(world))) {
        world.camera = Math.max(world.cameraTop, Math.min(world.camera, p.y - VIEW * CAMERA_LINE));
      }
      if (mod && mod.stepAfter) mod.stepAfter(world);
      const endless = world.endless;
      if (endless) endless.sync(world);
      if (endless && endless.advanceCloudSea(world)) {
        if (!world.modifiers.consumeCatcher()) enterDeath(world);
        else {
          const platform = endless.catchAboveCloudSea(world);
          if (platform) {
            p.x = p.px = platform.x; p.y = p.py = platform.y; p.vx = p.coast = 0;
            startBounce(p, "rise");
            p.landed = p.previouslyLanded = false;
            world.sounds.push("spring");
          } else {
            rescueFromFall(world);
            p.y = Math.min(p.y, endless.cloudSea!.y - LAND_BASE);
            world.arenaCloud!.y = p.y - PLATFORM_OFFSET - LAND_BASE;
          }
        }
      } else if (flipArena && p.flip && p.flip.direction === -1 && p.y <= world.camera) {
        rescueFromCeiling(world);
      } else {
        const out = mod && mod.isOutOfView ? mod.isOutOfView(world) : undefined;
        if (out !== undefined ? out : p.y > world.camera + VIEW + DEATH_MARGIN) {
          if ((fighting && (p.state === "fall" || p.state === "hurt" || flipArena)) || world.modifiers.consumeCatcher()) {
            rescueFromFall(world);
          } else if (!(mod && mod.onFallOut && mod.onFallOut(world))) enterDeath(world);
        }
      }
    }
    if (arena && world.player.state !== "dead") {
      if (entering) {
        if (arena.frames === ENTRY_FRAME) {
          if (!arena.boss) arena.boss = new arena.create(world.difficulty);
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
      } else if (arena.boss) {
        arena.boss.step(world, false);
      }
    }
  }

  if (p.state !== "dead" && p.flip) p.flip.advance(world.tick);
  advanceCurseShots(world);
  if (finishing && !(mod && mod.customTransition) && ++world.finishFrames === FINISH_FRAMES) {
    world.result = "clear";
    world.settlement = scoreOnClear(world.score, world.medals, world.seconds);
  }
}
