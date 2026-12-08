# Audio Mix & Cue Sheet
- Duration: 50.000 s (2400000 samples @ 48000 Hz stereo 24-bit)
- Integrated Loudness: -14.04 LUFS (target -14.0 LUFS)
- LRA: 2.34 LU | True Peak: -1.20 dBTP | Max Limiter GR: -4.59 dB
- Stems: voice=-14.44 LUFS, music=-24.99 LUFS, sfx=-27.74 LUFS

## Music Sections
- `hook`  0.00s -  2.20s (target -10.2 LU rel voice, gain -6.8 dB)
- `body`  2.20s - 46.00s (target -10.6 LU rel voice, gain -9.0 dB)
- `payoff` 46.00s - 50.00s (target -10.0 LU rel voice, gain -15.7 dB)

## SFX Cues
- `t= 0.000s` (f0000) room_tone_bed (gain=0.42, pan=+0.00)
- `t= 0.133s` (f0004) alarm_chime (gain=0.50, pan=+0.00)
- `t= 2.140s` (f0064) cut_2_whoosh (gain=0.48, pan=-0.18)
- `t= 3.000s` (f0090) footstep_1 (gain=0.72, pan=-0.12)
- `t= 3.600s` (f0108) footstep_2 (gain=0.72, pan=+0.12)
- `t= 4.540s` (f0136) cut_3_whoosh (gain=0.48, pan=+0.18)
- `t= 5.000s` (f0150) footstep_3 (gain=0.72, pan=-0.12)
- `t= 5.600s` (f0168) footstep_4 (gain=0.72, pan=+0.12)
- `t= 6.940s` (f0208) cut_4_whoosh (gain=0.48, pan=-0.18)
- `t= 7.000s` (f0210) snap_transition_street (gain=0.88, pan=+0.00)
- `t= 7.600s` (f0228) footstep_5 (gain=0.72, pan=+0.12)
- `t= 8.200s` (f0246) footstep_6 (gain=0.72, pan=-0.12)
- `t= 8.800s` (f0264) footstep_7 (gain=0.72, pan=+0.12)
- `t= 9.940s` (f0298) cut_5_whoosh (gain=0.48, pan=+0.18)
- `t=10.400s` (f0312) footstep_8 (gain=0.72, pan=-0.12)
- `t=11.000s` (f0330) footstep_9 (gain=0.72, pan=+0.12)
- `t=11.733s` (f0352) shutter_clink (gain=0.62, pan=-0.15)
- `t=12.740s` (f0382) cut_6_whoosh (gain=0.48, pan=-0.18)
- `t=13.200s` (f0396) sign_chain_clink (gain=0.62, pan=+0.15)
- `t=15.340s` (f0460) cut_7_whoosh (gain=0.48, pan=+0.18)
- `t=18.340s` (f0550) cut_8_whoosh (gain=0.48, pan=-0.18)
- `t=21.140s` (f0634) cut_9_whoosh (gain=0.48, pan=+0.18)
- `t=21.667s` (f0650) stomach_growl_impact (gain=0.88, pan=+0.00)
- `t=23.540s` (f0706) cut_10_whoosh (gain=0.48, pan=-0.18)
- `t=24.067s` (f0722) footstep_10 (gain=0.72, pan=+0.12)
- `t=24.667s` (f0740) footstep_11 (gain=0.72, pan=-0.12)
- `t=25.267s` (f0758) footstep_12 (gain=0.72, pan=+0.12)
- `t=25.940s` (f0778) cut_11_whoosh (gain=0.48, pan=+0.18)
- `t=26.333s` (f0790) door_chime (gain=0.50, pan=+0.00)
- `t=28.940s` (f0868) cut_12_whoosh (gain=0.48, pan=-0.18)
- `t=29.533s` (f0886) footstep_13 (gain=0.72, pan=+0.12)
- `t=30.133s` (f0904) footstep_14 (gain=0.72, pan=-0.12)
- `t=30.733s` (f0922) footstep_15 (gain=0.72, pan=+0.12)
- `t=31.540s` (f0946) cut_13_whoosh (gain=0.48, pan=+0.18)
- `t=34.140s` (f1024) cut_14_whoosh (gain=0.48, pan=-0.18)
- `t=36.740s` (f1102) cut_15_whoosh (gain=0.48, pan=+0.18)
- `t=36.933s` (f1108) plate_clink (gain=0.62, pan=-0.15)
- `t=38.333s` (f1150) glass_clink (gain=0.62, pan=+0.15)
- `t=39.940s` (f1198) cut_16_whoosh (gain=0.48, pan=-0.18)
- `t=42.940s` (f1288) cut_17_whoosh (gain=0.48, pan=+0.18)
- `t=44.333s` (f1330) spoon_clink (gain=0.62, pan=-0.15)
- `t=46.340s` (f1390) cut_18_whoosh (gain=0.48, pan=-0.18)
- `t=46.533s` (f1396) stare_impact (gain=0.88, pan=+0.00)
- `t=49.000s` (f1470) final_chime (gain=0.50, pan=+0.00)

## FFmpeg EBU R128 Verification
```
Summary:

  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS

  Loudness range:
    LRA:         2.3 LU
    Threshold: -34.0 LUFS
    LRA low:   -15.0 LUFS
    LRA high:  -12.7 LUFS

  True peak:
    Peak:       -1.2 dBFS
```
