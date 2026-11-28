# The Lake That Became a City

A 33-second vertical short (1080x1920, 30 fps) made with this repo's bean-head-card kit:
2D ink-and-wash character cards composited into a hand-painted 3D-ish world, one shot per phrase,
all synthesized music and SFX.

**Deliverable:** `dist/The Lake That Became a City.mp4` — H.264 High, CRF 17, yuv420p, AAC 192k
48 kHz, faststart, 990 frames (33.0 s), -1.0 dBTP peak / ~-15 dBFS RMS.

## The story

Kathmandu valley legend, after the Swayambhu Purana: the valley was a lake with a self-arisen flame
on a lotus; Manjushri of the five peaks comes from the north, cuts the southern rim at Chobhar with
his sword, the water pours out as the Bagmati, and the flame stays — at Swayambhunath.

| shot | frames | beat |
|---|---|---|
| hook | 0–183 | lake at dawn, flaming lotus, lotuses on the water |
| deep | 184–343 | the naga lord under the water, the flame far above |
| monk | 344–485 | the monk arrives on the north bank, draws the sword |
| beg | 486–573 | the naga court pleads |
| cut | 574–711 | the strike at Chobhar, the notch opening, water pouring |
| roar | 712–783 | the torrent out of the gap, the monk on the cliff |
| city | 784–990 | drained valley, Swayambhu hill, stupa, newar houses, crowd, the flame still burning |

## Rebuild

```bash
node render.mjs frames "0-989"          # JPEG frames (≈0.2 s/frame, 1 thread)
node sheet.mjs stills/a stills/sheet.jpg 4   # contact sheet for review
python3 audio.py                        # music.wav, sfx.wav, mix_raw.wav (numpy only)
ffmpeg -framerate 30 -i frames/f%04d.jpg -i mix_raw.wav \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -movflags +faststart \
  -c:a aac -b:a 192k -ar 48000 -shortest dist/out.mp4
```

Sources of truth: `web/story.js` (timing, captions, camera, kicks, cues, score map),
`web/scene.js` (shot staging + captions + finishing pass), `web/world.js` (sets),
`web/toon.js` (cast), `web/paint.js` (ink primitives). Everything is a pure function of the frame
number, so any frame can be re-rendered alone.

Audio is fully synthetic (`audio.py`): bansuri-like flute, plucked strings, pads, frame drums,
cymbals, water noise; the music bed is compressed and limited in numpy to -14 LUFS-ish with a
look-ahead limiter, and the SFX sit under it.

## Notes

- Captions are burned in (Caveat, lit word-by-word); there is no spoken narration, so the score
  carries the piece.
- Fonts come from `@fontsource/*` in `node_modules` (registered in `render.mjs`).
