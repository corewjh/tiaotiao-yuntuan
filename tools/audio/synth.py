#!/usr/bin/env python3
"""Full audio synthesis for WeChat mini-game 'Tiaotiao Yuntuan' (Jumping Cloud), v2.
All sounds are procedurally synthesized from sine waves + filtered noise with
numpy/scipy. No third-party samples, loops, or existing melodies are used.
Every melody/harmony below is an original composition written for this game.

v2 changes (2026-11-15 user feedback):
- sfx_jump: short rebound at the tail (pitch dips then rises), no added highs.
- sfx_double_jump: sparkle pings -4dB and shortened to end by 0.25s, overall -1dB.
- sfx_enemy_hit: thump fundamental raised to 280Hz+, mid body at 320Hz, chirp +5dB.
- bgm_morning: no master fade-out; loop continuity uses tail fold-back (the
  1.0s decay past the loop point is folded onto the first 1.0s), so the last
  bar runs at full energy into the loop point and the boundary is
  sample-continuous.
"""
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
import os

SR = 44100
OUT = os.path.expanduser("~/workspace/tiaotiao-yuntuan/audio/wav")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(42)

def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)

def lowpass(x, cutoff):
    sos = butter(4, cutoff, btype="lowpass", fs=SR, output="sos")
    return sosfilt(sos, x)

def highpass(x, cutoff):
    sos = butter(4, cutoff, btype="highpass", fs=SR, output="sos")
    return sosfilt(sos, x)

def bandpass(x, lo, hi):
    sos = butter(4, [lo, hi], btype="bandpass", fs=SR, output="sos")
    return sosfilt(sos, x)

def sweep_sine(f0, f1, dur, gain=1.0, tau=None, attack=0.003):
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = f0 * (f1 / f0) ** (t / dur)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sig = np.sin(phase)
    env = np.ones(n)
    a = max(1, int(attack * SR))
    env[:a] = np.linspace(0, 1, a)
    if tau:
        env *= np.exp(-t / tau)
    else:
        env *= np.exp(-3.0 * t / dur)
    return gain * sig * env

def tone(freq, dur, gain=1.0, harmonics=((1, 1.0, 0.35), (2, 0.5, 0.18), (3, 0.25, 0.10), (4, 0.12, 0.06)), attack=0.004, tau_scale=1.0):
    """Additive tone: harmonics as (multiple, amp, tau). tau_scale shortens decays."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for mult, amp, tau in harmonics:
        sig += amp * np.sin(2 * np.pi * freq * mult * t) * np.exp(-t / (tau * tau_scale))
    a = max(1, int(attack * SR))
    env = np.ones(n)
    env[:a] = np.linspace(0, 1, a)
    sig *= env
    return gain * sig

def noise_burst(dur, gain=1.0, tau=0.05, attack=0.002):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = rng.standard_normal(n)
    env = np.ones(n)
    a = max(1, int(attack * SR))
    env[:a] = np.linspace(0, 1, a)
    env *= np.exp(-t / tau)
    return gain * sig * env

def add_at(mix, sig, start_sec):
    s = int(start_sec * SR)
    e = min(len(mix), s + len(sig))
    if e > s:
        mix[s:e] += sig[: e - s]
    return mix

def normalize(x, target_rms_db=-20.0, peak_db=-2.5, soft_limit_db=None):
    peak = np.max(np.abs(x))
    if peak == 0:
        return x
    rms = np.sqrt(np.mean(x ** 2))
    target_rms = 10 ** (target_rms_db / 20.0)
    x = x * (target_rms / max(rms, 1e-9))
    if soft_limit_db is not None:
        # gentle 4:1 soft limiting above the threshold: tames the crest
        # (transient peaks) without lowering overall loudness
        t = 10 ** (soft_limit_db / 20.0)
        a = np.abs(x)
        over = a > t
        x = np.where(over, np.sign(x) * (t + (a - t) * 0.25), x)
    peak = np.max(np.abs(x))
    limit = 10 ** (peak_db / 20.0)
    if peak > limit:
        x = x * (limit / peak)
    return x

def write_wav(name, x):
    x = np.clip(x, -0.99, 0.99)
    wavfile.write(os.path.join(OUT, name + ".wav"), SR, (x * 32767).astype(np.int16))
    print(f"{name}: {len(x)/SR:.3f}s peak={20*np.log10(np.max(np.abs(x))):.1f}dBFS rms={20*np.log10(np.sqrt(np.mean(x**2))):.1f}dBFS")

# ================= SFX =================
def sfx_jump():
    dur = 0.28
    mix = np.zeros(int(dur * SR))
    body = sweep_sine(260, 540, 0.28, gain=0.9, tau=0.09)
    body += sweep_sine(520, 1080, 0.28, gain=0.22, tau=0.05)
    mix[: len(body)] += body
    puff = lowpass(noise_burst(0.18, gain=0.35, tau=0.06), 900)
    mix[: len(puff)] += puff
    # v2 rebound: pitch dips slightly then rises again at the tail, no highs
    add_at(mix, sweep_sine(430, 370, 0.04, gain=0.30, tau=0.03), 0.20)
    add_at(mix, sweep_sine(370, 500, 0.04, gain=0.30, tau=0.03), 0.24)
    return normalize(mix)

def sfx_double_jump():
    dur = 0.38
    mix = np.zeros(int(dur * SR))
    mix[: int(0.30 * SR)] += sweep_sine(520, 1350, 0.30, gain=0.50, tau=0.12)
    whoosh = highpass(noise_burst(0.30, gain=0.25, tau=0.10), 1500)
    mix[: len(whoosh)] += whoosh
    # v2: sparkle pings -4dB, all done by 0.25s
    for t0, f in [(0.11, 2093), (0.15, 2637), (0.19, 3136)]:
        ping = tone(f, 0.06, gain=0.20, harmonics=((1, 1.0, 0.03), (2, 0.25, 0.02)))
        add_at(mix, ping, t0)
    return normalize(mix, target_rms_db=-22.0, soft_limit_db=-10.0)

def sfx_medal_1():
    dur = 0.35
    mix = np.zeros(int(dur * SR))
    add_at(mix, tone(880.0, 0.16, gain=0.7, harmonics=((1, 1.0, 0.08), (2, 0.4, 0.04), (3, 0.15, 0.02))), 0.0)
    add_at(mix, tone(1318.5, 0.28, gain=0.8, harmonics=((1, 1.0, 0.12), (2, 0.35, 0.05), (3, 0.12, 0.03))), 0.07)
    add_at(mix, tone(2637.0, 0.06, gain=0.15, harmonics=((1, 1.0, 0.03),)), 0.07)
    return normalize(mix)

def _medal(freq1, freq2):
    dur = 0.35
    mix = np.zeros(int(dur * SR))
    add_at(mix, tone(freq1, 0.16, gain=0.7, harmonics=((1, 1.0, 0.08), (2, 0.4, 0.04), (3, 0.15, 0.02))), 0.0)
    add_at(mix, tone(freq2, 0.28, gain=0.8, harmonics=((1, 1.0, 0.12), (2, 0.35, 0.05), (3, 0.12, 0.03))), 0.07)
    add_at(mix, tone(freq2 * 2, 0.06, gain=0.15, harmonics=((1, 1.0, 0.03),)), 0.07)
    return normalize(mix)

def sfx_medal_2():
    return _medal(1046.5, 1568.0)   # C6 -> G6, one step above medal_1

def sfx_medal_3():
    return _medal(1174.7, 1760.0)   # D6 -> A6, one step above medal_2

def sfx_enemy_hit():
    dur = 0.32
    mix = np.zeros(int(dur * SR))
    # v2: thump fundamental above 200Hz so phone speakers can reproduce it
    thump = sweep_sine(280, 150, 0.20, gain=1.0, tau=0.07, attack=0.002)
    mix[: len(thump)] += thump
    # mid body at 320Hz for small speakers
    add_at(mix, tone(320, 0.12, gain=0.45, harmonics=((1, 1.0, 0.05), (2, 0.3, 0.03))), 0.0)
    burst = lowpass(noise_burst(0.10, gain=0.8, tau=0.03, attack=0.001), 1200)
    mix[: len(burst)] += burst
    # v2: comedic up-chirp +5dB so it is no longer masked
    chirp = sweep_sine(380, 880, 0.12, gain=0.57, tau=0.05)
    add_at(mix, chirp, 0.04)
    return normalize(mix)

def sfx_hurt():
    dur = 0.45
    mix = np.zeros(int(dur * SR))
    thud = sweep_sine(210, 85, 0.20, gain=0.8, tau=0.08, attack=0.002)
    mix[: len(thud)] += thud
    mix[: int(0.12 * SR)] += lowpass(noise_burst(0.12, gain=0.4, tau=0.05), 700)
    d = 0.35
    nn = int(d * SR)
    t = np.arange(nn) / SR
    vib = 1.0 + 0.06 * np.sin(2 * np.pi * 11 * t) * (t / d)
    freq = (480 * (170 / 480) ** (t / d)) * vib
    phase = 2 * np.pi * np.cumsum(freq) / SR
    slide = np.sin(phase) * np.exp(-t / 0.18)
    slide2 = np.sin(phase * 1.005) * np.exp(-t / 0.18) * 0.25
    a = int(0.005 * SR)
    slide[:a] *= np.linspace(0, 1, a)
    add_at(mix, 0.55 * slide + 0.55 * slide2, 0.10)
    mix = lowpass(mix, 1100)
    return normalize(mix)

def sfx_spring():
    # exaggerated spring "boing": fast rise, wobbling fall
    dur = 0.38
    mix = np.zeros(int(dur * SR))
    add_at(mix, sweep_sine(160, 720, 0.14, gain=0.8, tau=0.08, attack=0.002), 0.0)
    add_at(mix, sweep_sine(720, 240, 0.24, gain=0.7, tau=0.10), 0.14)
    add_at(mix, sweep_sine(320, 1440, 0.14, gain=0.18, tau=0.06), 0.0)
    add_at(mix, lowpass(noise_burst(0.10, gain=0.25, tau=0.04), 800), 0.0)
    return normalize(mix)

def sfx_boost():
    # through a boost ring: fast upward rush
    dur = 0.45
    mix = np.zeros(int(dur * SR))
    mix[: int(0.38 * SR)] += sweep_sine(300, 1600, 0.38, gain=0.55, tau=0.15)
    whoosh = highpass(noise_burst(0.40, gain=0.45, tau=0.12), 1200)
    # rising whoosh envelope: fade in then out
    n = len(whoosh)
    env = np.concatenate([np.linspace(0, 1, n // 2), np.linspace(1, 0, n - n // 2)])
    mix[:n] += whoosh * env
    add_at(mix, tone(2400, 0.08, gain=0.25, harmonics=((1, 1.0, 0.04),)), 0.34)
    return normalize(mix)

def sfx_ring_score():
    # through a score ring: clear bell + shatter
    dur = 0.40
    mix = np.zeros(int(dur * SR))
    add_at(mix, tone(1568.0, 0.30, gain=0.75, harmonics=((1, 1.0, 0.15), (2, 0.4, 0.07), (3, 0.15, 0.04))), 0.0)
    add_at(mix, tone(2093.0, 0.20, gain=0.35, harmonics=((1, 1.0, 0.08),)), 0.02)
    shatter = highpass(noise_burst(0.10, gain=0.28, tau=0.03, attack=0.001), 5000)
    add_at(mix, shatter, 0.10)
    for t0, f in [(0.12, 3000), (0.17, 3600)]:
        add_at(mix, tone(f, 0.05, gain=0.18, harmonics=((1, 1.0, 0.02),)), t0)
    return normalize(mix)

def sfx_medal_scatter():
    # medals spill everywhere: a cascade of small dings, falling in pitch
    dur = 0.50
    mix = np.zeros(int(dur * SR))
    for t0, f in [(0.00, 1318), (0.07, 1175), (0.14, 1046), (0.22, 988), (0.30, 880), (0.38, 784)]:
        add_at(mix, tone(f, 0.09, gain=0.5, harmonics=((1, 1.0, 0.04), (2, 0.35, 0.02))), t0)
        add_at(mix, highpass(noise_burst(0.02, gain=0.12, tau=0.008, attack=0.001), 4000), t0)
    return normalize(mix)

def sfx_vanish():
    # cloud platform dissolves: airy "sssh"
    dur = 0.32
    mix = np.zeros(int(dur * SR))
    air = bandpass(noise_burst(0.30, gain=0.85, tau=0.10), 800, 3200)
    mix[: len(air)] += air
    add_at(mix, sweep_sine(900, 500, 0.25, gain=0.15, tau=0.10), 0.02)
    return normalize(mix)

def sfx_spike():
    # touching spikes: sharp and very short
    dur = 0.15
    mix = np.zeros(int(dur * SR))
    add_at(mix, sweep_sine(2000, 1200, 0.08, gain=0.7, tau=0.03, attack=0.001), 0.0)
    add_at(mix, highpass(noise_burst(0.05, gain=0.5, tau=0.015, attack=0.001), 4000), 0.0)
    return normalize(mix)

def sfx_inv_get():
    # invincibility orb: bright rising arpeggio
    dur = 0.50
    mix = np.zeros(int(dur * SR))
    for i, f in enumerate([1046.5, 1318.5, 1568.0, 2093.0]):
        add_at(mix, tone(f, 0.16, gain=0.6, harmonics=((1, 1.0, 0.10), (2, 0.4, 0.05), (3, 0.15, 0.03))), i * 0.07)
    add_at(mix, tone(2637.0, 0.12, gain=0.25, harmonics=((1, 1.0, 0.06),)), 0.30)
    return normalize(mix)

def sfx_extra_life():
    # +1 life: cheerful three-note horn (G4 -> C5 -> E5)
    dur = 0.55
    mix = np.zeros(int(dur * SR))
    horn = ((1, 1.0, 0.30), (2, 0.55, 0.20), (3, 0.35, 0.12), (4, 0.20, 0.08))
    for i, f in enumerate([392.0, 523.25, 659.25]):
        add_at(mix, tone(f, 0.20 if i < 2 else 0.25, gain=0.55, harmonics=horn), i * 0.15)
    return normalize(mix)

def sfx_time_warn():
    # soft tick-tock, not harsh, once per second in game
    dur = 0.12
    mix = np.zeros(int(dur * SR))
    add_at(mix, tone(1000, 0.07, gain=0.45, harmonics=((1, 1.0, 0.02),)), 0.0)
    add_at(mix, tone(1500, 0.04, gain=0.12, harmonics=((1, 1.0, 0.015),)), 0.0)
    return normalize(mix)

def sfx_death():
    # sad but cute descending slide
    dur = 0.75
    mix = np.zeros(int(dur * SR))
    thud = sweep_sine(150, 70, 0.15, gain=0.4, tau=0.06, attack=0.002)
    mix[: len(thud)] += thud
    d = 0.60
    nn = int(d * SR)
    t = np.arange(nn) / SR
    vib = 1.0 + 0.05 * np.sin(2 * np.pi * 8 * t) * (t / d)
    freq = (600 * (180 / 600) ** (t / d)) * vib
    phase = 2 * np.pi * np.cumsum(freq) / SR
    slide = np.sin(phase) * np.exp(-t / 0.25)
    a = int(0.005 * SR)
    slide[:a] *= np.linspace(0, 1, a)
    add_at(mix, 0.6 * slide, 0.08)
    mix = lowpass(mix, 1600)
    return normalize(mix)

def sfx_clear():
    # victory phrase, 2.5s: C5 E5 G5 C6 fanfare + sparkle
    dur = 2.5
    mix = np.zeros(int(dur * SR))
    bright = ((1, 1.0, 0.35), (2, 0.5, 0.20), (3, 0.25, 0.10))
    notes = [(0.00, 523.25, 0.35), (0.35, 659.25, 0.35), (0.70, 783.99, 0.35), (1.05, 1046.5, 1.10)]
    for t0, f, d in notes:
        add_at(mix, tone(f, d, gain=0.6, harmonics=bright), t0)
        add_at(mix, sweep_sine(120, 70, 0.08, gain=0.20, tau=0.03, attack=0.002), t0)
    add_at(mix, tone(1046.5, 1.10, gain=0.25, harmonics=((1, 1.0, 0.35),)), 1.05)
    for i, f in enumerate([1318.5, 1568.0, 2093.0]):
        add_at(mix, tone(f, 0.25, gain=0.30, harmonics=((1, 1.0, 0.10),)), 1.30 + i * 0.12)
    return normalize(mix)

def sfx_gameover():
    # low phrase, 2.5s: A4 F4 E4 A3, soft and warm
    dur = 2.5
    mix = np.zeros(int(dur * SR))
    soft = ((1, 1.0, 0.45), (2, 0.35, 0.25), (3, 0.12, 0.12))
    notes = [(0.00, 440.0, 0.50), (0.50, 349.23, 0.50), (1.00, 329.63, 0.50), (1.50, 220.0, 0.95)]
    for t0, f, d in notes:
        add_at(mix, tone(f, d, gain=0.55, harmonics=soft), t0)
    # gentle low pad under the phrase
    pad = np.zeros(int(dur * SR))
    for f in [110.0, 164.81, 220.0]:
        pad += np.sin(2 * np.pi * f * np.arange(int(dur * SR)) / SR) * 0.05
    pad *= np.minimum(np.linspace(0, 1, int(0.3 * SR)).tolist() + [1.0] * (int(dur * SR) - int(0.3 * SR)),
                      np.concatenate([np.ones(int(dur * SR) - int(0.4 * SR)), np.linspace(1, 0, int(0.4 * SR))]))
    mix += pad
    mix = lowpass(mix, 2400)
    return normalize(mix)

def sfx_ui_tap():
    dur = 0.12
    mix = np.zeros(int(dur * SR))
    add_at(mix, sweep_sine(700, 500, 0.08, gain=0.6, tau=0.03, attack=0.002), 0.0)
    add_at(mix, lowpass(noise_burst(0.05, gain=0.20, tau=0.02), 1200), 0.0)
    return normalize(mix)

def sfx_ui_back():
    dur = 0.12
    mix = np.zeros(int(dur * SR))
    add_at(mix, sweep_sine(520, 380, 0.08, gain=0.6, tau=0.03, attack=0.002), 0.0)
    add_at(mix, lowpass(noise_burst(0.05, gain=0.20, tau=0.02), 1200), 0.0)
    return normalize(mix)

def sfx_score_tick():
    # very short "da" for fast score roll; no tail so it can repeat rapidly
    dur = 0.07
    mix = np.zeros(int(dur * SR))
    add_at(mix, tone(1500, 0.045, gain=0.5, harmonics=((1, 1.0, 0.015),)), 0.0)
    return normalize(mix)

SFX = [
    ("sfx_jump", sfx_jump), ("sfx_double_jump", sfx_double_jump),
    ("sfx_medal_1", sfx_medal_1), ("sfx_medal_2", sfx_medal_2),
    ("sfx_medal_3", sfx_medal_3), ("sfx_enemy_hit", sfx_enemy_hit),
    ("sfx_hurt", sfx_hurt), ("sfx_spring", sfx_spring),
    ("sfx_boost", sfx_boost), ("sfx_ring_score", sfx_ring_score),
    ("sfx_medal_scatter", sfx_medal_scatter), ("sfx_vanish", sfx_vanish),
    ("sfx_spike", sfx_spike), ("sfx_inv_get", sfx_inv_get),
    ("sfx_extra_life", sfx_extra_life), ("sfx_time_warn", sfx_time_warn),
    ("sfx_death", sfx_death), ("sfx_clear", sfx_clear),
    ("sfx_gameover", sfx_gameover), ("sfx_ui_tap", sfx_ui_tap),
    ("sfx_ui_back", sfx_ui_back), ("sfx_score_tick", sfx_score_tick),
]
for name, fn in SFX:
    write_wav(name, fn())
print(f"{len(SFX)} SFX done.")

# ================= BGM engine =================
def pan_gains(pan):
    ang = (pan + 1) * np.pi / 4
    return np.cos(ang), np.sin(ang)

def add_stereo(mixL, mixR, sig, start_sec, pan=0.0, gain=1.0):
    gl, gr = pan_gains(pan)
    s = int(start_sec * SR)
    e = min(len(mixL), s + len(sig))
    if e > s:
        seg = sig[: e - s] * gain
        mixL[s:e] += seg * gl
        mixR[s:e] += seg * gr

def piano_note(freq, dur, tau_scale=1.0):
    return tone(freq, dur, gain=1.0,
                harmonics=((1, 1.0, 0.40), (2, 0.45, 0.20), (3, 0.22, 0.11), (4, 0.10, 0.06)),
                attack=0.005, tau_scale=tau_scale)

def glock_note(freq, dur):
    return tone(freq, dur, gain=1.0,
                harmonics=((1, 1.0, 0.12), (3, 0.30, 0.05), (4, 0.12, 0.03)),
                attack=0.002)

def xylo_note(freq, dur):
    return tone(freq, dur, gain=1.0,
                harmonics=((1, 1.0, 0.09), (4, 0.35, 0.04)),
                attack=0.002)

def bass_note(freq, dur, tau_scale=1.0):
    return tone(freq, dur, gain=1.0,
                harmonics=((1, 1.0, 0.50), (2, 0.35, 0.25)),
                attack=0.008, tau_scale=tau_scale)

def render_bgm(name, bpm, chords8, melody_bars, *, pad_gain=0.10, arp_gain=0.20,
               melody_gain=0.55, glock_gain=0.16, bass_gain=0.42, tick_on=True,
               tick_gain=0.10, tick_beats=(1, 3), thump_on=True, bass_pattern="half",
               arp_step=0.5, mel_tau_scale=1.0):
    """Render one seamless-loop BGM. Loop continuity uses tail fold-back: the mix
    is rendered 1.0s past the loop point and that decaying tail is folded onto
    the first 1.0s, so the final bar's decay continues under the next cycle's
    downbeat instead of being faded out. The loop point is therefore
    sample-continuous (last sample == first sample) with no volume dip."""
    beat = 60.0 / bpm
    bar = 4 * beat
    n_bars = len(melody_bars)
    total = n_bars * bar
    tail = 1.0
    n_total = int((total + tail) * SR)
    mixL = np.zeros(n_total)
    mixR = np.zeros(n_total)
    for b in range(n_bars):
        root, tones = chords8[b % 8]
        bar_start = b * bar
        last = (b == n_bars - 1)
        # Pad: soft whole-bar triad, gentle attack, release in last 0.25 s
        for j, tm in enumerate(tones):
            nn = int(bar * SR)
            t = np.arange(nn) / SR
            sig = np.sin(2 * np.pi * mtof(tm) * t) * pad_gain
            env = np.ones(nn)
            a = int(0.12 * SR)
            env[:a] = np.linspace(0, 1, a)
            r = int(0.25 * SR)
            env[-r:] = np.linspace(1, 0, r)
            add_stereo(mixL, mixR, sig * env, bar_start, pan=-0.45 + 0.45 * j, gain=1.0)
        # Bass
        if bass_pattern == "half":
            add_stereo(mixL, mixR, bass_note(mtof(root), 1.6 * beat),
                       bar_start, pan=0.0, gain=bass_gain)
            add_stereo(mixL, mixR, bass_note(mtof(root + 7), 1.6 * beat),
                       bar_start + 2 * beat, pan=0.0, gain=bass_gain * 0.8)
        else:  # eighth-note drive: root/fifth alternating
            for i in range(8):
                rm = root if i % 2 == 0 else root + 7
                add_stereo(mixL, mixR, bass_note(mtof(rm), 0.45 * beat),
                           bar_start + i * 0.5 * beat, pan=0.0, gain=bass_gain * 0.75)
        # Xylophone arpeggio
        arp_cycle = [tones[0] + 12, tones[1] + 12, tones[2] + 12, tones[1] + 12]
        n_steps = int(4 / arp_step)
        for i in range(n_steps):
            pan = -0.4 if i % 2 == 0 else 0.4
            add_stereo(mixL, mixR, xylo_note(mtof(arp_cycle[i % 4]), 0.9 * arp_step * beat),
                       bar_start + i * arp_step * beat, pan=pan, gain=arp_gain)
        # Melody: piano + glockenspiel doubling +12
        t_cursor = bar_start
        for midi_note, beats in melody_bars[b]:
            d = beats * beat
            add_stereo(mixL, mixR, piano_note(mtof(midi_note), d * 1.05, tau_scale=mel_tau_scale),
                       t_cursor, pan=0.0, gain=melody_gain)
            add_stereo(mixL, mixR, glock_note(mtof(midi_note + 12), min(d, 0.5)),
                       t_cursor, pan=0.1, gain=glock_gain)
            t_cursor += d
        # Percussion
        if thump_on:
            add_stereo(mixL, mixR, sweep_sine(120, 70, 0.09, gain=0.22, tau=0.04, attack=0.002),
                       bar_start, pan=0.0, gain=1.0)
        if tick_on:
            for bb in tick_beats:
                tick = highpass(noise_burst(0.03, gain=tick_gain, tau=0.012, attack=0.001), 6000)
                add_stereo(mixL, mixR, tick, bar_start + bb * beat, pan=0.0, gain=1.0)
    stereo = np.stack([mixL, mixR], axis=1)
    peak = np.max(np.abs(stereo))
    stereo = stereo * (0.85 / peak)
    # Tail fold-back: the 1.0s of decay past the loop point is added onto the
    # first 1.0s, then the file is cut at exactly `total` seconds.
    n_tail = int(tail * SR)
    n_loop = int(total * SR)
    stereo[:n_tail] += stereo[n_loop:n_loop + n_tail]
    stereo = stereo[:n_loop]
    peak = np.max(np.abs(stereo))
    if peak > 0.85:
        stereo = stereo * (0.85 / peak)
    wavfile.write(os.path.join(OUT, name + ".wav"), SR, (np.clip(stereo, -0.99, 0.99) * 32767).astype(np.int16))
    print(f"{name}: {total:.1f}s peak={20*np.log10(np.max(np.abs(stereo))):.1f}dBFS rms={20*np.log10(np.sqrt(np.mean(stereo**2))):.1f}dBFS")

# ================= BGM tracks (all original melodies) =================
# --- bgm_morning: 120 BPM, C major, 32 bars, 64.0s ---
MORNING_CHORDS = [
    (48, [60, 64, 67]), (43, [59, 62, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]),
    (48, [60, 64, 67]), (41, [57, 60, 65]), (38, [57, 62, 65]), (43, [59, 62, 67]),
]
MORNING_A = [
    [(76, 1), (79, 1), (84, 1), (83, 1)],
    [(81, 1.5), (79, 0.5), (76, 1), (74, 1)],
    [(76, 1), (77, 1), (79, 2)],
    [(81, 2), (79, 1), (76, 1)],
    [(74, 1), (76, 1), (77, 1), (79, 1)],
    [(81, 1), (84, 1), (83, 1), (81, 1)],
    [(79, 1.5), (76, 0.5), (74, 1), (76, 1)],
    [(72, 2), (76, 1), (79, 1)],
]
MORNING_AP = [list(b) for b in MORNING_A]
MORNING_AP[7] = [(76, 2), (72, 2)]
MORNING_B = [
    [(84, 1), (83, 1), (81, 1), (79, 1)],
    [(81, 1), (79, 1), (76, 1), (79, 1)],
    [(84, 2), (81, 1), (79, 1)],
    [(81, 1), (83, 1), (84, 2)],
    [(86, 1), (84, 1), (83, 1), (81, 1)],
    [(79, 2), (81, 1), (83, 1)],
    [(84, 1.5), (83, 0.5), (81, 1), (79, 1)],
    [(76, 2), (74, 1), (72, 1)],
]
MORNING_AF = [list(b) for b in MORNING_A]
MORNING_AF[7] = [(72, 2), (76, 1), (72, 1)]
render_bgm("bgm_morning", 120, MORNING_CHORDS, MORNING_A + MORNING_AP + MORNING_B + MORNING_AF)

# --- bgm_title: 96 BPM, C major, 32 bars, 80.0s, gentle music-box feel ---
TITLE_CHORDS = [
    (48, [60, 64, 67]), (43, [59, 62, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]),
    (50, [62, 65, 69]), (43, [59, 62, 67]), (48, [60, 64, 67]), (43, [59, 62, 67]),
]
TITLE_A = [
    [(76, 2), (79, 2)], [(81, 2), (79, 2)], [(76, 2), (74, 2)], [(72, 4)],
    [(74, 2), (76, 2)], [(79, 2), (81, 2)], [(79, 2), (76, 2)], [(72, 4)],
]
TITLE_AP = [list(b) for b in TITLE_A]
TITLE_AP[7] = [(72, 2), (76, 2)]
TITLE_B = [
    [(84, 2), (83, 2)], [(81, 2), (79, 2)], [(76, 2), (79, 2)], [(81, 4)],
    [(79, 2), (81, 2)], [(84, 2), (81, 2)], [(79, 2), (76, 2)], [(74, 2), (72, 2)],
]
TITLE_AF = [list(b) for b in TITLE_A]
TITLE_AF[7] = [(72, 2), (76, 1), (72, 1)]  # last note starts on beat 3, still ringing at the loop point
render_bgm("bgm_title", 96, TITLE_CHORDS, TITLE_A + TITLE_AP + TITLE_B + TITLE_AF,
           pad_gain=0.12, arp_gain=0.14, melody_gain=0.50, glock_gain=0.20,
           bass_gain=0.30, tick_on=False, thump_on=False)

# --- bgm_day: 132 BPM, G major, 40 bars, 72.7s, bouncy and energetic ---
DAY_CHORDS = [
    (43, [59, 62, 67]), (50, [62, 66, 69]), (40, [59, 64, 67]), (48, [60, 64, 67]),
    (43, [59, 62, 67]), (40, [59, 64, 67]), (48, [60, 64, 67]), (50, [62, 66, 69]),
]
DAY_A = [
    [(79, 0.5), (83, 0.5), (86, 1), (84, 1), (83, 1)],
    [(81, 1), (79, 1), (78, 1), (79, 1)],
    [(83, 1), (81, 1), (79, 1), (81, 1)],
    [(86, 2), (83, 1), (79, 1)],
    [(86, 0.5), (84, 0.5), (83, 1), (81, 1), (79, 1)],
    [(81, 1), (83, 1), (86, 1), (84, 1)],
    [(83, 1.5), (81, 0.5), (79, 1), (78, 1)],
    [(79, 2), (83, 1), (79, 1)],
]
DAY_AP = [list(b) for b in DAY_A]
DAY_AP[6] = [(86, 1), (84, 1), (83, 1), (81, 1)]
DAY_AP[7] = [(79, 4)]
DAY_B = [
    [(86, 1), (88, 1), (86, 1), (84, 1)],
    [(83, 1), (84, 1), (86, 1), (88, 1)],
    [(90, 2), (88, 1), (86, 1)],
    [(84, 2), (83, 1), (81, 1)],
    [(86, 1), (83, 1), (81, 1), (83, 1)],
    [(84, 1), (86, 1), (88, 1), (90, 1)],
    [(91, 2), (88, 1), (86, 1)],
    [(86, 2), (84, 1), (83, 1)],
]
DAY_AF = [list(b) for b in DAY_A]
render_bgm("bgm_day", 132, DAY_CHORDS, DAY_A + DAY_AP + DAY_B + DAY_A + DAY_AF,
           pad_gain=0.09, arp_gain=0.22, melody_gain=0.55, glock_gain=0.16,
           bass_gain=0.30, bass_pattern="eighth", tick_gain=0.10)

# --- bgm_dusk: 108 BPM, A major, 32 bars, 71.1s, warm with a hint of adventure ---
DUSK_CHORDS = [
    (45, [61, 64, 69]), (40, [59, 64, 68]), (42, [57, 61, 66]), (38, [57, 62, 66]),
    (45, [61, 64, 69]), (42, [57, 61, 66]), (38, [57, 62, 66]), (40, [59, 64, 68]),
]
DUSK_A = [
    [(76, 1), (81, 1), (85, 2)],
    [(84, 1.5), (81, 0.5), (80, 1), (78, 1)],
    [(76, 1), (78, 1), (81, 2)],
    [(83, 2), (81, 1), (78, 1)],
    [(80, 1), (81, 1), (83, 1), (85, 1)],
    [(85, 1), (88, 1), (86, 1), (85, 1)],
    [(83, 1.5), (81, 0.5), (80, 1), (81, 1)],
    [(76, 2), (81, 1), (76, 1)],
]
DUSK_AP = [list(b) for b in DUSK_A]
DUSK_AP[7] = [(81, 4)]
DUSK_B = [
    [(85, 1), (83, 1), (81, 1), (80, 1)],
    [(81, 1), (83, 1), (85, 1), (88, 1)],
    [(86, 2), (85, 1), (83, 1)],
    [(81, 1), (83, 1), (85, 2)],
    [(88, 1), (86, 1), (85, 1), (83, 1)],
    [(81, 2), (83, 1), (85, 1)],
    [(86, 1.5), (85, 0.5), (83, 1), (81, 1)],
    [(78, 2), (80, 1), (81, 1)],
]
DUSK_AF = [list(b) for b in DUSK_A]
DUSK_AF[7] = [(81, 2), (76, 1), (81, 1)]
render_bgm("bgm_dusk", 108, DUSK_CHORDS, DUSK_A + DUSK_AP + DUSK_B + DUSK_AF,
           pad_gain=0.12, arp_gain=0.18, melody_gain=0.55, glock_gain=0.14,
           bass_gain=0.40, tick_gain=0.08)

# --- bgm_night: 84 BPM, F major, 28 bars, 80.0s, dreamy and starry ---
NIGHT_CHORDS = [
    (41, [57, 60, 65]), (48, [60, 64, 67]), (38, [57, 62, 65]), (46, [58, 62, 65]),
    (41, [57, 60, 65]), (38, [57, 62, 65]), (46, [58, 62, 65]), (48, [60, 64, 67]),
]
NIGHT_A = [
    [(84, 2), (81, 2)], [(86, 2), (84, 2)], [(81, 2), (79, 2)], [(77, 4)],
    [(79, 2), (81, 2)], [(84, 2), (86, 2)], [(88, 2), (86, 2)], [(84, 4)],
]
NIGHT_AP = [list(b) for b in NIGHT_A]
NIGHT_AP[7] = [(84, 2), (77, 2)]
NIGHT_B = [
    [(89, 2), (88, 2)], [(86, 2), (84, 2)], [(82, 2), (84, 2)], [(81, 4)],
    [(84, 2), (86, 2)], [(88, 2), (89, 2)], [(88, 1.5), (86, 0.5), (84, 1), (82, 1)],
    [(81, 2), (79, 1), (77, 1)],
]
NIGHT_AF = [list(b) for b in NIGHT_A]
NIGHT_AF[3] = [(77, 2), (81, 1), (77, 1)]  # last note starts on beat 4, still ringing at the loop point
render_bgm("bgm_night", 84, NIGHT_CHORDS, NIGHT_A + NIGHT_AP + NIGHT_B + NIGHT_AF[:4],
           pad_gain=0.14, arp_gain=0.12, melody_gain=0.50, glock_gain=0.22,
           bass_gain=0.30, tick_on=False, thump_on=False, arp_step=1.0)

# --- bgm_boss: 140 BPM, C minor, 40 bars, 68.6s, tense but cartoonish ---
BOSS_CHORDS = [
    (48, [60, 63, 67]), (44, [56, 60, 63]), (39, [58, 63, 67]), (46, [58, 62, 65]),
    (48, [60, 63, 67]), (41, [57, 60, 65]), (39, [58, 63, 67]), (43, [59, 62, 67]),
]
BOSS_A = [
    [(72, 1), (75, 1), (72, 1), (75, 1)],
    [(77, 1), (75, 1), (72, 1), (70, 1)],
    [(72, 2), (75, 1), (77, 1)],
    [(79, 1), (80, 1), (79, 1), (77, 1)],
    [(75, 1), (77, 1), (79, 1), (80, 1)],
    [(82, 1), (80, 1), (79, 1), (77, 1)],
    [(75, 1.5), (72, 0.5), (70, 1), (72, 1)],
    [(67, 2), (70, 1), (72, 1)],
]
BOSS_AP = [list(b) for b in BOSS_A]
BOSS_AP[7] = [(72, 4)]
BOSS_B = [
    [(79, 1), (77, 1), (75, 1), (77, 1)],
    [(79, 1), (82, 1), (79, 1), (77, 1)],
    [(84, 2), (82, 1), (79, 1)],
    [(80, 1), (79, 1), (77, 1), (75, 1)],
    [(77, 1), (79, 1), (82, 1), (84, 1)],
    [(82, 1), (80, 1), (79, 1), (82, 1)],
    [(79, 1.5), (77, 0.5), (75, 1), (72, 1)],
    [(70, 2), (72, 1), (75, 1)],
]
BOSS_AF = [list(b) for b in BOSS_A]
BOSS_AF[7] = [(72, 2), (75, 1), (72, 1)]
render_bgm("bgm_boss", 140, BOSS_CHORDS, BOSS_A + BOSS_AP + BOSS_B + BOSS_A + BOSS_AF,
           pad_gain=0.08, arp_gain=0.22, melody_gain=0.55, glock_gain=0.12,
           bass_gain=0.30, bass_pattern="eighth", tick_gain=0.06,
           tick_beats=(0, 1, 2, 3), mel_tau_scale=0.6)
print("All BGM done.")
