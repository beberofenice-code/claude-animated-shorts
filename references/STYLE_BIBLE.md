# Style Bible — Blender 4.2+ EEVEE Next Hybrid 2.5D Production Rules

Private study notes (`references/` is local study material only; never upload/publish study frames or name the reference channel) paired with our locked **Blender 4.2+ EEVEE Next Hybrid 2.5D** pipeline rules.

## Default Delivery Format (Locked)
- **Resolution & aspect:** Vertical **`720×1280` (720p, 9:16)**
- **Duration:** **`35 s` default** (`1,050` frames, target band **`33–37 s`**, **`~85–95` spoken words**). Voice starts at frame `1–4` (no intro, logo, outro, or CTA).
- **Frame rate:** **`30 fps` constant frame rate (`CFR`)**, enforced via FFmpeg `-fps_mode cfr` (`r_frame_rate == avg_frame_rate == 30/1`).
- **EEVEE Next samples:** **`16–20` samples** (default `16`, raytracing/reflections + GTAO enabled, `AgX` tone mapping, Compositor `Glare (FOG_GLOW)`).
- **Audio loudness:** Master **`-14.0 LUFS`** integrated / **`-1.2 dBTP`** true peak, `48 kHz` stereo -> `256 kbps` AAC. Music/SFX bed supportive under voice after `-3.0 dB` speech ducking.
- **Captions (OUR RULE):** **Centered lower-third** (`13–18%` from bottom), **1–3 words per beat**, **bold white sans-serif** with **heavy black outline**, subtle 3-frame pop-in (`1.09 -> 1.0`). Optional diegetic HUD (`● REC`, timestamp, `MPH`) composited cleanly in FFmpeg/Pillow assembly.

## Script Formula (~85–95 Spoken Words / 35 s)
1. **Hook = paradox stated as fact, sentence 1, no setup.** Concrete stakes or absurd detail (`~10–14` words).
2. **Setting in 1 line**, present tense, vivid visual anchor (time of day, price, location, weather).
3. **Escalation (2–4 punchy beats):** Fast cause-and-effect beats where visuals escalate (clear day -> sunset warning -> pouring rain).
4. **Snap / Pivot beat:** Crisp tension turn (`"Zero brakes."`, `"Wait..."`).
5. **Ironic payoff** in the final 1–2 short sentences (often anchored by a readable diegetic micro-prop like a flip-calendar, framed photo, or infotainment alert). Video ends cleanly on the last beat.

## Strict Visual Split — "2.5D Characters in Realistic 3D Worlds"
- **ZERO Environment Outlines:** Never apply inverted-hull outlines, Freestyle, Line Art, or flat toon shaders to roads, buildings, vehicles, terrain, grass, trees, furniture, or skies. All world surfaces use realistic `Principled BSDF` PBR materials backed by CC0 Poly Haven / AmbientCG maps cached in `.asset_cache/`.
- **Characters (`blender/rig_stickman.py`):** Oversized **crisp pure-white oval heads** (`#fcfbfa`, **~40% of standing height**), compact pill torsos in solid saturated outfits with collars/ties/belts/seatbelts & 3D accessories (sunglasses on forehead, hats, suits, earbuds, hand props), and **thin uniform-width dark tube limbs**. Crisp **uniform black inverted-hull outlines** (`Solidify` flipped normals + `Backface Culling` + unlit black shader transparent to shadow rays) applied **strictly to characters and small held character props**. Cel shaded with bold 2D SDF expression overlays, casting real 3D shadows onto car seats/asphalt and rendering crisp behind reflective glass.
- **Vehicles & Cockpits (`blender/vehicles.py`):** Sculpted subdivided/beveled clearcoat paint (`Coat Weight = 1.0`, `Coat Roughness = 0.025`), metallic 5-twin-spoke alloy rims & brake calipers, grooved rubber tires, recessed grilles, dual-projector HDR LED headlights & full-width ruby taillight bars, reflective semi-transparent glass windshields, and full reusable 3D car cockpit interior (steering wheel, backlit speedometer dials, readable center infotainment alert UI, A-pillars, rearview mirror, textured fabric seats, animated twin wipers).
- **Environments & Foliage (`blender/environments.py`):** Granular PBR asphalt (`asphalt_02` / `Asphalt025C`) with crisp painted lane markings, W-beam guardrails, CC0 concrete barriers & streetlamps, toggleable `wet_road` mode (low-roughness puddle variation naturally streaking taillight/headlight reflections across the road), Geometry Nodes instanced 3D curved grass tufts, layered translucent leaf-cluster tree canopies with real PBR bark trunks, CC0 shrubs/props, and subtle translucent diagonal rain streaks (strictly outside windshield).
- **4 Named EEVEE Next Lighting & Weather Presets (`blender/lighting_presets.py`):**
  1. `daylight_vivid` — Poly Haven partly cloudy daylight HDRI, crisp sun shadows, high saturation, subtle `Glare`.
  2. `dusk_purple_gold` — sunset HDRI + purple-to-gold sky gradient tint, low golden sun, booming HDR headlights & ruby taillights.
  3. `night_warm_spill` — deep navy moonlit night HDRI contrasted with warm amber tungsten interior/garage light spill.
  4. `rain_overcast` — overcast HDRI, soft depth mist haze, subtle translucent diagonal rain streaks, `wet_road` reflective asphalt.

## Camera Grammar & Shot Variety (Required)
Rotate angles across every consecutive shot (`validate_shot_variety` blocks repeats):
- **`through_windshield_quarter`** — front-quarter peering through reflective glass onto outlined driver & glossy hood/rims
- **`low_wheel_bumper`** — low-slung (`z = 0.70–1.05 m`) rear/front chase emphasizing speed, PBR asphalt & blooming lights
- **`dashboard_pov`** — first-person driver POV framing steering wheel, glowing gauges, infotainment UI & wipers
- **`interior_ots`** — passenger/rear-seat over-the-shoulder cockpit shot showing driver reaction, seatbelt & road ahead
- **`high_angle`** — elevated crane/overpass framing showing lanes, traffic & surroundings
- **`micro_prop_closeup`** — tight insert on flip-calendar, framed photo, sign or screen before a smooth glide reveal
- Always apply continuous creeping push-in (`push_k >= 0.0018/f`) so zero frames freeze; pair smootherstep glides, 4-frame flashes, crossfades, subtle Dutch rolls, and 7-frame impact kicks.
