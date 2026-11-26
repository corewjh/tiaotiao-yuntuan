// M3.7 Chunks 68–69: Tutorial copy builders (all <= 16 chars, aligned with GAME_RULES §6, §10, §15–17).
// Lives exclusively in subpkg_tutorial (0 B in main package). All copy: TODO(verify).
import type { ControlScheme } from "../input/controller.ts";
import type { TutorialMode, TutorialTipSpec } from "../platform/tutorial.ts";

/** M3.7 Chunk 68: 1-1 move tip (0.5 s after start, early dismiss at >= 16 units travel). TODO(verify) */
export function mainlineMoveTip(scheme: ControlScheme): TutorialTipSpec {
  return {
    id: "move",
    scope: "mainline",
    text: scheme === "wheel" ? "左右推轮盘移动" : "按住屏幕左右拖动",
    icon: scheme === "wheel" ? "wheel_x" : "drag_x",
  };
}

/** M3.7 Chunk 68: Double-jump tip (after 2nd landing on first canDoubleJump window). TODO(verify) */
export function mainlineDjumpTip(scheme: ControlScheme, autoDoubleJump: boolean): TutorialTipSpec {
  const text = scheme === "wheel"
    ? "往上推轮盘，再跳一次"
    : autoDoubleJump
      ? "手指上推，自动二段跳"
      : "跳到高处点一下，再跳一次";
  return {
    id: "djump",
    scope: "mainline",
    text,
    icon: scheme === "wheel" ? "wheel_up" : "tap_up",
  };
}

/** M3.7 Chunk 68: Star tip (first medal in view; uses 星星币 only when economy is open). TODO(verify) */
export function mainlineStarTip(economyOpen: boolean): TutorialTipSpec {
  return {
    id: "star",
    scope: "mainline",
    text: economyOpen ? "吃星星，攒星星币" : "吃星星，拿高分",
    icon: "star",
  };
}

/** M3.7 Chunk 68: Spring cloud tip (first spring in view). TODO(verify) */
export function mainlineSpringTip(): TutorialTipSpec {
  return {
    id: "spring",
    scope: "mainline",
    text: "踩弹簧云，跳得更高",
    icon: "spring",
  };
}

/** M3.7 Chunk 68: Boost ring tip (first boost ring in view; §5 rising head-through). TODO(verify) */
export function mainlineRingTip(): TutorialTipSpec {
  return {
    id: "ring",
    scope: "mainline",
    text: "往上穿过光环，加速冲",
    icon: "ring",
  };
}

/** M3.7 Chunk 68: Enemy tip (first enemy in view; verified against GAME_RULES §6: rising hits knock away, falling hurts). TODO(verify) */
export function mainlineEnemyTip(): TutorialTipSpec {
  return {
    id: "enemy",
    scope: "mainline",
    text: "上升撞飞敌人，下落别踩到",
    icon: "enemy",
  };
}

/** M3.7 Chunk 68: Checkpoint tip (first checkpoint reached). TODO(verify) */
export function mainlineCheckpointTip(): TutorialTipSpec {
  return {
    id: "checkpoint",
    scope: "mainline",
    text: "掉下去会从这里重来",
    icon: "flag",
  };
}

/**
 * M3.7 Chunk 69: First-entry tips for Side 1–3 and Cloud Song (side4), all <= 16 chars, stored in subpkg_tutorial
 * (never touching sideChapters.ts). Aligned with GAME_RULES §15–18; side2 intentionally avoids repeating the
 * in-level hint sign ("踩上去，世界就倒过来"). TODO(verify)
 */
export function sideEntryTip(mode: TutorialMode): TutorialTipSpec | null {
  switch (mode) {
    case "side1":
      return { id: "side1", scope: "side", text: "雨沉日化风推云，雷击变弹簧", icon: "spark" };
    case "side2":
      return { id: "side2", scope: "side", text: "倒坠撞云底弹跳，过关需翻回", icon: "spark" };
    case "side3":
      return { id: "side3", scope: "side", text: "落上漩涡云，从同色出口弹出", icon: "ring" };
    case "side4":
      return { id: "side4", scope: "side", text: "选颜色弹音，踩发光云收乐句", icon: "spark" };
    default:
      return null;
  }
}
