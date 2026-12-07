# Ang Isla na May Dalawang Magkaibang Bansa

35 s vertical (720x1280, 30 fps CFR) Hybrid 2.5D short about Saint Martin / Sint Maarten — the small
Caribbean island shared by France and the Netherlands since the 1648 Treaty of Concordia — narrated in Filipino.

| File | What it is |
|---|---|
| `SCRIPT.md` | 95-word Tagalog narration + fact notes (the wine-vs-gin walk is flagged as a legend) |
| `story.py` | Blender story module: 3 sets (coast road + ocean + border flags/sign, dusk legend beach, car cockpit), 6 shots |
| `voice/words.json` | ElevenLabs `eleven_v4` word timestamps (fitted to 34.4 s) used for the lower-third captions |
| `audio/cues.md` | `-14.0 LUFS` mix report + SFX/music cue sheet |
| `out/timeline.json`, `out/shots_qa.json` | exported timeline / QA metadata |
| `out/stills_grid.jpg` | stills visual gate contact grid |
| `isla_dalawang_bansa-720p.mp4` | final delivered short |

## Shot list
1. `through_windshield_quarter` — tourists' yellow sedan on the coast road (hook)
2. `high_angle` — crane over the border: French + Dutch flags, roadside sign, ocean
3. `low_wheel_bumper` — dusk beach: the Frenchman (wine) and the Dutchman (gin) walk apart
4. `micro_prop_closeup` — insert on the dropped gin bottle, glide reveal to the snoring Dutchman
5. `dashboard_pov` — back to the cockpit approaching the border
6. `interior_ots` — passing the one roadside sign (payoff)

## Reproduce
```bash
bash env-setup.sh
python3 tools/fetch_assets.py --source polyhaven --type texture --id coast_sand_01 --res 1k --role beach_sand
ELEVENLABS_VOICE_ID=<voice> python3 templates/scripts/gen_voice_v4.py --script stories/isla_dalawang_bansa/SCRIPT.md --out-dir stories/isla_dalawang_bansa/voice --speed 1.2
python3 templates/scripts/export_timeline.py --story stories/isla_dalawang_bansa/story.py --out-dir stories/isla_dalawang_bansa/out
python3 templates/scripts/render_blender.py --story stories/isla_dalawang_bansa/story.py --mode stills --out-dir stories/isla_dalawang_bansa/out
python3 templates/audio/mix.py --timeline stories/isla_dalawang_bansa/out/timeline.json --voice stories/isla_dalawang_bansa/voice/voice.wav --words stories/isla_dalawang_bansa/voice/words.json --out stories/isla_dalawang_bansa/audio/mix.wav
python3 templates/scripts/render_blender.py --story stories/isla_dalawang_bansa/story.py --mode render-shots --audio stories/isla_dalawang_bansa/audio/mix.wav --out-dir stories/isla_dalawang_bansa/out
python3 templates/scripts/short_qa.py stories/isla_dalawang_bansa/out/isla_dalawang_bansa-720p.mp4 stories/isla_dalawang_bansa/out/qa stories/isla_dalawang_bansa/out/shots_qa.json
```
