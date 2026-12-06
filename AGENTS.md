# AGENTS.md — Agent Execution Guide for Blender 4.2+ EEVEE Next Shorts

## Environment Bootstrap
1. Run `bash tools/setup_blender.sh` (idempotent; installs Blender 4.2 LTS into `./tools/blender/` + required headless OpenGL/EGL/Mesa/X11/FFmpeg system libraries and verifies a 1-frame EEVEE Next smoke test).
2. Run `python3 tools/fetch_assets.py --starter-pack` to cache CC0 Poly Haven / AmbientCG HDRIs, PBR textures, and 3D models into `.asset_cache/`.

## Locked Default Delivery Specs (`pipeline.config.json`)
- **Resolution:** `720x1280` (9:16 vertical)
- **Duration:** `35 seconds` (`1,050` frames; target `33–37 s`, `~85–95` spoken words)
- **Frame Rate:** `30 FPS` constant frame rate (`CFR`)
- **EEVEE Next Samples:** `16–20` (default `16`)
- **Color Management:** `AgX` (`AgX - Medium High Contrast`) + Compositor `Glare (FOG_GLOW)` + EEVEE Next raytracing & GTAO
- **Audio:** `-14.0 LUFS` integrated / `-1.2 dBTP` true peak (`48 kHz` stereo -> `256 kbps` AAC)
- **Captions & HUD:** Centered lower-third `1–3` word bold white outlined captions + optional diegetic HUD (`● REC`, timestamp, `MPH`) composited in FFmpeg/Pillow assembly (`blender/assemble_video.py`).

## Mandatory Architectural Guardrails
1. **Invocation Order:** Always pass `-b` and optional `.blend` **before** `-P script.py`:
   `./tools/blender/blender -b -P blender/render_short.py -- ...`
2. **Strict Visual Split:** Zero inverted-hull/Freestyle/Line Art/toon outlines on environments, vehicles, roads, buildings, trees, grass, or props. Inverted-hull outlines belong strictly to `StickmanRig25D` characters and small held character props.
3. **Real CC0 Assets:** Use `tools/fetch_assets.py` + `blender/materials.py` to wire downloaded PBR maps (`Albedo`, `Roughness`, `Normal`, `Displacement`, `AO`) into `Principled BSDF`. Never build environments from untextured primitive blocks.
4. **Shot Variety:** Every short must rotate camera angles (`through_windshield_quarter`, `low_wheel_bumper`, `dashboard_pov`, `interior_ots`, `high_angle`, `micro_prop_closeup`) with continuous creeping motion (`push_k >= 0.0018/f`).
5. **Security & Git Hygiene:** Never log/echo API keys; verify `git remote -v` targets only `beberofenice-code/claude-animated-shorts`; never commit `./tools/blender/`, `.asset_cache/`, `*.blend1`, or temporary frame directories.
