import type { Boss } from "./boss/boss.ts";
import { knockEnemy } from "./collide.ts";
import { CHARACTER, CURSE_VIEW, MAGNET_STEP, MAGNET_VIEW, OBJECT, OBJECT_BOX_PIXELS, ORIGINAL_HEIGHT,
  POWER_VIEW_PADDING, SKIN_SKILLS, VIEW } from "./constants.ts";
import { isEnemy, objectBounds, objectBox } from "./objects.ts";
import { playerBox } from "./player.ts";
import type { Player, StageObject, World } from "./types.ts";

const S = SKIN_SKILLS;
// [本作] TODO(verify): M3.15 Character 4 (阿闷) power & dual-tier skin tuning constants.
export const AMEN_RAINBOW_BLINK_BONUS = 20;
export const AMEN_SKILLS = {
  rainInterval: 12,
  rainRx: 38,
  rainTop: 16,
  rainBottom: 58,
  rainbowBlinkBonus: AMEN_RAINBOW_BLINK_BONUS,
  rainbowInterval: 18,
  rainbowRadius: 34,
  arcRx: 18,
  arcDepth: 26,
  stormInterval: 22,
  stormMaxStrikes: 2,
} as const;
const A = AMEN_SKILLS;

function steer(point: { x: number; y: number }, x: number, y: number, half: boolean, base = MAGNET_STEP) {
  const dx = x - point.x, dy = y - point.y, major = Math.max(Math.abs(dx), Math.abs(dy));
  const step = (d: number) => {
    const a = major > 0 ? Math.trunc(d * base / major) : base;
    return half ? Math.trunc(a / 2) : a;
  };
  point.x += step(dx);
  point.y += step(dy);
}

function withinView(o: StageObject, camera: number, range: { top: number; bottom: number }) {
  const h = OBJECT_BOX_PIXELS[o.type][1] * VIEW / ORIGINAL_HEIGHT, y = o.y - camera;
  return y >= -h - POWER_VIEW_PADDING + range.top && y <= VIEW + range.bottom;
}

export function pushSkinFx(p: Player, kind: string, x = p.x, y = p.y, tx?: number, ty?: number) {
  const l = p.skinFx || (p.skinFx = []);
  l.push(tx !== undefined ? { kind, x, y, age: 0, tx, ty } : { kind, x, y, age: 0 });
  if (l.length > 12) l.shift();
}

export const enemySpeedScale = (p: Readonly<Player>) =>
  p.skin === "skin-lazy-milk" && p.invincible > 0 && p.state !== "dead" ? 1 - S.milkSlowRatio : 1;

export const attractsMedals = (p: Readonly<Player>) =>
  p.character === CHARACTER.lazy && p.invincible > 0 && p.state !== "dead" && p.skin !== "skin-lazy-milk";

export function attractMedals(world: World) {
  const p = world.player;
  if (attractsMedals(p)) {
    for (const m of world.objects) if (m.type === OBJECT.medal && !m.consumed && withinView(m, world.camera, MAGNET_VIEW)) steer(m, p.x, p.y, false);
    return;
  }
  if (p.skin !== "palette-lazy" || p.state === "dead") return;
  const b = objectBox(OBJECT.medal), r2 = S.mintPassiveMagnetRadius * S.mintPassiveMagnetRadius;
  for (const m of world.objects) {
    if (m.type !== OBJECT.medal || m.consumed) continue;
    const dx = m.x + b.width / 2 - p.x, dy = m.y + b.height / 2 - p.y;
    if (dx * dx + dy * dy <= r2) steer(m, p.x, p.y, false, S.mintPassiveMagnetStep);
  }
}

function eachLiveEnemy(world: World, fn: (o: StageObject, b: Boss | null) => boolean | void) {
  for (const o of world.objects) if (isEnemy(o.type) && !o.consumed && !o.hit && fn(o, null)) return true;
  const boss = world.arena && world.arena.phase === "fight" ? world.arena.boss : null;
  if (boss && boss.hp > 0) for (const m of boss.minions) if (m && isEnemy(m.type) && !m.consumed && !m.hit && fn(m, boss)) return true;
  return false;
}

function knockBox(world: World, cx: number, cy: number, rx: number, ry: number) {
  eachLiveEnemy(world, (o, b) => {
    const { left, top, width, height } = objectBounds(o, b ? b.minionCollisionScale : 1);
    if (left <= cx + rx && left + width >= cx - rx && top <= cy + ry && top + height >= cy - ry) knockEnemy(world, o);
  });
}

export function triggerShockwave(world: World, surface: number) {
  const pl = objectBox(OBJECT.platform);
  knockBox(world, world.player.x, surface, pl.width * S.shockwaveHalfW, pl.height * S.shockwaveHalfH);
  pushSkinFx(world.player, "shockwave", world.player.x, surface);
}

export function triggerMageBlast(world: World) {
  const p = world.player;
  knockBox(world, p.x, p.y, S.mageBlastRx, S.mageBlastRy);
  pushSkinFx(p, "mage_blast");
}

export function firePeachPop(world: World) {
  const p = world.player;
  if (p.skin !== "palette-egg" || p.state === "dead" || world.curseShots.length >= S.scatterMaxShots) return;
  const dir = p.flip ? p.flip.direction : 1;
  world.curseShots.push({ x: p.x, y: p.y, px: p.x, py: p.y, target: null, boss: null, vx: 0, vy: -S.scatterSpeed * dir });
  world.sounds.push("curse_fire");
  pushSkinFx(p, "peach_pop");
}

export function triggerAmenArc(world: World) {
  const p = world.player, ry = A.arcDepth / 2;
  knockBox(world, p.x, p.y + ry * (p.flip ? p.flip.direction : 1), A.arcRx, ry);
  pushSkinFx(p, "amen_arc", p.x, p.y);
}

function stepAmen(world: World, cy: number, dir: number) {
  const p = world.player;
  if (p.invincible <= 0) { p.amenTimer = 0; return; }
  const t = p.amenTimer || 0, sk = p.skin;
  const iv = sk === "skin-amen-rainbow" ? A.rainbowInterval : sk === "skin-amen-storm" ? A.stormInterval : A.rainInterval;
  if (t === 0) {
    if (sk === "skin-amen-rainbow") {
      knockBox(world, p.x, cy, A.rainbowRadius, A.rainbowRadius);
      pushSkinFx(p, "amen_rainbow_wave", p.x, cy);
    } else {
      const storm = sk === "skin-amen-storm";
      const hits: [StageObject, number, number, number][] = [];
      eachLiveEnemy(world, (o, b) => {
        if (storm && !withinView(o, world.camera, CURSE_VIEW)) return;
        const r = objectBounds(o, b ? b.minionCollisionScale : 1);
        const ex = r.left + r.width / 2, ey = r.top + r.height / 2, dx = ex - p.x, dy = (ey - p.y) * dir;
        if (!storm && (Math.abs(dx) > A.rainRx || dy < -A.rainTop || dy > A.rainBottom)) return;
        hits.push([o, ex, ey, dx * dx + (ey - cy) * (ey - cy)]);
      });
      hits.sort((a, b) => a[3] - b[3]);
      for (let i = 0; i < hits.length && i < (storm ? A.stormMaxStrikes : 1); i++) {
        const [o, ex, ey] = hits[i];
        knockEnemy(world, o);
        if (storm) pushSkinFx(p, "amen_strike", ex, ey);
        else pushSkinFx(p, "amen_bolt", p.x, p.y - 24 * dir, ex, ey);
      }
    }
  }
  p.amenTimer = (t + 1) % iv;
}

export function stepSkinCombat(world: World) {
  const p = world.player;
  if (p.skinFx) {
    for (const f of p.skinFx) f.age++;
    p.skinFx = p.skinFx.filter(f => f.age <= 14);
  }
  if (p.state === "dead") return;
  const dir = p.flip ? p.flip.direction : 1;
  const cy = p.y - (playerBox(p).height / 2) * dir;
  if (p.skinDash) {
    const n = p.skinDash.kind === "ninja", r = n ? S.ninjaDashRadius : S.pilotDashRadius;
    knockBox(world, p.x, cy, r, r);
    pushSkinFx(p, n ? "ninja_afterimage" : "pilot_wind");
  }
  if (p.skin === "skin-egg-mecha") {
    if (p.state === "boost") knockBox(world, p.x, cy, S.mechaAuraRadius, S.mechaAuraRadius);
    if (p.invincible > 0) {
      p.orbitAngle = (p.orbitAngle || 0) + S.mechaOrbitSpeed;
      for (let i = 0; i < 2; i++) {
        const a = p.orbitAngle + i * Math.PI;
        knockBox(world, p.x + Math.cos(a) * S.mechaOrbitRadius, cy + Math.sin(a) * S.mechaOrbitRadius, S.mechaOrbHitRadius, S.mechaOrbHitRadius);
      }
    }
  }
  if (p.character === CHARACTER.amen) stepAmen(world, cy, dir);
}

function lockEnemy(world: World, target: StageObject, boss: Boss | null) {
  if (!isEnemy(target.type) || target.consumed || target.hit || target.curseLocked || !withinView(target, world.camera, CURSE_VIEW)) return;
  const { x, y } = world.player;
  target.curseLocked = true;
  world.curseShots.push({ x, y, px: x, py: y, target, boss });
  world.sounds.push("curse_fire");
}

export function advanceCurseShots(world: World) {
  if (world.character !== CHARACTER.egg) return;
  const p = world.player, activeBoss = world.arena && world.arena.phase === "fight" ? world.arena.boss : null;
  if (p.skin === "palette-egg") {
    if (p.invincible > 0 && p.state !== "dead") {
      const t = p.scatterTimer || 0;
      if (t === 0) {
        let fired = 0;
        for (const a of S.scatterAngles) {
          if (world.curseShots.length >= S.scatterMaxShots) break;
          world.curseShots.push({ x: p.x, y: p.y, px: p.x, py: p.y, target: null, boss: null,
            vx: Math.sin(a) * S.scatterSpeed, vy: -Math.cos(a) * S.scatterSpeed });
          fired++;
        }
        if (fired > 0) world.sounds.push("curse_fire");
      }
      p.scatterTimer = (t + 1) % S.scatterInterval;
    } else p.scatterTimer = 0;
  } else if (p.skin !== "skin-egg-mecha" && p.invincible > 0 && p.state !== "dead") {
    eachLiveEnemy(world, (target, boss) => { lockEnemy(world, target, boss); });
  }
  world.curseShots = world.curseShots.filter(shot => {
    const { target, boss } = shot;
    if (!target) {
      shot.px = shot.x; shot.py = shot.y;
      shot.x += shot.vx || 0; shot.y += shot.vy || 0;
      if (shot.x < 0 || shot.x > VIEW || shot.y < world.camera || shot.y > world.camera + VIEW) return false;
      return !eachLiveEnemy(world, (o, b) => {
        const { left, top, width, height } = objectBounds(o, b ? b.minionCollisionScale : 1);
        if (shot.x > left && shot.x < left + width && shot.y > top && shot.y < top + height) { knockEnemy(world, o); return true; }
      });
    }
    if (target.consumed || target.hit || (boss && (boss !== activeBoss || boss.hp === 0 || !boss.minions.includes(target)))) return false;
    shot.px = shot.x; shot.py = shot.y;
    const { left, top, width, height } = objectBounds(target, boss ? boss.minionCollisionScale : 1);
    steer(shot, left + width / 2, top + height / 2, true);
    if (shot.x <= left || shot.x >= left + width || shot.y <= top || shot.y >= top + height) return true;
    knockEnemy(world, target);
    return false;
  });
}
