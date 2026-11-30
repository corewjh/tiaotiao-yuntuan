// M3.12 subpkg_achievements entry point.
import { ACHIEVEMENT_TUNING } from "./catalog.ts";
import {
  backfillAchievements, claimAchievement, claimAllAchievements, evaluateAchievements, restoreAchievements, unclaimedCount,
} from "./engine.ts";
import { drawPanel, panelActionAt } from "./panel.ts";
import { AchievementToastQueue } from "./toast.ts";
import type { AchievementEvent, AchievementHost, AchievementPack, AchievementPanelView, AchievementSave } from "./types.ts";

export { ACHIEVEMENTS, ACHIEVEMENT_BY_ID, ACHIEVEMENT_TUNING, CATEGORY_LABELS, FILTER_ORDER, PAID_SKIN_IDS } from "./catalog.ts";
export {
  achievementProgress, backfillAchievements, claimAchievement, claimAllAchievements, evaluateAchievements,
  restoreAchievements, unclaimedCount,
} from "./engine.ts";
export { computePanelLayout, drawPanel, filteredAchievements, panelActionAt, totalPagesFor } from "./panel.ts";
export { AchievementToastQueue } from "./toast.ts";

export function createAchievementPack(): AchievementPack {
  const toasts = new AchievementToastQueue();
  let host: AchievementHost | null = null;
  let save: AchievementSave = { unlocked: {}, claimed: {} };
  let ready = false;
  let view: AchievementPanelView | null = null;
  let damaged = false;
  let liveH = 0;
  let liveM = 0;

  function evalAndToast(ev: AchievementEvent) {
    if (!host || !ready) return;
    const res = evaluateAchievements(save, host.snapshot(), ev);
    save = res.save;
    if (res.changed) host.save(save);
    if (res.newlyUnlocked.length) toasts.enqueue(res.newlyUnlocked);
  }

  return {
    init(h) {
      host = h;
      if (ready) return;
      ready = true;
      const res = backfillAchievements(restoreAchievements(h.load()), h.snapshot());
      save = res.save;
      if (res.changed) h.save(save);
    },
    onStartRun() {
      damaged = false;
      liveH = 0;
      liveM = 0;
    },
    onWorldTick(world) {
      if (world.sounds.includes("hurt") || world.sounds.includes("death")) damaged = true;
      if (world.endless) {
        const h = world.endless.height;
        if (h > liveH && ACHIEVEMENT_TUNING.endlessMeters.some(m => liveH < m && h >= m)) {
          liveH = h;
          evalAndToast({ type: "endless", height: h, medals: world.medals });
        }
      }
      if (world.medals >= ACHIEVEMENT_TUNING.singleRunStars && liveM < ACHIEVEMENT_TUNING.singleRunStars) {
        liveM = world.medals;
        evalAndToast({ type: "medals", medals: world.medals });
      }
    },
    onFinish(world, levelId, isBoss, isSide) {
      const endless = world.endless?.result;
      if (endless) {
        evalAndToast({ type: "endless", height: endless.height, medals: endless.medals, ended: true });
      } else if (world.result === "clear" && world.settlement) {
        const sk = world.player.skin;
        evalAndToast({
          type: "clear", levelId, isBoss, isSide,
          crowns: world.settlement.crowns, medals: world.settlement.medals,
          damaged, paidSkin: Boolean(sk && sk !== "crown-palette"), character: world.character,
        });
      }
    },
    onShop() {
      evalAndToast({ type: "shop" });
    },
    hasUnclaimed() {
      return ready && unclaimedCount(save) > 0;
    },
    open() {
      if (ready) view = { filter: "all", page: 0 };
    },
    isOpen() {
      return view !== null;
    },
    touch(x, y, viewport) {
      if (!view || !host) { view = null; return null; }
      const action = panelActionAt(view, save, x, y, viewport);
      if (!action) return null;
      view.notice = undefined;
      if (action.type === "close") { view = null; return "ui_back"; }
      if (action.type === "filter") { view.filter = action.filter; view.page = 0; }
      else if (action.type === "page") view.page = action.page;
      else {
        const res = action.type === "claim" ? claimAchievement(save, action.id) : claimAllAchievements(save);
        if (res) {
          if (!host.save(res.save)) view.notice = "领取保存失败，请重试";
          else { save = res.save; host.addStars(res.reward); }
        }
      }
      return "ui_tap";
    },
    advanceToast(elapsedMs) {
      toasts.advance(elapsedMs);
    },
    drawPanel(ctx, art, balance, viewport) {
      if (view && host) drawPanel(ctx, art, view, save, host.snapshot(), balance, viewport);
    },
    drawToast(ctx, art, topY) {
      if (toasts.hasActive()) toasts.draw(ctx, art, topY);
    },
    getSave() {
      return save;
    },
  };
}
