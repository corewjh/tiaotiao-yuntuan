import type { Side2Fx } from "./types.ts";

export function create(images: readonly HTMLImageElement[]): Side2Fx {
  return { textures: images.length };
}
