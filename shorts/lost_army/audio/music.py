#!/usr/bin/env python3
"""Original score for "The Army That Vanished in the Desert".

D Hijaz (phrygian dominant) desert march at 100 bpm: drone + frame-drum (doum/tek) + oud-like plucks,
a dissonant swell into the sandstorm that cuts dead on "Luckily", a lighter pizzicato groove for the
modern investigation, and a D-major brass payoff for Alexander.
"""
import numpy as np
from dsp import SR, ns, rng, pan, place, make_ir, convolve_st, lp, fades
from instruments import m2f, pad, pluck, musicbox, vibes, timpani, brush, brass, cymbal, snare_roll, snare

FPS = 30
BEAT = 0.6  # 100 bpm

# section edges (s), locked to the picture (frames / 30)
T_QUEST = 129 / FPS      # "Egypt"
T_STORM = 472 / FPS      # "Then the south wind"
T_LUCK = 588 / FPS       # cut before "Luckily"
T_MODERN = 720 / FPS     # "But experts"
T_GOLD = 1277 / FPS      # "And the oracle?"
T_PERSIA = 1476 / FPS    # "Persia."

MUSIC_TARGET = {
    "hook": -10.2,
    "quest": -10.6,
    "storm": -8.8,
    "aftermath": -12.5,
    "modern": -10.8,
    "payoff": -9.6,
}

HIJAZ = [62, 63, 66, 67, 69, 70, 72, 74]  # D Eb F# G A Bb C D


def build_sections(tl):
    dur = float(tl["duration_s"])
    return [
        ("hook", 0.0, T_QUEST),
        ("quest", T_QUEST, T_STORM),
        ("storm", T_STORM, T_LUCK),
        ("aftermath", T_LUCK, T_MODERN),
        ("modern", T_MODERN, T_GOLD),
        ("payoff", T_GOLD, dur),
    ]


def render_music(tl):
    r = rng(5240)
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.28):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    # ---------------- HOOK: drone + slow doum heartbeat ----------------
    add(pad([m2f(38), m2f(45), m2f(50)], T_QUEST + 0.4, 0.5, r, att=0.4, rel=0.5, warm=700), 0.0, 0.42, 0.0, 0.3)
    t = 0.0
    k = 0
    while t < T_QUEST - 0.1:
        add(timpani(m2f(38), 0.45 + 0.08 * k, r, dur=0.8), t, 0.42, 0.0, 0.25)
        t += BEAT * 2
        k += 1

    # ---------------- QUEST: frame-drum groove + oud melody ----------------
    add(pad([m2f(38), m2f(45), m2f(50), m2f(57)], T_STORM - T_QUEST + 0.3, 0.45, r, att=0.3, rel=0.4, warm=800), T_QUEST, 0.34, 0.0, 0.3)
    # maqsum-like pattern on eighths: D T . T D . T .
    patt = ["D", "T", None, "T", "D", None, "T", None]
    phrase = [62, 63, 66, 67, 69, 67, 66, 63, 62, 63, 66, 69, 70, 69, 67, 66]
    t = T_QUEST
    i = 0
    while t < T_STORM - 0.05:
        hit = patt[i % 8]
        if hit == "D":
            add(timpani(m2f(40), 0.55, r, dur=0.5), t, 0.40, 0.0, 0.2)
        elif hit == "T":
            add(brush(0.42, r, dur=0.12), t, 0.30, 0.18 if i % 2 else -0.18, 0.12)
        if i % 2 == 0:
            note = phrase[(i // 2) % len(phrase)]
            add(pluck(m2f(note - 12), 0.62, r, dur=0.5, bright=0.65), t, 0.40, -0.2, 0.3)
        t += BEAT / 2
        i += 1

    # ---------------- STORM: dissonant swell + drum roll, then silence ----------------
    sdur = T_LUCK - T_STORM
    add(pad([m2f(38), m2f(39), m2f(45), m2f(51)], sdur, 0.75, r, att=sdur * 0.7, rel=0.08, warm=1400, trem=lambda t: 1 - 0.35 * (0.5 + 0.5 * np.sin(2 * np.pi * 7.0 * t))), T_STORM, 0.55, 0.0, 0.35)
    for rt, rv in snare_roll(0.0, sdur - 0.15, 0.15, 0.95, r):
        add(snare(rv, r, dur=0.12, buzz=True), T_STORM + rt, 0.16, 0.0, 0.25)
    t = T_STORM
    while t < T_LUCK - 0.3:
        add(timpani(m2f(38), 0.5 + 0.5 * (t - T_STORM) / sdur, r, dur=0.6), t, 0.42, 0.0, 0.25)
        t += BEAT / 2
    add(cymbal(0.7, r, dur=1.0), 536 / FPS, 0.25, 0.0, 0.3)

    # ---------------- AFTERMATH: lonely oud notes ----------------
    for j, (note, dt) in enumerate([(74, 0.3), (72, 1.2), (70, 2.1), (69, 3.2)]):
        add(pluck(m2f(note - 12), 0.5, r, dur=1.2, bright=0.4), T_LUCK + dt, 0.36, 0.15, 0.45)
    add(pad([m2f(50), m2f(57)], T_MODERN - T_LUCK, 0.3, r, att=0.6, rel=0.4, warm=600), T_LUCK, 0.22, 0.0, 0.4)

    # ---------------- MODERN: light investigative pizzicato ----------------
    mod_prog = [50, 53, 57, 53, 55, 58, 57, 52]
    t = T_MODERN
    i = 0
    while t < T_GOLD - 0.1:
        note = mod_prog[(i // 2) % len(mod_prog)] + (12 if i % 4 == 2 else 0)
        add(pluck(m2f(note), 0.5, r, dur=0.22, bright=0.8), t, 0.34, 0.25 if i % 2 else -0.25, 0.22)
        if i % 2 == 1:
            add(brush(0.32, r, dur=0.1), t, 0.22, 0.1, 0.1)
        if i % 8 == 0:
            add(vibes(m2f(note + 24), 0.42, r, dur=1.0), t, 0.22, 0.2, 0.45)
        t += BEAT / 2
        i += 1

    # ---------------- PAYOFF: golden D-major brass ----------------
    pdur = dur - T_GOLD
    add(pad([m2f(50), m2f(54), m2f(57), m2f(62)], pdur, 0.5, r, att=0.8, rel=0.6, warm=1200), T_GOLD, 0.34, 0.0, 0.35)
    mel = [(62, 0.0, 0.5), (66, 0.6, 0.5), (69, 1.2, 1.0), (74, 2.4, 0.5), (73, 3.0, 0.5), (71, 3.6, 1.0), (69, 4.8, 0.9)]
    for note, dt, ln in mel:
        add(brass(m2f(note - 12), ln, 0.6, r, kind="horn"), T_GOLD + 0.3 + dt, 0.30, -0.1, 0.35)
    t = T_GOLD
    while t < T_PERSIA - 0.2:
        add(timpani(m2f(38), 0.45, r, dur=0.5), t, 0.30, 0.0, 0.2)
        t += BEAT
    # final stab on "Persia"
    for nn in (50, 57, 62, 66):
        add(brass(m2f(nn), 0.45, 0.85, r, kind="stab"), T_PERSIA, 0.26, 0.0, 0.4)
    add(timpani(m2f(38), 0.95, r, dur=1.0), T_PERSIA, 0.5, 0.0, 0.3)
    add(cymbal(0.8, r, dur=1.4), T_PERSIA, 0.3, 0.0, 0.35)

    ir = make_ir(1.1, seed=17, pre=0.014, hf=1.0, density_lp=5000)
    out = dry + convolve_st(wet, ir) * 0.34
    return fades(lp(out, 14000), 0.01, 0.15)
