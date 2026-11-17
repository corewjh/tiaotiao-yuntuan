import {
  AUTO_RISE_STEP, CHARACTER, COAST_DECAY, COAST_INTERVAL, FALL_CAP, GRAVITY, HURT_RUN, JUMP, ORIGINAL_HEIGHT,
  ORIGINAL_WIDTH, PINK_INVINCIBLE_JUMP, PLAYER_BOX_PIXELS, RUN, TAKEOFF_SPEED_FRAMES, VIEW, WALK,
} from "./constants.ts";
import type { CharacterId, InputSnapshot, Player } from "./types.ts";

export function playerBox(player: Readonly<Player>) {
  const frames = PLAYER_BOX_PIXELS[player.state];
  const [width, height] = frames[player.age % frames.length];
  return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
}

export function canDoubleJump(player: Readonly<Player>): boolean {
  // q.java:329–341 grants a second airborne jump only to character 0 while invincible.
  const limit = player.character === CHARACTER.white && player.invincible > 0 ? 2 : 1;
  return player.state !== "standing" && player.state !== "autoRise" && player.state !== "hurt"
    && player.state !== "dead" && player.vy > JUMP.double
    && player.extraJumps < limit;
}

export function startBounce(player: Player, kind: "rise" | "spring" | "boost") {
  player.state = kind;
  // q.java:158–163 applies the high jump to ordinary takeoffs only.
  player.vy = kind === "rise" && player.character === CHARACTER.pink && player.invincible > 0
    ? PINK_INVINCIBLE_JUMP : JUMP[kind];
  player.age = 0;
  player.extraJumps = 0;
  player.heldGravity = kind === "boost" ? 0 : TAKEOFF_SPEED_FRAMES - 1;
  player.landed = kind !== "boost";
}

export function spawnPlayer(x: number, y: number, character: CharacterId = CHARACTER.white): Player {
  const player: Player = {
    character, x, y, px: x, py: y, vx: 0, vy: 0, coast: 0, state: "rise", age: 0, heldGravity: 0,
    extraJumps: 0, invincible: 0, blink: 0, facing: x > VIEW / 2 ? -1 : 1,
    landed: false, previouslyLanded: false,
  };
  startBounce(player, "rise");
  player.landed = false;
  return player;
}

export function knockFromBoss(player: Player, alwaysLeft: boolean) {
  // q.java:370–395,406–456,662–668. The opposing held key has an eight-tick acceleration delay.
  const direction = alwaysLeft || player.vx > 0 ? -1 : 1;
  player.bossKnock = { E: 8, direction, firstFrame: true };
  player.vx = player.coast = direction * 6;
  player.state = "double";
  player.vy = JUMP.double;
  player.age = player.heldGravity = 0;
}

function moveHorizontally(player: Player, input: Readonly<InputSnapshot>, tick: number,
                          jump: InputSnapshot["pressJump"]) {
  const knock = player.bossKnock;
  if (knock?.firstFrame) {
    knock.firstFrame = false;
    player.vx = 0;
    return;
  }
  let move = jump === "L" ? -WALK : jump === "R" ? WALK
    : input.pressR ? WALK : input.pressL ? -WALK
    : input.heldR ? RUN : input.heldL ? -RUN : player.coast;
  if (knock && Math.sign(move) === -knock.direction) {
    const held = knock.direction === 1 ? input.heldL : input.heldR;
    const fresh = knock.direction === 1 ? input.pressL || jump === "L" : input.pressR || jump === "R";
    if (fresh) player.bossKnock = undefined;
    else if (held && knock.E > 0) {
      knock.E--;
      move = player.coast;
    }
  }
  // TODO(verify): [本作] GAME_RULES §7. Keep press/coast timing; cap only state 11.
  if (player.state === "hurt") move = Math.max(-HURT_RUN, Math.min(HURT_RUN, move));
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
  const jump = !player.bossKnock?.firstFrame && canDoubleJump(player) ? input.pressJump : null;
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
