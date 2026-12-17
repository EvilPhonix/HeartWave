#!/usr/bin/env python3
"""HeartWave 2D-arcade ad — chiptune score, SFX, real chime (3.0 s) and voice mix.

Everything is synthesised with numpy at 48 kHz stereo; the real app chime comes
from build/chime.wav (decoded from assets/sounds/heartwave_alarm.mp3) and the voice line
from build/voice_trim.wav (edge-tts "HeartWave 1.0 is live on GitHub.").
"""

from __future__ import annotations

import math
import sys
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
BUILD = HERE / "build"
SR = 48000
DUR = 18.5
N = int(round(SR * DUR))

# sync points (must match ad_actors.py)
T_BUMP = 3.75
T_FLY0 = 3.78
T_FLY1 = 4.42
T_RING0 = 6.40
T_RING1 = 9.40
T_BURST = 9.45
T_FADE0 = 13.35
T_FADE1 = 13.95
T_VOICE = 14.20

rng = np.random.default_rng(20261216)


# ---------------------------------------------------------------- helpers

def m2f(m: float) -> float:
    return 440.0 * 2.0 ** ((m - 69.0) / 12.0)


def db(x: float) -> float:
    return 10.0 ** (x / 20.0)


def smooth_box(x: np.ndarray, width: int) -> np.ndarray:
    """Centered moving-average low-pass (C-speed via cumulative sum); same length."""
    width = max(1, int(width))
    n = len(x)
    if width <= 1 or n == 0:
        return x
    left = width // 2
    right = width - 1 - left
    xp = np.concatenate([np.full(left, x[0]), x, np.full(right, x[-1])])
    c = np.concatenate([[0.0], np.cumsum(xp, dtype=np.float64)])
    return (c[width: width + n] - c[:n]) / width


def lp(x: np.ndarray, fc: float) -> np.ndarray:
    return smooth_box(x, int(round(SR / max(fc, 20.0))))


def bp(x: np.ndarray, f_lo: float, f_hi: float) -> np.ndarray:
    return lp(x, f_lo) - lp(x, f_hi)


def env_pts(points, n=N, sr=SR):
    t = np.arange(n) / sr
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    return np.interp(t, xs, ys)


class Bus:
    def __init__(self, n: int = N):
        self.buf = np.zeros((2, n), dtype=np.float64)

    def add(self, t0: float, sig: np.ndarray, gain: float = 1.0, pan: float = 0.0):
        a = (max(-1.0, min(1.0, pan)) + 1.0) * math.pi / 4.0
        gl = math.cos(a) * math.sqrt(2.0) * gain
        gr = math.sin(a) * math.sqrt(2.0) * gain
        if sig.ndim == 1:
            self._place(t0, sig * gl, sig * gr)
        else:
            self._place(t0, sig[0] * gl, sig[1] * gr)

    def _place(self, t0: float, l: np.ndarray, r: np.ndarray):
        i0 = int(round(t0 * SR))
        n = len(l)
        a = max(0, i0)
        b = min(self.buf.shape[1], i0 + n)
        if b <= a:
            return
        sl = l[a - i0: b - i0]
        sr_ = r[a - i0: b - i0]
        self.buf[0, a:b] += sl
        self.buf[1, a:b] += sr_


# ---------------------------------------------------------------- oscillators

def pulse(freq: float, dur: float, duty: float = 0.5, phase: float = 0.0) -> np.ndarray:
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    ph = (freq * t + phase) % 1.0
    w = np.where(ph < duty, 1.0, -1.0)
    # soften edges a touch
    return smooth_box(w, 3)


def tri(freq: float, dur: float, phase: float = 0.0) -> np.ndarray:
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    return 2.0 * np.abs(2.0 * ((freq * t + phase) % 1.0) - 1.0) - 1.0


def sine(freq: float, dur: float, phase: float = 0.0) -> np.ndarray:
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    return np.sin(2.0 * np.pi * (freq * t) + phase)


def sweep(f0: float, f1: float, dur: float, shape: str = "sine", curve: float = 2.0,
          vib_hz: float = 0.0, vib_depth: float = 0.0) -> np.ndarray:
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    u = t / max(dur, 1e-6)
    f = f0 + (f1 - f0) * (u ** curve)
    if vib_hz > 0:
        f = f * (1.0 + vib_depth * np.sin(2.0 * np.pi * vib_hz * t))
    ph = np.cumsum(2.0 * np.pi * f / SR)
    if shape == "sine":
        w = np.sin(ph)
    elif shape == "tri":
        w = 2.0 * np.abs(2.0 * ((ph / (2 * np.pi)) % 1.0) - 1.0) - 1.0
    elif shape == "square":
        w = np.where(((ph / (2 * np.pi)) % 1.0) < 0.5, 1.0, -1.0)
        w = smooth_box(w, 5)
    else:
        w = np.sign(np.sin(ph))
    return w


def att(x: np.ndarray, a: float = 0.004, rel: float = 0.01) -> np.ndarray:
    n = len(x)
    na = min(n, max(1, int(a * SR)))
    nr = min(n, max(1, int(rel * SR)))
    e = np.ones(n)
    e[:na] = np.linspace(0.0, 1.0, na)
    e[-nr:] *= np.linspace(1.0, 0.0, nr)
    return x * e


def pluck(x: np.ndarray, tau: float, attack: float = 0.003) -> np.ndarray:
    n = len(x)
    t = np.arange(n) / SR
    return x * np.minimum(1.0, t / max(attack, 1e-4)) * np.exp(-t / tau)


def bell(freq: float, dur: float = 1.2, tau: float = 0.32, bright: float = 0.30) -> np.ndarray:
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * freq * t)
         + bright * np.sin(2 * np.pi * freq * 2.005 * t) * np.exp(-t / (tau * 0.55))
         + 0.14 * np.sin(2 * np.pi * freq * 3.01 * t) * np.exp(-t / (tau * 0.35)))
    return att(pluck(s, tau, 0.003), rel=0.03)


# ---------------------------------------------------------------- drums / sfx

def kick() -> np.ndarray:
    dur = 0.24
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    f = 46.0 + 95.0 * np.exp(-t / 0.032)
    ph = np.cumsum(2 * np.pi * f / SR)
    s = np.sin(ph) * np.exp(-t / 0.085)
    click = rng.standard_normal(n) * np.exp(-t / 0.003) * 0.25
    return att(s + click, 0.001, 0.02)


def snare() -> np.ndarray:
    dur = 0.18
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    nz = bp(rng.standard_normal(n), 5200.0, 1200.0)  # band 1200-5200 Hz
    nz = nz / (np.max(np.abs(nz)) + 1e-9)
    body = np.sin(2 * np.pi * 195.0 * t) * np.exp(-t / 0.045)
    return att((nz * 0.8 + body * 0.55) * np.exp(-t / 0.07), 0.001, 0.02)


def hat(tau: float = 0.022) -> np.ndarray:
    dur = 0.09
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    nz = nz - lp(nz, 6500.0)
    nz = nz / (np.max(np.abs(nz)) + 1e-9)
    return nz * np.exp(-t / tau)


def bonk() -> np.ndarray:
    dur = 0.50
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    f = 168.0 + 620.0 * np.exp(-t / 0.075)
    f = f * (1.0 + 0.055 * np.exp(-t / 0.15) * np.sin(2 * np.pi * 33.0 * t))
    ph = np.cumsum(2 * np.pi * f / SR)
    body = np.sin(ph) + 0.22 * np.where(np.sin(ph) > 0, 1.0, -1.0)
    body = att(body * np.exp(-t / 0.115), 0.0015, 0.04)
    f2 = 48.0 + 140.0 * np.exp(-t / 0.04)
    thump = np.sin(np.cumsum(2 * np.pi * f2 / SR)) * np.exp(-t / 0.10)
    crack = rng.standard_normal(n) * np.exp(-t / 0.006)
    out = 0.62 * body + 0.85 * thump + 0.30 * crack
    return out / (np.max(np.abs(out)) + 1e-9)


def whoosh(dur: float, f_lo: float, f_hi: float, peak: float = 0.5, power: float = 1.8) -> np.ndarray:
    n = int(round(dur * SR))
    u = np.linspace(0.0, 1.0, n)
    env = np.where(u < peak, (u / peak) ** power, ((1.0 - u) / (1.0 - peak)) ** power)
    nz = rng.standard_normal(n)
    y = bp(nz, f_lo, f_hi)
    y = y / (np.max(np.abs(y)) + 1e-9)
    return y * env


def clack() -> np.ndarray:
    dur = 0.11
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    nz = np.concatenate([[0.0], np.diff(nz)])
    click = nz * np.exp(-t / 0.007) * 0.35
    res = (0.55 * np.sin(2 * np.pi * 1220.0 * t) * np.exp(-t / 0.022)
           + 0.34 * np.sin(2 * np.pi * 2140.0 * t) * np.exp(-t / 0.011)
           + 0.28 * np.sin(2 * np.pi * 780.0 * t) * np.exp(-t / 0.030))
    thud = 0.55 * np.sin(2 * np.pi * 165.0 * t) * np.exp(-t / 0.035)
    out = click + res + thud
    return out / (np.max(np.abs(out)) + 1e-9)


def pop(f0: float = 480.0, f1: float = 1150.0, dur: float = 0.09) -> np.ndarray:
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    f = f0 + (f1 - f0) * (t / dur) ** 0.7
    ph = np.cumsum(2 * np.pi * f / SR)
    s = np.sin(ph) + 0.25 * np.sin(2 * ph)
    return s * np.exp(-t / 0.026) * np.minimum(1.0, t / 0.002)


def step() -> np.ndarray:
    dur = 0.07
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    nz = base = bp(nz, 2600.0, 500.0)
    nz = nz / (np.max(np.abs(nz)) + 1e-9)
    s = (0.7 * np.sin(2 * np.pi * 185.0 * t) * np.exp(-t / 0.016)
         + 0.5 * nz * np.exp(-t / 0.010))
    return s * np.minimum(1.0, t / 0.001)


def wav_read(path: Path):
    with wave.open(str(path), "rb") as w:
        assert w.getsampwidth() == 2, "expected 16-bit PCM"
        ch = w.getnchannels()
        sr = w.getframerate()
        n = w.getnframes()
        data = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64) / 32768.0
        data = data.reshape(-1, ch)
    return data, sr


# ================================================================ MUSIC

music = Bus()
pad = Bus()
sfx = Bus()
chime = Bus()
voice = Bus()

# ---- progression: bars of 2.0 s at 120 BPM, key C major
BARS = ["C", "G", "Am", "F", "C", "G", "Am", "F", "C"]  # 0..18 s
CHORDS = {
    "C":  [60, 64, 67],
    "G":  [59, 62, 67],
    "Am": [57, 60, 64],
    "F":  [57, 60, 65],
}
BASS = {"C": 48, "G": 43, "Am": 45, "F": 41}
ARP_IDX = [0, 1, 2, 1, 0, 1, 2, 1]

for bi, name in enumerate(BARS):
    t_bar = bi * 2.0
    chord = CHORDS[name]
    # bass: triangle 8th pattern with octave lift
    root = BASS[name]
    for k, off in enumerate([0.0, 0.5, 0.75, 1.0, 1.5]):
        midi = root + (12 if off == 0.75 else 0)
        dur = 0.42 if off in (0.0, 1.0) else 0.22
        s = tri(m2f(midi), dur) * 0.85 + 0.25 * pulse(m2f(midi), dur, 0.35)
        s = att(pluck(s, 0.20, 0.004), rel=0.02)
        music.add(t_bar + off, s, gain=0.26, pan=0.0)
    # arp: 8th-note pulse, ping-pong pan
    for k in range(8):
        off = k * 0.25
        midi = chord[ARP_IDX[k]] + 12
        s = pulse(m2f(midi), 0.23, 0.25)
        s = att(pluck(s, 0.10, 0.003), rel=0.015)
        music.add(t_bar + off, s, gain=0.085, pan=-0.32 if k % 2 == 0 else 0.32)
    # sparkle octave counter (very light) in second half of bar
    for k in range(4):
        off = 1.0 + k * 0.25
        midi = chord[(k + 1) % 3] + 24
        s = att(pluck(tri(m2f(midi), 0.2), 0.07, 0.002), rel=0.015)
        music.add(t_bar + off, s, gain=0.032, pan=0.55 if k % 2 else -0.55)

# hats 8ths through the groove
t = 0.0
k = 0
while t < T_FADE0:
    if k % 2 == 1:  # offbeat hats a bit stronger
        music.add(t, hat(0.02), gain=0.075, pan=0.28)
    else:
        music.add(t, hat(0.014), gain=0.045, pan=0.22)
    t += 0.25
    k += 1

# celebration drums + lead melody: 9.45 -> 13.40 (from burst into fade)
kicks = [t0 * 0.5 for t0 in range(0, 28) if T_BURST <= t0 * 0.5 < 13.42]
for tk in kicks:
    music.add(tk, kick(), gain=0.34, pan=0.0)
    if tk % 1.0 < 1e-6:  # snare on beats 2 & 4
        music.add(tk + 0.5, snare(), gain=0.16, pan=0.06)
# extra snare push into the celebration
music.add(9.25, snare(), gain=0.10, pan=-0.05)
music.add(9.35, snare(), gain=0.13, pan=0.05)

# lead melody (8th grid from 9.5 s), C major arcade hook
LEAD = [
    # (time, midi, dur)
    (9.50, 76, 0.22), (9.75, 79, 0.22), (10.00, 84, 0.34), (10.25, 79, 0.22), (10.50, 81, 0.22), (10.75, 79, 0.22),
    (11.00, 76, 0.22), (11.25, 74, 0.22), (11.50, 76, 0.40), (11.75, 79, 0.22),
    (12.00, 84, 0.34), (12.25, 81, 0.22), (12.50, 79, 0.22), (12.75, 76, 0.22), (13.00, 79, 0.22), (13.20, 84, 0.30),
]
for tt, midi, dur in LEAD:
    s = pulse(m2f(midi), dur + 0.06, 0.30) * 0.7 + 0.3 * tri(m2f(midi), dur + 0.06)
    s = att(pluck(s, 0.16, 0.004), rel=0.03)
    music.add(tt, s, gain=0.115, pan=0.12)
    # echo an octave down on the next 8th very softly
    music.add(tt + 0.25, att(pluck(pulse(m2f(midi - 12), 0.2, 0.5), 0.09, 0.003), rel=0.02), gain=0.035, pan=-0.35)

# riser 8.85 -> 9.45 into the burst
risk = sweep(220.0, 1320.0, 0.62, "tri", 1.6)
risk = att(risk * np.linspace(0.0, 1.0, len(risk)) ** 2.2, 0.01, 0.03)
music.add(8.86, risk, gain=0.11, pan=0.0)
roll = np.zeros(int(0.62 * SR))
for i in range(14):
    tt = 0.62 - (0.62 - i * 0.045)  # accelerating-ish
    i0 = int(tt * SR)
    if 0 <= i0 < len(roll):
        sn = snare()[: int(0.09 * SR)] * (0.35 + 0.65 * i / 14.0)
        j1 = min(len(roll), i0 + len(sn))
        roll[i0:j1] += sn[: j1 - i0]
music.add(8.83, roll, gain=0.10, pan=-0.08)

# music envelope: in -> glance dip -> cut at bump -> suspense -> cut for ring -> full celebration -> fade into poster
mus_env = env_pts([
    (0.00, 0.0), (0.22, 0.88), (3.45, 0.88), (3.66, 0.30), (3.74, 0.0),
    (3.75, 0.0), (4.52, 0.0), (4.56, 0.66), (6.18, 0.80), (6.34, 0.0),
    (9.45, 0.0), (9.47, 1.0), (13.28, 1.0), (13.88, 0.0), (18.5, 0.0),
])
# smooth the steep steps slightly
mus_env = smooth_box(mus_env, int(0.012 * SR))

# ---- poster pad & bells (14.0 -> end)
PAD_PROG = [(14.0, "C"), (16.0, "Am"), (18.0, "F")]
for t0, name in PAD_PROG:
    chord = CHORDS[name]
    dur = 2.35
    n = int(round(dur * SR))
    tt = np.arange(n) / SR
    for j, m in enumerate(chord + [chord[0] + 12]):
        f = m2f(m)
        w = np.sin(2 * np.pi * f * tt + 0.4 * j) + 0.22 * tri(f, dur, 0.15 * j)
        envp = np.minimum(1.0, tt / 0.35) * np.minimum(1.0, (dur - tt) / 0.5)
        pad.add(t0, w * envp, gain=0.036 if j < 3 else 0.018, pan=(-0.35 + 0.23 * j))
    # gentle bells every 0.5 s
    bell_notes = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 24]
    for bidx in range(4):
        tb = t0 + 0.125 + bidx * 0.5
        if tb < DUR - 0.5:
            pad.add(tb, bell(m2f(bell_notes[bidx % 4]), 1.4, 0.36, 0.22), gain=0.042,
                    pan=-0.4 if bidx % 2 == 0 else 0.4)

pad_env = env_pts([
    (0.0, 0.0), (13.90, 0.0), (14.45, 1.0), (17.55, 1.0), (18.50, 0.0),
])

# ================================================================ SFX

# footsteps on the walk-in (feet meet the ground every ~0.263 s)
t = 0.27
i = 0
while t < 3.50:
    pan = -0.42 if i % 2 == 0 else 0.42
    g = 0.125 if t < 3.35 else 0.07
    sfx.add(t, step(), gain=g, pan=pan)
    if t > 0.8 and t < 3.30:
        sfx.add(t + 0.03, step(), gain=g * 0.4, pan=-pan)
    t += 0.263
    i += 1

# "huh?" glance blips at 3.56 / 3.64
for k, (tt, m) in enumerate([(3.555, 88), (3.635, 91)]):
    s = att(pluck(pulse(m2f(m), 0.07, 0.5), 0.05, 0.002), rel=0.01)
    sfx.add(tt, s, gain=0.11, pan=-0.3 if k == 0 else 0.3)

# lunge whoosh + BONK at 3.75
sfx.add(3.64, whoosh(0.26, 700.0, 3500.0, peak=0.70), gain=0.26, pan=0.0)
sfx.add(T_BUMP, bonk(), gain=0.72, pan=0.0)
sfx.add(T_BUMP, kick(), gain=0.40, pan=0.0)
# little spring wobble after the bump
sfx.add(3.95, sweep(300.0, 190.0, 0.16, "tri", 1.0, vib_hz=24.0, vib_depth=0.09) *
        np.linspace(1.0, 0.0, int(0.16 * SR)) ** 1.4, gain=0.10, pan=0.1)

# phones fly up, spin, and clack onto the zebra stripes
fly_snd = sweep(420.0, 1650.0, 0.62, "sine", 1.5, vib_hz=17.0, vib_depth=0.035)
fly_snd *= np.sin(np.linspace(0.0, np.pi, len(fly_snd))) ** 0.7
sfx.add(T_FLY0, fly_snd, gain=0.075, pan=-0.2)
sfx.add(T_FLY0 + 0.03, sweep(470.0, 1500.0, 0.60, "sine", 1.5, vib_hz=19.0, vib_depth=0.035) *
        np.sin(np.linspace(0.0, np.pi, len(sweep(470.0, 1500.0, 0.60, "sine", 1.5, vib_hz=19.0, vib_depth=0.035)))) ** 0.7,
        gain=0.06, pan=0.25)
# first contacts (T_FLY1 = 4.42) + two bounces
sfx.add(T_FLY1, clack(), gain=0.55, pan=-0.38)
sfx.add(T_FLY1 + 0.07, clack(), gain=0.50, pan=0.42)
sfx.add(T_FLY1 + 0.135, clack(), gain=0.24, pan=-0.34)
sfx.add(T_FLY1 + 0.185, clack(), gain=0.21, pan=0.38)
# dust puff
sfx.add(T_FLY1 + 0.02, whoosh(0.32, 900.0, 5200.0, peak=0.18, power=1.5), gain=0.11, pan=0.0)

# bend / kneel cloth whoosh
sfx.add(4.92, whoosh(0.55, 350.0, 1600.0, peak=0.45, power=1.4), gain=0.075, pan=0.0)

# phones wake-up blips 6.08 / 6.18 / 6.28
for k, m in enumerate([79, 83, 86]):
    s = att(pulse(m2f(m), 0.075, 0.5) * 0.7 + tri(m2f(m), 0.075) * 0.3, 0.002, 0.02)
    sfx.add(6.075 + 0.10 * k, s, gain=0.085, pan=-0.30 + 0.30 * k)

# vibration buzz 6.40 -> 9.40 (two motors, left & right, pulsing buzz-pause pattern)
def buzz(dur: float, f0: float):
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    ph = (f0 * t + 0.35 * np.sin(2 * np.pi * 55.0 * t)) % 1.0
    w = 2.0 * ph - 1.0  # saw
    w = lp(w, 1800.0)
    w = w + 0.6 * np.sin(2 * np.pi * 2.0 * f0 * t)
    # pulse pattern: 0.40 s on, 0.22 s off
    per = 0.62
    u = (t % per)
    on = np.clip((0.40 - u) / 0.022, 0.0, 1.0) * np.clip(u / 0.014, 0.0, 1.0)
    # fade whole buzz at the very end of the 3 s window
    tail = np.clip((dur - t) / 0.06, 0.0, 1.0)
    return w * on * tail

RING_LEN = T_RING1 - T_RING0  # exactly 3.0 s
sfx.add(T_RING0, buzz(RING_LEN, 147.0), gain=0.085, pan=-0.55)
sfx.add(T_RING0 + 0.035, buzz(RING_LEN - 0.035, 153.0), gain=0.085, pan=0.55)

# heart pops while the phones ring (rising from phones 7.45, 7.85, 8.25, 8.65, 9.05)
for k, tt in enumerate([7.42, 7.82, 8.22, 8.62, 9.02]):
    sfx.add(tt, pop(430.0 + 60.0 * (k % 2), 1050.0 + 110.0 * (k % 2), 0.09), gain=0.12,
            pan=-0.42 if k % 2 == 0 else 0.42)

# phones lift off the road 6.95 -> 7.42
lift_snd = sweep(240.0, 880.0, 0.42, "sine", 1.4) * np.sin(np.linspace(0.0, np.pi, int(0.42 * SR))) ** 0.8
sfx.add(6.95, lift_snd, gain=0.075, pan=0.0)

# step-in shuffles 9.80 -> 10.35
for k, tt in enumerate([9.86, 10.00, 10.14, 10.28]):
    sfx.add(tt, step(), gain=0.085, pan=-0.3 if k % 2 == 0 else 0.3)

# ---- burst at 9.45
whump_f = 52.0 + 110.0 * np.exp(-np.arange(int(0.42 * SR)) / SR / 0.055)
whump = np.sin(np.cumsum(2 * np.pi * whump_f / SR)) * np.exp(-np.arange(int(0.42 * SR)) / SR / 0.14)
sfx.add(T_BURST, att(whump, 0.002, 0.03), gain=0.62, pan=0.0)
sfx.add(T_BURST, whoosh(0.55, 2500.0, 9000.0, peak=0.12, power=1.6), gain=0.24, pan=0.0)
ARP_BURST = [72, 76, 79, 84, 88, 91, 96, 100]
for k, m in enumerate(ARP_BURST):
    tt = T_BURST + 0.012 + k * 0.055
    sfx.add(tt, bell(m2f(m), 1.1, 0.30, 0.35), gain=0.135 - 0.008 * k, pan=-0.45 + 0.13 * k)

# hovering heart twinkles 10.15 -> 13.10 (deterministic)
TW = [84, 86, 88, 91, 93, 96, 91, 88, 96, 100]
for k in range(24):
    tt = 10.15 + k * 0.122 + 0.05 * math.sin(k * 2.7)
    m = TW[int(rng.integers(0, len(TW)))]
    sfx.add(tt, bell(m2f(m), 1.1, 0.28, 0.2), gain=0.040 + 0.012 * math.sin(k * 1.9) ** 2,
            pan=0.65 * math.sin(k * 1.31))
# soft landing chime when the heart settles above them (~10.62)
sfx.add(10.62, bell(m2f(88), 1.4, 0.42, 0.25), gain=0.085, pan=0.0)
sfx.add(10.63, bell(m2f(95), 1.3, 0.38, 0.22), gain=0.050, pan=0.25)

# ---- transition to poster 13.35 -> 13.95
sfx.add(13.08, whoosh(0.86, 500.0, 4800.0, peak=0.52, power=1.5), gain=0.36, pan=0.0)
sfx.add(13.20, sweep(180.0, 760.0, 0.70, "sine", 1.4) *
        np.linspace(0.0, 1.0, int(0.70 * SR)) ** 2.0 * np.clip((0.70 - np.arange(int(0.70 * SR)) / SR) / 0.08, 0.0, 1.0),
        gain=0.08, pan=0.0)
# poster chime "ding" right as the poster locks in
for k, m in enumerate([84, 88, 91, 96]):
    sfx.add(T_FADE1 + 0.01 * k, bell(m2f(m), 1.8, 0.55, 0.22), gain=0.085 - 0.012 * k, pan=-0.3 + 0.2 * k)

# ================================================================ CHIME (real HeartWave alarm, exactly 3.0 s)

ch_data, ch_sr = wav_read(BUILD / "chime.wav")
assert ch_sr == SR, f"chime sr {ch_sr} != {SR}"
if ch_data.shape[1] == 1:
    ch_data = np.repeat(ch_data, 2, axis=1)


def chime_layer(dur_s: float, fade_out: float = 0.30):
    n = int(round(dur_s * SR))
    d = ch_data[:n].copy()
    assert len(d) == n, "chime file shorter than requested layer"
    pk = np.max(np.abs(d)) + 1e-9
    d = d / pk
    t = np.arange(n) / SR
    e = np.ones(n)
    na = int(0.004 * SR)
    e[:na] = np.linspace(0.0, 1.0, na)
    nf = int(fade_out * SR)
    u = np.linspace(0.0, 1.0, nf)
    e[-nf:] = (1.0 - u) ** 1.6
    return d * e[:, None]


# main layer: 6.40 -> 9.40 (3.000 s); second "other phone" layer +0.12 s trimmed to end at 9.40
chA = chime_layer(3.0, 0.30)
chB = chime_layer(RING_LEN - 0.12, 0.30)
ba = (np.arctan2(0.22, 1.0) * 4.0 / math.pi)  # pan helper approx
def place_stereo(bus: Bus, t0: float, st: np.ndarray, gain: float, pan: float):
    a = (pan + 1.0) * math.pi / 4.0
    gl = math.cos(a) * math.sqrt(2.0) * gain
    gr = math.sin(a) * math.sqrt(2.0) * gain
    i0 = int(round(t0 * SR))
    n = len(st)
    b = min(bus.buf.shape[1], i0 + n)
    a0 = max(0, i0)
    bus.buf[0, a0:b] += st[a0 - i0: b - i0, 0] * gl
    bus.buf[1, a0:b] += st[a0 - i0: b - i0, 1] * gr

place_stereo(chime, T_RING0, chA, gain=0.62, pan=-0.08)
place_stereo(chime, T_RING0 + 0.12, chB, gain=0.34, pan=0.30)

# ================================================================ VOICE

v_data, v_sr = wav_read(BUILD / "voice_trim.wav")
assert v_sr == SR, f"voice sr {v_sr} != {SR}"
vx = v_data.mean(axis=1) if v_data.shape[1] > 1 else v_data[:, 0].copy()
# remove rumble, add presence
vx = vx - lp(vx, 95.0)
pres = vx - lp(vx, 2400.0)
vx = vx + 0.30 * pres
vx = vx / (np.max(np.abs(vx)) + 1e-9)

# short stereo room: delayed, damped taps
vn = len(vx)


def dly(x, sec):
    k = int(sec * SR)
    y = np.zeros(vn + k)
    y[k:] = x
    return y


wets_l = [0.085, 0.190, 0.320, 0.455]
wets_r = [0.105, 0.225, 0.355, 0.500]
gains = [0.115, 0.075, 0.050, 0.030]
L = np.zeros(vn + int(0.55 * SR))
R = np.zeros(vn + int(0.55 * SR))
L[:vn] += vx
R[:vn] += vx
for g, dl, dr in zip(gains, wets_l, wets_r):
    tap_l = lp(dly(vx, dl), 3600.0) * g
    tap_r = lp(dly(vx, dr), 3200.0) * g
    L[: len(tap_l)] += tap_l
    R[: len(tap_r)] += tap_r
vp = max(np.max(np.abs(L)), np.max(np.abs(R))) + 1e-9
L *= 0.80 / vp
R *= 0.80 / vp
voice.add(T_VOICE, np.stack([L, R]), gain=1.0, pan=0.0)

# ================================================================ MIX

music_buf = music.buf * mus_env[None, :]
pad_buf = pad.buf * pad_env[None, :]
master_env = env_pts([(0.0, 0.0), (0.10, 1.0), (DUR - 0.75, 1.0), (DUR - 0.06, 0.0), (DUR, 0.0)])
master_env = smooth_box(master_env, int(0.02 * SR))

mix = (music_buf + pad_buf + sfx.buf + chime.buf + voice.buf) * master_env[None, :]

# soft-knee ceiling only where needed, then peak normalise to -1 dBFS
def soft_knee(x: np.ndarray, knee: float = 0.80, ceil: float = 0.95) -> np.ndarray:
    a = np.abs(x)
    over = np.maximum(0.0, a - knee)
    y = np.where(a <= knee, a, knee + (ceil - knee) * np.tanh(over / (ceil - knee)))
    return np.sign(x) * y


pre_peak = np.max(np.abs(mix))
mix = soft_knee(mix)
peak = np.max(np.abs(mix))
TARGET = db(-1.0)
if peak > 0:
    mix *= TARGET / peak
rms = math.sqrt(float(np.mean(mix ** 2)))
print(f"peak pre-limit={pre_peak:.3f}  after soft-knee={peak:.3f}  final peak={np.max(np.abs(mix)):.3f}  rms={20 * math.log10(rms + 1e-12):.1f} dBFS")
for name, b in [("music", music.buf * mus_env), ("pad", pad.buf * pad_env), ("sfx", sfx.buf),
                ("chime", chime.buf), ("voice", voice.buf)]:
    print(f"  {name:5s} peak={np.max(np.abs(b)):.3f} rms={20 * math.log10(math.sqrt(float(np.mean(b ** 2))) + 1e-12):.1f} dBFS")
# section loudness report (bus RMS inside window)
def _rms(seg):
    return 20 * math.log10(math.sqrt(float(np.mean(seg ** 2))) + 1e-12)
for a, b in [(0, 3.7), (3.7, 4.5), (4.5, 6.4), (6.4, 9.4), (9.4, 13.35), (13.35, 14.2), (14.2, 16.6), (16.6, 18.5)]:
    i0, i1 = int(a * SR), int(b * SR)
    seg = mix[:, i0:i1]
    ch = chime.buf[:, i0:i1]
    vv = voice.buf[:, i0:i1]
    mm = (music.buf * mus_env)[:, i0:i1]
    print(f"  [{a:5.2f}-{b:5.2f}] mix rms={_rms(seg):6.1f} peak={np.max(np.abs(seg)):.3f} | music={_rms(mm):6.1f} chime={_rms(ch) if np.any(ch) else -99:6.1f} voice={_rms(vv) if np.any(vv) else -99:6.1f}")
print("chime buf peak time:", np.argmax(np.max(np.abs(chime.buf), axis=0)) / SR)

# write 16-bit WAV
out_pcm = np.clip(np.round(mix.T * 32767.0), -32768, 32767).astype("<i2")
out_path = BUILD / "ad_mix.wav"
with wave.open(str(out_path), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(out_pcm.tobytes())
print("wrote", out_path, "bytes", out_path.stat().st_size, "dur", round(len(out_pcm) / SR, 3))

# sanity: chime window must be exactly 3.000 s (6.40 -> 9.40)
print("ring window samples:", int(round(RING_LEN * SR)), "= 3.000 s ?", abs(RING_LEN - 3.0) < 1e-9)
_ = (db, sys)
