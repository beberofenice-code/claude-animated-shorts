# Itim na Plastik — Bahagi 3 (finale): production notes

- Story: original finale (script approved in chat). The narrator doesn't turn; his own voice on the phone tells him to
  count to three and run. At home the door is open: on the table a tied black bag and a faded jacket his size. A text
  from his own number: "Bukas, ikaw na ang magdadala." Next night, 10 pm, he walks the alley in the jacket carrying the
  bag, and someone walking home behind him slows down — the loop closes.
- Output: `out/itim3/itim3-720p-final.mp4` (gitignored). 720×1280, 30 fps CFR, 1500 frames / 50.0 s, H.264 crf 16 + AAC 256k 48 kHz.
- Loudness: −14.4 LUFS integrated, −1.7 dBTP (final AAC pass through a −1.9 dB brickwall limiter; the plain encode overshot to −0.7 dBTP).
- Voice: ElevenLabs eleven_v4, same Tagalog storyteller voice, 123 words, 48.1 s.
- 21 shots. New: home interior set (`src/videos/itim3/homeRoom.ts`: inward-swinging door, table with tied bag and soft
  folded jacket, bare bulb, clock 10:47, calendar, POV phone with lock-screen + typed message thread), CCTV-style shot
  for "kinabukasan", walker character (bun, round glasses, mustard shirt).
- Score sections dark / run / home / next; SFX adds door creak, dog bark, panting, clock tick, crickets.
- Render glitches (software WebGL): 104 frames flagged by neighbour-difference detection; those ±1 plus every cut's
  c−2…c+2 (372 frames) re-rendered as stills and patched; detector re-run reports 0.
