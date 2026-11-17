import { restoreProgress } from "../core/progress.ts";
import type { CampaignProgress } from "../core/progress.ts";
import type { ControlScheme } from "../input/controller.ts";
import { platform } from "./wx.ts";

const PROGRESS_KEY = "campaignProgress.v1";
const CONTROL_SCHEME_KEY = "controlScheme";

export function loadControlScheme(): ControlScheme {
  try {
    return platform.getStorageSync(CONTROL_SCHEME_KEY) === "wheel" ? "wheel" : "drag";
  } catch (error) {
    console.warn("读取操控设置失败", error);
    return "drag";
  }
}

export function saveControlScheme(scheme: ControlScheme) {
  try {
    platform.setStorageSync(CONTROL_SCHEME_KEY, scheme);
  } catch (error) {
    console.warn("保存操控设置失败", error);
  }
}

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
