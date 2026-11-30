#!/usr/bin/env python3
"""
M3.10 Block 79: Offline-synthesize character death SFX (sfx_death_0..3.mp3)
from Cloud Song instrument samples (minigame/subpkg_side4/samples*).

Output:
  minigame/subpkg_sfx/sfx_death_0.mp3  (0 小白团: music box n79->n76->n72->n67, 90 ms)
  minigame/subpkg_sfx/sfx_death_1.mp3  (1 粉粉团: harp      n81->n77->n74->n69, 80 ms)
  minigame/subpkg_sfx/sfx_death_2.mp3  (2 懒懒团: marimba   n72->n69->n65->n60, 150 ms)
  minigame/subpkg_sfx/sfx_death_3.mp3  (3 蛋蛋团: marimba   n84->n79->n76->n72 + music box n60, 70 ms)

All parameters TODO(verify): mono 44.1 kHz, 96 kbps MP3, 0.7-1.1 s, peak matched to
minigame/audio/sfx_death.mp3 within +/- 1 dB. Uses Python stdlib + ffmpeg only.
"""

from __future__ import annotations

import array
import math
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SAMPLES_ROOT = ROOT / "minigame" / "subpkg_side4"
REF_DEATH_MP3 = ROOT / "minigame" / "audio" / "sfx_death.mp3"
OUT_DIR = ROOT / "minigame" / "subpkg_sfx"

SAMPLE_RATE = 44100
BITRATE = "96k"

# Each cue: (char_id, name, total_sec, fade_out_sec, [(sample_dir, midi, offset_ms, gain), ...])
# All timings & gains TODO(verify) per docs/DEV_SPEC.md M3.10 Block 79.
DEATH_SPECS = [
    (
        0,
        "小白团",
        0.95,
        0.16,
        [
            ("samples", 79, 0, 1.00),
            ("samples", 76, 90, 0.96),
            ("samples", 72, 180, 0.92),
            ("samples", 67, 270, 1.00),
        ],
    ),
    (
        1,
        "粉粉团",
        0.96,
        0.18,
        [
            ("samples_harp", 81, 0, 1.00),
            ("samples_harp", 77, 80, 0.96),
            ("samples_harp", 74, 160, 0.94),
            ("samples_harp", 69, 240, 1.00),
        ],
    ),
    (
        2,
        "懒懒团",
        0.95,
        0.14,
        [
            ("samples_marimba", 72, 0, 1.00),
            ("samples_marimba", 69, 150, 0.96),
            ("samples_marimba", 65, 300, 0.92),
            ("samples_marimba", 60, 450, 1.00),
        ],
    ),
    (
        3,
        "蛋蛋团",
        0.92,
        0.15,
        [
            ("samples_marimba", 84, 0, 0.95),
            ("samples_marimba", 79, 70, 0.92),
            ("samples_marimba", 76, 140, 0.90),
            ("samples_marimba", 72, 210, 0.92),
            ("samples", 60, 280, 1.00),
        ],
    ),
]


def probe_audio(path: Path) -> tuple[float, float, float]:
    """Return (duration_sec, max_volume_db, mean_volume_db) via ffmpeg volumedetect."""
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=True,
    )
    err = proc.stderr
    m_dur = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", err)
    m_max = re.search(r"max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", err)
    m_mean = re.search(r"mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", err)
    if not (m_dur and m_max and m_mean):
        raise RuntimeError(f"Failed to parse ffmpeg probe for {path}:\n{err}")
    dur = int(m_dur.group(1)) * 3600 + int(m_dur.group(2)) * 60 + float(m_dur.group(3))
    return dur, float(m_max.group(1)), float(m_mean.group(1))


def decode_mono_f32(path: Path) -> list[float]:
    """Decode an MP3 to mono 44.1 kHz float32 PCM and trim leading MP3 encoder silence."""
    proc = subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-ac",
            "1",
            "-ar",
            str(SAMPLE_RATE),
            "-f",
            "f32le",
            "-",
        ],
        capture_output=True,
        check=True,
    )
    buf = array.array("f")
    buf.frombytes(proc.stdout)
    if sys.byteorder != "little":
        buf.byteswap()
    # Trim leading encoder delay silence (< -55 dB) while preserving clean attack
    thresh = 10.0 ** (-55.0 / 20.0)
    start = 0
    for i, s in enumerate(buf):
        if abs(s) >= thresh:
            start = max(0, i - 16)
            break
    return list(buf[start:])


def encode_mp3(samples: list[float], out_path: Path) -> None:
    """Encode mono 44.1 kHz float32 samples to 96 kbps CBR MP3."""
    buf = array.array("f", samples)
    if sys.byteorder != "little":
        buf.byteswap()
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-i",
            "-",
            "-ac",
            "1",
            "-ar",
            str(SAMPLE_RATE),
            "-c:a",
            "libmp3lame",
            "-b:a",
            BITRATE,
            "-write_xing",
            "0",
            str(out_path),
        ],
        input=buf.tobytes(),
        check=True,
    )


def mix_cue(total_sec: float, fade_out_sec: float, notes: list[tuple[str, int, int, float]], target_peak_db: float) -> list[float]:
    n_total = int(round(total_sec * SAMPLE_RATE))
    mix = [0.0] * n_total
    for folder, midi, offset_ms, gain in notes:
        sample_path = SAMPLES_ROOT / folder / f"n{midi}.mp3"
        if not sample_path.exists():
            raise FileNotFoundError(f"Missing sample: {sample_path}")
        pcm = decode_mono_f32(sample_path)
        start_idx = int(round(offset_ms * SAMPLE_RATE / 1000.0))
        end_idx = min(n_total, start_idx + len(pcm))
        for i in range(start_idx, end_idx):
            mix[i] += pcm[i - start_idx] * gain

    # Smooth cosine fade-out on the tail so there is no click at buffer end
    fade_samples = min(n_total, int(round(fade_out_sec * SAMPLE_RATE)))
    for i in range(fade_samples):
        idx = n_total - fade_samples + i
        t = i / max(1, fade_samples - 1)
        mix[idx] *= 0.5 * (1.0 + math.cos(math.pi * t))

    peak = max((abs(s) for s in mix), default=0.0)
    if peak <= 1e-9:
        raise RuntimeError("Rendered cue is silent")
    target_linear = 10.0 ** (target_peak_db / 20.0)
    scale = target_linear / peak
    return [max(-1.0, min(1.0, s * scale)) for s in mix]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ref_dur, ref_max, ref_mean = probe_audio(REF_DEATH_MP3)
    print(f"Reference {REF_DEATH_MP3.name}: duration={ref_dur:.2f}s, max={ref_max:.1f} dB, mean={ref_mean:.1f} dB")

    for char_id, label, total_sec, fade_sec, notes in DEATH_SPECS:
        out_path = OUT_DIR / f"sfx_death_{char_id}.mp3"
        # Two-pass peak alignment so post-MP3-encoding peak matches reference within <= 0.3 dB
        target_db = ref_max
        for _ in range(2):
            mixed = mix_cue(total_sec, fade_sec, notes, target_db)
            encode_mp3(mixed, out_path)
            dur, max_db, mean_db = probe_audio(out_path)
            err = max_db - ref_max
            if abs(err) <= 0.3:
                break
            target_db -= err

        size_b = out_path.stat().st_size
        print(
            f"  [{char_id} {label}] {out_path.name}: {size_b:,} B, "
            f"duration={dur:.2f}s, max={max_db:.1f} dB (delta {max_db - ref_max:+.1f} dB), mean={mean_db:.1f} dB"
        )
        if not (0.70 <= dur <= 1.10):
            raise RuntimeError(f"{out_path.name} duration {dur:.2f}s outside [0.7, 1.1]s")
        if abs(max_db - ref_max) > 1.0:
            raise RuntimeError(f"{out_path.name} peak {max_db:.1f} dB deviates > 1 dB from {ref_max:.1f} dB")

    entry_js = OUT_DIR / "game.js"
    if not entry_js.exists():
        entry_js.write_text("// Character death SFX subpackage entry.\n", encoding="utf-8")


if __name__ == "__main__":
    main()
