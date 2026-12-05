# Audio Mix & Cue Sheet

Generated automatically by running:
```bash
python3 audio/mix.py --timeline out/<slug>/timeline.json --out audio/mix.wav
```

Includes duration, BS.1770-4 integrated loudness (`-15.0 LUFS`), LRA, true peak (`<= -1.2 dBTP`), limiter gain-reduction stats, per-section music targets/gains, frame-locked SFX cues, and FFmpeg `ebur128` verification output.
