#!/usr/bin/env python3
"""M3.4: Offline synthesizer for Cloud Song single-note samples (C4-C6, MIDI 60-84).

Timbre: Music Box (八音盒 / celesta-like plucked steel tine).
Uses only Python stdlib + ffmpeg (no numpy required); deterministic synthesis.
Encodes mono 22.05 kHz CBR 48 kbps MP3 into minigame/subpkg_side4/samples/n<midi>.mp3.
Constraints: each file <= 6 KB, total 25 files <= 200 KB.
"""
from array import array
import math
from pathlib import Path
import subprocess

SAMPLE_RATE = 22_050
MIN_MIDI = 60  # C4
MAX_MIDI = 84  # C6
BITRATE = "48k"
OUT_DIR = Path(__file__).resolve().parents[2] / "minigame/subpkg_side4/samples"


def midi_to_hz(midi: int) -> float:
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def synth_music_box(midi: int) -> bytes:
    """Synthesize one warm, crystalline music-box tine pluck as f32le PCM."""
    freq = midi_to_hz(midi)
    span = (midi - MIN_MIDI) / (MAX_MIDI - MIN_MIDI)
    dur = 0.78 - 0.12 * span
    n = int(dur * SAMPLE_RATE)

    tau_base = 0.28 - 0.08 * span
    nyquist = SAMPLE_RATE * 0.46
    partials = [
        (2.0 * math.pi * freq * mult / SAMPLE_RATE, amp, -1.0 / (tau * SAMPLE_RATE))
        for mult, amp, tau in (
            (1.000, 1.00, tau_base),
            (2.001, 0.34, tau_base * 0.48),
            (3.004, 0.14, tau_base * 0.24),
            (4.012, 0.06, tau_base * 0.13),
            (6.270, 0.04, 0.028),
        )
        if freq * mult < nyquist
    ]

    attack_n = max(1, int(0.002 * SAMPLE_RATE))
    release_n = max(1, int(0.025 * SAMPLE_RATE))
    raw = [0.0] * n
    peak = 0.0
    for i in range(n):
        v = 0.0
        for w, amp, decay in partials:
            v += amp * math.sin(w * i) * math.exp(decay * i)
        if i < attack_n:
            v *= i / attack_n
        elif i >= n - release_n:
            v *= (n - 1 - i) / release_n
        raw[i] = v
        av = abs(v)
        if av > peak:
            peak = av

    scale = 0.84 / peak if peak > 0 else 1.0
    pcm = array("f", (v * scale for v in raw))
    return pcm.tobytes()


def encode_mp3(pcm_bytes: bytes, out_path: Path) -> int:
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-f", "f32le", "-ar", str(SAMPLE_RATE), "-ac", "1", "-i", "pipe:0",
            "-codec:a", "libmp3lame", "-b:a", BITRATE, "-write_xing", "0",
            "-id3v2_version", "0", str(out_path),
        ],
        input=pcm_bytes,
        check=True,
    )
    return out_path.stat().st_size


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    total = 0
    max_size = 0
    for midi in range(MIN_MIDI, MAX_MIDI + 1):
        out_path = OUT_DIR / f"n{midi}.mp3"
        size = encode_mp3(synth_music_box(midi), out_path)
        total += size
        max_size = max(max_size, size)
        print(f"n{midi}.mp3: {size} B ({midi_to_hz(midi):.2f} Hz)")
        if size > 6 * 1024:
            raise RuntimeError(f"{out_path.name} exceeds 6 KB ({size} B)")
    print(f"Total: {MAX_MIDI - MIN_MIDI + 1} files, {total} B (max {max_size} B)")
    if total > 200 * 1024:
        raise RuntimeError(f"Total samples exceed 200 KB ({total} B)")


if __name__ == "__main__":
    main()
