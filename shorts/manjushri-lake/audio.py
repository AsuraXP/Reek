"""Synthesized score + SFX for "The Lake That Became a City". Writes music.wav, sfx.wav, mix_raw.wav.
Everything is generated from scratch (numpy): a bansuri-like flute, plucked strings, pads, frame drum,
cymbals, water noise. Cue times come from work/story.json (frames / 30)."""
import json, wave, subprocess, numpy as np

SR = 48000
S = json.load(open('work/story.json'))
FPS = S['FPS']; TOTAL = S['TOTAL']
DUR = TOTAL / FPS
N = int(DUR * SR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def place(buf, sig, t0, gain=1.0):
    i = int(max(0, t0) * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

def env(n, a=0.006, d=0.25, s=0.0, r=0.2, sus=1.0):
    t = np.arange(n) / SR; e = np.ones(n)
    e *= np.minimum(1, t / max(a, 1e-5))
    if d > 0: e *= (1 - sus) * np.exp(-t / d) + sus
    rel = np.minimum(1, (n / SR - t) / max(r, 1e-5)); e *= np.clip(rel, 0, 1)
    return e.astype(np.float32)

def lp(x, cutoff, res=2):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X = X / (1 + (f / cutoff) ** res)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X = X / (1 + (lo / np.maximum(f, 1)) ** 3) / (1 + (f / hi) ** 3)
    return np.fft.irfft(X, len(x)).astype(np.float32)

midi = lambda m: 440.0 * 2 ** ((m - 69) / 12)

# ------------- instruments -------------
def flute(f, dur, amp=1.0, vib=4.6, breath=0.09):
    n = int(dur * SR); t = np.arange(n) / SR
    v = 1 + 0.006 * np.sin(2 * np.pi * vib * t) * np.minimum(1, t / 0.35)
    ph = 2 * np.pi * f * np.cumsum(v) / SR
    s = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph) + 0.03 * np.sin(4 * ph)
    s += breath * bp(rng.standard_normal(n), f * 0.9, f * 2.4)
    return (s * env(n, 0.09, 0.6, 0.75, 0.35)).astype(np.float32) * amp

def pluck(f, dur, amp=1.0, bright=0.55):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for k in range(1, 9): s += (bright ** (k - 1)) * np.sin(2 * np.pi * f * k * t) / k ** 1.2
    return (s * env(n, 0.004, dur * 0.45, 0.0, 0.1)).astype(np.float32) * amp

def pad(freqs, dur, amp=1.0, cutoff=1400.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for det in (-0.0018, 0.0, 0.0021):
            ph = 2 * np.pi * f * (1 + det) * t
            s += sum(np.sin(k * ph) / k ** 1.35 for k in range(1, 7))
    s = lp((s / (len(freqs) * 3)).astype(np.float32), cutoff)
    return (s * env(n, 0.7, 0.0, 1.0, 1.1)).astype(np.float32) * amp

def bell(f, dur=3.0, amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for r, a in [(1, 1), (2.01, .5), (2.98, .28), (4.2, .12), (5.6, .08)]:
        s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * (1.6 + r * 0.6))
    return (s * np.minimum(1, t / 0.004)).astype(np.float32) * amp * 0.4

def choir(freqs, dur, amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in freqs:
        ph = 2 * np.pi * f * t
        s += sum(np.sin(k * ph) / k for k in range(1, 8) if k % 2)
        s += 0.3 * np.sin(2 * np.pi * f * 1.005 * t)
    s = bp(s.astype(np.float32), 220, 1900)
    return (s / len(freqs) * env(n, 0.6, 0.0, 1.0, 0.9)).astype(np.float32) * amp

def frame_drum(dur=0.5, amp=1.0, low=68):
    n = int(dur * SR); t = np.arange(n) / SR
    f = low + 40 * np.exp(-t * 22)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    s += bp(rng.standard_normal(n), 120, 900) * np.exp(-t * 26) * 0.35
    return (s * amp).astype(np.float32)

def big_drum(dur=1.6, amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 44 + 70 * np.exp(-t * 10)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    s += lp(rng.standard_normal(n).astype(np.float32), 900) * np.exp(-t * 5) * 0.5
    return (s * amp).astype(np.float32)

def cymbal(dur=2.6, amp=1.0, bright=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = bp(rng.standard_normal(n), 3000 * bright, 13000)
    s = s * (np.exp(-t * 2.1) * 0.9 + 0.1)
    return (s * amp).astype(np.float32)

def snare(dur=0.22, amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = bp(rng.standard_normal(n), 220, 5200) * np.exp(-t * 22)
    s += np.sin(2 * np.pi * 190 * t) * np.exp(-t * 26) * 0.4
    return (s * amp).astype(np.float32)

def water_noise(dur, amp=1.0, lo=180, hi=5200, swell=0.6):
    n = int(dur * SR); t = np.arange(n) / SR
    s = bp(rng.standard_normal(n), lo, hi)
    e = np.minimum(1, t / 0.35) * np.exp(-t * (0.55 / max(swell, .05)))
    e *= np.minimum(1, (dur - t) / 0.6)
    return (s * e * amp).astype(np.float32)

def whoosh(dur=0.6, amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = bp(rng.standard_normal(n), 400, 6000)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return (s * e * amp).astype(np.float32)

def scrape(dur=0.45, amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * (2600 + 900 * np.sin(t * 60)) * t) * 0.5 + bp(rng.standard_normal(n), 1800, 9000) * 0.5
    return (s * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5 * amp).astype(np.float32)

def ting(f=1760, dur=1.4, amp=1.0):
    return bell(f, dur, amp) * 1.6

# ------------- score -------------
music = np.zeros(N, np.float32)
sfx = np.zeros(N, np.float32)
F = lambda fr: fr / FPS   # frame -> seconds

# --- A: dawn over the lake (0 -> 344)
pad(np.array([midi(50), midi(57), midi(62), midi(66)]) * 0.5, F(344) + 1.2, 0.5, 900)
place(music, pad(np.array([midi(50), midi(57), midi(62)]) * 0.5, F(180), 0.5, 800), 0)
place(music, pad(np.array([midi(53), midi(60), midi(65)]) * 0.5, F(170), 0.45, 900), F(174))
mel_A = [(0, 74, 1.2), (36, 69, 1.0), (72, 71, 0.9), (110, 74, 1.4), (150, 76, 1.0), (178, 74, 1.2),
         (214, 69, 1.6), (252, 66, 1.0), (280, 69, 1.3), (312, 71, 1.6)]
for fr, m, d in mel_A:
    place(music, flute(midi(m), d + 0.5, 0.3), F(fr))
for fr in (60, 168, 268, 330):
    place(music, bell(midi(62), 3.4, 0.18), F(fr))
for fr in range(24, 344, 32):
    place(music, pluck(midi(43), 1.4, 0.18, 0.4), F(fr))

# --- B: the monk comes (344 -> 574)
place(music, pad(np.array([midi(55), midi(62), midi(67), midi(71)]) * 0.5, F(230), 0.5, 1300), F(344))
for i, fr in enumerate(range(352, 574, 24)):
    place(music, pluck(midi([55, 59, 62, 67, 71][i % 5] + 12), 1.2, 0.22, 0.6), F(fr))
    if i % 2 == 0: place(music, frame_drum(0.45, 0.22), F(fr))
mel_B = [(360, 71, 1.0), (392, 74, 1.0), (420, 76, 1.2), (452, 74, 0.8), (488, 71, 1.0), (520, 69, 1.4), (548, 67, 1.2)]
for fr, m, d in mel_B:
    place(music, flute(midi(m), d + 0.4, 0.26), F(fr))
place(music, choir(np.array([midi(55), midi(62)]) * 0.5, F(120), 0.12), F(490))

# --- C: tension (574 -> 640)
tn = int(F(66) * SR); tt = np.arange(tn) / SR
trem = np.sin(2 * np.pi * midi(38) * tt) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * tt))
trem += 0.5 * np.sin(2 * np.pi * midi(45) * tt) * (0.5 + 0.5 * np.sin(2 * np.pi * 9.3 * tt))
cresc = np.minimum(1, tt / (F(66))) ** 1.6
place(music, (lp(trem.astype(np.float32), 900) * cresc * 0.5), F(574))
for i in range(18):
    place(music, snare(0.12, 0.05 + i * 0.012), F(574 + i * 3.6))
place(music, whoosh(0.8, 0.3), F(632))

# --- D: the cut + the roar (640 -> 784)
place(music, big_drum(1.8, 0.9), F(640))
place(music, cymbal(2.8, 0.4), F(640))
place(music, choir(np.array([midi(50), midi(57), midi(62), midi(65)]) * 0.5, F(150), 0.3), F(640))
for fr in range(644, 784, 16):
    place(music, frame_drum(0.5, 0.4), F(fr))
    place(music, frame_drum(0.35, 0.22, 90), F(fr + 8))
place(music, pad(np.array([midi(50), midi(57), midi(64)]) * 0.5, F(80), 0.35, 1600), F(706))
place(music, big_drum(2.2, 0.8), F(712)); place(music, cymbal(3.4, 0.45), F(712))

# --- E: the valley (784 -> end)
place(music, pad(np.array([midi(50), midi(57), midi(62), midi(66), midi(69)]) * 0.5, F(210), 0.6, 1500), F(784))
mel_E = [(792, 74, 1.2), (820, 78, 1.0), (852, 81, 1.4), (888, 78, 1.2), (918, 74, 1.6), (952, 76, 2.0)]
for fr, m, d in mel_E:
    place(music, flute(midi(m), d + 0.6, 0.3), F(fr))
for i, fr in enumerate(range(784, TOTAL - 10, 30)):
    place(music, pluck(midi([50, 57, 62, 66][i % 4] + 12), 1.6, 0.16, 0.5), F(fr))
place(music, bell(midi(62), 4.0, 0.2), F(784))
place(music, bell(midi(69), 4.5, 0.18), F(928))

# fade the bed out over the last second and a half
i0 = int((DUR - 0.55) * SR); music[i0:] *= np.linspace(1, 0, N - i0) ** 1.5

# ------------- sfx -------------
def cue(fr, sid, gain):
    t0 = F(fr)
    if sid == 'wind': place(sfx, water_noise(2.6, 0.16, 300, 2400, 0.9), t0)
    elif sid == 'drone': pass
    elif sid == 'shimmer': place(sfx, bell(midi(86), 3.0, 0.16), t0)
    elif sid == 'rumble': place(sfx, water_noise(2.4, 0.7, 40, 320, 1.0), t0)
    elif sid == 'hiss': place(sfx, water_noise(2.2, 0.4, 900, 7000, 0.5), t0)
    elif sid == 'whoosh': place(sfx, whoosh(1.0, 0.5), t0)
    elif sid == 'chime': place(sfx, ting(midi(79), 2.4, 0.3), t0); place(sfx, bell(midi(86), 3.0, 0.16), t0 + 0.06)
    elif sid == 'ting': place(sfx, ting(midi(84), 1.6, 0.22), t0)
    elif sid == 'beg': place(sfx, choir(np.array([midi(45), midi(52)]) * 0.5, F(90), 0.20), t0)
    elif sid == 'draw': place(sfx, scrape(0.55, 0.45), t0)
    elif sid == 'slash': place(sfx, whoosh(0.45, 0.7), t0); place(sfx, cymbal(1.6, 0.25, 1.6), t0)
    elif sid == 'roar': place(sfx, water_noise(3.6, 0.55, 60, 7000, 1.1), t0); place(sfx, big_drum(2.4, 0.3), t0)
    elif sid == 'crash': place(sfx, cymbal(3.0, 0.35), t0)
    elif sid == 'bell': place(sfx, bell(midi(69), 5.0, 0.4), t0); place(sfx, bell(midi(76), 4.0, 0.2), t0 + 0.12)

for c in S['CUES']:
    cue(c['f'], c['id'], c.get('gain', 0.7))

# gentle splash/whoosh accents on the two big visual moments
place(sfx, whoosh(0.7, 0.35), F(708))
place(sfx, water_noise(1.6, 0.45, 200, 5000, 0.7), F(720))

# ------------- levels -------------
def gated_rms(x, thresh_db=-45):
    x = x.astype(np.float32)
    fr = 1024; n = len(x) // fr * fr
    e = np.sqrt(np.mean(x[:n].reshape(-1, fr) ** 2, axis=1) + 1e-12)
    m = e > 10 ** (thresh_db / 20)
    return float(np.sqrt(np.mean(e[m] ** 2))) if m.any() else float(np.sqrt(np.mean(x ** 2)))

def rms(x): return float(np.sqrt(np.mean(x.astype(np.float64) ** 2) + 1e-12))

music_r, sfx_r = gated_rms(music), gated_rms(sfx)
# reference: the bed sits at 0.045 RMS (a music-forward short, since there is no voice)
target = 0.045
music *= target / max(music_r, 1e-6)
sfx *= (target * 0.85) / max(rms(sfx), 1e-6)
# soft-limit the SFX peaks instead of scaling everything down
sfx = np.tanh(sfx / (target * 1.1)).astype(np.float32) * (target * 1.1)
mix = music + sfx
mix = np.tanh(mix * 1.02)
# ------------- final level: look-ahead limiter in numpy (exact ceiling), then RMS match
mix = mix / max(np.abs(mix).max(), 1e-6)
CEIL = 0.82
look = int(0.005 * SR)
env = np.abs(mix)
k = np.ones(2 * look + 1, np.float32)
env = np.maximum.reduceat(np.pad(env, (look, look), mode='edge'), np.arange(0, len(env) + 2 * look - len(env) + 1 - 1, 1)[:len(env)]) if False else env
# sliding max via stride trick on the padded signal
pad = np.pad(env, (look, look), mode='edge')
win = np.lib.stride_tricks.sliding_window_view(pad, 2 * look + 1)
env = win.max(axis=1).astype(np.float32)
gain = np.minimum(1.0, CEIL / np.maximum(env, 1e-9))
# smooth the gain: fast attack, slower release
smooth_g = np.empty_like(gain)
prev = 1.0
atk = np.exp(-1.0 / (0.0015 * SR)); rel = np.exp(-1.0 / (0.060 * SR))
for i in range(len(gain)):
    c = atk if gain[i] < prev else rel
    prev = c * prev + (1 - c) * gain[i]
    smooth_g[i] = min(prev, gain[i])
mix = (mix * smooth_g).astype(np.float32)
target_rms = 10 ** (-14.3 / 20)
mix *= target_rms / max(rms(mix), 1e-9)
mix *= min(1.0, 0.87 / max(np.abs(mix).max(), 1e-9))

def write(path, x, channels=2):
    x = np.clip(x, -1, 1).astype(np.float32)
    pcm = (x * 32767).astype('<i2')
    if channels == 2: pcm = np.stack([pcm, pcm], axis=1).reshape(-1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(channels); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

write('music.wav', music); write('sfx.wav', sfx); write('mix_raw.wav', mix)
print(f'dur {DUR:.2f}s  music rms {rms(music):.4f}  sfx rms {rms(sfx):.4f}  mix peak {np.abs(mix).max():.2f}')
prof = [float(np.sqrt(np.mean(mix[i*SR:(i+1)*SR]**2))) for i in range(int(DUR))]
print('energy per second:', ' '.join(f'{v*100:.0f}' for v in prof))
print('first-sample nonzero at', float(t_all[np.argmax(np.abs(mix)>0.01)]), 's')
