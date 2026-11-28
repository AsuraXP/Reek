#!/usr/bin/env python3
"""Narration pass (Kaggle only).

Synthesizes one mp3 per beat with Edge-TTS, then measures the real spoken
duration of each line and, where available, word boundaries. Frame hold times
come from these measurements -- never from a fixed frame budget.

    python3 tts.py --csv visuals.csv --out audio --voice en-US-AndrewNeural --rate +10%
"""
import argparse, asyncio, csv, json, os, re, subprocess, sys

try:
    import edge_tts
except ImportError:
    sys.exit("pip install edge-tts")


def norm(text: str) -> str:
    """Spoken form: numbers expanded, no stray punctuation for the synth."""
    text = text.replace("\u2014", ", ").replace("\u2019", "'").replace("\u2018", "'")
    text = text.replace("\u201c", "").replace("\u201d", "")
    return re.sub(r"\s+", " ", text).strip()


async def speak(text, voice, rate, path):
    for attempt in range(4):
        try:
            await edge_tts.Communicate(text, voice, rate=rate).save(path)
            if os.path.getsize(path) > 1200:
                return True
        except Exception as exc:  # network throttling is common on Colab/Kaggle
            print(f"  retry {attempt + 1}: {exc}", flush=True)
            await asyncio.sleep(1.5 * (attempt + 1))
    return False


def duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", path],
        capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def whisper_words(path):
    """Optional: word-level timings. Returns None if faster-whisper is absent."""
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return None
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(path, word_timestamps=True, vad_filter=False)
    words = []
    for seg in segments:
        for w in (seg.words or []):
            words.append({"word": w.word.strip(), "start": round(w.start, 3),
                          "end": round(w.end, 3)})
    return words or None


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--voice", default="en-US-AndrewNeural")
    ap.add_argument("--rate", default="+10%")
    ap.add_argument("--words", action="store_true", help="try whisper word timings")
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    rows = list(csv.DictReader(open(args.csv, encoding="utf-8")))
    timings, failed = {}, []

    for i, row in enumerate(rows, 1):
        frame = f"beat{row['slide_id']}m{row['moment']}"
        path = os.path.join(args.out, frame + ".mp3")
        text = norm(row["moment_text"])
        print(f"[{i}/{len(rows)}] {frame}  {text[:64]}", flush=True)
        if not await speak(text, args.voice, args.rate, path):
            failed.append(frame)
            continue
        dur = duration(path)
        entry = {"text": text, "duration": round(dur, 3), "audio": path,
                 "words": None, "frame": frame}
        if args.words:
            entry["words"] = whisper_words(path)
        timings[frame] = entry

    json.dump(timings, open(os.path.join(args.out, "timings.json"), "w"), indent=1)
    total = sum(v["duration"] for v in timings.values())
    print(f"\n{len(timings)}/{len(rows)} lines, {total:.1f}s narration "
          f"({total/60:.2f} min), {total*30:.0f} frames at 30fps")
    if failed:
        print("FAILED:", ", ".join(failed))
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
