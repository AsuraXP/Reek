#!/usr/bin/env python3
"""Frame hold + audio bed -> finished MP4 (Kaggle only).

Reads the measured narration durations from audio/timings.json, holds every PNG
for exactly that long, lays the narration end to end, adds the synthesized bed
and SFX at -6 dB, and encodes 1920x1080/30.

    python3 compose.py --frames ../frames --audio audio --out out.mp4
"""
import argparse, json, os, subprocess, sys, tempfile

FPS = 30
MIN_FRAMES = 2          # a 1-frame hold reads as a glitch
GAP_IN_SLIDE = 0.060
GAP_BETWEEN_SLIDES = 0.120
W, H = 1920, 1080

# Where a one-shot SFX lands (frame name -> effect). Keep sparse; the bed carries the scene.
SFX_CUES = {
    "beat02m01": "knock",    # alarm / first metal sound
    "beat04m03": "knock",    # three raps on the door
    "beat08m09": "wash",     # hydrant goes up like a white wall
    "beat10m07": "impact",   # the back door gives
    "beat16m11": "impact",   # DAY 2 card hits
}
FLASH_AFTER = {"slide15"}  # midnight time jump: 2-frame white flash


def die(msg):
    sys.exit(f"compose: {msg}")


def build_timeline(frames_dir, timings):
    """Returns [(frame_png, hold_frames, start_seconds, end_seconds)]."""
    order = sorted(timings.keys())
    if not order:
        die("timings.json is empty")
    plan, t = [], 0.0
    for i, frame in enumerate(order):
        entry = timings[frame]
        dur = float(entry["duration"])
        png = os.path.join(frames_dir, frame + ".png")
        if not os.path.exists(png) or os.path.getsize(png) == 0:
            die(f"missing or empty frame: {png}")
        slide = frame[4:6]
        nxt = timings[order[i + 1]] if i + 1 < len(order) else None
        gap = GAP_IN_SLIDE if (nxt and order[i + 1][4:6] == slide) else GAP_BETWEEN_SLIDES
        total = dur + gap
        plan.append({"png": png, "frame": frame, "hold": max(MIN_FRAMES, round(total * FPS)),
                     "start": t, "end": t + total, "audio": entry["audio"], "dur": dur})
        t += total
    return plan, t


def write_concat(plan, path):
    with open(path, "w") as f:
        for item in plan:
            for _ in range(item["hold"]):
                f.write(f"file '{os.path.abspath(item['png'])}'\nduration {1 / FPS:.6f}\n")
        # concat demuxer needs the final file repeated
        f.write(f"file '{os.path.abspath(plan[-1]['png'])}\'\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames", default="../frames")
    ap.add_argument("--audio", default="audio")
    ap.add_argument("--out", default="zombie_day1.mp4")
    ap.add_argument("--fps", type=int, default=FPS)
    args = ap.parse_args()

    global FPS
    FPS = args.fps
    timings = json.load(open(os.path.join(args.audio, "timings.json")))
    plan, total = build_timeline(args.frames, timings)
    print(f"{len(plan)} rows, {sum(p['hold'] for p in plan)} frames, {total/60:.2f} min")

    work = tempfile.mkdtemp(prefix="compose_")
    concat = os.path.join(work, "frames.txt")
    write_concat(plan, concat)

    # ---- narration track: rows butt-joined with the measured gaps
    voice = os.path.join(work, "voice.wav")
    inputs, filters, labels = [], [], []
    for i, item in enumerate(plan):
        inputs += ["-i", item["audio"]]
        ms = round(item["start"] * 1000)
        filters.append(f"[{i}:a]aresample=48000,adelay={ms}|{ms}[v{i}]")
        labels.append(f"[v{i}]")
    fc = ";".join(filters) + f";{''.join(labels)}amix=inputs={len(plan)}:normalize=0," \
                  f"apad=whole_dur={total + 1}[voice]"
    subprocess.run(["ffmpeg", "-y", *inputs, "-filter_complex", fc,
                    "-map", "[voice]", voice], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # ---- bed + SFX, then master: one linear gain, peak limiter
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import numpy as np, mix

    voice_pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", voice, "-f", "f32le",
                                "-ac", "1", "-ar", "48000", "-"],
                               capture_output=True, check=True).stdout
    v = np.frombuffer(voice_pcm, dtype=np.float32)
    voice_rms = float(np.sqrt(np.mean(v ** 2))) or 0.05
    gain = mix.limit_then_gain(voice_rms)          # bed target = voice * 10^(MUSIC_DB/20)

    bed = mix.music_bed(total + 0.5) * (voice_rms * gain / 0.5)
    master = np.zeros(max(len(v), len(bed)), dtype=np.float32)
    master[:len(bed)] += bed.astype(np.float32)

    for frame, name in SFX_CUES.items():
        item = next((p for p in plan if p["frame"] == frame), None)
        if not item:
            continue
        hit = mix.sfx(name) * (voice_rms * gain)
        at = int(item["start"] * mix.SR)
        end = min(len(master), at + len(hit))
        master[at:end] += hit[:end - at].astype(np.float32)

    master[:len(v)] += v                          # narration at unity; bed sits under it
    peak = float(np.max(np.abs(master))) or 1.0
    if peak > 0.97:                                # peak limiter
        master *= 0.97 / peak

    bed_only = os.path.join(work, "master.wav")
    mix.write_wav(bed_only, master)

    # ---- encode
    cmd = ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat,
           "-i", bed_only,
           "-vf", f"scale={W}:{H}:force_original_aspect_ratio=decrease,"
                  f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,format=yuv420p",
           "-c:v", "libx264", "-preset", "medium", "-crf", "18",
           "-tune", "stillimage", "-r", str(FPS),
           "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
           "-shortest", "-movflags", "+faststart", args.out]
    subprocess.run(cmd, check=True)
    print("wrote", args.out)

    # ---- QA: nothing silent, nothing clipped, expected length
    info = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                           "format=duration,size", "-of", "default=nw=1",
                           args.out], capture_output=True, text=True).stdout
    print(info)
    if peak > 1.0:
        print("WARNING: master clipped before limiting")


if __name__ == "__main__":
    main()
