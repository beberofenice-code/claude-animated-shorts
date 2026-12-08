---
name: cartoon-3d-short
description: Make a 50s (1,500 frames @ 30fps CFR) vertical 720x1280 animated story short in Three.js + Remotion with 100% visual accuracy to the "2D minimalist outlined characters inside detailed, realistically lit 3D worlds" style (high-DPI 2D canvas character rigs with 1.12:1 white oval heads, thick #141418 outlines, zero-neck pill torsos, 2-bone IK/FK articulated stick limbs, small round black ball hands, L-bend feet, rapid expression & A/E/O/M phoneme swaps, detailed PBR 3D rooms/vehicles/mines with ZERO world outlines, real 3D character shadows, Thin-Lens Bokeh DOF, selective HDR Bloom, ACES Filmic tone mapping, fast 1.5-3.5s camera cuts, -14 LUFS audio + SFX, and centered 1-2 word bold outlined captions). Use when the user asks for a cartoon 3D short, history/science/folklore animated short, or says "use the cartoon short skill".
---

# Cartoon 3D Story Short — Three.js + Remotion 2D-in-3D Pipeline

Fast **Three.js + Remotion** rendering pipeline built for the viral **2D Minimalist Outlined Characters inside Detailed, Realistically Lit 3D Worlds** aesthetic (`720×1280`, `50s` / `1,500` frames, `30fps` CFR), paired with **ElevenLabs `eleven_v4`** narration and **BS.1770-4 (`-14.0 LUFS`)** procedural music & frame-synced SFX.

## Locked Default Output Spec (`pipeline.config.json`)
- **Renderer:** **Three.js + Remotion** (`@remotion/three`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`)
- **Resolution:** **`720×1280`** (9:16 vertical 720p)
- **Duration:** **`50 seconds`** (`1,500` frames; target band `47–53 s`, `~125–145` spoken words)
- **Frame Rate:** **`30 FPS`** constant frame rate (`CFR`, enforced via FFmpeg `-fps_mode cfr`, `r_frame_rate == avg_frame_rate == 30/1`)
- **Post-Processing:** Two-pass **Thin-Lens Bokeh Depth of Field** (crisp foreground characters, softly blurred 3D backgrounds & near foreground props) + **Selective HDR Bloom** (`threshold >= 1.15`, glowing lights/gold piles, white faces never bloom) + **ACES Filmic** tone mapping
- **Audio:** **`-14.0 LUFS`** integrated / **`-1.2 dBTP`** true peak (`48 kHz` stereo -> `256 kbps` AAC), mixing voiceover + music bed + frame-synced SFX (cut whooshes, footsteps, prop clinks, room tone)
- **Captions:** Centered lower-third (`~17%` from bottom), **`1–2` words per beat**, bold white sans-serif with thick black outline and drop shadow (`src/overlays/OverlayLayer.tsx`)

## Core Architecture
- **High-DPI 2D Character Rig in 3D Space (`src/characters/`):**
  - Rendered onto crisp `900×1350` 2D vector canvases positioned in Three.js 3D space as upright camera-facing cards (`CharacterRig2D.ts`) casting **real anatomically-accurate 3D shadows** onto floors, beds, vehicles, and walls via light-aligned alpha-tested shadow depth casters. Never use low-poly 3D spheres/cylinders for characters.
  - **Head:** Slightly wide white oval (`1.12:1` W:H) with a thick uniform `#141418` outline (`~7%` of head radius) and soft subtle perimeter shading so scene light tints edges naturally while keeping the face crisp flat 2D.
  - **Torso (Zero Neck):** Compact vertical rounded-rectangle pill capsule (`width = 0.70 × headWidth`, `height = 1.15 × headHeight`) sitting directly beneath the head with matching thick `#141418` outline.
  - **Wardrobe, Hair & Hat Library (`wardrobe.ts`):** Crisp 2D outfits clipped inside the pill torso (`collared_shirt`, `sheriff_uniform`, `suit_waistcoat`, `hospital_gown`, `patterned_robe`, `armor_tunic`, `mechanic_jacket`), bold-outlined hair domes (`dome_short`, `swept_tuft`, `parted`, `bun`), hats (`campaign_hat`, `top_hat`, `captain_cap`, `wide_brim_hat`, `conical_hat`), and `forehead_sunglasses`.
  - **Limbs, Hands & Feet (`poseSolver.ts`):** Thin uniform-width `#18181C` stick arms and legs with 2-bone analytical IK/FK elbow & knee joints, **small round black ball hands**, and **short angled L-bend line feet** (`35–45°` ankle bend).
  - **Expressions & Lip-Sync (`expressions.ts`):** Rapid-swap 2D faces (`deadpan_half_lid`, `angry_furrow`, `happy_mustache_laugh`, `starry_excited_grin`, `worried_grimace`, plus `surprised_wide`, `skeptical_smirk`, `warm_smile`) and lip-sync phoneme shapes (`A / E / O / M / rest`).
  - **Natural Poses & Micro-Animation (`poseSolver.ts`):** `hand_on_hip`, `two_hand_hold_prop` (gripping coffee cup, clipboard, wrench, lantern, or rod with both ball hands), `point_or_present`, `sitting_bent_knees` (Z-folded knees perched on bed edges, chairs, or bridge beams), and `walk_stride`. Always drive continuous idle breathing bob, snappy `10°–20°` spring-eased head tilts & torso leans on dialogue beats, eyebrow bounces on stressed words, blinks, and voiceover-synced mouth movement.

## Strict Visual Split Rule (`src/scenes/`)
- **Bold 2D Outlines Strictly on Characters & Small Held Props:** Only `CharacterRig2D` characters and small 2D held character props use `#141418` ink outlines.
- **ZERO Outlines on 3D Worlds:** 3D rooms, vehicles, bridges, mines, walls, furniture, terrain, and props must **NEVER** have black cartoon outlines, inverted hulls, or screen-space ink passes.
- **Detailed PBR 3D Worlds & Lighting (`pbrTextures.ts`, `environments/`, `postfx.tsx`):** Use procedural PBR albedo + roughness + normal maps, PMREM reflections, shadow-casting directional key lights (`2048×2048` PCFSoftShadowMap), hemisphere fill, and warm practical point lights (hex garage ceiling LEDs, floor/hanging lanterns, volumetric window sunbeams, torches).

## Fast-Paced Camera Director Grammar (`src/scenes/cameraDirector.ts`)
- **Cut Cadence:** Cut every **`1.5–3.5 seconds`** (`45–105` frames), producing **`15–22` shots per 50s Short** (`validateShotSchedule` enforces this).
- **Shot Rotation:** Never repeat identical consecutive angles in the same scene. Rotate across `low_dutch` (`3°–8°` Dutch roll), `foreground_ots` (framing past blurred foreground 3D props), `two_shot`, `closeup_reaction`, `medium_action`, and `wide_establish`.
- **Continuous Motion:** Every shot must keep continuous camera push-in/glide, subtle organic handheld drift, and SFX-synced impact shakes on punch beats (zero frozen frames).

## Production Pipeline
1. **Bootstrap environment:** `bash env-setup.sh` (verifies Node 18+, installs npm deps, verifies Chrome/Chromium, FFmpeg, Python 3.10+ with `numpy`/`scipy`/`pillow`).
2. **Script (`SCRIPT.md`):** Target `~125–145` spoken words (`~50 s`, voice starts at frame `1–4`, zero intro/outro).
3. **Voiceover (`voice/`):** `python3 templates/scripts/gen_voice_v4.py --script SCRIPT.md --out-dir voice --model eleven_v4 --speed 1.15` (never log API keys).
   - After a successful take, convert the real word timestamps into the story module so captions + lip-sync follow the voice: `node templates/scripts/voice_words_to_ts.mjs --words voice/words.json --story src/scenes/<slug>/<slug>Story.ts --out src/scenes/<slug>/<slug>VoiceWords.ts`. Until then the story falls back to estimated per-line timings (`SCRIPT_LINES`).
4. **Timeline export:** `node templates/scripts/export_timeline.mjs --story src/scenes/starterStory.ts --out out/starter/timeline.json` (the exporter parses numeric literals only: keep `a`/`b`/`shakeFrames`/`SFX_EVENTS`/`FLASH_FRAMES` as plain numbers).
5. **Visual Gate (Stills):** `node templates/scripts/render.mjs stills --comp StarterShort --timeline out/starter/timeline.json` -> inspect contact sheet (`python3 templates/scripts/make_review_grid.py`).
6. **Audio Mix (`-14.0 LUFS`):** `python3 templates/audio/mix.py --timeline out/starter/timeline.json --out audio/mix.wav` (add `--music-module music_<slug>` for a story-specific score module in `templates/audio/`; SFX event names route by keyword: `FOOTSTEP`, `COIN/GOLD`, `MUG/CUP`, `CLINK/LANTERN`, `ENGINE`, `LIFT`, `NEON`, `FAN`, `RUSTLE/BAG`, `RINGTONE`, `RAIN`, `IMPACT/FLASH/SNAP`, else chime)
7. **Per-Shot Render & CFR Stitch:** `node templates/scripts/render.mjs render-shots --comp StarterShort --timeline out/starter/timeline.json --audio audio/mix.wav --out out/starter/starter-720p.mp4` (on Linux/swangle keep `--concurrency 1`: parallel tabs are slower and can capture tiled/dark frames mid-postprocessing)
8. **QA Gate:** `python3 templates/scripts/short_qa.py out/starter/starter-720p.mp4 out/starter/qa out/starter/shots_qa.json`

Style-reference rule:
- `references/` holds private study material. Never upload, publish, or send it, never copy scripts/characters/shots verbatim, and never mention the reference channel name.
