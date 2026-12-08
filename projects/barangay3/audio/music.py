#!/usr/bin/env python3
"""Original horror score for "Ang Barangay na Nakalimot — Bahagi 3" (D minor, unmetered dread).

Layers: sub drone + detuned low pad (whole piece), a slightly out-of-tune music-box motif (hook, the 1974
photo, the ending), a slow heartbeat pulse that accelerates from the knocks to the count, a dissonant swell
that is cut dead at the blackout, glassy tremolo bells in the dark, a final boom on the last word.
"""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, pan, place, make_ir, convolve_st, lp, hp, bp, fades, smooth_noise, ramp
from instruments import m2f, pad, musicbox, vibes, timpani

MUSIC_TARGET = {"hook": -9.5, "body": -11.0, "dark": -10.5, "end": -9.0}

FPS = 30
F_DARK = 1224
F_LIGHT = 1460


def build_sections(tl):
    dur = float(tl["duration_s"])
    return [
        ("hook", 0.0, 2.7),
        ("body", 2.7, F_DARK / FPS),
        ("dark", F_DARK / FPS, F_LIGHT / FPS),
        ("end", F_LIGHT / FPS, dur),
    ]


def sub_drone(dur, r, f=36.7):
    t = tt(dur)
    wob = 1 + 0.004 * smooth_noise(len(t), r, 0.2)
    y = np.sin(np.cumsum(TAU * f * wob) / SR) * 0.8 + np.sin(np.cumsum(TAU * f * 2 * wob) / SR) * 0.25
    return y


def detuned(f, cents):
    return f * 2 ** (cents / 1200)


def render_music(tl):
    r = rng(1974)
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    t_dark, t_light = F_DARK / FPS, F_LIGHT / FPS

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.3):
        if t_s >= dur - 0.02:
            return
        x = pan(sig, p) if np.ndim(sig) == 1 else sig
        if t_s < 0:
            k = ns(-t_s)
            x = x[:, k:]
            t_s = 0.0
        place(dry, x, t_s, gain)
        if rev > 0:
            place(wet, x, t_s, gain * rev)

    # 1. sub drone through the whole piece with a slow breathing swell
    d = sub_drone(dur, r)
    env = 0.55 + 0.25 * (0.5 + 0.5 * smooth_noise(len(d), r, 0.15))
    add(d * env * 0.5, 0.0, 1.0, 0.0, 0.05)

    # 2. low detuned pad D-A (+ Eb cluster as tension rises)
    add(pad([m2f(50), m2f(57)], t_dark - 0.2, 0.5, r, att=1.8, rel=0.15, warm=520, detune=14), 0.0, 0.55, 0.0, 0.35)
    add(pad([m2f(51), m2f(62), m2f(63)], t_dark - 33.0, 0.45, r, att=6.5, rel=0.02, warm=900, detune=22), 33.0, 0.42, 0.0, 0.4)

    # 3. music-box motif (a little out of tune, like an old toy)
    motif = [(74, 0.0), (77, 0.42), (81, 0.84), (79, 1.35), (77, 1.77), (76, 2.19), (74, 2.9)]
    def box_phrase(t0, gain, slow=1.0):
        for k, (m, dt) in enumerate(motif):
            cents = r.uniform(-28, 18)
            add(musicbox(detuned(m2f(m), cents), 0.55, r, dur=1.8), t0 + dt * slow, gain, 0.25 * (-1) ** k, 0.55)
    box_phrase(0.05, 0.5)
    box_phrase(13.8, 0.42, 1.15)
    box_phrase(t_light + 0.6, 0.5, 1.35)

    # 4. heartbeat pulse from the knocks (24.2 s) to the count, accelerating
    tb = 24.3
    gap = 1.05
    while tb < t_dark - 0.3:
        add(timpani(m2f(38), 0.55, r, dur=0.5), tb, 0.55, 0.0, 0.15)
        add(timpani(m2f(38), 0.38, r, dur=0.45), tb + 0.22, 0.42, 0.0, 0.15)
        tb += gap
        gap = max(0.62, gap * 0.965)

    # 5. stings (low boom + high cluster) on the reveals
    for ts, g in [(17.3, 0.5), (21.9, 0.6), (34.4, 0.55), (39.6, 0.75)]:
        add(timpani(m2f(31), 0.9, r, dur=2.4), ts, g, 0.0, 0.4)
        add(vibes(m2f(87), 0.4, r, dur=2.0, trem=7.0, trem_depth=0.5), ts + 0.02, g * 0.35, 0.3, 0.6)
        add(vibes(m2f(88), 0.4, r, dur=2.0, trem=6.3, trem_depth=0.5), ts + 0.03, g * 0.35, -0.3, 0.6)

    # 6. the dark: glassy tremolo bells + whispery air
    tb = t_dark + 0.9
    notes = [86, 85, 89, 86, 84]
    k = 0
    while tb < t_light - 0.6:
        add(vibes(m2f(notes[k % len(notes)]), 0.3, r, dur=2.6, trem=4.0, trem_depth=0.6), tb, 0.3, 0.4 * (-1) ** k, 0.8)
        tb += 1.55
        k += 1
    n_air = ns(t_light - t_dark)
    air = bp(r.standard_normal(n_air), 1800, 5200, 2) * (0.5 + 0.5 * smooth_noise(n_air, r, 0.8)) * 0.05
    add(fades(air, 0.8, 0.3), t_dark, 1.0, 0.0, 0.5)

    # 7. ending: low pad returns, final boom on "makakaalala" (51.03 s)
    add(pad([m2f(38), m2f(45), m2f(50)], dur - t_light, 0.5, r, att=1.2, rel=0.05, warm=480, detune=16), t_light, 0.5, 0.0, 0.4)
    add(timpani(m2f(26), 1.0, r, dur=3.0), 51.03, 0.9, 0.0, 0.45)

    # hard cut at the blackout: everything but the drone ducks out for ~0.8 s
    gate = np.ones(N)
    a, b = ns(t_dark + 0.05), ns(t_dark + 0.9)
    gate[a:b] = 0.05
    gate[b:b + ns(0.6)] = np.linspace(0.05, 1, ns(0.6))
    ir = make_ir(2.2, seed=19, pre=0.02, hf=1.4, density_lp=4800)
    out = dry + convolve_st(wet, ir) * 0.45
    out *= gate[None, :]
    return fades(lp(out, 12000), 0.02, 0.4)
