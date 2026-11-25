// M3.4f Chunk 27: Level 403 "音乐盒" feasibility demo controller (neutral cloud coloring;
// realtime pentatonic engine, end-of-run composition, and debug panel added in Chunks 28-30).
import { OBJECT } from "../core/constants.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import { NEUTRAL_CLOUD_COLOR } from "../music/index.ts";
import type { CloudMusicPlayer } from "../music/index.ts";

export interface MusicBoxLevelMeta {
  readonly mode?: "musicbox";
  readonly startY?: number;
  readonly goalY?: number;
  readonly mainPathRows?: readonly number[];
  readonly sections?: {
    readonly widePlatformRows?: readonly number[];
    readonly vanishChainRows?: readonly number[];
    readonly springChainRows?: readonly number[];
  };
}

interface ArtworkSpriteLike {
  sprite(
    ctx: CanvasRenderingContext2D,
    key: string,
    x: number,
    y: number,
    width?: number,
    height?: number,
    effect?: boolean | "gray" | "wet" | readonly [number, number, number],
  ): void;
}

export interface MusicBoxPlayController extends WorldMod {
  readonly levelId: number;
  readonly showDevTools: boolean;
}

export function createMusicBoxPlayMod(
  _world: World,
  level: SideLevel,
  player: CloudMusicPlayer,
  _isMusicEnabled: () => boolean,
  showDevTools = false,
): MusicBoxPlayController {
  player.setRecorder(null);

  return {
    levelId: level.id,
    showDevTools,

    drawCloud(ctx: CanvasRenderingContext2D, art: unknown, obj: StageObject, x: number, y: number): boolean {
      if (obj.type !== OBJECT.platform) return false;
      const spriteArt = art as ArtworkSpriteLike;
      // Neutral cloud coloring by default, not bound to pitch (DEV_SPEC M3.4f Chunk 27 #3).
      spriteArt.sprite(ctx, "plat_normal", x, y, undefined, undefined, NEUTRAL_CLOUD_COLOR.rgb);
      return true;
    },

    onReset() {
      player.stopAll();
    },

    onAudioStop() {
      player.stopAll();
    },

    onAudioResume() {
      player.resumeContext();
    },
  };
}
