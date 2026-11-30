#!/usr/bin/env python3
"""
Playtest feedback 3: Offline-synthesize 8 world-specific platform SFX sets
(32 files: minigame/subpkg_sfx/sfx_w{1..8}_{jump,spring,vanish,boost}.mp3).

Uses Python stdlib + ffmpeg + Cloud Song instrument samples (minigame/subpkg_side4/samples*)
plus procedural tactile DSP so every world matches its platform theme while preserving
instant gameplay readability across jump / spring / vanish / boost.

All timbres, durations, and gains are TODO(verify): mono 44.1 kHz, 96 kbps MP3,
peak-aligned to minigame/audio/sfx_{jump,spring,vanish,boost}.mp3 within +/- 1 dB.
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
SAMPLES_ROOT = ROOT / "minigame" / "subpkg_side4"
REF_DIR = ROOT / "minigame" / "audio"
OUT_DIR = ROOT / "minigame" / "subpkg_sfx"

SAMPLE_RATE = 44100
BITRATE = "96k"
SFX_KINDS = ("jump", "spring", "vanish", "boost")

_SAMPLE_CACHE: dict[tuple[str, int], list[float]] = {}


def probe_audio(path: Path) -> tuple[float, float, float]:
    proc = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    err = proc.stderr
    m_dur = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", err)
    m_max = re.search(r"max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", err)
    m_mean = re.search(r"mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", err)
    if not (m_dur and m_max and m_mean):
        raise RuntimeError(f"Failed to parse ffmpeg probe for {path}:\n{err}")
    dur = int(m_dur.group(1)) * 3600 + int(m_dur.group(2)) * 60 + float(m_dur.group(3))
    return dur, float(m_max.group(1)), float(m_mean.group(1))


def load_sample(folder: str, midi: int) -> list[float]:
    key = (folder, midi)
    if key in _SAMPLE_CACHE:
        return _SAMPLE_CACHE[key]
    path = SAMPLES_ROOT / folder / f"n{midi}.mp3"
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SAMPLE_RATE), "-f", "f32le", "-"],
        capture_output=True, check=True,
    )
    buf = array.array("f")
    buf.frombytes(proc.stdout)
    if sys.byteorder != "little":
        buf.byteswap()
    thresh = 10.0 ** (-52.0 / 20.0)
    start = 0
    for i, s in enumerate(buf):
        if abs(s) >= thresh:
            start = max(0, i - 16)
            break
    out = list(buf[start:])
    _SAMPLE_CACHE[key] = out
    return out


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


def add_sample(mix: list[float], folder: str, midi: int, offset_ms: float, gain: float, dur_ms: float | None = None) -> None:
    pcm = load_sample(folder, midi)
    start = int(round(offset_ms * SAMPLE_RATE / 1000.0))
    limit = len(pcm) if dur_ms is None else min(len(pcm), int(round(dur_ms * SAMPLE_RATE / 1000.0)))
    fade = min(limit, int(round(0.03 * SAMPLE_RATE)))
    end = min(len(mix), start + limit)
    for i in range(start, end):
        k = i - start
        env = 1.0
        if k >= limit - fade:
            t = (k - (limit - fade)) / max(1, fade - 1)
            env = 0.5 * (1.0 + math.cos(math.pi * t))
        mix[i] += pcm[k] * gain * env


def add_chirp(
    mix: list[float], offset_ms: float, dur_ms: float, f0: float, f1: float,
    gain: float, curve: float = 1.0, vibrato_hz: float = 0.0, vibrato_depth: float = 0.0,
    harmonic2: float = 0.0, fm_ratio: float = 0.0, fm_idx: float = 0.0,
) -> None:
    start = int(round(offset_ms * SAMPLE_RATE / 1000.0))
    n = int(round(dur_ms * SAMPLE_RATE / 1000.0))
    phase = 0.0
    fm_phase = 0.0
    attack = max(1, int(0.005 * SAMPLE_RATE))
    for k in range(n):
        idx = start + k
        if idx >= len(mix):
            break
        u = k / max(1, n - 1)
        freq = f0 + (f1 - f0) * (u ** curve)
        if vibrato_hz > 0:
            freq *= 1.0 + vibrato_depth * math.sin(2.0 * math.pi * vibrato_hz * k / SAMPLE_RATE)
        phase += 2.0 * math.pi * freq / SAMPLE_RATE
        fm_phase += 2.0 * math.pi * freq * fm_ratio / SAMPLE_RATE
        env = (k / attack if k < attack else 1.0) * ((1.0 - u) ** 1.45)
        mod = fm_idx * (1.0 - u) * math.sin(fm_phase) if fm_idx > 0 else 0.0
        val = math.sin(phase + mod) + harmonic2 * math.sin(2.0 * phase)
        mix[idx] += val * gain * env


def add_filtered_noise(
    mix: list[float], offset_ms: float, dur_ms: float, gain: float,
    seed: int, lp_alpha: float = 0.25, hp_alpha: float = 0.0, burst_decay: float = 2.0,
    crackle: float = 0.0,
) -> None:
    rng = random.Random(seed)
    start = int(round(offset_ms * SAMPLE_RATE / 1000.0))
    n = int(round(dur_ms * SAMPLE_RATE / 1000.0))
    lp = 0.0
    hp = 0.0
    prev_x = 0.0
    attack = max(1, int(0.006 * SAMPLE_RATE))
    for k in range(n):
        idx = start + k
        if idx >= len(mix):
            break
        u = k / max(1, n - 1)
        x = rng.uniform(-1.0, 1.0)
        if crackle > 0 and rng.random() > crackle:
            x *= 0.15
        lp += lp_alpha * (x - lp)
        if hp_alpha > 0:
            hp = hp_alpha * (hp + lp - prev_x)
            prev_x = lp
            sig = hp
        else:
            sig = lp
        env = (k / attack if k < attack else 1.0) * ((1.0 - u) ** burst_decay)
        mix[idx] += sig * gain * env


def add_bp_noise(
    mix: list[float], offset_ms: float, dur_ms: float, gain: float,
    seed: int, center_hz: float, q: float = 3.0, burst_decay: float = 1.6,
    sweep_to_hz: float | None = None,
) -> None:
    """Clean 2-pole resonant bandpass filtered noise (airy wind, petal rustle, sand, halo air)."""
    rng = random.Random(seed)
    start = int(round(offset_ms * SAMPLE_RATE / 1000.0))
    n = int(round(dur_ms * SAMPLE_RATE / 1000.0))
    attack = max(1, int(0.012 * SAMPLE_RATE))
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
        x0 = rng.uniform(-1.0, 1.0)
        y0 = (b0 * x0 + b2 * x2 - a1 * y1 - a2 * y2) / a0
        x2, x1 = x1, x0
        y2, y1 = y1, y0
        env = (k / attack if k < attack else 1.0) * ((1.0 - u) ** burst_decay)
        mix[idx] += y0 * gain * env


def add_cavity_tap(
    mix: list[float], offset_ms: float, dur_ms: float, f_body: float, f_ring: float,
    gain: float, pitch_bend: float = 1.18,
) -> None:
    """Warm organic hollow-body / terracotta / shell percussion pop (zero metallic harshness)."""
    add_chirp(mix, offset_ms, dur_ms, f_body, f_body * pitch_bend, gain * 0.78, curve=0.55)
    add_chirp(mix, offset_ms, dur_ms * 0.55, f_ring, f_ring * 0.92, gain * 0.42, curve=0.8)


def synth_world_sfx(world: int, kind: str) -> list[float]:
    dur_map = {"jump": 0.22, "spring": 0.34, "vanish": 0.28, "boost": 0.40}
    n = int(round(dur_map[kind] * SAMPLE_RATE))
    mix = [0.0] * n

    if world == 1:  # 花海：软弹花瓣「噗啾」+ 轻柔花瓣簌簌（纯物理拟音）
        if kind == "jump":
            add_chirp(mix, 0, 115, 310, 690, 0.84, curve=1.25, harmonic2=0.10)
            add_chirp(mix, 14, 70, 560, 880, 0.26, curve=1.1)
            add_bp_noise(mix, 0, 85, 0.22, 111, center_hz=2600, q=2.2, burst_decay=2.2)
        elif kind == "spring":
            add_chirp(mix, 0, 260, 260, 920, 0.76, curve=0.95, vibrato_hz=22, vibrato_depth=0.09, harmonic2=0.08)
            add_chirp(mix, 42, 155, 520, 1240, 0.38, curve=1.35)
            add_bp_noise(mix, 10, 170, 0.24, 112, center_hz=2400, sweep_to_hz=4200, q=2.0, burst_decay=1.6)
        elif kind == "vanish":
            add_bp_noise(mix, 0, 230, 0.56, 113, center_hz=3100, sweep_to_hz=1700, q=1.8, burst_decay=1.45)
            for i, (f0, f1) in enumerate(((760, 520), (620, 410), (490, 320))):
                add_chirp(mix, i * 54, 72, f0, f1, 0.34, curve=1.2)
        else:  # boost
            add_bp_noise(mix, 0, 360, 0.44, 114, center_hz=1100, sweep_to_hz=3800, q=1.7, burst_decay=1.05)
            add_chirp(mix, 0, 310, 340, 1380, 0.58, curve=1.25, harmonic2=0.10)
            add_chirp(mix, 70, 210, 680, 1860, 0.28, curve=1.4)

    elif world == 2:  # 夜林：清透水晶/萤火珠「叮啵」短泛音（纯物理拟音）
        if kind == "jump":
            add_chirp(mix, 0, 110, 520, 1260, 0.76, curve=1.55)
            add_chirp(mix, 6, 82, 1560, 2240, 0.30, curve=1.2)
            add_bp_noise(mix, 0, 60, 0.16, 211, center_hz=5200, q=3.5, burst_decay=2.5)
        elif kind == "spring":
            add_chirp(mix, 0, 250, 420, 1480, 0.66, curve=1.1, vibrato_hz=20, vibrato_depth=0.07)
            add_chirp(mix, 48, 175, 1120, 2360, 0.38, curve=1.45)
            add_bp_noise(mix, 25, 180, 0.22, 212, center_hz=4200, sweep_to_hz=7200, q=3.0, burst_decay=1.5)
        elif kind == "vanish":
            add_bp_noise(mix, 0, 220, 0.34, 213, center_hz=5600, sweep_to_hz=2800, q=2.6, burst_decay=1.5)
            for i, (f0, f1) in enumerate(((2180, 1720), (1740, 1320), (1380, 980), (1080, 760))):
                add_chirp(mix, i * 44, 62, f0, f1, 0.38, curve=1.35)
        else:  # boost
            add_bp_noise(mix, 0, 350, 0.34, 214, center_hz=2200, sweep_to_hz=7400, q=2.2, burst_decay=1.1)
            add_chirp(mix, 0, 330, 480, 2040, 0.56, curve=1.35)
            add_chirp(mix, 55, 250, 1040, 3120, 0.26, curve=1.45)

    elif world == 3:  # 荷塘：水滴清脆波纹 + 弹润荷叶（需求方确认满意，保持原样）
        if kind == "jump":
            add_chirp(mix, 0, 130, 360, 1040, 0.85, curve=1.6)
            add_chirp(mix, 18, 90, 520, 1280, 0.35, curve=1.4)
        elif kind == "spring":
            add_chirp(mix, 0, 260, 240, 980, 0.72, curve=0.85, vibrato_hz=20, vibrato_depth=0.11)
            add_chirp(mix, 55, 160, 520, 1480, 0.45, curve=1.5)
            add_filtered_noise(mix, 10, 130, 0.28, 301, lp_alpha=0.28, hp_alpha=0.75, burst_decay=2.2)
        elif kind == "vanish":
            add_filtered_noise(mix, 0, 230, 0.52, 302, lp_alpha=0.32, hp_alpha=0.72, burst_decay=1.6)
            for i, (f0, f1) in enumerate(((820, 1380), (620, 1020), (460, 740))):
                add_chirp(mix, i * 52, 75, f0, f1, 0.42, curve=1.5)
        else:  # boost
            add_filtered_noise(mix, 0, 360, 0.46, 303, lp_alpha=0.24, hp_alpha=0.65, burst_decay=1.1)
            add_chirp(mix, 0, 310, 300, 1650, 0.55, curve=1.35)
            add_sample(mix, "samples_harp", 79, 60, 0.65, 260)

    elif world == 4:  # 海滩：空心贝壳/椰壳「哒啵」脆敲 + 微浪（纯物理拟音）
        if kind == "jump":
            add_cavity_tap(mix, 0, 95, 420, 980, 0.88, pitch_bend=1.32)
            add_bp_noise(mix, 4, 65, 0.20, 411, center_hz=1900, q=2.5, burst_decay=2.6)
        elif kind == "spring":
            add_cavity_tap(mix, 0, 105, 340, 820, 0.75, pitch_bend=1.45)
            add_chirp(mix, 36, 230, 360, 1140, 0.62, curve=0.9, vibrato_hz=21, vibrato_depth=0.09)
            add_bp_noise(mix, 20, 160, 0.26, 412, center_hz=1400, sweep_to_hz=3200, q=1.8, burst_decay=1.8)
        elif kind == "vanish":
            for i, (fb, fr) in enumerate(((640, 1420), (520, 1180), (420, 960), (350, 780))):
                add_cavity_tap(mix, i * 44, 52, fb, fr, 0.58 - i * 0.08, pitch_bend=0.86)
            add_bp_noise(mix, 0, 210, 0.34, 413, center_hz=2800, sweep_to_hz=1500, q=1.6, burst_decay=1.6)
        else:  # boost
            add_bp_noise(mix, 0, 370, 0.52, 414, center_hz=750, sweep_to_hz=2900, q=1.3, burst_decay=1.0)
            add_cavity_tap(mix, 0, 90, 380, 920, 0.65, pitch_bend=1.4)
            add_chirp(mix, 28, 300, 380, 1520, 0.54, curve=1.25)

    elif world == 5:  # 云端：蓬松气垫软弹 + 高空仙气光晕气音（纯物理拟音）
        if kind == "jump":
            add_chirp(mix, 0, 125, 250, 620, 0.76, curve=1.15)
            add_bp_noise(mix, 0, 115, 0.36, 511, center_hz=2800, sweep_to_hz=5400, q=2.8, burst_decay=1.9)
            add_chirp(mix, 12, 110, 1280, 1980, 0.24, curve=1.3)
        elif kind == "spring":
            add_chirp(mix, 0, 270, 210, 860, 0.68, curve=0.95, vibrato_hz=17, vibrato_depth=0.08)
            add_chirp(mix, 30, 230, 980, 2160, 0.32, curve=1.25)
            add_bp_noise(mix, 0, 260, 0.42, 512, center_hz=2400, sweep_to_hz=6400, q=2.6, burst_decay=1.35)
        elif kind == "vanish":
            add_bp_noise(mix, 0, 250, 0.58, 513, center_hz=2200, sweep_to_hz=4800, q=1.7, burst_decay=1.35)
            add_chirp(mix, 0, 175, 920, 440, 0.34, curve=1.1)
            add_chirp(mix, 40, 150, 1840, 1240, 0.20, curve=1.2)
        else:  # boost
            add_bp_noise(mix, 0, 380, 0.54, 514, center_hz=1500, sweep_to_hz=6600, q=2.0, burst_decay=1.0)
            add_chirp(mix, 0, 340, 320, 1480, 0.52, curve=1.25)
            add_chirp(mix, 45, 290, 1120, 2860, 0.30, curve=1.35)

    elif world == 6:  # 天空海：晶莹泡泡啵啵声 + 弹性水母（需求方确认满意，保持原样）
        if kind == "jump":
            add_chirp(mix, 0, 125, 260, 1180, 0.88, curve=2.1)
            add_chirp(mix, 20, 80, 620, 1620, 0.32, curve=1.8)
        elif kind == "spring":
            add_chirp(mix, 0, 190, 210, 960, 0.68, curve=1.6, vibrato_hz=18, vibrato_depth=0.12)
            add_chirp(mix, 95, 150, 380, 1540, 0.62, curve=1.8)
        elif kind == "vanish":
            for i, (f0, f1) in enumerate(((420, 1680), (520, 1920), (360, 1380), (600, 2100))):
                add_chirp(mix, i * 44, 58, f0, f1, 0.56, curve=2.2)
            add_filtered_noise(mix, 0, 180, 0.24, 601, lp_alpha=0.35, hp_alpha=0.88, burst_decay=2.0)
        else:  # boost
            for i in range(6):
                add_chirp(mix, i * 46, 75, 340 + i * 110, 1280 + i * 180, 0.55, curve=1.9)
            add_filtered_noise(mix, 0, 360, 0.32, 602, lp_alpha=0.26, hp_alpha=0.78, burst_decay=1.2)

    elif world == 7:  # 沙漠：温润陶土/沙丘「咚沙」拍弹 + 干细流沙（纯物理拟音）
        if kind == "jump":
            add_cavity_tap(mix, 0, 115, 190, 480, 0.86, pitch_bend=1.55)
            add_bp_noise(mix, 12, 95, 0.32, 711, center_hz=3200, sweep_to_hz=2100, q=1.8, burst_decay=2.1)
        elif kind == "spring":
            add_chirp(mix, 0, 270, 160, 620, 0.78, curve=0.85, vibrato_hz=19, vibrato_depth=0.11, harmonic2=0.12)
            add_cavity_tap(mix, 0, 90, 210, 520, 0.48, pitch_bend=1.3)
            add_bp_noise(mix, 20, 200, 0.34, 712, center_hz=2400, sweep_to_hz=4100, q=1.7, burst_decay=1.5)
        elif kind == "vanish":
            add_bp_noise(mix, 0, 250, 0.62, 713, center_hz=2900, sweep_to_hz=1200, q=1.4, burst_decay=1.3)
            for i, (fb, fr) in enumerate(((320, 740), (260, 600), (210, 480))):
                add_cavity_tap(mix, i * 56, 62, fb, fr, 0.44, pitch_bend=0.82)
        else:  # boost
            add_bp_noise(mix, 0, 380, 0.56, 714, center_hz=900, sweep_to_hz=3400, q=1.5, burst_decay=1.0)
            add_chirp(mix, 0, 330, 190, 980, 0.64, curve=1.15, harmonic2=0.14)

    else:  # world == 8 雷峰：厚实雷云低弹 + 干净静电脆珠（去掉刺耳 FM 噪点）
        if kind == "jump":
            add_chirp(mix, 0, 125, 145, 420, 0.86, curve=0.95, harmonic2=0.14)
            add_chirp(mix, 10, 48, 1280, 2480, 0.30, curve=1.8)
            add_bp_noise(mix, 0, 55, 0.24, 811, center_hz=4400, q=2.6, burst_decay=2.8)
        elif kind == "spring":
            add_chirp(mix, 0, 270, 130, 720, 0.78, curve=0.9, vibrato_hz=24, vibrato_depth=0.10, harmonic2=0.14)
            add_chirp(mix, 40, 140, 880, 2240, 0.36, curve=1.6)
            add_bp_noise(mix, 18, 150, 0.28, 812, center_hz=3600, sweep_to_hz=6200, q=2.4, burst_decay=1.8)
        elif kind == "vanish":
            add_chirp(mix, 0, 165, 280, 105, 0.64, curve=0.85, harmonic2=0.12)
            add_bp_noise(mix, 0, 220, 0.50, 813, center_hz=3400, sweep_to_hz=1400, q=1.8, burst_decay=1.5)
            for i, f in enumerate((1960, 1420, 980)):
                add_chirp(mix, i * 48, 38, f, f * 1.45, 0.28, curve=1.9)
        else:  # boost
            add_chirp(mix, 0, 350, 140, 1180, 0.68, curve=1.15, harmonic2=0.16)
            add_chirp(mix, 55, 220, 860, 2840, 0.32, curve=1.55)
            add_bp_noise(mix, 0, 370, 0.46, 814, center_hz=680, sweep_to_hz=4800, q=1.6, burst_decay=1.05)

    # Smooth tail cosine fade-out
    fade = min(n, int(round(0.035 * SAMPLE_RATE)))
    for i in range(fade):
        idx = n - fade + i
        t = i / max(1, fade - 1)
        mix[idx] *= 0.5 * (1.0 + math.cos(math.pi * t))
    return mix


def normalize(samples: list[float], target_peak_db: float) -> list[float]:
    peak = max((abs(s) for s in samples), default=0.0)
    if peak <= 1e-9:
        raise RuntimeError("Silent SFX buffer")
    scale = (10.0 ** (target_peak_db / 20.0)) / peak
    return [max(-1.0, min(1.0, s * scale)) for s in samples]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    refs = {}
    for kind in SFX_KINDS:
        dur, max_db, mean_db = probe_audio(REF_DIR / f"sfx_{kind}.mp3")
        refs[kind] = (dur, max_db, mean_db)
        print(f"Ref sfx_{kind}.mp3: dur={dur:.2f}s, max={max_db:.1f} dB")

    total_bytes = 0
    for world in range(1, 9):
        for kind in SFX_KINDS:
            ref_dur, ref_max, _ = refs[kind]
            raw = synth_world_sfx(world, kind)
            out_path = OUT_DIR / f"sfx_w{world}_{kind}.mp3"
            target_db = ref_max
            for _ in range(2):
                encode_mp3(normalize(raw, target_db), out_path)
                dur, max_db, _ = probe_audio(out_path)
                err = max_db - ref_max
                if abs(err) <= 0.3:
                    break
                target_db -= err
            if abs(max_db - ref_max) > 1.0:
                raise RuntimeError(f"{out_path.name} peak {max_db:.1f} dB deviates > 1 dB from {ref_max:.1f} dB")
            sz = out_path.stat().st_size
            total_bytes += sz
            print(f"  {out_path.name:20s} {sz:5,d} B  dur={dur:.2f}s  max={max_db:5.1f} dB (delta {max_db - ref_max:+.1f})")
    print(f"Generated 32 world platform SFX files: {total_bytes:,} B total")


if __name__ == "__main__":
    main()
