"""Synthesize music bed (work/music.wav) and SFX stem (work/sfx.wav) for The Boston Molasses Flood (1919).
Timed precisely to voice.mp3 (39.63 s, 1189 frames @ 30 fps) and mixed via mix.py.
See work/PLAN.md for the shot table the cue frames below refer to.
"""
import os, subprocess, wave
import numpy as np

SR = 48000
os.makedirs("work", exist_ok=True)

# Match exact voice duration
raw_v = subprocess.run(
    ["/tmp/envtest/bin/ffmpeg", "-v", "error", "-i", "voice.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
    capture_output=True, check=True,
).stdout
N = len(np.frombuffer(raw_v, np.float32))
DUR = N / SR
rng = np.random.default_rng(1919)

def lp_fast(x, cutoff):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1.0 / (1.0 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1.0 - 1.0 / (1.0 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def bp_fast(x, lo, hi):
    return hp_fast(lp_fast(x, hi), lo)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR)
    if i < 0:
        sig = sig[-i:]
        i = 0
    j = min(N, i + len(sig))
    if i < N and j > i:
        buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440.0 * 2.0 ** ((m - 69) / 12.0)

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return (np.minimum(1.0, t / max(a, 1e-4)) * np.exp(-t / max(r, 1e-4))).astype(np.float32)

# ---------------- 1. MUSIC BED ----------------
music = np.zeros(N, np.float32)
BPM = 112.0
beat = 60.0 / BPM

def harpsichord(f, dur=0.38):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = sum((0.72 ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(7))
    return (s * env(n, 0.002, dur * 0.35)).astype(np.float32)

def strings_pad(fs, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n, np.float32)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.004 * np.sin(2 * np.pi * 4.8 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.35 for k in range(6))
    a = np.minimum(1.0, t / 0.09) * np.minimum(1.0, (dur - t) / 0.16).clip(0.0)
    return lp_fast((s * a).astype(np.float32), 1600) / max(1, len(fs))

def brass_horn(fs, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n, np.float32)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5.2 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.2 for k in range(8))
    a = np.minimum(1.0, t / 0.05) * np.minimum(1.0, (dur - t) / 0.12).clip(0.0)
    return lp_fast((s * a).astype(np.float32), 2000) / max(1, len(fs))

def drum(kind):
    if kind == "kick":
        n = int(0.32 * SR); t = np.arange(n) / SR
        f = 54 + 88 * np.exp(-t * 32)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9.5)).astype(np.float32)
    n = int(0.16 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 30) * 0.5 + np.sin(2 * np.pi * 200 * t) * np.exp(-t * 22) * 0.45
    return hp_fast(s.astype(np.float32), 320)

# ---------------- MUSIC BED ----------------
# Timeline (seconds): hook 0-4.07 | tank 4.10-10.47 | leaks 10.50-15.23 | complain 15.27-18.67 | steel 18.70-23.10
#                burst 23.13-25.60 | flood 25.63-28.93 | aftermath 28.97-32.00 | court 32.03-36.00 | coda 36.03-39.63
music = np.zeros(N, np.float32)
BPM = 100.0
beat = 60.0 / BPM

# Phase A (0.00 -> 4.05 s): hook — low ticking menace under the flash-forward, no melody
place(music, strings_pad([midi(45), midi(48), midi(52)], 4.0), 0.05, 0.14)
for k in range(8):
    tb = 0.3 + k * 0.5
    if tb < 4.0: place(music, harpsichord(midi(45 if k % 2 == 0 else 52), 0.18), tb, 0.14)
    if tb < 4.0: place(music, drum("kick"), tb, 0.30)

# Phase B (4.10 -> 15.20 s): curious, light — the tank, the leaks, the brown paint. March in Am: Am -> F -> C -> E7
prog_am = [(45, [57, 60, 64]), (41, [53, 57, 60]), (48, [55, 60, 64]), (40, [52, 56, 59])]
bar = 0; tt = 4.10
while tt < 15.15:
    root, ch = prog_am[bar % 4]
    place(music, strings_pad([midi(m) for m in ch], beat * 4 * 0.96), tt, 0.13)
    for b in range(4):
        tb = tt + b * beat
        if tb >= 15.15: break
        place(music, drum("kick" if b % 2 == 0 else "snare"), tb, 0.42 if b % 2 == 0 else 0.22)
        place(music, harpsichord(midi(root), 0.34), tb, 0.24)
        place(music, harpsichord(midi(ch[(b + bar) % 3] + 12), 0.22), tb + beat * 0.5, 0.13)
    if bar % 4 == 3 and tt < 13.0:
        for k, m in enumerate([ch[0] + 12, ch[1] + 12, ch[2] + 12]):
            place(music, brass_horn([midi(m)], beat * 0.4), tt + 2 * beat + k * beat * 0.5, 0.07)
    bar += 1; tt += beat * 4

# Phase C (15.27 -> 18.65 s): "Folks complained... trust us" — smug little pizzicato waltz-ish bounce (Dm -> G7 -> Dm)
notes_c = [62, 65, 69, 67, 65, 62, 60, 62, 65, 69, 71, 69, 65, 62]
for k, m in enumerate(notes_c):
    tb = 15.30 + k * 0.24
    if tb < 18.60: place(music, harpsichord(midi(m), 0.22), tb, 0.28)
    if k % 3 == 0 and tb < 18.60: place(music, harpsichord(midi(m - 12), 0.30), tb, 0.18)

# Phase D (18.70 -> 23.10 s): steel set — music STOPS; a rising tense tremolando (Dm add b2) builds under the inflating balloon
place(music, strings_pad([midi(50), midi(53), midi(56)], 4.3), 18.72, 0.17)
for k, m in enumerate([50, 51, 50, 51, 50, 51, 53, 51]):
    tb = 18.75 + k * 0.52
    if tb < 22.0: place(music, harpsichord(midi(m), 0.20), tb, 0.16 + 0.02 * k)

# Phase E (23.13 -> 28.95 s): burst + flood — held breath on "one warm afternoon" then the STING lands at f 746 (24.87 s); low rumble drives the flood
place(music, strings_pad([midi(38), midi(45), midi(50)], 1.75), 23.15, 0.15)
drum_flood_n = int(4.1 * SR); td = np.arange(drum_flood_n) / SR
rumble = lp_fast(rng.standard_normal(drum_flood_n).astype(np.float32), 120) * (0.6 + 0.4 * np.sin(2 * np.pi * 2.3 * td)) * np.minimum(1.0, td / 0.3) * np.minimum(1.0, (4.1 - td) / 0.5).clip(0.0)
place(music, rumble, 24.90, 0.32)
for k in range(9):  # pounding pulse as the wave races downhill
    tb = 25.70 + k * 0.36
    if tb < 28.85: place(music, drum("kick"), tb, 0.40)

# Phase F (28.97 -> 32.00 s): aftermath — music out; deep drone only
dn = int(3.1 * SR); td = np.arange(dn) / SR
drone = (np.sin(2 * np.pi * 55.0 * td) + 0.55 * np.sin(2 * np.pi * 82.4 * td) + 0.35 * np.sin(2 * np.pi * 110.0 * td)) * np.minimum(1.0, td / 0.9) * np.exp(-td / 2.6)
place(music, lp_fast(drone.astype(np.float32), 550), 28.97, 0.24)

# Phase G (32.03 -> 36.00 s): court — dry, sparse, mock-serious: stately quarter-notes on a muted brass, Gm -> D7
prog_g = [(43, [55, 58, 62]), (50, [54, 57, 60])]
for k in range(10):
    tb = 32.10 + k * 0.40
    if tb >= 35.95: break
    root, ch = prog_g[(k // 5) % 2]
    place(music, harpsichord(midi(root), 0.30), tb, 0.20)
    if k % 2 == 0: place(music, brass_horn([midi(ch[0]), midi(ch[2])], 0.38), tb, 0.07)

# Phase H (36.03 -> 39.63 s): coda — warm resolving cadence: C -> F -> G -> C (slow, soft), final chord held to the end
for (t0, ch, d) in [(36.08, [48, 55, 60, 64], 0.95), (37.05, [53, 57, 60, 65], 0.95), (38.02, [55, 59, 62, 67], 0.95)]:
    place(music, strings_pad([midi(m) for m in ch], d), t0, 0.16)
    place(music, brass_horn([midi(ch[0] + 12), midi(ch[2] + 12)], d * 0.8), t0, 0.06)
fin_n = max(1, int((DUR - 39.0) * SR))
place(music, strings_pad([midi(48), midi(55), midi(60), midi(64), midi(67)], DUR - 39.0), 39.0, 0.18)

# ---------------- 2. SFX STEM ----------------
sfx = np.zeros(N, np.float32)
noise = lambda d: rng.standard_normal(max(1, int(d * SR))).astype(np.float32)
F = lambda f: f / 30.0

def whoosh(d=0.5, hi=1600):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    return (lp_fast(noise(d), hi) * np.sin(np.pi * t / d) ** 2 * 0.65).astype(np.float32)

def thunk(f0=88, d=0.32):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    return (
        np.sin(2 * np.pi * f0 * t * (1 + 0.65 * np.exp(-t * 36))) * np.exp(-t * 13)
        + lp_fast(noise(d), 1000) * np.exp(-t * 28) * 0.55
    ).astype(np.float32)

def boom_drop(d=0.85, f0=68):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * f0 * t * (1 + 0.8 * np.exp(-t * 24))) * np.exp(-t * 6.5)
    crack = bp_fast(noise(d), 220, 1800) * np.exp(-t * 18) * 0.7
    rum = lp_fast(noise(d), 190) * np.exp(-t * 4.2) * 1.4
    return (sub + crack + rum).astype(np.float32)

def splash(d=0.95):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    hi = bp_fast(noise(d), 450, 4200) * np.exp(-t * 4.5) * np.minimum(1.0, t / 0.012)
    lo = lp_fast(noise(d), 380) * np.exp(-t * 7.5) * 1.3
    return (hi + lo).astype(np.float32)

def creak(d=0.65, f0=145):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    rate = f0 * (1 + 0.38 * np.sin(2 * np.pi * 1.4 * t / d))
    ph = np.cumsum(rate) / SR
    pulses = (np.mod(ph, 1.0) < 0.09).astype(np.float32)
    s = lp_fast(pulses * (0.65 + 0.35 * rng.random(n).astype(np.float32)), 2000) * np.sin(np.pi * t / d)
    return hp_fast(s, 220) * 1.8

def pop_boing(f0=340, f1=620, d=0.22):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    freq = f0 + (f1 - f0) * (1 - np.exp(-t * 18))
    return (np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 11) * 0.7).astype(np.float32)

def ting():
    n = int(0.85 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(1975, 5), (2960, 7), (3950, 9)]) * 0.35).astype(np.float32)

def cannon_boom(d=1.1):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * 58 * t * (1 + 0.9 * np.exp(-t * 28))) * np.exp(-t * 5.0)
    blast = lp_fast(noise(d), 900) * np.exp(-t * 6.0) * 1.1
    tail = lp_fast(noise(d), 260) * np.exp(-t * 2.2) * 0.9
    return (thump + blast + tail).astype(np.float32)

def whistle_fall(d=0.65):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    f = 920 * np.exp(-t * 2.6)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * 0.45).astype(np.float32)

def breeze_gust(d=1.6):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    swish = bp_fast(noise(d), 350, 2600) * np.sin(np.pi * t / d) ** 1.6
    whis = np.sin(2 * np.pi * (420 + 110 * np.sin(np.pi * t / d)) * t) * 0.08 * np.sin(np.pi * t / d) ** 2
    return (swish * 0.8 + whis).astype(np.float32)

def bubbles(d=2.4):
    n = max(1, int(d * SR)); t = np.arange(n) / SR
    out = lp_fast(noise(d), 550) * 0.25 * np.sin(np.pi * t / d)
    for _ in range(28):
        tb = rng.uniform(0.05, d - 0.15)
        bi = int(tb * SR); bd = int(0.09 * SR); bt = np.arange(bd) / SR
        bf = rng.uniform(320, 780) * np.exp(bt * 8)
        bs = np.sin(2 * np.pi * np.cumsum(bf) / SR) * np.sin(np.pi * bt / 0.09) * 0.28
        out[bi:bi + bd] += bs[: max(0, min(bd, n - bi))]
    return out.astype(np.float32)

def sting():
    n = int(1.9 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 44 * t) * np.exp(-t * 1.4) * 1.2
    hit = lp_fast(noise(1.9), 850) * np.exp(-t * 6.0) * 0.9
    stab = brass_horn([midi(45), midi(48), midi(51)], 1.3)
    s = low + hit
    s[: len(stab)] += stab * 1.8 * np.exp(-np.arange(len(stab)) / SR * 1.8)
    return s.astype(np.float32)

# Shot 1 (f 0-122) hook: the wave rolling toward us — low whoosh swell, lamp topples, splash loop
place(sfx, whoosh(1.4, 700), F(2), 0.55)
place(sfx, lp_fast(noise(3.6), 160) * np.sin(np.pi * np.arange(int(3.6 * SR)) / SR / 3.6) ** 1.2, F(0), 0.5)   # syrupy rumble bed
place(sfx, thunk(70, 0.45), F(68), 0.8)          # lamp topple (kick)
place(sfx, splash(0.8), F(70), 0.6)
place(sfx, thunk(64, 0.5), F(104), 0.9)          # second lamp (kick)
place(sfx, splash(0.9), F(106), 0.65)
place(sfx, whoosh(0.4, 2400), F(60), 0.35)       # hat spins past
place(sfx, whoosh(0.3, 900), F(121), 0.4)        # cut

# Shot 2 (f 123-314) tank: street ambience, two tiny footsteps, wind
place(sfx, breeze_gust(2.2), F(150), 0.35)
for k in range(6):
    place(sfx, thunk(150, 0.07), F(190 + k * 9), 0.18)   # kid trotting

# Shot 3 (f 315-457) leaks: drips (random plops), roller squelch strokes, kid's jar clink
for k in range(12):
    place(sfx, pop_boing(900, 420, 0.07), F(318 + k * 11 + (k % 3) * 2), 0.16)   # drips
for k in range(6):                                                              # paint roller strokes f 372-452
    place(sfx, bp_fast(noise(0.35), 300, 1400) * np.sin(np.pi * np.arange(int(0.35 * SR)) / SR / 0.35) * 0.5, F(372 + k * 14), 0.28)
place(sfx, ting(), F(438), 0.35)                 # jar clink
place(sfx, whoosh(0.3, 900), F(456), 0.4)        # cut

# Shot 4 (f 458-560) complain: finger-wag thuds, exec sweat drop, a smug "ding" on "trust us"
for k in range(4):
    place(sfx, thunk(120, 0.12), F(464 + k * 7), 0.3)
place(sfx, pop_boing(1200, 500, 0.12), F(505), 0.3)   # sweat drop
place(sfx, ting(), F(548), 0.4)                       # "trust us" grin
place(sfx, whoosh(0.3, 900), F(559), 0.4)             # cut

# Shot 5 (f 561-693) steel set: flash-in sting-lite, balloon stretch creaks, POP at f 662
place(sfx, sting(), F(561), 0.35)                 # flash cut (softened)
for k in range(5):
    place(sfx, creak(0.45, 220 + k * 30), F(580 + k * 18), 0.55)   # rubber stretching
place(sfx, cannon_boom(0.5), F(662), 0.75)        # POP
place(sfx, whoosh(0.6, 1200), F(663), 0.5)        # shards
place(sfx, whoosh(0.3, 900), F(692), 0.4)         # cut

# Shot 6 (f 694-768) burst: warm wind, metal groan f 736-746, TEAR + STING at f 746, debris crashes
place(sfx, breeze_gust(1.6), F(698), 0.5)
place(sfx, creak(0.9, 85), F(736), 0.9)           # panel bulging
place(sfx, sting(), F(746), 0.95)                 # THE BURST
place(sfx, boom_drop(1.2, 55), F(746), 1.0)
place(sfx, whoosh(0.9, 2000), F(748), 0.6)        # plate flying
for k in range(6):
    place(sfx, thunk(180 + k * 20, 0.1), F(752 + k * 2.5), 0.35)   # rivets pinging
place(sfx, thunk(60, 0.6), F(764), 0.9)          # plate crashes down
place(sfx, splash(1.0), F(765), 0.7)

# Shot 7 (f 769-868) flood: racing syrup roar bed, lamps topple (f 799, 834), firehouse crash (f 845), wagon flip (f 861), scream-free
n7 = int(3.0 * SR); t7 = np.arange(n7) / SR
roar = lp_fast(noise(3.0), 420) * (0.55 + 0.45 * np.sin(2 * np.pi * 1.7 * t7)) * np.minimum(1.0, t7 / 0.25) * np.minimum(1.0, (3.0 - t7) / 0.4).clip(0.0)
place(sfx, roar, F(769), 0.55)
for fr in (799, 834):
    place(sfx, thunk(66, 0.5), F(fr), 0.85); place(sfx, splash(0.8), F(fr + 2), 0.6)
place(sfx, creak(1.2, 70), F(794), 0.85)          # firehouse groaning
place(sfx, boom_drop(1.1, 48), F(845), 1.0)       # firehouse comes down
place(sfx, whoosh(0.5, 800), F(843), 0.6)         # wagon lifts
place(sfx, thunk(58, 0.7), F(858), 0.95)          # wagon slams
place(sfx, splash(1.1), F(860), 0.75)
place(sfx, splash(0.9), F(852), 0.5)              # worker goes under

# Shot 8 (f 869-960) aftermath: near-silence — dripping, a distant bell tolls twice, bubbles
place(sfx, bubbles(2.2), F(872), 0.3)
for k in range(5):
    place(sfx, pop_boing(800, 380, 0.08), F(880 + k * 15), 0.14)
def bell(f=392, d=2.6):
    n = int(d * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, k in [(1.0, 1.3), (2.0, 2.1), (2.76, 3.0), (4.07, 4.5)]) * 0.4).astype(np.float32)
place(sfx, bell(), F(918), 0.5)
place(sfx, bell(392), F(948), 0.42)

# Shot 9 (f 961-1080) court: gavel knocks (f 1022, 1032), page rustle, murmuring hush, plate card slide-in
place(sfx, whoosh(0.3, 900), F(960), 0.4)         # flash cut
place(sfx, bp_fast(noise(2.5), 200, 900) * 0.12 * np.sin(np.pi * np.arange(int(2.5 * SR)) / SR / 2.5), F(965), 0.5)   # courtroom murmur
place(sfx, thunk(1400, 0.06), F(1022), 0.75)      # gavel 1
place(sfx, thunk(1400, 0.06), F(1026), 0.6)       # gavel 2
place(sfx, thunk(1400, 0.06), F(1032), 0.75)      # gavel 3
place(sfx, whoosh(0.35, 1800), F(1022), 0.4)      # exhibit plate rises
place(sfx, ting(), F(1024), 0.25)
place(sfx, whoosh(0.3, 900), F(1079), 0.4)        # cut

# Shot 10 (f 1081-1188) coda: harbor gulls, lapping water, steamer horn far away, a soft sniff
place(sfx, breeze_gust(2.5), F(1085), 0.3)
def gull(d=0.6):
    n = int(d * SR); t = np.arange(n) / SR
    f = 1500 + 500 * np.sin(np.pi * t / d) ** 2 - 300 * t / d
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2 * 0.18).astype(np.float32)
place(sfx, gull(), F(1100), 0.6); place(sfx, gull(0.5), F(1108), 0.45); place(sfx, gull(), F(1160), 0.5)
place(sfx, lp_fast(noise(3.4), 300) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.9 * np.arange(int(3.4 * SR)) / SR)) * 0.12, F(1085), 0.6)   # lapping water
def horn(d=1.6):
    n = int(d * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * 110 * r * t + 0.004 * np.sin(2 * np.pi * 5 * t)) / r for r in (1, 2, 3)) * np.minimum(1.0, t / 0.15) * np.minimum(1.0, (d - t) / 0.4).clip(0.0)
    return (lp_fast(s.astype(np.float32), 900) * 0.3).astype(np.float32)
place(sfx, horn(), F(1125), 0.45)
for k in range(3):
    place(sfx, bp_fast(noise(0.25), 400, 1800) * np.sin(np.pi * np.arange(int(0.25 * SR)) / SR / 0.25) * 0.25, F(1140 + k * 10), 0.3)   # sniffs

def write_wav(path, sig):
    peak = float(np.max(np.abs(sig))) + 1e-9
    if peak > 0.98:
        sig = sig * (0.98 / peak)
    pcm = (np.clip(sig, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())

write_wav("work/music.wav", music)
write_wav("work/sfx.wav", sfx)
print(f"wrote work/music.wav and work/sfx.wav ({DUR:.2f}s, {N} samples)")
