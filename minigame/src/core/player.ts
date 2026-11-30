import {
  AUTO_RISE_STEP, CHARACTER, COAST_DECAY, COAST_INTERVAL, DOUBLE_JUMP_BUFFER_TICKS, FALL_CAP, GRAVITY, HURT_RUN, JUMP, ORIGINAL_HEIGHT,
  ORIGINAL_WIDTH, PINK_INVINCIBLE_JUMP, PLAYER_BOX_PIXELS, PLAYER_DAMAGE_SCALE, RUN, SKIN_SKILLS, TAKEOFF_SPEED_FRAMES, VIEW, WALK,
} from "./constants.ts";
import type { CharacterId, InputSnapshot, Player } from "./types.ts";
import { DEFAULT_RUN_MODIFIERS } from "./runModifiers.ts";
import type { RunModifiers } from "./runModifiers.ts";

export function playerBox(player: Readonly<Player>) {
  const frames = PLAYER_BOX_PIXELS[player.state];
  const [width, height] = frames[player.age % frames.length];
  return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
}

export function playerDamageBox(player: Readonly<Player>, pixels = false) {
  const frames = PLAYER_BOX_PIXELS[player.state];
  const [w, h] = frames[player.age % frames.length];
  const { width, height } = pixels ? { width: w, height: h } : playerBox(player);
  return { width: width * PLAYER_DAMAGE_SCALE, height: height * PLAYER_DAMAGE_SCALE,
    insetX: width * (1 - PLAYER_DAMAGE_SCALE) / 2, removedTop: height * (1 - PLAYER_DAMAGE_SCALE) };
}

function canUseInvincibleJump(player: Readonly<Player>) {
  // q.java:329–341 grants a second airborne jump only to character 0 while invincible.
  return player.extraJumps === 1 && player.character === CHARACTER.white && player.invincible > 0 && player.skin !== "palette-white";
}

export function canDoubleJump(player: Readonly<Player>, modifiers = DEFAULT_RUN_MODIFIERS): boolean {
  return player.state !== "standing" && player.state !== "autoRise" && player.state !== "hurt"
    && player.state !== "dead" && player.vy * (player.flip?.direction ?? 1) > JUMP.double
    && (player.extraJumps === 0 || canUseInvincibleJump(player) || modifiers.airJumpCharges > 0);
}

export function startBounce(player: Player, kind: "rise" | "spring" | "boost", modifiers = DEFAULT_RUN_MODIFIERS) {
  player.state = kind;
  // q.java:158–163 applies the high jump to ordinary takeoffs only.
  const speed = kind === "rise" && player.character === CHARACTER.pink && player.invincible > 0
    ? (player.skin === "palette-pink" ? SKIN_SKILLS.shockwaveRiseSpeed : PINK_INVINCIBLE_JUMP)
    : kind === "spring" ? modifiers.springSpeed : JUMP[kind];
  player.vy = speed * (player.flip?.direction ?? 1);
  player.age = 0;
  player.extraJumps = 0;
  player.jumpBuffer = null;
  player.heldGravity = kind === "boost" ? 0 : TAKEOFF_SPEED_FRAMES - 1;
  player.landed = kind !== "boost";
}

export function spawnPlayer(x: number, y: number, character: CharacterId = CHARACTER.white): Player {
  const player: Player = {
    character, x, y, px: x, py: y, vx: 0, vy: 0, coast: 0, state: "rise", age: 0, heldGravity: 0,
    extraJumps: 0, jumpBuffer: null, invincible: 0, blink: 0, facing: x > VIEW / 2 ? -1 : 1,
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
  player.jumpBuffer = null;
  player.vy = JUMP.double * (player.flip?.direction ?? 1);
  player.age = player.heldGravity = 0;
}

function moveHorizontally(player: Player, input: Readonly<InputSnapshot>, tick: number,
                          jump: InputSnapshot["pressJump"], scale: number) {
  const knock = player.bossKnock;
  if (knock?.firstFrame) {
    knock.firstFrame = false;
    player.vx = 0;
    return;
  }
  const walk = WALK * scale;
  const run = RUN * scale;
  let move = jump === "L" ? -walk : jump === "R" ? walk
    : input.pressR ? walk : input.pressL ? -walk
    : input.heldR ? run : input.heldL ? -run : player.coast;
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
  if (player.state === "hurt") move = Math.max(-HURT_RUN * scale, Math.min(HURT_RUN * scale, move));
  if (move !== 0) player.facing = move < 0 ? -1 : 1;
  const x = player.x + move;
  player.x = Math.max(0, Math.min(VIEW, x));
  player.vx = x <= 0 || x >= VIEW ? 0 : move;
  const decay = tick % COAST_INTERVAL === 0 ? COAST_DECAY * scale : 0;
  player.coast = Math.sign(player.vx) * Math.max(0, Math.abs(player.vx) - decay);
}

export function stepPlayer(player: Player, input: Readonly<InputSnapshot>, tick: number, modifiers = DEFAULT_RUN_MODIFIERS): boolean {
  player.px = player.x;
  player.py = player.y;
  player.previouslyLanded = player.landed;
  player.landed = false;
  player.age++;
  // q.java:118–121,397–404: standing only resets key counters (f), never moves (g).
  const blocked = player.state === "standing" || player.state === "hurt"
    || player.state === "dead" || player.state === "autoRise";
  if (blocked) player.jumpBuffer = null;
  if (player.state === "standing") return false;
  // The death hop still exits at the physical bottom so a lost life can rebuild the level.
  const gravityDirection = player.state === "dead" ? 1 : player.flip?.direction ?? 1;
  const gravity = GRAVITY * (player.state === "dead" ? 1 : player.flip?.gravityScale ?? 1);
  const cap = player.skin === "palette-white" && player.invincible > 0 && player.state !== "dead"
    ? FALL_CAP * SKIN_SKILLS.glideFallScale : FALL_CAP;
  const fallSpeed = Math.min(cap, player.vy * gravityDirection + gravity) * gravityDirection;
  const fresh = input.pressJump !== null;
  const requested = fresh ? input.pressJump : player.jumpBuffer?.direction ?? null;
  // A queued press may use a window opened by this tick's gravity. Replace the vertical
  // update with the usual -5 trigger step, preserving the ordinary jump trajectory.
  const opensThisTick = !fresh && player.jumpBuffer !== null && player.heldGravity === 0
    && canDoubleJump({ ...player, vy: fallSpeed }, modifiers);
  const jump = !blocked && !player.bossKnock?.firstFrame && (canDoubleJump(player, modifiers) || opensThisTick)
    ? requested : null;
  if (jump !== null) player.jumpBuffer = null;
  else if (!blocked && fresh) player.jumpBuffer = { direction: input.pressJump!, ticks: DOUBLE_JUMP_BUFFER_TICKS };
  else if (player.jumpBuffer && --player.jumpBuffer.ticks === 0) player.jumpBuffer = null;
  if (player.state !== "dead") moveHorizontally(player, input, tick, jump, modifiers.movementScale);
  if (player.state === "autoRise") {
    player.y += AUTO_RISE_STEP;
    return false;
  }
  if (jump !== null) {
    const invincibleJump = canUseInvincibleJump(player);
    player.y += JUMP.double * gravityDirection;
    player.vy = (invincibleJump ? JUMP.triple : JUMP.double) * gravityDirection;
    if (player.extraJumps === 0 || invincibleJump) player.extraJumps++;
    else modifiers.consumeAirJump();
    player.heldGravity = 0;
    player.state = "double";
    player.age = 0;
    return true;
  }

  if (player.state === "hurt" || player.state === "dead") {
    player.vy = fallSpeed;
    player.y += player.vy;
  } else {
    if (player.vy * gravityDirection >= 0 && player.state !== "fall") {
      player.state = "fall";
      player.age = 0;
    } else if (player.flip && player.state === "fall" && player.vy * gravityDirection < 0) {
      player.state = "rise";
      player.age = 0;
    }
    player.y += player.vy;
    if (player.heldGravity > 0) player.heldGravity--;
    else player.vy = fallSpeed;
  }
  return false;
}
