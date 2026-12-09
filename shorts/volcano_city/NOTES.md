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

## Capture glitches (swangle) and how they were repaired
- About 7% of frames in a `render-shots` pass came out as a corrupted, vertically tiled page screenshot with no captions.
  - Most are random per pass, but a few repeat at the same frame in every pass.
  - Stills rendered one at a time are clean, but they don't exactly match the in-video scene state (brightness and framing differ). So don't splice stills in as replacements.
- Repair used for this short:
  1. Render a second pass: `render-shots ... --image-format png --no-stitch` into `out/volcano_b/`.
  2. `python3 templates/scripts/crossval_repair.py --timeline out/volcano/timeline.json --a out/volcano/chunks --b out/volcano_b/chunks --out out/volcano/chunks_fixed`. It resolved 206 disagreeing frames (106 from A, 100 from B), each matched to a referee still.
  3. Stitch from `chunks_fixed` with `stitch_2k.py`.
  4. `python3 templates/scripts/tile_glitch_scan.py <video>` finds what is left: frames glitched in both passes. Glitched frames score below 0.6, clean frames 20 or above. Seven frames (62, 228, 258, 511, 595, 1134, 1496) were replaced by the average of their two clean neighbours.
- Final scan: 0 tiled frames.

## Final QA (`out/volcano/volcano-720p.mp4`)
- 720×1280, 30/1 CFR, 1,500 frames, 50.000 s, H.264 plus AAC 256k 48 kHz stereo.
- Audio: -14.2 LUFS integrated, -1.3 dBTP true peak (mix limited at -1.5 dBTP to leave AAC headroom).
- No black frames, unplanned white frames, frozen spans or silences.
- The remaining frame-diff spikes are planned: lightning, impact shakes, expression beats and the burial mound cresting.
