# CLAUDE.md — Blender 4.2+ EEVEE Next Hybrid 2.5D Shorts Rules

## Locked Output Specifications
- **Renderer:** Blender **4.2+ LTS EEVEE Next** (`BLENDER_EEVEE_NEXT` in 4.2.x; `BLENDER_EEVEE` in 5.x)
- **Resolution:** `720x1280` (9:16 vertical 720p)
- **Duration:** `35 seconds` (`1,050` frames; acceptable band `33–37 s`, `~85–95` spoken words)
- **Frame Rate:** `30 FPS` constant frame rate (`CFR`, enforced via FFmpeg `-fps_mode cfr`)
- **EEVEE Next Samples:** `16–20` (default `16` for fast cloud CPU rendering with clean raytraced reflections, GTAO, and AgX tone mapping)
- **Audio Mix:** `-14.0 LUFS` integrated / `-1.2 dBTP` true peak, `48 kHz` stereo -> `256 kbps` AAC (`templates/audio/mix.py`)
- **Overlays (FFmpeg/Pillow):** Optional diegetic HUD (`● REC`, timestamp, `MPH`) and centered lower-third captions (`1–3` words per beat, bold white sans-serif with heavy black outline)

## Headless Blender Invocation Rule (CRITICAL)
Always place `-b` and any `.blend` file **BEFORE** `-P <script.py>`:
```bash
./tools/blender/blender -b -P <script.py> -- [args...]
./tools/blender/blender -b path/to/scene.blend -P <script.py> -- [args...]
```
Run `bash tools/setup_blender.sh` to install and verify Blender 4.2 LTS + headless OpenGL/EGL/Mesa/X11/FFmpeg libraries.

## Strict Visual Split — "2.5D Characters in Realistic 3D Worlds"
- **ZERO OUTLINES ON THE ENVIRONMENT:** Never apply `Solidify` inverted-hull outlines, Freestyle, Line Art, or flat toon shaders to roads, buildings, vehicles, terrain, grass, trees, furniture, or skies. Every world object MUST use `Principled BSDF` PBR shaders backed by real CC0 textures/HDRIs from `.asset_cache/` (`tools/fetch_assets.py`).
- **2.5D Outlined Stickman Characters (`blender/rig_stickman.py`):** Oversized crisp white oval head (~40% of standing height), compact pill torso with saturated outfit/accessories, thin uniform dark tube limbs, cel shading, bold 2D SDF expression overlays, and crisp uniform black inverted-hull outlines (`Solidify` flipped normals + `Backface Culling` + unlit black shader transparent to shadow rays) applied **strictly to characters and small held character props**.

## Mandatory Shot-Variety Grammar
Never stack consecutive static wide shots (`validate_shot_variety` enforces this automatically). Rotate across:
1. `through_windshield_quarter`
2. `low_wheel_bumper`
3. `dashboard_pov`
4. `interior_ots`
5. `high_angle`
6. `micro_prop_closeup`

Keep continuous camera push-in (`push_k >= 0.0018/f`) on every hold so zero frames freeze.

## Repo & Security Rules
- Push **ONLY** to `beberofenice-code/claude-animated-shorts` (never push or open PRs to upstream `mromidev/claude-animated-shorts`).
- Keep `./tools/blender/`, `.asset_cache/`, `*.blend1`, and temp rendered frames gitignored.
- Never print, echo, or log API keys (`$ELEVENLABS_API_KEY`, etc.) or key prefixes.
