import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CHARACTER, FALL_CAP, INVINCIBLE_TICKS, JUMP, MARKER, OBJECT, PINK_INVINCIBLE_JUMP, SKIN_SKILLS,
} from "../minigame/src/core/constants.ts";
import { createWorld, createEndlessWorld, stepWorld } from "../minigame/src/core/world.ts";
import { Dandelion } from "../minigame/src/core/boss/dandelion.ts";
import { createObject, objectBox } from "../minigame/src/core/objects.ts";
import { canDoubleJump, stepPlayer } from "../minigame/src/core/player.ts";
import { hurt } from "../minigame/src/core/collide.ts";
import { attractsMedals } from "../minigame/src/core/characterPowers.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { powerHintEvent, refreshPowerHint } from "../minigame/src/scenes/powerHint.ts";
import { createSkinPack } from "../minigame/src/skins/index.ts";
import { drawSleepShield } from "../minigame/src/skins/accessories.ts";

const FLAT_ROWS = [
  [52, 200, OBJECT.platform, MARKER.start],
  [52, 10, OBJECT.platform, MARKER.goal],
] as const;

test("M3.11 Block 85 (小白团·晴空 滑翔): halves downward fall cap & restores double jump to 1 only while invincible", () => {
  const w = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.white, undefined, undefined, "palette-white");
  const p = w.player;
  p.invincible = 30;
  p.state = "fall";
  p.vy = 0;
  p.heldGravity = 0;

  // Fall for 12 ticks while invincible -> downward vy caps at FALL_CAP * 0.5 (3.5).
  for (let i = 0; i < 12; i++) stepPlayer(p, NO_INPUT, i + 1);
  assert.equal(p.vy, FALL_CAP * SKIN_SKILLS.glideFallScale);

  // Double jump count returns to 1 (no triple jump while invincible).
  p.extraJumps = 0;
  assert.equal(canDoubleJump(p), true);
  p.extraJumps = 1;
  assert.equal(canDoubleJump(p), false);

  // Outside invincibility, M3.14 light passive gently caps downward fall at FALL_CAP * pilotPassiveFallScale (6.16).
  p.invincible = 0;
  for (let i = 0; i < 10; i++) stepPlayer(p, NO_INPUT, 20 + i);
  assert.equal(p.vy, FALL_CAP * SKIN_SKILLS.pilotPassiveFallScale);

  // Crown skin keeps original triple jump & full FALL_CAP.
  const crown = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.white, undefined, undefined, "crown-palette");
  crown.player.invincible = 30;
  crown.player.state = "fall";
  crown.player.vy = 0;
  crown.player.heldGravity = 0;
  for (let i = 0; i < 12; i++) stepPlayer(crown.player, NO_INPUT, i + 1);
  assert.equal(crown.player.vy, FALL_CAP);
  crown.player.extraJumps = 1;
  assert.equal(canDoubleJump(crown.player), true);
});

test("M3.11 Block 85 (粉粉团·葡萄 落地冲击波): -10 takeoff, shockwave knocks enemies in ±1.5w × ±1h, skips spring & Boss", () => {
  const plat = objectBox(OBJECT.platform);
  const w = createWorld([
    [52, 200, OBJECT.platform, MARKER.start],
    [52, 120, OBJECT.vanish, 0],
    [52, 10, OBJECT.platform, MARKER.goal],
  ], () => 0.5, Dandelion, CHARACTER.pink, undefined, undefined, "palette-pink");

  const p = w.player;
  p.invincible = 40;
  // Position player falling onto the vanish platform at y=120
  p.x = 64; p.px = 64;
  p.y = 118; p.py = 114;
  p.state = "fall"; p.vy = 4; p.heldGravity = 0;

  // Enemies: one inside horizontal/vertical shockwave range, one outside horizontally, one outside vertically.
  const nearEnemy = createObject(64 + plat.width, 118, OBJECT.firstEnemy, 0);
  const farXEnemy = createObject(64 + plat.width * 2.5, 118, OBJECT.firstEnemy, 0);
  const farYEnemy = createObject(64, 120 - plat.height * 4, OBJECT.firstEnemy, 0);
  w.objects.push(nearEnemy, farXEnemy, farYEnemy);

  // Activate Boss fight to verify Boss body is untouched while minions in range are knocked.
  w.arena!.phase = "fight";
  w.arena!.frames = 5;
  const boss = (w.arena!.boss = new Dandelion("normal"));
  const initialBossHp = boss.hp;
  const nearMinion = createObject(64 - plat.width, 119, OBJECT.firstEnemy, 0);
  boss.minions.push(nearMinion);

  stepWorld(w, NO_INPUT);
  assert.equal(p.vy, SKIN_SKILLS.shockwaveRiseSpeed, "ordinary/vanish landing uses -10 takeoff");
  assert.ok(nearEnemy.hit !== null, "near enemy knocked by shockwave");
  assert.ok(nearMinion.hit !== null, "near boss minion knocked by shockwave");
  assert.equal(farXEnemy.hit, null, "out-of-range X enemy untouched");
  assert.equal(farYEnemy.hit, null, "out-of-range Y enemy untouched");
  assert.equal(boss.hp, initialBossHp, "Boss body is never damaged by shockwave");
  assert.ok(w.sounds.includes("enemy_hit"));

  // Spring platform must NOT trigger shockwave.
  const ws = createWorld([
    [52, 200, OBJECT.platform, MARKER.start],
    [52, 120, OBJECT.spring, 0],
    [52, 10, OBJECT.platform, MARKER.goal],
  ], () => 0.5, null, CHARACTER.pink, undefined, undefined, "palette-pink");
  ws.player.invincible = 40;
  ws.player.x = 64; ws.player.px = 64;
  ws.player.y = 118; ws.player.py = 114;
  ws.player.state = "fall"; ws.player.vy = 4; ws.player.heldGravity = 0;
  const springNear = createObject(64 + plat.width, 118, OBJECT.firstEnemy, 0);
  ws.objects.push(springNear);
  stepWorld(ws, NO_INPUT);
  assert.equal(ws.player.vy, JUMP.spring);
  assert.equal(springNear.hit, null, "spring landing does not trigger shockwave");

  // Non-invincible landing: takeoff returns to -9 and no shockwave.
  const wn = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.pink, undefined, undefined, "palette-pink");
  wn.player.invincible = 0;
  wn.player.x = 64; wn.player.px = 64;
  wn.player.y = 198; wn.player.py = 194;
  wn.player.state = "fall"; wn.player.vy = 4; wn.player.heldGravity = 0;
  const normalNear = createObject(64 + plat.width, 198, OBJECT.firstEnemy, 0);
  wn.objects.push(normalNear);
  stepWorld(wn, NO_INPUT);
  assert.equal(wn.player.vy, JUMP.rise);
  assert.equal(normalNear.hit, null);

  // Crown skin keeps original -11 jump and no shockwave.
  const wc = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.pink, undefined, undefined, "crown-palette");
  wc.player.invincible = 40;
  wc.player.x = 64; wc.player.px = 64;
  wc.player.y = 198; wc.player.py = 194;
  wc.player.state = "fall"; wc.player.vy = 4; wc.player.heldGravity = 0;
  const crownNear = createObject(64 + plat.width, 198, OBJECT.firstEnemy, 0);
  wc.objects.push(crownNear);
  stepWorld(wc, NO_INPUT);
  assert.equal(wc.player.vy, PINK_INVINCIBLE_JUMP);
  assert.equal(crownNear.hit, null);
});

test("M3.11 Block 85 (懒懒团·薄荷 睡眠护盾): no magnet, grants 1 non-stacking shield on invincibility end, separate from Endless shield", () => {
  const w = createWorld([
    [52, 200, OBJECT.platform, MARKER.start],
    [20, 140, OBJECT.medal, 0],
    [52, 10, OBJECT.platform, MARKER.goal],
  ], () => 0.5, null, CHARACTER.lazy, undefined, undefined, "palette-lazy");
  const medal = w.objects.find(o => o.type === OBJECT.medal)!;
  const startMedalX = medal.x;

  w.player.invincible = 2;
  assert.equal(attractsMedals(w.player), true, "M3.14 mint skin expands star magnet while invincible");
  stepWorld(w, NO_INPUT);
  assert.notEqual(medal.x, startMedalX, "medal is pulled while invincible");
  assert.equal(w.player.invincible, 1);
  assert.ok(!w.player.sleepShield, "shield not granted before invincibility ends");

  // Exact tick invincibility transitions 1 -> 0 grants 1 layer of sleepShield.
  stepWorld(w, NO_INPUT);
  assert.equal(w.player.invincible, 0);
  assert.equal(w.player.sleepShield, true);

  // Does not stack if another invincibility ends; blocks next hurt without losing medals.
  w.medals = 25;
  w.player.blink = 0;
  hurt(w, { y: 150, spike: true });
  assert.equal(w.player.sleepShield, false, "shield consumed on damage");
  assert.equal(w.player.blink, SKIN_SKILLS.sleepShieldBlinkTicks);
  assert.equal(w.medals, 25, "medals preserved when shield absorbs hit");
  assert.notEqual(w.player.state, "hurt");
  assert.notEqual(w.player.state, "dead");

  // Second hit after blink expires hurts normally.
  w.player.blink = 0;
  hurt(w);
  assert.equal(w.player.state, "hurt");
  assert.ok(w.medals < 25);

  // Does NOT block falling out of bottom.
  const wf = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.lazy, undefined, undefined, "palette-lazy");
  wf.player.sleepShield = true;
  wf.player.y = wf.camera + 200;
  wf.player.py = wf.player.y - 5;
  wf.player.state = "fall";
  wf.player.vy = FALL_CAP;
  stepWorld(wf, NO_INPUT);
  assert.equal(wf.player.state, "dead", "sleep shield does not block bottom fall");

  // Separate from Endless cloud shield: sleep shield absorbs first hit, leaving Endless shield untouched.
  const we = createEndlessWorld(12345, CHARACTER.lazy, undefined, { perks: true, startingPerk: "shield" }, "palette-lazy");
  const shieldCard = we.endless!.perks!.build.find(b => b.id === "shield");
  assert.ok(shieldCard && "charges" in shieldCard);
  const initialCharges = shieldCard.charges;
  assert.ok(initialCharges >= 1);
  we.player.sleepShield = true;
  we.player.blink = 0;
  hurt(we);
  assert.equal(we.player.sleepShield, false);
  assert.equal(shieldCard.charges, initialCharges, "Endless cloud shield not consumed when sleepShield absorbs hit");

  // Crown skin keeps medal magnet and does NOT grant sleepShield.
  const wc = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.lazy, undefined, undefined, "crown-palette");
  wc.player.invincible = 1;
  assert.equal(attractsMedals(wc.player), true);
  stepWorld(wc, NO_INPUT);
  assert.ok(!wc.player.sleepShield);

  // Sleep shield HUD & aura renderer executes cleanly.
  const ops: string[] = [];
  const mockCtx = {
    save() { ops.push("save"); },
    restore() { ops.push("restore"); },
    translate() {},
    beginPath() { ops.push("beginPath"); },
    closePath() {},
    moveTo() {},
    quadraticCurveTo() {},
    arc() { ops.push("arc"); },
    fill() { ops.push("fill"); },
    stroke() { ops.push("stroke"); },
    fillStyle: "", strokeStyle: "", lineWidth: 1,
  } as unknown as CanvasRenderingContext2D;
  drawSleepShield(mockCtx, 384, 500, 1, 10);
  assert.ok(ops.includes("arc") && ops.includes("fill") && ops.includes("stroke"));
});

test("M3.11 Block 85 (蛋蛋团·桃子 散花弹): no homing, 3-way shots every 20 ticks at speed 6, cap 12, hits enemies not Boss", () => {
  const w = createWorld(FLAT_ROWS, () => 0.5, Dandelion, CHARACTER.egg, undefined, undefined, "palette-egg");
  w.arena!.phase = "fight";
  w.arena!.frames = 5;
  const boss = (w.arena!.boss = new Dandelion("normal"));
  const initialBossHp = boss.hp;

  // Put player safely near center-bottom and place an enemy directly above on the 0° ray.
  w.player.x = 64; w.player.px = 64;
  w.player.y = w.camera + 100; w.player.py = w.player.y;
  w.player.state = "standing";
  w.player.invincible = INVINCIBLE_TICKS;

  // Place a homing-eligible enemy off-ray to verify no homing lock occurs.
  const offRayEnemy = createObject(10, w.camera + 50, OBJECT.firstEnemy, 0);
  const onRayEnemy = createObject(56, w.camera + 76, OBJECT.firstEnemy, 0);
  w.objects.push(offRayEnemy, onRayEnemy);

  // Tick 1: fires 3 straight-line shots (-45°, 0°, +45°) at speed 6.
  stepWorld(w, NO_INPUT);
  assert.equal(offRayEnemy.curseLocked, false, "scatter skin never locks homing targets");
  assert.equal(w.curseShots.length, 3);
  assert.ok(w.sounds.includes("curse_fire"));
  for (const s of w.curseShots) {
    assert.equal(s.target, null);
    const spd = Math.hypot(s.vx!, s.vy!);
    assert.ok(Math.abs(spd - SKIN_SKILLS.scatterSpeed) < 1e-6);
  }

  // Advance a few ticks so the center ray hits onRayEnemy and knocks it without harming Boss.
  for (let i = 0; i < 6; i++) stepWorld(w, NO_INPUT);
  assert.ok(onRayEnemy.hit !== null, "center scatter shot knocks enemy");
  assert.equal(boss.hp, initialBossHp, "scatter shots never damage Boss body");

  // Cap test: prefill 11 shots and trigger a volley -> capped at 12 total shots.
  w.curseShots = Array.from({ length: 11 }, () => ({
    x: 64, y: w.camera + 90, px: 64, py: w.camera + 90, target: null, boss: null, vx: 0, vy: -0.1,
  }));
  w.player.scatterTimer = 0;
  stepWorld(w, NO_INPUT);
  assert.ok(w.curseShots.length <= SKIN_SKILLS.scatterMaxShots, "total on-screen shots capped at 12");

  // Interval test: after firing on timer=0, next volley happens exactly 20 ticks later.
  w.curseShots = [];
  w.player.scatterTimer = 0;
  stepWorld(w, NO_INPUT); // timer 0 -> fires (now 1)
  assert.equal(w.sounds.includes("curse_fire"), true);
  for (let i = 1; i < SKIN_SKILLS.scatterInterval; i++) {
    stepWorld(w, NO_INPUT);
    assert.equal(w.sounds.includes("curse_fire"), false, `no fire on interval tick ${i}`);
  }
  stepWorld(w, NO_INPUT); // tick 20 -> fires again
  assert.equal(w.sounds.includes("curse_fire"), true, "fires again after 20 ticks");

  // Outside invincibility, stops firing.
  w.player.invincible = 0;
  w.player.scatterTimer = 0;
  w.curseShots = [];
  stepWorld(w, NO_INPUT);
  assert.equal(w.curseShots.length, 0);

  // Crown skin keeps homing curseLocked shots and does NOT emit scatter shots.
  const wc = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.egg, undefined, undefined, "crown-palette");
  wc.player.x = 64; wc.player.y = wc.camera + 100; wc.player.state = "standing";
  wc.player.invincible = 30;
  const homingTarget = createObject(10, wc.camera + 50, OBJECT.firstEnemy, 0);
  wc.objects.push(homingTarget);
  stepWorld(wc, NO_INPUT);
  assert.equal(homingTarget.curseLocked, true);
  assert.equal(wc.curseShots.length, 1);
  assert.equal(wc.curseShots[0].target, homingTarget);
});

test("M3.11 Block 85: power banner shows skin skill short name (original for default & crown), skin persists across life loss", async () => {
  (globalThis as Record<string, unknown>).wx = {
    createCanvas: () => ({ width: 0, height: 0, getContext: () => null }),
    getFileSystemManager: () => ({ readFileSync: () => "" }),
  };
  const { setSkinPackForTest } = await import("../minigame/src/render/skinPack.ts");
  const { drawPowerBanner } = await import("../minigame/src/render/powerHint.ts");
  setSkinPackForTest(createSkinPack());
  try {
    const cases: readonly [0 | 1 | 2 | 3, string | undefined, string][] = [
      [CHARACTER.white, "palette-white", "无敌！御风滑翔"],
      [CHARACTER.white, "skin-white-mage", "无敌！星尘四段跳"],
      [CHARACTER.pink, "palette-pink", "无敌！紫花冲击波"],
      [CHARACTER.pink, "skin-pink-ninja", "无敌！樱影疾冲"],
      [CHARACTER.lazy, "palette-lazy", "无敌！薄荷泡泡盾"],
      [CHARACTER.lazy, "skin-lazy-milk", "无敌！暖冬慢享"],
      [CHARACTER.egg, "palette-egg", "无敌！三向散花弹"],
      [CHARACTER.egg, "skin-egg-mecha", "无敌！双星轨道球"],
      [CHARACTER.white, undefined, "无敌！三段跳"],
      [CHARACTER.pink, "crown-palette", "无敌！超高跳"],
    ];
    const mockArt = { sprite() {} } as never;
    for (const [char, skin, expected] of cases) {
      const w = createWorld(FLAT_ROWS, () => 0.5, null, char, undefined, undefined, skin);
      w.sounds.push("inv_get");
      const ev = powerHintEvent(w);
      assert.ok(ev);
      assert.equal(ev.skin, skin);
      const hint = refreshPowerHint(null, ev);
      hint.elapsed = 400; // hold phase
      const texts: string[] = [];
      const ctx = {
        save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
        beginPath() {}, rect() {}, clip() {}, fillRect() {}, moveTo() {}, lineTo() {}, stroke() {},
        fillText(t: string) { texts.push(t); },
        strokeText() {},
        fillStyle: "", strokeStyle: "", lineWidth: 1, font: "", textAlign: "left", textBaseline: "alphabetic", globalAlpha: 1,
      } as unknown as CanvasRenderingContext2D;
      drawPowerBanner(ctx, mockArt, hint);
      assert.ok(texts.includes(expected), `expected banner text "${expected}", got ${JSON.stringify(texts)}`);
    }
  } finally {
    setSkinPackForTest(null);
  }

  // Skin persists across life loss while sleepShield clears.
  const wl = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.lazy, undefined, undefined, "palette-lazy");
  wl.player.sleepShield = true;
  wl.player.state = "dead";
  wl.player.vy = FALL_CAP;
  wl.player.y = wl.camera + 200;
  stepWorld(wl, NO_INPUT);
  assert.equal(wl.player.skin, "palette-lazy");
  assert.ok(!wl.player.sleepShield);
});
