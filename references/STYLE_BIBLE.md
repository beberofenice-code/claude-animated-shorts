# Style Bible — Reference Study & Hybrid 2.5D Production Rules
Private study notes (`references/` is local study material only; never upload/publish study frames or name the reference channel) paired with our locked **Hybrid 2.5D Cinematic Look** pipeline rules.

## Default Delivery Format (Locked)
- **Resolution & aspect:** Vertical **`720×1280` (720p, 9:16)** *(optional 2K upscale override via `--out-width 1440 --out-height 2560`)*.
- **Duration:** **`35 s` default** (`1050` frames, acceptable band **`33–37 s`**, **`~85–95` spoken words**). Voice starts at frame `1–4` (no intro, logo, outro, or CTA).
- **Frame rate:** **`30 fps` constant frame rate (`CFR`)**, enforced via `-fps_mode cfr` (`r_frame_rate == avg_frame_rate == 30/1`).
- **Audio loudness:** Master `-15.0 LUFS` integrated / `-1.2 dBTP` true peak, `48 kHz` stereo -> `256 kbps` AAC. Music/SFX bed supportive under voice (`~ -10 LU` relative after `-3 dB` speech ducking).
- **Captions (OUR RULE):** **Centered lower-third** (`13–18%` from bottom), **1–3 words per beat**, **bold white sans-serif** (`fontWeight: 900`) with **heavy black outline** (`WebkitTextStroke` + `paintOrder: "stroke fill"`), subtle 3-frame pop-in (`1.09 -> 1.0`). Optional diegetic HUD (`● REC`, timestamp, `MPH`) sits above WebGL via `<CameraHUD>`.

## Script Formula (~85–95 Spoken Words / 35 s)
1. **Hook = paradox stated as fact, sentence 1, no setup.** Concrete stakes or absurd detail (`~10–14` words).
2. **Setting in 1 line**, present tense, vivid visual anchor (time of day, price, location, weather).
3. **Escalation (2–4 punchy beats):** Fast cause-and-effect beats where visuals escalate (clear day -> sunset warning -> pouring rain).
4. **Snap / Pivot beat:** Crisp tension turn (`"Zero brakes."`, `"Wait..."`, `"You see,"`).
5. **Ironic payoff** in the final 1–2 short sentences (often anchored by a readable diegetic micro-prop like a flip-calendar, framed photo, or infotainment alert). Video ends cleanly on the last beat.

## Picture & Hybrid 2.5D Look
- **Characters (`rig25d.ts`):** Oversized **crisp pure-white oval heads** (`#fcfbfa`, **~40% of standing height**), compact pill torsos in solid saturated outfits with painted details/belts/seatbelts & 3D accessories (glasses pushed onto forehead, hats, suits, earbuds, hand props), and **thin uniform-width dark tube limbs**. Crisp **uniform black inverted-hull outlines** (`BackSide` view-space normal extrusion) around head, torso, hair, and accessories. Flat/2-step cel shaded with bold curved 2D expression overlays (13 expressions + blink + sweat drops), casting real 3D shadows and remaining clean & bright behind semi-transparent diagonal-reflection windshields.
- **Vehicles & Cockpits (`vehicles.ts`):** Glossy clearcoat paint (`clearcoat: 1.0`, procedural PMREM sky/studio reflection strips), metallic 5-spoke rims, grooved rubber tire treads, recessed hexagonal grilles, high-emission HDR LED headlight/taillight strips, and reusable 3D car cockpit interior (steering wheel, backlit glowing speedometer dials, readable center infotainment UI, A-pillars, rearview mirror, bolstered seats, animated twin windshield wipers).
- **Environments & Micro-Props (`env_props.ts`):** Fine granular PBR asphalt with dashed/solid lane stripes, W-beam guardrails, optional sound barriers, toggleable `wet_road` mode with rippled red/white/amber light reflection streaks; instanced 3D grass blade tufts; multi-tier painterly flat-shaded tree-canopy clusters; stylized flat-shaded puffy 3D clouds; animated diagonal rain streaks; readable diegetic micro-props (desk flip-calendar, framed photo, highway gantry sign).
- **4 Named Lighting & Weather Presets (`lights.ts`, `grade.ts`, `envmap.ts`):**
  1. `daylight_vivid` — deep cobalt sky, flat-shaded puffy white clouds, sharp sun, high saturation.
  2. `dusk_purple_gold` — lavender-to-peach sunset gradient, cool blue-violet road shadows, warm tree rim, bright blooming headlights & taillights.
  3. `night_warm_spill` — deep navy moonlit exterior contrasted with warm amber tungsten interior/garage spill light.
  4. `rain_overcast` — desaturated slate-blue sky, distance fog/haze, animated diagonal rain streaks, wet reflective asphalt with streaked reflections.
- **Post-Processing:** World `InkPass` (`1.0x` at 720p) -> `0.5x` `LensBlurPass` bokeh -> HDR `BloomEffect` tuned for headlights, taillights, dashboard gauges & lamps -> **`ToneMappingMode.AGX`** -> 7-knot monotone Hermite `GradeEffect`.
- **Target color stats (study reference baseline):** Luma mean `0.40–0.55`, std `0.21–0.30`, deep darks `p2 0.02–0.11`, crisp peaks `p98 0.88–1.0`, vivid saturation (`0.38–0.65` in daylight/dusk; cooler controlled saturation with hot red/amber reflection pops in rain/night).

## Camera Grammar & Shot Variety (Required)
- **No repetitive static wide shots.** Rotate angles intentionally across consecutive shots:
  - **Through-windshield quarter shot** (outlined driver clearly visible behind reflective glass)
  - **Low bumper / wheel chase angle** (`y = 0.65–0.95 m`, fast highway energy + blooming taillights)
  - **First-person dashboard POV** (steering wheel, glowing gauges, infotainment text, wipers)
  - **Interior over-the-shoulder / side angle** (driver reaction + seatbelt + road ahead)
  - **High angle** (elevated crane/overpass framing showing lanes & layout)
  - **Micro-prop close-up** (tight insert on flip-calendar, framed photo, sign, or screen)
- **Motion discipline:** Always apply a continuous creeping push-in (`pushK >= 0.0018/f`) so zero frames freeze; pair smootherstep glides (`18–36 f`), 4-frame flash transitions, 6-frame linear-alpha crossfades (`stitch_2k.py`), subtle Dutch tilts (`0.8–2.4°`), and 7-frame sign-flipping impact `KICKS`.
