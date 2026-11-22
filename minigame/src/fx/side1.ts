import type { Side1Fx } from "./types.ts";

export function create(images: readonly HTMLImageElement[]): Side1Fx {
  return { textures: images.length };
}
