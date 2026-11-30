import type { SidePackageName } from "../core/sideChapters.ts";
import { platform } from "./wx.ts";

export type PackageName = "boss" | "story" | "tutorial" | "sfx" | "worlds" | SidePackageName;

// Retain the shared loading entry point and existing success/failure semantics.
// M2.8e removes only display telemetry; callers still own caching, retries and silent fallback.
export function loadObservedSubpackage(options: { name: PackageName; success(): void; fail(): void }) {
  if (!platform.loadSubpackage) { options.fail(); return; }
  platform.loadSubpackage({ name: options.name, success: options.success, fail: options.fail });
}
