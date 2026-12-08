#!/usr/bin/env python3
"""Procedural original score template driven by timeline.json sections and events."""
import numpy as np
from dsp import SR, TAU, ns, rng, pan, place, make_ir, convolve_st, lp, fades
from instruments import m2f, pad, pluck, musicbox, vibes, timpani, brush, cymbal

MUSIC_TARGET = {
    "hook": -10.2,
    "body": -10.6,
    "payoff": -10.0,
}


def build_sections(tl):
    fps = tl["fps"]
    shots = {s["id"]: s for s in tl["shots"]}
    dur = float(tl["duration_s"])
    if len(shots) >= 2:
        t1 = shots[1]["a"] / fps
        t2 = shots[2]["a"] / fps
        return [
            ("hook", t1, t2),
            ("body", t2, max(t2, dur - 4.0)),
            ("payoff", max(t2, dur - 4.0), dur),
        ]
    return [("hook", 0.0, dur)]


def render_music_horror(tl):
    """Original psychological-horror cue: sub drone + slow heartbeat + detuned music box + rising tension."""
    r = rng(7171)
    dur = float(tl["duration_s"])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    fps = tl["fps"]

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.42):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    secs = dict((name, (a, b)) for name, a, b in build_sections(tl))
    pa, pb = secs.get("payoff", (dur - 4.0, dur))

    # 1. Deep minor drone (D minor, detuned fifths) breathing slowly across the whole short
    add(pad([m2f(38), m2f(45), m2f(50) * 1.004], dur, 0.5, r, att=1.8, rel=1.2, warm=420, detune=9.0, trem=lambda t: 1.0 - 0.35 * 0.5 * (1 - np.cos(TAU * 0.11 * t))), 0.0, 0.42, 0.0, 0.5)
    # second darker layer rises through the body section
    add(pad([m2f(41), m2f(44), m2f(49)], dur - 9.0, 0.45, r, att=4.0, rel=2.0, warm=520, detune=12.0), 9.0, 0.3, 0.0, 0.55)

    # 2. Slow heartbeat (two-beat lub-dub) that quickens toward the payoff
    t = 1.2
    while t < dur - 0.6:
        prog = t / dur
        period = 1.45 - 0.55 * prog
        add(timpani(m2f(31), 0.55, r, dur=0.5), t, 0.5, -0.05, 0.12)
        add(timpani(m2f(31), 0.38, r, dur=0.4), t + 0.16, 0.36, 0.05, 0.12)
        t += period

    # 3. Sparse detuned music-box motif (eerie lullaby) in the upper register
    motif = [74, 77, 74, 69, 72, 70, 65, 62]
    t = 2.6
    i = 0
    while t < dur - 1.0:
        note = motif[i % len(motif)]
        det = 1.0 + (0.006 if i % 3 == 1 else -0.004)
        add(musicbox(m2f(note) * det, 0.5, r, dur=2.2), t, 0.3, 0.35 if i % 2 else -0.35, 0.6)
        t += 1.1 + (0.7 if i % 4 == 3 else 0.0)
        i += 1

    # 4. Dissonant vibes stab on each shot change in the final act + tremolo tension swell into payoff
    for s in tl.get("shots", []):
        t_s = s["a"] / fps
        if t_s >= pa - 14.0 and t_s < pb:
            add(vibes(m2f(80) * 1.03, 0.3, r, dur=1.2, trem=7.2, trem_depth=0.45), t_s, 0.18, 0.2, 0.5)
    add(pad([m2f(50), m2f(51)], max(1.0, pb - (pa - 6.0)), 0.6, r, att=5.0, rel=0.5, warm=1800, detune=18.0, trem=lambda t: 1.0 - 0.5 * 0.5 * (1 - np.cos(TAU * 6.5 * t))), pa - 6.0, 0.28, 0.0, 0.4)
    add(cymbal(0.55, r, dur=3.0, bright=0.6), pa - 0.2, 0.22, 0.0, 0.5)
    # final low hit when every clock stops
    add(timpani(m2f(26), 0.9, r, dur=2.6), pa + 0.35, 0.6, 0.0, 0.4)

    ir = make_ir(2.6, seed=23, pre=0.02, hf=0.8, density_lp=4200)
    out = dry + convolve_st(wet, ir) * 0.5
    return fades(lp(out, 12000), 0.02, 0.6)


def render_music(tl):
    if str(tl.get("mood", "")).lower() == "horror":
        return render_music_horror(tl)
    r = rng(4242)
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

    # Warm storybook pulse across the short (customize per story sections/mood)
    secs = dict((name, (a, b)) for name, a, b in build_sections(tl))
    a0, b0 = secs.get("hook", (0.0, dur))
    add(pad([m2f(53), m2f(60), m2f(65)], max(0.5, b0 - a0), 0.45, r, att=0.25, rel=0.3, warm=850), a0, 0.38, 0.0, 0.35)

    step = 0.5  # 120 bpm quarter pulse
    t = 0.0
    prog = [65, 69, 72, 69, 67, 70, 74, 70]
    i = 0
    while t < dur - 0.3:
        note = prog[i % len(prog)]
        add(pluck(m2f(note - 12), 0.55, r, dur=0.40), t, 0.42, -0.15 if i % 2 == 0 else 0.15, 0.25)
        if i % 2 == 0:
            add(timpani(m2f(41), 0.40, r, dur=0.45), t, 0.28, 0.0, 0.20)
        else:
            add(brush(0.32, r, dur=0.14), t, 0.22, 0.1, 0.15)
        if i % 4 == 0:
            add(vibes(m2f(note + 12), 0.48, r, dur=0.9), t, 0.28, 0.2, 0.42)
        t += step
        i += 1

    if "payoff" in secs:
        pa, pb = secs["payoff"]
        add(musicbox(m2f(77), 0.55, r, dur=1.2), pa + 0.1, 0.35, 0.0, 0.45)

    ir = make_ir(0.95, seed=17, pre=0.012, hf=1.0, density_lp=5200)
    out = dry + convolve_st(wet, ir) * 0.34
    return fades(lp(out, 14000), 0.01, 0.15)
