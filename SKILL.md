---
name: cartoon-3d-short
description: Make a ~35 s (33-37 s, ~85-95 words) vertical 720x1280 @ 30fps CFR cartoon story short in the viral Hybrid 2.5D-character-in-realistic-3D-PBR-world style using Blender 4.2+ EEVEE Next (16-20 samples, AgX tone mapping, raytraced reflections/AO, Compositor Glare Fog Glow) + CC0 Poly Haven/AmbientCG HDRIs & PBR maps (.asset_cache/) + FFmpeg assembly (-14 LUFS audio, optional diegetic HUD & centered lower-third 1-3 word bold outlined captions). Includes tools/setup_blender.sh and tools/fetch_assets.py. Use when the user asks for a cartoon 3D short, history/science/folklore animated short, or says "use the cartoon short skill".
---

# Cartoon 3D Story Short — Blender 4.2+ EEVEE Next Hybrid 2.5D Pipeline

Built for the viral **2.5D Outlined Stickman inside Realistic 3D PBR Worlds** aesthetic using **Blender 4.2+ LTS EEVEE Next** (`BLENDER_EEVEE_NEXT`), CC0 Poly Haven / AmbientCG assets, ElevenLabs `eleven_v4` narration, procedural BS.1770-4 audio (`-14.0 LUFS`), and **FFmpeg** assembly.

- **Self-installing Blender setup (`tools/setup_blender.sh`):** Idempotent installer downloading official Linux x64 Blender 4.2 LTS into `./tools/blender/`, installing headless OpenGL/EGL/Mesa/X11/FFmpeg system libs, and running a 1-frame EEVEE Next smoke test.
- **CC0 Asset, PBR & HDRI Manager (`tools/fetch_assets.py`):** Queries and caches Poly Haven HDRIs, 1K/2K PBR texture maps, AmbientCG materials, and CC0 `.gltf`/`.glb` models in `.asset_cache/`.
- **Core Blender Modules (`blender/`):**
  - `rig_stickman.py`: 2.5D outlined stickman (`StickmanRig25D`) with crisp white oval head (~40% height), compact pill torso, thin uniform dark tube limbs, cel shading, bold 2D SDF expression overlays, and uniform black inverted-hull outlines (`Solidify` flipped normals + `Backface Culling`) applied **strictly to characters and small held props**.
  - `vehicles.py`: Detailed subdivided/beveled clearcoat cars (`Coat Weight = 1.0`, alloy rims, grooved tires, recessed grilles, dual-projector LED headlights, ruby taillight bars, reflective semi-transparent glass) + reusable 3D cockpit (`build_car_cockpit`). **Zero outlines on vehicles.**
  - `environments.py`: Granular PBR highway roads with toggleable `wet_road` puddle reflections, Geometry Nodes instanced 3D grass tufts, layered translucent leaf-cluster tree canopies, PBR buildings, CC0 barriers/lamps/props, and subtle translucent diagonal rain streaks. **Zero outlines on environments.**
  - `lighting_presets.py`: Four named HDRI + EEVEE Next presets (`daylight_vivid`, `dusk_purple_gold`, `night_warm_spill`, `rain_overcast`) with `AgX`, raytraced reflections/AO, and Compositor `Glare (FOG_GLOW)` + `Mist`.
  - `render_short.py` & `assemble_video.py`: Per-shot EEVEE Next rendering and FFmpeg 720p 30fps CFR assembly with lower-third captions & optional diegetic HUD.
- **Starter & Production Scripts:** `templates/starter/` (`story_starter.py`, `pipeline.config.json`, `SCRIPT.md`), `templates/scripts/` (`gen_voice_v4.py`, `export_timeline.py`, `render_blender.py`, `assemble_ffmpeg.py`, `make_review_grid.py`, `short_qa.py`), and `templates/audio/` (`mix.py` `-14.0 LUFS`, `music.py`, `sfx.py`).

Style-reference rule:
- `references/` holds private study material. Never upload, publish, or send it, never copy scripts/characters/shots verbatim, and never mention the reference channel name.

## Environment Setup & Blender Invocation Rule
Run `bash env-setup.sh` (or individually `bash tools/setup_blender.sh` and `python3 tools/fetch_assets.py --starter-pack`).

**Exact Headless Invocation Rule (CRITICAL — always keep `-b` and optional `.blend` BEFORE `-P`):**
```bash
./tools/blender/blender -b -P blender/scene_showcase.py -- --samples 16
./tools/blender/blender -b path/to/scene.blend -P blender/render_short.py -- --mode render-shots
```

## Locked Default Output Spec
- **Resolution:** `720x1280` (9:16 vertical 720p)
- **Duration:** `35 seconds` (`1,050` frames; target `33–37 s`, `~85–95` spoken words)
- **Frame rate:** `30 FPS` constant frame rate (`CFR`, `-fps_mode cfr`, `r_frame_rate == avg_frame_rate == 30/1`)
- **EEVEE Next samples:** `16–20` (default `16`, raytracing + GTAO + `AgX` + Compositor `Glare (FOG_GLOW)`)
- **Audio:** `-14.0 LUFS` integrated / `-1.2 dBTP` true peak (`48 kHz` 24-bit WAV -> `256 kbps` AAC)
- **Captions:** Centered lower-third (`13–18%` from bottom), `1–3` words per beat, bold white sans-serif with heavy black outline
- **Optional HUD:** Diegetic `● REC`, timestamp, `MPH` (`dashcam | bodycam | cctv`)

## Strict Visual Split Rule
- **ZERO OUTLINES ON THE ENVIRONMENT:** Never apply `Solidify` inverted hulls, Freestyle, Line Art, or flat toon shaders to roads, buildings, vehicles, terrain, grass, trees, furniture, or skies. Every world surface uses `Principled BSDF` PBR shaders and real lighting.
- **2.5D Outlined Characters Only:** `Solidify` (`flip_normals=True`, `Backface Culling`, unlit black shader transparent to shadow rays) is applied **strictly to characters and small held character props**. Characters cast real 3D shadows and stay crisp behind reflective glass windshields.

## Mandatory Shot-Variety Grammar
Never rely on static wide shots or repeat consecutive identical framings (`validate_shot_variety` enforces this). Rotate across:
1. `through_windshield_quarter`
2. `low_wheel_bumper`
3. `dashboard_pov`
4. `interior_ots`
5. `high_angle`
6. `micro_prop_closeup`

Keep continuous creeping push-in (`push_k >= 0.0018/f`) on every hold so zero frames freeze.

## Production Pipeline
1. **Verify tools & cache:** `bash tools/setup_blender.sh && python3 tools/fetch_assets.py --starter-pack`
2. **Script (`SCRIPT.md`):** Target `85–95` spoken words (`~33–37 s`).
3. **Voiceover (`voice/`):** `python3 templates/scripts/gen_voice_v4.py --script SCRIPT.md --out-dir voice --model eleven_v4 --speed 1.15` (never log `$ELEVENLABS_API_KEY`).
4. **Timeline export:** `python3 templates/scripts/export_timeline.py --story story.py --out-dir out/<slug>`
5. **Stills Visual Gate:** `python3 templates/scripts/render_blender.py --story story.py --mode stills --samples 16` -> inspect contact sheet (`make_review_grid.py`).
6. **Procedural Audio (`-14.0 LUFS`):** `python3 templates/audio/mix.py --timeline out/<slug>/timeline.json --out audio/mix.wav`
7. **Render Shots & FFmpeg Assembly:** `python3 templates/scripts/render_blender.py --story story.py --mode render-shots --audio audio/mix.wav --samples 16`
8. **QA Gate:** `python3 templates/scripts/short_qa.py out/<slug>/<slug>-720p.mp4 out/<slug>/qa out/<slug>/shots_qa.json`
