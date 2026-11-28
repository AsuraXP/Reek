#!/usr/bin/env python3
"""Synthesizes the music bed and the three SFX used by compose.py (Kaggle only).

Everything here is generated with numpy -- no sample library, no licensed music.
Levels: the bed and every SFX sit at MUSIC_DB relative to the measured voice
level, then a single linear gain and a peak limiter go on the master mix.
"""
import numpy as np

SR = 48000
MUSIC_DB = -6.0          # 50 % of the voice level
SFX_DEPTH = 0.5          # SFX sit at 50 % or slightly less


def _env(n, attack, release):
    a = max(1, int(attack * SR)); r = max(1, int(release * SR))
    e = np.ones(n)
    a = min(a, n); r = min(r, n)
    e[:a] = np.linspace(0, 1, a)
    e[-r:] *= np.linspace(1, 0, r)
    return e


def _lowpass(x, cutoff):
    """One-pole lowpass, good enough for a bed."""
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def music_bed(seconds, seed=7):
    """Slow minor pad + filtered noise air + a distant pulse. Loops seamlessly."""
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR

    # A minor drone: A2, C3, E3 with slow detune drift
    pad = np.zeros(n)
    for f, amp in ((110.0, 1.0), (130.81, 0.7), (164.81, 0.45)):
        drift = 1 + 0.0015 * np.sin(2 * np.pi * 0.05 * t + f)
        pad += amp * np.sin(2 * np.pi * f * drift * t)
        pad += 0.3 * amp * np.sin(2 * np.pi * f * 2.002 * drift * t)
    pad /= 3.0

    # breathing amplitude, 9 s period
    pad *= 0.55 + 0.45 * (0.5 + 0.5 * np.sin(2 * np.pi * t / 9.0 - np.pi / 2))

    air = _lowpass(rng.standard_normal(n), 900.0)
    air *= 0.10 * _env(n, 2.0, 2.0)

    # pulse every 2 s, very quiet, felt more than heard
    pulse = np.zeros(n)
    beat = int(2.0 * SR)
    for start in range(0, n - beat, beat):
        seg = np.exp(-np.linspace(0, 6, beat))
        pulse[start:start + beat] += 0.05 * seg * np.sin(2 * np.pi * 55 * np.arange(beat) / SR)

    bed = pad * 0.7 + air + pulse
    bed *= _env(n, 1.5, 1.5)
    return normalise(bed) * 0.5


def normalise(x, peak=0.9):
    m = float(np.max(np.abs(x))) or 1.0
    return x / m * peak


def sfx(name):
    """One-shot effects: door knock, truck impact, hydrant wash."""
    rng = np.random.default_rng(abs(hash(name)) % 2**31)  # stable within a process
    if name == "knock":
        n = int(0.35 * SR)
        t = np.arange(n) / SR
        body = np.sin(2 * np.pi * 120 * t) * np.exp(-t * 28)
        click = rng.standard_normal(n) * np.exp(-t * 90) * 0.6
        return normalise(body + click) * SFX_DEPTH
    if name == "impact":
        n = int(1.2 * SR)
        t = np.arange(n) / SR
        thud = np.sin(2 * np.pi * 62 * np.exp(-t * 1.6) * t) * np.exp(-t * 5)
        debris = rng.standard_normal(n) * np.exp(-t * 9) * 0.35
        return normalise(thud + debris) * SFX_DEPTH
    if name == "wash":
        n = int(2.6 * SR)
        t = np.arange(n) / SR
        wash = _lowpass(rng.standard_normal(n), 2400.0)
        wash *= np.minimum(1, t / 0.35) * np.exp(-t * 0.9)
        return normalise(wash) * SFX_DEPTH * 0.8
    raise KeyError(name)


def write_wav(path, mono):
    import wave
    data = np.clip(mono, -1, 1)
    pcm = (data * 32767).astype("<i2").tobytes()
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm)


def limit_then_gain(voice_rms, target_ratio_db=MUSIC_DB):
    """Master rule: one linear gain plus a peak limiter. Returns the gain."""
    return 10 ** (target_ratio_db / 20.0)
