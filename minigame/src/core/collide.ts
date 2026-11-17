import {
  BLINK_TICKS, DEATH_SPEED, ENEMY_HIT_X, ENEMY_HIT_Y, FINISH_LAND_OFFSET, HURT_SPEED, INVINCIBLE_TICKS,
  LAND_BASE, LAND_WINDOW, MARKER, MEDAL_LOSS, OBJECT, PLATFORM_OFFSET, PLATFORM_SINK_FRAMES, RING_BREAK_TICKS,
  RING_VERTICAL_PADDING, SMALL_SCATTER, SPRING_PRESSED_TICKS, UNDERSIDE_BUFFER, VANISH_TICKS,
} from "./constants.ts";
import { scatterMedals } from "./effects.ts";
import { isEnemy, isPlatform, objectBox } from "./objects.ts";
import { playerBox, startBounce } from "./player.ts";
import { addEnemyScore, addMedal, pointsForRing } from "./score.ts";
import type { World, StageObject } from "./types.ts";

export function enterDeath(world: World) {
  const p = world.player;
  if (p.state === "dead") return;
  p.state = "dead";
  p.vy = DEATH_SPEED;
  p.age = 0;
  p.vx = p.coast = p.blink = 0;
  world.sounds.push("death");
}

export function hurt(world: World) {
  if (world.medals === 0 && !world.unlimitedStars) {
    enterDeath(world);
    return;
  }
  const p = world.player;
  p.state = "hurt";
  p.vy = HURT_SPEED;
  p.blink = BLINK_TICKS;
  p.age = 0;
  world.sounds.push("hurt");
  if (world.unlimitedStars) return;
  scatterMedals(world, world.medals >= MEDAL_LOSS ? MEDAL_LOSS : SMALL_SCATTER);
  world.medals = Math.max(0, world.medals - MEDAL_LOSS);
  world.sounds.push("medal_scatter");
}

function land(world: World, obj: StageObject) {
  const p = world.player;
  if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
    world.checkpoint = obj.param;
    const right = obj.x + objectBox(obj.type).width;
    const flag = world.objects.find(item => item.type === OBJECT.checkpointFlag && item.y === obj.y + 1
      && item.x > obj.x && item.x <= right);
    if (flag?.flagRaisedAt === null) {
      flag.flagRaisedAt = world.tick;
      // TODO(ask): Approve the medal cue for checkpoint flags after listening (DEV_SPEC M1.2).
      world.sounds.push("medal");
    }
  }
  if (world.finishOnGoalLanding && obj.param === MARKER.goal && world.result === "playing") {
    world.result = "finishing";
    world.sounds.push("clear");
  }
  if (obj.type === OBJECT.vanish) {
    obj.vanish = VANISH_TICKS;
    world.sounds.push("vanish");
  }
  if (obj.type === OBJECT.spring) obj.pressed = SPRING_PRESSED_TICKS;
  if (world.result === "finishing" || world.arena?.boss?.hp === 0) {
    p.y = obj.y + FINISH_LAND_OFFSET;
    p.vx = p.vy = p.coast = 0;
    p.age = 0;
    p.state = "standing";
    return;
  }
  p.y = obj.y + PLATFORM_OFFSET + LAND_BASE;
  if (obj.type === OBJECT.spring) {
    startBounce(p, "spring");
    world.sounds.push("spring");
  } else {
    obj.sink = PLATFORM_SINK_FRAMES;
    startBounce(p, "rise");
    world.sounds.push("jump");
  }
}

function knock(world: World, obj: StageObject, halfPlayer: number) {
  // c.java:375–391, GAME_RULES §6.
  const vx = world.player.x < obj.x + halfPlayer ? ENEMY_HIT_X : -ENEMY_HIT_X;
  obj.hit = { age: 0, vx, vy: ENEMY_HIT_Y };
  // c.java:375–380 only grants the chain score in climbing state 14, not arena state 18.
  if (world.arena?.phase !== "fight") addEnemyScore(world);
  world.sounds.push("enemy_hit");
}

export function collide(world: World, objects: readonly StageObject[] = world.objects, boxScale = 1) {
  const p = world.player;
  for (const obj of objects) {
    if (p.state === "dead") break;
    if (obj.consumed || obj.hit || obj.vanish > 0 || obj.type === OBJECT.finishFlag
      || obj.type === OBJECT.checkpointFlag) continue;
    const size = objectBox(obj.type);
    const width = size.width * boxScale;
    const height = size.height * boxScale;
    const left = obj.x + (size.width - width) / 2;
    const top = obj.y + (size.height - height) / 2;
    const box = playerBox(p);
    const quarter = box.width >> 2;
    const half = box.width >> 1;
    const inside = (margin: number) => p.x > left - margin && p.x < left + width + margin;
    const inLandingWindow = p.y > top && p.y < top + LAND_WINDOW;
    const head = p.y - box.height;
    const overlapsFromBelow = head > top - UNDERSIDE_BUFFER && head < top + height;
    const falling = p.state === "fall";
    const autoRising = p.state === "autoRise";
    const rising = !p.landed && !falling && !autoRising && p.state !== "standing" && p.state !== "hurt" && p.y < p.py;
    const invincible = p.invincible > 0;

    if (isPlatform(obj.type)) {
      // TODO(verify): The -4 marker row uses ordinary platforms outside state 13 (GAME_RULES §7).
      if (autoRising) continue;
      if ((falling || p.state === "hurt") && inLandingWindow && inside(quarter)) {
        land(world, obj);
      } else if (obj.type === OBJECT.spike && rising && p.blink === 0 && !invincible
        && inside(0) && overlapsFromBelow) {
        p.y = obj.y - LAND_BASE;
        world.sounds.push("spike");
        hurt(world);
      }
      continue;
    }

    if (obj.type === OBJECT.medal) {
      if (inside(half) && ((falling && inLandingWindow) || ((rising || autoRising) && overlapsFromBelow))) {
        obj.consumed = true;
        addMedal(world);
      }
    } else if (obj.type === OBJECT.orb) {
      if ((rising || autoRising || falling) && inside(half) && head < obj.y + height && p.y > obj.y) {
        obj.consumed = true;
        p.invincible = INVINCIBLE_TICKS;
        world.sounds.push("inv_get");
      }
    } else if (obj.type === OBJECT.boost) {
      if (rising && inside(quarter) && overlapsFromBelow) {
        if (!obj.used && inside(0)) {
          obj.used = true;
          world.score += pointsForRing(Math.abs(p.x - (obj.x + Math.floor(width / 2))));
        }
        p.y = obj.y - LAND_BASE;
        startBounce(p, "boost");
        world.sounds.push("boost");
      }
    } else if (obj.type === OBJECT.ring) {
      if (!obj.used && inside(0) && p.y > obj.y - RING_VERTICAL_PADDING
        && p.y < obj.y + height + RING_VERTICAL_PADDING) {
        obj.used = true;
        obj.breaks = RING_BREAK_TICKS;
        world.score += pointsForRing(Math.abs(p.x - (obj.x + Math.floor(width / 2))));
        world.sounds.push("ring_score");
      }
    } else if (isEnemy(obj.type) && inside(quarter)) {
      if ((rising && overlapsFromBelow) || (falling && inLandingWindow && invincible)) {
        knock(world, obj, half);
      } else if (falling && inLandingWindow) {
        // GAME_RULES §6 specifies +2 for enemy contact, distinct from platform landing.
        p.y = top + LAND_BASE;
        hurt(world);
      }
    }
  }
}
