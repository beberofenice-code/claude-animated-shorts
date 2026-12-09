# Audio Mix & Cue Sheet
- Duration: 50.000 s (2400000 samples @ 48000 Hz stereo 24-bit)
- Integrated Loudness: -14.16 LUFS (target -13.9 LUFS)
- LRA: 2.30 LU | True Peak: -2.40 dBTP | Max Limiter GR: -8.23 dB
- Stems: voice=-14.18 LUFS, music=-24.68 LUFS, sfx=-27.78 LUFS

## Music Sections
- `hook`  0.00s -  2.20s (target -10.2 LU rel voice, gain -11.7 dB)
- `body`  2.20s - 46.00s (target -10.6 LU rel voice, gain -10.1 dB)
- `payoff` 46.00s - 50.00s (target -10.0 LU rel voice, gain -13.4 dB)

## SFX Cues
- `t= 0.000s` (f0000) rain_bed (gain=0.55, pan=+0.00)
- `t= 0.000s` (f0000) room_tone_bed (gain=0.42, pan=+0.00)
- `t= 1.200s` (f0036) thunder_hook (gain=0.55, pan=+0.00)
- `t= 1.467s` (f0044) hat_sizzle_1 (gain=0.40, pan=+0.10)
- `t= 2.140s` (f0064) cut_2_whoosh (gain=0.48, pan=-0.18)
- `t= 4.107s` (f0123) cut_3_whoosh (gain=0.48, pan=+0.18)
- `t= 6.273s` (f0188) cut_4_whoosh (gain=0.48, pan=-0.18)
- `t= 8.673s` (f0260) cut_5_whoosh (gain=0.48, pan=+0.18)
- `t= 9.867s` (f0296) thunder_strike1 (gain=0.55, pan=+0.00)
- `t=11.173s` (f0335) cut_6_whoosh (gain=0.48, pan=-0.18)
- `t=12.767s` (f0383) thunder_strike2 (gain=0.55, pan=+0.00)
- `t=14.440s` (f0433) cut_7_whoosh (gain=0.48, pan=+0.18)
- `t=16.607s` (f0498) cut_8_whoosh (gain=0.48, pan=-0.18)
- `t=16.767s` (f0503) thunder_strike3 (gain=0.55, pan=+0.00)
- `t=18.273s` (f0548) cut_9_whoosh (gain=0.48, pan=+0.18)
- `t=20.273s` (f0608) cut_10_whoosh (gain=0.48, pan=-0.18)
- `t=20.667s` (f0620) thunder_strike4 (gain=0.55, pan=+0.00)
- `t=20.767s` (f0623) fire_ignite_1 (gain=0.70, pan=+0.10)
- `t=21.940s` (f0658) cut_11_whoosh (gain=0.48, pan=+0.18)
- `t=22.267s` (f0668) can_clink (gain=0.62, pan=+0.15)
- `t=24.873s` (f0746) cut_12_whoosh (gain=0.48, pan=-0.18)
- `t=27.440s` (f0823) cut_13_whoosh (gain=0.48, pan=+0.18)
- `t=28.633s` (f0859) thunder_strike5 (gain=0.55, pan=+0.00)
- `t=28.767s` (f0863) fire_ignite_2 (gain=0.70, pan=+0.10)
- `t=30.107s` (f0903) cut_14_whoosh (gain=0.48, pan=-0.18)
- `t=30.400s` (f0912) water_splash (gain=0.80, pan=+0.00)
- `t=31.973s` (f0959) cut_15_whoosh (gain=0.48, pan=+0.18)
- `t=32.500s` (f0975) footstep_1 (gain=0.72, pan=+0.12)
- `t=32.933s` (f0988) footstep_2 (gain=0.72, pan=-0.12)
- `t=33.367s` (f1001) footstep_3 (gain=0.72, pan=+0.12)
- `t=33.800s` (f1014) footstep_4 (gain=0.72, pan=-0.12)
- `t=34.273s` (f1028) cut_16_whoosh (gain=0.48, pan=-0.18)
- `t=34.767s` (f1043) thunder_strike6 (gain=0.55, pan=+0.00)
- `t=35.807s` (f1074) cut_17_whoosh (gain=0.48, pan=+0.18)
- `t=37.000s` (f1110) thunder_strike7 (gain=0.55, pan=+0.00)
- `t=37.100s` (f1113) fire_ignite_3 (gain=0.70, pan=+0.10)
- `t=37.773s` (f1133) cut_18_whoosh (gain=0.48, pan=-0.18)
- `t=38.333s` (f1150) bear_growl (gain=0.75, pan=+0.25)
- `t=40.107s` (f1203) cut_19_whoosh (gain=0.48, pan=+0.18)
- `t=41.333s` (f1240) thunder_distant (gain=0.35, pan=+0.00)
- `t=43.073s` (f1292) cut_20_whoosh (gain=0.48, pan=-0.18)
- `t=43.333s` (f1300) museum_chime (gain=0.50, pan=+0.00)
- `t=46.073s` (f1382) cut_21_whoosh (gain=0.48, pan=+0.18)
- `t=46.600s` (f1398) thunder_finale (gain=0.55, pan=+0.00)
- `t=47.940s` (f1438) cut_22_whoosh (gain=0.48, pan=-0.18)
- `t=48.400s` (f1452) payoff_chime (gain=0.50, pan=+0.00)

## FFmpeg EBU R128 Verification
```
Summary:

  Integrated loudness:
    I:         -14.2 LUFS
    Threshold: -24.2 LUFS

  Loudness range:
    LRA:         2.3 LU
    Threshold: -34.1 LUFS
    LRA low:   -15.5 LUFS
    LRA high:  -13.1 LUFS

  True peak:
    Peak:       -2.4 dBFS
```
