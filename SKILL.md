---
name: cartoon-3d-short
description: Make a ~35 s (33-37 s, ~85-95 words) vertical 720x1280 @ 30fps CFR cartoon story short in the viral Hybrid 2.5D-character-in-detailed-3D-world style (oversized crisp white oval heads with uniform black inverted-hull outlines, compact pill torsos & thin dark tube limbs inside glossy clearcoat vehicles, reusable 3D car cockpits, PBR asphalt/wet roads, instanced 3D grass & painterly tree canopies, 4 named lighting/weather presets, HDR Bloom + AgX tone mapping, dynamic camera grammar, ElevenLabs eleven_v4 voiceover, BS.1770-4 procedural score + SFX, optional diegetic HUD & centered lower-third 1-3 word captions), rendered per-shot with Three.js + Remotion. Includes automated env-setup.sh & .agents/environment.json for all required tools: Python 3.10+ (numpy, scipy, pillow), Node.js 18+, ffmpeg, Blender 4.2+ (5.2.5 LTS installed by default), git-lfs, and Chrome/Chromium. Use when the user asks for a cartoon 3D short, history/science/folklore animated short, or says "use the cartoon short skill".
---

# Cartoon 3D Story Short — Hybrid 2.5D Pipeline (Three.js + Remotion + Blender Toolchain)

Upgraded from **The Bridge That Fell for a Song** (`templates/bridge/`) and 8 standalone production shorts into the **Hybrid 2.5D Cinematic Look** (oversized crisp white outlined 2.5D cartoon characters inside detailed, reflective 3D stylized-realism worlds).

- **Environment setup (`env-setup.sh`, `.agents/environment.json`):** Verifies **Python 3.10+** and **Node.js 18+**, installs **`ffmpeg`**, **`Blender 5.2.5 LTS`** (satisfies **Blender 4.2+** with `BLENDER_EEVEE`), **`git-lfs`**, `curl`, `xz-utils`, **Chrome/Chromium**, and Python **`numpy`**, **`scipy`**, **`pillow`**.
- **Modern project starter (`templates/starter/`):** `rig25d.ts` (Hybrid 2.5D inverted-hull character rig), `vehicles.ts` (clearcoat cars + reusable 3D cockpit), `env_props.ts` (granular PBR highways with `wet_road`, instanced 3D grass, painterly tree canopies, stylized 3D clouds, diagonal rain, readable micro-props), `envmap.ts` (procedural PMREM reflections), `lights.ts` & `grade.ts` (4 named presets + legacy aliases), `ink.ts` (world ink, `1.0x` at 720p), `lensblur.ts` (0.5x bokeh), `OverlayLayer.tsx` (`<PopCaptions>` + `<CameraHUD>`), `StarterShort.tsx`, and `LookShowcase.tsx` (4-frame preset verification comp). Legacy 2D card modules (`toon.ts`, `cast.ts`, `cardshade.ts`) remain intact for background crowds or flat-card projects.
- **Production scripts (`templates/scripts/`):** `gen_voice_v4.py`, `export_timeline.mjs`, `render.mjs`, `stitch_2k.py`, `make_review_grid.py`, `short_qa.py`, `sbs_sheet.py`.
- **Procedural audio (`templates/audio/`):** `mix.py`, `music.py`, `sfx.py`, `dsp.py`, `instruments.py`.
- **Verification stills (`test_renders/`):** 3 rendered `720x1280` reference look checks (`look_daylight_cockpit.jpg`, `look_dusk_highway.jpg`, `look_rain_wetroad.jpg`).
- **Reference study & legacy Bridge example:** `references/` (`STYLE_BIBLE.md`, `reports/*.md`, `frames/`, `sheets/`) and `templates/bridge/`.

Style-reference rule:
- `references/` holds private study material. Never upload, publish, or send it, never copy scripts/characters/shots verbatim, and never mention the reference channel name.

## Required System Tools & Environment Setup (`env-setup.sh`)
Before rendering or authoring a short on a fresh machine/VM, run **`bash env-setup.sh`** (also wired automatically via `.agents/environment.json` -> `{"install": "bash env-setup.sh"}`). It guarantees all 4 core tools (skipping anything already installed):
1. **Python 3.10+** — verified (`python3`); installs `numpy`, `scipy`, and `pillow` for voice alignment, procedural BS.1770-4 audio, frame-exact stitching, and QA contact sheets.
2. **Node.js 18+** — verified (`node` + `npm`) for TypeScript timeline export (`export_timeline.mjs`) and Remotion + Three.js rendering (`render.mjs`).
3. **`ffmpeg` (and `ffprobe`)** — installed via `apt-get` if missing, alongside `curl`, `xz-utils`, and `git-lfs` (`*.mp4` tracking).
4. **Blender 4.2+ (`5.2.5 LTS` default)** — downloaded & installed to `/opt/blender` and symlinked at `/usr/local/bin/blender` by default (`INSTALL_BLENDER=1`, matching commit `32af71a`; supports `BLENDER_EEVEE` for Blender asset prep, `.glb` export, or Blender-based scenes; pass `INSTALL_BLENDER=0 bash env-setup.sh` only when explicitly skipping Blender).
5. **Headless Chrome / Chromium** — auto-detected (`/usr/bin/google-chrome`, `chromium-browser`, or `chromium`, override via `BROWSER_EXECUTABLE` / `CHROME_EXECUTABLE`) for Remotion WebGL (`swangle` on Linux, `angle` on macOS/Windows).

Quick verify:
```bash
python3 --version && node --version && ffmpeg -version | head -n 1 && blender --version | head -n 1
```

## Default Delivery Spec & Production Rules
- **Default export:** **`720x1280` (720p vertical, 9:16), `35s` duration (`1050` frames, target `~33–37 s`, `~85–95` spoken words), `30 fps` constant frame rate (`CFR`, `-fps_mode cfr`), H.264 `yuv420p`, CRF 16, `+faststart`**. *(Optional 2K override: pass `--out-width 1440 --out-height 2560` to `render.mjs` / `stitch_2k.py`.)*
- **Captions (`<PopCaptions>` in `OverlayLayer.tsx`):** Centered **lower-third** (`bottomPct: 17`, `13–18%` safe band), **1–3 words per beat** (`groupCaptionBeats(words, 3, 18)`), **bold white sans-serif** (`fontWeight: 900`) with **heavy black outline** (`WebkitTextStroke`, `paintOrder: "stroke fill"`). Pass `showCaptions={false}` only when explicitly asked for a clean textless master.
- **Diegetic micro-props & HUD:** Readable story props are encouraged where they serve the beat (`buildDeskFlipCalendar`, `buildFramedPhoto`, `buildRoadSign`, cockpit infotainment UI via `makeInfotainmentTex`). Optional `<CameraHUD>` (`● REC`, timestamp, live `MPH`, modes `dashcam | bodycam | cctv`) renders above `<ThreeCanvas>` so WebGL bokeh never blurs UI text.
- **Languages:** English or Tagalog (or any language supported by `eleven_v4`; always write `words.json` with `ensure_ascii=False`).
- **Voice:** One steady, natural storyteller tone (`eleven_v4`, speed `1.12–1.20`).
- **Standard audio mix:** Music `+3 dB` (`~ -10.0` to `-10.8 LU` relative to voice after `-3.0 dB` speech ducking), SFX `-6 dB` supportive (un-ducked on flash/kick impacts), voice unchanged (gain only), master `-15.0 LUFS` integrated / `-1.2 dBTP` true peak (`48 kHz` 24-bit WAV -> `256 kbps` AAC).

## Required Dependency Rules
- **Pin `@react-three/postprocessing` to exact `"3.0.4"`** (never `^3`). Versions `>=3.1` defer `EffectComposer` creation into `useEffect` + `setState`, producing blank frames in single-advance Remotion renders.
- Proven peer set: `three@0.187.0`, `@react-three/fiber@9.8.2`, `@react-three/postprocessing@3.0.4`, `postprocessing@6.39.6`, `react@19.2.0`, `remotion@4.0.545`, `typescript@5.8.3`.
- Keep `EffectComposer multisampling={0}` for fast, deterministic Linux `swangle` rendering.
- Generate procedural geometry & Canvas2D HD textures in code instead of committing gigabyte `public/` packs.

## Core Visual Systems

### 1. Hybrid 2.5D Character System (`rig25d.ts`)
- **Proportions:** Standing height ~`1.56 m` with **oversized crisp white oval head** (`#fcfbfa`, height ~`0.62 m` = **~40% of body height**), compact pill capsule torso in solid saturated outfits (`outfit`, `suit`, `tie`, `vest`, `hoodie`, `collar`, `belt`/`buckleColor`, `nameTag`, `seatbelt`), and **thin uniform-width dark tube limbs** (`CatmullRomCurve3` `TubeGeometry`).
- **Outlines:** Uniform view-space normal-extruded BackSide inverted-hull `ShaderMaterial` (`addOutlineHull`) on heads, torsos, hair, hats, and accessories (`buildSmoothHullGeometry` prevents seam splits on sharp edges).
- **Flat/cel shading + 2D expressions:** `makeCelCharMat` synced via `CHAR_CEL_UNIFORMS` keeps characters crisp and readable even behind tinted reflective glass. Curved front `SphereGeometry` arc patch (`renderOrder = 2`, `depthWrite: false`) renders 13 bold 2D expressions (`neutral | focused | stern | angry | smile | grin | laugh | shock | nervous | smug | suspicious | relief | pained`) with `lookX`/`lookY`, `blink`, `mouthOpen`, and `sweat` drops — zero UV warp.
- **Accessories:** `hairStyle` (`swept | parted | bob | spiky | bun`), `hat` (`cap | beanie | fedora | tophat | police`), `glassesOnForehead`, `glasses`, `earbuds`, `handProp` (`phone | coffee | clipboard | cash | keys`).
- **Shadows & glass layering:** All `HeroRig25D` meshes sit on `NOINK` (`layer 3`) with `castShadow = true` (`InkPass` keeps `NOINK` visible in the main render and shadow map while skipping world-edge overwrite). Left-hand-drive rigs face `+Z`; driver sits at `+X`, `shL` is `-X`, `shR` is `+X` (pair `handL` -> `wheelGripR` and `handR` -> `wheelGripL` so arms never cross).

### 2. Detailed Vehicles & Reusable 3D Cockpit (`vehicles.ts`)
- **`buildDetailedCar(opts)`:** Glossy `MeshPhysicalMaterial` clearcoat paint (`clearcoat: 1.0`, `clearcoatRoughness: 0.05`) lit by procedural `PMREMGenerator` reflections (`getPresetEnvMap`), open hollow cabin (bucket seats, dash, gauges, infotainment screen, steering wheel, rearview mirror), 4 rotating grooved-rubber wheels with metallic 5-twin-spoke alloy rims & painted calipers, recessed hexagonal honeycomb grille + chrome surround, plates, HDR emissive LED headlights/DRL + optional volumetric additive beams, full-width HDR ruby-red LED taillight bar, semi-transparent reflective glass (`renderOrder = 6`, `depthWrite: false`, `NOINK`) with diagonal sky reflection bands, and animated twin wipers (`setWiperPhase`).
- **`buildCarCockpit(opts)`:** Drop-in interior studio set with visible glossy hood outside, padded dash + ambient LED strip, glowing HDR speedometer/tachometer dials (`setDashReadout`), readable center infotainment screen (`nav | alert | music | call`), HVAC vents + hazard button, console & shifter, animated steering wheel (`setSteer`), bolstered seats, door cards, A-pillars, sun visors, rearview mirror, overhead dome light (`domeLightIntensity`), curved rain-beaded windshield with cleared twin wiper arcs, and animated twin wipers (`renderOrder = 7`).

### 3. Stylized-Realism Environments & Micro-Props (`env_props.ts`)
- **`buildHighwayRoad(opts)`:** 1024×1024 granular PBR asphalt (albedo + roughness + bump), crisp dashed/solid white & double-yellow lane markings, curbs, metallic W-beam guardrails with reflectors, optional sound barriers, overhead arched streetlamps, and toggleable **`wet_road: boolean`** lowering roughness with reflective puddle patches. Pair with **`addWetLightStreak()`** for rippled additive red taillight, white headlight, and amber lamp reflection ribbons.
- **Foliage & sky:** Replace flat ground & blob trees with **`buildInstancedGrass()`** (curved 5-blade 3D grass tufts on `NOINK`), **`addPainterlyTrees()`** (sculpted trunks, spreading branches, 10-cluster flat-shaded painterly leaf canopies with sunset rim emissive), **`buildStylizedClouds()`** (flat-shaded 3-step toon cumulus clusters), and **`buildRainStreaks()`** (deterministic diagonal 3D rain `InstancedMesh` with `update(frame)`).
- **Diegetic micro-props:** `buildDeskFlipCalendar`, `buildFramedPhoto`, `buildRoadSign`.

### 4. Four Named Lighting & Weather Presets + Bloom & AgX (`lights.ts`, `grade.ts`, `envmap.ts`)
Legacy aliases (`day`, `golden`, `dusk`, `interior`, `night`, `storm`, `rain`) map cleanly through `resolveLightMode()`.
- **`daylight_vivid`:** Deep cobalt-blue sky (`#0c3ea8` -> `#a8d8ff`), stylized flat-shaded puffy white clouds, sharp directional sun, high saturation (`uSat 1.18`), crisp subtle bloom.
- **`dusk_purple_gold`:** Lavender-to-peach sunset gradient (`#2a235e` -> `#d67796` -> `#ffd68a`), glowing low sun disc + halo, cool blue-violet road shadows, warm golden tree rim, intense HDR bloom on vehicle headlights & ruby taillight bars.
- **`night_warm_spill`:** Deep navy moonlit exterior (`#050a1a` -> `#1e3461`) contrasted against warm amber tungsten interior/garage `PointLight` spill (`warmSpillCol` / `uWarmIntensity`).
- **`rain_overcast`:** Desaturated slate-blue sky (`#243347` -> `#7689a0`), close distance fog/haze, animated diagonal 3D rain streaks, `wet_road: true` asphalt, glowing wet red/white/amber taillight & headlight reflection streaks.
- **Post chain:** `InkPass` (`1.0x` at 720p, `0.5x` above 1280px height) -> `LensBlurPass` (`0.5x` 14-tap Vogel bokeh) -> `BloomEffect` (`mipmapBlur: true`, `levels: 4`, 720p mip cap, per-preset threshold/intensity/radius for HDR emissives) -> `ToneMappingEffect(ToneMappingMode.AGX)` -> 7-knot Hermite `GradeEffect`.

### 5. Camera Grammar (Mandatory Shot Variety)
**Never stack repetitive static wide shots.** Every ~35 s short (typically **6–9 shots**, ~3–6 s each) MUST vary angle, focal length, and height across consecutive beats using these canonical framings (`ShotAngle` in `story.ts`):
1. **`through_windshield_quarter`:** Front-quarter shot peering through semi-transparent diagonal-reflection glass onto the outlined white-head driver + glossy hood/grille/rims.
2. **`low_wheel_bumper`:** Low-slung (`y = 0.65–0.95 m`) wheel, bumper, or rear-quarter chase angle emphasizing road speed, asphalt grain, and blooming taillights/headlights.
3. **`dashboard_pov`:** First-person driver POV framing steering wheel, glowing backlit speedometer dials, readable infotainment UI, wipers, and highway ahead.
4. **`interior_ots`:** Rear-seat / passenger-side over-the-shoulder angle inside `buildCarCockpit` showing driver's outlined head, side expression/sweat drop, seatbelt, and exterior action through the windshield.
5. **`high_angle`:** Elevated crane/overpass framing (`y = 4.5–7.5 m`) establishing traffic geography, lane markings, or isolation.
6. **`micro_prop_closeup`:** Tight `34–38°` FOV insert on a readable diegetic prop (flip-calendar, framed photo, alert screen, gear shift) before a smooth glide reveal.
- Keep continuous creeping `pushK` (`>= 0.0018–0.0032/f`) on every hold so zero frames freeze; use smootherstep `glide` (`18–36 f`), 7-frame sign-flipping `KICKS` on impacts, and subtle `0.8–2.4°` Dutch rolls.

## 10-Stage Production Pipeline
0. **Tools check / setup (fresh VM):** Run `bash env-setup.sh` (verifies Python 3.10+ & Node.js 18+, installs `ffmpeg`, Blender 5.2.5 LTS, `git-lfs`, Chrome/Chromium, and Python `numpy`, `scipy`, `pillow`).
1. **Topic & script (`SCRIPT.md`):** Target **85–95 spoken words** (`~33–37 s`). Hook -> Setting -> 2–3 Escalating beats -> Pivot/Twist -> Sharp payoff.
2. **Voice & word alignment (`voice/`):** `python3 scripts/gen_voice_v4.py --script SCRIPT.md --out-dir voice --model eleven_v4 --speed 1.15`.
3. **Scaffold project:** Copy `templates/starter/`, `templates/scripts/`, and `templates/audio/`. Run `npm install && npm run typecheck`.
4. **Master timeline (`story.ts` -> `timeline.json`):** Keep **only `import type`** in `story.ts` so `node scripts/export_timeline.mjs` compiles standalone. Lock `FPS = 30`, `TOTAL = 1050` (~35 s), dynamic `ShotAngle` variety, and `F_*` beat markers 2–3 frames ahead of `voice/words.json`.
5. **Sets & characters (`build.ts`, `world.ts`, `rig25d.ts`, `vehicles.ts`, `env_props.ts`):** Compose modular `SetId` groups with real shadows, PMREM `getPresetEnvMap`, and synced `CHAR_CEL_UNIFORMS`.
6. **Overlays (`StarterShort.tsx`, `OverlayLayer.tsx`):** Wire `<PopCaptions words={...} />` (1–3 words, centered lower-third, bold white + heavy black stroke) and optional shot-level `<CameraHUD>`.
7. **Bundle & Stills Gate:**
   ```bash
   node scripts/render.mjs bundle --rebundle
   node scripts/render.mjs stills --comp StarterShort --out out/<slug>/stills --scale 1
   python3 scripts/make_review_grid.py out/<slug>/stills out/<slug>/stills_grid.jpg
   ```
   *(Preset showcase stills: `node scripts/render.mjs stills --comp LookShowcase --frames 0,1,2 --out test_renders --scale 1`.)*
8. **Procedural Audio (`audio/`):** `python3 audio/mix.py --timeline out/<slug>/timeline.json --out audio/mix.wav` (`-15.0 LUFS`, `-1.2 dBTP`).
9. **Per-Shot Render & Frame-Exact CFR Stitch (default `720x1280`, `30 fps` CFR):**
   ```bash
   node scripts/render.mjs render-shots --comp StarterShort --audio audio/mix.wav --out out/<slug>/<slug>-720p.mp4 --scale 1
   ```
   *(For 2K upscale add `--out-width 1440 --out-height 2560`.)*
10. **QA Gate:** `python3 scripts/short_qa.py out/<slug>/<slug>-720p.mp4 out/<slug>/qa out/<slug>/shots_qa.json`. Confirm `720x1280`, `CFR` (`r_frame_rate == avg_frame_rate == 30/1`), `33–37 s`, `0` black frames, `0` unplanned white frames, `0` frozen spans (`>= 12f`), `0` audio silences, `-15.0 LUFS`.

## Critical Gotchas & Readability Checks
- **Render order behind glass:** Solid `HeroRig25D` meshes + inverted-hull outlines = `1`; curved 2D expression patch = `2` (`depthWrite: false`); accessories = `3`; semi-transparent reflective windshield/windows = `6` (`depthWrite: false`, `NOINK`); exterior wipers = `7`; diagonal rain streaks = `8`.
- **Keep rain streaks outside cabin:** Set `buildRainStreaks({ center: [0, 3.6, 15.5], spanZ: 25 })` so rain starts beyond the hood (`z > 2.2 m`) and never passes behind the steering wheel.
- **No static camera holds `>= 12 f`** and keep foreground props clear of the camera near plane (`near: 0.12`).
- **Keep `GrainEffect` OFF** (`amount = 0` / omitted) to prevent H.264 bitrate bloat and muddy lines.
- **Single `.remotion-bundle/`** via `scripts/render.mjs` avoids leaking gigabytes into `/tmp`.
