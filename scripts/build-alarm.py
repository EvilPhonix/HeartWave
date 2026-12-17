#!/usr/bin/env python3
"""Encode HeartWave's notification chime master for the app.

The master is a soft 3-second stereo chime supplied for the official release and
kept beside this script's output as `assets/sounds/heartwave_alarm_source.wav`.
This script tidies the edges, normalises the peak to leave MP3 decoder headroom
so it cannot clip, and encodes it to MP3 with lameenc.

Outputs:
  assets/sounds/heartwave_alarm.mp3
  android/app/src/main/res/raw/heartwave_alarm.mp3  (generated mirror)

Run with:
  python scripts/build-alarm.py
"""
from __future__ import annotations

from pathlib import Path

import lameenc
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets" / "sounds" / "heartwave_alarm_source.wav"
OUTPUTS = [
    ROOT / "assets" / "sounds" / "heartwave_alarm.mp3",
    ROOT / "android" / "app" / "src" / "main" / "res" / "raw" / "heartwave_alarm.mp3",
]

SAMPLE_RATE = 48_000
BIT_RATE_KBPS = 192
# -1.9 dBFS source peak leaves room for MP3 encode/decode overshoot so the
# decoded notification sound stays below 0 dBFS with no clipped samples.
TARGET_PEAK = 0.80


def load_master() -> np.ndarray:
    samples, sample_rate = sf.read(SOURCE, always_2d=True, dtype="float64")
    if sample_rate != SAMPLE_RATE:
        raise SystemExit(
            f"{SOURCE.name} is {sample_rate} Hz; expected {SAMPLE_RATE} Hz."
        )
    if samples.shape[1] not in (1, 2):
        raise SystemExit(f"{SOURCE.name} has {samples.shape[1]} channels; expected mono or stereo.")
    if samples.shape[1] == 1:
        samples = np.repeat(samples, 2, axis=1)

    # The chime starts abruptly; a couple of milliseconds of fades removes any
    # click without touching the sound itself.
    fade_in = int(0.002 * SAMPLE_RATE)
    fade_out = int(0.018 * SAMPLE_RATE)
    samples[:fade_in] *= np.linspace(0.0, 1.0, fade_in)[:, None]
    samples[-fade_out:] *= np.linspace(1.0, 0.0, fade_out)[:, None]

    peak = float(np.max(np.abs(samples)))
    if peak > 0:
        samples *= TARGET_PEAK / peak
    return samples


def encode_mp3(samples: np.ndarray) -> bytes:
    pcm = np.clip(samples * 32767.0, -32768, 32767).astype("<i2")
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(BIT_RATE_KBPS)
    encoder.set_in_sample_rate(SAMPLE_RATE)
    encoder.set_channels(2)
    encoder.set_quality(2)
    data = encoder.encode(pcm.tobytes())
    data += encoder.flush()
    return bytes(data)


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Missing alarm master: {SOURCE}")
    samples = load_master()
    mp3 = encode_mp3(samples)
    duration = len(samples) / SAMPLE_RATE
    for output in OUTPUTS:
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_bytes(mp3)
        print(
            f"wrote {output.relative_to(ROOT)} "
            f"({len(mp3):,} bytes, {duration:.2f}s, {BIT_RATE_KBPS} kbps stereo)"
        )


if __name__ == "__main__":
    main()
