# AGENTS.md — Agent Execution Guide for Three.js + Remotion 2D-in-3D Shorts

## Environment Bootstrap
1. Run `bash env-setup.sh` (verifies Node.js 18+, installs npm packages, verifies Chrome/Chromium, FFmpeg, and Python 3.10+ with `numpy`/`scipy`/`pillow`).
2. Run `npm run typecheck` to verify TypeScript strict compilation (`tsc --noEmit`).
3. Render verification stills anytime with `npm run stills:verify` (`node templates/scripts/render.mjs verify-stills --rebundle`).

## Locked Default Delivery Specs (`pipeline.config.json`)
- **Renderer:** Fast **Three.js + Remotion** (`@remotion/three`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`)
- **Resolution:** `720×1280` (9:16 vertical)
- **Duration:** `70 seconds (1:10)` (`2,100` frames; target `67–73 s`, `~175–205` spoken words)
- **Frame Rate:** `30 FPS` constant frame rate (`CFR`, enforced via FFmpeg `-fps_mode cfr`)
- **Post-Processing:** Two-pass Thin-Lens Bokeh Depth of Field + Selective HDR Bloom (`threshold >= 1.15`) + ACES Filmic tone mapping
- **Audio:** `-14.0 LUFS` integrated / `-1.2 dBTP` true peak (`48 kHz` stereo -> `256 kbps` AAC), mixing voiceover + music + frame-synced SFX (cut whooshes, footsteps, prop clinks, room tone)
- **Captions & HUD:** Centered lower-third `1–2` word bold white sans-serif captions with thick black outline & shadow + optional diegetic HUD (`src/overlays/OverlayLayer.tsx`)

## Mandatory Architectural Guardrails
1. **High-DPI 2D Characters in 3D Space (`src/characters/`):** Render characters via `CharacterRig2D` (`900×1350` 2D vector canvas on camera-facing cards with light-aligned real 3D shadow casters). Never use low-poly 3D spheres or cylinders. Keep `1.12:1` white oval heads (`#141418` outline `~7%` of head radius), zero-neck pill torsos (`0.70 × headW`, `1.15 × headH`), thin `#18181C` 2-bone IK stick limbs, small round black ball hands, and `35–45°` L-bend feet.
2. **Strict Visual Split (`src/scenes/`):** Bold `#141418` 2D outlines belong strictly to characters and small held character props. 3D rooms, vehicles, bridges, mines, walls, furniture, and props must **NEVER** have black cartoon outlines.
3. **Detailed 3D PBR Worlds & Bokeh Contrast:** Wire procedural PBR albedo/roughness/normal maps (`src/scenes/pbrTextures.ts`), PMREM reflections, shadow-casting directional key lights, hemisphere fill, and warm practical point lights (hex garage LEDs, lanterns, window sunbeams, torches). Use Thin-Lens Bokeh DOF so sharp foreground 2D characters pop cleanly against blurred 3D backgrounds.
4. **Fast-Paced Camera Director (`src/scenes/cameraDirector.ts`):** Cut every `1.5–3.5 seconds` (`22–32` shots per 70s Short) rotating `low_dutch` (`3°–8°`), `foreground_ots`, `two_shot`, `closeup_reaction`, `medium_action`, and `wide_establish` with continuous push-ins, handheld drift, and SFX-synced shakes.
5. **Security & Git Hygiene:** Never log/echo API keys or key prefixes; verify `git remote -v` targets only `beberofenice-code/claude-animated-shorts` (never upstream `mromidev/claude-animated-shorts`); never commit `node_modules/`, `.remotion-bundle/`, `out/`, or temporary frame directories.
