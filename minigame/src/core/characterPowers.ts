import type { Boss } from "./boss/boss.ts";
import { knockEnemy } from "./collide.ts";
import { CHARACTER, CURSE_VIEW, MAGNET_STEP, MAGNET_VIEW, OBJECT, OBJECT_BOX_PIXELS, ORIGINAL_HEIGHT,
  POWER_VIEW_PADDING, VIEW } from "./constants.ts";
import { isEnemy, objectBounds } from "./objects.ts";
import type { Player, StageObject, World } from "./types.ts";

function steer(point: { x: number; y: number }, x: number, y: number, halfStep: boolean) {
  // a.java:121–136 chooses the major axis, truncates the minor axis, then halves the curse step.
  const dx = x - point.x;
  const dy = y - point.y;
  const major = Math.max(Math.abs(dx), Math.abs(dy));
  const step = (delta: number) => {
    const amount = major > 0 ? Math.trunc(delta * MAGNET_STEP / major) : MAGNET_STEP;
    return halfStep ? Math.trunc(amount / 2) : amount;
  };
  point.x += step(dx);
  point.y += step(dy);
}

function withinView(object: StageObject, camera: number, range: { top: number; bottom: number }) {
  // c.java:63–66. Visibility uses the original frame height before converting to game units.
  const height = OBJECT_BOX_PIXELS[object.type][1] * VIEW / ORIGINAL_HEIGHT;
  const y = object.y - camera;
  return y >= -height - POWER_VIEW_PADDING + range.top && y <= VIEW + range.bottom;
}

export function attractsMedals(player: Readonly<Player>) {
  return player.character === CHARACTER.lazy && player.invincible > 0 && player.state !== "dead";
}

export function attractMedals(world: World) {
  const { player } = world;
  if (!attractsMedals(player)) return;
  // c.java:270–275 moves a live medal toward the player's feet before pickup checks.
  for (const medal of world.objects) {
    if (medal.type === OBJECT.medal && !medal.consumed && withinView(medal, world.camera, MAGNET_VIEW)) {
      steer(medal, player.x, player.y, false);
    }
  }
}

function lockEnemy(world: World, target: StageObject, boss: Boss | null) {
  if (!isEnemy(target.type) || target.consumed || target.hit || target.curseLocked
    || !withinView(target, world.camera, CURSE_VIEW)) return;
  const { x, y } = world.player;
  // q.java:344–352 marks the target for its lifetime and launches from the player's feet.
  target.curseLocked = true;
  world.curseShots.push({ x, y, px: x, py: y, target, boss });
  world.sounds.push("curse_fire"); // CHARACTERS §5b adds a cue to the launch in q.java:350–352.
}

export function advanceCurseShots(world: World) {
  if (world.character !== CHARACTER.egg) return;
  const activeBoss = world.arena?.phase === "fight" ? world.arena.boss : null;
  if (world.player.invincible > 0 && world.player.state !== "dead") {
    for (const target of world.objects) lockEnemy(world, target, null);
    if (activeBoss && activeBoss.hp > 0) {
      for (const minion of activeBoss.minions) {
        if (minion) lockEnemy(world, minion, activeBoss);
      }
    }
  }
  // q.java:354–367 advances fired shots even after invincibility. The cast hits the enemy box itself.
  world.curseShots = world.curseShots.filter(shot => {
    const { target, boss } = shot;
    if (target.consumed || target.hit || (boss && (boss !== activeBoss || boss.hp === 0 || !boss.minions.includes(target)))) {
      return false;
    }
    shot.px = shot.x;
    shot.py = shot.y;
    const { left, top, width, height } = objectBounds(target, boss?.minionCollisionScale);
    steer(shot, left + width / 2, top + height / 2, true);
    if (shot.x <= left || shot.x >= left + width || shot.y <= top || shot.y >= top + height) return true;
    // Reuse c.java:381–391 knockback. CHARACTERS §3 does not grant chain score for a shot.
    knockEnemy(world, target);
    return false;
  });
}
