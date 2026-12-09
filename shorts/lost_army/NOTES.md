# The Army That Vanished — production notes

**Output:** `out/lost_army/lost_army_vanished_army_720p.mp4` (gitignored). Spec per repo CLAUDE.md: 720×1280, 50 s / 1500 f, 30 fps CFR, -14 LUFS / -1.2 dBTP, centered 1–2 word captions.
Composition: `LostArmyShort` (`src/videos/lost_army/`).

## Story (137 words, see SCRIPT.md for sources)
Hook (50,000 marched in, none out) → Cambyses orders the Siwa oracle burned (Herodotus 3.25–26) → oasis lunch →
south wind buries them → "Luckily the oracle was fine / unluckily the only thing that was" → Kaper's Petubastis
theory (Leiden 2014) → "late, blamed traffic" → modern hunts, nothing proven → callback: the oracle names Alexander
son of a god (331 BC), Alexander conquers Persia.

## Pipeline
- Voice: ElevenLabs via `templates/scripts/gen_voice_v4.py --speed 1.15`; raw 51.2 s → `atempo 1.03`, padded to 50.000 s, words.json scaled.
- 22 shots, 11 scene builds (`acts.ts`), worlds in `world.ts` (dunes, sandstone PBR with carved glyphs in the normal map, storm wall + fog lerp, no outlines on 3D).
- Crowds: `src/characters/CrowdCards.ts` (K shared canvas variants, N billboard cards).
- Audio: `shorts/lost_army/audio/` — original D-Hijaz score (`music.py`) + synthesized SFX (`sfx.py`), `python3 mix.py --timeline ../../../out/lost_army/timeline.json --out mix.wav` → I = -14.09 LUFS, TP = -1.20 dBTP.

## Fixes worth keeping (repo-wide)
- `CharacterRig2D` shadow proxy now carries `map` + `alphaTest`, so rigs cast silhouette shadows (previously solid rectangles — three's shadow map copies these from the mesh's own material).
- New wardrobe items: Persian scale armour, royal robe, linen collar, Greek cuirass, crown/nemes/greek helmet/soldier cap, spear/torch/flatbread/brush/metal detector/scroll/bone props, `beard_chin` (a full beard over the mouth reads as a black blob).

## Gotchas
- `render.mjs stills` reuses the cached bundle: pass `--rebundle` after editing code, or stills show the old scene.
- Thin props (spears) vanish under strong bokeh at 720p; scale them up and focus on them.
- Two big jewels on a crown read as a second pair of eyes.
- Scene setup (env map, fog, background) done in `useEffect` lands AFTER the first rendered frame: every cut started with
  2 unlit/unfogged frames, and single stills showed that wrong look. Apply it during render instead (LostArmyShort.tsx).
- The swangle render at concurrency 2 drops random corrupted frames (top quarter tiled 4x, captions missing). Detect
  isolated single-frame spikes after the render and re-render those frames in short `renderMedia` windows, then splice.
- AAC encoding adds ~0.1 dB of true peak: the final audio gets a 0.83 limiter (-14.1 LUFS / -1.4 dBTP).

## Final QA
1500 f / 50.000 s / 30 fps CFR / 720x1280 · -14.1 LUFS, -1.4 dBTP · no black, white or frozen frames.
~100 random tiled frames per full render were found with `templates/scripts/find_tiled_frames.py`, re-rendered with
`templates/scripts/fix_frames.mjs` (concurrency 1) and spliced with `templates/scripts/splice_frames.py` (two passes).
