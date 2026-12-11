# Hermit short — production notes

- Composition: `HermitShort` (`src/videos/hermit/`), 720x1280, 30 fps CFR, 1,500 f (50 s).
- Script + sources: `shorts/hermit/SCRIPT.md` (146 words). The "get enough sleep" quote was dropped: it could not be verified.
- Voice: ElevenLabs eleven_v4 via `templates/scripts/gen_voice_v4.py --speed 1.12`, then +0.10 s lead and `atempo=1.06`
  to land the narration at 49.4 s; `words.json` scaled the same way (copied to `src/videos/hermit/words.json`).
- Sets (`env.ts`, zero world outlines, PBR + shadows): night lake cabins, 1986 golden-hour dirt road + car,
  day boulder camp, snowy night camp with snowfall, camp kitchen with blinking motion sensor, jail cell, day trail.
- Shots: 22 (`story.ts`), 46-103 f each; dip-from-black at place/time changes, white flash at 1986,
  red alarm pulse + shake when the sensors trip (f 1003).
- Audio: `python3 templates/audio/mix.py --timeline out/hermit/timeline.json --voice out/hermit/voice/voice.wav
  --words out/hermit/voice/words.json --out out/hermit/audio/mix.wav` → -14.09 LUFS / -1.20 dBTP.
  Added `sfx_alarm` (events ending in `_BEEPS`) to `templates/audio/sfx.py`.
- Render: `node templates/scripts/render.mjs render-shots --comp HermitShort --timeline out/hermit/timeline.json
  --audio out/hermit/audio/mix.wav --out out/hermit/hermit-720p.mp4`.
- Captions are on (repo CLAUDE.md rule), although the cartoon-short skill's user rules say no captions.
