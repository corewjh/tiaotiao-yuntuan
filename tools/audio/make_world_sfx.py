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


def synth_world_sfx(world: int, kind: str) -> list[float]:
    dur_map = {"jump": 0.22, "spring": 0.34, "vanish": 0.28, "boost": 0.40}
    n = int(round(dur_map[kind] * SAMPLE_RATE))
    mix = [0.0] * n

    if world == 1:  # 花海：花瓣木琴 + 轻快花铃
        if kind == "jump":
            add_sample(mix, "samples_marimba", 76, 0, 0.85, 140)
            add_chirp(mix, 0, 110, 420, 740, 0.40, curve=0.75, harmonic2=0.15)
        elif kind == "spring":
            add_chirp(mix, 0, 260, 340, 1080, 0.50, curve=0.7, vibrato_hz=26, vibrato_depth=0.08)
            add_sample(mix, "samples", 76, 20, 0.70, 220)
            add_sample(mix, "samples", 83, 85, 0.85, 220)
        elif kind == "vanish":
            add_filtered_noise(mix, 0, 210, 0.45, 101, lp_alpha=0.35, hp_alpha=0.85, burst_decay=1.8)
            add_sample(mix, "samples", 84, 0, 0.65, 110)
            add_sample(mix, "samples", 79, 55, 0.55, 120)
            add_sample(mix, "samples", 74, 115, 0.45, 130)
        else:  # boost
            add_filtered_noise(mix, 0, 340, 0.32, 102, lp_alpha=0.22, hp_alpha=0.80, burst_decay=1.2)
            add_chirp(mix, 0, 320, 440, 1520, 0.35, curve=1.2)
            for i, m in enumerate((72, 76, 79, 84)):
                add_sample(mix, "samples", m, i * 48, 0.75, 190)

    elif world == 2:  # 夜林：星光风铃 + 晶莹钟声
        if kind == "jump":
            add_sample(mix, "samples", 81, 0, 0.90, 170)
            add_chirp(mix, 0, 95, 660, 1180, 0.28, curve=0.65)
        elif kind == "spring":
            add_chirp(mix, 0, 270, 480, 1560, 0.42, curve=0.8, vibrato_hz=22, vibrato_depth=0.06)
            add_sample(mix, "samples", 79, 0, 0.70, 200)
            add_sample(mix, "samples", 84, 70, 0.85, 240)
        elif kind == "vanish":
            add_filtered_noise(mix, 0, 220, 0.38, 201, lp_alpha=0.55, hp_alpha=0.92, burst_decay=1.7, crackle=0.35)
            for i, f in enumerate((1920, 1480, 1140)):
                add_chirp(mix, i * 48, 95, f, f * 0.78, 0.36, harmonic2=0.25)
        else:  # boost
            add_chirp(mix, 0, 360, 520, 2100, 0.36, curve=1.3, harmonic2=0.2)
            for i, m in enumerate((74, 79, 81, 84)):
                add_sample(mix, "samples", m, i * 44, 0.80, 210)
            add_filtered_noise(mix, 20, 300, 0.25, 202, lp_alpha=0.45, hp_alpha=0.88, burst_decay=1.4)

    elif world == 3:  # 荷塘：水滴清脆波纹 + 弹润荷叶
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

    elif world == 4:  # 海滩：清脆贝壳敲击 + 海浪沙砾
        if kind == "jump":
            add_sample(mix, "samples_marimba", 72, 0, 0.85, 120)
            add_chirp(mix, 0, 80, 620, 920, 0.45, curve=0.6, fm_ratio=2.4, fm_idx=1.8)
        elif kind == "spring":
            add_chirp(mix, 0, 250, 310, 1120, 0.55, curve=0.75, vibrato_hz=24, vibrato_depth=0.09, fm_ratio=1.5, fm_idx=1.2)
            add_sample(mix, "samples_marimba", 76, 0, 0.70, 140)
            add_sample(mix, "samples_marimba", 84, 75, 0.80, 180)
        elif kind == "vanish":
            add_filtered_noise(mix, 0, 220, 0.58, 401, lp_alpha=0.48, hp_alpha=0.82, burst_decay=1.9, crackle=0.55)
            for i, f in enumerate((1180, 920, 680)):
                add_chirp(mix, i * 42, 65, f, f * 0.7, 0.40, fm_ratio=2.7, fm_idx=2.0)
        else:  # boost
            add_filtered_noise(mix, 0, 380, 0.48, 402, lp_alpha=0.18, hp_alpha=0.55, burst_decay=1.0)
            for i, m in enumerate((72, 76, 79, 84)):
                add_sample(mix, "samples_marimba", m, i * 44, 0.82, 170)

    elif world == 5:  # 云端：金边竖琴 + 仙气和弦
        if kind == "jump":
            add_sample(mix, "samples_harp", 79, 0, 0.92, 180)
            add_filtered_noise(mix, 0, 90, 0.22, 501, lp_alpha=0.18, hp_alpha=0.82, burst_decay=2.2)
        elif kind == "spring":
            for i, m in enumerate((72, 76, 79, 84)):
                add_sample(mix, "samples_harp", m, i * 32, 0.78, 220)
            add_chirp(mix, 0, 260, 420, 1340, 0.34, curve=0.8)
        elif kind == "vanish":
            add_filtered_noise(mix, 0, 240, 0.40, 502, lp_alpha=0.16, hp_alpha=0.78, burst_decay=1.5)
            for i, m in enumerate((84, 79, 74)):
                add_sample(mix, "samples_harp", m, i * 50, 0.65, 140)
        else:  # boost
            for i, m in enumerate((64, 67, 72, 76, 79, 84)):
                add_sample(mix, "samples_harp", m, i * 36, 0.78, 230)
            add_filtered_noise(mix, 0, 350, 0.30, 503, lp_alpha=0.22, hp_alpha=0.80, burst_decay=1.2)

    elif world == 6:  # 天空海：晶莹泡泡啵啵声 + 弹性水母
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

    elif world == 7:  # 沙漠：砂岩低沉陶鼓 + 干沙沙声
        if kind == "jump":
            add_sample(mix, "samples_marimba", 64, 0, 0.90, 140)
            add_chirp(mix, 0, 110, 210, 420, 0.55, curve=0.7)
            add_filtered_noise(mix, 0, 75, 0.25, 701, lp_alpha=0.38, hp_alpha=0.72, burst_decay=2.5)
        elif kind == "spring":
            add_chirp(mix, 0, 280, 180, 680, 0.68, curve=0.75, vibrato_hz=22, vibrato_depth=0.10)
            add_sample(mix, "samples_marimba", 65, 0, 0.72, 160)
            add_sample(mix, "samples_marimba", 72, 80, 0.80, 200)
        elif kind == "vanish":
            add_filtered_noise(mix, 0, 250, 0.68, 702, lp_alpha=0.45, hp_alpha=0.70, burst_decay=1.5, crackle=0.65)
            add_chirp(mix, 0, 140, 320, 140, 0.42, curve=0.9)
        else:  # boost
            add_filtered_noise(mix, 0, 380, 0.52, 703, lp_alpha=0.26, hp_alpha=0.62, burst_decay=1.1)
            add_chirp(mix, 0, 320, 220, 980, 0.48, curve=1.1, harmonic2=0.22)
            for i, m in enumerate((65, 69, 72, 77)):
                add_sample(mix, "samples_marimba", m, i * 48, 0.75, 180)

    else:  # world == 8 雷峰：雷云石脉冲电火花 + 雷鸣
        if kind == "jump":
            add_chirp(mix, 0, 115, 280, 680, 0.62, curve=0.8, fm_ratio=3.1, fm_idx=2.6)
            add_filtered_noise(mix, 0, 65, 0.35, 801, lp_alpha=0.60, hp_alpha=0.86, burst_decay=2.6, crackle=0.45)
        elif kind == "spring":
            add_chirp(mix, 0, 270, 220, 1160, 0.62, curve=0.85, vibrato_hz=32, vibrato_depth=0.09, fm_ratio=2.0, fm_idx=3.2)
            add_filtered_noise(mix, 15, 160, 0.32, 802, lp_alpha=0.58, hp_alpha=0.84, burst_decay=2.0, crackle=0.5)
        elif kind == "vanish":
            add_filtered_noise(mix, 0, 240, 0.65, 803, lp_alpha=0.65, hp_alpha=0.85, burst_decay=1.7, crackle=0.40)
            add_chirp(mix, 0, 170, 560, 150, 0.48, curve=0.9, fm_ratio=3.5, fm_idx=3.4)
        else:  # boost
            add_chirp(mix, 0, 350, 190, 1580, 0.58, curve=1.2, fm_ratio=2.5, fm_idx=3.8)
            add_filtered_noise(mix, 0, 370, 0.48, 804, lp_alpha=0.52, hp_alpha=0.75, burst_decay=1.1, crackle=0.55)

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
