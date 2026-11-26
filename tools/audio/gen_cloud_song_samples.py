#!/usr/bin/env python3
"""M3.4 + M3.6e Chunk 66: Offline synthesizer for Cloud Song single-note samples (C4-C6, MIDI 60-84).

Timbres:
  - music_box (401 八音盒): minigame/subpkg_side4/samples/n<midi>.mp3
  - marimba   (402 马林巴): minigame/subpkg_side4/samples_marimba/n<midi>.mp3
  - harp      (403 竖琴):   minigame/subpkg_side4/samples_harp/n<midi>.mp3

Uses only Python stdlib + ffmpeg (no numpy required); deterministic synthesis.
Encodes mono 22.05 kHz CBR 48 kbps MP3.
Constraints: each file <= 6 KB (6144 B), each 25-file set <= 200 KB (204800 B).
"""
from array import array
import math
from pathlib import Path
import subprocess
import sys

SAMPLE_RATE = 22_050
MIN_MIDI = 60  # C4
MAX_MIDI = 84  # C6
BITRATE = "48k"
MAX_FILE_BYTES = 6 * 1024
MAX_SET_BYTES = 200 * 1024
SUBPKG_DIR = Path(__file__).resolve().parents[2] / "minigame/subpkg_side4"
OUT_DIR = SUBPKG_DIR / "samples"
OUT_DIR_MARIMBA = SUBPKG_DIR / "samples_marimba"
OUT_DIR_HARP = SUBPKG_DIR / "samples_harp"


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


def synth_marimba(midi: int) -> bytes:
    """M3.6e Chunk 66 (TODO(verify)): Synthesize one woody marimba bar strike as f32le PCM.

    Character: warm rosewood mallet strike, fundamental + ~3.9x (4th) + ~9.9x (10th) partials,
    fast decay (~0.35-0.40 s), crisp 1.5 ms attack.
    """
    freq = midi_to_hz(midi)
    span = (midi - MIN_MIDI) / (MAX_MIDI - MIN_MIDI)
    dur = 0.40 - 0.06 * span
    n = int(dur * SAMPLE_RATE)

    tau_fund = 0.145 - 0.042 * span
    nyquist = SAMPLE_RATE * 0.46
    partials = [
        (2.0 * math.pi * freq * mult / SAMPLE_RATE, amp, -1.0 / (tau * SAMPLE_RATE))
        for mult, amp, tau in (
            (1.000, 1.00, tau_fund),
            (2.000, 0.07, tau_fund * 0.36),      # subtle resonator tube warmth
            (3.930, 0.30, 0.042 - 0.012 * span), # classic arch-tuned marimba 4th (~3.9x)
            (9.880, 0.10, 0.016),                # crisp wooden 10th (~9.9x)
        )
        if freq * mult < nyquist
    ]

    # Short deterministic mallet-wood knock transient (3.5 ms decay)
    knock_w = 2.0 * math.pi * min(nyquist * 0.85, freq * 5.2 + 420.0) / SAMPLE_RATE
    knock_decay = -1.0 / (0.0035 * SAMPLE_RATE)
    attack_n = max(1, int(0.0015 * SAMPLE_RATE))
    release_n = max(1, int(0.020 * SAMPLE_RATE))
    raw = [0.0] * n
    peak = 0.0
    for i in range(n):
        v = 0.09 * math.sin(knock_w * i) * math.exp(knock_decay * i)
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

    scale = 0.86 / peak if peak > 0 else 1.0
    pcm = array("f", (v * scale for v in raw))
    return pcm.tobytes()


def synth_harp(midi: int) -> bytes:
    """M3.6e Chunk 66 (TODO(verify)): Synthesize one plucked concert harp string as f32le PCM.

    Character: warm plucked string with rapid high-harmonic rolloff and singing sustain tail.
    Note: at CBR 48 kbps (6,000 B/s), PCM duration is tuned to ~0.94 s so every encoded MP3 stays <= 6 KB
    while retaining a long exponential sustain envelope (tau ~ 0.56 s) extended further by WebAudio echo.
    """
    freq = midi_to_hz(midi)
    span = (midi - MIN_MIDI) / (MAX_MIDI - MIN_MIDI)
    dur = 0.94 - 0.04 * span
    n = int(dur * SAMPLE_RATE)

    tau_base = 0.58 - 0.12 * span
    nyquist = SAMPLE_RATE * 0.46
    partials = []
    for k in range(1, 10):
        # Slight natural nylon/gut string stretch; skip partials near Nyquist
        mult = k * (1.0 + 0.00016 * (k * k - 1))
        if freq * mult >= nyquist:
            break
        # Pluck at ~1/4 string length subtly softens 4th/8th harmonics for authentic harp warmth
        pluck_notch = 0.72 if k % 4 == 0 else 1.0
        amp = (1.0 / (k ** 1.48)) * pluck_notch
        tau = tau_base / (1.0 + 0.62 * ((k - 1) ** 1.38))
        # Slight harmonic phase offset softens peak crest factor
        phase = 0.18 * (k - 1)
        partials.append((2.0 * math.pi * freq * mult / SAMPLE_RATE, amp, -1.0 / (tau * SAMPLE_RATE), phase))

    attack_n = max(1, int(0.004 * SAMPLE_RATE))
    release_n = max(1, int(0.110 * SAMPLE_RATE))
    raw = [0.0] * n
    peak = 0.0
    for i in range(n):
        v = 0.0
        for w, amp, decay, phase in partials:
            v += amp * math.sin(w * i + phase) * math.exp(decay * i)
        if i < attack_n:
            v *= i / attack_n
        elif i >= n - release_n:
            # Smooth raised-cosine fadeout over tail so note releases gracefully
            t_rel = (n - 1 - i) / release_n
            v *= 0.5 * (1.0 - math.cos(math.pi * t_rel))
        raw[i] = v
        av = abs(v)
        if av > peak:
            peak = av

    scale = 0.85 / peak if peak > 0 else 1.0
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


INSTRUMENTS = {
    "music_box": (OUT_DIR, synth_music_box),
    "marimba": (OUT_DIR_MARIMBA, synth_marimba),
    "harp": (OUT_DIR_HARP, synth_harp),
}


def generate_instrument(name: str) -> tuple[int, int]:
    out_dir, synth_fn = INSTRUMENTS[name]
    out_dir.mkdir(parents=True, exist_ok=True)
    total = 0
    max_size = 0
    for midi in range(MIN_MIDI, MAX_MIDI + 1):
        out_path = out_dir / f"n{midi}.mp3"
        size = encode_mp3(synth_fn(midi), out_path)
        total += size
        max_size = max(max_size, size)
        if size > MAX_FILE_BYTES:
            raise RuntimeError(f"[{name}] {out_path.name} exceeds 6 KB ({size} B)")
    print(f"[{name}] {out_dir.name}: {MAX_MIDI - MIN_MIDI + 1} files, total={total} B, max={max_size} B")
    if total > MAX_SET_BYTES:
        raise RuntimeError(f"[{name}] Total samples exceed 200 KB ({total} B)")
    return total, max_size


def main() -> None:
    targets = sys.argv[1:] if len(sys.argv) > 1 else ["music_box", "marimba", "harp"]
    for name in targets:
        if name not in INSTRUMENTS:
            raise SystemExit(f"Unknown instrument '{name}'. Choose from: {', '.join(INSTRUMENTS)}")
        generate_instrument(name)


if __name__ == "__main__":
    main()
