// M3.4f Chunk 30: Collapsible dev/trial-only debug panel for Level 403 "音乐盒" Demo.
// Lives exclusively in subpkg_side4; hidden & non-interactive whenever showDevTools is false (release build).
// All switch state stays strictly in memory (never written to storage). Layout values: TODO(verify).
import type {
  MusicBoxBgmMode, MusicBoxCloudKind, MusicBoxIvBassMode, MusicBoxOctaveCap, MusicBoxPitchMode,
  MusicBoxRecordedNote, MusicBoxSettings, MusicBoxSnapMode, PlayDropCounts,
} from "../music/index.ts";

export interface PanelRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface MusicBoxPanelStats {
  readonly totalNotes: number;
  readonly onBeatCount: number;
  readonly springCount: number;
  readonly vanishCount: number;
  readonly maxSameCloudStreak: number;
}

export interface MusicBoxPanelHandlers {
  setPitchMode(mode: MusicBoxPitchMode): void;
  setOctaveCap(cap: MusicBoxOctaveCap): void;
  setSnapMode(mode: MusicBoxSnapMode): void;
  setBgmMode(mode: MusicBoxBgmMode): void;
  setDroneEnabled(enabled: boolean): void;
  setEchoEnabled(enabled: boolean): void;
  setIvBassMode(mode: MusicBoxIvBassMode): void;
}

export interface MusicBoxDebugSnapshot {
  readonly visible: boolean;
  readonly expanded: boolean;
  readonly settings: Readonly<MusicBoxSettings>;
  readonly stats: Readonly<MusicBoxPanelStats>;
  readonly liveDrops: Readonly<PlayDropCounts>;
  readonly songDrops: Readonly<PlayDropCounts>;
  readonly customBgmFallbackCount: number;
  readonly recentNotes: readonly MusicBoxRecordedNote[];
}

/** Positioned upper-left below the pause bubble (y=120) to stay clear of pause, HUD, capsule, and thumb play zone. TODO(verify) */
export const DEBUG_PANEL_UI = {
  toggleBtn: { x: 16, y: 120, w: 128, h: 44 } as PanelRect,
  panelBox: { x: 16, y: 120, w: 368, h: 590 } as PanelRect,
  rowStartY: 174,
  rowStepY: 34,
  rowHeight: 27,
  optStartX: 98,
  optAreaW: 274,
  optGap: 5,
  statsY: 424,
  dropsY: 448,
  logHeaderY: 474,
  logStartY: 498,
  logRowH: 22,
} as const;

interface SwitchRowDef {
  readonly label: string;
  readonly options: readonly {
    readonly text: string;
    readonly active: (s: Readonly<MusicBoxSettings>) => boolean;
    readonly apply: (h: MusicBoxPanelHandlers) => void;
  }[];
}

const SWITCH_ROWS: readonly SwitchRowDef[] = [
  {
    label: "音高",
    options: [
      { text: "M Muse", active: s => s.pitchMode === "M", apply: h => h.setPitchMode("M") },
      { text: "A 高度+横", active: s => s.pitchMode === "A", apply: h => h.setPitchMode("A") },
      { text: "B 高度", active: s => s.pitchMode === "B", apply: h => h.setPitchMode("B") },
      { text: "C 颜色", active: s => s.pitchMode === "C", apply: h => h.setPitchMode("C") },
    ],
  },
  {
    label: "吸附",
    options: [
      { text: "关", active: s => s.snapMode === "off", apply: h => h.setSnapMode("off") },
      { text: "32分", active: s => s.snapMode === "32nd", apply: h => h.setSnapMode("32nd") },
      { text: "16分", active: s => s.snapMode === "16th", apply: h => h.setSnapMode("16th") },
    ],
  },
  {
    label: "BGM",
    options: [
      { text: "原样", active: s => s.bgmMode === "original", apply: h => h.setBgmMode("original") },
      { text: "-12dB", active: s => s.bgmMode === "-12db", apply: h => h.setBgmMode("-12db") },
      { text: "静音", active: s => s.bgmMode === "mute", apply: h => h.setBgmMode("mute") },
    ],
  },
  {
    label: "垫底",
    options: [
      { text: "关", active: s => !s.droneEnabled, apply: h => h.setDroneEnabled(false) },
      { text: "开 C3", active: s => s.droneEnabled, apply: h => h.setDroneEnabled(true) },
    ],
  },
  {
    label: "余音",
    options: [
      { text: "关", active: s => !s.echoEnabled, apply: h => h.setEchoEnabled(false) },
      { text: "开 Delay", active: s => s.echoEnabled, apply: h => h.setEchoEnabled(true) },
    ],
  },
  {
    label: "八度顶",
    options: [
      { text: "A6(6组)", active: s => s.octaveCap === "A6", apply: h => h.setOctaveCap("A6") },
      { text: "C6封顶", active: s => s.octaveCap === "C6", apply: h => h.setOctaveCap("C6") },
    ],
  },
  {
    label: "IV低音",
    options: [
      { text: "F(原案)", active: s => s.ivBassMode === "F", apply: h => h.setIvBassMode("F") },
      { text: "改弹A", active: s => s.ivBassMode === "A", apply: h => h.setIvBassMode("A") },
    ],
  },
];

function inside(x: number, y: number, r: PanelRect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function debugSwitchOptionRect(rowIndex: number, optionIndex: number): PanelRect {
  const row = SWITCH_ROWS[rowIndex];
  const count = row.options.length;
  const { rowStartY, rowStepY, rowHeight, optStartX, optAreaW, optGap } = DEBUG_PANEL_UI;
  const w = (optAreaW - optGap * (count - 1)) / count;
  return {
    x: optStartX + optionIndex * (w + optGap),
    y: rowStartY + rowIndex * rowStepY,
    w,
    h: rowHeight,
  };
}

function cloudKindLabel(kind: MusicBoxCloudKind): string {
  return kind === "vanish" ? "消失" : kind === "spring" ? "弹簧" : "普通";
}

function fillRoundedRect(ctx: CanvasRenderingContext2D, r: PanelRect, radius: number) {
  const rad = Math.min(radius, r.w / 2, r.h / 2);
  ctx.beginPath();
  ctx.moveTo(r.x + rad, r.y);
  ctx.lineTo(r.x + r.w - rad, r.y);
  ctx.quadraticCurveTo(r.x + r.w, r.y, r.x + r.w, r.y + rad);
  ctx.lineTo(r.x + r.w, r.y + r.h - rad);
  ctx.quadraticCurveTo(r.x + r.w, r.y + r.h, r.x + r.w - rad, r.y + r.h);
  ctx.lineTo(r.x + rad, r.y + r.h);
  ctx.quadraticCurveTo(r.x, r.y + r.h, r.x, r.y + r.h - rad);
  ctx.lineTo(r.x, r.y + rad);
  ctx.quadraticCurveTo(r.x, r.y, r.x + rad, r.y);
  ctx.closePath();
}

export class MusicBoxDebugPanel {
  readonly visible: boolean;
  expanded = false;

  constructor(showDevTools: boolean) {
    this.visible = showDevTools;
  }

  snapshot(
    settings: Readonly<MusicBoxSettings>,
    stats: Readonly<MusicBoxPanelStats>,
    recentNotes: readonly MusicBoxRecordedNote[],
    liveDrops: Readonly<PlayDropCounts>,
    songDrops: Readonly<PlayDropCounts>,
    customBgmFallbackCount = 0,
  ): MusicBoxDebugSnapshot {
    return {
      visible: this.visible,
      expanded: this.visible && this.expanded,
      settings: { ...settings },
      stats: { ...stats },
      liveDrops: { ...liveDrops },
      songDrops: { ...songDrops },
      customBgmFallbackCount,
      recentNotes: recentNotes.slice(-8),
    };
  }

  touch(x: number, y: number, handlers: MusicBoxPanelHandlers, hasFChord = true): boolean {
    if (!this.visible) return false;
    if (inside(x, y, DEBUG_PANEL_UI.toggleBtn)) {
      this.expanded = !this.expanded;
      return true;
    }
    if (!this.expanded) return false;
    if (!inside(x, y, DEBUG_PANEL_UI.panelBox)) return false;

    for (let r = 0; r < SWITCH_ROWS.length; r++) {
      // M3.5d Chunk 52 #5: IV低音 F/A toggle only applies to stages with F chord (401, 403); disabled on 402.
      if (r === 6 && !hasFChord) continue;
      const row = SWITCH_ROWS[r];
      for (let o = 0; o < row.options.length; o++) {
        if (inside(x, y, debugSwitchOptionRect(r, o))) {
          row.options[o].apply(handlers);
          return true;
        }
      }
    }
    // Consume taps inside the expanded panel body so they never leak into drag controls.
    return true;
  }

  draw(
    ctx: CanvasRenderingContext2D,
    settings: Readonly<MusicBoxSettings>,
    stats: Readonly<MusicBoxPanelStats>,
    recentNotes: readonly MusicBoxRecordedNote[],
    liveDrops: Readonly<PlayDropCounts>,
    songDrops: Readonly<PlayDropCounts>,
    customBgmFallbackCount = 0,
    hasFChord = true,
  ) {
    if (!this.visible) return;
    ctx.save();

    if (!this.expanded) {
      const btn = DEBUG_PANEL_UI.toggleBtn;
      fillRoundedRect(ctx, btn, 12);
      ctx.fillStyle = "rgba(23, 28, 68, 0.82)";
      ctx.fill();
      ctx.strokeStyle = "rgba(186, 224, 255, 0.85)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("调试 ▼", btn.x + btn.w / 2, btn.y + btn.h / 2);
      ctx.restore();
      return;
    }

    const box = DEBUG_PANEL_UI.panelBox;
    fillRoundedRect(ctx, box, 14);
    ctx.fillStyle = "rgba(20, 25, 58, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(176, 212, 255, 0.8)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header + collapse button
    const btn = DEBUG_PANEL_UI.toggleBtn;
    fillRoundedRect(ctx, { x: btn.x + 8, y: btn.y + 8, w: 104, h: 32 }, 8);
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("收起 ▲", btn.x + 60, btn.y + 24);

    ctx.textAlign = "right";
    ctx.fillStyle = "#bcd8ff";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("403 音乐盒 Demo", box.x + box.w - 14, btn.y + 24);

    // Switch rows
    for (let r = 0; r < SWITCH_ROWS.length; r++) {
      const row = SWITCH_ROWS[r];
      const ry = DEBUG_PANEL_UI.rowStartY + r * DEBUG_PANEL_UI.rowStepY;
      const disabled = r === 6 && !hasFChord;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = disabled ? "#7c8bb0" : "#dce8ff";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText(row.label, box.x + 14, ry + DEBUG_PANEL_UI.rowHeight / 2);

      if (disabled) {
        ctx.fillStyle = "#8a99bd";
        ctx.font = "15px sans-serif";
        ctx.fillText("本关无 F 和弦（不适用）", DEBUG_PANEL_UI.optStartX + 6, ry + DEBUG_PANEL_UI.rowHeight / 2);
        continue;
      }

      for (let o = 0; o < row.options.length; o++) {
        const opt = row.options[o];
        const rect = debugSwitchOptionRect(r, o);
        const active = opt.active(settings);
        fillRoundedRect(ctx, rect, 7);
        ctx.fillStyle = active ? "#ffe082" : "rgba(255, 255, 255, 0.12)";
        ctx.fill();
        ctx.fillStyle = active ? "#171c44" : "#e8f0ff";
        ctx.font = "bold 15px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(opt.text, rect.x + rect.w / 2, rect.y + rect.h / 2);
      }
    }

    // Stats strip
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.x + 12, DEBUG_PANEL_UI.statsY - 14);
    ctx.lineTo(box.x + box.w - 12, DEBUG_PANEL_UI.statsY - 14);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#9be3ff";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(
      `音:${stats.totalNotes}  簧:${stats.springCount}  消:${stats.vanishCount}  连踩:${stats.maxSameCloudStreak}`,
      box.x + 14,
      DEBUG_PANEL_UI.statsY + 4,
    );

    // M3.4g Chunk 32 + M3.5 Chunk 44: playNote drops and custom BGM fallback count
    ctx.fillStyle = (liveDrops.total + songDrops.total + customBgmFallbackCount) > 0 ? "#ff9e9e" : "#98e6b8";
    ctx.font = "bold 14px sans-serif";
    const bgmFbText = customBgmFallbackCount > 0 ? ` BGM退:${customBgmFallbackCount}` : "";
    ctx.fillText(
      `丢音 实:${liveDrops.total}(样${liveDrops.noSample}/关${liveDrops.musicOff}/退${liveDrops.fallback}/他${liveDrops.other}) 曲:${songDrops.total}${bgmFbText}`,
      box.x + 14,
      DEBUG_PANEL_UI.dropsY + 4,
    );

    // Recent 8 notes table
    ctx.fillStyle = "#b8c8e8";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("最近8音 (音名 / 高度 / 云 / 延迟ms)", box.x + 14, DEBUG_PANEL_UI.logHeaderY);

    const latest = recentNotes.slice(-8).reverse();
    ctx.font = "15px monospace";
    for (let i = 0; i < latest.length; i++) {
      const n = latest[i];
      const y = DEBUG_PANEL_UI.logStartY + i * DEBUG_PANEL_UI.logRowH;
      const delayStr = `${n.delayMs.toFixed(1)}ms`;
      ctx.fillStyle = i === 0 ? "#ffe082" : "#eef4ff";
      ctx.fillText(
        `${n.noteName.padEnd(3, " ")} H${String(n.heightUnits).padStart(4, " ")} ${cloudKindLabel(n.cloudKind)} +${delayStr}`,
        box.x + 14,
        y,
      );
    }

    ctx.restore();
  }
}
