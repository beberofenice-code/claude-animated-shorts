# Pagbalik — 50 s Tagalog dream short (720×1280, 30 fps CFR)

Adapted from the uploaded story *"Pagbalik (Kwento para sa 2.5D Animation)"*: a 3 AM Manila apartment, a ghost
jeepney whose neon signboard reads **PAGBALIK**, a father three years gone holding a bag of warm pandesal, a flight
over the rooftops of Manila, and memories as the fare.

| File | What it is |
|---|---|
| `SCRIPT.md` | ~141-word Tagalog narration (13 lines; dialogue read by the narrator) |
| `pagbalik-720p.mp4` | Final 1,500-frame render (music + SFX bed, captions; see *Voice* below) |
| `stills_grid.jpg` | One still per shot (19 shots) for review |
| `qa/report.md` | Frame-by-frame QA report (specs, loudness, pops, frozen/black frames, per-shot stats) |
| `audio/cues.md` | Mix report: section gains + frame-locked SFX cue sheet + EBU R128 verification |

Source code lives in `src/scenes/pagbalik/` (`PagbalikShort.tsx`, `pagbalikStory.ts`, `pagbalikVoiceWords.ts`) with
three new environments in `src/scenes/environments/` (`ApartmentRoomEnv.ts`, `JeepneyInteriorEnv.ts`,
`SkyFlightEnv.ts`, plus the shared `JeepneyModel.ts` and `ManilaRooftops.ts`) and a story score
(`templates/audio/music_pagbalik.py`).

## Shot list (19 cuts, 2.2–3.2 s)
1. `low_dutch` — 3 AM bedroom, anak sitting up, fan turning overhead (hook)
2. `closeup_reaction` — phone alarm **3:00 / SNOOZE**
3. `wide_establish` — POV up at the old electric fan with its red plastic ribbon
4. `medium_action` — the fan stops (shake), anak listens: coins, a diesel idle
5. `foreground_ots` — over the shoulder: the bedroom door glows orange
6. `low_dutch` — through the doorway: fog, lamp posts, the jeepney, neon **PAGBALIK**
7. `medium_action` — anak boards; tatay seated at the far end with the pandesal bag
8. `closeup_reaction` — tatay, warm smile, “tatlong taon nang nakalibing”
9. `two_shot` — “O, bakit gising ka pa?” → lift-off kick
10. `wide_establish` — the jeepney floats over the rooftops of Manila (crossfade)
11. `low_dutch` — “alaala ang pamasahe”, fireflies outside the window
12. `closeup_reaction` — “Tay, ang hirap na sa baba.”
13. `foreground_ots` — memory erased: white flash + chime
14. `medium_action` — tatay hands over the pandesal
15. `closeup_reaction` — “Hindi mo kailangang magbayad…”
16. `two_shot` — from the estribo; ringtone; the jeep stops (shake)
17. `closeup_reaction` — “Dumilat ka.” eyes open, fan spinning again, phone **3:05**
18. `foreground_ots` — warm pandesal on the pillow
19. `wide_establish` — rain on the sampayan window, red taillight receding

## Rebuild
```bash
node templates/scripts/export_timeline.mjs --story src/scenes/pagbalik/pagbalikStory.ts --out out/pagbalik/timeline.json
node templates/scripts/render.mjs stills --rebundle --comp PagbalikShort --timeline out/pagbalik/timeline.json --out out/pagbalik/stills
python3 templates/audio/mix.py --timeline out/pagbalik/timeline.json --voice out/pagbalik/voice/voice.wav \
  --words out/pagbalik/voice/words.json --out out/pagbalik/audio/mix.wav --music-module music_pagbalik
node templates/scripts/render.mjs render-shots --comp PagbalikShort --timeline out/pagbalik/timeline.json \
  --audio out/pagbalik/audio/mix.wav --out out/pagbalik/pagbalik-720p.mp4
python3 templates/scripts/short_qa.py out/pagbalik/pagbalik-720p.mp4 out/pagbalik/qa out/pagbalik/shots_qa.json
```

## Voice (ElevenLabs eleven_v4)
The delivered render carries the score + SFX bed only: the ElevenLabs account had 21 credits left and the Tagalog
narration needs ~895, and the Tagalog library voice (`Rey Mark`) is blocked for free-tier API use. Captions and
lip-sync currently run on estimated word timings from `SCRIPT_LINES` in `pagbalikStory.ts`.

Once credits are available, generate the narration and re-time everything from the real word timestamps:
```bash
# premade voices work on every tier; Brian (nPczCjzI2devNBz1zQrb) is a deep, comforting storyteller
ELEVENLABS_VOICE_ID=nPczCjzI2devNBz1zQrb python3 templates/scripts/gen_voice_v4.py \
  --script shorts/pagbalik/SCRIPT.md --out-dir out/pagbalik/voice --model eleven_v4 --speed 1.12 --force
node templates/scripts/voice_words_to_ts.mjs --words out/pagbalik/voice/words.json \
  --story src/scenes/pagbalik/pagbalikStory.ts --out src/scenes/pagbalik/pagbalikVoiceWords.ts
# then re-run the mix + render-shots (--force) + QA commands above
```
If the narration runs longer than ~49 s, raise `--speed` (up to 1.2) or trim a line in `SCRIPT.md`.
