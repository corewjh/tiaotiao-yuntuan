import {
  ARENA_CLOUD_TICKS, CHARACTER, COMBO_LABEL, ENDLESS_CLOUD, ENEMY_HIT_TURN, HUD_FLASH_PERIOD, INVINCIBLE_FLASH_BELOW,
  JOYSTICK, LAND_BASE, MARKER, MAX_CROWNS, OBJECT, ORIGINAL_HEIGHT, ORIGINAL_WIDTH, PLATFORM_OFFSET,
  PERKS, RING_BREAK_TICKS, SPRING_PRESSED_TICKS, VANISH_TICKS, VANISH_VISIBLE_TICKS, VIEW, WARNING_SECONDS,
} from "../core/constants.ts";
import { isEnemy, isPlatform, objectBox } from "../core/objects.ts";
import { endlessHeight } from "../core/endlessRun.ts";
import { perkDefinition } from "../core/perks.ts";
import type { PerkBuildEntry, PerkId } from "../core/perks.ts";
import { canDoubleJump } from "../core/player.ts";
import { DEFAULT_RUN_MODIFIERS } from "../core/runModifiers.ts";
import type { Player, StageObject, World, WorldMod } from "../core/types.ts";
import type { Joystick } from "../input/joystick.ts";
import { hudRectsOverlap, layoutEndlessHud, PERK_HUD_CELL } from "../scenes/endlessHud.ts";
import type { EndlessHudLayout, HudRect } from "../scenes/endlessHud.ts";
import type { Artwork, Tone } from "./artwork.ts";
import { DESIGN_HEIGHT, DESIGN_WIDTH } from "./artwork.ts";
import { sideSky } from "../core/sideChapters.ts";
import type { SideChapter } from "../core/sideChapters.ts";
import { drawBoss, drawBossHealth } from "./boss.ts";
import { getBossFx } from "./bossFx.ts";
import type { BossFx } from "./bossFx.ts";
import { getSkinPack } from "./skinPack.ts";
import { getAmenPack } from "./amenPack.ts";
import { drawJumpTrail } from "./appearance.ts";
import { clipOutsideCardColumn } from "./levelUp.ts";

const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
const INK = "#171c44";
const ENDLESS_HUD_COLOR = "#2B3566";
const ENDLESS_HUD_OUTLINE = "#FFFFFF";
// All player action frames have a 96×112 design canvas with a centered foot anchor (ASSETS §4).
const PLAYER_SPRITE_BOUNDS = { halfWidth: 48, height: 112 } as const;

const tween = (from: number, to: number, alpha: number) => from + (to - from) * alpha;
const wrap = (n: number, period: number) => (n % period + period) % period;

function objectSprite(obj: StageObject) {
  if (isEnemy(obj.type)) return `enemy${obj.type}_${obj.hit ? "hit" : Math.floor(obj.age / 2) % 2}`;
  switch (obj.type) {
    case OBJECT.platform: return obj.param === MARKER.goal ? "plat_goal" : obj.param > 0 ? "plat_move" : "plat_normal";
    case OBJECT.vanish: return obj.vanish ? `plat_vanish_${VANISH_TICKS - obj.vanish}` : "plat_vanish";
    case OBJECT.spike: return "plat_spike";
    case OBJECT.spring: return `plat_spring_${obj.pressed > 0 ? SPRING_PRESSED_TICKS - obj.pressed : 0}`;
    case OBJECT.flipCloud: return "plat_flip";
    case OBJECT.boost: return "ring_boost";
    case OBJECT.ring: return obj.breaks ? `ring_score_break_${RING_BREAK_TICKS - obj.breaks}` : "ring_score";
    case OBJECT.medal: return `medal_${Math.floor(obj.age / 2) % 3}`;
    case OBJECT.orb: return "orb_inv";
    case OBJECT.finishFlag: return "flag_goal";
    default: throw new Error(`Missing object sprite for type ${obj.type}`);
  }
}

function playerSprite(p: Readonly<Player>, tick: number) {
  const name = p.character === CHARACTER.white ? "player" : `p${p.character}`;
  if (p.landed) return `${name}_land`;
  switch (p.state) {
    case "dead": return `${name}_dead`;
    case "hurt": return `${name}_hurt`;
    case "fall": return `${name}_fall_${Math.floor(p.age / 2) % 2}`;
    case "standing": return `${name}_fall_0`;
    case "autoRise": return `${name}_rise_${tick % 3}`;
    case "double": return p.age < 3 ? `${name}_dbl_${p.age}` : `${name}_rise_${p.age % 3}`;
    // q.java:459+ states 5/6/8/9 cycle three curled frames every logic tick.
    default: return `${name}_rise_${p.age % 3}`;
  }
}

function drawObject(ctx: CanvasRenderingContext2D, art: Artwork, obj: StageObject,
                    camera: number, alpha: number, ordinaryTakeoff: boolean, tick: number, spritePrefix?: string,
                    mod: WorldMod | null = null, inverted = false) {
  if (obj.consumed || (obj.vanish && VANISH_TICKS - obj.vanish >= VANISH_VISIBLE_TICKS)) return;
  if (obj.type === OBJECT.checkpointFlag) {
    // c.java:238–265 and flag.dat use 3 looping, 4 single-play, then 3 looping frames.
    const raising = obj.flagRaisedAt === null ? null : tick - obj.flagRaisedAt;
    const frame = raising === null ? `obj_flag_low_${tick % 3}`
      : raising < 4 ? `obj_flag_raise_${raising}` : `obj_flag_high_${(raising - 4) % 3}`;
    art.sprite(ctx, frame, obj.x * SX, (obj.y - camera) * SY);
    return;
  }
  const { width, height } = objectBox(obj.type);
  const x = (tween(obj.px, obj.x, alpha) + width / 2) * SX;
  const y = (tween(obj.py, obj.y, alpha) - camera) * SY;
  if (y < -160 || y > DESIGN_HEIGHT + 160) return;
  const platformY = y + (ordinaryTakeoff && obj.sink > 0 ? PLATFORM_OFFSET * SY : 0);
  if (mod && mod.drawCloud && mod.drawCloud(ctx, art, obj, x, platformY)) return;
  const frame = spritePrefix ? `${spritePrefix}_${obj.hit ? "hit" : Math.floor(obj.age / 2) % 2}` : objectSprite(obj);
  if (isPlatform(obj.type) || obj.type === OBJECT.finishFlag) {
    if (inverted && isPlatform(obj.type)) {
      drawInvertedCloud(ctx, art, frame, x, 2 * y - platformY + height * SY);
    } else {
      art.sprite(ctx, frame, x, platformY, undefined, undefined, !!(mod && mod.cloudHighlight && mod.cloudHighlight(obj)));
    }
    return;
  }
  const cy = y + height * SY / 2;
  if (!isEnemy(obj.type)) {
    art.sprite(ctx, frame, x, cy);
    return;
  }
  if (!obj.hit && (obj.shotWarn || obj.dashTicks)) {
    ctx.save(); ctx.lineWidth = 4;
    if (obj.shotWarn) { ctx.strokeStyle = "#ff9a44"; ctx.beginPath(); ctx.arc(x, cy, 34 + tick % 3 * 4, 0, 6.29); ctx.stroke(); }
    if (obj.dashTicks) {
      const d = obj.direction; ctx.strokeStyle = "rgba(255,224,110,0.85)"; ctx.beginPath();
      ctx.moveTo(x - d * 24, cy - 10); ctx.lineTo(x - d * 52, cy - 10);
      ctx.moveTo(x - d * 20, cy + 10); ctx.lineTo(x - d * 46, cy + 10); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, cy);
  if (obj.hit) ctx.rotate((obj.hit.age % 2) * ENEMY_HIT_TURN);
  ctx.scale(obj.direction, 1);
  art.sprite(ctx, frame, 0, 0);
  ctx.restore();
  if (obj.hit && obj.hit.age < 2) art.sprite(ctx, "fx_spark", x, cy);
}

function drawInvertedCloud(ctx: CanvasRenderingContext2D, art: Artwork, frame: string, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, -1);
  art.sprite(ctx, frame, 0, 0);
  ctx.restore();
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

function endlessHudOutline(ctx: CanvasRenderingContext2D, width: number) {
  ctx.strokeStyle = ENDLESS_HUD_OUTLINE;
  ctx.lineJoin = "round";
  ctx.lineWidth = width;
  ctx.shadowColor = "rgba(16, 19, 47, 0.52)";
  ctx.shadowBlur = 2;
  ctx.shadowOffsetY = 1;
}

function endlessHudText(ctx: CanvasRenderingContext2D, label: string, x: number, y: number,
                        size: number, heavy = false) {
  ctx.save();
  ctx.font = `${heavy ? 800 : 600} ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  endlessHudOutline(ctx, 4);
  if (typeof ctx.strokeText === "function") ctx.strokeText(label, x, y);
  else {
    // Canvas adapters without text strokes can paint the outline with offset fills.
    ctx.fillStyle = ENDLESS_HUD_OUTLINE;
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      ctx.fillText(label, x + 2 * Math.cos(angle), y + 2 * Math.sin(angle));
    }
  }
  ctx.shadowColor = "transparent";
  ctx.fillStyle = ENDLESS_HUD_COLOR;
  ctx.fillText(label, x, y);
  ctx.restore();
}

export function drawPerkIcon(ctx: CanvasRenderingContext2D, art: Artwork, id: PerkId,
                             x: number, y: number, width: number, depleted = false) {
  art.sprite(ctx, `perk_${id}`, x, y, width, undefined, depleted ? "gray" : false);
}

export function drawPerkBuildIcon(ctx: CanvasRenderingContext2D, art: Artwork, card: PerkBuildEntry,
                                  x: number, y: number, width: number, depleted = false, outlined = false) {
  const consumable = "charges" in card;
  const filled = consumable ? card.charges : card.layer;
  drawPerkIcon(ctx, art, card.id, x, y, width, depleted || consumable && filled === 0);
  const slots = consumable ? PERKS.consumableMaxCharges : perkDefinition(card.id).maxLayers;
  ctx.save();
  ctx.fillStyle = outlined ? ENDLESS_HUD_COLOR : INK;
  ctx.strokeStyle = "#596384";
  ctx.lineWidth = 1.5;
  const spacing = outlined ? 12 : 11;
  for (let i = 0; i < slots; i++) {
    ctx.beginPath();
    ctx.arc(x + (i - (slots - 1) / 2) * spacing, y + width / 2 + 7, 3.5, 0, 2 * Math.PI);
    if (outlined) {
      endlessHudOutline(ctx, 3);
      ctx.stroke();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = ENDLESS_HUD_COLOR;
      ctx.lineWidth = 1.5;
    }
    if (i < filled) ctx.fill();
    else ctx.stroke();
  }
  ctx.restore();
}

export function drawCrowns(ctx: CanvasRenderingContext2D, art: Artwork, lit: number,
                           x: number, y: number, width: number) {
  const spacing = width * 1.18; // TODO(verify): crown spacing on small screens.
  for (let slot = 0; slot < MAX_CROWNS; slot++) {
    const frame = slot < lit ? "ui_crown_on" : "ui_crown_off";
    art.sprite(ctx, frame, x + (slot - (MAX_CROWNS - 1) / 2) * spacing, y, width);
  }
}

// [本作] TODO(verify) M2.8f G2: on short phones the WeChat capsule covers the HUD's right end; the
// time (or endless height) then drops just below the capsule on its own translucent pill.
export const HUD_RIGHT = { x: 590, width: 140, y: 45, half: 24 } as const;
function rightPill(ctx: CanvasRenderingContext2D, rightY: number) {
  if (rightY === HUD_RIGHT.y) return;
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.fillRect(HUD_RIGHT.x, rightY - HUD_RIGHT.half, HUD_RIGHT.width, HUD_RIGHT.half * 2);
}
function campaignHud(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>, camera: number, rightY: number) {
  const metrics = [
    { icon: "ui_icon_medal", value: String(world.medals), x: 150, y: 45, color: INK },
    { icon: "ui_icon_life", value: String(world.lives), x: 280, y: 45, color: INK },
    { icon: "ui_icon_time", value: `${Math.floor(world.seconds / 60)}:${String(world.seconds % 60).padStart(2, "0")}`,
      x: 650, y: rightY, color: world.seconds < WARNING_SECONDS ? "#a22949" : INK },
  ];
  rightPill(ctx, rightY);
  for (const { icon, value, x, y, color } of metrics) {
    art.sprite(ctx, icon, x - 38, y, 44);
    text(ctx, value, x + 30, y, 31, color);
  }
  art.sprite(ctx, "txt_score", 399, 45);
  text(ctx, String(world.score), 506, 45, 29);

  const cameraRange = world.mapHeight - VIEW;
  const progress = cameraRange > 0 ? 1 - Math.min(1, (camera - world.cameraTop) / cameraRange) : 1;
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
  // [本作] TODO(verify): M2.8d uses a 44 px active portrait on a white disc with a 2 px indigo rim.
  const markerX = railX - 23, markerY = railY + railHeight * (1 - progress);
  ctx.save();
  ctx.beginPath(); ctx.arc(markerX, markerY, 24, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF"; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  art.sprite(ctx, `ui_char_${world.character}`, markerX, markerY, 44);
  ctx.restore();
}

function shadowHud(ctx: CanvasRenderingContext2D) {
  ctx.shadowColor = "rgba(16, 19, 47, 0.96)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
}

function drawEndlessPerks(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>,
                          column: HudRect | null, playerBounds: HudRect | null) {
  const perks = world.endless?.perks;
  if (!perks) return;
  const cards = perks.build;
  if (!cards.length) return;
  const legacySpacing = 66;
  const legacyWidth = legacySpacing * cards.length;
  const legacyLeft = 410 - legacyWidth / 2;
  ctx.save();
  if (column) {
    shadowHud(ctx);
    if (playerBounds && hudRectsOverlap(column, playerBounds)) ctx.globalAlpha *= PERK_HUD_CELL.overlapAlpha;
  } else {
    // Draw the original HUD for callers running the imported layout.
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.fillRect(legacyLeft, 76, legacyWidth, 88);
  }
  cards.forEach((card, index) => {
    const x = column ? (column.left + column.right) / 2 : legacyLeft + (index + 0.5) * legacySpacing;
    const top = column ? column.top + index * PERK_HUD_CELL.height : 0;
    const count = card.id === "allIn" ? perks.allInCharges : undefined;
    drawPerkBuildIcon(ctx, art, card, x, column ? top + PERK_HUD_CELL.iconY : 102,
      column ? PERK_HUD_CELL.iconSize : 50, count === 0, !!column);
    if (count !== undefined) {
      if (column) endlessHudText(ctx, `余 ${count}`, x, top + PERK_HUD_CELL.countY, 17);
      else text(ctx, `余 ${count}`, x, 152, 18, count === 0 ? "#596384" : INK);
    }
  });
  ctx.restore();
}

function drawCloudSea(ctx: CanvasRenderingContext2D, world: Readonly<World>, camera: number, alpha: number,
                      flash: number, hudBottom: number, column: HudRect | null) {
  const sea = world.endless?.cloudSea;
  if (!sea) return;
  const top = (tween(sea.previousY, sea.y, alpha) - camera) * SY;
  const amplitude = 9;
  if (top > DESIGN_HEIGHT + amplitude) return;
  const wave = (x: number) => top + amplitude * Math.sin(x / 35 + world.tick / 6);
  ctx.beginPath();
  ctx.moveTo(0, wave(0));
  for (let x = 8; x <= DESIGN_WIDTH; x += 8) ctx.lineTo(x, wave(x));
  ctx.lineTo(DESIGN_WIDTH, DESIGN_HEIGHT);
  ctx.lineTo(0, DESIGN_HEIGHT);
  ctx.closePath();
  ctx.fillStyle = "rgba(177, 222, 251, 0.74)";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, wave(0));
  for (let x = 8; x <= DESIGN_WIDTH; x += 8) ctx.lineTo(x, wave(x));
  ctx.strokeStyle = "rgba(249, 254, 255, 0.87)";
  ctx.lineWidth = 5;
  ctx.stroke();
  if (flash > 0 && hudBottom < DESIGN_HEIGHT && top + amplitude > hudBottom) {
    ctx.save();
    clipOutsideCardColumn(ctx, { x: 0, y: hudBottom, width: DESIGN_WIDTH, height: DESIGN_HEIGHT - hudBottom }, column);
    ctx.beginPath();
    ctx.moveTo(0, wave(0));
    for (let x = 8; x <= DESIGN_WIDTH; x += 8) ctx.lineTo(x, wave(x));
    ctx.strokeStyle = `rgba(255, 209, 128, ${flash})`;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.restore();
  }
}

function drawEndlessWarnings(ctx: CanvasRenderingContext2D, world: Readonly<World>) {
  const run = world.endless;
  if (!run || world.player.state === "dead") return;
  const center = DESIGN_WIDTH / 2;
  if (!run.cloudSea || run.cloudSea.y - world.player.y >= ENDLESS_CLOUD.warningDistance
    || world.tick % HUD_FLASH_PERIOD >= HUD_FLASH_PERIOD / 2) return;
  const y = DESIGN_HEIGHT - 50;
  ctx.beginPath();
  ctx.moveTo(center - 22, y + 10);
  ctx.lineTo(center, y - 16);
  ctx.lineTo(center + 22, y + 10);
  ctx.lineTo(center, y + 2);
  ctx.closePath();
  ctx.fillStyle = "#f79058";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function hud(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>, camera: number, rightY: number,
             endlessHud: EndlessHudLayout | undefined, playerBounds: HudRect | null) {
  if (!endlessHud) {
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.fillRect(0, 0, DESIGN_WIDTH, 76);
  }
  if (world.endless) {
    const y = endlessHud?.pause.y ?? 45;
    const score = String(world.endless.score(world.score));
    const height = `${endlessHeight(world.player.y)} 米`;
    ctx.save();
    if (endlessHud) shadowHud(ctx);
    art.sprite(ctx, "ui_icon_medal", endlessHud ? 120 : 112, y, 44);
    if (endlessHud) {
      endlessHudText(ctx, String(world.medals), 180, y, 31, true);
      endlessHudText(ctx, "分数", 300, y, 27);
      endlessHudText(ctx, score, 410, y, 29, true);
      endlessHudText(ctx, height, 630, rightY, 31, true);
    } else {
      text(ctx, String(world.medals), 180, y, 31);
      art.sprite(ctx, "txt_score", 300, y);
      text(ctx, score, 410, y, 29);
      rightPill(ctx, rightY);
      text(ctx, height, 630, rightY, 31);
    }
    ctx.restore();
    drawEndlessPerks(ctx, art, world, endlessHud?.cards ?? null, playerBounds);
  } else {
    campaignHud(ctx, art, world, camera, rightY);
  }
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
    ctx.rect(center - fillWidth / 2, 7, fillWidth * remaining / world.modifiers.invincibleTicks, 12);
    ctx.clip();
    art.sprite(ctx, "ui_inv_fill", center, 7);
    ctx.restore();
  }
  if (world.extraLifeFlash > 0 && world.extraLifeFlash % HUD_FLASH_PERIOD < HUD_FLASH_PERIOD / 2) {
    art.sprite(ctx, "txt_extra_life", DESIGN_WIDTH / 2, DESIGN_HEIGHT / 10);
  }
}

// Side stages draw one fixed background from the chapter table; gravity-flip worlds mirror it while inverted.
export function drawSky(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>, tone: Tone,
                        alpha: number, width: number, height: number, originY: number, sideStage?: number,
                        chapter: SideChapter = 1) {
  const scale = width / DESIGN_WIDTH;
  const tile = DESIGN_HEIGHT * scale;
  if (world.player.flip) {
    const inverted = world.player.flip.direction === -1;
    ctx.save();
    if (inverted) {
      ctx.translate(0, height);
      ctx.scale(1, -1);
    }
    art.cover(ctx, sideStage === undefined ? "flip" : sideSky(chapter, sideStage), width, height);
    ctx.restore();
    // M3.2b: the Side 2 effects replace the hard-switch tint with a 12-tick fade when they loaded.
    if (!world.sideMod?.drawSky?.(ctx, art, world, width, height) && inverted) {
      ctx.fillStyle = "rgba(68, 75, 160, .16)";
      ctx.fillRect(0, 0, width, height);
    }
    return;
  }
  if (sideStage !== undefined) {
    art.cover(ctx, sideSky(chapter, sideStage), width, height);
    return;
  }
  const camera = tween(world.previousCamera, world.camera, alpha) * SY * scale;
  const sky = -wrap(camera * 0.18 - originY, tile);
  const clouds = -wrap(camera * 0.43 - originY, tile);
  for (let y = sky; y < height; y += tile) art.background(ctx, tone, 0, y, width, tile);
  for (let y = clouds; y < height; y += tile) art.sprite(ctx, `bg_${tone}_clouds`, 0, y, width, tile);
}

interface WorldRenderOptions {
  readonly hud?: EndlessHudLayout;
  readonly cloudFlash?: number;
  readonly hudBottom?: number;
  readonly hint?: { x: number; y: number; text: string };
  readonly bossFx?: BossFx | null;
}

export function drawWorld(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>,
                          alpha: number, hidePlayer = false, hudRightY: number = HUD_RIGHT.y,
                          options: WorldRenderOptions = {}) {
  const camera = tween(world.previousCamera, world.camera, alpha);
  const endlessHud = world.endless?.usesGeneratedLayout
    ? options.hud ?? layoutEndlessHud(world.endless.perks?.build.length ?? 0) : undefined;

  const p = world.player;
  const direction = p.flip ? p.flip.direction : 1;
  const mod = world.sideMod || null;
  const boss = world.arena ? world.arena.boss : null;
  const bossFx = options.bossFx !== undefined ? options.bossFx : getBossFx();
  const shake = boss && bossFx && bossFx.cameraShake ? bossFx.cameraShake(alpha) : null;
  const shaking = Boolean(shake && (shake.dx || shake.dy));
  if (shaking) {
    ctx.save();
    ctx.translate(shake!.dx, shake!.dy);
  }
  if (mod && mod.drawBackdrop) mod.drawBackdrop(ctx, art, world, camera, alpha);
  if (world.arenaCloud) {
    ctx.save();
    ctx.globalAlpha = world.arenaCloud.ticks / ARENA_CLOUD_TICKS;
    const cloudX = world.arenaCloud.x * SX, cloudY = (world.arenaCloud.y - camera) * SY;
    if (world.arenaCloud.inverted) drawInvertedCloud(ctx, art, "plat_normal", cloudX, cloudY + objectBox(OBJECT.platform).height * SY);
    else art.sprite(ctx, "plat_normal", cloudX, cloudY);
    ctx.restore();
  }
  for (const obj of world.objects) {
    drawObject(ctx, art, obj, camera, alpha, p.state === "rise", world.tick, undefined, mod, direction === -1);
  }
  if (mod && mod.drawBehind) mod.drawBehind(ctx, art, world, camera, alpha);
  if (options.hint) {
    const x = options.hint.x * SX, y = (options.hint.y - camera) * SY;
    if (y > 112 && y < DESIGN_HEIGHT - 44) {
      art.panel(ctx, x - 165, y - 22, 330, 44, "ui_btn_secondary");
      text(ctx, options.hint.text, x, y, 24);
    }
  }
  if (boss) {
    if (bossFx && bossFx.drawBack) bossFx.drawBack(ctx, art, world, camera, alpha);
    if (mod && mod.drawBeforeBoss) mod.drawBeforeBoss(ctx, art, world, camera, alpha);
    drawBoss(ctx, art, boss, camera, alpha, bossFx && bossFx.spriteTransform ? bossFx.spriteTransform(boss, world, alpha) : undefined);
    if (mod && mod.drawAfterBoss) mod.drawAfterBoss(ctx, art, world, camera, alpha);
    for (const minion of boss.minions) {
      if (minion) drawObject(ctx, art, minion, camera, alpha, false, world.tick, `boss_${boss.id}_minion`);
    }
    if (bossFx && bossFx.drawFront) bossFx.drawFront(ctx, art, world, camera, alpha);
  }
  for (const shot of world.curseShots) {
    art.sprite(ctx, `fx_curse_${world.tick % 2}`, tween(shot.px, shot.x, alpha) * SX,
      (tween(shot.py, shot.y, alpha) - camera) * SY);
  }
  if (world.enemyShots && world.enemyShots.length) {
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 3;
    for (const s of world.enemyShots) {
      const sx = tween(s.px, s.x, alpha) * SX, sy = (tween(s.py, s.y, alpha) - camera) * SY;
      ctx.fillStyle = "rgba(255,110,84,0.35)"; ctx.beginPath(); ctx.arc(sx, sy, 18, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#ff8552"; ctx.beginPath(); ctx.arc(sx, sy, 11, 0, 6.29); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff6c2"; ctx.beginPath(); ctx.arc(sx - 2, sy - 2, 4.5, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }
  const x = tween(p.px, p.x, alpha) * SX;
  const landingOffset = (p.state === "rise" ? LAND_BASE : PLATFORM_OFFSET + LAND_BASE) * direction;
  const previousY = p.previouslyLanded ? p.py - landingOffset : p.py;
  const currentY = p.landed ? p.y - landingOffset : p.y;
  const y = (tween(previousY, currentY, alpha) - camera) * SY;
  const sp = getSkinPack();
  const trail = art.appearance && art.appearance.trail;
  if (trail) {
    if (sp && sp.drawTrail) sp.drawTrail(ctx, trail, world, camera, alpha, hidePlayer);
    else if (!hidePlayer && !p.landed && p.state !== "standing" && p.state !== "dead" && p.state !== "hurt") {
      drawJumpTrail(ctx, trail, x, y - 18 * direction, (p.x - p.px) * SX, (p.y - p.py) * SY, world.tick + alpha);
    }
  }
  if (!hidePlayer && p.landed) art.sprite(ctx, "fx_dust", x, y);
  if (!hidePlayer && p.state === "double" && p.age < 3) art.sprite(ctx, `fx_star_${p.age}`, x + 26, y + 12 * direction);
  if (!hidePlayer && p.blink % 2 === 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(p.facing, direction);
    art.sprite(ctx, playerSprite(p, world.tick), 0, 0);
    if (p.invincible > 0 && p.state !== "dead") art.sprite(ctx, "player_inv", 0, 0);
    ctx.restore();
  }
  effects(ctx, art, world, alpha);
  const bounds = endlessHud && endlessHud.cards && !hidePlayer ? {
    left: x - PLAYER_SPRITE_BOUNDS.halfWidth, right: x + PLAYER_SPRITE_BOUNDS.halfWidth,
    top: y - PLAYER_SPRITE_BOUNDS.height, bottom: y,
  } : null;
  drawCloudSea(ctx, world, camera, alpha, options.cloudFlash || 0, options.hudBottom || 76, endlessHud ? endlessHud.cards : null);
  if (mod && mod.drawOverlay) mod.drawOverlay(ctx, art, world);
  if (mod && mod.drawFront) mod.drawFront(ctx, art, world, camera, alpha, x, y);
  if (shaking) ctx.restore();
  if (!(mod && mod.drawCustomHud && mod.drawCustomHud(ctx, art, world, camera, hudRightY))) {
    hud(ctx, art, world, camera, hudRightY, endlessHud, bounds);
  }
  if (!hidePlayer && sp) {
    if (sp.drawSkinFx) sp.drawSkinFx(ctx, world, x, y, direction, camera, alpha);
    else if (p.sleepShield && sp.drawSleepShield) sp.drawSleepShield(ctx, x, y, direction, world.tick);
  }
  if (!hidePlayer && world.character === CHARACTER.amen) {
    const am = getAmenPack();
    if (am) am.drawFx(ctx, world, x, y, direction, camera, alpha);
  }
  drawEndlessWarnings(ctx, world);
  if (mod && mod.drawHud) mod.drawHud(ctx, art, world);
  if (boss && world.arena && world.arena.phase === "fight" && !boss.exited) {
    drawBossHealth(ctx, art, boss, bossFx && bossFx.healthRatio ? bossFx.healthRatio(world, boss, alpha) : undefined);
  }
  return { x, y, frame: playerSprite(p, world.tick), facing: p.facing,
    invincible: p.invincible > 0 && p.state !== "dead" };
}

export function drawJoystick(ctx: CanvasRenderingContext2D, art: Artwork, joystick: Readonly<Joystick>,
                             x: number, y: number, width: number, player: Readonly<Player>, autoDoubleJump: boolean,
                             modifiers = DEFAULT_RUN_MODIFIERS) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, JOYSTICK.area);
  ctx.clip();
  const bx = joystick.id === null ? x + width / 2 : joystick.x;
  const by = joystick.id === null ? y + JOYSTICK.area / 2 : joystick.y;
  art.sprite(ctx, "ui_joy_base", bx, by, JOYSTICK.radius * 2);
  // [本作] TODO(verify): show the direction consumed by the active input mode.
  const selected = autoDoubleJump ? joystick.heldJump : joystick.direction;
  for (const [index, [direction, asset]] of ([["L", "left"], ["M", "center"], ["R", "right"]] as const).entries()) {
    ctx.globalAlpha = (selected ? direction === selected : canDoubleJump(player, modifiers)) ? 1 : 0.62;
    art.sprite(ctx, `ui_joy_dir_${asset}`, bx + (index - 1) * 30, by - (index === 1 ? 38 : 23), 22);
  }
  ctx.globalAlpha = 1;
  art.sprite(ctx, "ui_joy_knob", bx + joystick.dx * JOYSTICK.radius, by + joystick.dy * JOYSTICK.radius,
    JOYSTICK.knob * 2);
  ctx.restore();
}
