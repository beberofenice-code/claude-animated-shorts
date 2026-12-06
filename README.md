# Claude Animated Shorts

Production toolkit and reusable **Blender 4.2+ EEVEE Next** pipeline for creating **~35-second vertical (`720×1280`, 30 fps CFR) Hybrid 2.5D animated story shorts**: oversized crisp white oval-head stickman characters with uniform black inverted-hull outlines inside realistic 3D PBR worlds (Poly Haven & AmbientCG CC0 HDRIs/textures/models, glossy clearcoat vehicles, reusable 3D car cockpits, granular PBR asphalt with `wet_road` puddle reflections, Geometry Nodes 3D grass tufts, layered translucent leaf-cluster tree canopies, AgX tone mapping + Compositor Fog Glow bloom), **ElevenLabs `eleven_v4`** narration, **BS.1770-4 (`-14 LUFS`)** procedural music & SFX, and **FFmpeg** assembly with optional diegetic HUD (`● REC`, timestamp, `MPH`) and centered lower-third `1–3` word bold outlined captions.

## Locked Default Delivery Spec (`pipeline.config.json`)
- **Renderer:** Blender 4.2+ LTS EEVEE Next (`16–20` samples, raytracing + GTAO + `AgX` + `Glare (FOG_GLOW)`)
- **Resolution:** `720×1280` (9:16 vertical 720p)
- **Duration:** `35 s` (`1,050` frames; target `~33–37 s`, `~85–95` spoken words)
- **Frame rate:** `30 fps` constant frame rate (`CFR`, `-fps_mode cfr`)
- **Audio:** `-14.0 LUFS` integrated / `-1.2 dBTP` true peak (`48 kHz` stereo -> `256 kbps` AAC)
- **Captions:** Centered lower-third, `1–3` words per beat, bold white sans-serif with heavy black outline

## Verification Stills (Blender 4.2 EEVEE Next, 720×1280 @ 16 samples)
| `daylight_vivid` (Through-Windshield Quarter) | `dusk_purple_gold` (Low Rear-Quarter Highway) | `rain_overcast` (Cockpit OTS + Wet Road + HUD) |
| :---: | :---: | :---: |
| ![Daylight Cockpit](test_renders/blender_daylight_cockpit.jpg) | ![Dusk Highway](test_renders/blender_dusk_highway.jpg) | ![Rain Wet Road](test_renders/blender_rain_wetroad.jpg) |

## Repository Structure
| Path | What it is |
|---|---|
| `tools/setup_blender.sh` | Idempotent Linux x64 Blender 4.2 LTS installer, headless OpenGL/EGL/Mesa/X11/FFmpeg setup, and 1-frame EEVEE Next smoke verifier |
| `tools/fetch_assets.py` | CC0 HDRI, PBR texture, and 3D model fetcher (Poly Haven, AmbientCG, Poly Pizza/URLs, local libraries) cached in `.asset_cache/` |
| `blender/` | Core Blender 4.2+ pipeline: `rig_stickman.py`, `vehicles.py`, `environments.py`, `lighting_presets.py`, `materials.py`, `tex2d.py`, `overlays.py`, `scene_showcase.py`, `render_short.py`, `assemble_video.py` |
| `templates/starter/` | Blender starter short (`story_starter.py`, `pipeline.config.json`, `SCRIPT.md`) |
| `templates/scripts/` | `gen_voice_v4.py`, `export_timeline.py`, `render_blender.py`, `assemble_ffmpeg.py`, `make_review_grid.py`, `short_qa.py`, `stitch_2k.py` |
| `templates/audio/` | `timeline.json`-driven BS.1770-4 `-14.0 LUFS` mixer (`mix.py`), procedural score (`music.py`), frame-locked SFX (`sfx.py`) |
| `SKILL.md`, `CLAUDE.md`, `AGENTS.md`, `pipeline.config.json` | Complete production skill rules, strict visual split (`ZERO` world outlines), shot-variety grammar & locked specs |
| `references/` | `STYLE_BIBLE.md`, quantitative look-match reports, reference frames & contact sheets (private style study only) |

## Quick Start
```bash
# 1. Install Blender 4.2 LTS + system libs and cache CC0 starter HDRIs/PBR textures/models
bash tools/setup_blender.sh
python3 tools/fetch_assets.py --starter-pack

# 2. Verify headless Blender invocation (always keep -b and optional .blend BEFORE -P)
./tools/blender/blender -b -P blender/scene_showcase.py -- --samples 16

# 3. Generate ElevenLabs eleven_v4 voice + word timings (~85-95 words -> ~35 s)
python3 templates/scripts/gen_voice_v4.py --script templates/starter/SCRIPT.md --out-dir voice --model eleven_v4 --speed 1.15

# 4. Export timeline, render stills gate, mix -14 LUFS audio, render shots & assemble 720p CFR MP4
python3 templates/scripts/export_timeline.py --story templates/starter/story_starter.py --out-dir out/starter
python3 templates/scripts/render_blender.py --story templates/starter/story_starter.py --mode stills --samples 16
python3 templates/audio/mix.py --timeline out/starter/timeline.json --out audio/mix.wav
python3 templates/scripts/render_blender.py --story templates/starter/story_starter.py --mode render-shots --audio audio/mix.wav --samples 16
python3 templates/scripts/short_qa.py out/starter/starter-720p.mp4 out/starter/qa out/starter/shots_qa.json
```

## License
Code and docs are MIT (`LICENSE`). Reference frames/sheets are included for private style study only.
