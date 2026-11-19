import { platform } from "./wx.ts";

export type PackageName = "bgm" | "boss" | "story";
export interface PackageStatus {
  state: "waiting" | "loading" | "success" | "failure";
  elapsedMs?: number;
  progress?: number;
}
const packages: Record<PackageName, PackageStatus> = {
  bgm: { state: "waiting" }, boss: { state: "waiting" }, story: { state: "waiting" },
};

export function packageStatus(name: PackageName): Readonly<PackageStatus> {
  return { ...packages[name] };
}

// Observe the existing request/callbacks; callers retain their caching, failure and retry behavior.
export function loadObservedSubpackage(options: { name: PackageName; success(): void; fail(): void }) {
  const startedAt = Date.now();
  const status: PackageStatus = packages[options.name] = { state: "loading" };
  const finish = (success: boolean) => {
    status.state = success ? "success" : "failure";
    status.elapsedMs = Math.max(0, Date.now() - startedAt);
    if (success) status.progress = 100;
    (success ? options.success : options.fail)();
  };
  try {
    if (!platform.loadSubpackage) return finish(false);
    const task = platform.loadSubpackage({ name: options.name, success: () => finish(true), fail: () => finish(false) });
    try {
      task?.onProgressUpdate?.(({ progress }) => {
        if (status.state === "loading" && Number.isFinite(progress)) {
          status.progress = Math.max(0, Math.min(100, Math.round(progress)));
        }
      });
    } catch { /* Optional progress reporting must never affect package loading. */ }
  } catch (error) {
    status.state = "failure";
    status.elapsedMs = Math.max(0, Date.now() - startedAt);
    throw error;
  }
}

export function showPackageDiagnostics() {
  const version = platform.getAccountInfoSync?.().miniProgram.envVersion;
  return version === "develop" || version === "trial";
}

export function packageStatusText(name: PackageName) {
  const status = packages[name];
  const value = status.state === "waiting" ? "等待" : status.state === "failure" ? "失败"
    : status.state === "success" ? `成功用时 ${status.elapsedMs} ms`
    : `加载中${status.progress === undefined ? "" : ` ${status.progress}%`}`;
  return `${name}: ${value}`;
}
