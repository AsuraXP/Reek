#!/usr/bin/env python3
"""Mix voiceover with music and SFX stems at exact SKILL.md levels:
- Voice unchanged (reference level, gated RMS)
- Music bed at 50% of voice gated RMS (-6.0 dB)
- SFX at 50% of voice gated RMS, with peaks capped at 0.7x voice peak
- Only one peak-safety soft clip if sum exceeds 0.99; no ducking/compression that shifts ratio.
"""
import sys, subprocess, wave
import numpy as np

SR = 48000

def read_mono_f32(path, target_len=None):
    if path.lower().endswith(".wav"):
        with wave.open(path, "rb") as w:
            ch = w.getnchannels()
            sw = w.getsampwidth()
            sr = w.getframerate()
            raw = w.readframes(w.getnframes())
        if sr == SR and sw == 2:
            arr = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
            if ch > 1:
                arr = arr.reshape(-1, ch).mean(axis=1)
            if target_len is not None:
                out = np.zeros(target_len, np.float32)
                out[:min(target_len, len(arr))] = arr[:target_len]
                return out
            return arr
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True
    ).stdout
    arr = np.frombuffer(raw, np.float32).copy()
    if target_len is not None:
        out = np.zeros(target_len, np.float32)
        out[:min(target_len, len(arr))] = arr[:target_len]
        return out
    return arr

def gated_rms(x, frame_ms=50, thresh_db=-35.0):
    hop = max(1, int(SR * frame_ms / 1000))
    n = len(x) // hop * hop
    if n == 0:
        return float(np.sqrt(np.mean(x * x) + 1e-12))
    frames = x[:n].reshape(-1, hop)
    rms_f = np.sqrt(np.mean(frames * frames, axis=1) + 1e-12)
    peak_rms = np.max(rms_f)
    gate = peak_rms * (10.0 ** (thresh_db / 20.0))
    active = rms_f[rms_f >= gate]
    if len(active) == 0:
        return float(np.sqrt(np.mean(x * x) + 1e-12))
    return float(np.sqrt(np.mean(active * active)))

def db(val, ref):
    return 20.0 * np.log10(max(val, 1e-12) / max(ref, 1e-12))

if __name__ == "__main__":
    voice_path, music_path, sfx_path = sys.argv[1], sys.argv[2], sys.argv[3]
    out_path = sys.argv[4] if len(sys.argv) > 4 else "mix_raw.wav"

    voice = read_mono_f32(voice_path)
    N = len(voice)
    music = read_mono_f32(music_path, N)
    sfx = read_mono_f32(sfx_path, N)

    v_rms = gated_rms(voice)
    v_peak = float(np.max(np.abs(voice))) + 1e-9

    # Lock music to 50% of voice gated RMS (-6.02 dB)
    m_rms = gated_rms(music)
    music_scaled = music * (0.5 * v_rms / max(m_rms, 1e-9))

    # Scale SFX to <= 50% of voice gated RMS, and cap peaks at 0.7x voice peak
    s_rms = gated_rms(sfx)
    sfx_scaled = sfx * (0.5 * v_rms / max(s_rms, 1e-9))
    cap = 0.7 * v_peak
    # Softly limit only peaks above cap so transient hits never poke out over narration
    over = np.abs(sfx_scaled) > cap
    if np.any(over):
        sfx_scaled = np.where(over, np.sign(sfx_scaled) * (cap + 0.1 * cap * np.tanh((np.abs(sfx_scaled) - cap) / max(cap, 1e-9))), sfx_scaled)
        sfx_scaled = np.clip(sfx_scaled, -cap, cap)

    mix = voice + music_scaled + sfx_scaled
    peak = float(np.max(np.abs(mix)))
    if peak > 0.98:
        mix = mix * (0.98 / peak)

    fade = min(N, int(0.03 * SR))
    mix[-fade:] *= np.linspace(1.0, 0.0, fade)

    pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(out_path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())

    m_db = db(gated_rms(music_scaled), v_rms)
    s_db = db(gated_rms(sfx_scaled), v_rms)
    print(f"voice_gated_rms={v_rms:.4f} voice_peak={v_peak:.4f}")
    print(f"music_vs_voice={m_db:.2f} dB (target -6.02 dB)")
    print(f"sfx_vs_voice={s_db:.2f} dB (peak={np.max(np.abs(sfx_scaled)):.4f} <= cap {cap:.4f})")
    print(f"wrote {out_path} ({N / SR:.2f}s)")
