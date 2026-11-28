# STATE — zombie_day1

| Field | Value |
|---|---|
| Project | `zombie_day1` |
| Branch | `arena/0810db46-reek` |
| Target runtime | ≥ 8 min (measured narration ≈ 9.9 min) |
| Voice | `en-US-AndrewNeural` @ `+10%` (Kaggle only) |
| POV | Second person, present tense |
| Aspect | 16:9 (1920×1080) |
| Captions | None |
| Total rows | **146** |
| Worker 1 (this chat) | rows 1–36 |
| Worker 2 | rows 37–73 |
| Worker 3 | rows 74–110 |
| Worker 4 | rows 111–146 |

## State machine

- [x] STATE 0 — repo discovery
- [x] STATE 0.5 — resume check (no existing projects)
- [x] STATE 1 — brief
- [x] STATE 2 — script approved
- [x] STATE 3 — beat analysis + visuals.csv (146 rows)
- [x] STATE 4a — style refs locked (`refs/style_livingroom.png`, `refs/style_street.png`), continuity written, pushed
- [ ] STATE 4b — worker 1 frames 1–36 (in progress)
- [ ] STATE 4c — merge workers 2–4 branches
- [ ] STATE 4d — post-merge gap/repair sweep
- [ ] STATE 5 — Kaggle TTS + compose + ZIP

## Notes

- No audio work in this repo. Kaggle runner: `kaggle/README.md`.
- Frame hold = measured spoken duration (`audio/timings.json`), never hardcoded.
- Post-merge sweep: verify 146 PNGs exist and are non-zero against `work/manifest.txt`.
