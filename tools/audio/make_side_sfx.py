#!/usr/bin/env python3
"""
M3.13: Offline-synthesize Side Chapter 1–3 pure physical foley SFX (19 mp3s in minigame/subpkg_sfx/):
  - 12 platform SFX: sfx_s{1..3}_{jump,spring,vanish,boost}.mp3
  - 7 mechanic feedback SFX:
      Side 1 (Weather): sfx_s1_wind.mp3, sfx_s1_melt.mp3, sfx_s1_zap.mp3
      Side 2 (Gravity Flip): sfx_s2_flip_up.mp3, sfx_s2_flip_down.mp3
      Side 3 (Portal): sfx_s3_portal_in.mp3, sfx_s3_portal_out.mp3

Pure physical tactile foley (same organic feel as World 3 Lotus Pond & World 6 Sky Sea:
smooth curved chirps, cavity taps, clean bandpass-filtered air/water/crystal noise;
zero fixed instrument notes, zero harsh FM buzz). All parameters TODO(verify).
"""

from __future__ import annotations

import array
import math
import random
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REF_DIR = ROOT / "minigame" / "audio"
OUT_DIR = ROOT / "minigame" / "subpkg_sfx"

SAMPLE_RATE = 44100
BITRATE = "96k"
PLATFORM_KINDS = ("jump", "spring", "vanish", "boost")


def probe_peak_db(path: Path) -> float:
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", proc.stderr)
    if not m:
        raise RuntimeError(f"Cannot parse max_volume for {path}")
    return float(m.group(1))


def encode_mp3(samples: list[float], out_path: Path) -> None:
    buf = array.array("f", samples)
    if sys.byteorder != "little":
        buf.byteswap()
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-f", "f32le", "-ar", str(SAMPLE_RATE), "-ac", "1", "-i", "-",
            "-ac", "1", "-ar", str(SAMPLE_RATE), "-c:a", "libmp3lame",
            "-b:a", BITRATE, "-write_xing", "0", str(out_path),
        ],
        input=buf.tobytes(), check=True,
    )


def add_chirp(
    mix: list[float], offset_ms: float, dur_ms: float, f0: float, f1: float,
    gain: float, curve: float = 1.0, harmonic2: float = 0.0, decay_pow: float = 1.45,
) -> None:
    start = int(round(offset_ms * SAMPLE_RATE / 1000.0))
    n = int(round(dur_ms * SAMPLE_RATE / 1000.0))
    phase = 0.0
    attack = max(1, int(0.005 * SAMPLE_RATE))
    for k in range(n):
        idx = start + k
        if idx >= len(mix):
            break
        u = k / max(1, n - 1)
        freq = f0 + (f1 - f0) * (u ** curve)
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        env = (k / attack if k < attack else 1.0) * ((1.0 - u) ** decay_pow)
        val = math.sin(phase) + harmonic2 * math.sin(2.0 * phase)
        mix[idx] += val * gain * env


def add_bp_noise(
    mix: list[float], offset_ms: float, dur_ms: float, gain: float,
    seed: int, center_hz: float, q: float = 3.0, burst_decay: float = 1.5,
    sweep_to_hz: float | None = None, attack_ms: float = 10.0,
) -> None:
    rng = random.Random(seed)
    start = int(round(offset_ms * SAMPLE_RATE / 1000.0))
    n = int(round(dur_ms * SAMPLE_RATE / 1000.0))
    attack = max(1, int(attack_ms * SAMPLE_RATE / 1000.0))
    y1 = y2 = x1 = x2 = 0.0
    for k in range(n):
        idx = start + k
        if idx >= len(mix):
            break
        u = k / max(1, n - 1)
        f = center_hz if sweep_to_hz is None else center_hz + (sweep_to_hz - center_hz) * u
        w0 = 2.0 * math.pi * max(60.0, min(16000.0, f)) / SAMPLE_RATE
        alpha = math.sin(w0) / (2.0 * q)
        b0 = alpha
        b2 = -alpha
        a0 = 1.0 + alpha
        a1 = -2.0 * math.cos(w0)
        a2 = 1.0 - alpha
        x = rng.uniform(-1.0, 1.0)
        y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1 = x1, x
        y2, y1 = y1, y
        env = (k / attack if k < attack else 1.0) * ((1.0 - u) ** burst_decay)
        mix[idx] += y * gain * env


def normalize_peak(mix: list[float], target_db: float) -> list[float]:
    peak = max((abs(v) for v in mix), default=0.0)
    if peak <= 1e-9:
        return mix
    scale = (10.0 ** (target_db / 20.0)) / peak
    fade = min(len(mix), int(0.012 * SAMPLE_RATE))
    out = [max(-0.98, min(0.98, v * scale)) for v in mix]
    for i in range(fade):
        out[len(out) - 1 - i] *= i / max(1, fade)
    return out


def synth_platform(chapter: int, kind: str) -> list[float]:
    dur_ms = {"jump": 150, "spring": 265, "vanish": 205, "boost": 300}[kind]
    mix = [0.0] * int(round(dur_ms * SAMPLE_RATE / 1000.0))

    if chapter == 1:
        # Side 1 Weather: damp cushion cloud + wind swirl + mist vapor
        if kind == "jump":
            add_chirp(mix, 0, 75, 220, 430, 0.50, curve=0.72, harmonic2=0.14)
            add_chirp(mix, 18, 85, 580, 920, 0.28, curve=0.65)
            add_bp_noise(mix, 0, 70, 0.42, 1101, 1400, q=2.4, sweep_to_hz=2600, burst_decay=1.9)
        elif kind == "spring":
            add_chirp(mix, 0, 190, 210, 780, 0.48, curve=0.62, harmonic2=0.16)
            add_chirp(mix, 42, 175, 420, 1140, 0.30, curve=0.58)
            add_bp_noise(mix, 0, 220, 0.55, 1102, 520, q=2.8, sweep_to_hz=2100, burst_decay=1.35)
        elif kind == "vanish":
            add_bp_noise(mix, 0, 175, 0.72, 1103, 2400, q=2.0, sweep_to_hz=1100, burst_decay=1.4)
            add_chirp(mix, 10, 70, 660, 340, 0.26, curve=1.2)
            add_chirp(mix, 55, 65, 520, 290, 0.20, curve=1.2)
        else:
            add_bp_noise(mix, 0, 275, 0.75, 1104, 480, q=2.6, sweep_to_hz=2800, burst_decay=1.15)
            add_chirp(mix, 0, 230, 290, 960, 0.42, curve=0.68, harmonic2=0.12)

    elif chapter == 2:
        # Side 2 Gravity Flip: clean maglev crystal cloud (smooth hollow resonance + crisp air cushion)
        if kind == "jump":
            add_chirp(mix, 0, 80, 270, 520, 0.48, curve=0.78, harmonic2=0.18)
            add_chirp(mix, 12, 70, 840, 1180, 0.22, curve=0.85)
            add_bp_noise(mix, 0, 55, 0.35, 2201, 1900, q=3.5, sweep_to_hz=3100, burst_decay=2.1)
        elif kind == "spring":
            add_chirp(mix, 0, 200, 240, 860, 0.48, curve=0.55, harmonic2=0.20)
            add_chirp(mix, 35, 180, 560, 1320, 0.28, curve=0.62)
            add_bp_noise(mix, 0, 210, 0.42, 2202, 700, q=3.8, sweep_to_hz=2500, burst_decay=1.5)
        elif kind == "vanish":
            add_bp_noise(mix, 0, 180, 0.60, 2203, 3200, q=3.0, sweep_to_hz=1600, burst_decay=1.55)
            add_chirp(mix, 0, 55, 1250, 740, 0.26, curve=1.35)
            add_chirp(mix, 44, 65, 960, 540, 0.22, curve=1.35)
            add_chirp(mix, 90, 60, 760, 420, 0.16, curve=1.35)
        else:
            add_chirp(mix, 0, 250, 220, 1080, 0.46, curve=0.60, harmonic2=0.18)
            add_bp_noise(mix, 0, 270, 0.62, 2204, 600, q=3.2, sweep_to_hz=3200, burst_decay=1.2)

    else:
        # Side 3 Portal: glassy star-ring stone (airy crystalline tap + silky spatial shimmer)
        if kind == "jump":
            add_chirp(mix, 0, 75, 340, 640, 0.46, curve=0.70, harmonic2=0.20)
            add_chirp(mix, 14, 90, 1080, 1480, 0.22, curve=0.65)
            add_bp_noise(mix, 0, 65, 0.36, 3301, 2600, q=3.2, sweep_to_hz=3800, burst_decay=2.0)
        elif kind == "spring":
            add_chirp(mix, 0, 210, 310, 1020, 0.46, curve=0.58, harmonic2=0.18)
            add_chirp(mix, 36, 185, 680, 1620, 0.28, curve=0.60)
            add_bp_noise(mix, 0, 210, 0.45, 3302, 1100, q=3.4, sweep_to_hz=3600, burst_decay=1.4)
        elif kind == "vanish":
            add_bp_noise(mix, 0, 185, 0.66, 3303, 3800, q=2.6, sweep_to_hz=1800, burst_decay=1.45)
            add_chirp(mix, 8, 70, 1480, 880, 0.24, curve=1.25)
            add_chirp(mix, 62, 75, 1120, 640, 0.18, curve=1.25)
        else:
            add_bp_noise(mix, 0, 280, 0.68, 3304, 800, q=2.8, sweep_to_hz=4000, burst_decay=1.15)
            add_chirp(mix, 0, 250, 360, 1280, 0.42, curve=0.65, harmonic2=0.16)

    return mix


def synth_mechanic(name: str) -> list[float]:
    if name == "s1_wind":
        # Clean breezy gust warning: soft curved bandpass air sweep
        mix = [0.0] * int(round(0.36 * SAMPLE_RATE))
        add_bp_noise(mix, 0, 200, 0.72, 4101, 360, q=3.2, sweep_to_hz=960, burst_decay=1.1, attack_ms=35)
        add_bp_noise(mix, 120, 230, 0.62, 4102, 920, q=2.8, sweep_to_hz=440, burst_decay=1.6, attack_ms=24)
        return mix

    if name == "s1_melt":
        # Sun thin cloud drying / puffing away: crisp dry mist hiss + tiny gentle pops
        mix = [0.0] * int(round(0.25 * SAMPLE_RATE))
        add_bp_noise(mix, 0, 220, 0.72, 4103, 3100, q=2.2, sweep_to_hz=1600, burst_decay=1.5)
        add_chirp(mix, 18, 36, 1380, 860, 0.24, curve=1.3)
        add_chirp(mix, 72, 40, 1120, 680, 0.20, curve=1.3)
        add_chirp(mix, 125, 38, 940, 580, 0.15, curve=1.3)
        return mix

    if name == "s1_zap":
        # Lightning energizing a cloud into a spring: crisp airy static snap + bright tail
        mix = [0.0] * int(round(0.24 * SAMPLE_RATE))
        add_bp_noise(mix, 0, 48, 0.88, 4104, 4200, q=1.6, sweep_to_hz=1500, burst_decay=2.2, attack_ms=2)
        add_chirp(mix, 0, 145, 1650, 420, 0.42, curve=0.55, harmonic2=0.14)
        add_bp_noise(mix, 30, 185, 0.46, 4105, 1900, q=2.6, sweep_to_hz=720, burst_decay=1.6)
        return mix

    if name == "s2_flip_up":
        # Gravity inverting upside-down: smooth deepening air-pressure shift
        mix = [0.0] * int(round(0.28 * SAMPLE_RATE))
        add_chirp(mix, 0, 240, 560, 185, 0.56, curve=0.72, harmonic2=0.16, decay_pow=1.2)
        add_bp_noise(mix, 0, 250, 0.56, 4201, 1600, q=2.8, sweep_to_hz=420, burst_decay=1.3)
        return mix

    if name == "s2_flip_down":
        # Gravity returning upright: buoyant rising air-pressure restore
        mix = [0.0] * int(round(0.28 * SAMPLE_RATE))
        add_chirp(mix, 0, 240, 195, 590, 0.56, curve=0.68, harmonic2=0.16, decay_pow=1.2)
        add_bp_noise(mix, 0, 250, 0.56, 4202, 440, q=2.8, sweep_to_hz=1750, burst_decay=1.3)
        return mix

    if name == "s3_portal_in":
        # Entering portal ring: silky inward air suction
        mix = [0.0] * int(round(0.18 * SAMPLE_RATE))
        add_chirp(mix, 0, 155, 760, 290, 0.52, curve=0.75, harmonic2=0.14)
        add_bp_noise(mix, 0, 160, 0.52, 4301, 2400, q=3.2, sweep_to_hz=680, burst_decay=1.5)
        return mix

    if name == "s3_portal_out":
        # Exiting portal ring: crisp playful spatial pop-out
        mix = [0.0] * int(round(0.21 * SAMPLE_RATE))
        add_chirp(mix, 0, 170, 320, 1020, 0.54, curve=0.58, harmonic2=0.18)
        add_bp_noise(mix, 10, 175, 0.48, 4302, 900, q=3.2, sweep_to_hz=3400, burst_decay=1.5)
        return mix

    raise ValueError(f"Unknown mechanic sfx: {name}")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ref_peaks = {k: probe_peak_db(REF_DIR / f"sfx_{k}.mp3") for k in PLATFORM_KINDS}
    mech_target_db = ref_peaks["spring"] - 1.0  # slightly gentler than spring so cues sit nicely in mix

    written = 0
    for ch in (1, 2, 3):
        for kind in PLATFORM_KINDS:
            pcm = normalize_peak(synth_platform(ch, kind), ref_peaks[kind])
            out = OUT_DIR / f"sfx_s{ch}_{kind}.mp3"
            encode_mp3(pcm, out)
            written += 1

    for name in ("s1_wind", "s1_melt", "s1_zap", "s2_flip_up", "s2_flip_down", "s3_portal_in", "s3_portal_out"):
        pcm = normalize_peak(synth_mechanic(name), mech_target_db)
        out = OUT_DIR / f"sfx_{name}.mp3"
        encode_mp3(pcm, out)
        written += 1

    print(f"Generated {written} side SFX files in {OUT_DIR}")


if __name__ == "__main__":
    main()
