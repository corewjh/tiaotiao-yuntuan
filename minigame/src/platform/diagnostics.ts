import type { SidePackageName } from "../core/sideChapters.ts";
import { platform } from "./wx.ts";

export type PackageName = "boss" | "story" | "tutorial" | "sfx" | "worlds" | "skins" | "achievements" | "amen" | SidePackageName;

// Retain the shared loading entry point and existing success/failure semantics.
// M2.8e removes only display telemetry; callers still own caching, retries and silent fallback.
export function loadObservedSubpackage(options: { name: PackageName; success(): void; fail(): void }) {
  if (!platform.loadSubpackage) { options.fail(); return; }
  platform.loadSubpackage({ name: options.name, success: options.success, fail: options.fail });
}

const subpkgLoads = new Map<PackageName, Promise<boolean>>();
export function resetSubpackageCache(name?: PackageName) {
  if (name) subpkgLoads.delete(name);
  else subpkgLoads.clear();
}
export function loadSubpackageOnce(name: PackageName): Promise<boolean> {
  let p = subpkgLoads.get(name);
  if (!p) {
    p = new Promise<boolean>(done => loadObservedSubpackage({ name, success: () => done(true), fail: () => done(false) }))
      .catch(() => false)
      .then(ok => { if (!ok) subpkgLoads.delete(name); return ok; });
    subpkgLoads.set(name, p);
  }
  return p;
}
