# Audio Mix & Cue Sheet
- Duration: 50.000 s (2400000 samples @ 48000 Hz stereo 24-bit)
- Integrated Loudness: -14.14 LUFS (target -14.0 LUFS)
- LRA: 1.98 LU | True Peak: -1.80 dBTP | Max Limiter GR: -6.45 dB
- Stems: voice=-14.36 LUFS, music=-24.78 LUFS, sfx=-28.05 LUFS

## Music Sections
- `hook`  0.00s -  2.23s (target -10.2 LU rel voice, gain -9.1 dB)
- `body`  2.23s - 46.00s (target -10.6 LU rel voice, gain -9.2 dB)
- `payoff` 46.00s - 50.00s (target -10.0 LU rel voice, gain -9.7 dB)

## SFX Cues
- `t= 0.000s` (f0000) room_tone_bed (gain=0.42, pan=+0.00)
- `t= 0.667s` (f0020) footstep_sneak_1 (gain=0.72, pan=+0.12)
- `t= 1.267s` (f0038) footstep_sneak_2 (gain=0.72, pan=-0.12)
- `t= 2.173s` (f0065) cut_2_whoosh (gain=0.48, pan=-0.18)
- `t= 4.107s` (f0123) cut_3_whoosh (gain=0.48, pan=+0.18)
- `t= 4.667s` (f0140) footstep_sneak_3 (gain=0.72, pan=+0.12)
- `t= 6.173s` (f0185) cut_4_whoosh (gain=0.48, pan=-0.18)
- `t= 6.233s` (f0187) flash_1986 (gain=0.88, pan=+0.00)
- `t= 8.673s` (f0260) cut_5_whoosh (gain=0.48, pan=+0.18)
- `t= 8.733s` (f0262) car_door_impact (gain=0.88, pan=+0.00)
- `t=11.440s` (f0343) cut_6_whoosh (gain=0.48, pan=-0.18)
- `t=11.733s` (f0352) footstep_walk_1 (gain=0.72, pan=-0.12)
- `t=12.267s` (f0368) footstep_walk_2 (gain=0.72, pan=+0.12)
- `t=12.800s` (f0384) footstep_walk_3 (gain=0.72, pan=-0.12)
- `t=12.973s` (f0389) cut_7_whoosh (gain=0.48, pan=+0.18)
- `t=15.107s` (f0453) cut_8_whoosh (gain=0.48, pan=-0.18)
- `t=17.373s` (f0521) cut_9_whoosh (gain=0.48, pan=+0.18)
- `t=18.533s` (f0556) propane_clink (gain=0.62, pan=+0.15)
- `t=19.373s` (f0581) cut_10_whoosh (gain=0.48, pan=-0.18)
- `t=19.667s` (f0590) stove_clink (gain=0.62, pan=-0.15)
- `t=21.640s` (f0649) cut_11_whoosh (gain=0.48, pan=+0.18)
- `t=24.007s` (f0720) cut_12_whoosh (gain=0.48, pan=-0.18)
- `t=25.540s` (f0766) cut_13_whoosh (gain=0.48, pan=+0.18)
- `t=26.333s` (f0790) footstep_snow_1 (gain=0.72, pan=+0.12)
- `t=27.067s` (f0812) footstep_snow_2 (gain=0.72, pan=-0.12)
- `t=27.800s` (f0834) footstep_snow_3 (gain=0.72, pan=+0.12)
- `t=28.207s` (f0846) cut_14_whoosh (gain=0.48, pan=-0.18)
- `t=30.173s` (f0905) cut_15_whoosh (gain=0.48, pan=+0.18)
- `t=30.400s` (f0912) sensor_clink (gain=0.62, pan=-0.15)
- `t=32.240s` (f0967) cut_16_whoosh (gain=0.48, pan=-0.18)
- `t=33.433s` (f1003) alarm_beeps (gain=0.60, pan=+0.10)
- `t=33.433s` (f1003) alarm_impact (gain=0.88, pan=+0.00)
- `t=34.173s` (f1025) cut_17_whoosh (gain=0.48, pan=+0.18)
- `t=36.407s` (f1092) cut_18_whoosh (gain=0.48, pan=-0.18)
- `t=37.067s` (f1112) snap_cuffs_clink (gain=0.62, pan=+0.15)
- `t=38.907s` (f1167) cut_19_whoosh (gain=0.48, pan=+0.18)
- `t=38.967s` (f1169) jail_door_impact (gain=0.88, pan=+0.00)
- `t=41.973s` (f1259) cut_20_whoosh (gain=0.48, pan=-0.18)
- `t=45.407s` (f1362) cut_21_whoosh (gain=0.48, pan=+0.18)
- `t=47.267s` (f1418) hi_chime (gain=0.50, pan=+0.00)
- `t=47.640s` (f1429) cut_22_whoosh (gain=0.48, pan=-0.18)

## FFmpeg EBU R128 Verification
```
Summary:

  Integrated loudness:
    I:         -14.1 LUFS
    Threshold: -24.2 LUFS

  Loudness range:
    LRA:         2.0 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.1 LUFS
    LRA high:  -13.2 LUFS

  True peak:
    Peak:       -1.8 dBFS
```
