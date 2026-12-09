# Clarissa at Waken — Part 1: "Ang Lumang Bahay sa Dulo ng Bayan"

Tagalog horror Short built with the Three.js + Remotion 2D-in-3D pipeline (`720×1280`, `50 s` / `1,500` frames, `30 fps` CFR).

- **Source:** user-supplied `part_1.md` (~400 words) condensed to a **125-word** Tagalog narration keeping every beat:
  hook at the abandoned house → Clarissa & Waken fall for the quiet river town → Mang Antonio's suspiciously fast sale →
  first night "Kaskas… kaskas… tok." → unlocked basement door → suitcases, broken cameras… and someone standing in the middle.
- **Voice:** ElevenLabs `eleven_v4` (Filipino), premade voice "Brian" (free-tier compatible), speed `1.18`,
  then a pitch-preserving `atempo=1.05` to fit 48.6 s (timestamps scaled to match). Raw take kept out of git (`out/clarissa_part1/voice_takes/`).
- **Composition:** `ClarissaPart1` (`src/shorts/clarissaPart1/`), 21 shots (avg 2.38 s), story/shot/SFX timing in `story.ts`.
- **Sets (all PBR, zero environment outlines):** `ProvincialHouseEnv` (bahay-na-bato, night + day/river moods),
  `MoodyRoomEnv({ night: true })`, `OldKitchenEnv` (ajar basement door + seeping mist), `BasementEnv` (suitcase rows,
  broken-camera shelves, photo wall, stairs, swaying bulb). Practical flashlight = shadow-casting SpotLight + volumetric cone (`envKit.ts`).
- **Audio:** story score `audio/horror_music.py` + SFX `audio/horror_sfx.py` mixed by `templates/audio/mix.py` to −14 LUFS / −1.2 dBTP.

## Rebuild
```bash
# (voice already generated; to regenerate: ELEVENLABS_VOICE_ID=nPczCjzI2devNBz1zQrb python3 templates/scripts/gen_voice_v4.py \
#   --script shorts/clarissa_part1/SCRIPT.md --out-dir shorts/clarissa_part1/voice --speed 1.18 --force, then atempo 1.05)
node templates/scripts/export_timeline.mjs --story src/shorts/clarissaPart1/story.ts --out out/clarissa_part1/timeline.json
python3 templates/audio/mix.py --timeline out/clarissa_part1/timeline.json \
  --voice shorts/clarissa_part1/voice/voice.wav --words shorts/clarissa_part1/voice/words.json \
  --music-module shorts/clarissa_part1/audio/horror_music.py --sfx-module shorts/clarissa_part1/audio/horror_sfx.py \
  --out out/clarissa_part1/audio/mix.wav --cues-out shorts/clarissa_part1/audio/cues.md
node templates/scripts/render.mjs stills --comp ClarissaPart1 --timeline out/clarissa_part1/timeline.json --out out/clarissa_part1/stills
node templates/scripts/render.mjs render-shots --comp ClarissaPart1 --timeline out/clarissa_part1/timeline.json \
  --audio out/clarissa_part1/audio/mix.wav --out out/clarissa_part1/clarissa_part1-720p.mp4 --concurrency 1
python3 templates/scripts/short_qa.py out/clarissa_part1/clarissa_part1-720p.mp4 out/clarissa_part1/qa out/clarissa_part1/shots_qa.json
```

**Render note:** under `swangle`, concurrency ≥2 garbled ~15 % of frames (the top slice of the image tiled
down the frame). Concurrency 1 is clean and no slower here (~0.7 fps, ~36 min for 1500 frames).

**Audio delivery note:** the AAC encode overshoots `mix.wav`'s −1.20 dBTP to about −1.0. The delivered file re-muxes
the mix with a −0.15 dB trim, measuring −14.2 LUFS / −1.2 dBTP:

```bash
ffmpeg -i out/clarissa_part1/clarissa_part1-720p.mp4 -i out/clarissa_part1/audio/mix.wav -map 0:v -map 1:a -c:v copy \
  -af volume=-0.15dB -c:a aac -b:a 256k -ar 48000 -ac 2 -shortest -movflags +faststart out/clarissa_part1/final.mp4
```
