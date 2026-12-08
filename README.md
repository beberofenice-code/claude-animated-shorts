# Claude Animated Shorts

Fast **Three.js + Remotion** vertical (`720×1280`, `50 s` / `1,500` frames, `30 fps` CFR) animated story shorts pipeline built for **100% visual accuracy to the "2D minimalist outlined characters inside detailed, realistically lit 3D worlds" aesthetic**:

- **High-DPI 2D Character Rig in 3D Space (`src/characters/`):** `1.12:1` white oval heads with thick uniform `#141418` outlines (`~7%` of head radius) and soft directional edge shading, zero-neck rounded pill torsos (`0.70 × headW`, `1.15 × headH`), crisp 2D outfit/hair/hat/sunglasses library, thin uniform `#18181C` 2-bone IK/FK stick limbs with small round black ball hands and angled `35–45°` L-bend feet, rapid expression & phoneme (`A/E/O/M/rest`) swaps, continuous micro-animation, and **real 3D cast shadows** onto floors and furniture.
- **Strict Visual Split & Bokeh 3D Worlds (`src/scenes/`):** Detailed PBR 3D rooms, clearcoat cars, hex LED ceilings, volumetric window sunbeams, and glowing gold props with **ZERO outlines on 3D environments**, paired with two-pass **Thin-Lens Bokeh Depth of Field**, **Selective HDR Bloom**, and **ACES Filmic** tone mapping.
- **Fast-Paced Camera Director, Audio & Captions (`src/scenes/cameraDirector.ts`, `templates/audio/`, `src/overlays/`):** Rapid `1.5–3.5 s` cuts (`15–22` shots per 50s Short), low Dutch angles (`3°–8°`), foreground-prop OTS, continuous push-ins & handheld drift, **ElevenLabs `eleven_v4`** narration + **`-14.0 LUFS`** score & frame-synced SFX, and centered lower-third `1–2` word bold white outlined captions.

## Locked Default Delivery Spec (`pipeline.config.json`)
- **Renderer:** Three.js + Remotion (`@remotion/three`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`)
- **Resolution:** `720×1280` (9:16 vertical 720p)
- **Duration:** `50 s` (`1,500` frames; target `47–53 s`, `~125–145` spoken words)
- **Frame Rate:** `30 fps` constant frame rate (`CFR`, `-fps_mode cfr`)
- **Audio:** `-14.0 LUFS` integrated / `-1.2 dBTP` true peak (`48 kHz` stereo -> `256 kbps` AAC)
- **Captions:** Centered lower-third, `1–2` words per beat, bold white sans-serif with thick black outline & shadow

## Verification Stills (Three.js + Remotion, 720×1280)
| Night Garage Two-Shot (Hex LED Bloom + Car + DOF) | Sitting Coffee Room (Bent Knees + Window Sunbeam) | Dusk Foreground Trio (Gold Bloom + Bokeh BG) |
| :---: | :---: | :---: |
| ![Garage Two-Shot](test_renders/v2_garage_two_shot.jpg) | ![Sitting Coffee Room](test_renders/v2_sitting_coffee_room.jpg) | ![Dusk Foreground Trio](test_renders/v2_dusk_foreground_trio.jpg) |

## Finished Short: "Ang Barangay na Nakalimot — Ang Balon" (Tagalog horror, 50 s)
| Moonlit Street & Well (hook) | Bahay-Kubo Interior (lights die) | Sari-Sari Store (the little girl) | The Inscription |
| :---: | :---: | :---: | :---: |
| ![Well hook](test_renders/barangay_well_hook.jpg) | ![Interior](test_renders/barangay_interior.jpg) | ![Store](test_renders/barangay_store.jpg) | ![Inscription](test_renders/barangay_inscription.jpg) |

Composition `BarangayShort` (`src/scenes/BarangayShort.tsx`, 22 shots, horror music mood, ambience beds, word-synced speakers). Render it with the same pipeline as the starter, substituting `--comp BarangayShort --timeline out/barangay/timeline.json`.

## Repository Structure
| Path | What it is |
|---|---|
| `src/characters/` | High-DPI 2D character rig in 3D space: `CharacterRig2D.ts`, `characterCanvas.ts`, `poseSolver.ts` (2-bone IK/FK + micro-anim + lip-sync), `wardrobe.ts`, `expressions.ts`, `types.ts` |
| `src/scenes/` | PBR texture/PMREM generators (`pbrTextures.ts`), Bokeh DOF + Selective Bloom + ACES (`postfx.tsx`), Camera Director (`cameraDirector.ts`), detailed 3D environments (`environments/GarageEnv.ts`, `MoodyRoomEnv.ts`, `DuskGoldMineEnv.ts`), `BarangayNightEnv.ts`, `BahayInteriorEnv.ts`, `SariSariStoreEnv.ts`), `StarterShort.tsx`, `starterStory.ts`, `BarangayShort.tsx`, `barangayStory.ts` (Tagalog horror short, `MUSIC_MOOD = "horror"`), `VerificationShowcase.tsx` |
| `src/overlays/` | Centered lower-third `1–2` word `PopCaptions` and optional diegetic `CameraHUD` (`OverlayLayer.tsx`) |
| `templates/scripts/` | `render.mjs`, `export_timeline.mjs`, `stitch_2k.py`, `short_qa.py`, `gen_voice_v4.py`, `words_to_ts.mjs` (word timings -> per-speaker TS), `make_review_grid.py` |
| `templates/audio/` | `timeline.json`-driven BS.1770-4 `-14.0 LUFS` mixer (`mix.py`), procedural score with `storybook`/`horror` moods (`music.py`), frame-synced SFX + ambience beds (`sfx.py`) |
| `templates/starter/` | Ready-to-copy starter config & script (`SCRIPT.md`, `pipeline.config.json`, `package.json`) |
| `SKILL.md`, `CLAUDE.md`, `AGENTS.md`, `references/STYLE_BIBLE.md` | Production rules, character specs, strict visual split, camera grammar & locked specs |

## Quick Start
```bash
# 1. Install Node/Remotion dependencies & verify Chrome, FFmpeg, and Python audio/QA libs
bash env-setup.sh

# 2. Typecheck & render the 3 canonical 720x1280 verification stills
npm run typecheck
npm run stills:verify

# 3. Export 50s timeline (18 shots, 1500 frames) & synthesize -14.0 LUFS audio mix
node templates/scripts/export_timeline.mjs --story src/scenes/starterStory.ts --out out/starter/timeline.json
python3 templates/audio/mix.py --timeline out/starter/timeline.json --out audio/mix.wav

# 4. Render per-shot chunks & stitch 720x1280 30fps CFR MP4 + run QA gate
node templates/scripts/render.mjs render-shots --comp StarterShort --timeline out/starter/timeline.json --audio audio/mix.wav --out out/starter/starter-720p.mp4
python3 templates/scripts/short_qa.py out/starter/starter-720p.mp4 out/starter/qa out/starter/shots_qa.json
```

## License
Code and docs are MIT (`LICENSE`). Reference frames/sheets are included for private style study only.
