# Audio Mix & Cue Sheet
- Duration: 35.000 s (1680000 samples @ 48000 Hz stereo 24-bit)
- Integrated Loudness: -14.05 LUFS (target -14.0 LUFS)
- LRA: 1.10 LU | True Peak: -1.20 dBTP | Max Limiter GR: -4.29 dB
- Stems: voice=-14.38 LUFS, music=-24.77 LUFS, sfx=-26.76 LUFS

## Music Sections
- `hook`  0.00s -  6.50s (target -10.2 LU rel voice, gain -9.4 dB)
- `body`  6.50s - 31.00s (target -10.6 LU rel voice, gain -7.1 dB)
- `payoff` 31.00s - 35.00s (target -10.0 LU rel voice, gain -7.4 dB)

## SFX Cues
- `t= 0.000s` (f0000) ambience_breeze (gain=0.45, pan=+0.00)
- `t= 0.400s` (f0012) f_hook (gain=0.52, pan=+0.15)
- `t= 6.420s` (f0193) shot_2_transition (gain=0.55, pan=+0.00)
- `t=10.367s` (f0311) f_border_cross (gain=0.52, pan=-0.15)
- `t=12.587s` (f0378) shot_3_transition (gain=0.55, pan=+0.00)
- `t=12.600s` (f0378) f_flash_legend (gain=0.90, pan=+0.00)
- `t=15.667s` (f0470) f_split (gain=0.52, pan=-0.15)
- `t=22.920s` (f0688) shot_4_transition (gain=0.55, pan=+0.00)
- `t=24.833s` (f0745) f_snore (gain=0.52, pan=+0.15)
- `t=26.587s` (f0798) shot_5_transition (gain=0.55, pan=+0.00)
- `t=26.667s` (f0800) f_impact_present (gain=0.90, pan=+0.00)
- `t=31.920s` (f0958) shot_6_transition (gain=0.55, pan=+0.00)
- `t=32.933s` (f0988) f_sign (gain=0.52, pan=+0.15)

## FFmpeg EBU R128 Verification
```
Summary:

  Integrated loudness:
    I:         -14.1 LUFS
    Threshold: -24.1 LUFS

  Loudness range:
    LRA:         1.1 LU
    Threshold: -34.0 LUFS
    LRA low:   -14.5 LUFS
    LRA high:  -13.4 LUFS

  True peak:
    Peak:       -1.2 dBFS
```
