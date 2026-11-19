#!/usr/bin/env python3
"""M2.8d: recolor the existing logo's white face; preserve all other RGBA pixels.

Requires Pillow + resvg-py, also used by process_assets. Run from any directory:
  python tools/recolor_ui_logo.py [--input atlas.png] [--output atlas.png]
The original logo fixture makes repeated runs identical. The unchanged SVG is
used only as a coverage mask of its existing face, never to redraw the output.
"""
import argparse
import copy
import json
import math
from io import BytesIO
from pathlib import Path
from xml.etree import ElementTree as ET

from PIL import Image
from resvg_py import svg_to_bytes

ROOT = Path(__file__).resolve().parents[1]
ASSET = ROOT / "minigame/assets/atlas_ui.png"
FIXTURES = ROOT / "tests/fixtures"
NS = "http://www.w3.org/2000/svg"


def face_mask(size):
    ET.register_namespace("", NS)
    source = ET.parse(ROOT / "art/ui_logo.svg").getroot()
    root = ET.Element(f"{{{NS}}}svg", {key: source.attrib[key] for key in ("width", "height", "viewBox")})
    root.append(copy.deepcopy(source.find(f"{{{NS}}}defs")))
    original = source.find(f"{{{NS}}}g")
    group = ET.SubElement(root, f"{{{NS}}}g", {
        "transform": original.attrib["transform"], "stroke-linejoin": "round", "stroke-linecap": "round"})
    ET.SubElement(group, f"{{{NS}}}use", {
        "href": "#wordmark", "fill": "#ffffff", "stroke": "#ffffff", "stroke-width": "4.8"})
    pixels = svg_to_bytes(svg_string=ET.tostring(root, encoding="unicode"), skip_system_fonts=True)
    return Image.open(BytesIO(pixels)).convert("RGBA").resize(size, Image.Resampling.LANCZOS).getchannel("A")


def recolor(original, mask, cloud_boxes):
    result = original.copy()
    source, target, coverage = original.load(), result.load(), mask.load()
    bounds = mask.getbbox()
    top, bottom = bounds[1], bounds[3] - 1
    changed = 0
    for y in range(original.height):
        t = max(0, min(1, (y - top) / (bottom - top)))
        # TODO(verify): [本作] gold #FFE27A -> orange #FF9F43, with a soft upper glint.
        gradient = (255, 226 + (159 - 226) * t, 122 + (67 - 122) * t)
        glint = 0.5 * math.exp(-((t - 0.18) / 0.025) ** 2)
        color = tuple(a * (1 - glint) + b * glint for a, b in zip(gradient, (255, 250, 216)))
        for x in range(original.width):
            if any(cx <= x < cx + cw and cy <= y < cy + ch for cx, cy, cw, ch in cloud_boxes):
                continue
            r, g, b, a = source[x, y]
            # Preserve deep indigo, pale blue rim, outer white keyline and every alpha value.
            if not a or min(r, g, b) < 180 or max(r, g, b) - min(r, g, b) > 45:
                continue
            mix = coverage[x, y] / 255
            if not mix:
                continue
            rgb = tuple(round(v * (1 - mix) + c * mix) for v, c in zip((r, g, b), color))
            target[x, y] = (*rgb, a)
            changed += rgb != (r, g, b)
    return result, changed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=ASSET)
    parser.add_argument("--output", type=Path, default=ASSET)
    args = parser.parse_args()
    facts = json.loads((FIXTURES / "ui_logo_m28d_baseline.json").read_text())
    metadata = json.loads((ROOT / "minigame/assets/atlas_ui.json").read_text())
    rect = metadata["frames"]["ui_logo"]["rect"]
    assert rect == facts["logo"], "Logo frame geometry changed"
    atlas = Image.open(args.input)
    assert atlas.mode == facts["mode"] == "RGBA", "Preserve the original PNG mode"
    assert list(atlas.size) == facts["size"], "Preserve atlas dimensions"
    before = atlas.tobytes()
    original = Image.open(FIXTURES / "ui_logo_m28d_before.png").convert("RGBA")
    assert original.size == (rect["w"], rect["h"])
    logo, changed = recolor(original, face_mask(original.size), facts["cloud_boxes"])
    atlas.paste(logo, (rect["x"], rect["y"]))
    after = atlas.tobytes()
    stride = atlas.width * 4
    for y in range(atlas.height):
        row = y * stride
        if rect["y"] <= y < rect["y"] + rect["h"]:
            left, right = row + rect["x"] * 4, row + (rect["x"] + rect["w"]) * 4
            assert before[row:left] == after[row:left] and before[right:row + stride] == after[right:row + stride]
        else:
            assert before[row:row + stride] == after[row:row + stride]
    atlas.save(args.output, optimize=True)
    assert args.output.stat().st_size - facts["bytes"] <= 30_000, "PNG growth exceeds 30 KB"
    check = Image.open(args.output)
    assert check.mode == atlas.mode and check.tobytes() == after, "PNG encoding changed pixels or mode"
    print(f"Recolored {changed:,} face pixels; {args.output.stat().st_size:,} bytes "
          f"({args.output.stat().st_size - facts['bytes']:+,}); other atlas pixels and alpha preserved")


if __name__ == "__main__":
    main()
