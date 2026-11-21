"""Pack M3.1 ImageGen sources from art/source into the weather subpackage."""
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


def crop_alpha(image):
    visible = image.getchannel("A").point(lambda alpha: 255 if alpha > 18 else 0)
    return image.crop(visible.getbbox())


def pack_boss():
    sheet = Image.open(SOURCE / "side1_playtest_father.png").convert("RGBA")
    cell_w, cell_h = 276, 240
    atlas = Image.new("RGBA", (3 * cell_w, 420))
    frames = {}

    def pack(name, image, x, y, anchor):
        atlas.paste(image, (x, y))
        frames[name] = {"rect": {"x": x, "y": y, "w": image.width, "h": image.height}, "anchor": anchor}

    def centered(image, width, height, max_size):
        sprite = crop_alpha(image)
        sprite.thumbnail(max_size, Image.Resampling.LANCZOS)
        cell = Image.new("RGBA", (width, height))
        cell.paste(sprite, ((width - sprite.width) // 2, (height - sprite.height) // 2))
        return cell

    for index, pose in enumerate(("idle", "attack", "hurt")):
        left = round(index * sheet.width / 3)
        right = round((index + 1) * sheet.width / 3)
        cell = centered(sheet.crop((left, 0, right, sheet.height)), cell_w, cell_h, (252, 228))
        pack(f"boss_thunder_cloud_{pose}", cell, cell_w * index, 0, {"x": 162, "y": 187})

    for index, (kind, source) in enumerate((("raindrop", "drop"), ("whirlwind", "vortex"))):
        art = Image.open(SOURCE / f"side1_playtest_{source}.png").convert("RGBA")
        pack(f"boss_shot_{kind}_0", centered(art, 112, 112, (102, 102)),
             418 + 114 * index, 291, {"x": 56, "y": 56})

    # Repack the original HUD pixels and anchors so the shared renderer works from this subpackage alone.
    shared_path = ROOT / "minigame/subpkg_boss/atlas_boss_shared"
    shared = Image.open(shared_path.with_suffix(".png")).convert("RGBA")
    entries = json.loads(shared_path.with_suffix(".json").read_text())["frames"]
    for name, x, y in (("track", 0, 242), ("fill", 418, 242), ("icon", 0, 370)):
        key = f"ui_boss_hp_{name}"
        frame = entries[key]
        rect = frame["rect"]
        crop = shared.crop((rect["x"], rect["y"], rect["x"] + rect["w"], rect["y"] + rect["h"]))
        pack(key, crop, x, y, frame["anchor"])

    filename = "atlas_boss_thunder_cloud"
    atlas.save(PACKAGE / f"{filename}.png", optimize=True)
    metadata = {"image": f"{filename}.png", "size": list(atlas.size), "frames": frames}
    (PACKAGE / f"{filename}.json").write_text(json.dumps(metadata, indent=2) + "\n")


def pack_skies():
    for source, output in (
        ("rainSky", "bg_weather_sky.jpg"),
        ("sunSky", "bg_weather_sun.jpg"),
        ("stormSky", "bg_weather_storm.jpg"),
    ):
        art = Image.open(SOURCE / f"side1_playtest_{source}.png").convert("RGB")
        sky = ImageOps.fit(art, (768, 1024), Image.Resampling.LANCZOS)
        sky.save(PACKAGE / output, quality=88, optimize=True, progressive=False)


if __name__ == "__main__":
    commands = {"thin": pack_thin, "boss": pack_boss, "skies": pack_skies}
    commands[sys.argv[1]]()
