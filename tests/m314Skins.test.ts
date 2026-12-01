// M3.14: 4 characters × 2 hand-illustrated skins + 4 royal crown atlases + dual-tier skills verification.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { CHARACTER, FALL_CAP, INVINCIBLE_TICKS, JUMP, MARKER, OBJECT, SKIN_SKILLS } from "../minigame/src/core/constants.ts";
import { Dandelion } from "../minigame/src/core/boss/dandelion.ts";
import { createObject } from "../minigame/src/core/objects.ts";
import { canDoubleJump, stepPlayer } from "../minigame/src/core/player.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { COSMETICS, equippedAppearance } from "../minigame/src/core/shop.ts";
import { createSkinPack } from "../minigame/src/skins/index.ts";
import { ensureSkinAtlas, releaseUnusedSkinAtlases, resolveSkinFrame } from "../minigame/src/skins/atlases.ts";
import { drawSkinFx } from "../minigame/src/skins/fx.ts";
import { drawArchedTrail, drawShopTrail, resetTrailHistory } from "../minigame/src/skins/trails.ts";

const POSES = [
  "rise_0", "rise_1", "rise_2", "fall_0", "fall_1", "land",
  "dbl_0", "dbl_1", "dbl_2", "hurt", "dead",
] as const;

const SLUGS = [
  "palette_white", "white_mage", "palette_pink", "pink_ninja",
  "palette_lazy", "lazy_milk", "palette_egg", "egg_mecha",
  "crown_0", "crown_1", "crown_2", "crown_3",
] as const;

const FLAT_ROWS = [
  [52, 200, OBJECT.platform, MARKER.start],
  [52, 10, OBJECT.platform, MARKER.goal],
] as const;

test("M3.14 assets: all 12 skin action atlases (11 poses 96x112) + 12-frame portraits atlas exist and subpkg_skins <= 1 MiB", () => {
  let totalBytes = 0;
  for (const slug of SLUGS) {
    const jsonPath = new URL(`../minigame/subpkg_skins/atlas_skin_${slug}.json`, import.meta.url);
    const pngPath = new URL(`../minigame/subpkg_skins/atlas_skin_${slug}.png`, import.meta.url);
    assert.ok(existsSync(jsonPath), `missing ${jsonPath}`);
    assert.ok(existsSync(pngPath), `missing ${pngPath}`);
    totalBytes += statSync(jsonPath).size + statSync(pngPath).size;
    const atlas = JSON.parse(readFileSync(jsonPath, "utf8")) as {
      image: string;
      frames: Record<string, { rect: { w: number; h: number }; anchor: { x: number; y: number } }>;
    };
    assert.equal(atlas.image, `atlas_skin_${slug}.png`);
    for (const pose of POSES) {
      const f = atlas.frames[pose];
      assert.ok(f, `missing pose ${pose} in ${slug}`);
      assert.equal(f.rect.w, 96);
      assert.equal(f.rect.h, 112);
      assert.deepEqual(f.anchor, { x: 48, y: 112 });
    }
  }

  const portJson = new URL("../minigame/subpkg_skins/atlas_skin_portraits.json", import.meta.url);
  const portPng = new URL("../minigame/subpkg_skins/atlas_skin_portraits.png", import.meta.url);
  assert.ok(existsSync(portJson) && existsSync(portPng));
  totalBytes += statSync(portJson).size + statSync(portPng).size;
  const portraits = JSON.parse(readFileSync(portJson, "utf8")) as {
    frames: Record<string, { rect: { w: number; h: number }; anchor: { x: number; y: number } }>;
  };
  for (const key of [
    "palette-white", "skin-white-mage", "palette-pink", "skin-pink-ninja",
    "palette-lazy", "skin-lazy-milk", "palette-egg", "skin-egg-mecha",
    "crown_0", "crown_1", "crown_2", "crown_3",
  ]) {
    const f = portraits.frames[key];
    assert.ok(f, `missing portrait ${key}`);
    assert.equal(f.rect.w, 96);
    assert.equal(f.rect.h, 96);
    assert.deepEqual(f.anchor, { x: 48, y: 48 });
  }
  assert.ok(totalBytes < 1024 * 1024, `subpkg_skins atlas assets ${totalBytes} B should stay well under 1 MiB`);
});

test("M3.14 runtime atlas routing: Artwork.sprite uses illustrated skin atlas directly without RGB tint & releases on cleanup", async () => {
  const g = globalThis as Record<string, unknown>;
  const prevWx = g.wx;
  const createdImages: { src: string; onload?: () => void }[] = [];
  g.wx = {
    createCanvas: () => { throw new Error("tint canvas should NOT be created when illustrated skin atlas is loaded"); },
    createImage: () => {
      const img = {
        _src: "",
        onload: undefined as (() => void) | undefined,
        get src() { return this._src; },
        set src(v: string) {
          this._src = v;
          if (v && this.onload) this.onload();
        },
      };
      createdImages.push(img);
      return img;
    },
    getFileSystemManager: () => ({
      readFileSync: (p: string) => readFileSync(new URL(`../minigame/${p}`, import.meta.url), "utf8"),
    }),
  };

  try {
    const { Artwork } = await import("../minigame/src/render/artwork.ts");
    const { setSkinPackForTest } = await import("../minigame/src/render/skinPack.ts");
    setSkinPackForTest(createSkinPack());

    await ensureSkinAtlas("skin-white-mage", CHARACTER.white);
    await ensureSkinAtlas("crown-palette", CHARACTER.pink);

    assert.ok(resolveSkinFrame("skin-white-mage", "player_rise_0"));
    assert.ok(resolveSkinFrame("skin-white-mage", "ui_char_0"));
    assert.ok(resolveSkinFrame("skin-white-mage", "cheer_0_0"));
    assert.ok(resolveSkinFrame("skin-white-mage", "cheer_0_2"));
    assert.ok(resolveSkinFrame("crown-palette", "p1_fall_0"));
    assert.ok(resolveSkinFrame("crown-palette", "ui_char_1"));
    assert.ok(resolveSkinFrame("crown-palette", "cheer_1_1"));
    assert.ok(resolveSkinFrame("crown-palette", "cheer_1_3"));

    const art = new Artwork();
    const fallbackImg = { tag: "base" } as unknown as HTMLImageElement;
    const frames = (art as unknown as { frames: Map<string, { image: HTMLImageElement; frame: { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } } }> }).frames;
    frames.set("player_rise_0", { image: fallbackImg, frame: { rect: { x: 0, y: 0, w: 96, h: 112 }, anchor: { x: 48, y: 112 } } });
    frames.set("p1_fall_0", { image: fallbackImg, frame: { rect: { x: 0, y: 0, w: 96, h: 112 }, anchor: { x: 48, y: 112 } } });
    frames.set("cheer_0_2", { image: fallbackImg, frame: { rect: { x: 0, y: 0, w: 200, h: 200 }, anchor: { x: 100, y: 188 } } });
    frames.set("cheer_1_3", { image: fallbackImg, frame: { rect: { x: 0, y: 0, w: 200, h: 200 }, anchor: { x: 100, y: 188 } } });
    art.appearance = equippedAppearance({ skins: { 0: "skin-white-mage", 1: "crown-palette" } });

    const drawnImages: unknown[] = [];
    const ctx = { drawImage: (img: unknown) => { drawnImages.push(img); } } as unknown as CanvasRenderingContext2D;
    art.sprite(ctx, "player_rise_0", 200, 300);
    art.sprite(ctx, "p1_fall_0", 200, 300);
    art.sprite(ctx, "cheer_0_2", 384, 650, 200);
    art.sprite(ctx, "cheer_1_3", 384, 650, 150);
    assert.equal(drawnImages.length, 4);
    assert.notEqual(drawnImages[0], fallbackImg, "player_rise_0 renders illustrated mage sheet directly");
    assert.notEqual(drawnImages[1], fallbackImg, "p1_fall_0 renders illustrated pink royal crown sheet directly");
    assert.notEqual(drawnImages[2], fallbackImg, "victory/result cheer_0_2 renders illustrated mage sheet directly");
    assert.notEqual(drawnImages[3], fallbackImg, "victory/result cheer_1_3 renders illustrated pink royal crown sheet directly");

    releaseUnusedSkinAtlases();
    assert.ok(createdImages.some(im => im.src === ""), "releaseUnusedSkinAtlases clears unused action atlas image src");
    setSkinPackForTest(null);
  } finally {
    if (prevWx === undefined) delete g.wx; else g.wx = prevWx;
  }
});

test("M3.14 dual-tier skills: White (晴空飞行员 + 星尘魔法师)", () => {
  // 1. 晴空飞行员 (palette-white): passive slower fall cap + invincible diagonal wind dash knocks nearby enemy (not Boss).
  const wp = createWorld(FLAT_ROWS, () => 0.5, Dandelion, CHARACTER.white, undefined, undefined, "palette-white");
  wp.player.state = "fall"; wp.player.vy = 0; wp.player.heldGravity = 0;
  for (let i = 0; i < 12; i++) stepPlayer(wp.player, NO_INPUT, i + 1);
  assert.equal(wp.player.vy, FALL_CAP * SKIN_SKILLS.pilotPassiveFallScale);

  wp.arena!.phase = "fight"; wp.arena!.frames = 5;
  const boss = (wp.arena!.boss = new Dandelion("normal"));
  const initHp = boss.hp;
  wp.player.invincible = 60;
  wp.player.x = 50; wp.player.px = 50; wp.player.y = wp.camera + 80; wp.player.py = wp.player.y;
  wp.player.state = "fall"; wp.player.vy = 2; wp.player.extraJumps = 0;
  const enemy = createObject(56, wp.camera + 68, OBJECT.firstEnemy, 0);
  wp.objects.push(enemy);
  stepWorld(wp, { ...NO_INPUT, pressJump: "R" });
  assert.ok(wp.player.skinDash && wp.player.skinDash.kind === "pilot");
  stepWorld(wp, NO_INPUT);
  assert.ok(enemy.hit !== null, "pilot invincible wind dash knocks nearby enemy");
  assert.equal(boss.hp, initHp, "pilot wind dash never increases Boss damage");

  // 2. 星尘魔法师 (skin-white-mage): vanish clouds ALWAYS break + sound (normal & inverted); passive 星辉延光 extends invincibility orb by +2s (+33 ticks); invincible 4-jump + stardust blast.
  const rows: [number, number, number, number][] = [
    [52, 200, OBJECT.platform, MARKER.start],
    [52, 10, OBJECT.platform, MARKER.goal],
  ];
  for (let i = 0; i < 8; i++) rows.push([52, 180 - i * 10, OBJECT.platform, 0]);
  rows.push([52, 95, OBJECT.vanish, 0]);
  rows.push([52, 65, OBJECT.orb, 0]);
  const wm = createWorld(rows, () => 0.5, null, CHARACTER.white, undefined, undefined, "skin-white-mage");
  const plats = wm.objects.filter(o => o.type === OBJECT.platform && o.param === 0);
  assert.equal(plats.length, 8);
  for (const pl of plats) {
    wm.player.x = 64; wm.player.px = 64;
    wm.player.y = pl.y - 2; wm.player.py = pl.y - 6;
    wm.player.state = "fall"; wm.player.vy = 4; wm.player.heldGravity = 0;
    stepWorld(wm, NO_INPUT);
  }

  // Vanishing clouds ALWAYS break and play vanish SFX even after 8+ clouds!
  const vanish = wm.objects.find(o => o.type === OBJECT.vanish)!;
  wm.player.x = 64; wm.player.px = 64; wm.player.y = vanish.y - 2; wm.player.py = vanish.y - 6;
  wm.player.state = "fall"; wm.player.vy = 4; wm.player.heldGravity = 0;
  stepWorld(wm, NO_INPUT);
  assert.ok(vanish.vanish > 0, "vanish cloud always breaks on first landing");
  assert.ok(wm.sounds.includes("vanish"), "vanish cloud always plays vanish SFX");

  // Inverted gravity (Side 2) vanishing cloud also breaks immediately, plays SFX, and gets consumed after 3 shatter frames!
  const invWorld = createWorld([[52, 200, OBJECT.platform, MARKER.start], [52, 120, OBJECT.vanish, 0], [52, 10, OBJECT.platform, MARKER.goal]], () => 0.5);
  invWorld.player.flip = { direction: -1, gravityScale: 1, queue() {}, advance() {}, reset() {} } as never;
  const invVanish = invWorld.objects.find(o => o.type === OBJECT.vanish)!;
  invWorld.player.x = 64; invWorld.player.px = 64;
  invWorld.player.y = invVanish.y + 10; invWorld.player.py = invVanish.y + 14;
  invWorld.player.state = "fall"; invWorld.player.vy = -4; invWorld.player.heldGravity = 0;
  stepWorld(invWorld, NO_INPUT);
  assert.ok(invVanish.vanish > 0, "inverted vanish cloud triggers immediate shatter");
  assert.ok(invWorld.sounds.includes("vanish"), "inverted vanish cloud plays vanish SFX");
  for (let i = 0; i < 3; i++) stepWorld(invWorld, NO_INPUT);
  assert.equal(invVanish.consumed, true, "inverted vanish cloud is consumed after 3 shatter ticks");

  // Passive 星辉延光: invincibility orb grants +33 ticks (+2s) compared to base character.
  const orb = wm.objects.find(o => o.type === OBJECT.orb)!;
  orb.consumed = false;
  wm.player.x = orb.x + 4; wm.player.px = orb.x + 4;
  wm.player.y = orb.y + 10; wm.player.py = orb.y + 14;
  wm.player.state = "rise"; wm.player.vy = -4; wm.player.heldGravity = 0; wm.player.invincible = 0;
  stepWorld(wm, NO_INPUT);
  assert.equal(orb.consumed, true, "mage picks up invincibility orb");
  assert.equal(wm.player.invincible, wm.modifiers.invincibleTicks + SKIN_SKILLS.mageInvBonusTicks,
    "mage orb pickup adds +2s (+33 ticks) invincibility bonus");

  // Edge clamping remains standard for mage (no screen wrap).
  wm.player.x = 127; wm.player.px = 127; wm.player.y = 140; wm.player.py = 140;
  wm.player.state = "fall"; wm.player.vy = 2;
  stepWorld(wm, { ...NO_INPUT, heldR: true });
  assert.equal(wm.player.x, 128, "mage stays clamped at screen edge");

  // Invincible 4-jump (3 airborne jumps) + stardust blast knocking close enemy.
  wm.player.invincible = 60;
  wm.player.state = "fall"; wm.player.vy = 2;
  wm.player.extraJumps = 0; assert.equal(canDoubleJump(wm.player), true);
  wm.player.extraJumps = 1; assert.equal(canDoubleJump(wm.player), true);
  wm.player.extraJumps = 2; assert.equal(canDoubleJump(wm.player), true);
  wm.player.extraJumps = 3; assert.equal(canDoubleJump(wm.player), false);

  wm.player.extraJumps = 0;
  wm.player.x = 60; wm.player.px = 60; wm.player.y = wm.camera + 80; wm.player.py = wm.player.y;
  const closeEnemy = createObject(58, wm.camera + 76, OBJECT.firstEnemy, 0);
  wm.objects.push(closeEnemy);
  stepWorld(wm, { ...NO_INPUT, pressJump: "M" });
  assert.ok(closeEnemy.hit !== null, "mage invincible air jump blasts close enemy");
});

test("M3.14 dual-tier skills: Pink (葡萄舞者 + 樱花忍者)", () => {
  // 1. 葡萄舞者 (palette-pink): passive moving cloud takeoff boost (-9.8).
  const wg = createWorld([
    [52, 200, OBJECT.platform, MARKER.start],
    [40, 120, OBJECT.platform, 90], // moving cloud (param > 0)
    [52, 10, OBJECT.platform, MARKER.goal],
  ], () => 0.5, null, CHARACTER.pink, undefined, undefined, "palette-pink");
  wg.player.x = 52; wg.player.px = 52; wg.player.y = 118; wg.player.py = 114;
  wg.player.state = "fall"; wg.player.vy = 4; wg.player.heldGravity = 0;
  stepWorld(wg, NO_INPUT);
  assert.equal(wg.player.vy, SKIN_SKILLS.grapeMoveRiseSpeed, "grape dancer gets subtle moving-cloud takeoff boost");

  // 2. 樱花忍者 (skin-pink-ninja): passive agile mid-air turn on double jump; invincible sakura dash knocks path enemies.
  const wn = createWorld(FLAT_ROWS, () => 0.5, Dandelion, CHARACTER.pink, undefined, undefined, "skin-pink-ninja");
  wn.player.state = "fall"; wn.player.vy = 2; wn.player.extraJumps = 0; wn.player.coast = -4;
  stepPlayer(wn.player, { ...NO_INPUT, pressJump: "R" }, 1);
  assert.ok((wn.player.ninjaTurn ?? 0) > 0);
  const xBefore = wn.player.x;
  stepPlayer(wn.player, { ...NO_INPUT, heldR: true }, 2);
  assert.ok(wn.player.x - xBefore > 4, "ninja agile air turn moves faster than normal RUN (4)");

  wn.arena!.phase = "fight"; wn.arena!.frames = 5;
  const boss = (wn.arena!.boss = new Dandelion("normal"));
  const hp0 = boss.hp;
  wn.player.invincible = 60; wn.player.extraJumps = 0;
  wn.player.state = "fall"; wn.player.vy = 2;
  wn.player.x = 40; wn.player.px = 40; wn.player.y = wn.camera + 80; wn.player.py = wn.player.y;
  const pathEnemy = createObject(52, wn.camera + 68, OBJECT.firstEnemy, 0);
  wn.objects.push(pathEnemy);
  stepWorld(wn, { ...NO_INPUT, pressJump: "R" });
  assert.ok(wn.player.skinDash && wn.player.skinDash.kind === "ninja");
  stepWorld(wn, NO_INPUT);
  assert.ok(pathEnemy.hit !== null, "ninja invincible dash knocks enemy in path");
  assert.equal(boss.hp, hp0, "ninja dash never damages Boss body");
});

test("M3.14 dual-tier skills: Lazy (薄荷睡衣 + 奶茶暖冬)", () => {
  // 1. 薄荷睡衣 (palette-lazy): passive close-range star magnet (pulls near, ignores far).
  const wMint = createWorld([
    [52, 200, OBJECT.platform, MARKER.start],
    [60, 188, OBJECT.medal, 0], // near player (within 24)
    [10, 110, OBJECT.medal, 0], // far from player (> 24)
    [52, 10, OBJECT.platform, MARKER.goal],
  ], () => 0.5, null, CHARACTER.lazy, undefined, undefined, "palette-lazy");
  const medals = wMint.objects.filter(o => o.type === OBJECT.medal);
  const near = medals[0], far = medals[1];
  const nearStartX = near.x, farStartX = far.x;
  wMint.player.x = 76; wMint.player.px = 76; wMint.player.y = 192; wMint.player.py = 192; wMint.player.state = "standing";
  stepWorld(wMint, NO_INPUT);
  assert.notEqual(near.x, nearStartX, "near star pulled gently by mint passive");
  assert.equal(far.x, farStartX, "far star untouched by mint passive");

  // 2. 奶茶暖冬 (skin-lazy-milk): passive +2 hang ticks at spring apex; invincible 60% enemy slow + star extend capped at +40.
  const wMilk = createWorld([
    [52, 200, OBJECT.platform, MARKER.start],
    [52, 140, OBJECT.spring, 0],
    [52, 10, OBJECT.platform, MARKER.goal],
  ], () => 0.5, null, CHARACTER.lazy, undefined, undefined, "skin-lazy-milk");
  wMilk.player.x = 64; wMilk.player.px = 64; wMilk.player.y = 138; wMilk.player.py = 134;
  wMilk.player.state = "fall"; wMilk.player.vy = 4; wMilk.player.heldGravity = 0;
  stepWorld(wMilk, NO_INPUT);
  assert.equal(wMilk.player.vy, JUMP.spring);
  assert.equal(wMilk.player.springHang, SKIN_SKILLS.milkSpringHangTicks);
  // Advance until apex (vy reaches -1); confirm vy holds at -1 for 2 extra hang ticks.
  let apexHolds = 0;
  for (let i = 0; i < 20; i++) {
    const prevVy: number = wMilk.player.vy;
    stepPlayer(wMilk.player, NO_INPUT, i + 1);
    const curVy: number = wMilk.player.vy;
    if (prevVy === -1 && curVy === -1) apexHolds++;
  }
  assert.equal(apexHolds, SKIN_SKILLS.milkSpringHangTicks, "milk-tea holds spring apex for 2 extra ticks");

  // Invincible enemy 60% slow & star extend cap +40.
  const patrol = createObject(40, wMilk.camera + 60, OBJECT.firstEnemy, 90);
  wMilk.objects.push(patrol);
  wMilk.player.invincible = 30; wMilk.player.invExtend = 0;
  wMilk.player.state = "standing";
  const px0 = patrol.x;
  stepWorld(wMilk, NO_INPUT);
  assert.ok(Math.abs((patrol.x - px0) - 0.4) < 1e-6, "invincible milk-tea slows enemy patrol by 60% (speed 0.4)");

  // Collect 15 stars while invincible -> extends at most +40 ticks total.
  wMilk.player.x = 64; wMilk.player.y = wMilk.camera + 80; wMilk.player.state = "rise"; wMilk.player.vy = -2;
  wMilk.player.invincible = 50; wMilk.player.invExtend = 0;
  for (let i = 0; i < 15; i++) {
    wMilk.objects.push(createObject(60, wMilk.player.y - 4, OBJECT.medal, 0));
  }
  stepWorld(wMilk, NO_INPUT);
  assert.equal(wMilk.player.invExtend, SKIN_SKILLS.milkMaxExtendTicks, "star invincibility extension caps at +40 ticks");
  assert.equal(wMilk.player.invincible, 50 - 1 + SKIN_SKILLS.milkMaxExtendTicks);
});

test("M3.14 dual-tier skills: Egg (蜜桃派对 + 机甲小鸡) + VFX renderer smoke", () => {
  // 1. 蜜桃派对 (palette-egg): passive fires 1 upward confetti shot on spring & boost ring.
  const wPeach = createWorld([
    [52, 200, OBJECT.platform, MARKER.start],
    [52, 140, OBJECT.spring, 0],
    [52, 10, OBJECT.platform, MARKER.goal],
  ], () => 0.5, null, CHARACTER.egg, undefined, undefined, "palette-egg");
  wPeach.player.x = 64; wPeach.player.px = 64; wPeach.player.y = 138; wPeach.player.py = 134;
  wPeach.player.state = "fall"; wPeach.player.vy = 4; wPeach.player.heldGravity = 0;
  stepWorld(wPeach, NO_INPUT);
  assert.equal(wPeach.curseShots.length, 1, "spring landing fires 1 upward confetti shot");
  assert.equal(wPeach.curseShots[0].vx, 0);
  assert.ok((wPeach.curseShots[0].vy ?? 0) < 0);

  // 2. 机甲小鸡 (skin-egg-mecha): passive boost aura knocks brushed enemy; invincible twin orbital spheres sweep nearby enemy without homing.
  const wMecha = createWorld(FLAT_ROWS, () => 0.5, Dandelion, CHARACTER.egg, undefined, undefined, "skin-egg-mecha");
  wMecha.arena!.phase = "fight"; wMecha.arena!.frames = 5;
  const boss = (wMecha.arena!.boss = new Dandelion("normal"));
  const hp0 = boss.hp;

  wMecha.player.x = 64; wMecha.player.px = 64; wMecha.player.y = wMecha.camera + 80; wMecha.player.py = wMecha.player.y;
  wMecha.player.state = "boost"; wMecha.player.vy = -4;
  const brushed = createObject(74, wMecha.camera + 70, OBJECT.firstEnemy, 0);
  wMecha.objects.push(brushed);
  stepWorld(wMecha, NO_INPUT);
  assert.ok(brushed.hit !== null, "mecha passive boost electromagnetic aura knocks brushed enemy");

  // Invincible twin orbital spheres sweep nearby enemies while disabling homing curseShots.
  wMecha.player.invincible = INVINCIBLE_TICKS;
  wMecha.player.state = "standing";
  wMecha.player.x = 64; wMecha.player.y = wMecha.camera + 80;
  wMecha.player.orbitAngle = 0;
  const orbitTarget = createObject(64 + SKIN_SKILLS.mechaOrbitRadius - 4, wMecha.camera + 70, OBJECT.firstEnemy, 0);
  wMecha.objects.push(orbitTarget);
  for (let i = 0; i < 4; i++) stepWorld(wMecha, NO_INPUT);
  assert.equal(wMecha.curseShots.length, 0, "mecha invincible does not fire homing shots");
  assert.ok(orbitTarget.hit !== null, "mecha twin orbital spheres sweep nearby enemy");
  assert.equal(boss.hp, hp0, "mecha skills never damage Boss body");

  // VFX renderer smoke test across active states.
  const ops: string[] = [];
  const ctx = {
    save() { ops.push("save"); }, restore() { ops.push("restore"); },
    translate() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    arc() { ops.push("arc"); }, ellipse() { ops.push("ellipse"); },
    fill() { ops.push("fill"); }, stroke() { ops.push("stroke"); },
    fillStyle: "", strokeStyle: "", lineWidth: 1, globalAlpha: 1,
  } as unknown as CanvasRenderingContext2D;
  drawSkinFx(ctx, wMecha, 384, 500, 1, wMecha.camera, 0);
  assert.ok(ops.includes("arc") && ops.includes("ellipse"));
});

test("M3.14+ trails: all 11 trails render subtle cloud phantoms + hero elements, reset on teleport, and animate in shop", async () => {
  const trails = COSMETICS.filter((c): c is Extract<typeof c, { kind: "trail" }> => c.kind === "trail");
  assert.equal(trails.length, 11);

  const makeCtx = () => {
    const ops: string[] = [];
    let depth = 0;
    const ctx = {
      save() { depth++; ops.push("save"); },
      restore() { depth--; ops.push("restore"); },
      translate() {}, rotate() {}, scale() {},
      beginPath() {}, closePath() {},
      rect() {}, roundRect() {}, clip() {},
      moveTo() { ops.push("moveTo"); },
      lineTo() { ops.push("lineTo"); },
      quadraticCurveTo() { ops.push("quad"); },
      arc() { ops.push("arc"); },
      ellipse() { ops.push("ellipse"); },
      fill() { ops.push("fill"); },
      stroke() { ops.push("stroke"); },
      drawImage() { ops.push("drawImage"); },
      fillStyle: "", strokeStyle: "", lineWidth: 1, lineCap: "butt", lineJoin: "miter", globalAlpha: 1,
    } as unknown as CanvasRenderingContext2D;
    return { ctx, ops, depth: () => depth };
  };

  for (const trail of trails) {
    resetTrailHistory();
    const w = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.white);
    w.player.state = "rise";
    const { ctx, ops, depth } = makeCtx();
    for (let i = 0; i < 6; i++) {
      w.tick = i + 1;
      w.player.px = 50 + i * 2;
      w.player.x = 52 + i * 2;
      w.player.py = 180 - i * 4;
      w.player.y = 176 - i * 4;
      drawArchedTrail(ctx, trail, w, w.camera, 0.5, false);
    }
    assert.equal(depth(), 0, `balanced save/restore for ${trail.id}`);
    assert.ok(ops.includes("stroke") && (ops.includes("fill") || ops.includes("ellipse")), `${trail.id} renders ribbon and accents`);

    // Teleport reset: large jump clears history so no stray cross-screen line is drawn on the teleport tick.
    const { ctx: tCtx, ops: tOps, depth: tDepth } = makeCtx();
    w.tick = 10;
    w.player.px = 120; w.player.x = 120;
    w.player.py = 40; w.player.y = 40;
    drawArchedTrail(tCtx, trail, w, w.camera, 0, false);
    assert.equal(tDepth(), 0);
    assert.equal(tOps.includes("stroke"), false, `${trail.id} clears history on sudden teleport`);

    // Sub-tick 60fps parabolic sampling & bounce detachment produce cloud phantoms without save/restore leaks.
    const { ctx: bCtx, ops: bOps, depth: bDepth } = makeCtx();
    resetTrailHistory();
    const bw = createWorld(FLAT_ROWS, () => 0.5, null, CHARACTER.white);
    bw.player.state = "fall";
    bw.player.vy = 4;
    for (let step = 0; step < 8; step++) {
      bw.tick = Math.floor(step / 2) + 1;
      bw.player.px = 40 + step * 1.6;
      bw.player.x = 41.6 + step * 1.6;
      bw.player.py = 140 + step * 2.5;
      bw.player.y = 142.5 + step * 2.5;
      bw.player.landed = step === 4;
      if (step >= 5) { bw.player.state = "rise"; bw.player.vy = -8; }
      drawArchedTrail(bCtx, trail, bw, bw.camera, (step % 2) * 0.5, false);
    }
    assert.equal(bDepth(), 0, `balanced save/restore across bounce detach for ${trail.id}`);
    assert.ok(bOps.includes("arc") && bOps.includes("fill") && bOps.includes("stroke"), `${trail.id} draws cloud phantoms & diffusing mist across bounce`);

    // Shop animated arc preview.
    const { ctx: sCtx, ops: sOps, depth: sDepth } = makeCtx();
    drawShopTrail(sCtx, trail, 200, 300, 220, 108);
    assert.equal(sDepth(), 0);
    assert.ok(sOps.includes("stroke") && sOps.includes("fill") && sOps.includes("arc"), `${trail.id} shop arc preview draws cleanly with cloud head & phantoms`);
  }

  // Shop frame preview uses activeChar rather than hardcoded White Cloud (0).
  const g = globalThis as Record<string, unknown>;
  const prevWx = g.wx;
  g.wx = { getStorageSync: () => undefined, setStorageSync() {} };
  try {
    const { drawShop, visibleCosmetics } = await import("../minigame/src/scenes/shop.ts");
    const { setSkinPackForTest } = await import("../minigame/src/render/skinPack.ts");
    setSkinPackForTest(createSkinPack());
    const drawnKeys: string[] = [];
    const art = {
      panel() {},
      sprite(_c: unknown, key: string) { drawnKeys.push(key); },
    } as never;
    const { ctx } = makeCtx();
    (ctx as unknown as { fillText(): void }).fillText = () => {};
    (ctx as unknown as { roundRect(): void }).roundRect = () => {};
    (ctx as unknown as { rect(): void }).rect = () => {};
    const framePage = Math.floor(visibleCosmetics(false).findIndex(c => c.kind === "frame") / 6);
    drawShop(ctx, art, { tab: "cosmetics", page: framePage }, {
      balance: 0, owned: [], equip: {}, items: { starter: 0, reroll: 0 }, character: CHARACTER.egg,
    });
    assert.ok(drawnKeys.includes("ui_char_3"), "shop frame preview renders active character (egg = 3)");
    setSkinPackForTest(null);
  } finally {
    if (prevWx === undefined) delete g.wx; else g.wx = prevWx;
  }
});
