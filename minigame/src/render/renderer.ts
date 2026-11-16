import {
  COMBO_LABEL, ENEMY_HIT_TURN, HUD_FLASH_PERIOD, INVINCIBLE_FLASH_BELOW, INVINCIBLE_TICKS,
  JOYSTICK, LAND_BASE, MARKER, OBJECT, ORIGINAL_HEIGHT, ORIGINAL_WIDTH, PLATFORM_OFFSET,
  RING_BREAK_TICKS, SPRING_PRESSED_TICKS, VANISH_TICKS, VANISH_VISIBLE_TICKS, VIEW, WARNING_SECONDS,
} from "../core/constants.ts";
import { isEnemy, isPlatform, objectBox } from "../core/objects.ts";
import { canDoubleJump } from "../core/player.ts";
import type { Player, StageObject, World } from "../core/types.ts";
import type { Joystick } from "../input/joystick.ts";
import type { Artwork, Tone } from "./artwork.ts";
import { DESIGN_HEIGHT, DESIGN_WIDTH } from "./artwork.ts";

const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
const INK = "#171c44";
// Background map heights in x.java:2033,2039,2049,2069 (240 × 320 version).
const MAP_HEIGHT: Record<Tone, number> = { morning: 2880, day: 2880, dusk: 2976, night: 2976 };

const tween = (from: number, to: number, alpha: number) => from + (to - from) * alpha;
const wrap = (n: number, period: number) => (n % period + period) % period;

function objectSprite(obj: StageObject) {
  if (isEnemy(obj.type)) return `enemy${obj.type}_${obj.hit ? "hit" : Math.floor(obj.age / 2) % 2}`;
  switch (obj.type) {
    case OBJECT.platform: return obj.param === MARKER.goal ? "plat_goal" : obj.param > 0 ? "plat_move" : "plat_normal";
    case OBJECT.vanish: return obj.vanish ? `plat_vanish_${VANISH_TICKS - obj.vanish}` : "plat_vanish";
    case OBJECT.spike: return "plat_spike";
    case OBJECT.spring: return `plat_spring_${obj.pressed > 0 ? SPRING_PRESSED_TICKS - obj.pressed : 0}`;
    case OBJECT.boost: return "ring_boost";
    case OBJECT.ring: return obj.breaks ? `ring_score_break_${RING_BREAK_TICKS - obj.breaks}` : "ring_score";
    case OBJECT.medal: return `medal_${Math.floor(obj.age / 2) % 3}`;
    case OBJECT.orb: return "orb_inv";
    case OBJECT.finishFlag: return "flag_goal";
    default: throw new Error(`Missing object sprite for type ${obj.type}`);
  }
}

function playerSprite(p: Readonly<Player>) {
  if (p.landed) return "player_land";
  switch (p.state) {
    case "dead": return "player_dead";
    case "hurt": return "player_hurt";
    case "fall": return `player_fall_${Math.floor(p.age / 2) % 2}`;
    case "standing": return "player_fall_0";
    case "double": return p.age < 3 ? `player_dbl_${p.age}` : `player_rise_${p.age % 2}`;
    default: return `player_rise_${p.age % 2}`;
  }
}

function drawObject(ctx: CanvasRenderingContext2D, art: Artwork, obj: StageObject,
                    camera: number, alpha: number, ordinaryTakeoff: boolean) {
  if (obj.consumed || (obj.vanish && VANISH_TICKS - obj.vanish >= VANISH_VISIBLE_TICKS)) return;
  const { width, height } = objectBox(obj.type);
  const x = (tween(obj.px, obj.x, alpha) + width / 2) * SX;
  const y = (tween(obj.py, obj.y, alpha) - camera) * SY;
  if (y < -160 || y > DESIGN_HEIGHT + 160) return;
  const frame = objectSprite(obj);
  if (isPlatform(obj.type) || obj.type === OBJECT.finishFlag) {
    art.sprite(ctx, frame, x, y + (ordinaryTakeoff && obj.sink > 0 ? PLATFORM_OFFSET * SY : 0));
    return;
  }
  const cy = y + height * SY / 2;
  if (!isEnemy(obj.type)) {
    art.sprite(ctx, frame, x, cy);
    return;
  }
  ctx.save();
  ctx.translate(x, cy);
  if (obj.hit) ctx.rotate((obj.hit.age % 2) * ENEMY_HIT_TURN);
  ctx.scale(obj.direction, 1);
  art.sprite(ctx, frame, 0, 0);
  ctx.restore();
  if (obj.hit && obj.hit.age < 2) art.sprite(ctx, "fx_spark", x, cy);
}

function effects(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>, alpha: number) {
  const sx = DESIGN_WIDTH / ORIGINAL_WIDTH;
  const sy = DESIGN_HEIGHT / ORIGINAL_HEIGHT;
  for (const coin of world.coins) {
    art.sprite(ctx, "fx_coin", tween(coin.px, coin.x, alpha) * sx, tween(coin.py, coin.y, alpha) * sy, 35);
  }
  const label = world.combo;
  if (label && label.age < COMBO_LABEL.visible) {
    const x = Math.max(54, Math.min(DESIGN_WIDTH - 54, label.x * sx));
    const y = tween(label.py, label.y, alpha) * sy;
    art.sprite(ctx, "fx_score_bg", x, y);
    text(ctx, `+${label.points}`, x, y, 23);
  }
}

export function text(ctx: CanvasRenderingContext2D, label: string, x: number, y: number,
                     size: number, color = INK) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y);
}

function hud(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>, camera: number, tone: Tone) {
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.fillRect(0, 0, DESIGN_WIDTH, 76);
  const metrics = [
    { icon: "ui_icon_medal", value: String(world.medals), x: 80, color: INK },
    { icon: "ui_icon_life", value: String(world.lives), x: 240, color: INK },
    { icon: "ui_icon_time", value: `${Math.floor(world.seconds / 60)}:${String(world.seconds % 60).padStart(2, "0")}`,
      x: 650, color: world.seconds < WARNING_SECONDS ? "#a22949" : INK },
  ];
  for (const { icon, value, x, color } of metrics) {
    art.sprite(ctx, icon, x - 38, 45, 44);
    text(ctx, value, x + 30, 45, 31, color);
  }
  text(ctx, `积分 ${world.score}`, 423, 45, 29);

  // x.java N() and t(Graphics): convert the game camera to the parallax map camera.
  const mapHeight = MAP_HEIGHT[tone];
  const cameraPx = Math.floor(camera * ORIGINAL_HEIGHT / VIEW);
  const mapCamera = Math.max(0, cameraPx - mapHeight
    + Math.trunc((2 * mapHeight - ORIGINAL_HEIGHT - cameraPx) / 2));
  const progress = 1 - Math.min(1, mapCamera / (mapHeight - ORIGINAL_HEIGHT));
  const railX = DESIGN_WIDTH - 24;
  const railY = DESIGN_HEIGHT / 4;
  const railHeight = DESIGN_HEIGHT / 2;
  const fillY = railY + 5;
  const fillHeight = railHeight - 10;
  art.sprite(ctx, "ui_progress_track", railX, railY);
  ctx.save();
  ctx.beginPath();
  ctx.rect(railX - 10, fillY + fillHeight * (1 - progress), 20, fillHeight * progress);
  ctx.clip();
  art.sprite(ctx, "ui_progress_fill", railX, fillY);
  ctx.restore();
  art.sprite(ctx, "ui_progress_marker", railX - 23, railY + railHeight * (1 - progress));

  const remaining = world.player.invincible;
  if (remaining > 0) {
    const center = DESIGN_WIDTH / 2;
    const fillWidth = 374;
    ctx.save();
    if (remaining < INVINCIBLE_FLASH_BELOW && remaining % HUD_FLASH_PERIOD >= HUD_FLASH_PERIOD / 2) {
      ctx.globalAlpha = 0.32;
    }
    art.sprite(ctx, "ui_inv_track", center, 3);
    ctx.beginPath();
    ctx.rect(center - fillWidth / 2, 7, fillWidth * remaining / INVINCIBLE_TICKS, 12);
    ctx.clip();
    art.sprite(ctx, "ui_inv_fill", center, 7);
    ctx.restore();
  }
  if (world.extraLifeFlash > 0 && world.extraLifeFlash % HUD_FLASH_PERIOD < HUD_FLASH_PERIOD / 2) {
    text(ctx, "奖励生命", DESIGN_WIDTH / 2, DESIGN_HEIGHT / 10, 34);
  }
}

export function drawWorld(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>,
                          tone: Tone, alpha: number) {
  const camera = tween(world.previousCamera, world.camera, alpha);
  const sky = -wrap(camera * SY * 0.18, DESIGN_HEIGHT);
  const clouds = -wrap(camera * SY * 0.43, DESIGN_HEIGHT);
  art.background(ctx, tone, sky);
  art.background(ctx, tone, sky + DESIGN_HEIGHT);
  art.sprite(ctx, `bg_${tone}_clouds`, 0, clouds);
  art.sprite(ctx, `bg_${tone}_clouds`, 0, clouds + DESIGN_HEIGHT);

  const p = world.player;
  for (const obj of world.objects) drawObject(ctx, art, obj, camera, alpha, p.state === "rise");
  const x = tween(p.px, p.x, alpha) * SX;
  const landingOffset = p.state === "rise" ? LAND_BASE : PLATFORM_OFFSET + LAND_BASE;
  const previousY = p.previouslyLanded ? p.py - landingOffset : p.py;
  const currentY = p.landed ? p.y - landingOffset : p.y;
  const y = (tween(previousY, currentY, alpha) - camera) * SY;
  if (p.landed) art.sprite(ctx, "fx_dust", x, y);
  if (p.state === "double" && p.age < 3) art.sprite(ctx, `fx_star_${p.age}`, x + 26, y + 12);
  if (p.blink % 2 === 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(p.facing, 1);
    art.sprite(ctx, playerSprite(p), 0, 0);
    if (p.invincible > 0 && p.state !== "dead") art.sprite(ctx, "player_inv", 0, 0);
    ctx.restore();
  }
  effects(ctx, art, world, alpha);
  hud(ctx, art, world, camera, tone);
}

export function drawJoystick(ctx: CanvasRenderingContext2D, art: Artwork, joystick: Readonly<Joystick>,
                             x: number, y: number, width: number, player: Readonly<Player>) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, JOYSTICK.area);
  ctx.clip();
  ctx.fillStyle = "#e1f3fc";
  ctx.fillRect(x, y, width, JOYSTICK.area);
  const bx = joystick.id === null ? x + width / 2 : joystick.x;
  const by = joystick.id === null ? y + JOYSTICK.area / 2 : joystick.y;
  art.sprite(ctx, "ui_joy_base", bx, by, JOYSTICK.radius * 2);
  for (const [index, [direction, asset]] of ([["L", "left"], ["M", "center"], ["R", "right"]] as const).entries()) {
    ctx.globalAlpha = direction === joystick.direction || canDoubleJump(player) ? 1 : 0.62;
    art.sprite(ctx, `ui_joy_dir_${asset}`, bx + (index - 1) * 30, by - (index === 1 ? 38 : 23), 22);
  }
  ctx.globalAlpha = 1;
  art.sprite(ctx, "ui_joy_knob", bx + joystick.dx * JOYSTICK.radius, by + joystick.dy * JOYSTICK.radius,
    JOYSTICK.knob * 2);
  ctx.restore();
}
