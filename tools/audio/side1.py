"""Compose the original 64-second M3.1 loop. Requires NumPy and FFmpeg."""
from pathlib import Path
import subprocess

import numpy as np

SAMPLE_RATE = 44_100
BEAT = 0.5
BARS = 32
LOOP_SAMPLES = int(BARS * 4 * BEAT * SAMPLE_RATE)
CHORDS = (
    (45, 57, 60, 64), (41, 57, 60, 65), (48, 55, 60, 64), (43, 55, 59, 62),
    (45, 57, 60, 64), (38, 57, 62, 65), (41, 57, 60, 65), (40, 56, 59, 64),
)
MELODY = (
    (76, 79, 84, 83), (81, 76, 77, 81), (79, 76, 74, 72), (74, 79, 77, 74),
    (72, 76, 81, 84), (86, 81, 77, 81), (84, 81, 79, 76), (80, 83, 76, 80),
)
OUTPUT = Path(__file__).resolve().parents[2] / "minigame/subpkg_side1/bgm_weather.mp3"


def main():
    stereo = np.zeros((LOOP_SAMPLES, 2), dtype=np.float32)

    def note(midi, beat, duration, gain, pan, decay, overtone):
        length = round(duration * BEAT * SAMPLE_RATE)
        t = np.arange(length) / SAMPLE_RATE
        pulse = 2 * np.pi * 440 * 2 ** ((midi - 69) / 12) * t
        envelope = np.minimum(1, t / 0.009) * np.minimum(1, (t[-1] - t) / 0.023) * np.exp(-t * decay)
        signal = (np.sin(pulse) + overtone * np.sin(pulse * 2.006)) * envelope * gain
        start = round(beat * BEAT * SAMPLE_RATE)
        indexes = (start + np.arange(length)) % LOOP_SAMPLES
        stereo[indexes, 0] += signal * np.sqrt((1 - pan) / 2)
        stereo[indexes, 1] += signal * np.sqrt((1 + pan) / 2)

    for bar in range(BARS):
        root, *chord = CHORDS[bar % len(CHORDS)]
        start = 4 * bar
        note(root, start, 3.2, 0.46, 0, 1.75, 0.07)
        for voice, tone in enumerate(chord):
            note(tone, start, 4.4, 0.18, (voice - 1) * 0.45, 0.7, 0.055)
        phrase = MELODY[bar % len(MELODY)]
        for beat, tone in enumerate(phrase if bar < 16 else (phrase[1], phrase[0], phrase[3], phrase[2])):
            pan = 0.28 * (-1) ** beat
            note(tone, start + beat, 1.22, 0.36, pan, 4.5, 0.18)
            note(chord[beat % 3] + 12, start + beat + 0.5, 0.63, 0.21, -pan, 9.0, 0.28)

    stereo *= 0.79 / np.max(np.abs(stereo))
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "f32le", "-ar", str(SAMPLE_RATE), "-ac", "2", "-i", "pipe:0",
        "-af", "volume=-0.4dB", "-codec:a", "libmp3lame", "-b:a", "128k", str(OUTPUT),
    ], input=stereo.tobytes(), check=True)


if __name__ == "__main__":
    main()
