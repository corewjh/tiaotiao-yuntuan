"""Pack the M3.2 ImageGen sources and the reused HUD and BGM into subpkg_side2."""
import json
from pathlib import Path
from shutil import copyfile

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "art/source"
MINIGAME = ROOT / "minigame"
PACKAGE = MINIGAME / "subpkg_side2"


def sprite(source, size, visible_size):
    alpha = source.getchannel("A")
    bounds = alpha.point(lambda value: 255 if value > 64 else 0).getbbox()
    if bounds is None:
        raise ValueError("Sprite area has no opaque pixels")
    source.putalpha(alpha.point(lambda value: value if value > 12 else 0))
    source = source.crop(bounds)
    source.thumbnail(visible_size, Image.Resampling.LANCZOS)
    frame = Image.new("RGBA", size)
    frame.paste(source, ((frame.width - source.width) // 2, (frame.height - source.height) // 2))
    return frame


def pack():
    sky = Image.open(SOURCE / "side2_flip_sky.png").convert("RGB")
    ImageOps.fit(sky, (768, 1024), Image.Resampling.LANCZOS).save(
        PACKAGE / "bg_flip_sky.jpg", quality=86, optimize=True
    )

    atlas = Image.new("RGBA", (720, 410))
    frames = {}

    def add(name, image, x, y, anchor):
        atlas.paste(image, (x, y))
        frames[name] = {
            "rect": {"x": x, "y": y, "w": image.width, "h": image.height},
            "anchor": {"x": anchor[0], "y": anchor[1]},
        }

    sheet = Image.open(SOURCE / "side2_flip_beast.png").convert("RGBA")
    half_w, half_h = sheet.width // 2, sheet.height // 2
    for index, pose in enumerate(("idle", "attack", "hurt", "shot")):
        x, y = index % 2 * half_w, index // 2 * half_h
        cell = sheet.crop((x, y, x + half_w, y + half_h))
        if pose == "shot":
            add("boss_shot_flip_cloud_0", sprite(cell, (128, 108), (124, 96)), 590, 228, (64, 54))
        else:
            body = sprite(cell, (236, 224), (230, 212))
            add(f"boss_flip_beast_{pose}", body, 2 + index * 239, 2, (118, 112))

    cloud = Image.open(SOURCE / "side2_flip_cloud.png").convert("RGBA")
    down = ImageOps.flip(sprite(cloud, (144, 48), (144, 48)))
    add("plat_flip", down, 432, 286, (72, 0))

    shared = MINIGAME / "subpkg_boss/atlas_boss_shared"
    shared_image = Image.open(shared.with_suffix(".png")).convert("RGBA")
    source_frames = json.loads(shared.with_suffix(".json").read_text())["frames"]
    for key, left, top in (("track", 2, 229), ("fill", 2, 357), ("icon", 432, 229)):
        data = source_frames[f"ui_boss_hp_{key}"]
        x, y, w, h = (data["rect"][axis] for axis in ("x", "y", "w", "h"))
        icon = shared_image.crop((x, y, x + w, y + h))
        add(f"ui_side2_boss_hp_{key}", icon, left, top, (data["anchor"]["x"], data["anchor"]["y"]))

    name = "atlas_boss_flip_beast"
    atlas.save(PACKAGE / f"{name}.png", optimize=True)
    metadata = {"image": f"{name}.png", "size": list(atlas.size), "frames": frames}
    (PACKAGE / f"{name}.json").write_text(json.dumps(metadata, separators=(",", ":")) + "\n")
    copyfile(MINIGAME / "subpkg_bgm/bgm_night.mp3", PACKAGE / "bgm_flip.mp3")


if __name__ == "__main__":
    pack()
