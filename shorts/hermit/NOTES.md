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

## Render defect found by QA and how it was fixed
- First full render: 85 frames (+3 dark ones) came out as a 3-4x vertically tiled image from the default camera, and
  frames captured right after a fresh mount were darker (env map / fog applied in a useEffect, not yet active).
- Cause: Remotion's parallel tabs capture the first frame after a scene mounts before the EffectComposer has sized its
  targets and before effects run.
- Fix in `HermitShort.tsx`: env map / background / fog applied synchronously during render, plus a `delayRender`
  warm-up that advances R3F twice after mount before the frame is captured.
- Final file: bad frames detected automatically (vertical self-similarity at a 50-130 px shift < 2.0 → tiled),
  re-rendered as stills with the fix, spliced into the frame sequence, and re-encoded. Shot 15 was reframed
  (the warden's face was cut off at the bottom) and all 62 of its frames re-rendered.
- Audio: remixed with a -1.8 dBTP limiter ceiling so the AAC encode stays ≤ -1.2 dBTP (measured -1.3).
- Final QA: 720x1280, 30/1 CFR, 1500 f, 50.000 s, -14.2 LUFS, 0 tiled frames, 0 frozen spans; remaining "pops"
  are the planned 4-frame red alarm strobe (f1003-1152) and the planned dips from black at scene changes.
