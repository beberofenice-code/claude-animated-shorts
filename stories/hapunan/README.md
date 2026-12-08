# Ang Hapunan sa Dulo ng Eskinita — Part 1 (`HapunanShort`)

50-second (`1,500` frames @ `30 fps` CFR) `720×1280` Three.js + Remotion short adapted from the Tagalog short story
"Ang Hapunan sa Dulo ng Eskinita (Part 1)": Ran, a starving student, finds his favourite karinderya shuttered and
eats at the small kainan at the end of the alley whose old owner, the neighbours whisper, is a mangkukulam.

| Act | Frames | 3D World | Shots |
|---|---|---|---|
| 1 — Late wake-up | 0–210 | `MoodyRoomEnv` (morning bedroom, golden window beam) | 1–3 |
| 2 — Dusk eskinita | 210–780 | `EskinitaDuskEnv` (shuttered karinderya, sodium lamps, string-lit alley, glowing kainan) | 4–10 |
| 3 — The karinderya | 780–1500 | `KarinderyaEnv` (tile floor, bandehado counter, checkered table, steaming plate, stand fan) | 11–18 |

Characters (`src/scenes/HapunanShort.tsx`): **Ran** (`collared_shirt`, `dome_short` hair) and the **Ginang**
(`patterned_robe` daster, grey `bun`, `round_glasses`) — she never blinks for the entire short, which pays off in the
final push-in (shot 18, `surprised_wide`, cooling rim light, deepening vignette).

## Files
- `SCRIPT.md` — Tagalog narration (14 lines, ~139 words) for `templates/scripts/gen_voice_v4.py`
- `lines.json` — the same lines with per-segment speaker tags (`narrator` / `ran` / `ginang`) and estimated start times
- `voice/` — ElevenLabs output (`voice.wav`, `words.json`) plus the 50 s-fitted `voice_fit.wav` / `words_fit.json` (WAVs not committed)
- `audio/` — `mix.wav`, stems and `cues.md` from `templates/audio/mix.py` (WAVs not committed)
- `../../src/scenes/hapunanStory.ts` — 18-shot Camera Director schedule, SFX events, dialogue beats, `MUSIC_MOOD = "suspense"`
- `../../src/scenes/stories/hapunanWords.json` — speaker-tagged word timings driving captions + lip-sync

## Pipeline
```bash
# 1. Voiceover (ELEVENLABS_VOICE_ID + API key in the environment). Rendered take: premade multilingual voice
#    "George" (JBFqnCBsd6RMkjVDRZzb) speaking Tagalog via eleven_v4; the free tier refuses library voices such as
#    the native Tagalog narrator, so switch the ID on a paid plan.
python3 templates/scripts/gen_voice_v4.py --script stories/hapunan/SCRIPT.md --out-dir stories/hapunan/voice --model eleven_v4 --speed 1.2 --max-gap 0.18 --keep-gap 0.1 --breath-gap 0.16

# 1b. Fit the take into 50 s (eleven_v4 Tagalog at speed 1.2 still ran ~54 s): mild atempo + scaled timestamps
python3 templates/scripts/fit_voice.py --voice-dir stories/hapunan/voice --target 49.4

# 2. Word timings (uses the real voice timestamps when they exist, otherwise estimates them)
node templates/scripts/build_words.mjs --lines stories/hapunan/lines.json --voice stories/hapunan/voice/words_fit.json --out src/scenes/stories/hapunanWords.json

# 3. Timeline + visual gate
node templates/scripts/export_timeline.mjs --story src/scenes/hapunanStory.ts --out out/hapunan/timeline.json
node templates/scripts/render.mjs stills --comp HapunanShort --timeline out/hapunan/timeline.json --out out/hapunan/stills --rebundle

# 4. -14 LUFS mix (voice + suspense score + frame-synced SFX)
python3 templates/audio/mix.py --timeline out/hapunan/timeline.json --voice stories/hapunan/voice/voice_fit.wav --words stories/hapunan/voice/words_fit.json --out stories/hapunan/audio/mix.wav

# 5. Per-shot render, CFR stitch and QA gate
node templates/scripts/render.mjs render-shots --comp HapunanShort --timeline out/hapunan/timeline.json --audio stories/hapunan/audio/mix.wav --out out/hapunan/hapunan-720p.mp4 --rebundle
python3 templates/scripts/short_qa.py out/hapunan/hapunan-720p.mp4 out/hapunan/qa out/hapunan/shots_qa.json
```

If the voiceover is generated after a render, re-run steps 2, 4 and 5 (`--force` on `render-shots` to re-render chunks
whose captions/lip-sync moved).
