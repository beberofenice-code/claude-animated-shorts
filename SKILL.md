---
name: cartoon-3d-short
description: Make a ~55-78 s 2K vertical cartoon story short in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with plum ink outlines inside modular painted 3D sets with black ink lines, 5 calibrated lighting/grade modes, half-res depth-of-field bokeh, gliding cameras, ElevenLabs eleven_v4 voiceover in English or Tagalog, BS.1770-4 procedural score + SFX), rendered per-shot with Three.js + Remotion and stitched frame-exact to 1440x2560. Proven on "The Bridge That Fell for a Song" and 8 standalone history, folklore, and serialized 2K shorts. Use when the user asks for a cartoon 3D short, history/science/folklore animated short, or says "use the cartoon short skill".
---

# Cartoon 3D story short (Three.js + Remotion)

Proven across **The Bridge That Fell for a Song** (`templates/bridge/`) and 8 standalone 2K production shorts (`two-atomic-bombs-short`, `war-that-lasted-38-minutes-short`, `great-emu-war-short`, `man-who-sold-eiffel-tower-short`, `biringan-city-short`, `sino-si-kuya-pbb-short`, `adobong-manok-short`, `sa-kabilang-oras-part1-short`).
- Modern project starter: `templates/starter/` (modular `SetId` / `buildAllSets`, 5 lighting/grade modes, fast 0.5x `InkPass` & `LensBlurPass`, `multisampling={0}`, `remotion.config.ts`).
- Production scripts: `templates/scripts/` (`gen_voice_v4.py`, `export_timeline.mjs`, `render.mjs`, `stitch_2k.py`, `make_review_grid.py`, `short_qa.py`, `sbs_sheet.py`).
- Procedural audio: `templates/audio/` (`mix.py`, `music.py`, `sfx.py`, `dsp.py`, `instruments.py`).
- Reference study & legacy Bridge example: `references/` (`STYLE_BIBLE.md`, `reports/*.md`, `frames/`, `sheets/`) and `templates/bridge/`.

Style-reference rule:
- `references/` holds private study material. Never upload, publish, or send it, never copy scripts/characters/shots verbatim, and never mention the reference channel name.

User & production rules:
- **Zero captions or text labels anywhere on screen** (props, signs, books, watches, newspapers must use visual emblems/squiggles or unlit icon textures—never readable words/digits unless explicitly requested).
- **Languages:** English or Tagalog (and any language supported by `eleven_v4`; always write `words.json` with `ensure_ascii=False`).
- **Voice:** one steady, natural documentary/storyteller tone (`eleven_v4` at speed `1.15–1.20`).
- **Stories:** researched true history/science/folklore shorts (jokes are researched real facts + one clear everyday analogy) OR serialized original fiction (`Part 1` cliffhanger -> `Part 2`).
- **Standard mix:** music `+3 dB` (`~ -10.0` to `-10.8 LU` relative to voice after `-3.0 dB` speech ducking), SFX `-6 dB` supportive (un-ducked on major flash/kick impacts), voice unchanged (gain only), master `-15.0 LUFS` integrated / `-1.2 dBTP` true peak (`48 kHz` 24-bit WAV -> `256 kbps` AAC).
- **Final export:** 2K vertical **`1440x2560`, 30 fps, H.264 `yuv420p`, CRF 16, `+faststart`** (tracked with Git LFS `*.mp4`).

## Required Dependency Rules
- **Pin `@react-three/postprocessing` to exact `"3.0.4"`** (never `^3`). Versions `>=3.1` defer `EffectComposer` creation into `useEffect` + `setState`, causing single-frame Remotion renders to output empty frames.
- Proven peer set: `three@0.187.0`, `@react-three/fiber@9.8.2`, `@react-three/postprocessing@3.0.4`, `postprocessing@6.39.6`, `react@19.2.0`, `remotion@4.0.545`, `typescript@5.8.3`.
- Never copy a `1.3 GB` `public/` asset directory per project: generate procedural geometry in `build.ts` + Canvas2D HD textures in `paint.ts` so repos stay lightweight and `.remotion-bundle/` builds in seconds.

## 10-Stage Production Pipeline
1. **Topic, facts, and script (`SCRIPT.md`):**
   - Pick a visual cause-and-effect true story + everyday analogy (or a sharp serialized cliffhanger premise). Record verified facts + sources at the top of `SCRIPT.md`, leave one blank line, then write the spoken narration (~3.4–3.8 words/s, ~185–225 words, ~55–78 s).
   - Beat arc: **Hook** (absurd/paradoxical fact in 1 line) -> **Setting** -> **3–5 Escalating beats** -> **Snap / Pivot** -> **Deadpan double line** ("Luckily.../Unluckily..." or "Mabuti na lang.../Masama nga lang...") -> **Everyday analogy** -> **Consequence / Callback twist** (or cliffhanger hook). Never narrate redundant screen instructions; let visuals act it out.
2. **Voice & word alignment (`voice/`):**
   - Run `python3 scripts/gen_voice_v4.py --script SCRIPT.md --out-dir voice --model eleven_v4 --speed 1.18`.
   - Calls ElevenLabs `/v1/text-to-speech/{voice_id}/with-timestamps` (`pcm_48000` -> `48 kHz` mono 16-bit `voice/voice.wav`), extracts `voice/words.json`, and uses a 10 ms RMS envelope (`tighten_pauses()`) to trim dead silences `> max_gap` (`0.24 s`) down to `keep_gap` (`0.14 s`) while preserving comedic/dramatic breath before key beat words.
   - Check with `--dry-run` first; `ELEVENLABS_API_KEY` (or `ELEVEN_API_KEY`) and `ELEVENLABS_VOICE_ID` must be set.
3. **Scaffold project:**
   - Copy `templates/starter/` into the project root (`package.json`, `tsconfig.json`, `remotion.config.ts`, `.gitignore`, `.gitattributes`, `src/index.ts`, `src/Root.tsx`, `src/videos/<slug>/`), copy `templates/scripts/*` to `scripts/`, and `templates/audio/*` to `audio/`.
   - Rename `src/videos/starter/` -> `src/videos/<slug>/` and `StarterShort` -> `<CompName>`, register `<CompName>` in `src/Root.tsx`, run `npm install && npm run typecheck`.
4. **Master timeline (`src/videos/<slug>/story.ts` -> `out/<slug>/timeline.json`):**
   - Define `FPS = 30`, `TOTAL` (matching `voice.wav` duration + clean tail padding), `SetId`, `SHOTS` (`{ id, a, b, light, set, xfade?, sunAz?, sunEl? }`), `FLASHES` (`{ f, curve, color? }`), `KICKS` (7-frame sign-flipping impact shakes), `CAMS` (smootherstep `glide` 18–40 f, hard `cut: true` on big jumps, continuous creeping `pushK` `>= 0.0024/f` on every hold so zero frames freeze), `dofAt`, and `F_*` story timing constants locked **2–3 frames ahead** of `voice/words.json`.
   - Compile with `node scripts/export_timeline.mjs src/videos/<slug>/story.ts out/<slug>` -> auto-collects all exported `F_*` constants into `timeline.json` and writes `shots_qa.json` (plus optional `PLANNED_POPS` for hard intra-shot cuts).
5. **Modular 3D sets & painted textures (`build.ts`, `paint.ts`, `world.ts`):**
   - `build.ts`: `buildAllSets(R)` constructs one `THREE.Group` per `SetId`, batching static meshes per material with `twoTone()` (`shade.ts`). Ensure cameras never intersect walls or props.
   - `paint.ts`: HD Canvas2D textures (`ctex`, `jit`, `rep`) with dark painted seams, storybook saturation (never neon/lemon), `anisotropy = 1`, and zero text.
   - `world.ts`: toggles `grp.visible = k === s.set` each frame, sets camera-relative frozen sun (`sunDirFor`), `untone()` sky & fog matching horizon, `shadow.mapSize.set(1024, 1024)`, clouds, and deterministic `animateProps(id, f)`.
6. **2D Cartoon cast & FX cards (`toon.ts`, `cast.ts`, `cardshade.ts`):**
   - `toon.ts`: Canvas2D `Pen` API on `600x1000` design canvas (`sole = 975`), superellipse bean heads (`h/w ~0.94`), plum ink `#241726` weighted away from light, stick limbs + ink-dot hands, 14 expressions, no blush/catchlights.
   - `cast.ts`: pooled `Actor` & `Fx` cards placed on `NOINK` (`layer 3`) and lit via `cardShade()` (scene tint + shadow floor + directional gradient + inner golden rim + contact blobs).
7. **Post chain (`<CompName>.tsx`, `ink.ts`, `lensblur.ts`, `lights.ts`, `grade.ts`):**
   - Order: half-res `InkPass` -> half-res 14-tap `LensBlurPass` -> `BloomEffect` (`levels: 4`, 960 mip cap, thr `1.0`) -> `ToneMappingEffect(NEUTRAL)` -> 5-mode `GradeEffect`; `EffectComposer multisampling={0}` and `dpr={[0.5, 2]}` for fast CPU/GPU rendering.
   - Support `shotId` / `getInputProps().shotId` so `render.mjs` renders each shot independently without mounting two `<ThreeCanvas>` layers during chunk rendering.
8. **Stills Gate:**
   - `node scripts/render.mjs bundle --rebundle`
   - `node scripts/render.mjs stills --comp <CompName> --timeline out/<slug>/timeline.json --out out/<slug>/stills --scale 0.5`
   - `python3 scripts/make_review_grid.py out/<slug>/stills out/<slug>/stills_grid.jpg`
   - Inspect `stills_grid.jpg` (and individual stills or `sbs_sheet.py` comparisons against `references/frames/`). Fix framing, clipping, or readability traps before full render.
9. **Procedural Audio (`audio/music.py`, `audio/sfx.py`, `audio/mix.py`):**
   - Author section score in `music.py` (`build_sections(tl)`, `render_music(tl)`) and frame-locked foley in `sfx.py` (`render_sfx(tl)` reading `tl["events"]`).
   - Run `python3 audio/mix.py --timeline out/<slug>/timeline.json --out audio/mix.wav` -> outputs `mix.wav`, `stem_*.wav`, and `audio/cues.md`.
10. **Per-Shot Render, Frame-Exact 2K Stitch & QA:**
    - Render cached chunks (`chunks/shot_XX.mp4`) at `--scale 2/3` (`720x1280` for fast `swangle` rendering, Lanczos-upscaled to 2K) or `--scale 4/3` (native `1440x2560`), then stitch frame-exact via `stitch_2k.py`:
      `node scripts/render.mjs render-shots --comp <CompName> --timeline out/<slug>/timeline.json --audio audio/mix.wav --out out/<slug>/<slug>-2k.mp4 --scale 2/3`
    - Run full QA:
      `python3 scripts/short_qa.py out/<slug>/<slug>-2k.mp4 out/<slug>/qa out/<slug>/shots_qa.json`
    - Confirm `0` black frames, `0` unplanned white frames, `0` frozen spans (`>= 12f`), minimal `0–3%` held frames, `0` audio silences, `-15.0` LUFS / `<= -1.0` dBFS peak, inspect `qa/sheet_*.jpg`, write `QA_REPORT.md`, and deliver via Git LFS (`*.mp4`).

## Calibrated 5-Mode Lighting & Look Values (`lights.ts`, `grade.ts`, `ink.ts`, `lensblur.ts`)
- **`day`:** az 75 / el 48, `lit [1.58,1.50,1.33]`, `shade [0.30,0.29,0.36]`, `lift [0.05,0.06,0.11]`, sky `#3e7fd2` -> `#b8d0ec`, fog 25->300 m, `uSat 1.08`, grade mids `0.60`.
- **`golden`:** az 6 / el 7 (low backlight), `lit [1.50,0.68,0.24]`, `shade [0.15,0.15,0.30]`, `lift [0.04,0.06,0.17]`, sky `#8a6f8a` -> `#ffc47c`, peach fog `#efb489` 50->380 m, `sunDisc #ffcf9e`, `actorShadow: true`.
- **`interior`:** az 65 / el 40, `lit [1.46,1.38,1.28]`, `shade [0.44,0.41,0.52]`, warm bounce `[0.14,0.12,0.09]`, fog 65->420 m, no sun disc/clouds.
- **`dusk`:** az 18 / el 12, `lit [1.38,0.78,0.44]`, `shade [0.20,0.22,0.42]`, sky `#2c3462` -> `#f4a97d`, fog 35->310 m, `actorShadow: true`.
- **`storm`:** az 50 / el 32, `lit [0.86,0.96,1.24]`, `shade [0.22,0.26,0.44]`, cool sky `#18264a` -> `#6a84ae`, fog `#577099` 28->260 m.
- **Ink (`ink.ts`):** `#030303`, `5.1 px` near (6 m) -> `3.3 px` far (90 m) at 1080x1920 (`pxScale = rh / 1920`), creases `x0.8` from `35°`, depth jumps from `1%`, computed at `0.5x` mask (`RMAX 5`) with `LinearFilter` upsample; characters on `NOINK`.
- **Lens (`lensblur.ts`):** 14-tap depth-aware Vogel bokeh at `0.5x` res (`0 ms` bypass when `cInf < 0.25`); `cInf` 10–14 px on CU/MS, 0 on wide establishing shots.
- **Camera (`story.ts`):** cuts on big jumps, smootherstep glides `18–40 f`, creeping `pushK` (`>= 0.0024/f`) on every hold, 7-frame sign-flipping `KICKS` on impacts, `1.2–2.6°` rolls.

## Critical Production Gotchas
- **Half-res post + `multisampling={0}` on Linux `swangle`:** full-res 64-tap bokeh + MSAA 4 makes software WebGL crawl or OOM. Keep the `0.5x` `InkPass` + `0.5x` `LensBlurPass` + `multisampling={0}` stack.
- **Single `.remotion-bundle/`:** always bundle and render via `scripts/render.mjs` so Webpack bundles once to `.remotion-bundle/` instead of leaking gigabytes into `/tmp/remotion-webpack-bundle-*`.
- **Frame-exact stitching (`stitch_2k.py`):** chaining FFmpeg `xfade` + `concat` across 10+ chunks can drift PTS or drop frames; use `scripts/stitch_2k.py` (auto-selected by `render.mjs`) for exact RGB24 linear-alpha crossfade blending and Lanczos 2K upscaling.
- **`eleven_v4` silence detection:** `eleven_v4` bundles trailing sentence pauses inside `word.e`. Always detect quiet gaps from the 10 ms audio RMS envelope (`gen_voice_v4.py`), never `w1.s - w0.e`.
- **Planned pops in QA:** export `CUT_FRAMES` / `PLANNED_POPS` (or document hard intra-shot cuts) in `shots_qa.json` so `short_qa.py` isolates genuinely unplanned pops.
- **Film grain:** keep `GrainEffect` OFF (`amount = 0` / omitted); grain bloats 2K MP4 size ~3–4x and turns to compression mush.

## Readability Traps (check on `stills_grid.jpg`)
- Never draw a swing with a single centered rope behind a character (reads as a hanging)—always two ropes outside the torso to a plank + clear A-frame legs.
- Keep foreground props `>= 2 m` from camera lenses so edges don't become unidentifiable blobs.
- Avoid chest-height railings crossing character faces/torsos (raise camera or lower rail).
- Avoid ambiguous red/gold star banners or readable text on painted textures/props.
- Never leave a static camera hold `>= 12` frames (triggers QA frozen-frame failure).
