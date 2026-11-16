import {
  AUTO_RISE_STEP, COAST_DECAY, COAST_INTERVAL, FALL_CAP, GRAVITY, JUMP, ORIGINAL_HEIGHT,
  ORIGINAL_WIDTH, PLAYER_BOX_PIXELS, RUN, TAKEOFF_SPEED_FRAMES, VIEW, WALK,
} from "./constants.ts";
import type { InputSnapshot, Player } from "./types.ts";

export function playerBox(player: Readonly<Player>) {
  const frames = PLAYER_BOX_PIXELS[player.state];
  const [width, height] = frames[player.age % frames.length];
  return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
}

export function canDoubleJump(player: Readonly<Player>): boolean {
  return player.state !== "standing" && player.state !== "autoRise" && player.state !== "hurt"
    && player.state !== "dead" && player.vy > JUMP.double
    && player.extraJumps < (player.invincible > 0 ? 2 : 1);
}

export function startBounce(player: Player, kind: "rise" | "spring" | "boost") {
  player.state = kind;
  player.vy = JUMP[kind];
  player.age = 0;
  player.extraJumps = 0;
  player.heldGravity = kind === "boost" ? 0 : TAKEOFF_SPEED_FRAMES - 1;
  player.landed = kind !== "boost";
}

export function spawnPlayer(x: number, y: number): Player {
  const player: Player = {
    x, y, px: x, py: y, vx: 0, vy: 0, coast: 0, state: "rise", age: 0, heldGravity: 0,
    extraJumps: 0, invincible: 0, blink: 0, facing: x > VIEW / 2 ? -1 : 1,
    landed: false, previouslyLanded: false,
  };
  startBounce(player, "rise");
  player.landed = false;
  return player;
}

function moveHorizontally(player: Player, input: Readonly<InputSnapshot>, tick: number,
                          jump: InputSnapshot["pressJump"]) {
  const move = jump === "L" ? -WALK : jump === "R" ? WALK
    : input.pressR ? WALK : input.pressL ? -WALK
    : input.heldR ? RUN : input.heldL ? -RUN : player.coast;
  if (move !== 0) player.facing = move < 0 ? -1 : 1;
  const x = player.x + move;
  player.x = Math.max(0, Math.min(VIEW, x));
  player.vx = x <= 0 || x >= VIEW ? 0 : move;
  const decay = tick % COAST_INTERVAL === 0 ? COAST_DECAY : 0;
  player.coast = Math.sign(player.vx) * Math.max(0, Math.abs(player.vx) - decay);
}

export function stepPlayer(player: Player, input: Readonly<InputSnapshot>, tick: number): boolean {
  player.px = player.x;
  player.py = player.y;
  player.previouslyLanded = player.landed;
  player.landed = false;
  player.age++;
  // q.java:118–121,397–404: standing only resets key counters (f), never moves (g).
  if (player.state === "standing") return false;
  const jump = canDoubleJump(player) ? input.pressJump : null;
  if (player.state !== "dead") moveHorizontally(player, input, tick, jump);
  if (player.state === "autoRise") {
    player.y += AUTO_RISE_STEP;
    return false;
  }
  if (jump !== null) {
    player.y += JUMP.double;
    player.vy = player.extraJumps > 0 ? JUMP.triple : JUMP.double;
    player.extraJumps++;
    player.heldGravity = 0;
    player.state = "double";
    player.age = 0;
    return true;
  }

  if (player.state === "hurt" || player.state === "dead") {
    player.vy = Math.min(FALL_CAP, player.vy + GRAVITY);
    player.y += player.vy;
  } else {
    if (player.vy >= 0 && player.state !== "fall") {
      player.state = "fall";
      player.age = 0;
    }
    player.y += player.vy;
    if (player.heldGravity > 0) player.heldGravity--;
    else player.vy = Math.min(FALL_CAP, player.vy + GRAVITY);
  }
  return false;
}
