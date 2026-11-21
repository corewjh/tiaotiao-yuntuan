import { LEVELS } from "./levels.ts";
import { FINAL_LEVEL_ID } from "./progress.ts";

export const WORLD_STORIES = ["w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8"] as const;
export const STORY_IDS = ["intro", ...WORLD_STORIES, "end"] as const;
export type StoryId = typeof STORY_IDS[number];

interface Story {
  image: string;
  type: "comic" | "banner";
  lines: readonly string[];
}

export const STORIES: Readonly<Record<StoryId, Story>> = {
  intro: {
    image: "story_intro.jpg", type: "comic", lines: [
      "天空岛上，住着四个云团子。",
      "有一天，风暴大王轰隆来了。",
      "呼——大家被吹散，掉到了云底。",
      "小白团：我要跳回去，把大家找回来！",
    ],
  },
  w1: { image: "story_w1.jpg", type: "banner", lines: ["花海被一层闷气罩住了。", "那个蝴蝶结……是粉粉团！"] },
  w2: { image: "story_w2.jpg", type: "banner", lines: ["夜林里，咕噜的灯笼变暗了。", "它好像在生谁的气。"] },
  w3: { image: "story_w3.jpg", type: "banner", lines: ["莲蓬钟一直在摇铃，停不下来。", "闷气越来越浓了。"] },
  w4: { image: "story_w4.jpg", type: "banner", lines: ["海螺不倒翁晃个不停。", "里面……有人在打呼噜？"] },
  w5: { image: "story_w5.jpg", type: "banner", lines: ["原来闷气是从这里来的。", "那是……一个灰色的云团子？"] },
  w6: { image: "story_w6.jpg", type: "banner", lines: ["阿闷说出了真相：", "是轰隆逼它散播闷气的。"] },
  w7: { image: "story_w7.jpg", type: "banner", lines: ["轰隆连骆驼也控制了。", "沙漏里那个蛋壳……是蛋蛋团！"] },
  w8: { image: "story_w8.jpg", type: "banner", lines: ["轰隆吸走了阿闷的力量。", "最后一战，大家一起跳上去！"] },
  end: {
    image: "story_end.jpg", type: "comic", lines: [
      "轰隆被打败，变回了一阵小风。",
      "阿闷：对不起……我只是不想一个人。",
      "小白团：那你就留下来吧！",
      "天空岛放晴了。",
    ],
  },
};

export const FRIEND_LINES: Readonly<Partial<Record<number, string>>> = {
  3: "粉粉团：谢谢你！我也要一起找大家！",
  12: "懒懒团：哈欠……我睡醒了，一起走吧。",
  21: "蛋蛋团：嘿嘿，终于出来了！",
};

export function restoreStorySeen(saved?: unknown): Set<StoryId> {
  if (!Array.isArray(saved) || !saved.every((id): id is StoryId => STORY_IDS.some(valid => valid === id))) {
    return new Set();
  }
  return new Set(saved);
}

export function storiesBeforeLevel(levelId: number, seen: ReadonlySet<StoryId>): StoryId[] {
  const level = LEVELS.find(entry => entry.id === levelId);
  if (level?.stage !== 1) return [];
  const banner = WORLD_STORIES[level.world - 1];
  const stories: StoryId[] = level.world === 1 ? ["intro", banner] : [banner];
  return stories.filter(id => !seen.has(id));
}

export function storyAfterClear(levelId: number, seen: ReadonlySet<StoryId>): StoryId | undefined {
  if (levelId === FINAL_LEVEL_ID && !seen.has("end")) return "end";
}

const START_LOCK_TICKS = 12;
const PANEL_LOCK_TICKS = 6;
const CAPTION_FADE_TICKS = 8;

export interface StoryPlayback {
  id: StoryId | null;
  line?: string;
  panel: number;
  ticks: number;
  panelStartedAt: number;
  startedAt: number;
}

export function beginStory(id: StoryId | null, startedAt = 0, line?: string): StoryPlayback {
  return { id, panel: 0, ticks: 0, panelStartedAt: 0, startedAt, ...(line && { line }) };
}

export function advanceStory(story: StoryPlayback, skip: boolean, pressedAt = story.startedAt): "ignored" | "advanced" | "finished" {
  if (pressedAt < story.startedAt) return "ignored";
  if (skip) return "finished";
  if (story.ticks < START_LOCK_TICKS || story.ticks - story.panelStartedAt < PANEL_LOCK_TICKS) return "ignored";
  if (story.id === null || STORIES[story.id].type === "banner" || story.panel === STORIES[story.id].lines.length - 1) {
    return "finished";
  }
  story.panel++;
  story.panelStartedAt = story.ticks;
  return "advanced";
}

export function captionOpacity(story: Readonly<StoryPlayback>) {
  return Math.min(1, (story.ticks - story.panelStartedAt) / CAPTION_FADE_TICKS);
}
