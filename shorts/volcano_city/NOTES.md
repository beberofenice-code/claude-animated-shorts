# The Ancient City Built Inside a Volcano — production notes

**Composition:** `VolcanoShort` (`src/scenes/VolcanoShort.tsx`), 720×1280, 30 fps CFR, 1,500 frames (50 s).

## Files
- Script + sourced facts: `SCRIPT.md` (136 words).
- Voice: `voice/voice.wav` and `voice/words.json` (ElevenLabs `eleven_v4`, speed 1.2, 48.7 s). Word timings are mirrored in `src/scenes/volcanoWords.ts`.
- Story/timing: `src/scenes/volcanoStory.ts` (21 shots, flashes, SFX events, weather/water/mud curves).
- Worlds:
  - `src/scenes/environments/CraterCityEnv.ts`: houses inside a displaced basalt crater ring, a minaret, a domed mosque, market stalls, storm runoff streams and the flood plane.
  - `src/scenes/environments/TawilaTanksEnv.ts`: a rock-cut plastered cistern, a terrace and upper tank, the feed channel and waterfall, the mud burial mound and debris, 1856 dig props, and the funnel-over-bucket prop.
  - Shared sky, rain and water helpers are in `volcanoShared.ts`.
- Audio: `templates/audio/sfx.py` gained thunder, splash/surge, shovel, rain and pour beds. Beds use paired `RAIN_ON_n`/`RAIN_OFF_n` and `POUR_ON_n`/`POUR_OFF_n` events. Cue sheet: `audio/cues.md`.

## Rebuild
```bash
node templates/scripts/export_timeline.mjs --story src/scenes/volcanoStory.ts --out out/volcano/timeline.json
node templates/scripts/render.mjs stills --comp VolcanoShort --timeline out/volcano/timeline.json --out out/volcano/stills --rebundle
(cd shorts/volcano_city && python3 ../../templates/audio/mix.py --timeline ../../out/volcano/timeline.json \
   --voice voice/voice.wav --words voice/words.json --out audio/mix.wav)   # cues land in templates/audio/cues.md
node templates/scripts/render.mjs render-shots --comp VolcanoShort --timeline out/volcano/timeline.json \
   --out out/volcano/volcano-720p-silent.mp4 --audio none --rebundle
ffmpeg -i out/volcano/volcano-720p-silent.mp4 -i shorts/volcano_city/audio/mix.wav -map 0:v:0 -map 1:a:0 \
   -c:v copy -c:a aac -b:a 256k -ar 48000 -ac 2 -shortest out/volcano/volcano-720p.mp4
```

## Gotchas found on this short
- `gen_voice_v4.py` treats everything after the first blank line as narration. Keep the SCRIPT.md header as one block with no blank lines, or the facts get read aloud. Always `--dry-run` first.
- Canvas radial-gradient blotches must be drawn with wrap-around copies, or tiled plaster shows checkerboard seams.
- Large scenes need a dark "plain" ring beyond the crater. Otherwise aerials expose the street texture tiling.
- `mix.py` writes `cues.md` into `templates/audio/`. Move it into the short's folder and restore the template.
