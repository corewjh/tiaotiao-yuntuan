import assert from "node:assert/strict";
import test from "node:test";
import { collide } from "../minigame/src/core/collide.ts";
import { DEATH_MARGIN, FALL_CAP, JUMP, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { advanceObject, createObject, objectBox } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { StageObject, World } from "../minigame/src/core/types.ts";
import { Weather } from "../minigame/src/core/weather.ts";
import type { WeatherOptions } from "../minigame/src/core/weather.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";

const fixedRandom = () => 0;

function advance(weather: Weather, frames: number, objects: StageObject[] = [], camera = 0, random = fixedRandom) {
  for (let i = 0; i < frames; i++) weather.step(objects, camera, random);
}

function weatherWorld(weather: WeatherOptions) {
  return createWorld([
    [52, 228, OBJECT.platform, -1],
    [24, 150, OBJECT.platform, 0],
    [64, 150, OBJECT.thinCloud, 0],
  ], fixedRandom, null, undefined, undefined, weather);
}

function touch(world: World, cloud: StageObject) {
  Object.assign(world.player, { state: "fall", x: cloud.x + 8, y: cloud.y + 1, vy: 1 });
  collide(world);
}

function loseLife(world: World) {
  const lives = world.lives;
  Object.assign(world.player, { state: "dead", y: world.camera + VIEW + DEATH_MARGIN + 1, vy: FALL_CAP });
  stepWorld(world, NO_INPUT);
  assert.equal(world.lives, lives - 1);
}

test("weather: rain starts on contact without changing the bounce and caps at exactly 90 units", () => {
  const world = weatherWorld({ mode: "rain" });
  const [, cloud, thin] = world.objects;
  touch(world, cloud);
  assert.equal(world.player.vy, JUMP.rise);
  stepWorld(world, NO_INPUT);
  assert.equal(cloud.y, 151.2);
  assert.equal(world.player.vy, JUMP.rise);
  advance(world.weather!, 73, world.objects);
  assert.equal(cloud.y, 238.8);
  touch(world, cloud);
  advance(world.weather!, 1, world.objects);
  assert.equal(cloud.y, 240);
  advance(world.weather!, 10, world.objects);
  assert.equal(cloud.y, 240);

  touch(world, thin);
  advance(world.weather!, 1, world.objects);
  assert.equal(cloud.y, 239.7);
  assert.equal(thin.y, 150);
  advance(world.weather!, 299, world.objects);
  assert.equal(cloud.y, 150);
  assert.equal(world.weather!.rainClouds.size, 0);
});

test("weather: switching rain clouds transfers the sinking effect and leaves the buffer and markers fixed", () => {
  const weather = new Weather({ mode: "rain", aboveY: 100 });
  const first = createObject(20, 100, OBJECT.platform, 0);
  const second = createObject(50, 80, OBJECT.platform, 0);
  const marker = createObject(80, 60, OBJECT.platform, -2);
  const buffered = createObject(80, 110, OBJECT.platform, 0);
  weather.land(buffered);
  advance(weather, 1);
  assert.equal(buffered.y, 110);
  weather.land(first);
  advance(weather, 2);
  weather.land(second);
  advance(weather, 1);
  assert.equal(first.y, 102.1);
  assert.equal(second.y, 81.2);
  weather.land(first);
  advance(weather, 1);
  assert.equal(first.y, 103.3);
  assert.equal(second.y, 80.9);
  weather.land(marker);
  advance(weather, 1);
  assert.equal(marker.y, 60);
  assert.equal(first.y, 103);
  assert.equal(second.y, 80.6);
});

test("weather: thin clouds start melting after 51 visible ticks or earlier contact", () => {
  const world = weatherWorld({ mode: "sun" });
  const weather = world.weather!;
  const thin = world.objects[2];
  advance(weather, 20, world.objects);
  assert.equal(weather.melting.has(thin), false);
  advance(weather, 1, world.objects, 100);
  assert.equal(weather.melting.get(thin), 68);
  advance(weather, 50, world.objects, 100);
  assert.equal(weather.melting.get(thin), 18);
  advance(weather, 1, world.objects, 100);
  assert.equal(weather.melting.get(thin), 17);
  advance(weather, 16, world.objects, 100);
  assert.equal(thin.consumed, false);
  assert.equal(weather.melting.get(thin), 1);
  touch(world, thin);
  assert.equal(weather.melting.get(thin), 1);
  advance(weather, 1, world.objects, 100);
  assert.equal(thin.consumed, true);
  assert.equal(weather.melting.has(thin), false);
  touch(world, thin);
  assert.equal(world.player.state, "fall");
  const stepped = createObject(88, 150, OBJECT.thinCloud, 0);
  world.objects.push(stepped);
  advance(weather, 1, world.objects, 100);
  assert.equal(weather.melting.get(stepped), 68);
  touch(world, stepped);
  assert.equal(world.player.vy, JUMP.rise);
  assert.equal(weather.melting.get(stepped), 17);
  advance(weather, 17, world.objects, 100);
  assert.equal(stepped.consumed, true);
  assert.equal(world.objects[1].consumed, false);
});

test("weather: gusts warn for 25 ticks, push for 40, and wrap clouds in both directions", () => {
  const weather = new Weather({ mode: "wind" });
  const normal = createObject(10, 80, OBJECT.platform, 0);
  const thin = createObject(VIEW - 1, 80, OBJECT.thinCloud, 0);
  const spring = createObject(110, 80, OBJECT.spring, 0);
  const vanish = createObject(50, 80, OBJECT.vanish, 0);
  const fixed = [OBJECT.medal, OBJECT.ring, OBJECT.boost, OBJECT.firstEnemy]
    .map(type => createObject(64, 80, type, 0));
  const objects = [normal, thin, spring, vanish, ...fixed];
  const width = objectBox(thin.type).width;
  advance(weather, 94, objects);
  assert.equal(weather.gust, null);
  advance(weather, 1, objects);
  assert.deepEqual(weather.gust, { direction: 1, warning: true });
  advance(weather, 24, objects);
  assert.equal(normal.x, 10);
  advance(weather, 1, objects);
  assert.deepEqual(weather.gust, { direction: 1, warning: false });
  assert.equal(normal.x, 11.2);
  assert.equal(spring.x, 111.2);
  assert.equal(vanish.x, 51.2);
  assert.ok(Math.abs(thin.x - (-width + 0.2)) < 1e-9);
  assert.equal(thin.px, thin.x);
  advance(weather, 39, objects);
  assert.ok(Math.abs(normal.x - 58) < 1e-9);
  advance(weather, 1, objects);
  assert.equal(weather.gust, null);
  assert.ok(Math.abs(normal.x - 58) < 1e-9);
  advance(weather, 55, objects);
  assert.deepEqual(weather.gust, { direction: -1, warning: true });
  const left = createObject(-width + 0.5, 80, OBJECT.platform, 0);
  objects.push(left);
  advance(weather, 25, objects);
  assert.deepEqual(weather.gust, { direction: -1, warning: false });
  assert.ok(Math.abs(left.x - (VIEW - 0.7)) < 1e-9);
  assert.ok(Math.abs(spring.x - 4.8) < 1e-9);
  assert.ok(Math.abs(vanish.x - 96.8) < 1e-9);
  assert.ok(fixed.every(obj => obj.x === 64));
});

test("weather: wind adds no player movement and preserves existing cloud patrol reversals", () => {
  const world = weatherWorld({ mode: "wind" });
  const calm = weatherWorld({ mode: "wind" });
  calm.weather = null;
  advance(world.weather!, 119);
  stepWorld(world, NO_INPUT);
  stepWorld(calm, NO_INPUT);
  assert.deepEqual(world.player, calm.player);
  assert.equal(world.objects[1].x, 25.2);
  assert.equal(calm.objects[1].x, 24);

  const cloud = createObject(12, 24, OBJECT.platform, 28);
  const comparison = createObject(12, 24, OBJECT.platform, 28);
  for (let frame = 0; frame < 80; frame++) {
    advanceObject(cloud, 0);
    advanceObject(comparison, 0);
    advance(world.weather!, 1, [cloud]);
    assert.equal(cloud.direction, comparison.direction);
    assert.equal(cloud.patrolX, comparison.x);
  }
});

test("weather: thunder chooses a visible cloud and grants a 68-tick spring with 20 ticks of flicker", () => {
  const world = weatherWorld({ mode: "lightning" });
  const weather = world.weather!;
  const [, normal, thin] = world.objects;
  const second = createObject(93, 130, OBJECT.platform, 0);
  world.objects.push(
    createObject(40, 90, OBJECT.platform, 0),
    createObject(VIEW + 1, 130, OBJECT.platform, 0),
    second,
  );
  const objects = world.objects;
  advance(weather, 74, objects, 100);
  assert.equal(weather.strikes.size, 0);
  advance(weather, 1, objects, 100, () => 0.75);
  assert.deepEqual([...weather.strikes.keys()], [second, normal]);
  advance(weather, 19, objects, 100);
  touch(world, second);
  assert.equal(world.player.vy, JUMP.rise);
  advance(weather, 1, objects, 100);
  touch(world, second);
  assert.equal(world.player.vy, JUMP.spring);
  assert.equal(world.lives, 3);
  assert.equal(world.medals, 0);
  assert.equal(world.sounds.includes("hurt"), false);
  assert.equal(world.sounds.includes("spring"), true);
  assert.equal(thin.type, OBJECT.thinCloud);
  advance(weather, 47, objects, 100);
  assert.equal(weather.springFlicker(second), false);
  advance(weather, 1, objects, 100);
  assert.equal(weather.springFlicker(second), true);
  advance(weather, 19, objects, 100);
  assert.equal(second.type, OBJECT.spring);
  assert.equal(weather.springFlicker(second), true);
  advance(weather, 1, objects, 100);
  assert.equal(second.type, OBJECT.platform);
  assert.equal(weather.springFlicker(second), false);
  touch(world, second);
  assert.equal(world.player.vy, JUMP.rise);
  advance(weather, 62, objects, 100);
  assert.equal(weather.strikes.get(normal), 245);
});

test("weather: losing a life restores an unburned layout, dry clouds and the first rightward gust", () => {
  const rain = weatherWorld({ mode: "rain" });
  touch(rain, rain.objects[1]);
  advance(rain.weather!, 12);
  assert.ok(rain.objects[1].y > 150);
  loseLife(rain);
  assert.equal(rain.objects[1].y, 150);
  assert.equal(rain.weather!.rainClouds.size, 0);

  const sun = weatherWorld({ mode: "sun" });
  touch(sun, sun.objects[2]);
  advance(sun.weather!, 17);
  assert.equal(sun.objects[2].consumed, true);
  loseLife(sun);
  assert.equal(sun.objects[2].consumed, false);
  assert.equal(sun.weather!.melting.size, 0);

  const storm = weatherWorld({ mode: "windLightning" });
  advance(storm.weather!, 250, storm.objects, storm.camera);
  assert.deepEqual(storm.weather!.gust, { direction: -1, warning: false });
  assert.equal(storm.objects[1].type, OBJECT.spring);
  assert.notEqual(storm.objects[1].x, 24);
  loseLife(storm);
  assert.equal(storm.objects[1].x, 24);
  assert.equal(storm.objects[1].type, OBJECT.platform);
  assert.equal(storm.weather!.strikes.size, 0);
  assert.equal(storm.weather!.tick, 0);
  advance(storm.weather!, 95);
  assert.deepEqual(storm.weather!.gust, { direction: 1, warning: true });
});

test("weather: pause freezes weather and the campaign default has no weather controller", () => {
  const world = weatherWorld({ mode: "sun" });
  const thin = world.objects[2];
  touch(world, thin);
  world.paused = true;
  for (let i = 0; i < 30; i++) stepWorld(world, NO_INPUT);
  assert.equal(world.weather!.tick, 0);
  assert.equal(world.weather!.melting.get(thin), 17);
  world.paused = false;
  stepWorld(world, NO_INPUT);
  assert.equal(world.weather!.melting.get(thin), 16);
  assert.equal(createWorld([[52, 228, OBJECT.platform, -1]]).weather, null);
});

test("storm delays its first pair until 75 ticks beyond the checkpoint and fills from other visible clouds", () => {
  const weather = new Weather({ mode: "windLightning", lightningAboveY: 100 });
  const clouds = [102, 99, 100, 45].map(y => createObject(10, y, OBJECT.platform, 0));
  for (let i = 0; i < 200; i++) weather.step(clouds, 0, fixedRandom, 100);
  assert.equal(weather.strikes.size, 0);
  for (let i = 0; i < 74; i++) weather.step(clouds, 0, fixedRandom, 99);
  assert.equal(weather.strikes.size, 0);
  weather.step(clouds, 0, fixedRandom, 99);
  assert.deepEqual([...weather.strikes.keys()], [clouds[3], clouds[0]]);
});

test("lightning chooses two distinct visible clouds inside the one-screen band before any fallback", () => {
  const weather = new Weather({ mode: "lightning" });
  const clouds = [0, 14, 75, 99].map(y => createObject(20, y, OBJECT.platform, 0));
  for (let i = 0; i < 75; i++) weather.step(clouds, 0, fixedRandom, VIEW + 14);
  assert.deepEqual([...weather.strikes.keys()], [clouds[1], clouds[3]]);
});
