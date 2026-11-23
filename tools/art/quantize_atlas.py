#!/usr/bin/env python3
"""M2.13 §2: Palette-quantize eligible RGBA PNG atlases (256 colors, preserving alpha).

Dependencies:
  - Python 3 + Pillow (e.g., python3 -m venv /tmp/m213 && /tmp/m213/bin/pip install pillow)

Usage:
  /tmp/m213/bin/python3 tools/art/quantize_atlas.py          # quantize and replace passing files
  /tmp/m213/bin/python3 tools/art/quantize_atlas.py --dry-run # measure only, do not write

Thresholds (DEV_SPEC M2.13 §2):
  - Mean absolute RGBA error <= 1.5
  - Fraction of pixels with any single-channel |diff| > 24 <= 0.5%
  - Output file size strictly smaller than original
  - Dimensions and atlas JSON coordinates are never modified.

Skipped intentionally (locked pixel-for-pixel by existing tests):
  - minigame/assets/atlas_ui.png (tests/fxAssets.test.ts, tests/logoTypeset.test.ts)
  - minigame/subpkg_side3/fx3_*.png (tests/side3Fx.test.ts)
"""
from __future__ import annotations

import argparse
import os
import sys
import tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]

TARGETS = [
    "minigame/subpkg_side1/atlas_boss_thunder_cloud.png",
    "minigame/subpkg_side2/atlas_boss_flip_beast.png",
    "minigame/subpkg_side3/atlas_boss_ring_beast.png",
]

MAX_MAE = 1.5
MAX_OUTLIER_PCT = 0.5
OUTLIER_CHANNEL_DIFF = 24


def clean_transparent_rgb(raw: bytes) -> bytes:
    """Zero RGB on fully transparent (alpha == 0) pixels so invisible garbage RGB does not waste palette slots."""
    buf = bytearray(raw)
    for i in range(0, len(buf), 4):
        if buf[i + 3] == 0:
            buf[i] = 0
            buf[i + 1] = 0
            buf[i + 2] = 0
    return bytes(buf)


def rgba_metrics(orig_bytes: bytes, quant_bytes: bytes, n_pixels: int) -> tuple[float, float]:
    total_abs = 0
    outliers = 0
    for i in range(0, n_pixels * 4, 4):
        dr = abs(orig_bytes[i] - quant_bytes[i])
        dg = abs(orig_bytes[i + 1] - quant_bytes[i + 1])
        db = abs(orig_bytes[i + 2] - quant_bytes[i + 2])
        da = abs(orig_bytes[i + 3] - quant_bytes[i + 3])
        total_abs += dr + dg + db + da
        if dr > OUTLIER_CHANNEL_DIFF or dg > OUTLIER_CHANNEL_DIFF or db > OUTLIER_CHANNEL_DIFF or da > OUTLIER_CHANNEL_DIFF:
            outliers += 1
    mae = total_abs / (n_pixels * 4)
    outlier_pct = (outliers * 100.0) / n_pixels
    return mae, outlier_pct


def quantize_file(path: Path, dry_run: bool) -> dict[str, object]:
    before_bytes = path.stat().st_size
    with Image.open(path) as src:
        mode = src.mode
        size = src.size
        rgba = src.convert("RGBA")

    if mode == "P":
        return {
            "path": path,
            "before": before_bytes,
            "after": before_bytes,
            "mae": 0.0,
            "outlier_pct": 0.0,
            "action": "skip (already palette)",
        }

    orig_raw = clean_transparent_rgb(rgba.tobytes())
    clean_rgba = Image.frombytes("RGBA", size, orig_raw)
    n_pixels = size[0] * size[1]

    # Try FASTOCTREE without dithering first (cleaner flat cel-shaded sprites), then with Floyd-Steinberg if needed.
    candidates: list[tuple[float, float, int, bytes, str]] = []
    with tempfile.TemporaryDirectory() as td:
        for dither_name, dither in (("none", Image.Dither.NONE), ("fs", Image.Dither.FLOYDSTEINBERG)):
            q = clean_rgba.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=dither)
            tmp = Path(td) / f"out_{dither_name}.png"
            q.save(tmp, format="PNG", optimize=True)
            with Image.open(tmp) as reloaded:
                assert reloaded.size == size, f"size mismatch for {path}"
                q_raw = clean_transparent_rgb(reloaded.convert("RGBA").tobytes())
            mae, outlier_pct = rgba_metrics(orig_raw, q_raw, n_pixels)
            data = tmp.read_bytes()
            candidates.append((mae, outlier_pct, len(data), data, dither_name))

    # Prefer the candidate passing thresholds with smallest MAE (tie-break: smallest bytes).
    passing = [c for c in candidates if c[0] <= MAX_MAE and c[1] <= MAX_OUTLIER_PCT and c[2] < before_bytes]
    if passing:
        best = min(passing, key=lambda c: (c[0], c[2]))
        mae, outlier_pct, after_bytes, data, dither_name = best
        if not dry_run:
            tmp_out = path.with_suffix(".png.tmp")
            tmp_out.write_bytes(data)
            os.replace(tmp_out, path)
        return {
            "path": path,
            "before": before_bytes,
            "after": after_bytes,
            "mae": mae,
            "outlier_pct": outlier_pct,
            "action": f"replaced (FASTOCTREE/{dither_name})" if not dry_run else f"pass (FASTOCTREE/{dither_name})",
        }

    best = min(candidates, key=lambda c: (c[0], c[1]))
    mae, outlier_pct, after_bytes, _data, dither_name = best
    return {
        "path": path,
        "before": before_bytes,
        "after": before_bytes,
        "candidate_after": after_bytes,
        "mae": mae,
        "outlier_pct": outlier_pct,
        "action": f"kept original (best {dither_name}: mae={mae:.3f}, >24={outlier_pct:.3f}%, {after_bytes} B)",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Quantize eligible RGBA PNG atlases.")
    parser.add_argument("--dry-run", action="store_true", help="Report metrics without modifying files.")
    parser.add_argument("files", nargs="*", help="Optional explicit PNG paths relative to repo root.")
    args = parser.parse_args()

    rel_paths = args.files if args.files else TARGETS
    total_before = 0
    total_after = 0
    print(f"{'File':54s} {'Before':>10s} {'After':>10s} {'Delta':>10s} {'MAE':>7s} {'>24(%)':>8s}  Status")
    for rel in rel_paths:
        p = (ROOT / rel).resolve()
        if not p.is_file():
            print(f"error: missing file {rel}", file=sys.stderr)
            return 1
        res = quantize_file(p, dry_run=args.dry_run)
        before = int(res["before"])  # type: ignore[arg-type]
        after = int(res["after"])  # type: ignore[arg-type]
        mae = float(res["mae"])  # type: ignore[arg-type]
        outlier = float(res["outlier_pct"])  # type: ignore[arg-type]
        total_before += before
        total_after += after
        print(f"{rel:54s} {before:10d} {after:10d} {after - before:+10d} {mae:7.3f} {outlier:7.3f}%  {res['action']}")
    print(f"{'TOTAL':54s} {total_before:10d} {total_after:10d} {total_after - total_before:+10d}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
