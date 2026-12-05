# Claude Animated Shorts

Skill and production templates for making **55–78 second 2K vertical (`1440×2560`, 30 fps) animated story shorts** in Three.js + Remotion: flat 2D bean-head cartoon characters inside modular hand-painted 3D sets with world ink outlines, depth-aware bokeh, gliding cameras, **ElevenLabs `eleven_v4`** narration (English or Tagalog), and **BS.1770-4** mastered original music and frame-locked foley.

## Proven Productions
Originally proven on **The Bridge That Fell for a Song** (`templates/bridge/`), and upgraded across 8 standalone 2K vertical masters:
- *The Man Who Survived Two Atomic Bombs*
- *The War That Lasted 38 Minutes*
- *The Great Emu War*
- *The Man Who Sold the Eiffel Tower*
- *Saan Nagsimula Ang Kwentong Biringan City* (Tagalog)
- *Sino Ba Talaga si Kuya (PBB)?* (Tagalog)
- *Sino Ba Talaga ang Nag-imbento ng Adobong Manok?* (Tagalog)
- *Sa Kabilang Oras (Part 1)* (Tagalog serialized mystery-romance)

## What's Inside
| Path | What it is |
|---|---|
| `SKILL.md` | Complete 10-stage production skill, rules, calibrated 5-mode look values, gotchas, and QA gates |
| `templates/starter/` | **Modern modular starter project** (`package.json` pinned to `@react-three/postprocessing@3.0.4`, `remotion.config.ts`, `SetId`/`buildAllSets`, 5-mode `lights.ts`/`grade.ts`, half-res `ink.ts`/`lensblur.ts`, `StarterShort.tsx`) |
| `templates/scripts/` | `gen_voice_v4.py` (`eleven_v4` TTS + RMS pause tightening), `export_timeline.mjs` (`tsc` -> `timeline.json` & `shots_qa.json`), `render.mjs` (`.remotion-bundle/` per-shot resumable), `stitch_2k.py` (frame-exact Lanczos 2K stitcher), `make_review_grid.py`, `short_qa.py`, `sbs_sheet.py` |
| `templates/audio/` | `timeline.json`-driven BS.1770-4 mixer (`mix.py`), procedural score (`music.py`), frame-locked SFX (`sfx.py`), DSP & instruments (`dsp.py`, `instruments.py`) |
| `templates/bridge/` | Original Oct 2026 *Bridge* source reference (`Bridge.tsx` + Kenney kit example) |
| `references/` | `STYLE_BIBLE.md`, 7 quantitative look-match reports, 38 reference frames, and 20 contact sheets (1,200 frames) |
| `env-setup.sh` | Automated Linux setup (`ffmpeg`, Blender 5.2.5 LTS, `git-lfs`, Chrome/Chromium check, Python `numpy`, `scipy`, `pillow`) |

## Quick Start
```bash
# 1. Setup system & Python audio/QA tools
bash env-setup.sh

# 2. Scaffold a new short from templates/starter/, templates/scripts/, templates/audio/
npm install && npm run typecheck

# 3. Generate ElevenLabs eleven_v4 voice + word timings (requires ELEVENLABS_API_KEY & ELEVENLABS_VOICE_ID)
python3 scripts/gen_voice_v4.py --script SCRIPT.md --out-dir voice --model eleven_v4 --speed 1.18

# 4. Export master timeline & run stills visual gate
node scripts/export_timeline.mjs
node scripts/render.mjs bundle --rebundle
node scripts/render.mjs stills --scale 0.5
python3 scripts/make_review_grid.py out/<slug>/stills out/<slug>/stills_grid.jpg

# 5. Synthesize BS.1770-4 audio, render shots, stitch 2K master, and run QA
python3 audio/mix.py
node scripts/render.mjs render-shots --audio audio/mix.wav --scale 2/3
python3 scripts/short_qa.py out/<slug>/<slug>-2k.mp4 out/<slug>/qa out/<slug>/shots_qa.json
```

## Notes
- `@react-three/postprocessing` is intentionally pinned to exact `3.0.4` (`>=3.1` renders blank frames on single-advance Remotion passes).
- Use `templates/scripts/render.mjs` + `stitch_2k.py` instead of raw `npx remotion render` to avoid `/tmp` bundle bloat and FFmpeg nested `xfade` PTS drift.
- Story, characters, and voice are always original. `references/` is for look calibration only.

## License
Code and docs are MIT (`LICENSE`). Reference frames/sheets are included for private style study only.
