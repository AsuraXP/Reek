# Kaggle runner — zombie_day1

**ALL audio work happens here, never in the repo workspace.** Three cells, in order.

## 0. Setup

```python
!pip install -q edge-tts pillow numpy
# optional, only if you want whisper word timings instead of the alignment fallback
# !pip install -q faster-whisper
!apt -qq install -y ffmpeg > /dev/null
```

Pull the frames and the spine (public repo example — swap for your fork):

```python
!git clone --depth 1 --branch arena/0810db46-reek https://github.com/AsuraXP/Reek.git reek
!ls reek/zombie_day1_video/frames | wc -l     # must print 146
```

## 1. Narration (TTS + word timings)

```python
!python reek/zombie_day1_video/kaggle/tts.py \
    --csv reek/zombie_day1_video/visuals.csv \
    --out /kaggle/working/audio \
    --voice en-US-AndrewNeural --rate +10%
```

Produces, per row: `audio/beatSSmMM.mp3` plus `audio/timings.json`
(`{frame_id: {"duration": float, "words": [...]}}`). Each line is synthesized
on its own, so the frame duration **is** the spoken duration — no hardcoded
frame counts anywhere.

## 2. Compose (frame hold → video, then music bed + SFX at −6 dB)

```python
!python reek/zombie_day1_video/kaggle/compose.py \
    --frames reek/zombie_day1_video/frames \
    --audio /kaggle/working/audio \
    --out /kaggle/working/zombie_day1.mp4 \
    --fps 30
```

Compose does, in order:
1. Builds a concat list where each PNG is held for `round(duration*30)` frames,
   minimum 2 frames (a 1-frame flash reads as a glitch).
2. Adds a 4-frame crossfade-free hard cut between slides and a 2-frame
   white-flash only on slide 16 (the midnight time jump).
3. Lays the narration track end to end with a 120 ms gap between rows,
   60 ms inside a slide.
4. Synthesizes the music bed (numpy, filtered noise + slow pad) and SFX
   (truck hit, alarm beep, door knock) in `mix.py`, all at **50 % of the voice
   level (−6 dB)**, single linear gain + peak limiter on the master only.
5. Encodes H.264 + AAC, 1920x1080, 30 fps, `-tune stillimage`, yuv420p.

## 3. Package

```python
!cd /kaggle/working && zip -r zombie_day1_deliverable.zip zombie_day1.mp4 audio/timings.json
```

## Notes

- Voice: `en-US-AndrewNeural`, `+10%` rate. Do not pitch-shift or re-time.
- If Edge-TTS rate is rejected by the endpoint, fall back to `--rate +0%` and
  re-run compose; the frame holds adapt automatically because they come from
  the measured durations, not from the CSV.
- Silence gap between rows is a real parameter (`--gap-ms`); keep at 120 so the
  micro-beats still feel like one continuous voice.
