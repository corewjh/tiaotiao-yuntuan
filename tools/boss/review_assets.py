#!/usr/bin/env python3
"""Render a matched pair of 1:1 Boss art sheets from the packed atlases. Requires Pillow."""

import json
import math
import re
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "art"
INK = "#171c44"
SUBTLE = "#536586"
BOX_COLORS = {"body": "#007747", "hazard": "#ca2546"}
ANCHOR_COLOR = "#5e3db0"
MARGIN = 34
PADDING = 12
GAP = 12


@dataclass
class Tile:
    name: str
    image: Image.Image
    anchor: tuple[float, float]
    caption: str = ""
    boxes: tuple = ()

    def bounds(self):
        """Integer screen bounds about the Boss origin, including the diagnostic marks."""
        ax, ay = (round(v) for v in self.anchor)
        xs = [-ax, self.image.width - ax, 0]
        ys = [-ay, self.image.height - ay, 0]
        for _, (left, top, right, bottom) in self.boxes:
            xs.extend((round(left), round(right)))
            ys.extend((round(top), round(bottom)))
        return min(xs), min(ys), max(xs), max(ys)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def load_sprites():
    sprites = {}
    for path in sorted((ART / "boss").glob("atlas_boss_*.json")):
        atlas = read_json(path)
        with Image.open(path.with_name(atlas["image"])) as source:
            image = source.convert("RGBA")
        for name, frame in atlas["frames"].items():
            rect = frame["rect"]
            x, y, w, h = (rect[key] for key in ("x", "y", "w", "h"))
            anchor = frame["anchor"]
            sprites[name] = Tile(name, image.crop((x, y, x + w, y + h)), (anchor["x"], anchor["y"]))
    return sprites


def frame_boxes(animation, number, scale):
    return tuple(
        (animation["groups"][str(index)], (x * scale, y * scale, (x + w) * scale, (y + h) * scale))
        for index, rects in enumerate(animation["frames"][number]["boxes"])
        for x, y, w, h in rects
    )


def hazards(boxes):
    return [((left + right) / 2, (top + bottom) / 2)
            for kind, (left, top, right, bottom) in boxes if kind == "hazard"]


def direction(start, end):
    return math.degrees(math.atan2(end[1] - start[1], end[0] - start[0]))


def centered(sprite, position, angle):
    image = sprite.image.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)
    return image, round(position[0] - image.width / 2), round(position[1] - image.height / 2)


def composite(name, caption, body, attachments, boxes):
    ax, ay = (round(v) for v in body.anchor)
    layers = [(body.image, -ax, -ay), *attachments]
    left = min(x for _, x, _ in layers)
    top = min(y for _, _, y in layers)
    right = max(x + image.width for image, x, _ in layers)
    bottom = max(y + image.height for image, _, y in layers)
    image = Image.new("RGBA", (right - left, bottom - top))
    for layer, x, y in layers:
        image.alpha_composite(layer, (x - left, y - top))
    return Tile(name, image, (-left, -top), caption, boxes)


def lotus_attack(sprites, animation, scale, body_frame, vine_frame, suffix):
    root = (0, -92 * scale)
    vine_boxes = frame_boxes(animation["overlay"], vine_frame, scale)
    centers = sorted(hazards(vine_boxes), key=lambda center: math.dist(root, center))
    attachments = []
    for index, center in enumerate(centers):
        tip = index == len(centers) - 1
        part = "tip" if tip else "seg"
        before = centers[max(0, index - 1)]
        after = centers[min(index + 1, len(centers) - 1)]
        attachments.append(centered(sprites[f"boss_lotus_bell_vine_{part}"], center,
                                    -45 - direction(before, after)))
    body = sprites["boss_lotus_bell_attack"]
    boxes = frame_boxes(animation, body_frame, scale) + vine_boxes
    return composite(f"lotus_bell_{suffix}", f"Body {body_frame} / vine {vine_frame}",
                     body, attachments, boxes)


def conch_attack(sprites, animation, scale, number, suffix):
    shoulder = (-40 * scale, -40 * scale)
    boxes = frame_boxes(animation, number, scale)
    attachments = []
    for palm in hazards(boxes):
        angle = direction(shoulder, palm)
        segment = sprites["boss_conch_kelp_seg"]
        count = math.ceil(math.dist(shoulder, palm) / (segment.image.width * 0.55))
        for index in range(count):
            t = index / count
            position = tuple(a + (b - a) * t for a, b in zip(shoulder, palm))
            attachments.append(centered(segment, position, -angle))
        attachments.append(centered(sprites["boss_conch_hand"], palm, -90 - angle))
    return composite(f"conch_{suffix}", f"Source frame {number}", sprites["boss_conch_body_attack"],
                     attachments, boxes)


def sheet_rows(entries, sprites, data):
    bosses = data["bosses"]
    scale = data["scale_to_design"]
    groups = {boss: [] for boss in bosses}
    groups.update({"conch_impact": [], "shared": []})
    for name, entry in entries.items():
        tile = sprites[name]
        group = entry["atlas"]
        if entry["kind"] == "body":
            number = entry["source_frame"]
            tile.caption = f"Source frame {number}"
            tile.boxes = tuple(box for box in frame_boxes(bosses[group], number, scale)
                               if box[0] == "body")
        elif name.startswith("fx_boss_impact"):
            group = "conch_impact"
        elif name.startswith("boss_shot_"):
            key = "lightning_ball" if "lightning" in name else "heart_bubble"
            radius = int(re.search(r"±(\d+)", data["projectiles"][key]["hit"])[1]) * scale
            tile.boxes = (("hazard", (-radius, -radius, radius, radius)),)
        groups[group].append(tile)
    order = ("dandelion", "lantern_owl", "lotus_bell", "conch", "gloom_cloud",
             "bubble_whale", "hourglass_camel", "storm_king")
    rows = [(name, "BODY / PARTS / PORTRAIT", groups[name]) for name in order]
    rows.extend([
        ("lotus_bell / attacks", "BODY AND VINE AT SOURCE HAZARDS",
         [lotus_attack(sprites, bosses["lotus_bell"], scale, 14, 13, "attack_a"),
          lotus_attack(sprites, bosses["lotus_bell"], scale, 50, 49, "attack_c")]),
        ("conch / attacks", "BODY, KELP AND PALM AT SOURCE HAZARDS",
         [conch_attack(sprites, bosses["conch"], scale, 7, "attack_a"),
          conch_attack(sprites, bosses["conch"], scale, 17, "attack_b")]),
        ("conch / impact", "FOUR EFFECT FRAMES", groups["conch_impact"]),
        ("shared", "PROJECTILES AND HP BAR", groups["shared"]),
    ])
    return rows


def label_lines(name, limit, font):
    lines = [""]
    for part in re.findall(r"[^_]+_?", name):
        if lines[-1] and font.getlength(lines[-1] + part) > limit:
            lines.append("")
        lines[-1] += part
    return lines


def layout_rows(rows, font):
    layouts = []
    y = 132
    sheet_width = 0
    for name, subtitle, tiles in rows:
        max_top = max(-tile.bounds()[1] for tile in tiles)
        max_bottom = max(tile.bounds()[3] for tile in tiles)
        origin_y = y + 54 + PADDING + max_top
        label_y = origin_y + max_bottom + PADDING
        x = MARGIN + PADDING
        cells = []
        for tile in tiles:
            left, _, right, _ = tile.bounds()
            width = max(right - left + 2 * PADDING, 132)
            lines = label_lines(tile.name, width - 2 * PADDING, font)
            origin_x = x + (width - (right - left)) // 2 - left
            cells.append((tile, x, width, origin_x, lines))
            x += width + GAP
        label_height = max(len(lines) * 18 + (20 if tile.caption else 0)
                           for tile, _, _, _, lines in cells)
        bottom = label_y + label_height + 18
        layouts.append((name, subtitle, y, bottom, origin_y, label_y, cells))
        sheet_width = max(sheet_width, x - GAP + PADDING + MARGIN)
        y = bottom + 18
    return (sheet_width, y + 12), layouts


def draw_marks(sheet, tile, ox, oy):
    # The rectangles can extend beyond the sprite, so size the layer from the full tile bounds.
    l, t, r, b = tile.bounds()
    l, t, r, b = l - 10, t - 10, r + 11, b + 11
    overlay = Image.new("RGBA", (r - l, b - t))
    draw = ImageDraw.Draw(overlay)
    fills = {"body": (29, 219, 130, 45), "hazard": (255, 64, 94, 48)}
    for kind, (left, top, right, bottom) in tile.boxes:
        coords = (round(left) - l, round(top) - t, round(right) - l, round(bottom) - t)
        draw.rectangle(coords, fill=fills[kind], outline=BOX_COLORS[kind], width=2)
    for line in ((-l - 8, -t, -l + 8, -t), (-l, -t - 8, -l, -t + 8)):
        draw.line(line, fill="white", width=5)
        draw.line(line, fill=ANCHOR_COLOR, width=2)
    sheet.alpha_composite(overlay, (ox + l, oy + t))


def paint_sheet(size, rows, fonts, marked):
    small, medium, large = fonts
    sheet = Image.new("RGBA", size, "#e8eff9")
    draw = ImageDraw.Draw(sheet)
    draw.text((MARGIN, 24), "Boss animation / art review", font=large, fill=INK)
    notes = "64 sprites + 4 attack examples   |   1 image pixel = 1 design pixel   |   source coordinates ×3.2"
    draw.text((MARGIN + 1, 76), notes, font=medium, fill=SUBTLE)
    if marked:
        for index, (label, color) in enumerate((("BODY", BOX_COLORS["body"]),
                                                ("HAZARD", BOX_COLORS["hazard"]),
                                                ("ORIGIN", ANCHOR_COLOR))):
            x = size[0] - MARGIN - 325 + 110 * index
            draw.line((x, 59, x + 18, 59), fill=color, width=4)
            draw.text((x + 24, 49), label, font=small, fill=color)
    for name, subtitle, top, bottom, oy, label_y, cells in rows:
        draw.rounded_rectangle((MARGIN, top, size[0] - MARGIN, bottom), radius=16, fill="#f7faff")
        draw.text((MARGIN + PADDING + 2, top + 11), name, font=medium, fill=INK)
        draw.text((size[0] - MARGIN - 16, top + 14), subtitle,
                  font=small, fill=SUBTLE, anchor="ra")
        for tile, x, width, ox, lines in cells:
            draw.rounded_rectangle((x, top + 46, x + width, label_y - 5),
                                   radius=9, fill="#dce8f8", outline="#cbdcf2")
            ax, ay = (round(v) for v in tile.anchor)
            sheet.alpha_composite(tile.image, (ox - ax, oy - ay))
            if marked:
                draw_marks(sheet, tile, ox, oy)
            for index, line in enumerate(lines):
                draw.text((x + width // 2, label_y + index * 18), line,
                          font=small, fill=INK, anchor="ma")
            if tile.caption:
                draw.text((x + width // 2, label_y + len(lines) * 18 + 2), tile.caption,
                          font=small, fill=SUBTLE, anchor="ma")
    return sheet.convert("RGB")


def main():
    data = read_json(ROOT / "data" / "boss_anim.json")
    entries = read_json(ART / "prompts.json")["bossAssets"]
    sprites = load_sprites()
    if sprites.keys() != entries.keys():
        raise ValueError("The Boss atlases and art manifest do not contain the same sprites")
    rows = sheet_rows(entries, sprites, data)
    fonts = tuple(ImageFont.load_default(size=size) for size in (16, 23, 40))
    size, layout = layout_rows(rows, fonts[0])
    for marked, suffix in ((False, ""), (True, "_boxes")):
        path = ART / f"contact_sheet_m2.1_boss{suffix}.png"
        paint_sheet(size, layout, fonts, marked).save(path, optimize=True)
        print(f"{path.relative_to(ROOT)}: {size[0]} × {size[1]}")


if __name__ == "__main__":
    main()
