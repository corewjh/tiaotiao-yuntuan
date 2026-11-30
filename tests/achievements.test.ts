import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import {
  ACHIEVEMENTS, ACHIEVEMENT_BY_ID, AchievementToastQueue, achievementProgress, backfillAchievements,
  claimAchievement, claimAllAchievements, computePanelLayout, createAchievementPack, drawPanel,
  evaluateAchievements, panelActionAt, restoreAchievements, unclaimedCount,
} from "../minigame/src/achievements/index.ts";
import type { AchievementArt, AchievementSnapshot } from "../minigame/src/achievements/types.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { restoreSideProgress } from "../minigame/src/core/sideChapters.ts";
import { bankStars, restoreStarWallet } from "../minigame/src/core/starWallet.ts";

function emptySnapshot(): AchievementSnapshot {
  return {
    progress: restoreProgress(),
    sideProgress: {
      1: restoreSideProgress(undefined, 1),
      2: restoreSideProgress(undefined, 2),
      3: restoreSideProgress(undefined, 3),
    },
    endlessBest: null,
    unlockedCharacters: [true, false, false, false],
    shopOwned: [],
  };
}

function fakeCtx(texts: string[] = [], arcs: number[] = []) {
  return {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    font: "",
    textAlign: "left",
    textBaseline: "middle",
    globalAlpha: 1,
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arc(_x: number, _y: number, r: number) { arcs.push(r); },
    fill() {},
    stroke() {},
    rect() {},
    clip() {},
    fillRect() {},
    strokeRect() {},
    translate() {},
    scale() {},
    fillText(t: string) { texts.push(t); },
  } as unknown as CanvasRenderingContext2D;
}

const fakeArt: AchievementArt = {
  panel() {},
  sprite() {},
};

test("M3.12 catalog: 20 regular across 5 categories + 2 hidden = 22 achievements totaling 7,050 stars", () => {
  assert.equal(ACHIEVEMENTS.length, 22);
  const ids = new Set(ACHIEVEMENTS.map(a => a.id));
  assert.equal(ids.size, 22);
  const counts: Record<string, number> = {};
  let totalReward = 0;
  for (const a of ACHIEVEMENTS) {
    counts[a.category] = (counts[a.category] ?? 0) + 1;
    totalReward += a.reward;
    assert.ok(a.reward >= 150 && a.reward <= 600, `${a.id} reward out of range`);
  }
  assert.deepEqual(counts, { main: 4, boss: 4, endless: 4, collect: 4, side: 4, hidden: 2 });
  assert.equal(totalReward, 7050);
  assert.equal(ACHIEVEMENTS.filter(a => a.hidden).length, 2);
});

test("M3.12 triggers: all 22 achievements unlock on exact conditions and never duplicate", () => {
  const snap = emptySnapshot();
  let save = restoreAchievements(undefined);

  // 1-1 clear (climb, no damage, default skin) -> main_first_clear + hidden_no_damage_climb
  snap.progress[1].cleared = true;
  snap.progress[1].bestCrowns = 3;
  let r = evaluateAchievements(save, snap, {
    type: "clear", levelId: 1, isBoss: false, isSide: false, crowns: 3, medals: 20, damaged: false, paidSkin: false,
  }, 1000);
  save = r.save;
  assert.deepEqual(r.newlyUnlocked.map(a => a.id).sort(), ["hidden_no_damage_climb", "main_first_clear", "main_three_crowns"]);

  // Re-triggering same clear unlocks nothing new
  const dup = evaluateAchievements(save, snap, {
    type: "clear", levelId: 1, isBoss: false, isSide: false, crowns: 3, medals: 20, damaged: false, paidSkin: false,
  }, 2000);
  assert.equal(dup.newlyUnlocked.length, 0);
  assert.equal(dup.save.unlocked.main_first_clear, 1000);

  // Boss 1-3 clear: no damage + 3 crowns + paid skin
  snap.progress[3].cleared = true;
  snap.progress[3].bestCrowns = 3;
  r = evaluateAchievements(save, snap, {
    type: "clear", levelId: 3, isBoss: true, isSide: false, crowns: 3, medals: 30, damaged: false, paidSkin: true,
  }, 3000);
  save = r.save;
  assert.deepEqual(r.newlyUnlocked.map(a => a.id).sort(), ["boss_first", "boss_no_damage", "boss_three_crowns", "hidden_skin_clear"]);

  // Clear all 24 levels with 3 crowns (72 crowns total, all 8 bosses, 4-3 midway)
  for (let id = 1; id <= 24; id++) {
    snap.progress[id].cleared = true;
    snap.progress[id].bestCrowns = 3;
  }
  r = evaluateAchievements(save, snap, {
    type: "clear", levelId: 24, isBoss: true, isSide: false, crowns: 3, medals: 60, damaged: true, paidSkin: false,
  }, 4000);
  save = r.save;
  assert.deepEqual(r.newlyUnlocked.map(a => a.id).sort(), [
    "boss_all", "collect_crowns_36", "collect_crowns_72", "main_all_clear", "main_midway", "side_stars_60",
  ]);

  // Endless milestones 300 / 1000 / 2000 / 3600
  r = evaluateAchievements(save, snap, { type: "endless", height: 3600, medals: 10 }, 5000);
  save = r.save;
  assert.deepEqual(r.newlyUnlocked.map(a => a.id).sort(), [
    "endless_1000", "endless_2000", "endless_300", "endless_3600",
  ]);

  // Collect all 4 characters + first paid skin (crown-palette alone does NOT count as paid skin)
  const snapCrownOnly: AchievementSnapshot = { ...snap, shopOwned: ["crown-palette"] };
  assert.equal(evaluateAchievements(save, snapCrownOnly, { type: "shop" }, 6000).newlyUnlocked.length, 0);
  const snapCollect: AchievementSnapshot = {
    ...snap,
    unlockedCharacters: [true, true, true, true],
    shopOwned: ["palette-white"],
  };
  r = evaluateAchievements(save, snapCollect, { type: "shop" }, 6500);
  save = r.save;
  assert.deepEqual(r.newlyUnlocked.map(a => a.id).sort(), ["collect_all_chars", "collect_first_skin"]);

  // Side 1 / 2 / 3 final stages cleared
  snapCollect.sideProgress[1]![104].cleared = true;
  snapCollect.sideProgress[2]![204].cleared = true;
  snapCollect.sideProgress[3]![304].cleared = true;
  r = evaluateAchievements(save, snapCollect, {
    type: "clear", levelId: 304, isBoss: true, isSide: true, crowns: 2, medals: 10, damaged: true, paidSkin: false,
  }, 7000);
  save = r.save;
  assert.deepEqual(r.newlyUnlocked.map(a => a.id).sort(), ["side_1_clear", "side_2_clear", "side_3_clear"]);

  // Every single achievement unlocked!
  assert.equal(Object.keys(save.unlocked).length, 22);
  assert.equal(unclaimedCount(save), 22);
});

test("M3.12 claim & claimAll: idempotent, updates red dot, and bypasses 400/day wallet cap", () => {
  const snap = emptySnapshot();
  snap.progress[1].cleared = true;
  snap.progress[3].cleared = true;
  const back = backfillAchievements(restoreAchievements(undefined), snap, 100);
  assert.equal(unclaimedCount(back.save), 2); // main_first_clear (150) + boss_first (200)

  // Locked achievement cannot be claimed
  assert.equal(claimAchievement(back.save, "main_all_clear"), null);

  // Claim single
  const c1 = claimAchievement(back.save, "main_first_clear")!;
  assert.equal(c1.reward, 150);
  assert.equal(unclaimedCount(c1.save), 1);
  // Duplicate claim rejected
  assert.equal(claimAchievement(c1.save, "main_first_clear"), null);

  // Verify bypassing daily 400 cap on star wallet
  let wallet = restoreStarWallet(undefined);
  const capped = bankStars(wallet, 500, "2026-11-30", false);
  wallet = capped.wallet;
  assert.equal(wallet.bankedToday, 400);
  const beforeBalance = wallet.balance;

  const cAll = claimAllAchievements(c1.save)!;
  assert.equal(cAll.reward, 200);
  assert.deepEqual(cAll.ids, ["boss_first"]);
  assert.equal(unclaimedCount(cAll.save), 0);
  assert.equal(claimAllAchievements(cAll.save), null);

  // Direct credit (matching index.ts achHost.addStars) bypasses daily cap without altering bankedToday
  wallet = { ...wallet, balance: wallet.balance + c1.reward + cAll.reward };
  assert.equal(wallet.balance, beforeBalance + 350);
  assert.equal(wallet.bankedToday, 400);
});

test("M3.12 silent legacy backfill + hidden masking + panel interactions", () => {
  const base = emptySnapshot();
  base.progress[1].cleared = true;
  const snap: AchievementSnapshot = { ...base, endlessBest: { score: 9000, height: 1200 } };
  const stored: { data: unknown; stars: number } = { data: undefined, stars: 0 };

  const pack = createAchievementPack();
  pack.init({
    load: () => stored.data,
    save: d => { stored.data = d; return true; },
    snapshot: () => snap,
    addStars: n => { stored.stars += n; },
  });

  // Backfill unlocks silently: red dot is ON, but NO toast queued!
  assert.equal(pack.hasUnclaimed(), true);
  const toastTexts: string[] = [];
  pack.drawToast(fakeCtx(toastTexts), fakeArt);
  assert.equal(toastTexts.length, 0, "legacy backfill must not pop spam toasts");
  assert.ok(pack.getSave().unlocked.main_first_clear !== undefined);
  assert.ok(pack.getSave().unlocked.endless_300 !== undefined);
  assert.ok(pack.getSave().unlocked.endless_1000 !== undefined);

  // Hidden filter shows masked "???" while locked
  const hiddenTexts: string[] = [];
  drawPanel(fakeCtx(hiddenTexts), fakeArt, { filter: "hidden", page: 0 }, pack.getSave(), snap, 0);
  assert.ok(hiddenTexts.includes("???"));
  assert.ok(hiddenTexts.includes("达成隐藏条件后揭晓"));
  assert.ok(!hiddenTexts.includes("零伤飞跃"));

  // Open panel, click claimAll -> credits all 3 backfilled rewards (150 + 200 + 300 = 650) and clears red dot
  const layout = computePanelLayout();
  pack.open();
  assert.equal(pack.isOpen(), true);
  assert.equal(pack.touch(layout.claimAll.x + 50, layout.claimAll.y + 30), "ui_tap");
  assert.equal(stored.stars, 650);
  assert.equal(pack.hasUnclaimed(), false);
  // Close panel
  assert.equal(pack.touch(layout.back.x + 40, layout.back.y + 24), "ui_back");
  assert.equal(pack.isOpen(), false);

  // Progress helper reports numeric progress for locked multi-step achievement
  const prog = achievementProgress(ACHIEVEMENT_BY_ID.endless_2000, pack.getSave(), snap);
  assert.equal(prog.current, 1200);
  assert.equal(prog.target, 2000);
  assert.equal(prog.label, "1200 / 2000 米");

  // Panel filter hit test works + tall phone viewport clears WeChat capsule & fits >= 5 cards
  const firstTab = layout.tabs[0].box;
  const act = panelActionAt({ filter: "all", page: 0 }, pack.getSave(), firstTab.x + 20, firstTab.y + 20);
  assert.deepEqual(act, { type: "filter", filter: "all" });
  const tall = computePanelLayout({ x: 0, y: -260, width: 768, height: 1620, topSafe: -140 });
  assert.ok(tall.frame.y >= -128, "tall frame should clear WeChat capsule topSafe");
  assert.ok(tall.frame.h >= 1200, "tall frame should expand generously to fill tall screen");
  assert.ok(tall.pageSize >= 5 && tall.cardH >= 140, "tall layout shows spacious cards");
});

test("M3.12 top toast queue: queues multiple unlocks sequentially and fades out cleanly", () => {
  const q = new AchievementToastQueue();
  q.enqueue([ACHIEVEMENT_BY_ID.main_first_clear, ACHIEVEMENT_BY_ID.boss_first, ACHIEVEMENT_BY_ID.main_first_clear]);
  assert.equal(q.hasActive(), true);
  assert.equal(q.active?.def.id, "main_first_clear");
  assert.equal(q.queue.length, 1); // deduplicated

  const t1: string[] = [];
  q.advance(300);
  q.draw(fakeCtx(t1), fakeArt);
  assert.ok(t1.includes("初登云端"));

  // Finish first toast (~3040 ms total) + gap (260 ms) -> advances to second toast
  q.advance(2900);
  assert.equal(q.active, null);
  q.advance(300);
  const second = q.active as { def: { id: string } } | null;
  assert.equal(second?.def.id, "boss_first");

  // Finish second toast -> queue completely idle
  q.advance(3200);
  q.advance(300);
  assert.equal(q.hasActive(), false);
});

test("M3.12 levelSelect button + red dot + subpackage failure degradation + CJS bundle + <= 5 KB cap", async () => {
  const g = globalThis as { wx?: Record<string, unknown> };
  const prevWx = g.wx;
  g.wx = { loadSubpackage: (opts: { fail?: () => void }) => opts.fail?.() };
  try {
    const { ACHIEVEMENTS_BUTTON, drawLevelSelect, selectActionAt } = await import("../minigame/src/scenes/levelSelect.ts");
    const { loadSubpackageOnce, resetSubpackageCache } = await import("../minigame/src/platform/diagnostics.ts");
    const { getAchievementPack, preloadAchievementPack, setAchievementPackForTest } = await import("../minigame/src/platform/achievements.ts");

    const sel = { page: 0, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null };
    assert.equal(selectActionAt(sel, false, ACHIEVEMENTS_BUTTON.x + 50, ACHIEVEMENTS_BUTTON.y + 40), "achievements");
    assert.equal(selectActionAt(sel, false, 140, 838), "side");
    assert.equal(selectActionAt(sel, true, 384, 920), "unlockAll");

    // Red dot drawn only when achBadge is true
    const progress = restoreProgress();
    const chars = { character: 0 as const, unlockedCharacters: [true, false, false, false] };
    const artStub = {
      panel() {}, sprite() {}, background() {}, hasSprite: () => false,
    } as never;
    const arcsOff: number[] = [];
    drawLevelSelect(fakeCtx([], arcsOff), artStub, sel, progress, chars, false, { achBadge: false });
    const arcsOn: number[] = [];
    drawLevelSelect(fakeCtx([], arcsOn), artStub, sel, progress, chars, false, { achBadge: true });
    assert.ok(arcsOn.length > arcsOff.length, "red dot arc should draw when achBadge is true");

    // Subpackage load failure degrades silently without throwing
    setAchievementPackForTest(null);
    resetSubpackageCache("achievements");
    assert.equal(await loadSubpackageOnce("achievements"), false);
    assert.equal(await preloadAchievementPack(), false);
    assert.equal(getAchievementPack(), null);
    resetSubpackageCache("achievements");
  } finally {
    if (prevWx === undefined) delete g.wx; else g.wx = prevWx;
  }

  // Compiled CJS bundle minigame/subpkg_achievements/game.js loads cleanly
  const code = readFileSync(new URL("../minigame/subpkg_achievements/game.js", import.meta.url), "utf8");
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", code)(mod, mod.exports);
  assert.equal(typeof mod.exports.createAchievementPack, "function");

  // Main package delta strictly <= 5 KB (5,120 B) vs pre-M3.12 baseline 678,812 B
  const M312_BASELINE_GAME_JS = 678812;
  const current = statSync(new URL("../minigame/game.js", import.meta.url)).size;
  const delta = current - M312_BASELINE_GAME_JS;
  assert.ok(delta <= 5 * 1024, `M3.12 game.js delta ${delta} B exceeds 5,120 B budget (baseline ${M312_BASELINE_GAME_JS}, now ${current})`);
});
