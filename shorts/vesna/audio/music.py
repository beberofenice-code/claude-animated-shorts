#!/usr/bin/env python3
"""Original score for "The Woman Who Fell From the Sky": tense D-minor pulse for the fall,
held breath for the bomb, light pizzicato-ish F-major for the hospital/egg explanation, warm music-box payoff."""
import numpy as np
from dsp import SR, ns, rng, pan, place, make_ir, convolve_st, lp, fades
from instruments import m2f, pad, pluck, musicbox, vibes, timpani, brush, glock

MUSIC_TARGET = {"tense": -10.2, "light": -10.6, "payoff": -10.0}


def build_sections(tl):
    fps = tl["fps"]
    dur = float(tl["duration_s"])
    sh = {s["id"]: s for s in tl["shots"]}
    t_light = sh[12]["a"] / fps
    t_pay = sh[19]["a"] / fps
    return [("tense", 0.0, t_light), ("light", t_light, t_pay), ("payoff", t_pay, dur)]


def render_music(tl):
    r = rng(1967)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    boom = tl["events"].get("BOMB_BLAST", 415) / fps
    impact = tl["events"].get("SNOW_IMPACT", 586) / fps

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.3):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    secs = {n: (a, b) for n, a, b in build_sections(tl)}
    ta, tb = secs["tense"]
    la, lb = secs["light"]
    pa, pb = secs["payoff"]

    # TENSE: D minor, 126 bpm eighth-note ostinato + low pads; silence 1 beat before the bomb and the impact
    step = 60 / 126 / 2
    ost = [62, 65, 69, 65, 62, 65, 70, 65]
    t = ta
    i = 0
    while t < tb - 0.05:
        hole = (boom - 0.5 < t < boom + 0.25) or (impact - 0.45 < t < impact + 0.2)
        if not hole:
            add(pluck(m2f(ost[i % 8] - 12), 0.55, r, dur=0.3, bright=0.6), t, 0.4, -0.2 if i % 2 else 0.2, 0.2)
            if i % 4 == 0:
                add(timpani(m2f(38), 0.5, r, dur=0.5), t, 0.3, 0.0, 0.15)
        t += step
        i += 1
    for a, b, ch in [(ta, boom - 0.4, [50, 57, 62]), (boom + 0.3, impact - 0.4, [46, 53, 58]), (impact + 0.2, tb, [50, 57, 65])]:
        if b - a > 0.3:
            add(pad([m2f(x) for x in ch], b - a, 0.5, r, att=0.4, rel=0.4, warm=900), a, 0.34, 0.0, 0.35)

    # LIGHT: F major bouncy plucks (explanation / hospital / egg)
    step = 60 / 112 / 2
    prog = [[65, 69, 72], [65, 69, 72], [70, 74, 77], [72, 76, 79]]
    t = la
    i = 0
    while t < lb - 0.05:
        chord = prog[(i // 8) % 4]
        add(pluck(m2f(chord[i % 3] - 12), 0.5, r, dur=0.28, bright=0.45), t, 0.38, -0.15 if i % 2 else 0.15, 0.2)
        if i % 4 == 0:
            add(pluck(m2f(chord[0] - 24), 0.6, r, dur=0.45, bright=0.3), t, 0.36, 0.0, 0.1)
        if i % 2 == 1:
            add(brush(0.3, r, dur=0.12), t, 0.2, 0.1, 0.1)
        t += step
        i += 1

    # PAYOFF: warm major, glock + music box melody, soft pad
    add(pad([m2f(60), m2f(64), m2f(67)], pb - pa, 0.45, r, att=0.5, rel=0.8, warm=1000), pa, 0.32, 0.0, 0.4)
    mel = [72, 76, 79, 77, 76, 74, 72, 74, 76, 72]
    t = pa + 0.1
    for k, m in enumerate(mel):
        if t > pb - 1.0:
            break
        add(musicbox(m2f(m), 0.55, r, dur=1.0), t, 0.3, 0.15 if k % 2 else -0.15, 0.45)
        t += 0.5 if k % 3 != 2 else 0.75
    add(glock(m2f(84), 0.5, r, dur=1.6), pb - 1.9, 0.3, 0.0, 0.5)

    ir = make_ir(1.0, seed=17, pre=0.012, hf=1.0, density_lp=5200)
    out = dry + convolve_st(wet, ir) * 0.32
    return fades(lp(out, 14000), 0.01, 0.6)
