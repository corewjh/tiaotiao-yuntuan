import { COMBO_LABEL, ORIGINAL_HEIGHT, ORIGINAL_WIDTH, SCATTER, VIEW } from "./constants.ts";
import type { Coin, World } from "./types.ts";

const screenX = (x: number) => Math.floor(x * ORIGINAL_WIDTH / VIEW);
const screenY = (world: World) => Math.floor(world.player.y * ORIGINAL_HEIGHT / VIEW)
  - Math.floor(world.camera * ORIGINAL_HEIGHT / VIEW);

export function setComboLabel(world: World, points: number) {
  const x = screenX(world.player.x);
  const y = screenY(world) - COMBO_LABEL.offset;
  world.combo = { x, y, px: x, py: y, age: 0, vy: COMBO_LABEL.velocity, points };
}

export function scatterMedals(world: World, count: number) {
  const int = (min: number, max: number) => min + Math.floor(world.random() * (max - min + 1));
  const x = screenX(world.player.x);
  const y = screenY(world);
  world.coins = Array.from({ length: count }, (): Coin => {
    // g.java:27–60. Integer parabola through the start, apex and far endpoint.
    const distance = int(SCATTER.min, SCATTER.max);
    const rise = int(SCATTER.min, SCATTER.max);
    const speed = int(SCATTER.slow, SCATTER.fast);
    const middle = x + Math.trunc(distance / 2);
    const end = x + distance;
    const midSquare = x ** 2 - middle ** 2;
    const endSquare = x ** 2 - end ** 2;
    const b = Math.trunc(-rise * endSquare * SCATTER.precision
      / ((x - end) * midSquare - (x - middle) * endSquare));
    const a = Math.trunc((rise * SCATTER.precision - b * (x - middle)) / midSquare);
    const c = y * SCATTER.precision - a * x ** 2 - b * x;
    return { x, y, px: x, py: y, sampleX: x, speed, direction: int(0, 1) ? 1 : -1, a, b, c };
  });
}

export function advanceEffects(world: World) {
  const label = world.combo;
  if (label) {
    // q.java:625–647. Both chains clear when their shared label falls below the screen.
    label.py = label.y;
    label.y += label.vy;
    label.vy += COMBO_LABEL.gravity;
    label.age++;
    if (label.y > ORIGINAL_HEIGHT) {
      world.combo = null;
      world.medalChain = 0;
      world.enemyChain = 0;
    }
  }
  for (const coin of world.coins) {
    coin.px = coin.x;
    coin.py = coin.y;
    coin.y = Math.trunc((coin.a * coin.sampleX ** 2 + coin.b * coin.sampleX + coin.c) / SCATTER.precision);
    coin.sampleX += coin.speed;
    coin.x += coin.direction * coin.speed;
  }
  world.coins = world.coins.filter(coin => coin.y < ORIGINAL_HEIGHT + SCATTER.margin);
}
