# Itim na Plastik — Bahagi 1: production notes

- Output: `out/itim/itim-720p-final.mp4` (gitignored). 720×1280, 30 fps CFR, 1500 frames / 50.0 s, H.264 crf 16 + AAC 256k 48 kHz.
- Loudness: −14.3 LUFS integrated, −1.5 dBTP (0.15 dB trim applied at final mux to absorb AAC overshoot).
- Voice: ElevenLabs eleven_v4, Tagalog storyteller voice "Pocholo Gonzales – TagaKuwento" (chosen over the env default English voice), sped ×1.09 to fit 50 s.
- 22 shots, cuts 50–102 frames; captions 1–2 words, lower third.
- Render: chunked per shot via `templates/scripts/render.mjs render-shots`. Software WebGL produced random tiled/black frames;
  these were found with a neighbour-difference detector and replaced by single-frame stills (`render.mjs stills`), then re-encoded from frames.
- Fixed: alley sign z-fighting with its backing plate (shot 11).
