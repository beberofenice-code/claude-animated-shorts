# Claude Animated Shorts

Fast **Three.js + Remotion** vertical (`720×1280`, `70 s` / `1:10` / `2,100` frames, `30 fps` CFR) animated story shorts pipeline built for **100% visual accuracy to the "2D minimalist outlined characters inside detailed, realistically lit 3D worlds" aesthetic**:

- **High-DPI 2D Character Rig in 3D Space (`src/characters/`):** `1.12:1` white oval heads with thick uniform `#141418` outlines (`~7%` of head radius) and soft directional edge shading, zero-neck rounded pill torsos (`0.70 × headW`, `1.15 × headH`), crisp 2D outfit/hair/hat/sunglasses library, thin uniform `#18181C` 2-bone IK/FK stick limbs with small round black ball hands and angled `35–45°` L-bend feet, rapid expression & phoneme (`A/E/O/M/rest`) swaps, continuous micro-animation, and **real 3D cast shadows** onto floors and furniture.
- **Strict Visual Split & Bokeh 3D Worlds (`src/scenes/`):** Detailed PBR 3D rooms, clearcoat cars, hex LED ceilings, volumetric window sunbeams, and glowing gold props with **ZERO outlines on 3D environments**, paired with two-pass **Thin-Lens Bokeh Depth of Field**, **Selective HDR Bloom**, and **ACES Filmic** tone mapping.
- **Fast-Paced Camera Director, Audio & Captions (`src/scenes/cameraDirector.ts`, `templates/audio/`, `src/overlays/`):** Rapid `1.5–3.5 s` cuts (`22–32` shots per 70s Short), low Dutch angles (`3°–8°`), foreground-prop OTS, continuous push-ins & handheld drift, **ElevenLabs `eleven_v4`** narration + **`-14.0 LUFS`** score & frame-synced SFX, and centered lower-third `1–2` word bold white outlined captions.

## Locked Default Delivery Spec (`pipeline.config.json`)
- **Renderer:** Three.js + Remotion (`@remotion/three`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`)
- **Resolution:** `720×1280` (9:16 vertical 720p)
- **Duration:** `70 s (1:10)` (`2,100` frames; target `67–73 s`, `~175–205` spoken words)
- **Frame Rate:** `30 fps` constant frame rate (`CFR`, `-fps_mode cfr`)
- **Audio:** `-14.0 LUFS` integrated / `-1.2 dBTP` true peak (`48 kHz` stereo -> `256 kbps` AAC)
- **Captions:** Centered lower-third, `1–2` words per beat, bold white sans-serif with thick black outline & shadow

## Verification Stills (Three.js + Remotion, 720×1280)
| Night Garage Two-Shot (Hex LED Bloom + Car + DOF) | Sitting Coffee Room (Bent Knees + Window Sunbeam) | Dusk Foreground Trio (Gold Bloom + Bokeh BG) |
| :---: | :---: | :---: |
| ![Garage Two-Shot](test_renders/v2_garage_two_shot.jpg) | ![Sitting Coffee Room](test_renders/v2_sitting_coffee_room.jpg) | ![Dusk Foreground Trio](test_renders/v2_dusk_foreground_trio.jpg) |

## Repository Structure
| Path | What it is |
|---|---|
| `src/characters/` | High-DPI 2D character rig in 3D space: `CharacterRig2D.ts`, `characterCanvas.ts`, `poseSolver.ts` (2-bone IK/FK + micro-anim + lip-sync), `wardrobe.ts`, `expressions.ts`, `types.ts` |
| `src/scenes/` | PBR texture/PMREM generators (`pbrTextures.ts`), Bokeh DOF + Selective Bloom + ACES (`postfx.tsx`), Camera Director (`cameraDirector.ts`), detailed 3D environments (`environments/GarageEnv.ts`, `MoodyRoomEnv.ts`, `DuskGoldMineEnv.ts`), `StarterShort.tsx`, `starterStory.ts`, `VerificationShowcase.tsx` |
| `src/overlays/` | Centered lower-third `1–2` word `PopCaptions` and optional diegetic `CameraHUD` (`OverlayLayer.tsx`) |
| `templates/scripts/` | `render.mjs`, `export_timeline.mjs`, `stitch_2k.py`, `short_qa.py`, `gen_voice_v4.py`, `make_review_grid.py` |
| `templates/audio/` | `timeline.json`-driven BS.1770-4 `-14.0 LUFS` mixer (`mix.py`), procedural score (`music.py`), frame-synced SFX (`sfx.py`) |
| `templates/starter/` | Ready-to-copy starter config & script (`SCRIPT.md`, `pipeline.config.json`, `package.json`) |
| `SKILL.md`, `CLAUDE.md`, `AGENTS.md`, `references/STYLE_BIBLE.md` | Production rules, character specs, strict visual split, camera grammar & locked specs |

## Quick Start
```bash
# 1. Install Node/Remotion dependencies & verify Chrome, FFmpeg, and Python audio/QA libs
bash env-setup.sh

# 2. Typecheck & render the 3 canonical 720x1280 verification stills
npm run typecheck
npm run stills:verify

# 3. Export 70s timeline (25 shots, 2100 frames) & synthesize -14.0 LUFS audio mix
node templates/scripts/export_timeline.mjs --story src/scenes/starterStory.ts --out out/starter/timeline.json
python3 templates/audio/mix.py --timeline out/starter/timeline.json --out audio/mix.wav

# 4. Render per-shot chunks & stitch 720x1280 30fps CFR MP4 + run QA gate
node templates/scripts/render.mjs render-shots --comp StarterShort --timeline out/starter/timeline.json --audio audio/mix.wav --out out/starter/starter-720p.mp4
python3 templates/scripts/short_qa.py out/starter/starter-720p.mp4 out/starter/qa out/starter/shots_qa.json
```

## Render on a Colab GPU (L4 / T4 / A100)
Open [`colab/render_colab.ipynb`](colab/render_colab.ipynb) in Google Colab (**File → Upload notebook**, or **GitHub** tab), set **Runtime → Change runtime type → L4 GPU**, and run the cells from top to bottom.

- Chrome's WebGL runs on the NVIDIA GPU (`--gl angle-egl` or `vulkan`, with Chrome for Testing) instead of CPU `swangle`. The notebook tests which mode is really hardware accelerated and falls back to CPU if neither is.
- Shot chunks are cached in Google Drive, so after a disconnect you run everything again and it resumes.
- Private repo: add a read-only `GITHUB_TOKEN` in Colab's 🔑 **Secrets** panel. Never paste keys into cells.

The same flags work on any NVIDIA Linux machine:
```bash
node templates/scripts/render.mjs render-shots --gl auto ...   # auto = angle-egl if nvidia-smi finds a GPU, else swangle
REMOTION_GL=angle-egl npx remotion gpu --chrome-mode=chrome-for-testing   # check "WebGL: Hardware accelerated"
```

## License
Code and docs are MIT (`LICENSE`). Reference frames/sheets are included for private style study only.
