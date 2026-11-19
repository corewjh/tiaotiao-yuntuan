#!/usr/bin/env python3
"""Pack only M2.8c assets. Pillow + imagequant; never opens old atlases for writing.

Inputs: art/source/m2.8c/{cheer_0..3_sheet,ribbon}.png from built-in image_gen.
Pass the full OFL ZCOOLKuaiLe-Regular.ttf as argv[1] (UI subset lacks the new glyphs).
Prompts and references: art/prompts_m2.8c.json. Raw inputs/review sheet stay outside main.
"""
import json
import sys
from pathlib import Path

from imagequant import quantize_pil_image
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "art/source/m2.8c"
OUTPUT = ROOT / "minigame/assets"


def trim(image):
    image = image.convert("RGBA")
    image.putalpha(image.getchannel("A").point(lambda a: a if a >= 8 else 0))
    return image.crop(image.getbbox())


def title(label, font_path):
    # Same OFL font and centered glyph rendering as process_assets.text_sprite.
    scale = 3
    size = (360 * scale, 110 * scale)
    font = ImageFont.truetype(font_path, 90 * scale)
    box = font.getbbox(label)
    at = ((size[0] - box[0] - box[2]) / 2, (size[1] - box[1] - box[3]) / 2)
    stroke = Image.new("RGBA", size)
    ImageDraw.Draw(stroke).text(at, label, font=font, fill="#171c44",
                               stroke_width=5 * scale, stroke_fill="#171c44")
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).text(at, label, font=font, fill=255)
    gradient = Image.new("RGBA", size)
    draw = ImageDraw.Draw(gradient)
    for y in range(size[1]):
        t = max(0, min(1, (y / scale - 24) / 70))
        draw.line((0, y, size[0], y), fill=(255, round(255 - 43 * t), round(255 - 163 * t), 255))
    stroke.alpha_composite(Image.composite(gradient, Image.new("RGBA", size), mask))
    return stroke.resize((360, 110), Image.Resampling.LANCZOS)


def main():
    frames = {}
    for character in range(4):
        sheet = Image.open(SOURCE / f"cheer_{character}_sheet.png").convert("RGBA")
        cw, ch = sheet.width // 2, sheet.height // 2
        for pose in range(4):
            x, y = pose % 2 * cw, pose // 2 * ch
            content = trim(sheet.crop((x, y, x + cw, y + ch)))
            content.thumbnail((184, 170), Image.Resampling.LANCZOS)
            frame = Image.new("RGBA", (200, 200))
            frame.alpha_composite(content, ((200 - content.width) // 2, 188 - content.height))
            frames[f"cheer_{character}_{pose}"] = (frame, (100, 188))
    ribbon = trim(Image.open(SOURCE / "ribbon.png")).resize((552, 132), Image.Resampling.LANCZOS)
    frame = Image.new("RGBA", (560, 140))
    frame.alpha_composite(ribbon, (4, 4))
    frames["fx_ribbon"] = (frame, (280, 70))
    for name, label in (("txt_summit", "登顶！"), ("txt_defeat", "击败！")):
        frames[name] = (title(label, sys.argv[1]), (180, 55))

    atlas = Image.new("RGBA", (1024, 1074))
    meta = {"image": "atlas_fx.png", "size": list(atlas.size), "frames": {}}
    for i, (name, (frame, anchor)) in enumerate(frames.items()):
        x, y = (2 + i % 4 * 204, 2 + i // 4 * 204) if i < 16 else (2, 818)
        if i >= 17:
            x, y = 2 + (i - 17) * 364, 962
        atlas.alpha_composite(frame, (x, y))
        meta["frames"][name] = {"rect": {"x": x, "y": y, "w": frame.width, "h": frame.height},
                                "anchor": {"x": anchor[0], "y": anchor[1]}}
    packed = quantize_pil_image(atlas, max_colors=64, dithering_level=0)
    assert packed.mode == "P"
    packed.save(OUTPUT / "atlas_fx.png", optimize=True)
    (OUTPUT / "atlas_fx.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    assert (OUTPUT / "atlas_fx.png").stat().st_size <= 160_000
    # Asset review only, not a running-game preview or screenshot.
    review = Image.new("RGBA", atlas.size, "#e1edf6")
    review.alpha_composite(packed.convert("RGBA"))
    review.convert("RGB").save(SOURCE / "contact_sheet.png")
    for name, (frame, _) in frames.items():
        if name.startswith("cheer_"):
            assert frame.getbbox()[3] == 188, name
    print(f"atlas_fx.png: {(OUTPUT / 'atlas_fx.png').stat().st_size:,} bytes, 19 frames, indexed PNG")


if __name__ == "__main__":
    main()
