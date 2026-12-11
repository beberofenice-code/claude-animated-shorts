# Her Most Famous Customer — production notes

- Composition: `MaidenShort` (src/videos/maiden/), 720x1280, 30 fps CFR, 2,100 frames (70.0 s), 32 shots.
- Voice: ElevenLabs eleven_v4, speed 1.15, 205 words, 68.1 s (voice/voice.wav + words.json).
- Audio: audio/mix.wav (own synthesized SFX + original fife-and-tabor score), -14.2 LUFS / -1.5 dBTP after AAC (mix limited to -2.0 dBTP pre-encode).
- Render: `node templates/scripts/render.mjs render-shots --comp MaidenShort --timeline out/maiden/timeline.json --audio shorts/maiden/audio/mix.wav --out out/maiden/maiden-720p.mp4 --concurrency 1`
- QA: QA_REPORT.md (CFR OK, no black/white/frozen frames; remaining "pops" are scripted expression beats and impact shakes).

## Lessons
- Use `--concurrency 1` with swangle: concurrency 2 produced ~5 % garbled frames (a horizontal strip tiled down the frame) plus frames out of sync with captions, and it was no faster.
- Set scene.environment/fog/background synchronously (not in useEffect); otherwise the first frame of every render pass (and every still) lacks IBL/fog and does not match the video.
- Keep scene.environmentIntensity ~0.35-0.5 so sun shadows still read.
