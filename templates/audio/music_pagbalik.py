#!/usr/bin/env python3
"""Original score for "Pagbalik": a hushed 3 AM lullaby that lifts into a floating dream and settles into a tender
payoff. Sections follow the story acts (room -> ghost jeepney -> waking), not generic hook/body/payoff cuts."""
import numpy as np
from dsp import SR, ns, rng, pan, place, make_ir, convolve_st, lp, fades
from instruments import m2f, pad, pluck, musicbox, vibes, timpani, brush

MUSIC_TARGET = {
    "room": -12.5,
    "dream": -10.4,
    "payoff": -10.8,
}

ROOM_END = 15.2     # shot 7 (jeep interior) starts at frame 456
LIFT_T = 22.0       # lift-off kick at frame 660
STOP_T = 41.6       # jeep stops at frame 1248


def build_sections(tl):
    dur = float(tl["duration_s"])
    return [("room", 0.0, ROOM_END), ("dream", ROOM_END, STOP_T), ("payoff", STOP_T, dur)]


def render_music(tl):
    r = rng(2026)
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.3):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    # ---- ACT 1 (0-15.2 s): hushed D-minor drone, a clock-like brush tick, lonely music box notes
    add(pad([m2f(38), m2f(45), m2f(50)], ROOM_END + 0.6, 0.42, r, att=1.2, rel=1.4, warm=520), 0.0, 0.36, 0.0, 0.4)
    t = 0.5
    k = 0
    while t < 8.4:  # ticking stops with the electric fan (~8.4 s)
        add(brush(0.22, r, dur=0.09), t, 0.16, -0.25 if k % 2 == 0 else 0.25, 0.1)
        t += 1.0
        k += 1
    for t_s, note in [(1.4, 74), (3.6, 77), (6.0, 81), (8.8, 79), (11.2, 77), (13.4, 74)]:
        add(musicbox(m2f(note), 0.5, r, dur=2.0), t_s, 0.3, 0.15 * (1 if note % 2 else -1), 0.55)
    # Low unease swell as the fan stops and the coins clink (8.4 -> 12 s)
    add(pad([m2f(37), m2f(44)], 4.2, 0.4, r, att=1.6, rel=1.2, warm=380), 8.2, 0.24, 0.0, 0.45)
    # Neon signboard reveal (12.2-15.2 s): shimmering vibes cluster
    for i, note in enumerate([69, 74, 77, 81]):
        add(vibes(m2f(note), 0.42, r, dur=2.4), 12.4 + i * 0.22, 0.2, -0.3 + i * 0.2, 0.55)

    # ---- ACT 2a (15.2-22 s): boarding — warmer Bb major pad, music box melody begins
    add(pad([m2f(46), m2f(53), m2f(57), m2f(62)], LIFT_T - ROOM_END + 0.8, 0.46, r, att=1.0, rel=1.0, warm=700), ROOM_END, 0.34, 0.0, 0.42)
    melody_a = [(15.6, 74, 1.4), (16.6, 77, 1.0), (17.4, 81, 1.8), (18.8, 79, 1.0), (19.6, 77, 1.6), (20.9, 74, 2.0)]
    for t_s, note, d in melody_a:
        add(musicbox(m2f(note), 0.55, r, dur=d), t_s, 0.34, 0.1, 0.5)

    # ---- ACT 2b (22-29 s): LIFT-OFF — F major bloom, timpani swell, vibes arpeggios over the rooftops
    add(timpani(m2f(41), 0.55, r, dur=2.6), LIFT_T - 0.05, 0.3, 0.0, 0.3)
    add(pad([m2f(41), m2f(48), m2f(53), m2f(57), m2f(65)], 7.6, 0.58, r, att=0.4, rel=1.6, warm=1100), LIFT_T, 0.42, 0.0, 0.45)
    arp = [65, 69, 72, 77, 72, 69]
    t = LIFT_T + 0.3
    i = 0
    while t < 29.0:
        add(vibes(m2f(arp[i % len(arp)]), 0.4, r, dur=1.1), t, 0.2, -0.35 + 0.14 * (i % 6), 0.5)
        t += 0.42
        i += 1
    for t_s, note, d in [(22.6, 81, 1.6), (23.9, 84, 2.2), (25.8, 81, 1.4), (26.9, 79, 1.2), (27.8, 77, 2.4)]:
        add(musicbox(m2f(note), 0.6, r, dur=d), t_s, 0.36, 0.12, 0.5)

    # ---- ACT 2c (29-41.6 s): memories as fare — G minor ache resolving to Bb, slow heartbeat pluck
    add(pad([m2f(43), m2f(50), m2f(55), m2f(58)], 6.8, 0.46, r, att=1.2, rel=1.2, warm=620), 29.0, 0.34, 0.0, 0.42)
    add(pad([m2f(46), m2f(53), m2f(58), m2f(62)], 6.4, 0.46, r, att=1.0, rel=1.4, warm=760), 35.4, 0.36, 0.0, 0.42)
    t = 29.2
    k = 0
    while t < 41.0:
        add(pluck(m2f(38 if k % 4 != 2 else 41), 0.4, r, dur=0.6), t, 0.2, 0.0, 0.2)
        t += 1.5
        k += 1
    for t_s, note, d in [(29.5, 74, 1.6), (31.0, 72, 1.2), (32.2, 70, 2.4), (35.8, 74, 1.4), (37.2, 77, 1.6), (38.6, 79, 1.4), (39.8, 77, 2.0)]:
        add(musicbox(m2f(note), 0.55, r, dur=d), t_s, 0.32, 0.08, 0.5)

    # ---- ACT 3 (41.6-50 s): the jeep stops (silence beat), then a tender D-minor -> F-major resolve
    add(musicbox(m2f(74), 0.5, r, dur=1.6), STOP_T + 0.45, 0.3, 0.0, 0.6)
    add(pad([m2f(38), m2f(45), m2f(50), m2f(53)], 3.6, 0.42, r, att=0.6, rel=1.0, warm=560), 42.6, 0.3, 0.0, 0.42)
    add(pad([m2f(41), m2f(48), m2f(53), m2f(57), m2f(60)], dur - 46.0, 0.5, r, att=0.8, rel=2.2, warm=900), 46.0, 0.36, 0.0, 0.45)
    for t_s, note, d in [(44.0, 77, 1.4), (45.2, 81, 1.6), (46.6, 79, 1.4), (47.8, 77, 2.6)]:
        add(musicbox(m2f(note), 0.55, r, dur=d), t_s, 0.34, 0.1, 0.55)
    add(vibes(m2f(84), 0.4, r, dur=2.8), 48.2, 0.18, 0.2, 0.6)

    ir = make_ir(1.3, seed=17, pre=0.014, hf=1.0, density_lp=4800)
    out = dry + convolve_st(wet, ir) * 0.38
    return fades(lp(out, 13000), 0.01, 0.4)
