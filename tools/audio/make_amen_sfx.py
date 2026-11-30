#!/usr/bin/env python3
"""
M3.15: Offline-synthesize character 4 (阿闷) exclusive SFX in minigame/subpkg_sfx/:
  - sfx_death_4.mp3: 委屈闷雷咕噜 + 轻柔雨滴下落 (peak aligned to sfx_death.mp3 within +/- 1 dB)
  - sfx_power_4.mp3: 清脆小雷鼓 + 水珠轻响 (peak aligned to sfx_power_0.mp3 within +/- 1 dB)

Uses Python stdlib + ffmpeg only. All synthesis parameters TODO(verify).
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
REF_DEATH_MP3 = ROOT / "minigame" / "audio" / "sfx_death.mp3"
REF_POWER_MP3 = ROOT / "minigame" / "audio" / "sfx_power_0.mp3"
OUT_DIR = ROOT / "minigame" / "subpkg_sfx"

SAMPLE_RATE = 44100
BITRATE = "96k"


def probe_audio(path: Path) -> tuple[float, float, float]:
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


def encode_mp3(samples: list[float], out_path: Path) -> None:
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


def lowpass(samples: list[float], cutoff_hz: float) -> list[float]:
    dt = 1.0 / SAMPLE_RATE
    rc = 1.0 / (2.0 * math.pi * cutoff_hz)
    alpha = dt / (rc + dt)
    out = [0.0] * len(samples)
    y = 0.0
    for i, x in enumerate(samples):
        y += alpha * (x - y)
        out[i] = y
    return out


def add_droplet(buf: list[float], start_sec: float, f0: float, f1: float, dur_sec: float, gain: float) -> None:
    """Physical resonant water droplet plink (rapid upward pitch chirp + pure damped bubble resonance)."""
    start = int(round(start_sec * SAMPLE_RATE))
    n = int(round(dur_sec * SAMPLE_RATE))
    phase = 0.0
    for i in range(n):
        idx = start + i
        if idx >= len(buf):
            break
        t = i / SAMPLE_RATE
        u = i / max(1, n - 1)
        freq = f0 + (f1 - f0) * (1.0 - math.exp(-t / 0.022))
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        attack = min(1.0, t / 0.004)
        decay = math.exp(-t / (dur_sec * 0.28))
        env = attack * decay * (1.0 - u * 0.15)
        sig = math.sin(phase) + 0.18 * math.sin(2.0 * phase)
        buf[idx] += sig * env * gain


def synth_death_4() -> list[float]:
    """委屈闷雷咕噜 + 轻柔雨滴下落 (~0.95s)."""
    rng = random.Random(40415)
    total_sec = 0.95
    n = int(round(total_sec * SAMPLE_RATE))
    buf = [0.0] * n

    # 1. Soft muffled baby thunder grumble (0.00s - 0.56s)
    raw_noise = [rng.uniform(-1.0, 1.0) for _ in range(n)]
    rumble_noise = lowpass(lowpass(raw_noise, 210.0), 150.0)
    phase_sub = 0.0
    phase_over = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        if t > 0.62:
            break
        # Two gentle pouting thunder swells
        swell1 = math.exp(-((t - 0.09) / 0.085) ** 2)
        swell2 = 0.72 * math.exp(-((t - 0.26) / 0.115) ** 2)
        env = (swell1 + swell2) * min(1.0, t / 0.015) * max(0.0, 1.0 - max(0.0, t - 0.42) / 0.20)
        freq = 112.0 - 48.0 * min(1.0, t / 0.45) + 6.0 * math.sin(2.0 * math.pi * 16.0 * t)
        phase_sub += 2.0 * math.pi * freq / SAMPLE_RATE
        phase_over += 2.0 * math.pi * (freq * 1.92) / SAMPLE_RATE
        body = 0.55 * math.sin(phase_sub) + 0.22 * math.sin(phase_over) + 1.4 * rumble_noise[i]
        buf[i] += body * env * 0.78

    # 2. Gentle falling raindrop plinks (descending cozy cadence: 0.30s -> 0.76s)
    drops = [
        (0.28, 690.0, 960.0, 0.15, 0.50),
        (0.42, 590.0, 820.0, 0.16, 0.46),
        (0.56, 500.0, 700.0, 0.17, 0.43),
        (0.70, 410.0, 560.0, 0.20, 0.40),
    ]
    for st, f0, f1, dur, gain in drops:
        add_droplet(buf, st, f0, f1, dur, gain)

    # 3. Soft tail fade-out
    fade = int(round(0.12 * SAMPLE_RATE))
    for i in range(fade):
        idx = n - fade + i
        u = i / max(1, fade - 1)
        buf[idx] *= 0.5 * (1.0 + math.cos(math.pi * u))
    return buf


def synth_power_4() -> list[float]:
    """清脆小雷鼓 + 水珠轻响 (~0.88s)."""
    rng = random.Random(40499)
    total_sec = 0.88
    n = int(round(total_sec * SAMPLE_RATE))
    buf = [0.0] * n

    # 1. Crisp lively mini thunder-drum double hit (0.00s & 0.13s)
    drum_hits = [
        (0.00, 230.0, 125.0, 0.18, 0.75),
        (0.12, 295.0, 155.0, 0.24, 0.92),
    ]
    for start_sec, f_start, f_end, dur, gain in drum_hits:
        start = int(round(start_sec * SAMPLE_RATE))
        m = int(round(dur * SAMPLE_RATE))
        phase = 0.0
        for i in range(m):
            idx = start + i
            if idx >= n:
                break
            t = i / SAMPLE_RATE
            freq = f_end + (f_start - f_end) * math.exp(-t / 0.025)
            phase += 2.0 * math.pi * freq / SAMPLE_RATE
            attack = min(1.0, t / 0.003)
            decay = math.exp(-t / (dur * 0.34))
            snap = math.exp(-t / 0.008) * rng.uniform(-1.0, 1.0) * 0.25
            tone = math.sin(phase) + 0.32 * math.sin(2.0 * phase) * math.exp(-t / 0.05)
            buf[idx] += (tone + snap) * attack * decay * gain

    # 2. Bright tiny static-sparkle puff (0.12s - 0.42s)
    raw = [rng.uniform(-1.0, 1.0) for _ in range(n)]
    lp = lowpass(raw, 1800.0)
    spark = [raw[i] - lp[i] for i in range(n)]
    for i in range(n):
        t = i / SAMPLE_RATE
        if 0.11 <= t <= 0.46:
            u = (t - 0.11) / 0.35
            crackle = 0.5 + 0.5 * math.sin(2.0 * math.pi * 42.0 * t)
            env = math.sin(math.pi * u) * math.exp(-u * 1.4) * crackle
            buf[i] += spark[i] * env * 0.16

    # 3. Sparkling ascending water-droplet chimes (0.20s -> 0.65s)
    drops = [
        (0.20, 620.0, 940.0, 0.14, 0.55),
        (0.30, 780.0, 1180.0, 0.15, 0.62),
        (0.41, 960.0, 1460.0, 0.17, 0.68),
        (0.53, 1180.0, 1780.0, 0.24, 0.62),
    ]
    for st, f0, f1, dur, gain in drops:
        add_droplet(buf, st, f0, f1, dur, gain)

    # Smooth tail fade-out
    fade = int(round(0.10 * SAMPLE_RATE))
    for i in range(fade):
        idx = n - fade + i
        u = i / max(1, fade - 1)
        buf[idx] *= 0.5 * (1.0 + math.cos(math.pi * u))
    return buf


def normalize_and_encode(raw: list[float], out_path: Path, ref_max_db: float) -> tuple[float, float, float]:
    peak = max((abs(s) for s in raw), default=0.0)
    if peak <= 1e-9:
        raise RuntimeError("Rendered cue is silent")
    target_db = ref_max_db
    dur = max_db = mean_db = 0.0
    for _ in range(3):
        scale = (10.0 ** (target_db / 20.0)) / peak
        scaled = [max(-1.0, min(1.0, s * scale)) for s in raw]
        encode_mp3(scaled, out_path)
        dur, max_db, mean_db = probe_audio(out_path)
        err = max_db - ref_max_db
        if abs(err) <= 0.2:
            break
        target_db -= err
    return dur, max_db, mean_db


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    _, death_ref_max, _ = probe_audio(REF_DEATH_MP3)
    _, power_ref_max, _ = probe_audio(REF_POWER_MP3)
    print(f"Refs: death={death_ref_max:.1f} dB, power={power_ref_max:.1f} dB")

    death_path = OUT_DIR / "sfx_death_4.mp3"
    d_dur, d_max, d_mean = normalize_and_encode(synth_death_4(), death_path, death_ref_max)
    print(f"  sfx_death_4.mp3: {death_path.stat().st_size:,} B, dur={d_dur:.2f}s, max={d_max:.1f} dB (delta {d_max - death_ref_max:+.1f} dB), mean={d_mean:.1f} dB")
    if abs(d_max - death_ref_max) > 1.0:
        raise RuntimeError(f"sfx_death_4.mp3 peak out of +/-1 dB tolerance")

    power_path = OUT_DIR / "sfx_power_4.mp3"
    p_dur, p_max, p_mean = normalize_and_encode(synth_power_4(), power_path, power_ref_max)
    print(f"  sfx_power_4.mp3: {power_path.stat().st_size:,} B, dur={p_dur:.2f}s, max={p_max:.1f} dB (delta {p_max - power_ref_max:+.1f} dB), mean={p_mean:.1f} dB")
    if abs(p_max - power_ref_max) > 1.0:
        raise RuntimeError(f"sfx_power_4.mp3 peak out of +/-1 dB tolerance")


if __name__ == "__main__":
    main()
