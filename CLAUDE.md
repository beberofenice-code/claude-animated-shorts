# CLAUDE.md — Three.js + Remotion 2D-in-3D Shorts Rules

## Locked Output Specifications
- **Renderer:** Fast **Three.js + Remotion** (`@remotion/three`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`)
- **Resolution:** **`720×1280`** (9:16 vertical 720p)
- **Duration:** **`70 seconds (1:10)`** (`2,100` frames; acceptable band `67–73 s`, `~175–205` spoken words)
- **Frame Rate:** **`30 FPS`** constant frame rate (`CFR`, enforced via FFmpeg `-fps_mode cfr`)
- **Post-Processing:** Two-pass **Thin-Lens Bokeh Depth of Field** + **Selective HDR Bloom** (`luminanceThreshold >= 1.15`) + **ACES Filmic** tone mapping (`src/scenes/postfx.tsx`)
- **Audio Mix:** **`-14.0 LUFS`** integrated / **`-1.2 dBTP`** true peak, `48 kHz` stereo -> `256 kbps` AAC (`templates/audio/mix.py`, `templates/audio/sfx.py`)
- **Overlays (`src/overlays/OverlayLayer.tsx`):** Centered lower-third captions (`1–2` words per beat, bold white sans-serif with thick black outline & shadow) + optional diegetic HUD (`● REC`, timestamp, `MPH`)

## Strict Visual Split — "2D Outlined Characters Inside Detailed 3D Worlds"
- **ZERO OUTLINES ON THE 3D ENVIRONMENT:** Never apply black cartoon outlines, inverted hulls, or screen-space ink passes to 3D rooms, vehicles, bridges, mines, walls, furniture, terrain, or props. Every 3D surface uses PBR roughness/normal maps (`src/scenes/pbrTextures.ts`), shadow-casting directional key lights, hemisphere fill, and warm practical point lights.
- **High-DPI 2D Character Rig in 3D Space (`src/characters/`):**
  - Crisp `900×1350` 2D vector canvas rigs mounted on upright camera-facing cards (`CharacterRig2D.ts`) casting **real 3D shadows** onto floors/furniture (never low-poly 3D spheres/cylinders).
  - **Head:** `1.12:1` white oval, thick uniform `#141418` outline (`~7%` of head radius), soft subtle edge shading keeping face flat 2D.
  - **Torso (Zero Neck):** Pill capsule (`width = 0.70 × headWidth`, `height = 1.15 × headHeight`), matching thick `#141418` outline, crisp 2D outfit library (`wardrobe.ts`), bold-outlined hair domes, hats, and forehead sunglasses.
  - **Limbs & Poses (`poseSolver.ts`):** Thin uniform `#18181C` stick limbs with 2-bone IK/FK elbows & knees, small round black ball hands, short angled L-bend line feet (`35–45°`). Poses: `hand_on_hip`, `two_hand_hold_prop`, `point_or_present`, `sitting_bent_knees`, `walk_stride`.
  - **Expressions & Micro-Animation (`expressions.ts`, `poseSolver.ts`):** `deadpan_half_lid`, `angry_furrow`, `happy_mustache_laugh`, `starry_excited_grin`, `worried_grimace`, phonemes `A/E/O/M/rest`, idle breathing bob, snappy `10°–20°` head tilts, spring-eased torso leans, eyebrow bounces, and blinks.

## Fast-Paced Camera Director (`src/scenes/cameraDirector.ts`)
- Cut every **`1.5–3.5 seconds`** (`45–105` frames) -> **`22–32` shots per 70s Short**.
- Rotate `low_dutch` (`3°–8°`), `foreground_ots`, `two_shot`, `closeup_reaction`, `medium_action`, and `wide_establish` with continuous push-ins, subtle handheld drift, and SFX-synced shakes.

## Repo & Security Rules
- Push **ONLY** to `beberofenice-code/claude-animated-shorts` (verify `git remote -v`; never push or open PRs to upstream `mromidev/claude-animated-shorts`).
- Keep `node_modules/`, `.remotion-bundle/`, `out/`, and temporary frame directories gitignored.
- Never print, echo, or log API keys (`$ELEVENLABS_API_KEY`, etc.) or key prefixes.
