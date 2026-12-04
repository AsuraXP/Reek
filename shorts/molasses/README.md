# The Boston Molasses Flood (1919) — vertical cartoon Short

1080×1920 · 30 fps · 39.63 s (1189 frames) · narration + synthesized music/SFX

Deliverable: `final/The-Boston-Molasses-Flood-1919.mp4` (QA contact sheet: `final/qa_sheet.jpg`)

## Pipeline (`cartoon-audio-short`)

1. `script.txt` — narration (facts checked: burst 15 Jan 1919 ~12:40 pm, Commercial St, North End; tank ~50 ft tall / ~90 ft wide, 2.3M US gal; wave ~25 ft / 160 ft wide / ~35 mph; 21 dead, ~150 injured; leaked from day one & painted brown; under-thickness brittle steel, flawed rivets; USIA blamed anarchists; 1925 Ogden ruling; smell-for-decades is local lore).
2. `voice.mp3` — TTS narration (voice-00).
3. `timing.py voice.mp3 script.txt --out work` → `work/phrases.json` (18 phrases, silence-align cost 0.84).
4. `work/PLAN.md` — the 10-shot plan (frames, light, camera, cast, FX/SFX cues).
5. `web/` — the 3D/toon world: `main.js` (scene, tank, wave, sets, cards, ink+DoF post), `story.js` (shots, lights, cameras, actors, FX per frame), `boston.js` (cast outfits + FX painters; concatenated after `toonbase.js` into `toon.js`), `paint.js` (canvas textures), `motion.js` (easing).
6. `audio.py` → `work/music.wav` + `work/sfx.wav`; `mix.py voice.mp3 work/music.wav work/sfx.wav mix_raw.wav`.
7. `render_all.sh` → `frames/fNNNN.jpg` via `render_kaleido.py` (HeadlessChrome + SwiftShader WebGL2).
8. `bash finish.sh "The Boston Molasses Flood 1919"` → loudnorm to −14 LUFS, x264 encode, QA (freeze/black scan), contact sheet.

Toolchain: `/tmp/envtest` (ffmpeg, kaleido; rebuild with `bash setup_env.sh`).

## Preview

`python3 preview_server.py 8080` → `http://0.0.0.0:8080/` (`preview.html`: video, download, QA sheet, live 3D frame scrubber).
