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
4. **Timeline export:** `node templates/scripts/export_timeline.mjs --story src/scenes/starterStory.ts --out out/starter/timeline.json`
5. **Visual Gate (Stills):** `node templates/scripts/render.mjs stills --comp StarterShort --timeline out/starter/timeline.json` -> inspect contact sheet (`python3 templates/scripts/make_review_grid.py`).
6. **Audio Mix (`-14.0 LUFS`):** `python3 templates/audio/mix.py --timeline out/starter/timeline.json --out audio/mix.wav`
7. **Per-Shot Render & CFR Stitch:** `node templates/scripts/render.mjs render-shots --comp StarterShort --timeline out/starter/timeline.json --audio audio/mix.wav --out out/starter/starter-720p.mp4`
8. **QA Gate:** `python3 templates/scripts/short_qa.py out/starter/starter-720p.mp4 out/starter/qa out/starter/shots_qa.json`
   - The gate must report `GLITCH FRAMES ... -> OK`. On Linux software GL (`swangle`) `render.mjs` renders from **one** browser tab by default: with two or more tabs, ~5% of frames come back as a tiled/squashed partial render (verified by A/B tests; MSAA is not the cause). Never raise `--concurrency` on `swangle`.

## Story Moods, Ambience & Word-Synced Speakers
- **Mood switch:** a story file may export `MUSIC_MOOD = "horror"` (default `"storybook"`). `export_timeline.mjs` writes it into `timeline.json` as `mood`; `music.py` then renders a drone/heartbeat/music-box horror score with per-section targets (`music_targets(tl)`: hook `-11`, scenes `-12.5`, finale `-9.5` dB) instead of the storybook score, and `sfx.py` lowers whoosh gain and raises room tone.
- **Ambience beds:** `export const AMBIENCE = [{ kind: "crickets", a, b }, { kind: "store_hum", a, b }]` places looping beds per frame range (`crickets`/`exterior` -> night insects, `store`/`hum` -> fluorescent interior hum, anything else -> quiet interior).
- **Horror SFX vocabulary (`SFX_EVENTS` kinds):** `KNOCK`, `WATER`/`LAGASLAS`, `TICK` ... `TICK_STOP` (accelerating clock train), `LIGHTS_OUT`/`FLUORO_DIE`, `LIGHTS_ON`, `WHISPER`/`BOSES`, `STING`/`REVEAL`, `DIRT_STEP`, `FOOTSTEP` — on top of the original `GOLD`/`MUG`/`CLINK`/`FLASH` set. `FLASH_FRAMES = []` disables white story flashes (hard cuts only).
- **Word-synced speakers:** `node templates/scripts/words_to_ts.mjs --words voice/words.json --script SCRIPT.md --speakers narrator,mela,... --export STORY_WORDS --out src/scenes/storyWords.ts` emits `{ w, s, e, speaker, stress }` word timings so `evaluateMicroAnim` can lip-sync and head-bob only the character who is speaking.
- **Mix with an explicit voice:** `python3 templates/audio/mix.py --timeline out/<slug>/timeline.json --voice voice/voice.wav --words voice/words.json --out audio/mix.wav` (the defaults point at `templates/`; pass both paths for a real short). A `>50 s` voice is time-stretched with `ffmpeg atempo` and `words.json` scaled by the same factor.
- **Worked example:** `src/scenes/BarangayShort.tsx` + `barangayStory.ts` (Tagalog psychological-horror short: moonlit barangay street with a stone well, warm bahay-kubo interior, fluorescent sari-sari store; 22 shots, horror mood, 7 ambience beds).

Style-reference rule:
- `references/` holds private study material. Never upload, publish, or send it, never copy scripts/characters/shots verbatim, and never mention the reference channel name.
