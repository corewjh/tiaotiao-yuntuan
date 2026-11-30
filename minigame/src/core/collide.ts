import {
  BLINK_TICKS, DEATH_SPEED, ENEMY_HIT_X, ENEMY_HIT_Y, FINISH_LAND_OFFSET, FLIP, HURT_SPEED,
  LAND_BASE, LAND_WINDOW, MARKER, MEDAL_LOSS, OBJECT, PLATFORM_OFFSET, PLATFORM_SINK_FRAMES, PLAYER_DAMAGE_SCALE, RING_BREAK_TICKS,
  RING_VERTICAL_PADDING, SKIN_SKILLS, SMALL_SCATTER, SPRING_PRESSED_TICKS, UNDERSIDE_BUFFER, VANISH_TICKS,
} from "./constants.ts";
import { AMEN_RAINBOW_BLINK_BONUS, firePeachPop, pushSkinFx, triggerShockwave } from "./characterPowers.ts";
import { scatterMedals } from "./effects.ts";
import { isEnemy, isPlatform, objectBounds, objectBox } from "./objects.ts";
import { playerBox, playerDamageBox, startBounce } from "./player.ts";
import { addEnemyScore, addMedal, pointsForRing } from "./score.ts";
import type { World, StageObject } from "./types.ts";

export function enterDeath(world: World) {
  const p = world.player, a = world.arena;
  if (p.state === "dead") return;
  if (a && a.phase === "fight" && a.boss) world.session.bossHp = a.boss.hp;
  p.state = "dead";
  p.jumpBuffer = null;
  p.vy = DEATH_SPEED;
  p.age = p.vx = p.coast = p.blink = 0;
  world.sounds.push("death");
}

export function hurt(world: World, contact?: { y: number; spike?: boolean }) {
  const p = world.player, sm = world.sideMod;
  if ((world.endless && world.endless.perks && p.invincible > 0) || p.blink > 0 || p.state === "dead") return;
  if (p.sleepShield) { p.sleepShield = false; p.blink = SKIN_SKILLS.sleepShieldBlinkTicks; return; }
  if (world.modifiers.consumeShield()) { p.blink = world.modifiers.shieldBlinkTicks; return; }
  if (contact) { p.y = contact.y; if (contact.spike) world.sounds.push("spike"); }
  if (world.medals === 0) {
    if (sm && sm.onHurt) sm.onHurt(world);
    enterDeath(world);
    return;
  }
  p.state = "hurt";
  if (sm && sm.onHurt) sm.onHurt(world);
  p.jumpBuffer = null;
  p.vy = HURT_SPEED * (p.flip ? p.flip.direction : 1);
  p.blink = BLINK_TICKS + (p.skin === "skin-amen-rainbow" ? AMEN_RAINBOW_BLINK_BONUS : 0);
  p.age = 0;
  world.sounds.push("hurt");
  scatterMedals(world, world.medals >= MEDAL_LOSS ? MEDAL_LOSS : SMALL_SCATTER);
  world.medals = Math.max(0, world.medals - world.modifiers.medalLoss);
  world.sounds.push("medal_scatter");
}

function land(world: World, obj: StageObject) {
  const p = world.player, direction = p.flip ? p.flip.direction : 1;
  const surface = direction === 1 ? obj.y : obj.y + objectBox(obj.type).height;
  if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
    if (!world.endless) {
      const snaps = world.checkpointSnapshots;
      if (!snaps[obj.param]) snaps[obj.param] = { medals: world.medals, score: world.score, seconds: world.seconds, extraLifeAwarded: world.extraLifeAwarded };
      world.lastCheckpointSnapshot = snaps[obj.param]!;
    }
    world.checkpoint = obj.param;
    const right = obj.x + objectBox(obj.type).width;
    const flag = world.objects.find(item => item.type === OBJECT.checkpointFlag && Math.abs(item.y - obj.y) <= 8
      && item.x > obj.x && item.x <= right);
    if (flag && flag.flagRaisedAt === null) {
      flag.flagRaisedAt = world.tick;
      world.sounds.push("medal");
    }
  }
  if (world.finishOnGoalLanding && obj.param === MARKER.goal && world.result === "playing") {
    world.result = "finishing";
    world.sounds.push("clear");
  }
  if (p.skin === "skin-white-mage" && !obj.mageCounted) {
    obj.mageCounted = true;
    if (!p.mageCharge && (p.mageClouds = (p.mageClouds || 0) + 1) >= SKIN_SKILLS.mageCloudEvery) {
      p.mageClouds = 0; p.mageCharge = true;
    }
  }
  if (obj.type === OBJECT.vanish) {
    if (p.skin === "skin-white-mage" && p.mageCharge && !obj.mageSaved) {
      p.mageCharge = false; obj.mageSaved = true; pushSkinFx(p, "mage_save", p.x, surface);
    } else if (direction === 1) { obj.vanish = VANISH_TICKS; world.sounds.push("vanish"); }
    else if (obj.flipVanish === undefined) obj.flipVanish = FLIP.vanishTicks;
  }
  if (obj.type === OBJECT.spring) obj.pressed = SPRING_PRESSED_TICKS;
  if (world.weather) world.weather.land(obj);
  const boss = world.arena ? world.arena.boss : null;
  if (world.result === "finishing" || (boss && boss.hp === 0)) {
    p.y = surface + direction * FINISH_LAND_OFFSET;
    p.vx = p.vy = p.coast = p.age = 0;
    p.state = "standing";
    p.jumpBuffer = null;
    return;
  }
  p.y = surface + direction * (PLATFORM_OFFSET + LAND_BASE);
  if (obj.type === OBJECT.flipCloud && p.flip) p.flip.queue(world.tick);
  if (obj.type === OBJECT.spring) {
    startBounce(p, "spring", world.modifiers);
    firePeachPop(world);
    world.sounds.push("spring");
  } else {
    const moving = obj.param > 0;
    obj.sink = PLATFORM_SINK_FRAMES;
    startBounce(p, "rise", world.modifiers, moving);
    if (p.skin === "palette-pink") {
      if (p.invincible > 0) triggerShockwave(world, surface);
      else if (moving) pushSkinFx(p, "grape_ripple", p.x, surface);
    } else if (p.skin === "skin-amen-rainbow") pushSkinFx(p, "amen_rainbow_land", p.x, surface);
    world.sounds.push("jump");
  }
  if (world.sideMod && world.sideMod.onLand) world.sideMod.onLand(world, obj);
}

export function knockEnemy(world: World, obj: StageObject) {
  // c.java:375–391, GAME_RULES §6.
  const halfPlayer = playerBox(world.player).width >> 1;
  const vx = world.player.x < obj.x + halfPlayer ? ENEMY_HIT_X : -ENEMY_HIT_X;
  obj.hit = { age: 0, vx, vy: ENEMY_HIT_Y };
  world.sounds.push("enemy_hit");
}

export function collide(world: World, objects: readonly StageObject[] = world.objects, boxScale = 1) {
  const p = world.player, direction = p.flip ? p.flip.direction : 1;
  for (const obj of objects) {
    if (p.state === "dead") break;
    if (obj.consumed || obj.hit || obj.vanish > 0 || obj.type === OBJECT.finishFlag
      || obj.type === OBJECT.checkpointFlag) continue;
    const { width, height, left, top: objectTop } = objectBounds(obj, boxScale);
    // The player's position is the edge facing gravity. Reflect the collision geometry
    // around y=0 so the same landing and hit windows work on the cloud's other side.
    const y = p.y * direction;
    const top = direction === 1 ? objectTop : -objectTop - height;
    const objY = direction === 1 ? obj.y : -obj.y - height;
    const box = playerBox(p);
    const damage = playerDamageBox(p);
    const quarter = box.width >> 2;
    const half = box.width >> 1;
    const inside = (margin: number) => p.x > left - margin && p.x < left + width + margin;
    const inLandingWindow = y > top && y < top + LAND_WINDOW;
    const head = y - box.height;
    const overlapsFromBelow = head > top - UNDERSIDE_BUFFER && head < top + height;
    const falling = p.state === "fall";
    const autoRising = p.state === "autoRise";
    const rising = !p.landed && !falling && !autoRising && p.state !== "standing" && p.state !== "hurt"
      && y < p.py * direction;
    const invincible = p.invincible > 0;

    if (isPlatform(obj.type)) {
      // TODO(verify): The -4 marker row uses ordinary platforms outside state 13 (GAME_RULES §7).
      if (autoRising) continue;
      if ((falling || p.state === "hurt") && inLandingWindow && inside(quarter)) {
        land(world, obj);
      } else if (obj.type === OBJECT.spike && rising && p.blink === 0 && !invincible
        && inside(-damage.insetX) && overlapsFromBelow
        && y - damage.height > top - UNDERSIDE_BUFFER && y - damage.height < top + height) {
        hurt(world, { y: (objY - LAND_BASE) * direction, spike: true });
      }
      continue;
    }

    if (obj.type === OBJECT.medal) {
      const reach = world.modifiers.medalReach;
      const fallingPickup = falling && y > top - reach && y < top + LAND_WINDOW + reach;
      if (inside(half + reach) && (fallingPickup || ((rising || autoRising) && overlapsFromBelow))) {
        obj.consumed = true;
        addMedal(world);
        if (p.skin === "skin-lazy-milk" && p.invincible > 0) {
          const used = p.invExtend || 0, add = Math.min(SKIN_SKILLS.milkStarExtendTicks, SKIN_SKILLS.milkMaxExtendTicks - used);
          if (add > 0) { p.invincible += add; p.invExtend = used + add; }
        }
      }
    } else if (obj.type === OBJECT.orb) {
      if ((rising || autoRising || falling) && inside(half) && head < objY + height && y > objY) {
        obj.consumed = true;
        p.invincible = world.modifiers.invincibleTicks;
        p.scatterTimer = 0;
        p.invExtend = 0;
        p.amenTimer = 0;
        world.sounds.push("inv_get");
      }
    } else if (obj.type === OBJECT.boost) {
      if (rising && inside(quarter) && overlapsFromBelow) {
        if (!obj.used && inside(0)) {
          obj.used = true;
          world.score += pointsForRing(Math.abs(p.x - (obj.x + Math.floor(width / 2))), world.modifiers.ringReach);
        }
        p.y = (objY - LAND_BASE) * direction;
        startBounce(p, "boost");
        firePeachPop(world);
        world.sounds.push("boost");
      }
    } else if (obj.type === OBJECT.ring) {
      if (!obj.used && inside(0) && y > objY - RING_VERTICAL_PADDING
        && y < objY + height + RING_VERTICAL_PADDING) {
        obj.used = true;
        obj.breaks = RING_BREAK_TICKS;
        world.score += pointsForRing(Math.abs(p.x - (obj.x + Math.floor(width / 2))), world.modifiers.ringReach);
        world.sounds.push("ring_score");
      }
    } else if (isEnemy(obj.type) && p.blink === 0 && inside(quarter)) {
      if ((rising && overlapsFromBelow) || (falling && inLandingWindow && invincible)) {
        knockEnemy(world, obj);
        // c.java:375–380 grants contact chain scoring in climbing state 14.
        if (world.arena?.phase !== "fight") addEnemyScore(world);
      } else if (falling && inLandingWindow && inside(quarter * PLAYER_DAMAGE_SCALE)) {
        // GAME_RULES §6 specifies +2 for enemy contact, distinct from platform landing.
        hurt(world, { y: (top + LAND_BASE) * direction });
      }
    }
  }
}
