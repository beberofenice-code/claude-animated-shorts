# Style Bible — Three.js + Remotion 2D-in-3D Production Rules

Private study notes (`references/` is local study material only; never upload/publish study frames or name the reference channel) paired with our locked **Three.js + Remotion 2D-in-3D** pipeline rules.

## Default Delivery Format (Locked)
- **Renderer:** Fast **Three.js + Remotion** (`@remotion/three`, `@react-three/fiber`, `@react-three/postprocessing`, `postprocessing`)
- **Resolution & aspect:** Vertical **`720×1280`** (720p, 9:16)
- **Duration:** **`50 s` default** (`1,500` frames; target band **`47–53 s`**, **`~125–145` spoken words**). Voice starts at frame `1–4` (no intro, logo, outro, or CTA).
- **Frame rate:** **`30 fps` constant frame rate (`CFR`)**, enforced via FFmpeg `-fps_mode cfr` (`r_frame_rate == avg_frame_rate == 30/1`).
- **Post-Processing:** Two-pass **Thin-Lens Bokeh Depth of Field** (crisp foreground 2D characters against softly blurred 3D backgrounds & near foreground props) + **Selective HDR Bloom** (`threshold >= 1.15` for glowing lights/gold piles while keeping white faces crisp) + **ACES Filmic** tone mapping.
- **Audio loudness:** Master **`-14.0 LUFS`** integrated / **`-1.2 dBTP`** true peak, `48 kHz` stereo -> `256 kbps` AAC. Voiceover + music bed (`-3.0 dB` speech ducking) + frame-synced SFX (cut whooshes, footsteps, prop clinks, room tone).
- **Captions (OUR RULE):** **Centered lower-third** (`~16–18%` from bottom), **`1–2` words per beat**, **bold white sans-serif** (`fontWeight: 900`) with **thick black outline** and drop shadow, subtle 3-frame pop-in (`1.10 -> 1.0`). Rendered as crisp DOM overlays above `<ThreeCanvas>` so Bokeh DOF never blurs captions.

## Script Formula (~125–145 Spoken Words / 50 s)
1. **Hook = paradox stated as fact, sentence 1, no setup.** Concrete stakes or absurd detail (`~12–16` words).
2. **Setting in 1 line**, present tense, vivid visual anchor (time of day, price, location, mood).
3. **Escalation (3–5 punchy beats across 2–3 distinct 3D environments):** Fast cause-and-effect beats where lighting, framing, and character reactions escalate (e.g., neon-hex night garage -> moody blue bedroom sunbeam -> golden dusk outpost).
4. **Snap / Pivot beat:** Crisp tension turn (`"Zero chance."`, `"Wait..."`).
5. **Ironic payoff** in the final 1–2 short sentences with a punchy reaction close-up or pull-back reveal. Video ends cleanly on the last beat.

## Strict Visual Split — "2D Outlined Characters Inside Detailed 3D Worlds"
- **ZERO Environment Outlines:** Never apply inverted hulls, screen-space ink passes, or flat toon outlines to 3D rooms, vehicles, bridges, mines, walls, furniture, terrain, or background props. All 3D world surfaces use realistic PBR `MeshStandardMaterial` / `MeshPhysicalMaterial` with procedural albedo, roughness, and normal maps (`src/scenes/pbrTextures.ts`) plus PMREM reflections and practical lights.
- **High-DPI 2D Character Rig in 3D Space (`src/characters/`):**
  - Characters render onto crisp `900×1350` 2D vector canvases placed on upright camera-facing cards (`CharacterRig2D.ts`) casting **real anatomically-accurate 3D shadows** onto floors, beds, vehicles, and walls via light-aligned alpha-tested shadow depth casters. Never build characters from low-poly 3D spheres or cylinders.
  - **Head:** Slightly wide pure white oval (`1.12:1` W:H) with a thick uniform `#141418` outline (`~7%` of head radius) and soft subtle perimeter shading so scene lighting tints the edge naturally while keeping the central face crisp flat 2D. No cheek blush and no catchlight dots on standard eyes.
  - **Torso (Zero Neck):** Compact vertical rounded-rectangle pill capsule (`width = 0.70 × headWidth`, `height = 1.15 × headHeight`) seated directly beneath the head with matching thick `#141418` outline and soft directional shading.
  - **2D Outfit, Hair & Hat Library (`wardrobe.ts`):** Collared shirts with belts/buckles, sheriff/police uniforms with ties/pockets/gold buttons/star badge, suits/waistcoats with lapel pins & gold pocket chains, hospital gowns, patterned robes, armor tunics, mechanic jackets; bold-outlined hair domes (`dome_short`, `swept_tuft`, `parted`, `bun`), hats (`campaign_hat`, `top_hat`, `captain_cap`, `wide_brim_hat`, `conical_hat`), and `forehead_sunglasses`.
  - **Limbs, Hands & Feet (`poseSolver.ts`):** Thin uniform-width `#18181C` stick arms and legs with articulated 2-bone IK/FK elbows and knees, **small round black ball hands**, and **short angled L-bend line feet** (`35–45°` ankle bend).
  - **Expressions & Lip-Sync (`expressions.ts`):** Rapid-swap 2D faces (`deadpan_half_lid`, `angry_furrow`, `happy_mustache_laugh`, `starry_excited_grin`, `worried_grimace`, plus `surprised_wide`, `skeptical_smirk`, `warm_smile`) and voiceover-synced phoneme mouths (`A / E / O / M / rest`).
  - **Articulated Poses & Micro-Animation:** `hand_on_hip`, `two_hand_hold_prop` (coffee cup, clipboard, rod, wrench, lantern), `point_or_present`, `sitting_bent_knees` (Z-folded knees perched on bed edges, chairs, or bridge beams), and `walk_stride`. Always animate continuous idle breathing bob, snappy `10°–20°` spring-eased head tilts & torso leans on dialogue beats, eyebrow bounces on stressed words, and natural blinks.

## Fast-Paced Camera Director & Framing Grammar (`src/scenes/cameraDirector.ts`)
- **Cut every `1.5–3.5 seconds`** (`45–105` frames) -> **`15–22` shots per 50s Short**.
- Rotate angles across consecutive shots (`validateShotSchedule` enforces variety):
  1. `low_dutch` — low-angle dramatic framing with **`3°–8°` Dutch roll**
  2. `foreground_ots` — framing past a softly blurred near-foreground 3D prop (or character shoulder) into the sharp focus plane
  3. `two_shot` — crisp two-character dialogue framing with bokeh 3D background depth
  4. `closeup_reaction` — tight head + upper-torso framing for snappy expression swaps and punchlines
  5. `medium_action` — character interacting physically with 3D furniture, beds, props, or vehicles
  6. `wide_establish` — atmospheric 3D lighting/set reveal with practical light blooms and real 3D shadows
- Keep continuous camera motion on every shot (smooth push-ins/glides, subtle organic handheld drift, and SFX-synced impact shakes).
