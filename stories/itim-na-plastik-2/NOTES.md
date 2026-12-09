# Itim na Plastik — Bahagi 2: production notes

- Story: original continuation of the user's Bahagi 1 (script approved in chat). The ringing bag is full of identical
  cracked phones, each tagged with the date of one of the narrator's walks home; the ringing one is tagged tonight
  and is calling from the narrator's own number ("AKO"); his own voice whispers "Huwag kang lilingon. Hindi siya umalis.";
  the man is right behind him with a new black bag, and the bright pole dies.
- Output: `out/itim2/itim2-720p-final.mp4` (gitignored). 720×1280, 30 fps CFR, 1500 frames / 50.0 s, H.264 crf 16 + AAC 256k 48 kHz.
- Loudness: −14.4 LUFS integrated, −1.4 dBTP.
- Voice: ElevenLabs eleven_v4, same Tagalog storyteller voice as Bahagi 1 (Pocholo Gonzales – TagaKuwento), 48.8 s, no speed-up.
- 22 shots. New: `crouch` pose, `phone`/`phone_lit` held props with `phoneRaise` (chest → ear), 3D phone pile
  (`src/videos/itim2/phonePile.ts`), env options `pole2Level` and `bagUntie`.
- Render glitches (software WebGL) found by neighbour-difference detection + first/last-frame checks of every shot,
  replaced with single-frame stills, then re-encoded from frames.
