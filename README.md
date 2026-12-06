# Claude Animated Shorts

Skill and production templates for making **~35-second vertical (`720×1280`, 30 fps CFR) Hybrid 2.5D animated story shorts** in **Three.js + Remotion**: oversized crisp white oval-head cartoon characters with uniform black inverted-hull outlines inside detailed, reflective 3D worlds (glossy clearcoat vehicles, reusable 3D car cockpits, PBR asphalt with `wet_road` reflection streaks, instanced 3D grass tufts, layered painterly tree canopies, 4 lighting/weather presets, HDR Bloom + AgX tone mapping), **ElevenLabs `eleven_v4`** narration, **BS.1770-4** procedural music & SFX, optional diegetic HUD (`● REC`, timestamp, `MPH`), and centered lower-third 1–3 word bold outlined captions. *(Supports optional 2K `1440×2560` export overrides.)*

## Default Delivery Spec
- **Resolution:** `720×1280` (720p vertical, 9:16) — override with `--out-width 1440 --out-height 2560` for 2K
- **Duration:** `35 s` (`1050` frames; target `~33–37 s`, `~85–95` spoken words)
- **Frame rate:** `30 fps` constant frame rate (`CFR`, `-fps_mode cfr`)
- **Captions:** Centered lower-third, 1–3 words per beat, bold white sans-serif with heavy black outline

## Verification Stills (`LookShowcase`, 720×1280)
| `daylight_vivid` (Through-Windshield Quarter) | `dusk_purple_gold` (Low Rear-Quarter Highway) | `rain_overcast` (Cockpit OTS + Wet Road + HUD) |
| :---: | :---: | :---: |
| ![Daylight Cockpit](test_renders/look_daylight_cockpit.jpg) | ![Dusk Highway](test_renders/look_dusk_highway.jpg) | ![Rain Wet Road](test_renders/look_rain_wetroad.jpg) |

## What's Inside
| Path | What it is |
|---|---|
| `SKILL.md` | Complete 10-stage production skill, Hybrid 2.5D system docs, 4 lighting presets, dynamic camera grammar, caption rules & QA gates |
| `templates/starter/` | **Modular Hybrid 2.5D starter project** (`rig25d.ts`, `vehicles.ts`, `env_props.ts`, `envmap.ts`, `lights.ts`, `grade.ts`, `ink.ts`, `lensblur.ts`, `OverlayLayer.tsx`, `StarterShort.tsx`, `LookShowcase.tsx`, pinned `@react-three/postprocessing@3.0.4`) |
| `templates/scripts/` | `gen_voice_v4.py` (`eleven_v4` TTS + RMS pause tightening), `export_timeline.mjs` (`tsc` -> `timeline.json` & `shots_qa.json`), `render.mjs` (`.remotion-bundle/` per-shot resumable), `stitch_2k.py` (frame-exact CFR stitcher, default `720×1280`, 2K override), `make_review_grid.py`, `short_qa.py` (with CFR check), `sbs_sheet.py` |
| `templates/audio/` | `timeline.json`-driven BS.1770-4 mixer (`mix.py`), procedural score (`music.py`), frame-locked SFX (`sfx.py`), DSP & instruments (`dsp.py`, `instruments.py`) |
| `templates/bridge/` | Original Oct 2026 *Bridge* source reference (`Bridge.tsx` + Kenney kit example) |
| `references/` | `STYLE_BIBLE.md`, quantitative look-match reports, reference frames & contact sheets (private style study only) |
| `env-setup.sh`, `.agents/environment.json` | Automated Linux setup verifying **Python 3.10+** & **Node.js 18+**, installing **`ffmpeg`**, **Blender 5.2.5 LTS** (satisfies **Blender 4.2+**), `git-lfs`, Chrome/Chromium check, and Python `numpy`, `scipy`, `pillow` |

## Quick Start
```bash
# 1. Setup system & Python audio/QA tools
bash env-setup.sh

# 2. Scaffold a new short from templates/starter/, templates/scripts/, templates/audio/
npm install && npm run typecheck

# 3. Generate ElevenLabs eleven_v4 voice + word timings (~85-95 words -> ~35 s)
python3 scripts/gen_voice_v4.py --script SCRIPT.md --out-dir voice --model eleven_v4 --speed 1.15

# 4. Export master timeline & run stills visual gate (720x1280)
node scripts/export_timeline.mjs
node scripts/render.mjs bundle --rebundle
node scripts/render.mjs stills --scale 1
python3 scripts/make_review_grid.py out/<slug>/stills out/<slug>/stills_grid.jpg

# 5. Synthesize BS.1770-4 audio, render shots, stitch 720p 30fps CFR master, and run QA
python3 audio/mix.py
node scripts/render.mjs render-shots --audio audio/mix.wav --scale 1
python3 scripts/short_qa.py out/<slug>/<slug>-720p.mp4 out/<slug>/qa out/<slug>/shots_qa.json
```

## Notes
- `@react-three/postprocessing` is pinned to exact `3.0.4` (`>=3.1` renders blank frames on single-advance Remotion passes).
- Legacy 2D cartoon card modules (`toon.ts`, `cast.ts`, `cardshade.ts`) and `templates/bridge/` remain untouched for backward compatibility.
- Story, characters, and voice are always original. `references/` is for private look calibration only.

## License
Code and docs are MIT (`LICENSE`). Reference frames/sheets are included for private style study only.
