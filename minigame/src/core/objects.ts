import {
  ENEMY_HIT_GRAVITY, OBJECT, OBJECT_BOX_PIXELS, ORIGINAL_HEIGHT,
  ORIGINAL_WIDTH, PATROL_ABOVE_PX, PATROL_SPEED, VIEW,
} from "./constants.ts";
import type { LevelRows, StageObject } from "./types.ts";

export const isPlatform = (type: number) => (type >= OBJECT.platform && type <= OBJECT.spring)
  || type === OBJECT.thinCloud || type === OBJECT.flipCloud;
export const isEnemy = (type: number) => type >= OBJECT.firstEnemy && type <= OBJECT.lastEnemy;
export function objectBox(type: number) {
  const [width, height] = OBJECT_BOX_PIXELS[type];
  return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
}

export function objectBounds(obj: Readonly<StageObject>, scale = 1) {
  const size = objectBox(obj.type);
  const width = size.width * scale;
  const height = size.height * scale;
  return { width, height, left: obj.x + (size.width - width) / 2, top: obj.y + (size.height - height) / 2 };
}

export function createObject(x: number, y: number, type: number, param: number): StageObject {
  return {
    x, y, px: x, py: y, type, param, startX: x, direction: param > x ? 1 : -1,
    age: 0, vanish: 0, sink: 0, breaks: 0, pressed: 0, used: false, consumed: false, curseLocked: false,
    flagRaisedAt: null, hit: null,
  };
}

export function createObjects(rows: LevelRows): StageObject[] {
  // TODO(ask): Confirm replacements for types 8/18 and tutorial markers -10/-11/-12
  // (LEVELS §5; c.java:114–134 triggers the original tutorials in its first level).
  return rows.filter(([, , type]) => type === OBJECT.checkpointFlag || OBJECT_BOX_PIXELS[type] !== undefined)
    .map(([x, y, type, param]) => createObject(x, y, type, param));
}

export function advanceObject(obj: StageObject, camera: number, bottomMargin = 0, restingY = obj.y, enemySpeedScale = 1) {
  obj.px = obj.x;
  obj.py = obj.y;
  if (obj.consumed) return;
  if (obj.flipVanish !== undefined && --obj.flipVanish === 0) {
    obj.consumed = true;
    return;
  }
  if (obj.breaks > 0 && --obj.breaks === 0) obj.consumed = true;
  if (obj.vanish > 0) obj.vanish--;
  if (obj.sink > 0) obj.sink--;
  if (obj.pressed > 0) obj.pressed--;
  // x.java:4143–4158 discards gameplay objects below the upward-only camera.
  const screenY = Math.floor(restingY * ORIGINAL_HEIGHT / VIEW) - Math.floor(camera * ORIGINAL_HEIGHT / VIEW);
  if (screenY > ORIGINAL_HEIGHT + bottomMargin * ORIGINAL_HEIGHT / VIEW) {
    obj.consumed = true;
    return;
  }
  if (obj.type === OBJECT.checkpointFlag) return;
  if (obj.hit) {
    obj.x += obj.hit.vx;
    obj.y += obj.hit.vy;
    obj.hit.vy += ENEMY_HIT_GRAVITY;
    obj.hit.age++;
    return;
  }
  if (screenY < -OBJECT_BOX_PIXELS[obj.type][1] - PATROL_ABOVE_PX) return;
  obj.age++;
  const enemy = isEnemy(obj.type);
  if (obj.param <= 0 || (!isPlatform(obj.type) && !enemy)) return;
  const step = obj.direction * PATROL_SPEED * (enemy ? enemySpeedScale : 1);
  const patrolX = (obj.patrolX ?? obj.x) + step;
  if (obj.patrolX !== undefined) obj.patrolX = patrolX;
  obj.x += step;
  if (patrolX > Math.max(obj.param, obj.startX)) obj.direction = -1;
  else if (patrolX < Math.min(obj.param, obj.startX)) obj.direction = 1;
}
