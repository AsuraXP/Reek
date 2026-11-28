# zombie_day1 — "Day 1"

A second-person, 8-minute YouTube video about the first 24 hours of a zombie
apocalypse. Flat-ink cartoon (bean-head characters, muted paper walls) in a 16:9
frame, no captions.

## Pipeline (where each step runs)

| Stage | Where | Output |
|---|---|---|
| Script | this workspace | `script.md` |
| Visual analysis | this workspace | `beat_analysis.md` |
| Prompt spine | this workspace | `visuals.csv` |
| Style refs + anchors | this workspace | `refs/`, `continuity.md` |
| Frame generation | workers 1–4 | `frames/beatSSmMM.png` |
| TTS, timestamped audio mix | **Kaggle only** | `audio/` |
| FFmpeg encode + ZIP | **Kaggle only** | deliverable |

**No audio, TTS, voice audition or FFmpeg preview happens in this repository.**
Kaggle scripts live in `kaggle/`.

## Folders

- `frames/` — one PNG per micro-beat, named `beat{slide:02d}m{moment:02d}.png`.
- `refs/` — style/character reference only (never a background template).
- `kaggle/` — notebook + scripts run on Kaggle (TTS, timing, encode).

## Frame naming

`slide_id` and `moment` are zero-padded to 2 digits:
`slide_id=7, moment=3` → `frames/beat07m03.png`.
