#!/usr/bin/env python3
"""M2.8f L1: typeset the 「跳跳云团」 wordmark from the real ZCOOL KuaiLe outlines.

Reproducible: same font file (sha256 in README), Pillow 11.3.0 (requirements.txt). Run from anywhere:
  python tools/fonts/render_logo.py            # rewrite ui_logo in atlas_ui.png + both share images
  python tools/fonts/render_logo.py --check    # verify the committed files match a fresh render

Only the ui_logo rectangle of atlas_ui.png changes (frame table, size, anchor and every other pixel
stay byte-identical). Share images: same size and placement; rebuilt from the clean art/m2.8 background plus the new logo.
The font lives in tools/fonts/ and is never copied into minigame/.
"""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / "tools/fonts/ZCOOLKuaiLe-Regular.ttf"
FONT_SHA256 = "812a6fc1fe54b6d73a419245c32dfeba8aa33104d5be90d1cf6af082007cb71d"
ATLAS = ROOT / "minigame/assets/atlas_ui.png"
ATLAS_JSON = ROOT / "minigame/assets/atlas_ui.json"
CLOUD = ROOT / "art/m2.8/logo_cloud.png"
SHARE_BG = ROOT / "art/m2.8/share_background.png"
SHARES = [  # (installed copy, art copy, crop of the 500x400 background, logo origin, logo scale, max bytes)
    ("minigame/assets/share.jpg", "art/share_500x400.jpg", (0, 0, 500, 400), (81, 38), 0.6, 128 * 1024),
    ("minigame/assets/share_timeline.jpg", "art/share_timeline_400x400.jpg", (50, 0, 450, 400), (41, 38), 0.566, 96 * 1024),
]
TEXT = "跳跳云团"
W, H, SS = 560, 160, 4  # frame size and supersampling factor
INK = (23, 28, 68)        # #171c44 deep indigo outline
KEYLINE = (255, 253, 244)  # #fffdf4 cream keyline
RIM = (100, 117, 158)      # #64759e thin rim inside the keyline
TOP, BOTTOM = (255, 226, 122), (255, 159, 67)  # #FFE27A -> #FF9F43 face gradient
GLINT = (255, 250, 216)
# Outward radii from the glyph edge in frame pixels (same layering as the M2.8d logo).
OUTER, KEY, RIM_R, FACE = 13.0, 8.4, 4.4, 1.4  # FACE slightly bolds the strokes
ROUND = 1.2  # blur-and-threshold radius that softens the font's sharp corners (rounder, cuter)
OUTER_ROUND = 3.0  # rounds the outer indigo outline's corners (soft, sticker-like silhouette)
SHADOW_DY = 4
GAP = 2 * OUTER - 16         # rotated neighbours overlap their outlines slightly
# Bouncy layout: per-glyph vertical offset (px, + is down), tilt (degrees, + is counter-clockwise), scale.
STAGGER = (-10, 8, -8, 10)
TILT = (9, -7, 6, -8)
SCALE = (1.0, 1.0, 1.0, 0.93)  # 团's square frame reads heavy at full size
CLOUDS = [(0, 0, 52, 28), (508, 130, 48, 27)]  # same boxes as the previous logo


def font_at(size):
    return ImageFont.truetype(str(FONT), size)


def glyph_tile(ch, size, radius):
    """One glyph (plus its stroke) on its own tile, rotated by its tilt, with its centre offset."""
    font = font_at(size)
    pad = round((radius + 4) * SS)
    box = font.getbbox(ch, stroke_width=round(radius * SS))
    tile = Image.new("L", (box[2] - box[0] + 2 * pad, box[3] - box[1] + 2 * pad), 0)
    ImageDraw.Draw(tile).text((pad - box[0], pad - box[1]), ch, font=font, fill=255,
                              stroke_width=round(radius * SS), stroke_fill=255)
    return tile


def placed(size):
    """Centres of each glyph in supersampled px, laid out left to right with a uniform gap."""
    sizes = [round(size * k) for k in SCALE]
    widths = []
    for ch, s in zip(TEXT, sizes):
        b = font_at(s).getbbox(ch)
        widths.append(b[2] - b[0])
    total = sum(widths) + GAP * SS * (len(TEXT) - 1)
    x = (W * SS - total) / 2
    centres = []
    for w, dy in zip(widths, STAGGER):
        centres.append((x + w / 2, (H - SHADOW_DY) * SS / 2 + dy * SS))
        x += w + GAP * SS
    return sizes, centres


def glyph_mask(size, radius):
    mask = Image.new("L", (W * SS, H * SS), 0)
    sizes, centres = placed(size)
    for ch, s, (cx, cy), tilt in zip(TEXT, sizes, centres, TILT):
        # Centre on the bare glyph's ink box so every stroke radius rotates about the same point.
        font = font_at(s)
        b = font.getbbox(ch)
        tile = glyph_tile(ch, s, radius)
        pad = round((radius + 4) * SS)
        sb = font.getbbox(ch, stroke_width=round(radius * SS))
        gx = pad - sb[0] + (b[0] + b[2]) / 2  # glyph centre inside the tile
        gy = pad - sb[1] + (b[1] + b[3]) / 2
        rot = tile.rotate(tilt, resample=Image.Resampling.BICUBIC, expand=False, center=(gx, gy))
        mask = union(mask, _at(rot, round(cx - gx), round(cy - gy)))
    return mask


def _at(tile, x, y):
    canvas = Image.new("L", (W * SS, H * SS), 0)
    canvas.paste(tile, (x, y))
    return canvas


def fit():
    """Largest size whose outlined, shadowed, tilted word fits the 560x160 frame with a little air."""
    best = None
    for size in range(300, 700, 8):
        bounds = glyph_mask(size, OUTER).getbbox()
        if bounds[0] >= 7 * SS and bounds[2] <= (W - 7) * SS and bounds[1] >= 4 * SS \
                and bounds[3] + SHADOW_DY * SS <= (H - 4) * SS:
            best = size
        elif best:
            break
    return best


def rounded(mask, radius=ROUND):
    """Round convex corners and fill hairline notches; deterministic for a given Pillow build."""
    return mask.filter(ImageFilter.GaussianBlur(radius * SS)).point(lambda v: 255 if v >= 128 else 0)


def holes(mask):
    """Enclosed counters of a mask (pixels not reachable from the frame border)."""
    outside = mask.point(lambda v: 0 if v >= 128 else 255)
    ImageDraw.floodfill(outside, (0, 0), 128)
    return outside.point(lambda v: 255 if v == 255 else 0)


def union(a, b):
    return Image.composite(Image.new("L", a.size, 255), a, b)


def minus(a, b):
    return Image.composite(Image.new("L", a.size, 0), a, b)


def solid(color, mask):
    layer = Image.new("RGBA", mask.size, (*color, 255))
    layer.putalpha(mask)
    return layer


def face_layer(mask):
    bounds = mask.getbbox()
    top, bottom = bounds[1], bounds[3] - 1
    column = Image.new("RGBA", (1, mask.height))
    for y in range(mask.height):
        t = max(0.0, min(1.0, (y - top) / (bottom - top)))
        base = [a + (b - a) * t for a, b in zip(TOP, BOTTOM)]
        glint = 0.5 * math.exp(-((t - 0.18) / 0.025) ** 2)
        column.putpixel((0, y), tuple(round(a * (1 - glint) + b * glint) for a, b in zip(base, GLINT)) + (255,))
    layer = column.resize(mask.size, Image.Resampling.NEAREST)
    layer.putalpha(mask)
    return layer


def render_logo():
    """Indigo outline with dark counters; cream keyline and rim only around the outside of each glyph;
    gradient face is the real (slightly rounded) glyph, so counters stay open and readable."""
    size = fit()
    big = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0))
    glyph = glyph_mask(size, 0)
    counters = holes(glyph)
    outer = rounded(glyph_mask(size, OUTER), OUTER_ROUND)
    outer = union(outer, holes(outer))
    shadow = Image.new("L", outer.size, 0)
    shadow.paste(outer, (0, SHADOW_DY * SS))
    layers = ((INK, shadow), (INK, outer), (KEYLINE, minus(glyph_mask(size, KEY), counters)),
              (RIM, minus(glyph_mask(size, RIM_R), counters)))
    for color, mask in layers:
        big.alpha_composite(solid(color, mask))
    big.alpha_composite(face_layer(minus(rounded(glyph_mask(size, FACE)), counters)))
    logo = big.resize((W, H), Image.Resampling.LANCZOS)
    cloud = Image.open(CLOUD).convert("RGBA")
    for x, y, w, h in CLOUDS:
        logo.alpha_composite(cloud.resize((w, h), Image.Resampling.LANCZOS), (x, y))
    return logo, size


def atlas_with(logo):
    rect = json.loads(ATLAS_JSON.read_text())["frames"]["ui_logo"]["rect"]
    assert (rect["w"], rect["h"]) == (W, H), "ui_logo frame size changed"
    atlas = Image.open(ATLAS)
    assert atlas.mode == "RGBA"
    before = atlas.tobytes()
    atlas = atlas.copy()
    atlas.paste(logo, (rect["x"], rect["y"]))  # replaces RGBA in the rectangle only
    after = atlas.tobytes()
    stride = atlas.width * 4
    for y in range(atlas.height):
        row = y * stride
        if rect["y"] <= y < rect["y"] + rect["h"]:
            left, right = row + rect["x"] * 4, row + (rect["x"] + rect["w"]) * 4
            assert before[row:left] == after[row:left] and before[right:row + stride] == after[right:row + stride]
        else:
            assert before[row:row + stride] == after[row:row + stride]
    return atlas


def png_bytes(image):
    out = io.BytesIO()
    image.save(out, format="PNG", optimize=True)
    return out.getvalue()


def share_images(logo):
    background = Image.open(SHARE_BG).convert("RGB")
    results = []
    for installed, _art, crop, (ox, oy), scale, budget in SHARES:
        # The old share images were this clean background plus the old logo, so starting from the clean
        # background (not the old JPEG) keeps every non-logo pixel the same picture and stays reproducible.
        current = background.crop(crop)
        w, h = round(W * scale), round(H * scale)
        box = (ox, oy, ox + w, oy + h)
        patch = current.crop(box).convert("RGBA")
        patch.alpha_composite(logo.resize((w, h), Image.Resampling.LANCZOS))
        current.paste(patch.convert("RGB"), box[:2])
        for quality in range(92, 70, -2):
            out = io.BytesIO()
            current.save(out, format="JPEG", quality=quality, optimize=True, progressive=False, subsampling=0)
            if out.tell() <= budget:
                break
        results.append((installed, out.getvalue(), box, quality))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if committed files differ from a fresh render")
    args = parser.parse_args()
    assert hashlib.sha256(FONT.read_bytes()).hexdigest() == FONT_SHA256, "unexpected font file"
    logo, size = render_logo()
    atlas = png_bytes(atlas_with(logo))
    shares = share_images(logo)
    outputs = [(ATLAS, atlas)] + [(ROOT / path, data) for path, data, _, _ in shares] \
        + [(ROOT / art, data) for (_, art, *_), (_, data, _, _) in zip(SHARES, shares)]
    if args.check:
        stale = [str(path.relative_to(ROOT)) for path, data in outputs if path.read_bytes() != data]
        assert not stale, f"out of date: {stale}"
        print("logo and share images match a fresh render")
        return
    for path, data in outputs:
        path.write_bytes(data)
    print(f"font size {size / SS:.1f} px; atlas_ui.png {len(atlas):,} B")
    for path, data, box, quality in shares:
        print(f"{path}: {len(data):,} B, logo box {box}, JPEG q{quality}")


if __name__ == "__main__":
    main()
