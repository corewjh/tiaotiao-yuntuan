"""Pack the two M3.1 ImageGen sources from art/source into the weather subpackage."""
import json
from pathlib import Path
import sys

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "art/source"
PACKAGE = ROOT / "minigame/subpkg_side1"

def pack_thin():
    source = Image.open(SOURCE / "side1_playtest_thin.png").convert("RGBA")
    visible = source.getchannel("A").point(lambda alpha: 255 if alpha > 18 else 0)
    cloud = source.crop(visible.getbbox()).resize((144, 32), Image.Resampling.LANCZOS)
    cloud.putalpha(cloud.getchannel("A").point(lambda alpha: round(alpha * 0.85)))
    frame = Image.new("RGBA", (144, 56))
    frame.alpha_composite(cloud)
    frame.save(PACKAGE / "plat_thin.png", optimize=True)


def main():
    sky = ImageOps.fit(
        Image.open(SOURCE / "side1_sky.png").convert("RGB"),
        (768, 1024), Image.Resampling.LANCZOS,
    )
    sky.save(PACKAGE / "bg_weather_sky.jpg", quality=88, optimize=True, progressive=False)

    sheet = Image.open(SOURCE / "side1_thunder_cloud.png").convert("RGBA")
    cell_w, cell_h = 204, 156
    atlas = Image.new("RGBA", (3 * cell_w, cell_h))
    frames = {}
    for index, pose in enumerate(("idle", "attack", "hurt")):
        left, right = (round(index * sheet.width / 3), round((index + 1) * sheet.width / 3))
        cell = sheet.crop((left, 0, right, sheet.height))
        visible = cell.getchannel("A").point(lambda alpha: 255 if alpha > 18 else 0)
        cell = cell.crop(visible.getbbox())
        cell.thumbnail((184, 132), Image.Resampling.LANCZOS)
        x = index * cell_w
        atlas.alpha_composite(cell, (x + (cell_w - cell.width) // 2, (cell_h - cell.height) // 2))
        frames[f"boss_thunder_cloud_{pose}"] = {
            "rect": {"x": x, "y": 0, "w": cell_w, "h": cell_h},
            "anchor": {"x": 126, "y": 145},
        }
    filename = "atlas_boss_thunder_cloud"
    atlas.save(PACKAGE / f"{filename}.png", optimize=True)
    metadata = {"image": f"{filename}.png", "size": list(atlas.size), "frames": frames}
    (PACKAGE / f"{filename}.json").write_text(json.dumps(metadata, indent=2) + "\n")

    # Asset contact sheet at one-half scale, outside the shipped packages.
    preview = ImageOps.fit(sky, (384, 512))
    contact = Image.new("RGB", (724, 536), "#dce8fd")
    contact.paste(preview, (12, 12))
    preview_atlas = atlas.resize((306, 78), Image.Resampling.LANCZOS)
    contact.paste(preview_atlas, (406, 224), preview_atlas)
    contact.save(ROOT / "art/contact_sheet_m3.1.jpg", quality=90, optimize=True)


if __name__ == "__main__":
    if sys.argv[1:] == ["thin"]:
        pack_thin()
    else:
        main()
