# The Woman Who Fell From the Sky — production notes

- Final: `vesna-final-720p.mp4` (720x1280, 30 fps CFR, 1,500 frames = 50.000 s, H.264 + AAC 256k 48 kHz)
- Composition: `VesnaShort` (`src/videos/vesna/`: `story.ts` shots/SFX events, `envs.ts` 3D sets, `VesnaShort.tsx` cast + acts, `words.ts` timings)
- Voice: ElevenLabs eleven_v4, speed 1.15, 146 words, 48.6 s (`voice/`)
- Audio: `audio/` (synth SFX + original score, `mix.py`): -14.3 LUFS integrated, -1.9 dBTP after AAC (ceiling -2.5 dBTP pre-encode)
- QA (`templates/scripts/short_qa.py`): specs OK, no black / unplanned white / frozen frames; flagged "pops" are planned
  expression swaps, caption changes and impact shakes.
- 22 shots, 1.6–3.5 s each, 5 sets: sky (falling cabin section / DC-9 cruise / break-up), cabin + galley, snowy forest, hospital, 1970s office.

Rebuild:
```
node templates/scripts/export_timeline.mjs --story src/videos/vesna/story.ts --out out/vesna/timeline.json
python3 shorts/vesna/audio/mix.py --timeline out/vesna/timeline.json --voice shorts/vesna/voice/voice.wav --words shorts/vesna/voice/words.json --out shorts/vesna/audio/mix.wav --ceil-dbtp -2.5
node templates/scripts/render.mjs render-shots --comp VesnaShort --timeline out/vesna/timeline.json --audio shorts/vesna/audio/mix.wav --out out/vesna/vesna-720p.mp4
```
