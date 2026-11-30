// M3.15 minimal main-package loader hook for subpkg_amen.
import { loadSubpackageOnce } from "../platform/diagnostics.ts";
import type { AmenPack } from "../amen/types.ts";

const h = globalThis as unknown as { __amenPack?: AmenPack | null };
export const getAmenPack = (): AmenPack | null => h.__amenPack || null;
export const setAmenPackForTest = (p: AmenPack | null) => { h.__amenPack = p; };
export function preloadAmenPack(skinId?: string) {
  const ready = (ok: boolean) => {
    const p = ok ? h.__amenPack : null;
    if (p) void p.ensureSkin(skinId);
    return !!p;
  };
  if (h.__amenPack) return Promise.resolve(ready(true));
  return loadSubpackageOnce("amen").then(ok => {
    if (ok && !h.__amenPack) try {
      const m = typeof require === "function" ? require("./subpkg_amen/game.js") as { createAmenPack?: () => AmenPack } : null;
      if (m && m.createAmenPack) h.__amenPack = m.createAmenPack();
    } catch {}
    return ready(ok);
  });
}
