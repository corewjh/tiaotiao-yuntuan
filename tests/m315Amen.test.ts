// M3.15 Character 4 (阿闷) comprehensive verification:
// subpkg_amen atlases/CJS, spoiler-free 4->5 unlock & shop filter, reveal cutscene,
// audio routing, base power「小雷阵雨」+ 2 dual-tier skins (zero Boss body damage), and 2 hidden achievements.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { createAchievementPack, evaluateAchievements, restoreAchievements } from "../minigame/src/achievements/index.ts";
import type { AchievementSnapshot } from "../minigame/src/achievements/types.ts";
import { createAmenPack, ensureAmenAtlas, resolveAmenFrame, resolveAmenPortrait } from "../minigame/src/amen/index.ts";
import { restoreCharacters, selectCharacter, unlockAmen } from "../minigame/src/core/characterProgress.ts";
import { AMEN_SKILLS } from "../minigame/src/core/characterPowers.ts";
import { BLINK_TICKS, CHARACTER, OBJECT } from "../minigame/src/core/constants.ts";
import { hurt } from "../minigame/src/core/collide.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { buyCharacter, cosmeticPrice, equippedAppearance, findCosmetic } from "../minigame/src/core/shop.ts";
import { restoreSideProgress } from "../minigame/src/core/sideChapters.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { canvasMock } from "./helpers/canvas.ts";

const BASE_ROWS = [
  [44, 180, OBJECT.platform, -1],
  [44, 140, OBJECT.platform, 0],
  [44, 40, OBJECT.platform, -5],
] as const;

const POSES = [
  "rise_0", "rise_1", "rise_2", "fall_0", "fall_1", "land",
  "dbl_0", "dbl_1", "dbl_2", "hurt", "dead",
] as const;

test("M3.15 assets, subpkg_amen CJS bundle, audio files & main-bundle <= 5 KB budget", () => {
  const gameJson = JSON.parse(readFileSync(new URL("../minigame/game.json", import.meta.url), "utf8")) as {
    subpackages: { name: string; root: string }[];
  };
  assert.ok(gameJson.subpackages.some(s => s.name === "amen" && s.root === "subpkg_amen"));

  for (const slug of ["base", "rainbow", "storm", "crown"]) {
    const jsonUrl = new URL(`../minigame/subpkg_amen/atlas_amen_${slug}.json`, import.meta.url);
    const pngUrl = new URL(`../minigame/subpkg_amen/atlas_amen_${slug}.png`, import.meta.url);
    assert.ok(existsSync(jsonUrl), `missing atlas_amen_${slug}.json`);
    assert.ok(existsSync(pngUrl) && statSync(pngUrl).size > 5000, `missing/tiny atlas_amen_${slug}.png`);
    const data = JSON.parse(readFileSync(jsonUrl, "utf8")) as { frames: Record<string, { rect: { w: number; h: number }; anchor: { x: number; y: number } }> };
    for (const pose of POSES) {
      const f = data.frames[pose];
      assert.ok(f, `missing ${pose} in atlas_amen_${slug}`);
      assert.deepEqual([f.rect.w, f.rect.h, f.anchor.x, f.anchor.y], [96, 112, 48, 112]);
    }
  }

  const portJson = JSON.parse(readFileSync(new URL("../minigame/subpkg_amen/atlas_amen_portraits.json", import.meta.url), "utf8")) as {
    frames: Record<string, { rect: { w: number; h: number }; anchor: { x: number; y: number } }>;
  };
  for (const key of ["base", "skin-amen-rainbow", "skin-amen-storm", "crown_4"]) {
    const f = portJson.frames[key];
    assert.ok(f, `missing portrait ${key}`);
    assert.deepEqual([f.rect.w, f.rect.h, f.anchor.x, f.anchor.y], [96, 96, 48, 48]);
  }

  // Compiled CJS bundle minigame/subpkg_amen/game.js loads cleanly
  const code = readFileSync(new URL("../minigame/subpkg_amen/game.js", import.meta.url), "utf8");
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", code)(mod, mod.exports);
  assert.equal(typeof mod.exports.createAmenPack, "function");

  // Exclusive audio files exist in subpkg_sfx
  for (const file of ["sfx_death_4.mp3", "sfx_power_4.mp3"]) {
    const p = new URL(`../minigame/subpkg_sfx/${file}`, import.meta.url);
    assert.ok(existsSync(p) && statSync(p).size > 4000, `missing/tiny ${file}`);
  }

  // Main package delta strictly <= 5,120 B vs post-M3.15 baseline 695,812 B
  const BASELINE_GAME_JS = 695812;
  const current = statSync(new URL("../minigame/game.js", import.meta.url)).size;
  const delta = current - BASELINE_GAME_JS;
  assert.ok(delta <= 5 * 1024, `M3.15 game.js delta ${delta} B exceeds 5,120 B budget (baseline ${BASELINE_GAME_JS}, now ${current})`);
});

test("M3.15 spoiler-free unlock, 4->5 slot expansion, shop filtering, reveal cutscene & audio routing", async () => {
  const played: string[] = [];
  const g = globalThis as Record<string, unknown>;
  const prevWx = g.wx;
  g.wx = {
    getStorageSync: () => undefined,
    setStorageSync() {},
    loadSubpackage: ({ success }: { success(): void }) => success(),
    createInnerAudioContext: () => ({
      src: "",
      volume: 1,
      play(this: { src: string }) { played.push(this.src); },
      stop() {},
      onEnded() {},
      onError() {},
    }),
    getFileSystemManager: () => ({
      readFileSync: (path: string) => readFileSync(new URL(`../minigame/${path}`, import.meta.url), "utf8"),
    }),
    createImage: () => ({
      onload: undefined as (() => void) | undefined,
      set src(v: string) {
        (this as { _src?: string })._src = v;
        if (v) this.onload?.();
      },
      get src() { return (this as { _src?: string })._src ?? ""; },
    }),
  };

  try {
    const { drawLevelSelect, selectActionAt } = await import("../minigame/src/scenes/levelSelect.ts");
    const { visibleCosmetics } = await import("../minigame/src/scenes/shop.ts");
    const { createAudio, preloadSfxPackage, resetDeathSfxState } = await import("../minigame/src/platform/audio.ts");
    const { Artwork } = await import("../minigame/src/render/artwork.ts");
    const { setAmenPackForTest } = await import("../minigame/src/render/amenPack.ts");

    // 1. Before unlock: 4 slots only, Amen hidden in shop, cannot buy Amen with stars
    const prog = restoreProgress({ 24: { cleared: true } });
    const roster = restoreCharacters(prog);
    assert.equal(roster.unlockedCharacters[CHARACTER.amen], false, "8-3 clear leaves Amen locked until reveal/backfill runs");
    assert.equal(buyCharacter({ balance: 99999, day: "2026-11-30", bankedToday: 0, adBonusToday: 0 }, roster, CHARACTER.amen), null);

    const sel = { page: 0, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null };
    const spritesBefore: string[] = [];
    const labelsBefore: string[] = [];
    const art = { panel() {}, sprite(_: unknown, k: string) { spritesBefore.push(k); }, background() {}, hasSprite: () => false } as never;
    drawLevelSelect(canvasMock({ fillText: t => { labelsBefore.push(String(t)); } }), art, sel, prog, roster, false);
    assert.ok(!spritesBefore.includes("ui_char_4"), "Amen portrait hidden before unlock");
    assert.ok(!labelsBefore.includes("阿闷"), "Amen label hidden before unlock");
    assert.deepEqual(selectActionAt(sel, false, 650, 134, false, false), { character: 3 });

    const shopBefore = visibleCosmetics(false);
    assert.ok(!shopBefore.some(c => c.kind === "skin" && c.character === CHARACTER.amen), "Amen skins hidden in shop before unlock");

    // 2. Unlock Amen -> 5 slots + Amen skins visible in shop
    assert.equal(unlockAmen(roster), true);
    assert.equal(unlockAmen(roster), false);
    assert.equal(selectCharacter(roster, CHARACTER.amen), true);

    const spritesAfter: string[] = [];
    const labelsAfter: string[] = [];
    const artAfter = { panel() {}, sprite(_: unknown, k: string) { spritesAfter.push(k); }, background() {}, hasSprite: () => false } as never;
    drawLevelSelect(canvasMock({ fillText: t => { labelsAfter.push(String(t)); } }), artAfter, sel, prog, roster, false);
    assert.ok(spritesAfter.includes("ui_char_4"), "Amen portrait shown after unlock");
    assert.ok(labelsAfter.includes("阿闷"), "Amen label shown after unlock");
    assert.deepEqual(selectActionAt(sel, false, 646, 134, false, true), { character: 4 });

    const shopAfter = visibleCosmetics(true);
    assert.equal(cosmeticPrice(findCosmetic("skin-amen-rainbow")!), 1500);
    assert.equal(cosmeticPrice(findCosmetic("skin-amen-storm")!), 1800);
    assert.equal(shopAfter.filter(c => c.kind === "skin" && c.character === CHARACTER.amen).length, 2);

    // 3. Amen atlas & cheer resolution + Artwork.sprite direct rendering
    const amenPack = createAmenPack();
    setAmenPackForTest(amenPack);
    try {
      await ensureAmenAtlas(undefined);
      assert.ok(resolveAmenPortrait(undefined));
      assert.ok(resolveAmenPortrait("skin-amen-rainbow"));
      assert.ok(resolveAmenPortrait("skin-amen-storm"));
      assert.ok(resolveAmenPortrait("crown-palette"));
      assert.ok(resolveAmenFrame(undefined, "p4_rise_0"));
      assert.ok(resolveAmenFrame(undefined, "cheer_4_2"));
      await ensureAmenAtlas("skin-amen-rainbow");
      assert.ok(resolveAmenFrame("skin-amen-rainbow", "p4_fall_0"));
      await ensureAmenAtlas("crown-palette");
      assert.ok(resolveAmenFrame("crown-palette", "p4_dbl_2"));
      await ensureAmenAtlas("skin-amen-storm");
      assert.ok(resolveAmenFrame("skin-amen-storm", "cheer_4_3"));

      const drawn: unknown[] = [];
      const realArt = new Artwork();
      realArt.appearance = equippedAppearance({ skins: { 4: "skin-amen-storm" } });
      const drawCtx = canvasMock({ drawImage: (img: unknown) => { drawn.push(img); } });
      realArt.sprite(drawCtx, "p4_rise_0", 200, 300);
      realArt.sprite(drawCtx, "cheer_4_2", 384, 650, 200);
      realArt.sprite(drawCtx, "ui_char_4", 100, 100, 64);
      assert.equal(drawn.length, 3);

      // Reveal cutscene lifecycle (guard -> dismiss)
      const revealTexts: string[] = [];
      amenPack.openReveal();
      assert.equal(amenPack.isRevealOpen(), true);
      amenPack.advanceReveal(200);
      amenPack.drawReveal(canvasMock({ fillText: t => { revealTexts.push(String(t)); } }), artAfter);
      assert.ok(revealTexts.includes("隐藏伙伴加入！"));
      assert.ok(revealTexts.includes("阿闷"));
      assert.ok(revealTexts.includes("无敌特技：小雷阵雨"));
      assert.equal(amenPack.touchReveal(384, 780), true);
      assert.equal(amenPack.isRevealOpen(), true, "tap within 450ms guard does not skip reveal");
      amenPack.advanceReveal(400);
      assert.equal(amenPack.touchReveal(384, 780), true);
      assert.equal(amenPack.isRevealOpen(), false, "tap after guard dismisses reveal");
    } finally {
      setAmenPackForTest(null);
    }

    // 4. Audio routing: fallback before sfx pack, dedicated sfx_death_4 & sfx_power_4 after preload
    resetDeathSfxState();
    const audio = createAudio();
    audio.play("inv_get", CHARACTER.amen);
    assert.equal(played[0], "audio/sfx_power_0.mp3");
    await preloadSfxPackage();
    audio.play("death", CHARACTER.amen);
    audio.play("inv_get", CHARACTER.amen);
    assert.deepEqual(played.slice(1), ["subpkg_sfx/sfx_death_4.mp3", "subpkg_sfx/sfx_power_4.mp3"]);
  } finally {
    if (prevWx === undefined) delete g.wx; else g.wx = prevWx;
  }
});

test("M3.15 gameplay: base 小雷阵雨, 晴后彩虹, 雷雨小霸王 work accurately with zero Boss body damage", () => {
  // 1. Base Amen「小雷阵雨」strikes nearby/below enemy & Boss minion, zero Boss HP damage
  const baseRows = [
    ...BASE_ROWS,
    [76, 175, OBJECT.firstEnemy, 0], // within rainRx=38 to the side, clear of player body box
    [118, 120, OBJECT.firstEnemy, 0], // far horizontally outside rainRx
  ];
  const wBase = createWorld(baseRows, () => 0.5, "dandelion", CHARACTER.amen);
  wBase.arena!.phase = "fight";
  wBase.arena!.frames = 2;
  wBase.arena!.boss = new wBase.arena!.create("normal");
  const boss = wBase.arena!.boss!;
  const initHp = boss.hp;
  wBase.player.invincible = 60;
  wBase.player.amenTimer = 0;
  const nearEnemy = wBase.objects.find(o => o.type === OBJECT.firstEnemy && o.x === 76)!;
  const farEnemy = wBase.objects.find(o => o.type === OBJECT.firstEnemy && o.x === 118)!;
  stepWorld(wBase, NO_INPUT);
  assert.ok(nearEnemy.hit, "小雷阵雨 strikes nearby enemy");
  assert.equal(farEnemy.hit, null, "小雷阵雨 leaves distant enemy untouched");
  assert.equal(boss.hp, initHp, "小雷阵雨 deals zero Boss body damage");
  assert.ok(wBase.player.skinFx?.some(f => f.kind === "amen_bolt"), "pushes amen_bolt VFX");

  // 2. Skin 1「晴后彩虹」: extended post-hurt blink + landing shimmer + invincible rainbow wave
  const rainbowRows = [
    ...BASE_ROWS,
    [72, 145, OBJECT.firstEnemy, 0],
  ];
  const wRain = createWorld(rainbowRows, () => 0.5, "dandelion", CHARACTER.amen, undefined, undefined, "skin-amen-rainbow");
  wRain.arena!.phase = "fight";
  wRain.arena!.frames = 2;
  wRain.arena!.boss = new wRain.arena!.create("normal");
  wRain.medals = 20;
  const rainBossHp = wRain.arena!.boss!.hp;
  hurt(wRain);
  assert.equal(wRain.player.blink, BLINK_TICKS + AMEN_SKILLS.rainbowBlinkBonus, "晴后彩虹 extends hurt blink");
  wRain.player.state = "fall";
  wRain.player.blink = 0;
  wRain.player.y = 142;
  wRain.player.vy = 4;
  stepWorld(wRain, NO_INPUT);
  assert.ok(wRain.player.skinFx?.some(f => f.kind === "amen_rainbow_land"), "landing triggers rainbow shimmer");

  wRain.player.invincible = 60;
  wRain.player.amenTimer = 0;
  const waveEnemy = wRain.objects.find(o => o.type === OBJECT.firstEnemy)!;
  stepWorld(wRain, NO_INPUT);
  assert.ok(waveEnemy.hit, "晴后彩虹 invincible rainbow wave knocks nearby enemy");
  assert.equal(wRain.arena!.boss!.hp, rainBossHp, "晴后彩虹 deals zero Boss body damage");
  assert.ok(wRain.player.skinFx?.some(f => f.kind === "amen_rainbow_wave"), "pushes amen_rainbow_wave VFX");

  // 3. Skin 2「雷雨小霸王」: passive double-jump arc below + invincible vertical strikes capped at 2
  const stormRows = [
    ...BASE_ROWS,
    [54, 152, OBJECT.firstEnemy, 0], // directly beneath player for double-jump arc
    [12, 92, OBJECT.firstEnemy, 0],
    [34, 92, OBJECT.firstEnemy, 0],
    [80, 92, OBJECT.firstEnemy, 0],
    [106, 92, OBJECT.firstEnemy, 0],
  ];
  const wStorm = createWorld(stormRows, () => 0.5, "dandelion", CHARACTER.amen, undefined, undefined, "skin-amen-storm");
  wStorm.arena!.phase = "fight";
  wStorm.arena!.frames = 2;
  wStorm.arena!.boss = new wStorm.arena!.create("normal");
  const stormBossHp = wStorm.arena!.boss!.hp;
  wStorm.player.x = 54;
  wStorm.player.y = 140;
  wStorm.player.vy = 2;
  wStorm.player.state = "fall";
  wStorm.player.extraJumps = 0;
  const belowEnemy = wStorm.objects.find(o => o.type === OBJECT.firstEnemy && o.x === 54)!;
  stepWorld(wStorm, { ...NO_INPUT, pressJump: "M" });
  assert.ok(belowEnemy.hit, "雷雨小霸王 double-jump arc knocks enemy directly below");
  assert.ok(wStorm.player.skinFx?.some(f => f.kind === "amen_arc"), "pushes amen_arc VFX");

  wStorm.player.invincible = 60;
  wStorm.player.amenTimer = 0;
  stepWorld(wStorm, NO_INPUT);
  const struck = wStorm.objects.filter(o => o.type === OBJECT.firstEnemy && o !== belowEnemy && o.hit);
  assert.equal(struck.length, AMEN_SKILLS.stormMaxStrikes, "雷雨小霸王 caps invincible strikes at 2 per volley");
  assert.equal(wStorm.player.skinFx?.filter(f => f.kind === "amen_strike").length, AMEN_SKILLS.stormMaxStrikes);
  assert.equal(wStorm.arena!.boss!.hp, stormBossHp, "雷雨小霸王 deals zero Boss body damage");

  // 4. drawAmenFx renders all effects cleanly without throwing
  const amenPack = createAmenPack();
  const fxCtx = canvasMock();
  amenPack.drawFx(fxCtx, wBase, 300, 500, 1, 0, 1);
  amenPack.drawFx(fxCtx, wRain, 300, 500, 1, 0, 1);
  amenPack.drawFx(fxCtx, wStorm, 300, 500, 1, 0, 1);
});

test("M3.15 hidden achievements: 第五朵云 (Amen joins) & 父子切磋 (Amen defeats Side 1 Boss)", () => {
  const snap: AchievementSnapshot = {
    progress: restoreProgress(),
    sideProgress: {
      1: restoreSideProgress(undefined, 1),
      2: restoreSideProgress(undefined, 2),
      3: restoreSideProgress(undefined, 3),
    },
    endlessBest: null,
    unlockedCharacters: [true, false, false, false, false],
    shopOwned: [],
  };
  let save = restoreAchievements(undefined);

  // Defeating Side 1 Boss (104) as White does NOT unlock 父子切磋
  snap.sideProgress[1]![104].cleared = true;
  let r = evaluateAchievements(save, snap, {
    type: "clear", levelId: 104, isBoss: true, isSide: true, crowns: 2, medals: 20, damaged: false, paidSkin: false, character: CHARACTER.white,
  }, 1000);
  save = r.save;
  assert.ok(!save.unlocked.hidden_amen_join);
  assert.ok(!save.unlocked.hidden_amen_vs_thunder);

  // Unlocking Amen triggers 第五朵云
  (snap.unlockedCharacters as boolean[])[CHARACTER.amen] = true;
  r = evaluateAchievements(save, snap, { type: "shop" }, 2000);
  save = r.save;
  assert.deepEqual(r.newlyUnlocked.map(a => a.id), ["hidden_amen_join"]);

  // Defeating Side 1 Boss (104) as Amen triggers 父子切磋
  r = evaluateAchievements(save, snap, {
    type: "clear", levelId: 104, isBoss: true, isSide: true, crowns: 2, medals: 20, damaged: false, paidSkin: false, character: CHARACTER.amen,
  }, 3000);
  save = r.save;
  assert.deepEqual(r.newlyUnlocked.map(a => a.id), ["hidden_amen_vs_thunder"]);

  // Verify AchievementPack.onFinish passes world.character cleanly
  const pack = createAchievementPack();
  let savedRaw: unknown;
  pack.init({
    load: () => undefined,
    save: d => { savedRaw = d; return true; },
    snapshot: () => snap,
    addStars() {},
  });
  const w = createWorld(BASE_ROWS, () => 0.5, null, CHARACTER.amen);
  w.result = "clear";
  w.settlement = {
    processScore: 1000, medals: 10, timeBonus: 0, total: 1000,
    collectionComplete: false, crowns: 1, crownTimeSeconds: 180,
    crownRevealTicks: 0, shownMedals: 10, shownTimeBonus: 0,
  };
  pack.onFinish(w, 104, true, true);
  assert.ok(pack.getSave().unlocked.hidden_amen_join !== undefined);
  assert.ok(pack.getSave().unlocked.hidden_amen_vs_thunder !== undefined);
  assert.ok(savedRaw);
});
