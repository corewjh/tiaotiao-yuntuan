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

function canUseInvincibleJump(p: Readonly<Player>) {
  // q.java:329–341 grants a second airborne jump only to character 0 while invincible.
  if (p.character !== CHARACTER.white || p.invincible <= 0) return false;
  return p.skin === "skin-white-mage" ? p.extraJumps >= 1 && p.extraJumps < SKIN_SKILLS.mageMaxExtraJumps
    : p.extraJumps === 1 && p.skin !== "palette-white";
}

export function canDoubleJump(p: Readonly<Player>, m = DEFAULT_RUN_MODIFIERS): boolean {
  return p.state !== "standing" && p.state !== "autoRise" && p.state !== "hurt"
    && p.state !== "dead" && p.vy * (p.flip ? p.flip.direction : 1) > JUMP.double
    && (p.extraJumps === 0 || canUseInvincibleJump(p) || m.airJumpCharges > 0);
}

export function startBounce(player: Player, kind: "rise" | "spring" | "boost", modifiers = DEFAULT_RUN_MODIFIERS, moving = false) {
  player.state = kind;
  const S = SKIN_SKILLS, s = player.skin;
  // q.java:158–163 applies the high jump to ordinary takeoffs only.
  const speed = kind === "rise" && player.character === CHARACTER.pink
    ? (player.invincible > 0 ? (s === "palette-pink" ? S.shockwaveRiseSpeed : s === "skin-pink-ninja" ? JUMP.rise : PINK_INVINCIBLE_JUMP)
      : s === "palette-pink" && moving ? S.grapeMoveRiseSpeed : JUMP.rise)
    : kind === "spring" ? modifiers.springSpeed : JUMP[kind];
  player.vy = speed * (player.flip ? player.flip.direction : 1);
  player.age = player.extraJumps = player.ninjaTurn = 0;
  player.jumpBuffer = null;
  player.heldGravity = kind === "boost" ? 0 : TAKEOFF_SPEED_FRAMES - 1;
  player.landed = kind !== "boost";
  player.skinDash = undefined;
  player.portalRefreshUsed = false;
  player.springHang = kind === "spring" && s === "skin-lazy-milk" ? S.milkSpringHangTicks : 0;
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

export function knockFromBoss(p: Player, alwaysLeft: boolean) {
  // q.java:370–395,406–456,662–668. The opposing held key has an eight-tick acceleration delay.
  const direction = alwaysLeft || p.vx > 0 ? -1 : 1;
  p.bossKnock = { E: 8, direction, firstFrame: true };
  p.vx = p.coast = direction * 6;
  p.state = "double";
  p.jumpBuffer = null;
  p.vy = JUMP.double * (p.flip ? p.flip.direction : 1);
  p.age = p.heldGravity = 0;
}

function moveHorizontally(p: Player, input: Readonly<InputSnapshot>, tick: number,
                          jump: InputSnapshot["pressJump"], scale: number) {
  const knock = p.bossKnock;
  if (knock && knock.firstFrame) {
    knock.firstFrame = false;
    p.vx = 0;
    return;
  }
  const agile = p.skin === "skin-pink-ninja" && (p.ninjaTurn || 0) > 0;
  const sc = agile ? scale * SKIN_SKILLS.ninjaMoveScale : scale;
  const walk = WALK * sc, run = RUN * sc;
  let move = jump === "L" ? -walk : jump === "R" ? walk
    : input.pressR ? walk : input.pressL ? -walk
    : input.heldR ? run : input.heldL ? -run : p.coast;
  if (agile && move && Math.sign(move) === -Math.sign(p.coast)) p.coast = 0;
  if (knock && Math.sign(move) === -knock.direction) {
    const held = knock.direction === 1 ? input.heldL : input.heldR;
    const fresh = knock.direction === 1 ? input.pressL || jump === "L" : input.pressR || jump === "R";
    if (fresh) p.bossKnock = undefined;
    else if (held && knock.E > 0) { knock.E--; move = p.coast; }
  }
  if (p.state === "hurt") move = Math.max(-HURT_RUN * scale, Math.min(HURT_RUN * scale, move));
  if (move !== 0) p.facing = move < 0 ? -1 : 1;
  const x = p.x + move;
  if (p.skin === "skin-white-mage" && !p.portalCooldown && !knock && p.state !== "hurt" && (x < 0 || x > VIEW)) {
    const toRight = x < 0;
    p.x = toRight ? Math.max(VIEW - 12, VIEW + x) : Math.min(12, x - VIEW);
    p.px = p.x;
    p.vx = move;
    p.portalCooldown = SKIN_SKILLS.magePortalCooldown;
    if (!p.portalRefreshUsed) {
      p.portalRefreshUsed = true;
      if (p.extraJumps > 0) p.extraJumps--;
    }
    const dir = p.flip ? p.flip.direction : 1;
    const py = p.y - 16 * dir;
    const fx = p.skinFx || (p.skinFx = []);
    fx.push({ kind: "mage_portal", x: toRight ? 2 : VIEW - 2, y: py, age: 0, tx: toRight ? -1 : 1 });
    fx.push({ kind: "mage_portal", x: toRight ? VIEW - 2 : 2, y: py, age: 0, tx: toRight ? 1 : -1 });
    while (fx.length > 12) fx.shift();
  } else {
    p.x = Math.max(0, Math.min(VIEW, x));
    p.vx = x <= 0 || x >= VIEW ? 0 : move;
  }
  const decay = tick % COAST_INTERVAL === 0 ? COAST_DECAY * sc : 0;
  p.coast = Math.sign(p.vx) * Math.max(0, Math.abs(p.vx) - decay);
}

export function stepPlayer(player: Player, input: Readonly<InputSnapshot>, tick: number, modifiers = DEFAULT_RUN_MODIFIERS): boolean {
  const S = SKIN_SKILLS;
  player.px = player.x;
  player.py = player.y;
  player.previouslyLanded = player.landed;
  player.landed = false;
  player.age++;
  // q.java:118–121,397–404: standing only resets key counters (f), never moves (g).
  const blocked = player.state === "standing" || player.state === "hurt"
    || player.state === "dead" || player.state === "autoRise";
  if (blocked) {
    player.jumpBuffer = null;
    player.skinDash = undefined;
    player.springHang = player.ninjaTurn = 0;
  }
  if (player.state === "standing") return false;
  // The death hop still exits at the physical bottom so a lost life can rebuild the level.
  const gravityDirection = player.state === "dead" ? 1 : player.flip ? player.flip.direction : 1;
  const gravity = GRAVITY * (player.state === "dead" ? 1 : player.flip ? player.flip.gravityScale : 1);
  const cap = player.skin === "palette-white" && player.state !== "dead"
    ? FALL_CAP * (player.invincible > 0 ? S.glideFallScale : S.pilotPassiveFallScale) : FALL_CAP;
  const fallSpeed = Math.min(cap, player.vy * gravityDirection + gravity) * gravityDirection;
  const fresh = input.pressJump !== null;
  const requested = fresh ? input.pressJump : player.jumpBuffer ? player.jumpBuffer.direction : null;
  const opensThisTick = !fresh && player.jumpBuffer !== null && player.heldGravity === 0
    && canDoubleJump({ ...player, vy: fallSpeed }, modifiers);
  const jump = !blocked && !(player.bossKnock && player.bossKnock.firstFrame) && (canDoubleJump(player, modifiers) || opensThisTick)
    ? requested : null;
  if (jump !== null) player.jumpBuffer = null;
  else if (!blocked && fresh) player.jumpBuffer = { direction: input.pressJump!, ticks: DOUBLE_JUMP_BUFFER_TICKS };
  else if (player.jumpBuffer && --player.jumpBuffer.ticks === 0) player.jumpBuffer = null;
  if (jump !== null && player.skin === "skin-pink-ninja") player.ninjaTurn = S.ninjaTurnTicks;
  if (player.portalCooldown) player.portalCooldown--;
  const dash = !blocked ? player.skinDash : undefined;
  if (dash && jump === null) {
    const nx = player.x + dash.vx;
    player.x = Math.max(0, Math.min(VIEW, nx));
    player.vx = player.coast = nx <= 0 || nx >= VIEW ? 0 : dash.vx;
    player.facing = dash.vx < 0 ? -1 : 1;
    player.y += (player.vy = dash.vy);
    if (--dash.ticks <= 0) player.skinDash = undefined;
    if (player.ninjaTurn) player.ninjaTurn--;
    return false;
  }
  if (player.state !== "dead") moveHorizontally(player, input, tick, jump, modifiers.movementScale);
  if (player.ninjaTurn) player.ninjaTurn--;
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
    player.heldGravity = player.springHang = player.age = 0;
    player.state = "double";
    if (player.invincible > 0 && (player.skin === "palette-white" || player.skin === "skin-pink-ninja")) {
      const dir = jump === "L" ? -1 : jump === "R" ? 1 : input.heldL ? -1 : input.heldR ? 1 : player.facing;
      const n = player.skin === "skin-pink-ninja";
      player.skinDash = {
        kind: n ? "ninja" : "pilot",
        vx: dir * (n ? S.ninjaDashSpeed : S.pilotDashVx),
        vy: (n ? S.ninjaDashVy : S.pilotDashVy) * gravityDirection,
        ticks: n ? S.ninjaDashTicks : S.pilotDashTicks,
      };
    }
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
    else if (player.springHang && player.state === "spring" && player.vy * gravityDirection >= -1) player.springHang--;
    else player.vy = fallSpeed;
  }
  return false;
}
