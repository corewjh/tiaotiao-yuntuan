import { restoreProgress } from "../core/progress.ts";
import type { CampaignProgress } from "../core/progress.ts";
import { platform } from "./wx.ts";

const PROGRESS_KEY = "campaignProgress.v1";

export function loadProgress() {
  try {
    return restoreProgress(platform.getStorageSync(PROGRESS_KEY));
  } catch (error) {
    console.warn("读取关卡存档失败", error);
    return restoreProgress();
  }
}

export function saveProgress(progress: CampaignProgress) {
  try {
    platform.setStorageSync(PROGRESS_KEY, progress);
  } catch (error) {
    console.warn("保存关卡存档失败", error);
  }
}
